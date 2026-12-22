CREATE TABLE packages (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name        text NOT NULL CHECK (btrim(name) <> ''),
  price       integer NOT NULL CHECK (price > 0),
  is_promo    boolean NOT NULL DEFAULT false,
  promo_label text,
  promo_price integer CHECK (promo_price > 0),
  is_active   boolean NOT NULL DEFAULT true,
  sort_order  integer NOT NULL DEFAULT 0,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE orders (
  id                 bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  reference_id       text NOT NULL UNIQUE
                     CHECK (reference_id ~ '^ONKNET-[0-9]{8}-[A-Z0-9]{8}$'),
  package_id         bigint NOT NULL REFERENCES packages(id) ON DELETE RESTRICT,
  paket_name         text NOT NULL,
  base_price         integer NOT NULL CHECK (base_price > 0),
  fee_amount         integer NOT NULL DEFAULT 0 CHECK (fee_amount >= 0),
  total_amount       integer NOT NULL CHECK (total_amount > 0),
  status             text NOT NULL DEFAULT 'PENDING'
                     CHECK (status IN ('PENDING','PAID','EXPIRED','NEEDS_MANUAL_REVIEW')),
  payment_gateway    text NOT NULL CHECK (payment_gateway IN ('poketo','doku')),
  gateway_mode       text NOT NULL CHECK (gateway_mode IN ('sandbox','production')),
  gateway_invoice_id text,
  created_at         timestamptz NOT NULL DEFAULT now(),
  paid_at            timestamptz,
  UNIQUE (id, package_id),
  UNIQUE (payment_gateway, gateway_mode, gateway_invoice_id)
);
CREATE INDEX orders_status_idx ON orders (status, created_at);

CREATE TABLE vouchers (
  id               bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  package_id       bigint NOT NULL REFERENCES packages(id) ON DELETE RESTRICT,
  username         text NOT NULL CHECK (btrim(username) <> ''),
  password         text CHECK (password <> ''),
  status           text NOT NULL DEFAULT 'READY'
                   CHECK (status IN ('READY','RESERVED','SOLD')),
  reserved_until   timestamptz,
  -- diisi sejak RESERVED, agar webhook tahu voucher milik order mana
  sold_to_order_id bigint,
  -- paket voucher harus sama dengan paket order
  FOREIGN KEY (sold_to_order_id, package_id) REFERENCES orders (id, package_id),
  UNIQUE (username, password),
  CHECK (
    (status = 'READY' AND sold_to_order_id IS NULL AND reserved_until IS NULL) OR
    (status = 'RESERVED' AND sold_to_order_id IS NOT NULL AND reserved_until IS NOT NULL) OR
    (status = 'SOLD' AND sold_to_order_id IS NOT NULL)
  )
);
CREATE UNIQUE INDEX vouchers_single_code_uq ON vouchers (username) WHERE password IS NULL;
CREATE UNIQUE INDEX vouchers_one_per_order_uq ON vouchers (sold_to_order_id);
CREATE INDEX vouchers_fifo_idx ON vouchers (package_id, id) WHERE status = 'READY';
CREATE INDEX vouchers_expiry_idx ON vouchers (reserved_until) WHERE status = 'RESERVED';

CREATE TABLE payment_settings (
  id                                smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  active_gateway                    text CHECK (active_gateway IN ('poketo','doku')),
  poketo_mode                       text NOT NULL DEFAULT 'sandbox'
                                    CHECK (poketo_mode IN ('sandbox','production')),
  poketo_account_label              text,
  poketo_config_json                jsonb NOT NULL DEFAULT '{}',
  poketo_secret_key_sandbox_enc     text,
  poketo_webhook_secret_sandbox_enc text,
  poketo_secret_key_live_enc        text,
  poketo_webhook_secret_live_enc    text,
  doku_mode                         text NOT NULL DEFAULT 'sandbox'
                                    CHECK (doku_mode IN ('sandbox','production')),
  doku_account_label                text,
  doku_config_json                  jsonb NOT NULL DEFAULT '{}',
  doku_client_id_sandbox_enc        text,
  doku_secret_key_sandbox_enc       text,
  doku_client_id_live_enc           text,
  doku_secret_key_live_enc          text,
  wa_admin                          text,
  updated_at                        timestamptz NOT NULL DEFAULT now()
);

CREATE FUNCTION set_updated_at() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END $$;
CREATE TRIGGER packages_updated BEFORE UPDATE ON packages
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER payment_settings_updated BEFORE UPDATE ON payment_settings
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE FUNCTION protect_sold_voucher() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION 'Voucher SOLD tidak boleh diubah atau dihapus'; END $$;
CREATE TRIGGER vouchers_protect_sold BEFORE UPDATE OR DELETE ON vouchers
  FOR EACH ROW WHEN (OLD.status = 'SOLD') EXECUTE FUNCTION protect_sold_voucher();

-- Supabase: tutup akses API publik (anon); backend konek sebagai pemilik tabel
ALTER TABLE packages ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE vouchers ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_settings ENABLE ROW LEVEL SECURITY;
