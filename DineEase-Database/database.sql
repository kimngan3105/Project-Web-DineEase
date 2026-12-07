-- =====================================================================
-- DineEase - Restaurant Ordering & Management System
-- database.sql : creates the `dineease` database and all tables
-- Target      : MySQL 8.0.16 or newer (CHECK constraints are enforced)
-- Run         : mysql -u root -p < database.sql
--
-- WARNING: this script DROPS and re-creates the database. Do not run it
-- on a database that holds real data.
--
-- Tables (snake_case, lower case - safe on Linux and matches the Spring
-- Boot / JPA default naming strategy):
--   Core (5) : users, categories, menu_items, orders, order_details
--   Extra (2): dining_tables, vouchers   (both are used by the frontend:
--              GET /tables on the checkout page, GET /vouchers and
--              POST /vouchers/validate on the home and checkout pages)
-- =====================================================================

-- Read this file as UTF-8 whatever the client default is (needed for the
-- 'đ' literal in menu_items.item_name_search).
SET NAMES utf8mb4;

DROP DATABASE IF EXISTS dineease;

-- utf8mb4_0900_ai_ci = accent-insensitive + case-insensitive.
-- The menu search must work "without accents" (frontend MenuPage), so
-- searching 'pho' finds 'Phở', and email comparisons ignore case.
CREATE DATABASE dineease
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;

USE dineease;

-- ---------------------------------------------------------------------
-- 1. users : customer, staff and admin accounts
-- ---------------------------------------------------------------------
CREATE TABLE users (
  user_id        INT UNSIGNED     NOT NULL AUTO_INCREMENT,
  full_name      VARCHAR(100)     NOT NULL,
  email          VARCHAR(100)     NOT NULL,
  password_hash  VARCHAR(255)     NOT NULL COMMENT 'BCrypt hash made by the backend, never plain text',
  phone          VARCHAR(20)      NULL     COMMENT 'Vietnamese mobile: 10 digits starting with 0',
  address        VARCHAR(255)     NULL     COMMENT 'Optional, editable on the Profile page',
  role           ENUM('CUSTOMER','STAFF','ADMIN') NOT NULL DEFAULT 'CUSTOMER',
  is_active      BOOLEAN          NOT NULL DEFAULT TRUE  COMMENT 'FALSE = account locked by an admin',
  created_at     DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id),
  CONSTRAINT uq_users_email        UNIQUE (email),
  CONSTRAINT chk_users_full_name   CHECK (CHAR_LENGTH(TRIM(full_name)) >= 2),
  CONSTRAINT chk_users_email       CHECK (email LIKE '_%@_%._%'),
  CONSTRAINT chk_users_phone       CHECK (phone IS NULL OR phone REGEXP '^0[0-9]{9}$'),
  INDEX idx_users_role (role)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 2. categories : food categories (menu filter chips)
