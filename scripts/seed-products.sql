-- ============================================================
-- Seed script: Categories + Sample Seller + Products
-- Database: PostgreSQL (ecommerce)
-- Run: psql -U your_user -d ecommerce -f scripts/seed-products.sql
-- Or run in pgAdmin / DBeaver / etc.
-- ============================================================

-- Enable UUID and bcrypt (for optional seller)
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ---------------------------------------------------------------------------
-- 1. CATEGORIES (fixed UUIDs so products can reference them)
-- ---------------------------------------------------------------------------
INSERT INTO categories (id, name, slug, "isActive", "createdAt", "updatedAt")
VALUES
  ('c1000001-0000-4000-8000-000000000001', 'Electronics', 'electronics', true, NOW(), NOW()),
  ('c1000002-0000-4000-8000-000000000002', 'Clothing', 'clothing', true, NOW(), NOW()),
  ('c1000003-0000-4000-8000-000000000003', 'Books', 'books', true, NOW(), NOW()),
  ('c1000004-0000-4000-8000-000000000004', 'Home & Garden', 'home-garden', true, NOW(), NOW()),
  ('c1000005-0000-4000-8000-000000000005', 'Sports', 'sports', true, NOW(), NOW())
ON CONFLICT (slug) DO NOTHING;

-- ---------------------------------------------------------------------------
-- 2. SEED SELLER (optional – only if you need a seller to attach products to)
--    If this fails (e.g. enum type name), create a SELLER user in your app
--    and use that user's id in section 3 instead of the UUID below.
--    Login: seller@example.com / Password123!
-- ---------------------------------------------------------------------------
-- Try with common TypeORM enum type names (uncomment one that matches your DB):
-- INSERT INTO users (id, email, password, provider, "googleId", roles, "isActive", "createdAt", "updatedAt")
-- SELECT
--   'b0000001-0000-4000-8000-000000000001',
--   'seller@example.com',
--   crypt('Password123!', gen_salt('bf')),
--   'LOCAL'::"users_provider_enum",
--   NULL,
--   ARRAY['SELLER']::"users_roles_enum"[],
--   true,
--   NOW(),
--   NOW()
-- WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'seller@example.com');

-- ---------------------------------------------------------------------------
-- 3. PRODUCTS (approved, with variety to play with)
-- ---------------------------------------------------------------------------
INSERT INTO products (
  id, name, description, price, stock, images, status, "isActive",
  "sellerId", "categoryId", "createdAt", "updatedAt"
)
VALUES
-- Electronics
(gen_random_uuid(), 'Wireless Bluetooth Headphones', 'Over-ear noise-cancelling headphones with 30h battery life.', 89.99, 50, '{"https://picsum.photos/400/400?random=1"}', 'APPROVED', true, 'b0000001-0000-4000-8000-000000000001', 'c1000001-0000-4000-8000-000000000001', NOW(), NOW()),
(gen_random_uuid(), 'USB-C Hub 7-in-1', 'Adapter with HDMI, USB 3.0, SD card reader, and power delivery.', 45.00, 120, '{"https://picsum.photos/400/400?random=2"}', 'APPROVED', true, 'b0000001-0000-4000-8000-000000000001', 'c1000001-0000-4000-8000-000000000001', NOW(), NOW()),
(gen_random_uuid(), 'Mechanical Keyboard', 'RGB backlit, Cherry MX switches, programmable keys.', 129.99, 35, '{"https://picsum.photos/400/400?random=3","https://picsum.photos/400/400?random=4"}', 'APPROVED', true, 'b0000001-0000-4000-8000-000000000001', 'c1000001-0000-4000-8000-000000000001', NOW(), NOW()),
(gen_random_uuid(), 'Portable SSD 1TB', 'Fast external storage, USB 3.2, shock resistant.', 109.99, 80, '{"https://picsum.photos/400/400?random=5"}', 'APPROVED', true, 'b0000001-0000-4000-8000-000000000001', 'c1000001-0000-4000-8000-000000000001', NOW(), NOW()),
(gen_random_uuid(), 'Smart Watch Pro', 'Heart rate, GPS, 50m water resistant, 7-day battery.', 199.99, 25, '{}', 'APPROVED', true, 'b0000001-0000-4000-8000-000000000001', 'c1000001-0000-4000-8000-000000000001', NOW(), NOW()),

