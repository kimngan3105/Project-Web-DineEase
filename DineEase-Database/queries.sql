-- =====================================================================
-- DineEase - queries.sql : SQL for the backend (Tasks 6-9)
--
-- How to read this file
--   * Every query is runnable as-is in MySQL Workbench against the sample
--     data: input values are session variables (SET @x = ...).
--   * In the backend, replace each @variable by a "?" parameter of a
--     PreparedStatement / JPA query. NEVER concatenate user input into SQL.
--   * Column aliases (AS id, AS name, ...) already match the JSON field
--     names used by the frontend, so a row can be mapped 1:1 to a DTO.
--   * Running the WHOLE file changes the sample data (it registers test
--     users, creates one order, cancels orders 17 and 19, confirms order 20).
--     Re-import database.sql + sample_data.sql afterwards for a clean state.
--   * Password checking is NOT done in SQL: load password_hash by email,
--     then compare with BCrypt in the backend.
--
-- Sections
--   6. Users       7. Menu & categories       8. Tables, vouchers, orders
--   9. Dashboard   (the full order-creation transaction is in 8.3)
-- =====================================================================
USE dineease;
SET NAMES utf8mb4;

-- =====================================================================
-- 6. USERS
-- =====================================================================

-- 6.1 Register a new customer (POST /auth/register)
--     The backend hashes the password first. A duplicate email fails with
--     error 1062 (Duplicate entry ... for key 'users.uq_users_email'):
--     return it as fieldErrors [{field:'email', message:'Email already exists'}].
SET @full_name = 'Query Test User', @email = 'query.test@example.com',
    @password_hash = '$2a$10$abcdefghijklmnopqrstuuK0xX0R9oMvJm2Wq0v7p6Y8c2xH0b1y.', -- example only
    @phone = '0987654321';
INSERT INTO users (full_name, email, password_hash, phone, role)
VALUES (@full_name, @email, @password_hash, @phone, 'CUSTOMER');
SET @new_user_id = LAST_INSERT_ID();

-- 6.2 Check whether an email is already used (friendlier error before insert)
SELECT EXISTS (SELECT 1 FROM users WHERE email = @email) AS email_taken;

-- 6.3 Login: find the account by email (POST /auth/login)
--     Reject when no row, when is_active = FALSE, or when BCrypt fails.
SET @email = 'ha.nguyen@example.com';
SELECT user_id AS id, full_name AS fullName, email, password_hash AS passwordHash,
       role, is_active AS active
FROM users
WHERE email = @email;

-- 6.4 Current user / profile (GET /auth/me, GET /users/me)
SET @user_id = 4;
SELECT user_id AS id, full_name AS fullName, email, phone, address, role,
       created_at AS createdAt
FROM users
WHERE user_id = @user_id;

-- 6.5 Update own profile (PUT /users/me) - email and role cannot change here
SET @user_id = @new_user_id, @full_name = 'Query Test User Edited',
    @phone = '0987000111', @address = '1 Test Street, Thu Duc City';
UPDATE users
SET full_name = @full_name, phone = @phone, address = NULLIF(@address, '')
WHERE user_id = @user_id;

-- 6.6 Change password (backend verifies the old password with BCrypt first)
SET @password_hash = '$2a$10$zyxwvutsrqponmlkjihgfeuK0xX0R9oMvJm2Wq0v7p6Y8c2xH0b1y.';
UPDATE users SET password_hash = @password_hash WHERE user_id = @user_id;

-- 6.7 Admin: list customers with their order count and total spent (PAID only)
SELECT u.user_id AS id, u.full_name AS fullName, u.email, u.phone, u.is_active AS active,
       u.created_at AS createdAt,
       COUNT(o.order_id)                                         AS orderCount,
       COALESCE(SUM(CASE WHEN o.order_status = 'PAID' THEN o.total END), 0) AS totalSpent
FROM users u
LEFT JOIN orders o ON o.user_id = u.user_id
WHERE u.role = 'CUSTOMER'
GROUP BY u.user_id
ORDER BY u.created_at DESC;

