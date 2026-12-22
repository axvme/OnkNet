ALTER TABLE orders
  ADD COLUMN client_ip   text,
  ADD COLUMN resolved_at timestamptz,
  ADD COLUMN resolution  text CHECK (resolution IN ('VOUCHER_GIVEN','HANDLED','REFUNDED'));
CREATE INDEX orders_client_ip_idx ON orders (client_ip, created_at);
