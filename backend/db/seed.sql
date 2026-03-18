-- ============================================================
-- RestoPOS — Seed Data
-- ============================================================

-- Roles
INSERT INTO roles (name, permissions) VALUES
  ('admin',   '{"all": true}'),
  ('manager', '{"orders":true,"menu":true,"reports":true,"inventory":true,"customers":true}'),
  ('cashier', '{"orders":true,"billing":true,"customers":true}'),
  ('waiter',  '{"orders":true,"tables":true}'),
  ('chef',    '{"kot":true}')
ON CONFLICT DO NOTHING;

-- Users (password = name + "123" bcrypt hashed via: node -e "console.log(require('bcryptjs').hashSync('admin123',10))")
INSERT INTO users (name, email, password_hash, role_id, phone) VALUES
  ('Admin User',   'admin@restpos.com',   '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lFDW', 1, '9876543210'),
  ('Ravi Manager', 'manager@restpos.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lFDW', 2, '9876543211'),
  ('Priya Cashier','cashier@restpos.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lFDW', 3, '9876543212')
ON CONFLICT DO NOTHING;

-- Outlet Settings
INSERT INTO outlet_settings (name, address, phone, email, gstin, fssai, currency, cgst_rate, sgst_rate)
VALUES (
  'The Grand Spice Kitchen',
  '123, MG Road, Andheri West, Mumbai - 400053',
  '+91 98765 43210',
  'info@grandspice.com',
  '27AABCU9603R1ZX',
  '10016011001126',
  'INR', 2.50, 2.50
) ON CONFLICT DO NOTHING;

-- Floor Sections
INSERT INTO floor_sections (name, sort_order) VALUES
  ('Ground Floor', 1), ('First Floor', 2), ('Rooftop', 3)
ON CONFLICT DO NOTHING;

-- Tables
INSERT INTO tables (section_id, table_number, capacity, status) VALUES
  (1,'T1',2,'available'),(1,'T2',4,'occupied'),(1,'T3',4,'available'),
  (1,'T4',6,'reserved'),(1,'T5',2,'dirty'),(1,'T6',4,'available'),
  (1,'T7',2,'occupied'),(1,'T8',8,'available'),(1,'T9',4,'occupied'),
  (2,'T10',4,'available'),(2,'T11',6,'available'),(2,'T12',2,'occupied'),
  (3,'T13',4,'available'),(3,'T14',6,'reserved'),(3,'T15',4,'available')
ON CONFLICT DO NOTHING;

-- Menu Categories
INSERT INTO menu_categories (name, sort_order) VALUES
  ('Starters',    1), ('Main Course',  2), ('Breads',      3),
  ('Rice & Biryani',4),('Beverages',   5), ('Desserts',    6),
  ('Combos',      7), ('Chinese',      8)
ON CONFLICT DO NOTHING;

