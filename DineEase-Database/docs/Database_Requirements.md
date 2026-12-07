# DineEase – Database Requirements (Task 1)

Status: **draft for Member 1 to approve**. Every rule marked *(from frontend)* comes from the customer frontend Member 3 already built (`src/api/endpoints.js`, `src/pages/*`, `src/utils/*`). Items marked *(to confirm)* still need Member 1's agreement.

## 1. What the frontend needs from the database

| Frontend feature (page / API call) | Data needed | Table(s) |
|---|---|---|
| Register (`POST /auth/register`: fullName, email, phone, password) | account, unique email, hashed password | `users` |
| Login / session (`POST /auth/login`, `GET /auth/me`) | email, password hash, role, locked flag | `users` |
| Profile (`GET/PUT /users/me`: fullName, phone, **address**) | editable profile, email read-only | `users` |
| Menu filter chips (`GET /categories` → `id, name`) | active categories in display order | `categories` |
| Menu list + search (`GET /menu-items?categoryId=&q=` → `id, name, description, price, imageUrl, available, categoryId, categoryName`) | dishes, availability, accent-free search | `menu_items`, `categories` |
| Checkout table drop-down (`GET /tables` → `id, code, capacity`) | dining tables | `dining_tables` |
| Voucher cards and picker (`GET /vouchers`, `POST /vouchers/validate`) | promo codes with conditions and dates | `vouchers` |
| Place order (`POST /orders`: orderType, tableId, note, paymentMethod, voucherCode, items[menuItemId, quantity]) | order header + lines, price snapshot | `orders`, `order_details` |
| Order tracking (`GET /orders/{id}` → `orderCode, status, orderType, paymentMethod, voucherCode, note, items[itemName, unitPrice, quantity, lineTotal], subtotal, discount, vatAmount, total, createdAt`) | everything above | `orders`, `order_details`, `vouchers` |
| My orders (`GET /orders/my?size=50`) | a customer's orders, newest first | `orders`, `order_details` |
| Cancel (`PATCH /orders/{id}/status` with `CANCELLED`) | status + reason | `orders` |
| Staff/admin pages (not built yet) | all orders, status updates, menu/user management, dashboard | all tables |

## 2. Tables

The five core tables from the task guide, plus two supporting tables the frontend already calls:

| # | Table | Stores |
|---|---|---|
| 1 | `users` | customer, staff and admin accounts |
| 2 | `categories` | food categories |
| 3 | `menu_items` | dishes and drinks |
| 4 | `orders` | one row per order |
| 5 | `order_details` | the dishes inside each order (resolves the orders ↔ menu_items M:N) |
| 6 | `dining_tables` | tables for dine-in orders *(from frontend: checkout requires a table for DINE_IN)* |
| 7 | `vouchers` | promo codes *(from frontend: voucher cards, `VOUCHER_*` error codes)* |

Changes compared with the task guide, and why:

| Change | Reason |
|---|---|
| Table names in `snake_case` (`menu_items`, `order_details`) instead of `MenuItems` | MySQL table names are case-sensitive on Linux servers; snake_case is the Spring Boot / JPA default, so no `@Table` names are needed |
| `users.address`, `users.is_active` | Profile page edits the address; admins need to lock accounts without deleting order history |
| `categories.sort_order` | Controls chip order on the menu page |
| `menu_items.is_active` (soft delete), `item_name_search` (generated) | Dishes that appear in old orders cannot be deleted; search must work without accents |
| `orders.order_code`, `table_id`, `payment_method`, `voucher_id`, `vat_amount`, `cancel_reason`, `paid_at` | All shown or sent by the frontend (order code, table, payment choice, promo code, VAT line, cancellation) |
| Status set `PENDING, CONFIRMED, PREPARING, READY, SERVED, PAID, CANCELLED` instead of `... COMPLETED, REJECTED` | Matches `src/utils/orderStatus.js`. `PAID` = completed. A staff rejection is `CANCELLED` with a `cancel_reason` |
| `order_details.item_name` | Order pages show `itemName`; storing it keeps old orders correct if a dish is renamed (same idea as `unit_price`) |
| `notes` is `VARCHAR(500)` instead of `TEXT` | Checkout form limits the note to 500 characters |

## 3. Relationships

