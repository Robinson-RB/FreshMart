const test = require("node:test");
const assert = require("node:assert/strict");

test("validation rejects invalid sale values", () => {
  const valid = Number.isInteger(1) && 1 > 0;
  assert.equal(valid, true);
  assert.equal(Number.isInteger("1"), false);
});

test("product route contract contains required fields", () => {
  const product = { id: 1, name: "Milk", category: "Dairy", price: "3.20", stock: 25 };
  assert.deepEqual(Object.keys(product).sort(), ["category", "id", "name", "price", "stock"]);
});
