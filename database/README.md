# Database

PostgreSQL 16. The schema is versioned with Flyway, and the backend applies the migrations on startup.

## Migrations

Location: `backend/src/main/resources/db/migration`

| File | Content |
|---|---|
| `V1__create_schema.sql` | 14 tables, constraints, indexes, extensions |
| `V2__seed_sample_data.sql` | Roles, accounts, menu, tables, vouchers and sample orders |

## Tables

ERD: [`erd/DineEase_ERD.png`](erd/DineEase_ERD.png) (how to regenerate it: [`erd/README.md`](erd/README.md))

| Module | Tables |
|---|---|
| A. Users and security | `roles`, `users`, `user_roles`, `shifts`, `audit_logs` |
| B. Menu and stock | `categories`, `menu_items`, `ingredients`, `menu_item_ingredients` |
| C. Orders and operations | `dining_tables`, `vouchers`, `orders`, `order_items`, `payments` |

## Rules enforced by the database

- `users.email` is unique and case-insensitive (`citext`)
- A staff member cannot have two active shifts that overlap (`ex_shifts_no_overlap`)
- `orders.total` always equals `subtotal - discount_amount + vat_amount`
- A dine-in order needs a table, a takeaway order has none
- `paid_at` is set only for paid orders, `cancelled_at` only for cancelled orders
- One payment per order, and `change_amount = received_amount - amount`
- Dishes have an English `name` and a Vietnamese `name_vi`; accent-free search works on both: `search_text('dau hu')` matches `Đậu Hũ`

## Sample accounts

Every account uses the password `Password123`.

| Role | Email |
|---|---|
| Manager | `admin@dineease.vn` |
| Cook | `tam.staff@dineease.vn` |
| Cashier | `lan.staff@dineease.vn` |
| Customer | `ha.nguyen@example.com` |

## Earlier MySQL design

`legacy-mysql/` holds the first design of the database for MySQL 8 with 7 tables, its sample data, ERD, data dictionary, normalization report and test scripts. It is kept for reference. The PostgreSQL migrations above replace it and add the tables for roles, shifts, audit logs, ingredients, recipes and payments.