-- 6.8 Admin: list staff and admin accounts
SELECT user_id AS id, full_name AS fullName, email, phone, role, is_active AS active
FROM users
WHERE role IN ('STAFF', 'ADMIN')
ORDER BY role, full_name;

-- 6.9 Admin: create a staff account
SET @full_name = 'Query Test Staff', @email = 'query.staff@dineease.vn', @phone = '0909999999';
INSERT INTO users (full_name, email, password_hash, phone, role)
VALUES (@full_name, @email, @password_hash, @phone, 'STAFF');
SET @new_staff_id = LAST_INSERT_ID();

-- 6.10 Admin: change a role / lock or unlock an account
--      (rule: an admin cannot lock or demote their own account - check in backend)
SET @target_user_id = @new_staff_id, @role = 'STAFF', @active = FALSE;
UPDATE users SET role = @role, is_active = @active WHERE user_id = @target_user_id;

-- 6.11 Search users by name, email or phone (admin user page)
SET @keyword = 'nguyen';
SELECT user_id AS id, full_name AS fullName, email, phone, role, is_active AS active
FROM users
WHERE full_name LIKE CONCAT('%', @keyword, '%')
   OR email     LIKE CONCAT('%', @keyword, '%')
   OR phone     LIKE CONCAT('%', @keyword, '%')
ORDER BY full_name;

-- =====================================================================
-- 7. MENU AND CATEGORIES
-- =====================================================================

-- 7.1 Active categories for the filter chips (GET /categories)
SELECT category_id AS id, category_name AS name, description
FROM categories
WHERE is_active = TRUE
ORDER BY sort_order, category_name;

-- 7.2 Customer menu with optional category filter and accent-free search
--     (GET /menu-items?categoryId=&q=). Pass NULL for a missing filter.
--     Sold-out items ARE returned (frontend shows "Currently sold out");
--     removed items (is_active = FALSE) and items of hidden categories are not.
--     item_name_search has đ->d, the ai_ci collation ignores the other accents,
--     so q = 'pho' finds 'Phở' and q = 'dau hu' finds 'Đậu Hũ'.
SET @category_id = NULL, @q = 'pho';
SELECT m.item_id AS id, m.item_name AS name, m.description, m.price,
       m.image_url AS imageUrl, m.is_available AS available,
       m.category_id AS categoryId, c.category_name AS categoryName
FROM menu_items m
JOIN categories c ON c.category_id = m.category_id
WHERE m.is_active = TRUE
  AND c.is_active = TRUE
  AND (@category_id IS NULL OR m.category_id = @category_id)
  AND (@q IS NULL OR @q = ''
       OR m.item_name_search LIKE CONCAT('%', REPLACE(REPLACE(@q, 'đ', 'd'), 'Đ', 'D'), '%'))
ORDER BY c.sort_order, m.is_available DESC, m.item_name;

-- 7.3 Only dishes that can be ordered right now
SELECT m.item_id AS id, m.item_name AS name, m.price, c.category_name AS categoryName
FROM menu_items m
JOIN categories c ON c.category_id = m.category_id
WHERE m.is_available = TRUE AND m.is_active = TRUE AND c.is_active = TRUE
ORDER BY c.sort_order, m.item_name;

-- 7.4 Menu of one category
SET @category_id = 2;
SELECT item_id AS id, item_name AS name, price, is_available AS available
FROM menu_items
WHERE category_id = @category_id AND is_active = TRUE
ORDER BY item_name;

-- 7.5 One dish (detail modal / admin edit form)
SET @item_id = 6;
SELECT m.item_id AS id, m.item_name AS name, m.description, m.price, m.image_url AS imageUrl,
       m.is_available AS available, m.is_active AS active,
       m.category_id AS categoryId, c.category_name AS categoryName,
       m.created_at AS createdAt, m.updated_at AS updatedAt
FROM menu_items m
JOIN categories c ON c.category_id = m.category_id
WHERE m.item_id = @item_id;

