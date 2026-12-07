-- =====================================================================
-- DineEase - load_csv.sql : loads the sample data from the CSV files in data/
-- (alternative to sample_data.sql - use ONE of the two, not both)
--
-- 1. mysql -u root -p < database.sql                  (empty tables)
-- 2. run this file FROM THE PROJECT FOLDER with local file loading on:
--      mysql -u root -p --local-infile=1 --default-character-set=utf8mb4 dineease < load_csv.sql
--    The server must allow it too:  SET GLOBAL local_infile = 1;
--    MySQL Workbench: Edit > Preferences > SQL Editor is not enough; add
--    OPT_LOCAL_INFILE=1 under the connection's Advanced > Others, or use the
--    Table Data Import Wizard (right-click a table) on each CSV in the same order.
--
-- CSV format: UTF-8 (with BOM), comma separated, header row, CRLF, empty cell = NULL.
-- Tables are loaded parents-first so every foreign key already exists.
-- =====================================================================
USE dineease;
SET NAMES utf8mb4;

-- users
LOAD DATA LOCAL INFILE 'data/users.csv'
INTO TABLE users
CHARACTER SET utf8mb4
FIELDS TERMINATED BY ',' OPTIONALLY ENCLOSED BY '"'
LINES TERMINATED BY '\r\n'
IGNORE 1 LINES
(user_id, full_name, email, password_hash, @phone, @address, role, is_active, created_at, updated_at)
SET phone = NULLIF(@phone, ''),
    address = NULLIF(@address, '');

-- categories
LOAD DATA LOCAL INFILE 'data/categories.csv'
INTO TABLE categories
CHARACTER SET utf8mb4
FIELDS TERMINATED BY ',' OPTIONALLY ENCLOSED BY '"'
LINES TERMINATED BY '\r\n'
IGNORE 1 LINES
(category_id, category_name, @description, sort_order, is_active)
SET description = NULLIF(@description, '');

-- menu_items
LOAD DATA LOCAL INFILE 'data/menu_items.csv'
INTO TABLE menu_items
CHARACTER SET utf8mb4
FIELDS TERMINATED BY ',' OPTIONALLY ENCLOSED BY '"'
LINES TERMINATED BY '\r\n'
IGNORE 1 LINES
(item_id, category_id, item_name, @description, price, @image_url, is_available, is_active, created_at, updated_at)
SET description = NULLIF(@description, ''),
    image_url = NULLIF(@image_url, '');

-- dining_tables
LOAD DATA LOCAL INFILE 'data/dining_tables.csv'
INTO TABLE dining_tables
CHARACTER SET utf8mb4
FIELDS TERMINATED BY ',' OPTIONALLY ENCLOSED BY '"'
LINES TERMINATED BY '\r\n'
IGNORE 1 LINES
(table_id, table_code, capacity, is_active);

-- vouchers
LOAD DATA LOCAL INFILE 'data/vouchers.csv'
INTO TABLE vouchers
CHARACTER SET utf8mb4
FIELDS TERMINATED BY ',' OPTIONALLY ENCLOSED BY '"'
LINES TERMINATED BY '\r\n'
IGNORE 1 LINES
(voucher_id, code, title, @description, discount_type, discount_value, @max_discount, min_subtotal, @order_type, first_order_only, @usage_limit, @per_user_limit, valid_from, valid_to, is_featured, is_active, @image_url, created_at, updated_at)
SET description = NULLIF(@description, ''),
    max_discount = NULLIF(@max_discount, ''),
    order_type = NULLIF(@order_type, ''),
    usage_limit = NULLIF(@usage_limit, ''),
    per_user_limit = NULLIF(@per_user_limit, ''),
    image_url = NULLIF(@image_url, '');

-- orders
LOAD DATA LOCAL INFILE 'data/orders.csv'
INTO TABLE orders
CHARACTER SET utf8mb4
FIELDS TERMINATED BY ',' OPTIONALLY ENCLOSED BY '"'
LINES TERMINATED BY '\r\n'
IGNORE 1 LINES
(order_id, order_code, user_id, order_type, @table_id, order_status, payment_method, @voucher_id, subtotal, discount_amount, vat_amount, total, @notes, @cancel_reason, @paid_at, created_at, updated_at)
SET table_id = NULLIF(@table_id, ''),
    voucher_id = NULLIF(@voucher_id, ''),
    notes = NULLIF(@notes, ''),
    cancel_reason = NULLIF(@cancel_reason, ''),
    paid_at = NULLIF(@paid_at, '');

-- order_details
LOAD DATA LOCAL INFILE 'data/order_details.csv'
INTO TABLE order_details
CHARACTER SET utf8mb4
FIELDS TERMINATED BY ',' OPTIONALLY ENCLOSED BY '"'
LINES TERMINATED BY '\r\n'
IGNORE 1 LINES
(order_detail_id, order_id, item_id, item_name, quantity, unit_price, line_total);

SELECT 'users' AS table_name, COUNT(*) AS row_count FROM users UNION ALL SELECT 'categories', COUNT(*) FROM categories UNION ALL SELECT 'menu_items', COUNT(*) FROM menu_items UNION ALL SELECT 'dining_tables', COUNT(*) FROM dining_tables UNION ALL SELECT 'vouchers', COUNT(*) FROM vouchers UNION ALL SELECT 'orders', COUNT(*) FROM orders UNION ALL SELECT 'order_details', COUNT(*) FROM order_details;
