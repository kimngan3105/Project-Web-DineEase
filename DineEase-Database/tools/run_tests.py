"""Automated database tests (Task 11).

Usage: python3 tools/run_tests.py <folder with database.sql> <results.json>
        then: python3 tools/make_excel.py docs <results.json>   -> docs/database_testing.xlsx
WARNING: re-creates the `dineease` database before EVERY test. Use a local/dev MySQL only.
Needs: pip install pymysql bcrypt; MySQL root access through the local socket and the `mysql` client.
"""
import json, subprocess, sys, bcrypt, pymysql

DIR = sys.argv[1]
OUT = sys.argv[2]
SOCK = '/var/run/mysqld/mysqld.sock'

def reset():
    for f in ('database.sql', 'sample_data.sql'):
        subprocess.run(f'mysql < {DIR}/{f} > /dev/null', shell=True, check=True)

def conn():
    return pymysql.connect(unix_socket=SOCK, user='root', database='dineease', charset='utf8mb4', autocommit=False)

def run_sql(stmts):
    """Run statements; return ('OK', last result) or ('ERROR', 'code message')."""
    c = conn(); cur = c.cursor()
    try:
        res = None
        for s in stmts:
            cur.execute(s)
            res = cur.fetchall() if cur.description else cur.rowcount
        c.commit()
        return 'OK', res
    except pymysql.MySQLError as e:
        c.rollback()
        return 'ERROR', f'{e.args[0]} {e.args[1]}'
    finally:
        c.close()

def q1(sql):
    c = conn(); cur = c.cursor(); cur.execute(sql); r = cur.fetchall(); c.close(); return r

H = "'$2a$10$abcdefghijklmnopqrstuuK0xX0R9oMvJm2Wq0v7p6Y8c2xH0b1y.'"
ORD = "INSERT INTO orders (order_code,user_id,order_type,table_id,order_status,payment_method,subtotal,discount_amount,vat_amount,total{extra}) VALUES ('T-{code}',{uid},'{ot}',{tb},'{st}','CASH',{sub},{d},{vat},{tot}{extraval})"
def order_sql(code='X', uid=4, ot='TAKEAWAY', tb='NULL', st='PENDING', sub=100000, d=0, vat=10000, tot=110000, extra='', extraval=''):
    return ORD.format(**locals())

VOUCHER = """SELECT CASE
 WHEN v.is_active = FALSE THEN 'VOUCHER_INACTIVE' WHEN NOW() < v.valid_from THEN 'VOUCHER_NOT_STARTED'
 WHEN NOW() > v.valid_to THEN 'VOUCHER_EXPIRED'
 WHEN v.order_type IS NOT NULL AND v.order_type <> @order_type THEN 'VOUCHER_ORDER_TYPE'
 WHEN @subtotal < v.min_subtotal THEN 'VOUCHER_MIN_SUBTOTAL'
 WHEN v.first_order_only AND (SELECT COUNT(*) FROM orders WHERE user_id=@user_id AND order_status<>'CANCELLED') > 0 THEN 'VOUCHER_FIRST_ORDER_ONLY'
 ELSE 'VALID' END,
 ROUND(LEAST(@subtotal, CASE WHEN v.discount_type='PERCENT' THEN LEAST(@subtotal*v.discount_value/100, COALESCE(v.max_discount,@subtotal)) ELSE v.discount_value END))
FROM vouchers v WHERE v.code = @code"""
def voucher(code, uid, sub, ot):
    return run_sql([f"SET @code='{code}', @user_id={uid}, @subtotal={sub}, @order_type='{ot}'", VOUCHER])