-- 7.6 Admin: full menu including sold-out and removed dishes, with sales count
SELECT m.item_id AS id, m.item_name AS name, c.category_name AS categoryName, m.price,
       m.is_available AS available, m.is_active AS active,
       COALESCE(SUM(d.quantity), 0) AS timesOrdered
FROM menu_items m
JOIN categories c ON c.category_id = m.category_id
LEFT JOIN order_details d ON d.item_id = m.item_id
GROUP BY m.item_id
ORDER BY c.sort_order, m.item_name;

-- 7.7 Admin: add a dish (fails with 1452 if the category does not exist,
--     with 3819 chk_menu_items_price if the price is negative)
SET @category_id = 6, @item_name = 'Query Test Dessert', @description = 'Test only',
    @price = 32000, @image_url = NULL;
INSERT INTO menu_items (category_id, item_name, description, price, image_url)
VALUES (@category_id, @item_name, @description, @price, @image_url);
SET @new_item_id = LAST_INSERT_ID();

-- 7.8 Admin: update a dish (old orders keep their own unit_price)
SET @item_id = @new_item_id, @price = 34000;
UPDATE menu_items
SET category_id = @category_id, item_name = @item_name, description = @description,
    price = @price, image_url = @image_url
WHERE item_id = @item_id;

-- 7.9 Staff/Admin: mark a dish sold out / available again
SET @available = FALSE;
UPDATE menu_items SET is_available = @available WHERE item_id = @item_id;

-- 7.10 Admin: "delete" a dish. Dishes that appear in orders must not be
--      deleted (FK RESTRICT), so the backend always soft-deletes:
UPDATE menu_items SET is_active = FALSE, is_available = FALSE WHERE item_id = @item_id;
--      A dish that was never ordered may be deleted for real:
DELETE FROM menu_items
WHERE item_id = @item_id
  AND NOT EXISTS (SELECT 1 FROM order_details d WHERE d.item_id = @item_id);

-- 7.11 Admin: categories with dish counts
SELECT c.category_id AS id, c.category_name AS name, c.description, c.sort_order AS sortOrder,
       c.is_active AS active, COUNT(m.item_id) AS itemCount
FROM categories c
LEFT JOIN menu_items m ON m.category_id = c.category_id AND m.is_active = TRUE
GROUP BY c.category_id
ORDER BY c.sort_order;

-- 7.12 Admin: add / update / hide a category
SET @category_name = 'Query Test Category', @description = 'Test only', @sort_order = 99;
INSERT INTO categories (category_name, description, sort_order)
VALUES (@category_name, @description, @sort_order);
SET @new_category_id = LAST_INSERT_ID();
UPDATE categories SET description = 'Edited', is_active = FALSE WHERE category_id = @new_category_id;
--      Deleting a category that still has dishes fails (FK RESTRICT, error 1451):
DELETE FROM categories
WHERE category_id = @new_category_id
  AND NOT EXISTS (SELECT 1 FROM menu_items m WHERE m.category_id = @new_category_id);

-- =====================================================================
-- 8. TABLES, VOUCHERS AND ORDERS
-- =====================================================================

-- 8.1 Tables for the checkout drop-down (GET /tables)
SELECT table_id AS id, table_code AS code, capacity
FROM dining_tables
WHERE is_active = TRUE
ORDER BY table_code;

-- 8.2a Voucher list for the home page (GET /vouchers):
--      active now or upcoming; expired and disabled codes are hidden.
SELECT code, title, description, discount_type AS type, discount_value AS value,
       max_discount AS maxDiscount, min_subtotal AS minSubtotal, order_type AS orderType,
       first_order_only AS firstOrderOnly, valid_from AS validFrom, valid_to AS validTo,
       is_featured AS featured, image_url AS imageUrl,
       CASE WHEN valid_from > NOW() THEN 'UPCOMING' ELSE 'ACTIVE' END AS status
FROM vouchers
WHERE is_active = TRUE AND valid_to >= NOW()
ORDER BY status, is_featured DESC, valid_to;