-- Clothing
(gen_random_uuid(), 'Organic Cotton T-Shirt', 'Unisex, multiple colors, sustainable fabric.', 24.99, 200, '{"https://picsum.photos/400/400?random=6"}', 'APPROVED', true, 'b0000001-0000-4000-8000-000000000001', 'c1000002-0000-4000-8000-000000000002', NOW(), NOW()),
(gen_random_uuid(), 'Running Sneakers', 'Lightweight, breathable, cushioned sole.', 79.99, 60, '{"https://picsum.photos/400/400?random=7","https://picsum.photos/400/400?random=8"}', 'APPROVED', true, 'b0000001-0000-4000-8000-000000000001', 'c1000002-0000-4000-8000-000000000002', NOW(), NOW()),
(gen_random_uuid(), 'Winter Parka', 'Waterproof, insulated, hood with fur trim.', 189.99, 30, '{"https://picsum.photos/400/400?random=9"}', 'APPROVED', true, 'b0000001-0000-4000-8000-000000000001', 'c1000002-0000-4000-8000-000000000002', NOW(), NOW()),

-- Books
(gen_random_uuid(), 'Clean Code by Robert Martin', 'A Handbook of Agile Software Craftsmanship.', 39.99, 100, '{"https://picsum.photos/400/400?random=10"}', 'APPROVED', true, 'b0000001-0000-4000-8000-000000000001', 'c1000003-0000-4000-8000-000000000003', NOW(), NOW()),
(gen_random_uuid(), 'The Pragmatic Programmer', 'Your Journey To Mastery, 20th Anniversary Edition.', 44.99, 75, '{}', 'APPROVED', true, 'b0000001-0000-4000-8000-000000000001', 'c1000003-0000-4000-8000-000000000003', NOW(), NOW()),
(gen_random_uuid(), 'Design Patterns: Gang of Four', 'Elements of Reusable Object-Oriented Software.', 54.99, 40, '{"https://picsum.photos/400/400?random=11"}', 'APPROVED', true, 'b0000001-0000-4000-8000-000000000001', 'c1000003-0000-4000-8000-000000000003', NOW(), NOW()),

-- Home & Garden
(gen_random_uuid(), 'LED Desk Lamp', 'Dimmable, USB charging port, 3 color temperatures.', 34.99, 90, '{"https://picsum.photos/400/400?random=12"}', 'APPROVED', true, 'b0000001-0000-4000-8000-000000000001', 'c1000004-0000-4000-8000-000000000004', NOW(), NOW()),
(gen_random_uuid(), 'Succulent Set of 3', 'Low maintenance indoor plants in ceramic pots.', 29.99, 0, '{"https://picsum.photos/400/400?random=13"}', 'APPROVED', true, 'b0000001-0000-4000-8000-000000000001', 'c1000004-0000-4000-8000-000000000004', NOW(), NOW()),
(gen_random_uuid(), 'Stainless Steel Water Bottle', '1L, vacuum insulated, BPA free.', 28.00, 150, '{}', 'APPROVED', true, 'b0000001-0000-4000-8000-000000000001', 'c1000004-0000-4000-8000-000000000004', NOW(), NOW()),

-- Sports
(gen_random_uuid(), 'Yoga Mat 6mm', 'Non-slip, eco-friendly TPE, with carrying strap.', 32.99, 70, '{"https://picsum.photos/400/400?random=14"}', 'APPROVED', true, 'b0000001-0000-4000-8000-000000000001', 'c1000005-0000-4000-8000-000000000005', NOW(), NOW()),
(gen_random_uuid(), 'Resistance Bands Set', '5 levels, includes door anchor and bag.', 24.99, 110, '{"https://picsum.photos/400/400?random=15","https://picsum.photos/400/400?random=16"}', 'APPROVED', true, 'b0000001-0000-4000-8000-000000000001', 'c1000005-0000-4000-8000-000000000005', NOW(), NOW()),
(gen_random_uuid(), 'Running Armband', 'Fits phones up to 6.5", reflective strip.', 14.99, 200, '{}', 'PENDING', true, 'b0000001-0000-4000-8000-000000000001', 'c1000005-0000-4000-8000-000000000005', NOW(), NOW());

-- ============================================================
-- If you already have users/categories: replace seller and category IDs
-- Get your seller ID:  SELECT id FROM users WHERE 'SELLER' = ANY(roles) LIMIT 1;
-- Get category IDs:     SELECT id, slug FROM categories;
-- Then run only the INSERT INTO products ... using your IDs.
-- ============================================================