-- Menu Items
INSERT INTO menu_items (category_id, name, price, is_veg, prep_time_minutes, tags) VALUES
  (1,'Veg Spring Rolls',140,true,10,ARRAY['popular','bestseller']),
  (1,'Paneer Tikka',260,true,20,ARRAY['popular']),
  (1,'Chicken Tikka',300,false,20,ARRAY['bestseller']),
  (1,'Hara Bhara Kabab',160,true,15,ARRAY['healthy']),
  (1,'Samosa (2 pcs)',80,true,5,ARRAY['quick']),
  (1,'Chicken Wings',280,false,20,ARRAY['spicy']),
  (2,'Paneer Butter Masala',280,true,20,ARRAY['bestseller','popular']),
  (2,'Dal Makhani',220,true,25,ARRAY['must-try']),
  (2,'Kadai Paneer',260,true,20,ARRAY['spicy']),
  (2,'Chicken Tikka Masala',320,false,20,ARRAY['bestseller']),
  (2,'Butter Chicken',320,false,20,ARRAY['popular']),
  (2,'Rogan Josh',360,false,25,ARRAY['spicy']),
  (2,'Palak Paneer',240,true,20,ARRAY['healthy']),
  (2,'Mutton Curry',420,false,35,ARRAY['must-try']),
  (3,'Butter Naan',45,true,10,ARRAY[]),
  (3,'Garlic Naan',55,true,10,ARRAY['popular']),
  (3,'Paratha',40,true,8,ARRAY[]),
  (3,'Tandoori Roti',35,true,8,ARRAY[]),
  (3,'Laccha Paratha',60,true,10,ARRAY[]),
  (4,'Jeera Rice',120,true,15,ARRAY[]),
  (4,'Veg Biryani',220,true,25,ARRAY['bestseller']),
  (4,'Chicken Biryani',280,false,30,ARRAY['bestseller','popular']),
  (4,'Mutton Biryani',380,false,35,ARRAY['must-try']),
  (4,'Veg Pulao',180,true,20,ARRAY[]),
  (5,'Masala Chai',40,true,5,ARRAY[]),
  (5,'Mango Lassi',90,true,5,ARRAY['popular']),
  (5,'Cold Coffee',120,true,8,ARRAY[]),
  (5,'Fresh Lime Soda',70,true,5,ARRAY[]),
  (5,'Pineapple Juice',100,true,5,ARRAY[]),
  (6,'Gulab Jamun',80,true,5,ARRAY['popular']),
  (6,'Kulfi',100,true,5,ARRAY[]),
  (6,'Rasmalai',120,true,5,ARRAY['must-try']),
  (6,'Ice Cream',90,true,2,ARRAY[]);

-- Inventory Categories
INSERT INTO inventory_categories (name) VALUES
  ('Vegetables'),('Dairy'),('Meat & Poultry'),('Grains & Pulses'),
  ('Spices'),('Oils & Condiments'),('Beverages')
ON CONFLICT DO NOTHING;

-- Inventory Items
INSERT INTO inventory_items (category_id, name, unit, current_stock, min_stock, max_stock, cost_per_unit) VALUES
  (1,'Tomatoes','kg',14,5,30,40),(1,'Onions','kg',18,8,40,25),
  (1,'Potatoes','kg',22,10,50,20),(1,'Capsicum','kg',6,3,15,60),
  (1,'Spinach','kg',4,2,10,50),(2,'Paneer','kg',5,3,15,280),
  (2,'Butter','kg',3,2,8,520),(2,'Cream','ltr',4,2,12,80),
  (2,'Milk','ltr',10,5,20,55),(3,'Chicken','kg',12,5,30,180),
  (3,'Mutton','kg',6,3,20,520),(4,'Basmati Rice','kg',25,10,60,90),
  (4,'Dal (Mixed)','kg',8,4,20,85),(4,'Flour (Maida)','kg',12,5,30,45),
  (5,'Garam Masala','kg',2,0.5,5,600),(5,'Turmeric','kg',1.5,0.5,4,200),
  (6,'Cooking Oil','ltr',8,3,20,120),(6,'Ghee','kg',3,1,8,650)
ON CONFLICT DO NOTHING;

-- Sample Customers
INSERT INTO customers (name, phone, email, loyalty_points, total_orders, total_spent) VALUES
  ('Rahul Sharma',   '9876501234','rahul@gmail.com',  842, 24, 8420),
  ('Priya Mehta',    '9876502345','priya@gmail.com',  620, 18, 6200),
  ('Amit Kumar',     '9876503456','amit@yahoo.com',   1250,35, 12500),
  ('Sneha Joshi',    '9876504567','sneha@gmail.com',  310,  9, 3100),
  ('Vikram Singh',   '9876505678','vikram@gmail.com', 1560,42, 15600),
  ('Anjali Patel',   '9876506789','anjali@gmail.com', 480, 14, 4800),
  ('Suresh Nair',    '9876507890','suresh@gmail.com', 920, 28, 9200)
ON CONFLICT DO NOTHING;

-- Offers
INSERT INTO offers (name, type, value, coupon_code, is_active, min_order_amount) VALUES
  ('Happy Hours 20% Off', 'percentage', 20, 'HAPPY20', true, 200),
  ('Flat ₹50 Off',        'flat',       50, 'FLAT50',  true, 300),
  ('Weekend Special 15%', 'percentage', 15, 'WEEKEND', true, 400)
ON CONFLICT DO NOTHING;