-- 8.2b Validate a voucher for a cart (POST /vouchers/validate and again
--      inside order creation). Returns one row; error_code NULL = valid.
--      The backend turns error_code into the VOUCHER_* error the frontend expects.
SET @code = 'LUNCH15', @user_id = 7, @subtotal = 345000, @order_type = 'DINE_IN';
SELECT v.voucher_id, v.code, v.title,
       CASE
         WHEN v.is_active = FALSE                          THEN 'VOUCHER_INACTIVE'
         WHEN NOW() < v.valid_from                         THEN 'VOUCHER_NOT_STARTED'
         WHEN NOW() > v.valid_to                           THEN 'VOUCHER_EXPIRED'
         WHEN v.order_type IS NOT NULL AND v.order_type <> @order_type THEN 'VOUCHER_ORDER_TYPE'
         WHEN @subtotal < v.min_subtotal                   THEN 'VOUCHER_MIN_SUBTOTAL'
         WHEN v.first_order_only AND user_orders.cnt > 0   THEN 'VOUCHER_FIRST_ORDER_ONLY'
         WHEN v.usage_limit IS NOT NULL AND total_uses.cnt >= v.usage_limit THEN 'VOUCHER_USAGE_LIMIT'
         WHEN v.per_user_limit IS NOT NULL AND user_uses.cnt >= v.per_user_limit THEN 'VOUCHER_USER_LIMIT'
         ELSE NULL
       END AS error_code,
       ROUND(LEAST(@subtotal,
             CASE WHEN v.discount_type = 'PERCENT'
                  THEN LEAST(@subtotal * v.discount_value / 100, COALESCE(v.max_discount, @subtotal))
                  ELSE v.discount_value END)) AS discount
FROM vouchers v
-- cancelled orders do not count as "used"
CROSS JOIN (SELECT COUNT(*) AS cnt FROM orders
            WHERE user_id = @user_id AND order_status <> 'CANCELLED') AS user_orders
CROSS JOIN (SELECT COUNT(*) AS cnt FROM orders o JOIN vouchers x ON x.voucher_id = o.voucher_id
            WHERE x.code = @code AND o.order_status <> 'CANCELLED') AS total_uses
CROSS JOIN (SELECT COUNT(*) AS cnt FROM orders o JOIN vouchers x ON x.voucher_id = o.voucher_id
            WHERE x.code = @code AND o.user_id = @user_id AND o.order_status <> 'CANCELLED') AS user_uses
WHERE v.code = @code;
-- No row at all  ->  VOUCHER_NOT_FOUND

-- 8.3 CREATE AN ORDER (POST /orders) - must run as ONE transaction.
--     Body: { orderType, tableId, note, paymentMethod, voucherCode,
--             items: [{menuItemId, quantity}] }
--     Prices are read from menu_items, never trusted from the browser.
SET @user_id = 5, @order_type = 'TAKEAWAY', @table_id = NULL,
    @payment_method = 'CASH', @note = 'Query file test order';
START TRANSACTION;

-- step 1: order header with zero amounts and a temporary unique code
INSERT INTO orders (order_code, user_id, order_type, table_id, payment_method, notes,
                    subtotal, discount_amount, vat_amount, total)
VALUES (CONCAT('TMP-', UUID_SHORT()), @user_id, @order_type, @table_id, @payment_method,
        NULLIF(@note, ''), 0, 0, 0, 0);
SET @order_id = LAST_INSERT_ID();

-- step 2: one INSERT per cart line. Copies the CURRENT price and name.
--         If ROW_COUNT() = 0 the dish is missing / sold out / removed:
--         the backend must ROLLBACK and return an error.
SET @item_id = 19, @quantity = 2;
INSERT INTO order_details (order_id, item_id, item_name, quantity, unit_price, line_total)
SELECT @order_id, m.item_id, m.item_name, @quantity, m.price, m.price * @quantity
FROM menu_items m
JOIN categories c ON c.category_id = m.category_id
WHERE m.item_id = @item_id AND m.is_available = TRUE AND m.is_active = TRUE AND c.is_active = TRUE;
SELECT ROW_COUNT() AS inserted_line;   -- must be 1

