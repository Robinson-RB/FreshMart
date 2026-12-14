CREATE TABLE IF NOT EXISTS products (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  category VARCHAR(50) NOT NULL,
  price NUMERIC(10,2) NOT NULL,
  stock INTEGER NOT NULL CHECK (stock >= 0)
);

INSERT INTO products (name, category, price, stock) VALUES
  ('Fresh Milk', 'Dairy', 3.20, 25),
  ('Brown Bread', 'Bakery', 2.10, 40),
  ('Rice 5kg', 'Pantry', 12.50, 18),
  ('Bananas', 'Fruit', 1.80, 60),
  ('Tomatoes', 'Vegetables', 2.40, 35)
ON CONFLICT DO NOTHING;
