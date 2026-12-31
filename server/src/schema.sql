
CREATE TABLE IF NOT EXISTS vendor_users (
  id SERIAL PRIMARY KEY,
  login_id TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  totp_secret TEXT NOT NULL,
  last_totp_step BIGINT NOT NULL DEFAULT 0,
  failed_attempts INT NOT NULL DEFAULT 0,
  locked_until TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS shops (
  id SERIAL PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  address TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  gstin TEXT NOT NULL DEFAULT '',
  footer TEXT NOT NULL DEFAULT 'Thank you! Visit again.',
  logo TEXT,
  settings JSONB NOT NULL DEFAULT '{}',
  wa_token_enc TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  license_expires DATE,
  bill_seq INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  shop_id INT NOT NULL REFERENCES shops,
  login_id TEXT NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('owner','manager','cashier','stock')),
  password_hash TEXT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT true,
  must_change_password BOOLEAN NOT NULL DEFAULT true,
  failed_attempts INT NOT NULL DEFAULT 0,
  locked_until TIMESTAMPTZ,
  last_login TIMESTAMPTZ,
  UNIQUE (shop_id, login_id)
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INT REFERENCES users ON DELETE CASCADE,
  vendor_id INT REFERENCES vendor_users ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL,
  last_seen TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS security_events (
  id BIGSERIAL PRIMARY KEY,
  shop_id INT,
  kind TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'info',
  login_id TEXT,
  ip TEXT,
  user_agent TEXT,
  at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id BIGSERIAL PRIMARY KEY,
  shop_id INT NOT NULL,
  user_id INT,
  action TEXT NOT NULL,
  entity TEXT NOT NULL,
  details JSONB NOT NULL DEFAULT '{}',
  at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS products (
  id SERIAL PRIMARY KEY,
  shop_id INT NOT NULL REFERENCES shops,
  name TEXT NOT NULL,
  brand TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT '',
  tax_rate INT,
  active BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS variants (
  id SERIAL PRIMARY KEY,
  shop_id INT NOT NULL,
  product_id INT NOT NULL REFERENCES products,
  size TEXT NOT NULL DEFAULT '',
  color TEXT NOT NULL DEFAULT '',
  sku TEXT NOT NULL,
  barcode TEXT NOT NULL,
  cost BIGINT NOT NULL CHECK (cost >= 0),
  price BIGINT NOT NULL CHECK (price >= 0),
  stock INT NOT NULL DEFAULT 0,
  low_stock INT NOT NULL DEFAULT 5,
  active BOOLEAN NOT NULL DEFAULT true,
  UNIQUE (shop_id, sku),
  UNIQUE (shop_id, barcode)
);

CREATE TABLE IF NOT EXISTS stock_movements (
  id BIGSERIAL PRIMARY KEY,
  shop_id INT NOT NULL,
  variant_id INT NOT NULL REFERENCES variants,
  type TEXT NOT NULL,
  qty INT NOT NULL,
  stock_after INT NOT NULL,
  unit_cost BIGINT NOT NULL,
  reason TEXT NOT NULL DEFAULT '',
  user_id INT,
  at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS customers (
  id SERIAL PRIMARY KEY,
  shop_id INT NOT NULL REFERENCES shops,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  place TEXT NOT NULL DEFAULT '',
  points INT NOT NULL DEFAULT 0,
  whatsapp_opt_in BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (shop_id, phone)
);

CREATE TABLE IF NOT EXISTS salesmen (
  id SERIAL PRIMARY KEY,
  shop_id INT NOT NULL REFERENCES shops,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  active BOOLEAN NOT NULL DEFAULT true,
  UNIQUE (shop_id, code)
);

CREATE TABLE IF NOT EXISTS bills (
  id SERIAL PRIMARY KEY,
  shop_id INT NOT NULL REFERENCES shops,
  invoice_no TEXT NOT NULL,
  request_key TEXT NOT NULL,
  customer_id INT REFERENCES customers,
  salesman_id INT REFERENCES salesmen,
  cashier_id INT NOT NULL,
  inclusive BOOLEAN NOT NULL,
  gross BIGINT NOT NULL,
  discount BIGINT NOT NULL,
  tax BIGINT NOT NULL,
  round_off BIGINT NOT NULL,
  total BIGINT NOT NULL,
  refunded BIGINT NOT NULL DEFAULT 0,
  points INT NOT NULL DEFAULT 0,
  salesman_points INT NOT NULL DEFAULT 0,
  loyalty_base_ex_tax BOOLEAN NOT NULL,
  loyalty_step BIGINT NOT NULL,
  loyalty_per INT NOT NULL,
  incentive_step BIGINT NOT NULL,
  incentive_per INT NOT NULL,
  point_value BIGINT NOT NULL,
  status TEXT NOT NULL DEFAULT 'paid',
  at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (shop_id, invoice_no),
  UNIQUE (shop_id, request_key)
);

CREATE TABLE IF NOT EXISTS bill_items (
  id SERIAL PRIMARY KEY,
  shop_id INT NOT NULL,
  bill_id INT NOT NULL REFERENCES bills,
  variant_id INT NOT NULL REFERENCES variants,
  name TEXT NOT NULL,
  size TEXT NOT NULL,
  color TEXT NOT NULL,
  qty INT NOT NULL CHECK (qty > 0),
  price BIGINT NOT NULL,
  cost BIGINT NOT NULL,
  discount BIGINT NOT NULL,
  tax_rate INT NOT NULL,
  tax BIGINT NOT NULL,
  total BIGINT NOT NULL,
  returned_qty INT NOT NULL DEFAULT 0 CHECK (returned_qty <= qty)
);

CREATE TABLE IF NOT EXISTS payments (
  id SERIAL PRIMARY KEY,
  shop_id INT NOT NULL,
  bill_id INT NOT NULL REFERENCES bills,
  method TEXT NOT NULL,
  amount BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS returns (
  id SERIAL PRIMARY KEY,
  shop_id INT NOT NULL,
  bill_id INT NOT NULL REFERENCES bills,
  refund BIGINT NOT NULL,
  tax BIGINT NOT NULL,
  cost_restocked BIGINT NOT NULL,
  method TEXT NOT NULL,
  reason TEXT NOT NULL,
  user_id INT,
  at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS points_ledger (
  id BIGSERIAL PRIMARY KEY,
  shop_id INT NOT NULL,
  customer_id INT NOT NULL REFERENCES customers,
  delta INT NOT NULL,
  reason TEXT NOT NULL,
  at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS gifts (
  id SERIAL PRIMARY KEY,
  shop_id INT NOT NULL REFERENCES shops,
  name TEXT NOT NULL,
  points_cost INT NOT NULL CHECK (points_cost > 0),
  cost BIGINT NOT NULL DEFAULT 0,
  stock INT NOT NULL DEFAULT 0 CHECK (stock >= 0),
  active BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS redemptions (
  id SERIAL PRIMARY KEY,
  shop_id INT NOT NULL,
  gift_id INT NOT NULL REFERENCES gifts,
  customer_id INT NOT NULL REFERENCES customers,
  points INT NOT NULL,
  cost BIGINT NOT NULL,
  user_id INT,
  at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS expenses (
  id SERIAL PRIMARY KEY,
  shop_id INT NOT NULL REFERENCES shops,
  category TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  amount BIGINT NOT NULL CHECK (amount > 0),
  spent_on DATE NOT NULL
);

CREATE TABLE IF NOT EXISTS payouts (
  id SERIAL PRIMARY KEY,
  shop_id INT NOT NULL,
  salesman_id INT NOT NULL REFERENCES salesmen,
  month TEXT NOT NULL,
  amount BIGINT NOT NULL,
  at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (salesman_id, month)
);

CREATE TABLE IF NOT EXISTS campaigns (
  id SERIAL PRIMARY KEY,
  shop_id INT NOT NULL,
  name TEXT NOT NULL,
  message TEXT NOT NULL,
  audience TEXT NOT NULL,
  at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS message_logs (
  id BIGSERIAL PRIMARY KEY,
  shop_id INT NOT NULL,
  campaign_id INT REFERENCES campaigns,
  kind TEXT NOT NULL,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  body TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'manual',
  error TEXT,
  wa_id TEXT,
  at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS bills_at ON bills (shop_id, at);
CREATE INDEX IF NOT EXISTS items_bill ON bill_items (bill_id);
CREATE INDEX IF NOT EXISTS moves_at ON stock_movements (shop_id, at);
CREATE INDEX IF NOT EXISTS sec_at ON security_events (at);

-- Added in Studio edition
ALTER TABLE users ADD COLUMN IF NOT EXISTS email TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS users_email
ON users (shop_id, lower(email))
WHERE email IS NOT NULL;

ALTER TABLE salesmen
ADD COLUMN IF NOT EXISTS designation TEXT NOT NULL DEFAULT 'Salesman';

ALTER TABLE salesmen
ADD COLUMN IF NOT EXISTS sells BOOLEAN NOT NULL DEFAULT true;

CREATE TABLE IF NOT EXISTS otps (
  user_id INT NOT NULL REFERENCES users ON DELETE CASCADE,
  purpose TEXT NOT NULL CHECK (purpose IN ('login','reset')),
  code_hash TEXT NOT NULL,
  attempts INT NOT NULL DEFAULT 0,
  expires_at TIMESTAMPTZ NOT NULL,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  sends INT NOT NULL DEFAULT 1,
  window_start TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, purpose)
);

ALTER TABLE otps
ADD COLUMN IF NOT EXISTS sends INT NOT NULL DEFAULT 1,
ADD COLUMN IF NOT EXISTS window_start TIMESTAMPTZ NOT NULL DEFAULT now();

CREATE TABLE IF NOT EXISTS attendance (
  id BIGSERIAL PRIMARY KEY,
  shop_id INT NOT NULL REFERENCES shops,
  salesman_id INT NOT NULL REFERENCES salesmen,
  day DATE NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('present','half','leave','absent')),
  check_in TIMESTAMPTZ,
  check_out TIMESTAMPTZ,
  note TEXT NOT NULL DEFAULT '',
  UNIQUE (salesman_id, day)
);

-- Row-level security for shop-owned tables
DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'audit_logs','products','variants','stock_movements','customers',
    'salesmen','bills','bill_items','payments','returns','points_ledger',
    'gifts','redemptions','expenses','payouts','campaigns','message_logs',
    'attendance'
  ] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS shop_isolation ON %I', t);
    EXECUTE format(
      'CREATE POLICY shop_isolation ON %I USING (shop_id = NULLIF(current_setting(''app.shop_id'', true), '''')::int) WITH CHECK (shop_id = NULLIF(current_setting(''app.shop_id'', true), '''')::int)',
      t
    );
  END LOOP;
END $$;

-- VELORA POS SaaS subscription management

CREATE TABLE IF NOT EXISTS subscription_plans (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  billing_cycle TEXT NOT NULL
    CHECK (billing_cycle IN ('monthly', 'yearly')),
  price_paise BIGINT NOT NULL CHECK (price_paise >= 0),
  duration_days INT NOT NULL CHECK (duration_days > 0),
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (name, billing_cycle)
);

CREATE TABLE IF NOT EXISTS shop_subscriptions (
  id BIGSERIAL PRIMARY KEY,
  shop_id INT NOT NULL REFERENCES shops,
  plan_id INT NOT NULL REFERENCES subscription_plans,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'active', 'expired', 'cancelled', 'past_due')),
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  auto_renew BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS shop_subscriptions_shop
ON shop_subscriptions (shop_id, created_at DESC);

CREATE INDEX IF NOT EXISTS shop_subscriptions_status
ON shop_subscriptions (status, ends_at);

-- Prevent multiple pending or active subscriptions for one shop
CREATE UNIQUE INDEX IF NOT EXISTS one_current_subscription_per_shop
ON shop_subscriptions (shop_id)
WHERE status IN ('pending', 'active');

CREATE TABLE IF NOT EXISTS payment_transactions (
  id BIGSERIAL PRIMARY KEY,
  shop_id INT NOT NULL REFERENCES shops,
  subscription_id BIGINT REFERENCES shop_subscriptions,
  provider TEXT NOT NULL DEFAULT 'razorpay',
  provider_order_id TEXT UNIQUE,
  provider_payment_id TEXT UNIQUE,
  amount_paise BIGINT NOT NULL CHECK (amount_paise >= 0),
  currency TEXT NOT NULL DEFAULT 'INR',
  status TEXT NOT NULL DEFAULT 'created'
    CHECK (status IN ('created', 'pending', 'paid', 'failed', 'refunded')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  paid_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS payment_transactions_shop
ON payment_transactions (shop_id, created_at DESC);

CREATE TABLE IF NOT EXISTS payment_webhook_events (
  id BIGSERIAL PRIMARY KEY,
  provider_event_id TEXT NOT NULL UNIQUE,
  event_type TEXT NOT NULL,
  processed BOOLEAN NOT NULL DEFAULT false,
  received_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  processed_at TIMESTAMPTZ
);

-- Velora Menswear POS (Vellore Edition): self-serve signup, menswear features & system hub

ALTER TABLE customers
ADD COLUMN IF NOT EXISTS measurements JSONB NOT NULL DEFAULT '{}';

CREATE TABLE IF NOT EXISTS shop_signups (
  id BIGSERIAL PRIMARY KEY,
  shop_code TEXT UNIQUE NOT NULL,
  shop_name TEXT NOT NULL,
  city TEXT NOT NULL DEFAULT '',
  owner_name TEXT NOT NULL,
  login_id TEXT NOT NULL,
  email TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  include_demo BOOLEAN NOT NULL DEFAULT true,
  code_hash TEXT NOT NULL,
  attempts INT NOT NULL DEFAULT 0,
  sends INT NOT NULL DEFAULT 1,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS held_bills (
  id BIGSERIAL PRIMARY KEY,
  shop_id INT NOT NULL REFERENCES shops,
  user_id INT NOT NULL REFERENCES users,
  label TEXT NOT NULL DEFAULT 'Parked bill',
  customer_id INT REFERENCES customers,
  salesman_id INT REFERENCES salesmen,
  discount BIGINT NOT NULL DEFAULT 0,
  items JSONB NOT NULL DEFAULT '[]',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS alterations (
  id BIGSERIAL PRIMARY KEY,
  shop_id INT NOT NULL REFERENCES shops,
  customer_id INT REFERENCES customers,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL DEFAULT '',
  bill_id INT REFERENCES bills,
  garment TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  measurements TEXT NOT NULL DEFAULT '',
  tailor_name TEXT NOT NULL DEFAULT '',
  charge BIGINT NOT NULL DEFAULT 0 CHECK (charge >= 0),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','in_progress','ready','delivered')),
  due_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS maintenance_credentials (
  id SERIAL PRIMARY KEY,
  shop_id INT NOT NULL UNIQUE REFERENCES shops,
  technician_email TEXT NOT NULL,
  credential_hash TEXT NOT NULL,
  approval_until TIMESTAMPTZ,
  created_by INT REFERENCES users,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS held_bills_shop ON held_bills (shop_id, created_at DESC);
CREATE INDEX IF NOT EXISTS alterations_shop ON alterations (shop_id, status, due_date);

-- Velora POS Universal Retail Modules: Branches, Suppliers, Purchases, Categories, Units, Variations, Expiry & Customer Tiers

ALTER TABLE variants
ADD COLUMN IF NOT EXISTS expiry_date DATE,
ADD COLUMN IF NOT EXISTS batch_no TEXT NOT NULL DEFAULT '',
ADD COLUMN IF NOT EXISTS unit TEXT NOT NULL DEFAULT 'pcs';

CREATE TABLE IF NOT EXISTS branches (
  id SERIAL PRIMARY KEY,
  shop_id INT NOT NULL REFERENCES shops,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  address TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  gstin TEXT NOT NULL DEFAULT '',
  manager_name TEXT NOT NULL DEFAULT '',
  is_main BOOLEAN NOT NULL DEFAULT false,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (shop_id, code)
);

CREATE TABLE IF NOT EXISTS suppliers (
  id SERIAL PRIMARY KEY,
  shop_id INT NOT NULL REFERENCES shops,
  name TEXT NOT NULL,
  contact_name TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  gstin TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  balance BIGINT NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS purchases (
  id BIGSERIAL PRIMARY KEY,
  shop_id INT NOT NULL REFERENCES shops,
  supplier_id INT REFERENCES suppliers,
  invoice_no TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'received' CHECK (status IN ('draft','ordered','received')),
  items JSONB NOT NULL DEFAULT '[]',
  subtotal BIGINT NOT NULL DEFAULT 0,
  tax BIGINT NOT NULL DEFAULT 0,
  total BIGINT NOT NULL DEFAULT 0,
  paid BIGINT NOT NULL DEFAULT 0,
  note TEXT NOT NULL DEFAULT '',
  purchased_on DATE NOT NULL DEFAULT current_date,
  user_id INT REFERENCES users,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS categories (
  id SERIAL PRIMARY KEY,
  shop_id INT NOT NULL REFERENCES shops,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  color TEXT NOT NULL DEFAULT '#e4a853',
  active BOOLEAN NOT NULL DEFAULT true,
  UNIQUE (shop_id, name)
);

CREATE TABLE IF NOT EXISTS units (
  id SERIAL PRIMARY KEY,
  shop_id INT NOT NULL REFERENCES shops,
  name TEXT NOT NULL,
  short_name TEXT NOT NULL,
  allow_decimal BOOLEAN NOT NULL DEFAULT false,
  active BOOLEAN NOT NULL DEFAULT true,
  UNIQUE (shop_id, short_name)
);

CREATE TABLE IF NOT EXISTS variations (
  id SERIAL PRIMARY KEY,
  shop_id INT NOT NULL REFERENCES shops,
  name TEXT NOT NULL,
  values JSONB NOT NULL DEFAULT '[]',
  active BOOLEAN NOT NULL DEFAULT true,
  UNIQUE (shop_id, name)
);

CREATE TABLE IF NOT EXISTS customer_categories (
  id SERIAL PRIMARY KEY,
  shop_id INT NOT NULL REFERENCES shops,
  name TEXT NOT NULL,
  discount_pct NUMERIC(5,2) NOT NULL DEFAULT 0,
  min_spend BIGINT NOT NULL DEFAULT 0,
  description TEXT NOT NULL DEFAULT '',
  active BOOLEAN NOT NULL DEFAULT true,
  UNIQUE (shop_id, name)
);

ALTER TABLE customers
ADD COLUMN IF NOT EXISTS category_id INT REFERENCES customer_categories;

DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['held_bills','alterations','maintenance_credentials','branches','suppliers','purchases','categories','units','variations','customer_categories'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS shop_isolation ON %I', t);
    EXECUTE format(
      'CREATE POLICY shop_isolation ON %I USING (shop_id = NULLIF(current_setting(''app.shop_id'', true), '''')::int) WITH CHECK (shop_id = NULLIF(current_setting(''app.shop_id'', true), '''')::int)',
      t
    );
  END LOOP;
END $$;