SET @item_id = 30, @quantity = 1;
INSERT INTO order_details (order_id, item_id, item_name, quantity, unit_price, line_total)
SELECT @order_id, m.item_id, m.item_name, @quantity, m.price, m.price * @quantity
FROM menu_items m
JOIN categories c ON c.category_id = m.category_id
WHERE m.item_id = @item_id AND m.is_available = TRUE AND m.is_active = TRUE AND c.is_active = TRUE;
SELECT ROW_COUNT() AS inserted_line;   -- must be 1

-- step 3: subtotal from the saved lines
SELECT SUM(line_total) INTO @subtotal FROM order_details WHERE order_id = @order_id;

-- step 4: voucher (run 8.2b with this @subtotal; if error_code is not NULL,
--         ROLLBACK and return it). No voucher here:
SET @voucher_id = NULL, @discount = 0;

-- step 5: VAT 10% on the amount after discount, final code and totals
SET @vat = ROUND((@subtotal - @discount) * 0.10);
UPDATE orders
SET order_code      = CONCAT('DE-', DATE_FORMAT(created_at, '%Y%m%d'), '-', LPAD(order_id, 4, '0')),
    voucher_id      = @voucher_id,
    subtotal        = @subtotal,
    discount_amount = @discount,
    vat_amount      = @vat,
    total           = @subtotal - @discount + @vat
WHERE order_id = @order_id;

COMMIT;
-- (On ANY error in steps 1-5: ROLLBACK; nothing is saved.)

-- 8.4 One order header (GET /orders/{id}); customers may only read their own:
--     add "AND o.user_id = @user_id" for the CUSTOMER role.
SET @order_id = 1;
SELECT o.order_id AS id, o.order_code AS orderCode, o.order_status AS status,
       o.order_type AS orderType, t.table_code AS tableCode, o.payment_method AS paymentMethod,
       v.code AS voucherCode, o.notes AS note,
       o.subtotal, o.discount_amount AS discount, o.vat_amount AS vatAmount, o.total,
       o.cancel_reason AS cancelReason, o.created_at AS createdAt, o.updated_at AS updatedAt,
       u.full_name AS customerName, u.phone AS customerPhone
FROM orders o
JOIN users u              ON u.user_id   = o.user_id
LEFT JOIN dining_tables t ON t.table_id  = o.table_id
LEFT JOIN vouchers v      ON v.voucher_id = o.voucher_id
WHERE o.order_id = @order_id;

-- 8.5 Lines of an order (the "items" array of the order JSON)
SELECT d.item_id AS menuItemId, d.item_name AS itemName, d.quantity,
       d.unit_price AS unitPrice, d.line_total AS lineTotal
FROM order_details d
WHERE d.order_id = @order_id
ORDER BY d.order_detail_id;

-- 8.6 My orders, newest first, paged (GET /orders/my?size=50&page=0)
SET @user_id = 4, @size = 50, @offset = 0;
SELECT o.order_id AS id, o.order_code AS orderCode, o.order_status AS status,
       o.order_type AS orderType, o.total, o.created_at AS createdAt,
       GROUP_CONCAT(CONCAT(d.quantity, ' × ', d.item_name)
                    ORDER BY d.order_detail_id SEPARATOR ', ') AS itemsSummary
FROM orders o
JOIN order_details d ON d.order_id = o.order_id
WHERE o.user_id = @user_id
GROUP BY o.order_id
ORDER BY o.created_at DESC
LIMIT 50 OFFSET 0;        -- backend: LIMIT ? OFFSET ?  (@size, @offset)
--     Total for the page object (data.totalElements):
SELECT COUNT(*) AS totalElements FROM orders WHERE user_id = @user_id;