-- ---------------------------------------------------------------------
CREATE TABLE categories (
  category_id    INT UNSIGNED     NOT NULL AUTO_INCREMENT,
  category_name  VARCHAR(100)     NOT NULL,
  description    TEXT             NULL,
  sort_order     INT              NOT NULL DEFAULT 0     COMMENT 'Display order of the chips, smallest first',
  is_active      BOOLEAN          NOT NULL DEFAULT TRUE  COMMENT 'FALSE = hidden from customers',
  PRIMARY KEY (category_id),
  CONSTRAINT uq_categories_name UNIQUE (category_name)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 3. menu_items : dishes and drinks
-- ---------------------------------------------------------------------
CREATE TABLE menu_items (
  item_id        INT UNSIGNED     NOT NULL AUTO_INCREMENT,
  category_id    INT UNSIGNED     NOT NULL,
  item_name      VARCHAR(150)     NOT NULL,
  -- Copy of item_name with đ/Đ replaced by d/D. The ai_ci collation already
  -- ignores tone marks (ở = o) but treats đ as its own letter, so search
  -- this column to let "dau hu" find "Đậu hũ". Filled automatically by MySQL;
  -- the backend must never write it (JPA: insertable=false, updatable=false).
  item_name_search VARCHAR(150)
                 GENERATED ALWAYS AS (REPLACE(REPLACE(item_name, 'đ', 'd'), 'Đ', 'D')) STORED,
  description    TEXT             NULL,
  price          DECIMAL(10,2)    NOT NULL,
  image_url      VARCHAR(255)     NULL     COMMENT 'NULL = frontend draws a placeholder plate',
  is_available   BOOLEAN          NOT NULL DEFAULT TRUE  COMMENT 'FALSE = shown as "sold out", cannot be ordered',
  is_active      BOOLEAN          NOT NULL DEFAULT TRUE  COMMENT 'FALSE = removed from the menu (soft delete)',
  created_at     DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (item_id),
  CONSTRAINT uq_menu_items_name     UNIQUE (item_name),
  CONSTRAINT chk_menu_items_price   CHECK (price >= 0),
  CONSTRAINT fk_menu_items_category FOREIGN KEY (category_id)
    REFERENCES categories (category_id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  INDEX idx_menu_items_category_avail (category_id, is_active, is_available),
  INDEX idx_menu_items_name_search (item_name_search)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 4. dining_tables : restaurant tables for DINE_IN orders
-- ---------------------------------------------------------------------
CREATE TABLE dining_tables (
  table_id       INT UNSIGNED     NOT NULL AUTO_INCREMENT,
  table_code     VARCHAR(10)      NOT NULL COMMENT 'Shown as "Table A01"',
  capacity       TINYINT UNSIGNED NOT NULL COMMENT 'Number of seats',
  is_active      BOOLEAN          NOT NULL DEFAULT TRUE,
  PRIMARY KEY (table_id),
  CONSTRAINT uq_dining_tables_code    UNIQUE (table_code),
  CONSTRAINT chk_dining_tables_capacity CHECK (capacity BETWEEN 1 AND 20)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 5. vouchers : promo codes (home page cards + checkout voucher picker)
--    The "status" the frontend shows (ACTIVE / UPCOMING) is NOT stored:
--    it is calculated from valid_from / valid_to (see queries.sql).
-- ---------------------------------------------------------------------
CREATE TABLE vouchers (
  voucher_id       INT UNSIGNED   NOT NULL AUTO_INCREMENT,
  code             VARCHAR(30)    NOT NULL COMMENT 'Upper case, e.g. WELCOME10',
  title            VARCHAR(150)   NOT NULL,
  description      TEXT           NULL,
  discount_type    ENUM('PERCENT','FIXED') NOT NULL,
  discount_value   DECIMAL(10,2)  NOT NULL COMMENT 'PERCENT: 1-100, FIXED: amount in VND',
  max_discount     DECIMAL(10,2)  NULL     COMMENT 'Cap for PERCENT vouchers, NULL = no cap',
  min_subtotal     DECIMAL(10,2)  NOT NULL DEFAULT 0,
  order_type       ENUM('DINE_IN','TAKEAWAY') NULL COMMENT 'NULL = both order types',
  first_order_only BOOLEAN        NOT NULL DEFAULT FALSE,
  usage_limit      INT UNSIGNED   NULL     COMMENT 'Total uses for all customers, NULL = unlimited',
  per_user_limit   INT UNSIGNED   NULL DEFAULT 1 COMMENT 'Uses per customer, NULL = unlimited',
  valid_from       DATETIME       NOT NULL,
  valid_to         DATETIME       NOT NULL,
  is_featured      BOOLEAN        NOT NULL DEFAULT FALSE COMMENT 'Highlighted in the home page promo banner',
  is_active        BOOLEAN        NOT NULL DEFAULT TRUE  COMMENT 'FALSE = disabled by admin',
  image_url        VARCHAR(255)   NULL,
  created_at       DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at       DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (voucher_id),
  CONSTRAINT uq_vouchers_code        UNIQUE (code),
  CONSTRAINT chk_vouchers_value      CHECK (discount_value > 0 AND (discount_type = 'FIXED' OR discount_value <= 100)),
  CONSTRAINT chk_vouchers_max        CHECK (max_discount IS NULL OR max_discount > 0),
  CONSTRAINT chk_vouchers_min        CHECK (min_subtotal >= 0),
  CONSTRAINT chk_vouchers_dates      CHECK (valid_to > valid_from),
  CONSTRAINT chk_vouchers_limits     CHECK ((usage_limit IS NULL OR usage_limit > 0) AND (per_user_limit IS NULL OR per_user_limit > 0)),
  INDEX idx_vouchers_validity (is_active, valid_from, valid_to)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 6. orders : one row per order
--    Money rule: total = subtotal - discount_amount + vat_amount
--    VAT (10%) is calculated on (subtotal - discount_amount).
--    Status flow: PENDING -> CONFIRMED -> PREPARING -> READY -> SERVED -> PAID
--                 CANCELLED is the only other final status.
-- ---------------------------------------------------------------------
CREATE TABLE orders (
  order_id        INT UNSIGNED   NOT NULL AUTO_INCREMENT,
  order_code      VARCHAR(30)    NOT NULL COMMENT 'Readable code shown to customers, e.g. DE-20261205-0001',
  user_id         INT UNSIGNED   NOT NULL,
  order_type      ENUM('DINE_IN','TAKEAWAY') NOT NULL,
  table_id        INT UNSIGNED   NULL     COMMENT 'Required for DINE_IN, must be NULL for TAKEAWAY',
  order_status    ENUM('PENDING','CONFIRMED','PREPARING','READY','SERVED','PAID','CANCELLED')
                                 NOT NULL DEFAULT 'PENDING',
  payment_method  ENUM('CASH','CARD','TRANSFER') NOT NULL DEFAULT 'CASH' COMMENT 'Simulated: only the choice is recorded',
  voucher_id      INT UNSIGNED   NULL,
  subtotal        DECIMAL(10,2)  NOT NULL COMMENT 'Sum of order_details.line_total',
  discount_amount DECIMAL(10,2)  NOT NULL DEFAULT 0,
  vat_amount      DECIMAL(10,2)  NOT NULL DEFAULT 0,
  total           DECIMAL(10,2)  NOT NULL,
  notes           VARCHAR(500)   NULL     COMMENT 'Customer note, max 500 characters (checkout form limit)',
  cancel_reason   VARCHAR(255)   NULL     COMMENT 'Filled when order_status = CANCELLED',
  paid_at         DATETIME       NULL     COMMENT 'Filled when order_status = PAID',
  created_at      DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (order_id),
  CONSTRAINT uq_orders_code        UNIQUE (order_code),
  CONSTRAINT chk_orders_amounts    CHECK (subtotal >= 0 AND discount_amount >= 0 AND vat_amount >= 0
                                          AND discount_amount <= subtotal),
  CONSTRAINT chk_orders_total      CHECK (total = subtotal - discount_amount + vat_amount),
  CONSTRAINT chk_orders_table      CHECK ((order_type = 'DINE_IN'  AND table_id IS NOT NULL)
                                       OR (order_type = 'TAKEAWAY' AND table_id IS NULL)),
  CONSTRAINT chk_orders_paid_at    CHECK ((order_status = 'PAID') = (paid_at IS NOT NULL)),
  CONSTRAINT fk_orders_user    FOREIGN KEY (user_id)    REFERENCES users (user_id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_orders_table   FOREIGN KEY (table_id)   REFERENCES dining_tables (table_id)
    ON UPDATE RESTRICT ON DELETE RESTRICT,   -- RESTRICT: MySQL forbids CASCADE on a column used in a CHECK
  CONSTRAINT fk_orders_voucher FOREIGN KEY (voucher_id) REFERENCES vouchers (voucher_id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  INDEX idx_orders_user_created   (user_id, created_at),
  INDEX idx_orders_status_created (order_status, created_at),
  INDEX idx_orders_created        (created_at)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 7. order_details : the dishes inside an order
--    unit_price is a COPY of menu_items.price at order time, so changing
--    the menu price later never changes old orders.
-- ---------------------------------------------------------------------
CREATE TABLE order_details (
  order_detail_id INT UNSIGNED      NOT NULL AUTO_INCREMENT,
  order_id        INT UNSIGNED      NOT NULL,
  item_id         INT UNSIGNED      NOT NULL,
  item_name       VARCHAR(150)      NOT NULL COMMENT 'Snapshot of the dish name at order time',
  quantity        SMALLINT UNSIGNED NOT NULL,
  unit_price      DECIMAL(10,2)     NOT NULL,
  line_total      DECIMAL(10,2)     NOT NULL,
  PRIMARY KEY (order_detail_id),
  CONSTRAINT uq_order_details_item  UNIQUE (order_id, item_id) COMMENT 'Same dish = one line, raise quantity instead',
  CONSTRAINT chk_order_details_qty   CHECK (quantity BETWEEN 1 AND 50),
  CONSTRAINT chk_order_details_price CHECK (unit_price >= 0),
  CONSTRAINT chk_order_details_total CHECK (line_total = quantity * unit_price),
  CONSTRAINT fk_order_details_order FOREIGN KEY (order_id) REFERENCES orders (order_id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_order_details_item  FOREIGN KEY (item_id)  REFERENCES menu_items (item_id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  INDEX idx_order_details_item (item_id)
) ENGINE=InnoDB;
