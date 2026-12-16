CREATE TABLE IF NOT EXISTS products (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  category VARCHAR(50) NOT NULL,
  price NUMERIC(10,2) NOT NULL,
  stock INTEGER NOT NULL CHECK (stock >= 0)
);

CREATE TABLE IF NOT EXISTS sales (
  id SERIAL PRIMARY KEY,
  total NUMERIC(12,2) NOT NULL CHECK (total >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sale_items (
  id SERIAL PRIMARY KEY,
  sale_id INTEGER NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
  product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
  product_name VARCHAR(100) NOT NULL,
  unit_price NUMERIC(10,2) NOT NULL CHECK (unit_price >= 0),
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  line_total NUMERIC(12,2) NOT NULL CHECK (line_total >= 0)
);

INSERT INTO products (name, category, price, stock)
SELECT seed.name, seed.category, seed.price, seed.stock
FROM (VALUES
  ('Fresh Milk', 'Dairy', 3.20, 25),
  ('Brown Bread', 'Bakery', 2.10, 40),
  ('Rice 5kg', 'Pantry', 12.50, 18),
  ('Bananas', 'Fruit', 1.80, 60),
  ('Tomatoes', 'Vegetables', 2.40, 35)
) AS seed(name, category, price, stock)
WHERE NOT EXISTS (SELECT 1 FROM products);