def create_order(lines, uid=5, ot='TAKEAWAY', tb='NULL'):
    """The 8.3 transaction. Returns (status, info)."""
    c = conn(); cur = c.cursor()
    try:
        cur.execute("START TRANSACTION")
        cur.execute(f"INSERT INTO orders (order_code,user_id,order_type,table_id,payment_method,subtotal,discount_amount,vat_amount,total) VALUES (CONCAT('TMP-',UUID_SHORT()),{uid},'{ot}',{tb},'CASH',0,0,0,0)")
        oid = cur.lastrowid
        for item, qty in lines:
            n = cur.execute(f"""INSERT INTO order_details (order_id,item_id,item_name,quantity,unit_price,line_total)
              SELECT {oid}, m.item_id, m.item_name, {qty}, m.price, m.price*{qty} FROM menu_items m JOIN categories c ON c.category_id=m.category_id
              WHERE m.item_id={item} AND m.is_available AND m.is_active AND c.is_active""")
            if n != 1:
                raise RuntimeError(f'item {item} not orderable (ROW_COUNT=0)')
        cur.execute(f"SELECT SUM(line_total) FROM order_details WHERE order_id={oid}")
        sub = cur.fetchone()[0]
        sub = int(sub); vat = round(sub * 0.1)
        cur.execute(f"""UPDATE orders SET order_code=CONCAT('DE-',DATE_FORMAT(created_at,'%Y%m%d'),'-',LPAD(order_id,4,'0')),
              subtotal={sub}, vat_amount={vat}, total={sub}+{vat} WHERE order_id={oid}""")
        c.commit()
        return 'OK', oid
    except (pymysql.MySQLError, RuntimeError) as e:
        c.rollback()
        return 'ROLLED BACK', str(e.args[0]) + (' ' + str(e.args[1]) if len(e.args) > 1 else '')
    finally:
        c.close()

tests = []
def T(area, desc, inp, expected, fn):
    reset()
    try:
        actual, ok = fn()
    except Exception as e:  # harness failure counts as FAIL
        actual, ok = f'Harness error: {e}', False
    tests.append(dict(id=f'TC{len(tests)+1:02d}', area=area, desc=desc, input=inp, expected=expected,
                      actual=actual, status='PASS' if ok else 'FAIL'))
    print(tests[-1]['id'], tests[-1]['status'], actual[:110])

def rejected(stmts, code):
    st, r = run_sql(stmts)
    return (f'Rejected: {r}' if st == 'ERROR' else f'Accepted ({r})'), (st == 'ERROR' and str(r).startswith(str(code)))

# ---------------- constraints ----------------
T('Users', 'Insert a user with a duplicate email', "email = 'ha.nguyen@example.com' (already used by user 4)", 'Rejected (error 1062, uq_users_email)',
  lambda: rejected([f"INSERT INTO users (full_name,email,password_hash,role) VALUES ('Dup User','ha.nguyen@example.com',{H},'CUSTOMER')"], 1062))
T('Users', 'Duplicate email in different letter case', "email = 'HA.NGUYEN@EXAMPLE.COM'", 'Rejected (case-insensitive collation, error 1062)',
  lambda: rejected([f"INSERT INTO users (full_name,email,password_hash,role) VALUES ('Dup User','HA.NGUYEN@EXAMPLE.COM',{H},'CUSTOMER')"], 1062))
T('Users', 'Insert a user with an invalid phone number', "phone = '12345'", 'Rejected (error 3819, chk_users_phone)',
  lambda: rejected([f"INSERT INTO users (full_name,email,password_hash,phone) VALUES ('Bad Phone','bad.phone@example.com',{H},'12345')"], 3819))
T('Users', 'Insert a user with a role outside the ENUM', "role = 'SUPERADMIN'", 'Rejected (error 1265, strict mode)',
  lambda: rejected([f"INSERT INTO users (full_name,email,password_hash,role) VALUES ('Bad Role','bad.role@example.com',{H},'SUPERADMIN')"], 1265))
T('Users', 'Insert a user without a password hash', 'password_hash = NULL', 'Rejected (error 1048, NOT NULL)',
  lambda: rejected(["INSERT INTO users (full_name,email,password_hash) VALUES ('No Pass','no.pass@example.com',NULL)"], 1048))
T('Orders', 'Insert an order with an invalid user ID', 'user_id = 999 (does not exist)', 'Rejected (error 1452, fk_orders_user)',
  lambda: rejected([order_sql(uid=999)], 1452))
T('Menu', 'Insert a menu item with an invalid category ID', 'category_id = 999', 'Rejected (error 1452, fk_menu_items_category)',
  lambda: rejected(["INSERT INTO menu_items (category_id,item_name,price) VALUES (999,'Ghost Dish',10000)"], 1452))
T('Menu', 'Insert a negative price', 'price = -5000', 'Rejected (error 3819, chk_menu_items_price)',
  lambda: rejected(["INSERT INTO menu_items (category_id,item_name,price) VALUES (1,'Negative Dish',-5000)"], 3819))
