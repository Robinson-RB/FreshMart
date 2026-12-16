const { after, before, test } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const { app, pool } = require("../src/app");
const { initializeDatabase } = require("../src/database");

let appleId;
let coffeeId;

before(async () => {
  await initializeDatabase(pool);
  await pool.query("TRUNCATE sale_items, sales, products RESTART IDENTITY CASCADE");
  const apple = await pool.query(
    "INSERT INTO products (name, category, price, stock) VALUES ($1, $2, $3, $4) RETURNING id",
    ["Apples", "Fruit", 2.50, 5]
  );
  const coffee = await pool.query(
    "INSERT INTO products (name, category, price, stock) VALUES ($1, $2, $3, $4) RETURNING id",
    ["Coffee", "Pantry", 4.25, 10]
  );
  appleId = apple.rows[0].id;
  coffeeId = coffee.rows[0].id;
});

after(async () => {
  await pool.end();
});

test("health and dashboard summary read PostgreSQL", async () => {
  const health = await request(app).get("/api/health").expect(200);
  assert.deepEqual(health.body, { status: "ok", database: "connected" });

  const summary = await request(app).get("/api/dashboard/summary").expect(200);
  assert.equal(summary.body.product_count, 2);
  assert.equal(summary.body.low_stock_count, 1);
  assert.equal(summary.body.transactions_today, 0);
});

test("products can be created, updated, and deleted", async () => {
  const created = await request(app)
    .post("/api/products")
    .send({ name: "Brown Bread", category: "Bakery", price: 2.10, stock: 20 })
    .expect(201);
  assert.equal(created.body.name, "Brown Bread");

  const updated = await request(app)
    .put(`/api/products/${created.body.id}`)
    .send({ name: "Wholegrain Bread", category: "Bakery", price: 2.75, stock: 18 })
    .expect(200);
  assert.equal(updated.body.name, "Wholegrain Bread");
  assert.equal(Number(updated.body.price), 2.75);

  const products = await request(app).get("/api/products").expect(200);
  assert(products.body.some((product) => product.name === "Wholegrain Bread"));

  await request(app)
    .post("/api/products")
    .send({ name: "", category: "Bakery", price: -1, stock: -1 })
    .expect(400);

  await request(app).delete(`/api/products/${created.body.id}`).expect(204);
  await request(app).put(`/api/products/${created.body.id}`)
    .send({ name: "Gone", category: "Bakery", price: 1, stock: 1 })
    .expect(404);
});

test("checkout records a sale and reduces stock atomically", async () => {
  const sale = await request(app)
    .post("/api/sales")
    .send({ items: [{ productId: appleId, quantity: 2 }, { productId: coffeeId, quantity: 1 }] })
    .expect(201);
  assert.equal(Number(sale.body.total), 9.25);
  assert.equal(sale.body.items.length, 2);

  const products = await request(app).get("/api/products").expect(200);
  assert.equal(products.body.find((product) => product.id === appleId).stock, 3);

  const sales = await request(app).get("/api/sales").expect(200);
  assert.equal(sales.body.length, 1);
  assert.equal(sales.body[0].items.length, 2);

  await request(app)
    .post("/api/sales")
    .send({ items: [{ productId: appleId, quantity: 4 }] })
    .expect(409);

  const summary = await request(app).get("/api/dashboard/summary").expect(200);
  assert.equal(Number(summary.body.revenue_today), 9.25);
  assert.equal(summary.body.transactions_today, 1);
});
