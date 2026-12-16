const express = require("express");
const path = require("path");
const { Pool } = require("pg");

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "..", "public")));

function validateProduct(body) {
  const { name, category, price, stock } = body || {};
  if (typeof name !== "string" || !name.trim() || name.trim().length > 100) {
    return "Enter a product name up to 100 characters.";
  }
  if (typeof category !== "string" || !category.trim() || category.trim().length > 50) {
    return "Enter a category up to 50 characters.";
  }
  if (typeof price !== "number" || !Number.isFinite(price) || price <= 0 || price >= 100000000) {
    return "Price must be a positive number.";
  }
  if (!Number.isInteger(stock) || stock < 0 || stock > 2147483647) {
    return "Stock must be a non-negative whole number.";
  }
  return null;
}

app.get("/api/health", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ status: "ok", database: "connected" });
  } catch (error) {
    console.error("Health check database query failed:", error);
    res.status(503).json({ status: "degraded", database: "unavailable" });
  }
});

app.get("/api/dashboard/summary", async (_req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        (SELECT COUNT(*) FROM products)::int AS product_count,
        (SELECT COUNT(*) FROM products WHERE stock <= 5)::int AS low_stock_count,
        COALESCE((SELECT SUM(stock * price) FROM products), 0)::numeric(12, 2)::text AS inventory_value,
        (SELECT COUNT(*) FROM sales WHERE created_at::date = CURRENT_DATE)::int AS transactions_today,
        COALESCE((
          SELECT SUM(total) FROM sales WHERE created_at::date = CURRENT_DATE
        ), 0)::numeric(12, 2)::text AS revenue_today
    `);
    res.json(result.rows[0]);
  } catch (error) {
    console.error("Dashboard summary query failed:", error);
    res.status(503).json({ error: "Dashboard summary is unavailable." });
  }
});

app.get("/api/products", async (_req, res) => {
  try {
    const result = await pool.query(
      "SELECT id, name, category, price, stock FROM products ORDER BY name, id"
    );
    res.json(result.rows);
  } catch (error) {
    console.error("Product list query failed:", error);
    res.status(503).json({ error: "Product inventory is unavailable." });
  }
});

app.post("/api/products", async (req, res) => {
  const validationError = validateProduct(req.body);
  if (validationError) return res.status(400).json({ error: validationError });

  const { name, category, price, stock } = req.body;
  try {
    const result = await pool.query(
      `INSERT INTO products (name, category, price, stock)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, category, price, stock`,
      [name.trim(), category.trim(), price, stock]
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error("Product creation failed:", error);
    res.status(503).json({ error: "Unable to create product." });
  }
});

app.put("/api/products/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({ error: "Invalid product id." });
  }
  const validationError = validateProduct(req.body);
  if (validationError) return res.status(400).json({ error: validationError });

  const { name, category, price, stock } = req.body;
  try {
    const result = await pool.query(
      `UPDATE products
       SET name = $2, category = $3, price = $4, stock = $5
       WHERE id = $1
       RETURNING id, name, category, price, stock`,
      [id, name.trim(), category.trim(), price, stock]
    );
    if (result.rowCount === 0) return res.status(404).json({ error: "Product not found." });
    res.json(result.rows[0]);
  } catch (error) {
    console.error("Product update failed:", error);
    res.status(503).json({ error: "Unable to update product." });
  }
});

app.delete("/api/products/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({ error: "Invalid product id." });
  }
  try {
    const result = await pool.query("DELETE FROM products WHERE id = $1 RETURNING id", [id]);
    if (result.rowCount === 0) return res.status(404).json({ error: "Product not found." });
    res.status(204).end();
  } catch (error) {
    console.error("Product deletion failed:", error);
    res.status(503).json({ error: "Unable to delete product." });
  }
});

app.get("/api/sales", async (req, res) => {
  const requestedLimit = Number(req.query.limit || 20);
  const limit = Number.isInteger(requestedLimit)
    ? Math.max(1, Math.min(requestedLimit, 100))
    : 20;
  try {
    const result = await pool.query(
      `SELECT s.id, s.total, s.created_at,
              COALESCE(
                json_agg(json_build_object(
                  'name', si.product_name,
                  'quantity', si.quantity,
                  'lineTotal', si.line_total
                )) FILTER (WHERE si.id IS NOT NULL),
                '[]'
              ) AS items
       FROM sales s
       LEFT JOIN sale_items si ON si.sale_id = s.id
       GROUP BY s.id
       ORDER BY s.created_at DESC
       LIMIT $1`,
      [limit]
    );
    res.json(result.rows);
  } catch (error) {
    console.error("Sales list query failed:", error);
    res.status(503).json({ error: "Sales history is unavailable." });
  }
});

app.post("/api/sales", async (req, res) => {
  const requestedItems = Array.isArray(req.body && req.body.items)
    ? req.body.items
    : [{ productId: req.body && req.body.productId, quantity: req.body && req.body.quantity }];
  if (requestedItems.length === 0 || requestedItems.length > 100) {
    return res.status(400).json({ error: "A sale must contain between 1 and 100 products." });
  }

  const quantities = new Map();
  for (const item of requestedItems) {
    if (!Number.isInteger(item.productId) || item.productId < 1 ||
        !Number.isInteger(item.quantity) || item.quantity < 1) {
      return res.status(400).json({ error: "Each sale item needs a valid product and quantity." });
    }
    const quantity = (quantities.get(item.productId) || 0) + item.quantity;
    if (!Number.isSafeInteger(quantity) || quantity > 2147483647) {
      return res.status(400).json({ error: "Sale quantity is too large." });
    }
    quantities.set(item.productId, quantity);
  }

  let client;
  let transactionOpen = false;
  try {
    client = await pool.connect();
    await client.query("BEGIN");
    transactionOpen = true;
    const products = [];

    for (const [productId, quantity] of [...quantities.entries()].sort((a, b) => a[0] - b[0])) {
      const result = await client.query(
        "SELECT id, name, price, stock FROM products WHERE id = $1 FOR UPDATE",
        [productId]
      );
      if (result.rowCount === 0) {
        await client.query("ROLLBACK");
        transactionOpen = false;
        return res.status(404).json({ error: `Product ${productId} was not found.` });
      }
      const product = result.rows[0];
      if (product.stock < quantity) {
        await client.query("ROLLBACK");
        transactionOpen = false;
        return res.status(409).json({ error: `Not enough stock for ${product.name}.` });
      }
      products.push({ ...product, quantity });
    }

    const items = products.map((product) => {
      const unitPriceCents = Math.round(Number(product.price) * 100);
      return {
        ...product,
        unitPrice: unitPriceCents / 100,
        lineTotal: (unitPriceCents * product.quantity) / 100,
        lineTotalCents: unitPriceCents * product.quantity,
      };
    });
    const totalCents = items.reduce((total, item) => total + item.lineTotalCents, 0);
    if (!Number.isSafeInteger(totalCents)) {
      await client.query("ROLLBACK");
      transactionOpen = false;
      return res.status(400).json({ error: "Sale total is too large." });
    }

    const saleResult = await client.query(
      "INSERT INTO sales (total) VALUES ($1) RETURNING id, total, created_at",
      [totalCents / 100]
    );
    const sale = saleResult.rows[0];
    for (const item of items) {
      await client.query("UPDATE products SET stock = stock - $2 WHERE id = $1", [
        item.id,
        item.quantity,
      ]);
      await client.query(
        `INSERT INTO sale_items
           (sale_id, product_id, product_name, unit_price, quantity, line_total)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [sale.id, item.id, item.name, item.unitPrice, item.quantity, item.lineTotal]
      );
    }

    await client.query("COMMIT");
    transactionOpen = false;
    res.status(201).json({
      id: sale.id,
      total: sale.total,
      created_at: sale.created_at,
      items: items.map(({ id, name, quantity, unitPrice, lineTotal }) => ({
        productId: id,
        name,
        quantity,
        unitPrice,
        lineTotal,
      })),
    });
  } catch (error) {
    if (transactionOpen) {
      await client.query("ROLLBACK").catch((rollbackError) => {
        console.error("Sale rollback failed:", rollbackError);
      });
    }
    console.error("Sale processing failed:", error);
    res.status(503).json({ error: "Unable to complete sale." });
  } finally {
    if (client) client.release();
  }
});

app.get("*", (_req, res) => {
  res.sendFile(path.join(__dirname, "..", "public", "index.html"));
});

module.exports = { app, pool };