T('Menu', 'Insert a duplicate category name', "category_name = 'Drinks'", 'Rejected (error 1062, uq_categories_name)',
  lambda: rejected(["INSERT INTO categories (category_name) VALUES ('Drinks')"], 1062))
T('OrderDetails', 'Insert a quantity of zero', 'order 1, item 2, quantity = 0', 'Rejected (error 3819, chk_order_details_qty)',
  lambda: rejected(["INSERT INTO order_details (order_id,item_id,item_name,quantity,unit_price,line_total) VALUES (1,2,'Chả Giò Rế',0,55000,0)"], 3819))
T('OrderDetails', 'Insert a quantity above the cart limit', 'quantity = 51', 'Rejected (error 3819, max 50 per dish)',
  lambda: rejected(["INSERT INTO order_details (order_id,item_id,item_name,quantity,unit_price,line_total) VALUES (1,2,'Chả Giò Rế',51,55000,2805000)"], 3819))
T('OrderDetails', 'line_total different from quantity x unit_price', 'quantity 2, unit_price 55000, line_total 100000', 'Rejected (error 3819, chk_order_details_total)',
  lambda: rejected(["INSERT INTO order_details (order_id,item_id,item_name,quantity,unit_price,line_total) VALUES (1,2,'Chả Giò Rế',2,55000,100000)"], 3819))
T('OrderDetails', 'Same dish twice in one order', 'order 1 already has item 6; insert item 6 again', 'Rejected (error 1062, uq_order_details_item)',
  lambda: rejected(["INSERT INTO order_details (order_id,item_id,item_name,quantity,unit_price,line_total) VALUES (1,6,'Phở Bò Tái',1,65000,65000)"], 1062))
T('Orders', 'Order total that does not add up', 'subtotal 100000, discount 0, vat 10000, total 999', 'Rejected (error 3819, chk_orders_total)',
  lambda: rejected([order_sql(tot=999)], 3819))
T('Orders', 'Discount larger than subtotal', 'subtotal 100000, discount 150000', 'Rejected (error 3819, chk_orders_amounts)',
  lambda: rejected([order_sql(d=150000, vat=0, tot=-50000)], 3819))
T('Orders', 'DINE_IN order without a table', "order_type = 'DINE_IN', table_id = NULL", 'Rejected (error 3819, chk_orders_table)',
  lambda: rejected([order_sql(ot='DINE_IN')], 3819))
T('Orders', 'TAKEAWAY order with a table', "order_type = 'TAKEAWAY', table_id = 1", 'Rejected (error 3819, chk_orders_table)',
  lambda: rejected([order_sql(tb=1)], 3819))
T('Orders', 'Status value that is not allowed', "order_status = 'COMPLETED'", 'Rejected (error 1265, ENUM)',
  lambda: rejected([order_sql(st='COMPLETED')], 1265))
T('Orders', 'PAID order without paid_at', "order_status = 'PAID', paid_at = NULL", 'Rejected (error 3819, chk_orders_paid_at)',
  lambda: rejected([order_sql(st='PAID')], 3819))
T('Vouchers', 'Duplicate voucher code', "code = 'WELCOME10'", 'Rejected (error 1062)',
  lambda: rejected(["INSERT INTO vouchers (code,title,discount_type,discount_value,valid_from,valid_to) VALUES ('WELCOME10','x','FIXED',1000,'2026-01-01','2026-02-01')"], 1062))
T('Vouchers', 'Percent voucher above 100%', "discount_type = 'PERCENT', discount_value = 150", 'Rejected (error 3819, chk_vouchers_value)',
  lambda: rejected(["INSERT INTO vouchers (code,title,discount_type,discount_value,valid_from,valid_to) VALUES ('BAD150','x','PERCENT',150,'2026-01-01','2026-02-01')"], 3819))
T('Vouchers', 'Voucher that ends before it starts', "valid_from 2026-02-01, valid_to 2026-01-01", 'Rejected (error 3819, chk_vouchers_dates)',
  lambda: rejected(["INSERT INTO vouchers (code,title,discount_type,discount_value,valid_from,valid_to) VALUES ('BADDATE','x','FIXED',1000,'2026-02-01','2026-01-01')"], 3819))