| Relationship | Cardinality | On delete |
|---|---|---|
| users → orders | 1 : 0..N | RESTRICT (lock the user instead) |
| categories → menu_items | 1 : 0..N | RESTRICT |
| orders → order_details | 1 : 1..N | CASCADE |
| menu_items → order_details | 1 : 0..N | RESTRICT (soft-delete the dish instead) |
| dining_tables → orders | 0..1 : 0..N (NULL for takeaway) | RESTRICT |
| vouchers → orders | 0..1 : 0..N (NULL = no voucher) | RESTRICT |

## 4. Business rules

### Questions from the task guide, with answers

| Question | Answer | Source |
|---|---|---|
| Can customers cancel orders? | Yes, **only while `PENDING`** and only their own order | from frontend ("You can cancel the order until the restaurant confirms it") |
| Takeaway and dine-in? | Both. DINE_IN needs a table, TAKEAWAY has no table | from frontend |
| Is online payment required? | No. Payment is **simulated**: the order records CASH / CARD / TRANSFER, the customer pays at the restaurant. No payment table | from frontend |
| Can staff reject orders? | Yes, while `PENDING` or `CONFIRMED`, with a reason → status `CANCELLED` | *(to confirm)* |
| Can food items become unavailable? | Yes: `is_available = FALSE` shows "sold out" and blocks ordering; `is_active = FALSE` removes the dish | from frontend |
| Can admins manage staff accounts? | Yes: create staff, change role, lock/unlock. An admin cannot lock or demote themself | *(to confirm)* |

### Users
- Roles: `CUSTOMER` (registers on the website), `STAFF`, `ADMIN` (created by an admin or seeded).
- Email is unique and case-insensitive (`Ha@x.com` = `ha@x.com`).
- Phone: 10 digits starting with `0` (same rule as the frontend validator).
- Password: at least 8 characters with letters and numbers (checked by the backend). Only the **BCrypt hash** is stored.
- Locked accounts (`is_active = FALSE`) cannot log in. Users with orders are never deleted.

### Menu
- Customers see dishes where the dish and its category are active. Sold-out dishes are shown but cannot be ordered.
- Price ≥ 0, stored in VND as `DECIMAL(10,2)`.
- Search ignores accents and letter case: `pho` finds *Phở*, `dau hu` finds *Đậu Hũ*.

### Orders
- Status flow, one step at a time: `PENDING → CONFIRMED → PREPARING → READY → SERVED → PAID`. Final statuses: `PAID`, `CANCELLED`. For takeaway, `SERVED` means handed to the customer.
- 1–50 portions per dish per order (cart limit). The same dish appears only once per order.
- Prices are read from `menu_items` at order time and copied to `order_details.unit_price`; the browser's prices are never trusted.
- Money: `line_total = quantity × unit_price`; `subtotal = Σ line_total`; `vat_amount = ROUND((subtotal − discount_amount) × 10%)`; `total = subtotal − discount_amount + vat_amount`. VAT rate 10% (frontend `VAT_RATE`, backend `app.vat-rate`).
- Order creation is one transaction (header + all lines + totals) — see `queries.sql` 8.3.
- Revenue counts only `PAID` orders.
- Order code: `DE-yyyyMMdd-NNNN` (NNNN = order_id), e.g. `DE-20261205-0021`.

### Vouchers
- Shown when active now (`ACTIVE`) or starting later (`UPCOMING`); expired or disabled codes are hidden. The status is calculated, not stored.
- `PERCENT`: subtotal × value%, capped by `max_discount`. `FIXED`: the value. The discount is never more than the subtotal.
- Conditions: `min_subtotal`, `order_type`, `first_order_only` (customer has no non-cancelled order), `usage_limit` (all customers), `per_user_limit`. Cancelled orders do not count as uses.
- Error codes for the frontend: `VOUCHER_NOT_FOUND, VOUCHER_INACTIVE, VOUCHER_NOT_STARTED, VOUCHER_EXPIRED, VOUCHER_ORDER_TYPE, VOUCHER_MIN_SUBTOTAL, VOUCHER_FIRST_ORDER_ONLY, VOUCHER_USAGE_LIMIT, VOUCHER_USER_LIMIT`.
- One voucher per order.

## 5. Out of scope for version 1
Online payment gateway, delivery, table reservation/occupancy tracking, ratings/reviews, inventory, order status history log, multiple branches.
