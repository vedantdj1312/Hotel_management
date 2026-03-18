-- ============================================================
-- RestoPOS — PostgreSQL Schema
-- ============================================================

-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- USERS & ROLES
-- ============================================================
CREATE TABLE IF NOT EXISTS roles (
  id SERIAL PRIMARY KEY,
  name VARCHAR(50) UNIQUE NOT NULL,
  permissions JSONB DEFAULT '{}'
);

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role_id INT REFERENCES roles(id),
  phone VARCHAR(20),
  avatar_url TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  last_login TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- OUTLET / RESTAURANT SETTINGS
-- ============================================================
CREATE TABLE IF NOT EXISTS outlet_settings (
  id SERIAL PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  address TEXT,
  phone VARCHAR(20),
  email VARCHAR(150),
  gstin VARCHAR(20),
  fssai VARCHAR(20),
  logo_url TEXT,
  currency VARCHAR(10) DEFAULT 'INR',
  currency_symbol VARCHAR(5) DEFAULT '₹',
  timezone VARCHAR(50) DEFAULT 'Asia/Kolkata',
  cgst_rate NUMERIC(5,2) DEFAULT 2.50,
  sgst_rate NUMERIC(5,2) DEFAULT 2.50,
  service_charge NUMERIC(5,2) DEFAULT 0,
  receipt_footer TEXT,
  printer_type VARCHAR(50) DEFAULT 'thermal_80mm',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- TABLES
-- ============================================================
CREATE TABLE IF NOT EXISTS floor_sections (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  sort_order INT DEFAULT 0
);

CREATE TABLE IF NOT EXISTS tables (
  id SERIAL PRIMARY KEY,
  section_id INT REFERENCES floor_sections(id),
  table_number VARCHAR(10) NOT NULL,
  capacity INT DEFAULT 2,
  status VARCHAR(20) DEFAULT 'available'
    CHECK (status IN ('available','occupied','reserved','dirty','blocked')),
  current_order_id UUID,
  reserved_at TIMESTAMPTZ,
  reserved_for VARCHAR(100),
  occupied_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- MENU
-- ============================================================
CREATE TABLE IF NOT EXISTS menu_categories (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  image_url TEXT,
  sort_order INT DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS menu_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  category_id INT REFERENCES menu_categories(id),
  name VARCHAR(150) NOT NULL,
  description TEXT,
  price NUMERIC(10,2) NOT NULL,
  mrp NUMERIC(10,2),
  is_veg BOOLEAN DEFAULT TRUE,
  is_available BOOLEAN DEFAULT TRUE,
  image_url TEXT,
  prep_time_minutes INT DEFAULT 15,
  calories INT,
  tags TEXT[],
  sort_order INT DEFAULT 0,
  hsn_code VARCHAR(20),
  tax_category VARCHAR(50) DEFAULT 'standard',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS item_variants (
  id SERIAL PRIMARY KEY,
  item_id UUID REFERENCES menu_items(id) ON DELETE CASCADE,
  name VARCHAR(100) NOT NULL,
  price_modifier NUMERIC(10,2) DEFAULT 0,
  is_default BOOLEAN DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS addon_groups (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  is_required BOOLEAN DEFAULT FALSE,
  max_selections INT DEFAULT 1
);

CREATE TABLE IF NOT EXISTS addons (
  id SERIAL PRIMARY KEY,
  group_id INT REFERENCES addon_groups(id),
  name VARCHAR(100) NOT NULL,
  price NUMERIC(10,2) DEFAULT 0,
  is_veg BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS item_addon_groups (
  item_id UUID REFERENCES menu_items(id) ON DELETE CASCADE,
  group_id INT REFERENCES addon_groups(id),
  PRIMARY KEY (item_id, group_id)
);

-- ============================================================
-- CUSTOMERS
-- ============================================================
CREATE TABLE IF NOT EXISTS customers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(100) NOT NULL,
  phone VARCHAR(20) UNIQUE,
  email VARCHAR(150),
  dob DATE,
  anniversary DATE,
  address TEXT,
  loyalty_points INT DEFAULT 0,
  total_orders INT DEFAULT 0,
  total_spent NUMERIC(12,2) DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- ORDERS
-- ============================================================
CREATE TYPE order_type AS ENUM ('dine_in','takeaway','delivery','zomato','swiggy');
CREATE TYPE order_status AS ENUM ('draft','confirmed','cooking','ready','served','settled','cancelled');
CREATE TYPE payment_method AS ENUM ('cash','card','upi','wallet','online','split');

CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_number SERIAL,
  table_id INT REFERENCES tables(id),
  customer_id UUID REFERENCES customers(id),
  order_type order_type NOT NULL DEFAULT 'dine_in',
  status order_status DEFAULT 'confirmed',
  pax INT DEFAULT 1,
  waiter_id UUID REFERENCES users(id),
  subtotal NUMERIC(12,2) DEFAULT 0,
  discount_amount NUMERIC(12,2) DEFAULT 0,
  discount_type VARCHAR(20),
  cgst_amount NUMERIC(12,2) DEFAULT 0,
  sgst_amount NUMERIC(12,2) DEFAULT 0,
  service_charge_amount NUMERIC(12,2) DEFAULT 0,
  grand_total NUMERIC(12,2) DEFAULT 0,
  amount_paid NUMERIC(12,2) DEFAULT 0,
  payment_method payment_method,
  payment_ref VARCHAR(100),
  notes TEXT,
  cancelled_reason TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  settled_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS order_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
  item_id UUID REFERENCES menu_items(id),
  item_name VARCHAR(150) NOT NULL,
  variant_name VARCHAR(100),
  quantity INT NOT NULL DEFAULT 1,
  unit_price NUMERIC(10,2) NOT NULL,
  total_price NUMERIC(10,2) NOT NULL,
  addons JSONB DEFAULT '[]',
  notes TEXT,
  kot_status VARCHAR(20) DEFAULT 'pending'
    CHECK (kot_status IN ('pending','sent','preparing','ready','served')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- KOT (Kitchen Order Tickets)
-- ============================================================
CREATE TABLE IF NOT EXISTS kots (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  kot_number SERIAL,
  order_id UUID REFERENCES orders(id),
  table_id INT REFERENCES tables(id),
  table_number VARCHAR(10),
  order_type order_type,
  status VARCHAR(20) DEFAULT 'pending'
    CHECK (status IN ('pending','preparing','ready','served','cancelled')),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS kot_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  kot_id UUID REFERENCES kots(id) ON DELETE CASCADE,
  order_item_id UUID REFERENCES order_items(id),
  item_name VARCHAR(150) NOT NULL,
  variant_name VARCHAR(100),
  quantity INT NOT NULL,
  addons JSONB DEFAULT '[]',
  notes TEXT,
  status VARCHAR(20) DEFAULT 'pending'
);

-- ============================================================
-- INVENTORY
-- ============================================================
CREATE TABLE IF NOT EXISTS inventory_categories (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL
);

CREATE TABLE IF NOT EXISTS inventory_items (
  id SERIAL PRIMARY KEY,
  category_id INT REFERENCES inventory_categories(id),
  name VARCHAR(150) NOT NULL,
  unit VARCHAR(30) NOT NULL,
  current_stock NUMERIC(10,3) DEFAULT 0,
  min_stock NUMERIC(10,3) DEFAULT 0,
  max_stock NUMERIC(10,3) DEFAULT 0,
  cost_per_unit NUMERIC(10,2) DEFAULT 0,
  supplier_name VARCHAR(150),
  supplier_phone VARCHAR(20),
  last_purchased_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS stock_transactions (
  id SERIAL PRIMARY KEY,
  item_id INT REFERENCES inventory_items(id),
  type VARCHAR(20) CHECK (type IN ('purchase','consumption','adjustment','waste')),
  quantity NUMERIC(10,3) NOT NULL,
  unit_cost NUMERIC(10,2),
  total_cost NUMERIC(12,2),
  reference VARCHAR(100),
  notes TEXT,
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Recipe / consumption mapping
CREATE TABLE IF NOT EXISTS item_recipes (
  id SERIAL PRIMARY KEY,
  menu_item_id UUID REFERENCES menu_items(id) ON DELETE CASCADE,
  inventory_item_id INT REFERENCES inventory_items(id),
  quantity_used NUMERIC(10,4) NOT NULL
);

-- ============================================================
-- OFFERS & DISCOUNTS
-- ============================================================
CREATE TABLE IF NOT EXISTS offers (
  id SERIAL PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  type VARCHAR(30) CHECK (type IN ('percentage','flat','bogo','combo')),
  value NUMERIC(10,2) NOT NULL,
  min_order_amount NUMERIC(10,2) DEFAULT 0,
  applicable_on VARCHAR(30) DEFAULT 'total',
  coupon_code VARCHAR(50) UNIQUE,
  is_active BOOLEAN DEFAULT TRUE,
  valid_from DATE,
  valid_to DATE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- INDEXES
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_table ON orders(table_id);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_kots_created ON kots(created_at);
CREATE INDEX IF NOT EXISTS idx_kots_status ON kots(status);
CREATE INDEX IF NOT EXISTS idx_menu_items_category ON menu_items(category_id);
CREATE INDEX IF NOT EXISTS idx_customers_phone ON customers(phone);
CREATE INDEX IF NOT EXISTS idx_stock_transactions_item ON stock_transactions(item_id);

-- ============================================================
-- UPDATED_AT TRIGGER
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_orders_updated BEFORE UPDATE ON orders
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_menu_items_updated BEFORE UPDATE ON menu_items
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_customers_updated BEFORE UPDATE ON customers
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_inventory_updated BEFORE UPDATE ON inventory_items
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