-- 8.7 Customer cancels: only own order and only while PENDING.
--     Affected rows = 0 -> return 409 "The restaurant has already confirmed
--     this order, so it can no longer be cancelled".
SET @order_id = 19, @user_id = 11;
UPDATE orders
SET order_status = 'CANCELLED', cancel_reason = 'Customer cancelled before confirmation'
WHERE order_id = @order_id AND user_id = @user_id AND order_status = 'PENDING';
SELECT ROW_COUNT() AS cancelled;

-- 8.8 Staff moves an order one step forward. @from is the status the
--     backend expects now; the WHERE makes the update safe if two staff
--     click at the same time (second one gets 0 rows).
--     Allowed: PENDING->CONFIRMED->PREPARING->READY->SERVED->PAID
SET @order_id = 20, @from = 'PENDING', @to = 'CONFIRMED';
UPDATE orders
SET order_status = @to,
    paid_at = CASE WHEN @to = 'PAID' THEN NOW() ELSE paid_at END
WHERE order_id = @order_id AND order_status = @from
  AND (@from, @to) IN (('PENDING','CONFIRMED'), ('CONFIRMED','PREPARING'), ('PREPARING','READY'),
                       ('READY','SERVED'), ('SERVED','PAID'));
SELECT ROW_COUNT() AS updated;

-- 8.9 Staff rejects / cancels (allowed while PENDING or CONFIRMED, reason required)
SET @order_id = 17, @reason = 'Rejected by staff: out of bread';
UPDATE orders
SET order_status = 'CANCELLED', cancel_reason = @reason
WHERE order_id = @order_id AND order_status IN ('PENDING', 'CONFIRMED');
SELECT ROW_COUNT() AS cancelled;

-- 8.10 Kitchen / staff board: all open orders, oldest first
SELECT o.order_id AS id, o.order_code AS orderCode, o.order_status AS status,
       o.order_type AS orderType, t.table_code AS tableCode, u.full_name AS customerName,
       o.total, o.notes AS note, o.created_at AS createdAt,
       TIMESTAMPDIFF(MINUTE, o.created_at, NOW()) AS minutesWaiting
FROM orders o
JOIN users u              ON u.user_id  = o.user_id
LEFT JOIN dining_tables t ON t.table_id = o.table_id
WHERE o.order_status IN ('PENDING', 'CONFIRMED', 'PREPARING', 'READY', 'SERVED')
ORDER BY FIELD(o.order_status, 'PENDING', 'CONFIRMED', 'PREPARING', 'READY', 'SERVED'), o.created_at;

-- 8.11 Pending orders only (new-order notification badge)
SELECT order_id AS id, order_code AS orderCode, created_at AS createdAt
FROM orders WHERE order_status = 'PENDING' ORDER BY created_at;

-- 8.12 Admin order list with filters (status, date range). NULL = no filter.
SET @status = NULL, @date_from = '2026-11-01', @date_to = '2026-11-30';
SELECT o.order_id AS id, o.order_code AS orderCode, u.full_name AS customerName,
       o.order_type AS orderType, o.order_status AS status, o.total, o.created_at AS createdAt
FROM orders o
JOIN users u ON u.user_id = o.user_id
WHERE (@status IS NULL OR o.order_status = @status)
  AND o.created_at >= @date_from
  AND o.created_at <  @date_to + INTERVAL 1 DAY
ORDER BY o.created_at DESC;

-- =====================================================================
-- 9. DASHBOARD (revenue = PAID orders only)
-- =====================================================================

-- 9.1 Summary cards
SELECT COUNT(*)                                         AS totalOrders,
       SUM(order_status = 'PENDING')                    AS pendingOrders,
       SUM(order_status IN ('CONFIRMED','PREPARING','READY','SERVED')) AS inProgressOrders,
       SUM(order_status = 'PAID')                       AS completedOrders,
       SUM(order_status = 'CANCELLED')                  AS cancelledOrders,
       COALESCE(SUM(CASE WHEN order_status = 'PAID' THEN total END), 0) AS totalRevenue,
       ROUND(AVG(CASE WHEN order_status = 'PAID' THEN total END))       AS averageOrderValue
