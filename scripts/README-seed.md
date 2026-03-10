# Seed scripts

## seed-products.sql

Inserts **categories**, an optional **seller** user, and **sample products** you can use to test the app.

### How to run

**Option A – psql**
```bash
psql -U postgres -d ecommerce -f scripts/seed-products.sql
```
(Use your DB user and database name if different.)

**Option B – GUI**  
Open `scripts/seed-products.sql` in pgAdmin, DBeaver, or any PostgreSQL client and run the whole file.

### Before running

1. **Seller for products**  
   Products are linked to seller id `b0000001-0000-4000-8000-000000000001`.
   - Either **create that seller** by uncommenting and fixing the “SEED SELLER” block in the script (enum type names may differ; check your `users` table).
   - Or **use an existing seller**: get their id with  
     `SELECT id FROM users WHERE 'SELLER' = ANY(roles) LIMIT 1;`  
     then replace every `'b0000001-0000-4000-8000-000000000001'` in the products `INSERT` with that id.

2. **Categories**  
   The script inserts 5 categories (Electronics, Clothing, Books, Home & Garden, Sports) with fixed UUIDs. If you already have categories with the same slugs, the `ON CONFLICT (slug) DO NOTHING` will skip them.

### What you get

- **5 categories** (if not already present)
- **17 products** across those categories: different prices, stock (including one with 0 stock), status (mostly APPROVED, one PENDING), and some with/without images so you can “play with” listing, cart, and filters.