# ---------------- referential actions ----------------
T('Integrity', 'Delete a category that still has dishes', 'DELETE category 2 (Noodle Soups)', 'Rejected (error 1451, ON DELETE RESTRICT)',
  lambda: rejected(["DELETE FROM categories WHERE category_id = 2"], 1451))
T('Integrity', 'Delete a dish that appears in old orders', 'DELETE menu item 6 (Phở Bò Tái)', 'Rejected (error 1451); backend soft-deletes instead',
  lambda: rejected(["DELETE FROM menu_items WHERE item_id = 6"], 1451))
T('Integrity', 'Delete a user who has orders', 'DELETE user 4', 'Rejected (error 1451); admin locks the account instead',
  lambda: rejected(["DELETE FROM users WHERE user_id = 4"], 1451))
def t_cascade():
    st, _ = run_sql(["DELETE FROM orders WHERE order_id = 1"])
    n = q1("SELECT COUNT(*) FROM order_details WHERE order_id = 1")[0][0]
    return f'{st}; remaining detail rows of order 1 = {n}', st == 'OK' and n == 0
T('Integrity', 'Delete an order removes its lines', 'DELETE order 1 (3 lines)', 'Order deleted, its 3 order_details rows deleted (CASCADE)', t_cascade)
# ---------------- functional ----------------
def t_create():
    before = q1("SELECT COUNT(*) FROM orders")[0][0]
    st, oid = create_order([(19, 2), (30, 1), (25, 3)])
    if st != 'OK': return f'{st}: {oid}', False
    o = q1(f"SELECT order_code, subtotal, vat_amount, total FROM orders WHERE order_id={oid}")[0]
    n = q1(f"SELECT COUNT(*) FROM order_details WHERE order_id={oid}")[0][0]
    exp_sub = 2*35000 + 39000 + 3*25000
    ok = n == 3 and float(o[1]) == exp_sub and float(o[3]) == exp_sub + round(exp_sub*0.1) and q1("SELECT COUNT(*) FROM orders")[0][0] == before + 1
    return f'Committed order {o[0]}: 3 lines, subtotal {o[1]:.0f}, VAT {o[2]:.0f}, total {o[3]:.0f}', ok
T('Transactions', 'Create an order with multiple items (transaction 8.3)', 'user 5, TAKEAWAY, items 19x2, 30x1, 25x3', 'COMMIT: 1 order + 3 lines, subtotal 184000, total 202400', t_create)
def t_fail(lines, why):
    def f():
        bo, bd = q1("SELECT COUNT(*) FROM orders")[0][0], q1("SELECT COUNT(*) FROM order_details")[0][0]
        st, info = create_order(lines)
        ao, ad = q1("SELECT COUNT(*) FROM orders")[0][0], q1("SELECT COUNT(*) FROM order_details")[0][0]
        return f'{st} ({info}); orders {bo}->{ao}, order_details {bd}->{ad}', st == 'ROLLED BACK' and (bo, bd) == (ao, ad)
    return f
T('Transactions', 'Second line fails (quantity 0) during order creation', 'items 19x2 then 30x0', 'ROLLBACK: no order and no lines saved', t_fail([(19, 2), (30, 0)], 'qty'))
T('Transactions', 'Order contains a sold-out dish', 'items 19x1 then 5x1 (Nem Nướng, is_available = FALSE)', 'ROLLBACK: no order and no lines saved', t_fail([(19, 1), (5, 1)], 'soldout'))
T('Transactions', 'Order contains a dish that does not exist', 'items 19x1 then 999x1', 'ROLLBACK: no order and no lines saved', t_fail([(19, 1), (999, 1)], 'missing'))
def t_history():
    r = q1("SELECT order_id FROM orders WHERE user_id = 4 ORDER BY created_at DESC")
    ids = [x[0] for x in r]
    return f'Returned order_ids {ids}', ids == [14, 5, 1]
T('Orders', "Retrieve a customer's order history", 'user_id = 4, newest first', 'Orders 14, 5, 1 in that order', t_history)
def t_status():
    st, n = run_sql(["UPDATE orders SET order_status='CONFIRMED' WHERE order_id=20 AND order_status='PENDING'"])
    s = q1("SELECT order_status FROM orders WHERE order_id=20")[0][0]
    return f'{n} row updated; status now {s}', n == 1 and s == 'CONFIRMED'
