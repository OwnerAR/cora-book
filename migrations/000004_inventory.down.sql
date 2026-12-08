ALTER TABLE transactions DROP COLUMN IF EXISTS sale_group_id;
DROP TABLE IF EXISTS voucher_sales;
DROP TABLE IF EXISTS voucher_activation_profiles;
DROP TABLE IF EXISTS stock_movements;
DROP TABLE IF EXISTS stock_levels;
DROP TABLE IF EXISTS product_variants;
DROP TYPE IF EXISTS voucher_sale_kind;
DROP TYPE IF EXISTS variant_type;