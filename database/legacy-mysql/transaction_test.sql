-- =====================================================================
-- DineEase - transaction_test.sql (Task 10)
-- Shows why order creation must be ONE transaction.
-- Run on a database loaded with database.sql + sample_data.sql:
--   mysql -u root -p --default-character-set=utf8mb4 -t dineease < transaction_test.sql
-- Case A commits one order; case B fails half-way and is rolled back.
-- =====================================================================
USE dineease;
SET NAMES utf8mb4;

SELECT 'BEFORE' AS moment,
       (SELECT COUNT(*) FROM orders)        AS orders,
       (SELECT COUNT(*) FROM order_details) AS order_details;

-- ---------------------------------------------------------------------
-- CASE A - success: 2 lines, then COMMIT
-- ---------------------------------------------------------------------
START TRANSACTION;
INSERT INTO orders (order_code, user_id, order_type, table_id, payment_method,
                    subtotal, discount_amount, vat_amount, total)
VALUES (CONCAT('TMP-', UUID_SHORT()), 6, 'DINE_IN', 4, 'CARD', 0, 0, 0, 0);
SET @order_id = LAST_INSERT_ID();

INSERT INTO order_details (order_id, item_id, item_name, quantity, unit_price, line_total)
SELECT @order_id, item_id, item_name, 2, price, price * 2 FROM menu_items
WHERE item_id = 11 AND is_available AND is_active;          -- 2 x Cơm Gà Nướng Sả
INSERT INTO order_details (order_id, item_id, item_name, quantity, unit_price, line_total)
SELECT @order_id, item_id, item_name, 2, price, price * 2 FROM menu_items
WHERE item_id = 31 AND is_available AND is_active;          -- 2 x Nước Ép Cam

SELECT SUM(line_total) INTO @subtotal FROM order_details WHERE order_id = @order_id;
UPDATE orders
SET order_code = CONCAT('DE-', DATE_FORMAT(created_at, '%Y%m%d'), '-', LPAD(order_id, 4, '0')),
    subtotal = @subtotal, vat_amount = ROUND(@subtotal * 0.10),
    total = @subtotal + ROUND(@subtotal * 0.10)
WHERE order_id = @order_id;
COMMIT;

SELECT 'CASE A committed' AS result, order_code, subtotal, vat_amount, total
FROM orders WHERE order_id = @order_id;

-- ---------------------------------------------------------------------
-- CASE B - failure: the 2nd line breaks a CHECK (quantity 0).
-- In the backend, the exception handler calls ROLLBACK
-- (Spring @Transactional does this automatically on a RuntimeException).
-- Here we simulate it with a handler inside a stored procedure.
-- ---------------------------------------------------------------------
DROP PROCEDURE IF EXISTS demo_failed_order;
DELIMITER //
CREATE PROCEDURE demo_failed_order()
BEGIN
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    SELECT 'CASE B failed on line 2 -> ROLLBACK, nothing saved' AS result;
  END;

  START TRANSACTION;
  INSERT INTO orders (order_code, user_id, order_type, table_id, payment_method,
                      subtotal, discount_amount, vat_amount, total)
  VALUES (CONCAT('TMP-', UUID_SHORT()), 6, 'TAKEAWAY', NULL, 'CASH', 0, 0, 0, 0);
  SET @failed_order_id = LAST_INSERT_ID();

  INSERT INTO order_details (order_id, item_id, item_name, quantity, unit_price, line_total)
  VALUES (@failed_order_id, 19, 'Bánh Mì Thịt Nướng', 1, 35000, 35000);   -- line 1: OK
  INSERT INTO order_details (order_id, item_id, item_name, quantity, unit_price, line_total)
  VALUES (@failed_order_id, 28, 'Cà Phê Sữa Đá', 0, 29000, 0);            -- line 2: quantity 0 -> error 3819

  COMMIT;   -- never reached
END //
DELIMITER ;

CALL demo_failed_order();
DROP PROCEDURE demo_failed_order;

-- The order header and line 1 of case B are gone:
SELECT 'CASE B check' AS moment, @failed_order_id AS attempted_order_id,
       (SELECT COUNT(*) FROM orders WHERE order_id = @failed_order_id)        AS order_rows_left,
       (SELECT COUNT(*) FROM order_details WHERE order_id = @failed_order_id) AS detail_rows_left;

SELECT 'AFTER' AS moment,
       (SELECT COUNT(*) FROM orders)        AS orders,         -- BEFORE + 1 (case A only)
       (SELECT COUNT(*) FROM order_details) AS order_details;  -- BEFORE + 2 (case A only)