T('Orders', 'Update an order status', 'order 20: PENDING -> CONFIRMED', '1 row updated, status = CONFIRMED', t_status)
def t_skip():
    st, n = run_sql(["SET @from='PENDING', @to='PAID'", """UPDATE orders SET order_status=@to, paid_at=NOW() WHERE order_id=20 AND order_status=@from
       AND (@from,@to) IN (('PENDING','CONFIRMED'),('CONFIRMED','PREPARING'),('PREPARING','READY'),('READY','SERVED'),('SERVED','PAID'))"""])
    s = q1("SELECT order_status FROM orders WHERE order_id=20")[0][0]
    return f'{n} rows updated; status still {s}', n == 0 and s == 'PENDING'
T('Orders', 'Skip steps in the status flow (query 8.8)', 'order 20: PENDING -> PAID', '0 rows updated, status stays PENDING', t_skip)
def t_cancel(oid, uid, exp_n):
    def f():
        st, n = run_sql([f"UPDATE orders SET order_status='CANCELLED', cancel_reason='Customer cancelled' WHERE order_id={oid} AND user_id={uid} AND order_status='PENDING'"])
        s = q1(f"SELECT order_status FROM orders WHERE order_id={oid}")[0][0]
        return f'{n} rows updated; status {s}', n == exp_n
    return f
T('Orders', 'Customer cancels own PENDING order (query 8.7)', 'order 19, user 11', '1 row updated, status = CANCELLED', t_cancel(19, 11, 1))
T('Orders', 'Customer cancels an order already CONFIRMED', 'order 17, user 8', '0 rows updated (backend returns 409)', t_cancel(17, 8, 0))
T('Orders', "Customer cancels another customer's order", 'order 20 (user 12) by user 4', '0 rows updated (backend returns 403/404)', t_cancel(20, 4, 0))
def t_price():
    run_sql(["UPDATE menu_items SET price = 80000 WHERE item_id = 6"])
    p = q1("SELECT unit_price, line_total FROM order_details WHERE order_id = 1 AND item_id = 6")[0]
    cur = q1("SELECT price FROM menu_items WHERE item_id = 6")[0][0]
    return f'Menu price now {cur:.0f}; order 1 still unit_price {p[0]:.0f}, line_total {p[1]:.0f}', float(cur) == 80000 and float(p[0]) == 60000
T('Orders', 'Change current menu price', 'Phở Bò Tái price 65000 -> 80000, then read order 1', 'Historical order price unchanged (60000)', t_price)
def t_search(qtext, exp):
    def f():
        r = q1(f"SELECT item_name FROM menu_items WHERE is_active AND item_name_search LIKE CONCAT('%', REPLACE(REPLACE('{qtext}','đ','d'),'Đ','D'), '%') ORDER BY item_name")
        names = [x[0] for x in r]
        return f'Found {names}', sorted(names) == sorted(exp)
    return f
T('Menu', 'Search menu without accents', "q = 'pho'", "Phở Bò Tái, Phở Gà", t_search('pho', ['Phở Bò Tái', 'Phở Gà']))
T('Menu', "Search with 'd' for the letter 'đ'", "q = 'dau hu'", 'Đậu Hũ Chiên Sả', t_search('dau hu', ['Đậu Hũ Chiên Sả']))
def t_menu_hidden():
    r = q1("""SELECT COUNT(*), SUM(m.is_available=FALSE) FROM menu_items m JOIN categories c ON c.category_id=m.category_id
              WHERE m.is_active AND c.is_active""")[0]
    return f'{r[0]} dishes shown, {r[1]} of them sold out', r[0] == 33 and r[1] == 3
T('Menu', 'Customer menu hides removed dishes and hidden categories (7.2)', 'no filter', '33 dishes (Nước Mía and Bánh Chưng hidden), 3 marked sold out', t_menu_hidden)
def t_v(code, uid, sub, ot, exp, disc=None):
    def f():
        st, r = voucher(code, uid, sub, ot)
        res, d = r[0]
        return f'{res}, discount {d}', res == exp and (disc is None or int(d) == disc)
    return f