FROM orders;

-- 9.2 Registered customers (and new ones in the last 30 days)
SELECT COUNT(*) AS customers,
       SUM(created_at >= NOW() - INTERVAL 30 DAY) AS newLast30Days
FROM users WHERE role = 'CUSTOMER';

-- 9.3 Today's figures
SELECT COUNT(*) AS ordersToday,
       COALESCE(SUM(CASE WHEN order_status = 'PAID' THEN total END), 0) AS revenueToday
FROM orders
WHERE created_at >= CURDATE() AND created_at < CURDATE() + INTERVAL 1 DAY;

-- 9.4 Revenue per day for a date range (line chart)
SET @date_from = '2026-11-01', @date_to = '2026-12-05';
SELECT DATE(paid_at) AS day, COUNT(*) AS paidOrders, SUM(total) AS revenue
FROM orders
WHERE order_status = 'PAID'
  AND paid_at >= @date_from AND paid_at < @date_to + INTERVAL 1 DAY
GROUP BY DATE(paid_at)
ORDER BY day;

-- 9.5 Revenue per month
SELECT DATE_FORMAT(paid_at, '%Y-%m') AS month, COUNT(*) AS paidOrders, SUM(total) AS revenue
FROM orders WHERE order_status = 'PAID'
GROUP BY month ORDER BY month;

-- 9.6 Best-selling dishes (top 5 by quantity, PAID orders)
SELECT d.item_id AS menuItemId, m.item_name AS name, c.category_name AS categoryName,
       SUM(d.quantity) AS quantitySold, SUM(d.line_total) AS revenue
FROM order_details d
JOIN orders o     ON o.order_id = d.order_id
JOIN menu_items m ON m.item_id = d.item_id
JOIN categories c ON c.category_id = m.category_id
WHERE o.order_status = 'PAID'
GROUP BY d.item_id
ORDER BY quantitySold DESC, revenue DESC
LIMIT 5;

-- 9.7 Revenue by category
SELECT c.category_name AS categoryName, SUM(d.quantity) AS quantitySold, SUM(d.line_total) AS revenue
FROM order_details d
JOIN orders o     ON o.order_id = d.order_id
JOIN menu_items m ON m.item_id = d.item_id
JOIN categories c ON c.category_id = m.category_id
WHERE o.order_status = 'PAID'
GROUP BY c.category_id
ORDER BY revenue DESC;

-- 9.8 Orders by status (pie chart) and by type
SELECT order_status AS status, COUNT(*) AS orders FROM orders GROUP BY order_status
ORDER BY FIELD(order_status, 'PENDING','CONFIRMED','PREPARING','READY','SERVED','PAID','CANCELLED');
SELECT order_type AS orderType, COUNT(*) AS orders, SUM(CASE WHEN order_status = 'PAID' THEN total END) AS revenue
FROM orders GROUP BY order_type;

-- 9.9 Ten most recent orders
SELECT o.order_id AS id, o.order_code AS orderCode, u.full_name AS customerName,
       o.order_status AS status, o.total, o.created_at AS createdAt
FROM orders o JOIN users u ON u.user_id = o.user_id
ORDER BY o.created_at DESC
LIMIT 10;

-- 9.10 Voucher usage report
SELECT v.code, v.title, COUNT(o.order_id) AS timesUsed,
       COALESCE(SUM(o.discount_amount), 0) AS totalDiscount
FROM vouchers v
LEFT JOIN orders o ON o.voucher_id = v.voucher_id AND o.order_status <> 'CANCELLED'
GROUP BY v.voucher_id
ORDER BY timesUsed DESC;

-- 9.11 Data health check: orders whose subtotal does not match their lines
--      (expected: no rows)
SELECT o.order_id, o.subtotal, SUM(d.line_total) AS lines_sum
FROM orders o JOIN order_details d ON d.order_id = o.order_id
GROUP BY o.order_id
HAVING o.subtotal <> lines_sum;
