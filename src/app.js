const express = require("express");
const path = require("path");
const { Pool } = require("pg");

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "..", "public")));

app.get("/api/health", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ status: "ok", database: "connected" });
  } catch (error) {
    res.status(503).json({ status: "degraded", database: "unavailable" });
  }
});

app.get("/api/products", async (_req, res) => {
  try {
    const result = await pool.query(
      "SELECT id, name, category, price, stock FROM products ORDER BY id"
    );
    res.json(result.rows);
  } catch (error) {
    res.status(503).json({ error: "Product inventory is unavailable" });
  }
});

app.post("/api/sales", async (req, res) => {
  const { productId, quantity } = req.body;
  if (!Number.isInteger(productId) || productId < 1 ||
      !Number.isInteger(quantity) || quantity < 1) {
    return res.status(400).json({ error: "productId and quantity are required" });
  }

  try {
    const result = await pool.query(
      "UPDATE products SET stock = stock - $2 " +
      "WHERE id = $1 AND stock >= $2 " +
      "RETURNING id, name, price, stock",
      [productId, quantity]
    );
    if (result.rowCount === 0) {
      return res.status(409).json({ error: "Insufficient stock" });
    }
    res.status(201).json(result.rows[0]);
  } catch (error) {
    res.status(503).json({ error: "Unable to process sale" });
  }
});

app.get("*", (_req, res) => {
  res.sendFile(path.join(__dirname, "..", "public", "index.html"));
});

module.exports = { app, pool };