T('Vouchers', 'Valid voucher with cap', 'LUNCH15, user 7, subtotal 345000, DINE_IN', 'VALID, discount 50000 (15% capped at 50000)', t_v('LUNCH15', 7, 345000, 'DINE_IN', 'VALID', 50000))
T('Vouchers', 'First-order voucher for a returning customer', 'WELCOME10, user 4 (has orders)', 'VOUCHER_FIRST_ORDER_ONLY', t_v('WELCOME10', 4, 200000, 'TAKEAWAY', 'VOUCHER_FIRST_ORDER_ONLY'))
T('Vouchers', 'Takeaway voucher on a dine-in order', 'TAKEAWAY20K, DINE_IN', 'VOUCHER_ORDER_TYPE', t_v('TAKEAWAY20K', 6, 200000, 'DINE_IN', 'VOUCHER_ORDER_TYPE'))
T('Vouchers', 'Subtotal below the minimum', 'FAMILY50K, subtotal 300000 (min 400000)', 'VOUCHER_MIN_SUBTOTAL', t_v('FAMILY50K', 6, 300000, 'DINE_IN', 'VOUCHER_MIN_SUBTOTAL'))
T('Vouchers', 'Expired voucher', 'OCTOBER30K (ended 2026-10-31)', 'VOUCHER_EXPIRED', t_v('OCTOBER30K', 6, 300000, 'DINE_IN', 'VOUCHER_EXPIRED'))
T('Vouchers', 'Voucher that has not started', 'TET2027 (starts 2027-01-25)', 'VOUCHER_NOT_STARTED', t_v('TET2027', 6, 300000, 'DINE_IN', 'VOUCHER_NOT_STARTED'))
T('Vouchers', 'Voucher disabled by admin', 'TESTDISABLED', 'VOUCHER_INACTIVE', t_v('TESTDISABLED', 6, 300000, 'DINE_IN', 'VOUCHER_INACTIVE'))
def t_login():
    h = q1("SELECT password_hash FROM users WHERE email='admin@dineease.vn'")[0][0]
    ok = bcrypt.checkpw(b'Password123', h.encode()) and not bcrypt.checkpw(b'wrongpass1', h.encode())
    return f"Hash prefix {h[:7]}; 'Password123' matches, wrong password does not", ok
T('Users', 'Sample account password hash works with BCrypt', "admin@dineease.vn / 'Password123'", 'BCrypt check succeeds for the right password only', t_login)
def t_updated():
    before = q1("SELECT updated_at FROM users WHERE user_id=4")[0][0]
    run_sql(["UPDATE users SET address='New address' WHERE user_id=4"])
    after = q1("SELECT updated_at FROM users WHERE user_id=4")[0][0]
    return f'updated_at {before} -> {after}', after > before
T('Users', 'updated_at changes automatically', 'UPDATE user 4 address', 'updated_at set to the current time', t_updated)
def t_health():
    r = q1("SELECT o.order_id, o.subtotal FROM orders o JOIN order_details d ON d.order_id=o.order_id GROUP BY o.order_id HAVING o.subtotal <> SUM(d.line_total)")
    r2 = q1("SELECT COUNT(*) FROM orders WHERE total <> subtotal - discount_amount + vat_amount OR vat_amount <> ROUND((subtotal-discount_amount)*0.10)")[0][0]
    return f'{len(r)} orders with wrong subtotal, {r2} with wrong VAT/total', len(r) == 0 and r2 == 0
T('Sample data', 'Sample order amounts are consistent', 'all 20 sample orders', '0 mismatches (subtotal = sum of lines, VAT 10%, total formula)', t_health)
def t_counts():
    r = q1("SELECT (SELECT COUNT(*) FROM users),(SELECT COUNT(*) FROM categories),(SELECT COUNT(*) FROM menu_items),(SELECT COUNT(*) FROM orders),(SELECT COUNT(*) FROM order_details),(SELECT COUNT(DISTINCT order_status) FROM orders)")[0]
    return f'users {r[0]}, categories {r[1]}, menu_items {r[2]}, orders {r[3]}, order_details {r[4]}, distinct statuses {r[5]}', r == (14, 8, 35, 20, 60, 7)
T('Sample data', 'Import database.sql + sample_data.sql on a clean server', 'mysql < database.sql; mysql < sample_data.sql', 'No errors; 14 users, 8 categories, 35 dishes, 20 orders, 60 lines, all 7 statuses', t_counts)

reset()
json.dump(tests, open(OUT, 'w'), ensure_ascii=False, indent=1, default=str)
print(sum(t['status'] == 'PASS' for t in tests), '/', len(tests), 'passed')
