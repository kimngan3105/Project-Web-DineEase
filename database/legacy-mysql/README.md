# DineEase – Database (Member 2)

MySQL database for **DineEase**, the restaurant ordering & management system. It is designed from the customer frontend Member 3 already built, so every field the frontend sends or shows has a column here.

**Status:** the backend handover package (Tasks 1–5) is complete. The SQL support, tests, normalization report and docs (Tasks 6–13) are also done. All 51 automated tests pass on MySQL 8.0.

## 1. Files

| File | What it is | Task |
|---|---|---|
| `database.sql` | Creates the `dineease` database and all 7 tables (**drops it first!**) | 4 |
| `sample_data.sql` | Test data: 14 users, 8 categories, 35 dishes, 11 tables, 7 vouchers, 20 orders, 60 order lines | 5 |
| `data/*.csv` | The same sample data as CSV, one file per table (open in Excel, or import with `load_csv.sql`) | 5 |
| `load_csv.sql` | Loads `data/*.csv` into the empty tables (alternative to `sample_data.sql`) | 5 |
| `queries.sql` | Every query the backend needs, grouped by feature, with comments | 6–9 |
| `transaction_test.sql` | Demo of order creation: one COMMIT, one failure + ROLLBACK | 10 |
| [`../erd/`](../erd/README.md) | ERD of the current PostgreSQL schema (replaces this design's old 7-table ERD; `tools/make_erd.py erd` can still redraw the old one) | 2 |
| `docs/Database_Requirements.md` | Features, tables, business rules, open questions | 1 |
| `docs/Data_Dictionary.xlsx` | Every column, type, constraint, index and enum value | 3 |
| `docs/database_testing.xlsx` | 51 test cases with expected and **actual** results | 11 |
| `docs/csv/*.csv` | Every sheet of the two Excel files above, as CSV | 3, 11 |
| `docs/Normalization_Report.pdf` | UNF → 1NF → 2NF → 3NF/BCNF walk-through | 12 |
| `tools/` | Scripts that regenerate the sample data, ERD, Excel files, PDF and run the tests | 14 |

## 2. Create the database

Requires **MySQL 8.0.16 or newer** (CHECK constraints are only enforced from 8.0.16). Keep the default `STRICT_TRANS_TABLES` SQL mode.

**Command line**

```bash
mysql -u root -p < database.sql
```

```bash
mysql -u root -p --default-character-set=utf8mb4 dineease < sample_data.sql
```

The second command ends by printing the row count of each table. You should see users 14, categories 8, menu_items 35, dining_tables 11, vouchers 7, orders 20 and order_details 60.

**From the CSV files instead of `sample_data.sql`** (same data, use one or the other). Run from the project folder:

```bash
mysql -u root -p -e "SET GLOBAL local_infile = 1"
```

```bash
mysql -u root -p --local-infile=1 --default-character-set=utf8mb4 dineease < load_csv.sql
```

CSV format: UTF-8 with BOM (Excel shows the Vietnamese accents correctly), comma-separated, a header row with the exact column names, an empty cell = NULL, booleans as `1`/`0`, and dates as `YYYY-MM-DD HH:MM:SS`. The generated column `item_name_search` is not in the CSV because MySQL fills it in. Load the tables in this order: users, categories, menu_items, dining_tables, vouchers, orders, order_details.

**MySQL Workbench:** *File → Open SQL Script* → `database.sql` → ⚡ Execute. Then do the same with `sample_data.sql`.

**ERD as a Workbench model (.mwb):** *Database → Reverse Engineer…* → select the `dineease` schema → Finish, then *File → Save Model As* `DineEase_ERD.mwb`. This builds the model from the real database, so it always matches `database.sql`.

## 3. Tables

| Table | Stores | Key columns |
|---|---|---|
| `users` | customer / staff / admin accounts | `user_id` PK, `email` UNIQUE, `role` ENUM, `is_active` |
| `categories` | food categories | `category_id` PK, `category_name` UNIQUE, `sort_order` |
| `menu_items` | dishes and drinks | `item_id` PK, `category_id` FK, `price`, `is_available` (sold out), `is_active` (removed) |
| `orders` | one row per order | `order_id` PK, `order_code` UNIQUE, `user_id` FK, `table_id` FK, `voucher_id` FK, `order_status` |
| `order_details` | dishes inside an order | `order_detail_id` PK, `order_id` FK, `item_id` FK, `unit_price` (price at order time) |
| `dining_tables` | tables for dine-in | `table_id` PK, `table_code` UNIQUE, `capacity` |
| `vouchers` | promo codes | `voucher_id` PK, `code` UNIQUE, discount rules, validity dates |

The first five are the core tables from the task guide. `dining_tables` and `vouchers` were added because the frontend already calls `GET /tables` and `GET /vouchers`.

Names are **snake_case** (`menu_items`, not `MenuItems`). That is the Spring Boot / JPA default, and it avoids case problems on Linux MySQL servers. Column names follow the task guide (`item_id`, `item_name`, `order_status`, …).

## 4. Relationships

```
users          1 ──< 0..N  orders           (RESTRICT: lock users, never delete them)
dining_tables 0..1 ──< 0..N orders          (NULL for TAKEAWAY)
vouchers      0..1 ──< 0..N orders          (NULL = no voucher)
orders         1 ──< 1..N  order_details    (CASCADE)
menu_items     1 ──< 0..N  order_details    (RESTRICT: soft-delete dishes instead)
categories     1 ──< 0..N  menu_items       (RESTRICT)
```

`order_details` resolves the many-to-many relationship between `orders` and `menu_items`.

## 5. Important constraints and business rules

Full list: `docs/Data_Dictionary.xlsx` (sheets *Check constraints* and *Enum values*) and `docs/Database_Requirements.md`.

- **Order status:** `PENDING → CONFIRMED → PREPARING → READY → SERVED → PAID`, one step at a time. The other final status is `CANCELLED`. These are exactly the values in the frontend's `orderStatus.js`.
- **Cancelling:** a customer can cancel only their own order and only while it is `PENDING`. Staff can reject an order while it is `PENDING` or `CONFIRMED`, with a `cancel_reason`.
- **Money:** `line_total = quantity × unit_price` and `total = subtotal − discount_amount + vat_amount`. Both are enforced by CHECK constraints. VAT is `ROUND((subtotal − discount) × 10%)`. Revenue counts only `PAID` orders.
- **Price history:** `order_details.unit_price` and `item_name` are copied when the order is placed, so menu changes never alter old orders.
- **Validation:** `DINE_IN` requires `table_id` and `TAKEAWAY` must have none. Quantity is 1–50. Price must be ≥ 0. Phone must be 10 digits starting with `0`. `paid_at` is set if and only if the status is `PAID`.
- **Search:** the collation `utf8mb4_0900_ai_ci` ignores accents and letter case. The generated column `item_name_search` also maps đ→d, so `pho` finds *Phở* and `dau hu` finds *Đậu Hũ*.
- **Payment** is simulated: only `payment_method` (CASH / CARD / TRANSFER) is stored.

## 6. Sample accounts

Every account uses the password **`Password123`**. It is stored as a BCrypt `$2a$10$` hash, which Spring's `BCryptPasswordEncoder` can check.

| Role | Email | Notes |
|---|---|---|
| ADMIN | `admin@dineease.vn` | |
| STAFF | `tam.staff@dineease.vn`, `lan.staff@dineease.vn` | |
| CUSTOMER | `ha.nguyen@example.com` | 3 orders (PAID, CANCELLED, READY) |
| CUSTOMER | `huy.tran@example.com`, `chau.le@example.com`, `bao.hoang@example.com`, `linh.bui@example.com`, `anh.do@example.com`, `thao.ngo@example.com`, `nam.vu@example.com`, `duyen.phan@example.com`, `kiet.truong@example.com` | All 10 active customers have at least one order. To test `WELCOME10` (first order only), register a new account |
| CUSTOMER (locked) | `phuc.ly@example.com` | `is_active = FALSE`, so login must be refused |

Useful test data:

- **Sold-out dishes:** item 5 *Nem Nướng*, 18, and 27.
- **Removed dish:** item 34 *Nước Mía*. **Hidden category:** 8 *Seasonal Specials*.
- **Out-of-service table:** `A07`.
- **Vouchers:** `WELCOME10` (first order only), `TAKEAWAY20K`, `LUNCH15`, `FAMILY50K` (featured), `TET2027` (upcoming), `OCTOBER30K` (expired) and `TESTDISABLED`.
- **Price history:** *Phở Bò Tái* went from 60,000 to 65,000 on 2026-12-01, and the November orders still show 60,000.

These sample accounts are for local testing only. Never load `sample_data.sql` into production.

## 7. For the backend (Member 1)

### Connect (Spring Boot)

```properties
spring.datasource.url=jdbc:mysql://localhost:3306/dineease?useUnicode=true&characterEncoding=UTF-8&serverTimezone=Asia/Ho_Chi_Minh
spring.datasource.username=${DB_USER}
spring.datasource.password=${DB_PASSWORD}
spring.jpa.hibernate.ddl-auto=validate   # never let Hibernate change the schema; database.sql is the source of truth
```

Create a dedicated user rather than using root, and share the password privately (never commit it):

```sql
CREATE USER 'dineease_app'@'localhost' IDENTIFIED BY '<choose a password>';
GRANT SELECT, INSERT, UPDATE, DELETE ON dineease.* TO 'dineease_app'@'localhost';
```

### Notes for JPA entities

- `BOOLEAN` columns are `TINYINT(1)` and map to Java `boolean`. `DECIMAL(10,2)` maps to `BigDecimal`. ENUM columns map to Java enums with `@Enumerated(EnumType.STRING)`.
- `menu_items.item_name_search`, `created_at` and `updated_at` are filled by MySQL. Map them with `@Column(insertable = false, updatable = false)`.
- Place an order in **one `@Transactional` method**, following `queries.sql` 8.3:
  1. Insert the header with zero totals.
  2. Insert each line using the price from `menu_items`. If a dish is unavailable, the insert affects 0 rows; throw an error so everything rolls back.
  3. Sum the subtotal, validate the voucher (8.2b), compute VAT, then update the totals and set `order_code = DE-yyyyMMdd-NNNN`.
- Status updates use `WHERE order_status = <expected current status>` (queries 8.7–8.9). 0 affected rows means the move is not allowed; return 409.
- MySQL errors to translate:
  - `1062` duplicate (for example, an email already used) → field error.
  - `1452` FK parent missing → 400.
  - `1451` row still referenced → soft-delete instead.
  - `3819` CHECK violated → 400.

### Frontend JSON ↔ columns

The aliases in `queries.sql` already produce these names.

| Frontend field | Column |
|---|---|
| user `id, fullName, email, phone, address, role` | `users.user_id, full_name, email, phone, address, role` |
| category `id, name` | `categories.category_id, category_name` |
| menu item `id, name, description, price, imageUrl, available, categoryId, categoryName` | `menu_items.item_id, item_name, description, price, image_url, is_available, category_id` + `categories.category_name` |
| table `id, code, capacity` | `dining_tables.table_id, table_code, capacity` |
| voucher `code, title, description, type, value, maxDiscount, minSubtotal, orderType, firstOrderOnly, validFrom, validTo, featured, imageUrl, status` | `vouchers.*` (`status` is calculated in query 8.2a) |
| order `id, orderCode, status, orderType, paymentMethod, voucherCode, note, subtotal, discount, vatAmount, total, createdAt` | `orders.order_id, order_code, order_status, order_type, payment_method, vouchers.code, notes, subtotal, discount_amount, vat_amount, total, created_at` |
| order item `menuItemId, itemName, quantity, unitPrice, lineTotal` | `order_details.item_id, item_name, quantity, unit_price, line_total` |
| `POST /orders` body `tableId, note, items[].menuItemId` | `orders.table_id, notes, order_details.item_id` |

### Acceptance test for the handover

1. Import `database.sql`, then `sample_data.sql`. There should be no errors, and the row counts should match section 2.
2. Connect the backend, then read users (6.3) and the menu (7.2).
3. Create an order (8.3) and read it back (8.4, 8.5).

## 8. Testing and maintenance

```bash
python3 tools/run_tests.py . /tmp/results.json
```

```bash
python3 tools/make_excel.py docs /tmp/results.json
```

The first command re-creates the database before **every** test, so run it on a local MySQL only. The second rebuilds `Data_Dictionary.xlsx` and `database_testing.xlsx`.

```bash
python3 tools/make_erd.py erd
```

```bash
python3 tools/make_normalization_pdf.py docs
```

These redraw the ERD from the live schema and rebuild the PDF.

```bash
python3 tools/gen_sample.py sample_data.sql
```

This regenerates the sample data, recomputing all totals. Import it, then refresh the CSV files:

```bash
python3 tools/export_csv.py
```

The tools need `pip install pymysql bcrypt openpyxl reportlab` and Graphviz (`dot`).

**After any schema change:** update `database.sql`, re-run the tests, then regenerate the ERD and the data dictionary. This keeps the scripts, ERD and docs in sync.

## 9. Known limitations / open points

- **To confirm with Member 1:** staff rejection rules, admin self-protection rules, and the order-code format.
- There is no order status history (who changed what, when). Only `updated_at` and `paid_at` are kept. A `order_status_history` table can be added if the staff pages need a timeline.
- Table occupancy and reservations are not tracked. Several open orders can use the same table.
- `image_url` is NULL for every sample dish, so the frontend shows its placeholder.
- The voucher usage limits are checked by the query in 8.2b. Two customers using the last remaining use at the exact same moment could both succeed. If that matters, lock the voucher row with `SELECT … FOR UPDATE` inside the order transaction.
- The sample data has 60 order lines, more than the 30–40 the guide suggests, so that the dashboard queries have meaningful results.
