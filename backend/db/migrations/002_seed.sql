INSERT INTO packages (name, price, sort_order)
SELECT * FROM (VALUES
  ('12 JAM', 3000, 1), ('24 JAM', 5000, 2),
  ('1 MINGGU', 20000, 3), ('30 HARI', 54000, 4)
) AS seed(name, price, sort_order)
WHERE NOT EXISTS (SELECT 1 FROM packages);

INSERT INTO payment_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;
