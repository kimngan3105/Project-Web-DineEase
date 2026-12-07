"""Builds Data_Dictionary.xlsx (from the live schema) and database_testing.xlsx (from test results JSON).

Usage: python3 tools/make_excel.py <output_dir> <test_results.json>
"""
import json, os, re, sys
import pymysql
from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter

out_dir, results_path = sys.argv[1], sys.argv[2]
kw = dict(user=os.getenv('DB_USER', 'root'), password=os.getenv('DB_PASSWORD', ''), database='information_schema', charset='utf8mb4')
if os.getenv('DB_HOST'): kw['host'] = os.getenv('DB_HOST')
else: kw['unix_socket'] = '/var/run/mysqld/mysqld.sock'
cur = pymysql.connect(**kw).cursor()

HEAD = PatternFill('solid', fgColor='1F4E79'); HFONT = Font(bold=True, color='FFFFFF')
THIN = Side(style='thin', color='BFBFBF'); BORDER = Border(left=THIN, right=THIN, top=THIN, bottom=THIN)
WRAP = Alignment(wrap_text=True, vertical='top')
PASS = PatternFill('solid', fgColor='C6EFCE'); FAIL = PatternFill('solid', fgColor='FFC7CE')

def sheet(ws, headers, rows, widths):
    ws.append(headers)
    for c in ws[1]: c.fill, c.font, c.alignment, c.border = HEAD, HFONT, Alignment(vertical='center', wrap_text=True), BORDER
    for r in rows:
        ws.append(r)
        for c in ws[ws.max_row]: c.alignment, c.border = WRAP, BORDER
    for i, w in enumerate(widths, 1): ws.column_dimensions[get_column_letter(i)].width = w
    ws.freeze_panes = 'A2'
    ws.auto_filter.ref = ws.dimensions

ORDER = ['users', 'categories', 'menu_items', 'orders', 'order_details', 'dining_tables', 'vouchers']
TABLE_PURPOSE = {
    'users': 'Customer, staff and admin accounts (register, login, profile, user management).',
    'categories': 'Food categories used for the menu filter chips.',
    'menu_items': 'Dishes and drinks with their current price and availability.',
    'orders': 'One row per customer order: type, table, status, payment choice, voucher and money totals.',
    'order_details': 'The dishes inside an order, with the price and name copied at order time.',
    'dining_tables': 'Restaurant tables a customer can choose for a DINE_IN order.',
    'vouchers': 'Promo codes shown on the home page and applied at checkout.',
}
# purpose of columns that have no COMMENT in database.sql
PURPOSE = {
    'user_id': 'Unique user ID', 'full_name': "User's full name (min 2 characters)", 'email': 'Login email, unique (case-insensitive)',
    'role': 'CUSTOMER, STAFF or ADMIN', 'category_id': 'Category ID', 'category_name': 'Category name shown to customers',
    'description': 'Free-text description', 'item_id': 'Menu item (dish) ID', 'item_name': 'Dish name (Vietnamese, with accents)',
    'price': 'Current selling price in VND', 'created_at': 'Row creation time (set by MySQL)', 'updated_at': 'Last update time (set by MySQL)',
    'table_id': 'Dining table ID', 'voucher_id': 'Voucher ID', 'title': 'Voucher title shown on the card', 'discount_type': 'PERCENT or FIXED amount',
    'valid_from': 'Start of validity', 'valid_to': 'End of validity', 'order_id': 'Order ID', 'user_id@orders': 'Customer who placed the order',
    'order_type': 'DINE_IN or TAKEAWAY', 'order_status': 'Current status (see Enum values sheet)', 'discount_amount': 'Discount from the voucher, in VND',
    'vat_amount': 'VAT 10% of (subtotal - discount_amount)', 'total': 'Amount to pay = subtotal - discount_amount + vat_amount',
    'order_detail_id': 'Order line ID', 'quantity': 'Number of portions, 1 to 50', 'unit_price': 'Price of one portion at order time (copied from menu_items.price)',
    'line_total': 'quantity x unit_price', 'is_active': 'FALSE = disabled / hidden', 'subtotal': 'Sum of the order lines before discount and VAT',
    'item_name_search': 'Search copy of item_name with đ replaced by d (generated)', 'item_name@order_details': 'Dish name at order time (snapshot)',
}

cur.execute("""SELECT c.TABLE_NAME, c.ORDINAL_POSITION, c.COLUMN_NAME, c.COLUMN_TYPE, c.IS_NULLABLE, c.COLUMN_DEFAULT, c.COLUMN_KEY,
                      c.EXTRA, c.COLUMN_COMMENT, c.GENERATION_EXPRESSION
               FROM COLUMNS c WHERE c.TABLE_SCHEMA='dineease'""")
cols = sorted(cur.fetchall(), key=lambda r: (ORDER.index(r[0]), r[1]))
cur.execute("""SELECT TABLE_NAME, COLUMN_NAME, REFERENCED_TABLE_NAME, REFERENCED_COLUMN_NAME, CONSTRAINT_NAME
               FROM KEY_COLUMN_USAGE WHERE TABLE_SCHEMA='dineease' AND REFERENCED_TABLE_NAME IS NOT NULL""")
fk = {(r[0], r[1]): r for r in cur.fetchall()}
cur.execute("""SELECT TABLE_NAME, INDEX_NAME, GROUP_CONCAT(COLUMN_NAME ORDER BY SEQ_IN_INDEX), MAX(NON_UNIQUE)
               FROM STATISTICS WHERE TABLE_SCHEMA='dineease' GROUP BY TABLE_NAME, INDEX_NAME""")
indexes = sorted(cur.fetchall(), key=lambda r: (ORDER.index(r[0]), r[1] != 'PRIMARY', r[1]))
uniq = {}
for t, name, colstr, nonu in indexes:
    if name != 'PRIMARY' and not int(nonu):
        for c in colstr.split(','): uniq.setdefault((t, c), []).append(name if ',' in colstr else 'UNIQUE')
cur.execute("""SELECT tc.TABLE_NAME, cc.CONSTRAINT_NAME, cc.CHECK_CLAUSE FROM CHECK_CONSTRAINTS cc
               JOIN TABLE_CONSTRAINTS tc ON tc.CONSTRAINT_NAME=cc.CONSTRAINT_NAME AND tc.CONSTRAINT_SCHEMA=cc.CONSTRAINT_SCHEMA
               WHERE cc.CONSTRAINT_SCHEMA='dineease'""")
checks = sorted(cur.fetchall(), key=lambda r: (ORDER.index(r[0]), r[1]))
cur.execute("""SELECT CONSTRAINT_NAME, UPDATE_RULE, DELETE_RULE FROM REFERENTIAL_CONSTRAINTS WHERE CONSTRAINT_SCHEMA='dineease'""")
rules = {r[0]: r[1:] for r in cur.fetchall()}
def clean(expr): return re.sub(r"_(utf8mb4|latin1)\\?'", "'", expr.replace('`', '')).replace("\\'", "'")

wb = Workbook()
ws = wb.active; ws.title = 'Tables'
cur.execute("SELECT TABLE_NAME, TABLE_ROWS FROM TABLES WHERE TABLE_SCHEMA='dineease'")
sheet(ws, ['Table', 'Core / Supporting', 'Purpose', 'Primary key', 'Columns'],
      [[t, 'Core' if t in ('users', 'categories', 'menu_items', 'orders', 'order_details') else 'Supporting (used by the frontend)',
        TABLE_PURPOSE[t], next(c[2] for c in cols if c[0] == t and c[6] == 'PRI'), sum(1 for c in cols if c[0] == t)] for t in ORDER],
      [16, 30, 80, 18, 10])

rows = []
for t, pos, c, typ, nul, dflt, key, extra, comment, gen in cols:
    cons = []
    if key == 'PRI': cons.append('PK')
    if (t, c) in fk: r = fk[(t, c)]; cons.append(f'FK -> {r[2]}.{r[3]}')
    for u in uniq.get((t, c), []): cons.append('UNIQUE' if u == 'UNIQUE' else f'UNIQUE ({u}, composite)')
    if 'auto_increment' in extra: cons.append('AUTO_INCREMENT')
    if 'on update' in extra.lower(): cons.append('ON UPDATE CURRENT_TIMESTAMP')
    if gen: cons.append('GENERATED STORED: ' + clean(gen))
    chk = [n for tt, n, cl in checks if tt == t and re.search(rf'\b{c}\b', cl)]
    if chk: cons.append('CHECK: ' + ', '.join(chk))
    default = '' if dflt is None else ('CURRENT_TIMESTAMP' if 'CURRENT_TIMESTAMP' in str(dflt) else str(dflt))
    if typ == 'tinyint(1)': typ = 'BOOLEAN (tinyint(1))'; default = {'1': 'TRUE', '0': 'FALSE'}.get(default, default)
    purpose = comment or PURPOSE.get(f'{c}@{t}') or PURPOSE.get(c, '')
    rows.append([t, c, typ.upper(), 'NO' if nul == 'NO' else 'YES', default, '; '.join(cons), purpose])
sheet(wb.create_sheet('Columns'), ['Table', 'Column', 'Data type', 'Null allowed', 'Default', 'Keys & constraints', 'Purpose'],
      rows, [15, 18, 34, 8, 18, 48, 70])

sheet(wb.create_sheet('Foreign keys'), ['Constraint', 'Child table.column', 'Parent table.column', 'Relationship', 'ON UPDATE', 'ON DELETE'],
      [[r[4], f'{r[0]}.{r[1]}', f'{r[2]}.{r[3]}',
        {'fk_orders_table': 'dining_tables 0..1 : N orders', 'fk_orders_voucher': 'vouchers 0..1 : N orders',
         'fk_order_details_order': 'orders 1 : 1..N order_details'}.get(r[4], f'{r[2]} 1 : N {r[0]}'), *rules[r[4]]]
       for r in sorted(fk.values(), key=lambda r: ORDER.index(r[0]))], [26, 28, 30, 32, 12, 12])
sheet(wb.create_sheet('Check constraints'), ['Table', 'Constraint', 'Rule (as stored by MySQL)'],
      [[t, n, clean(cl)] for t, n, cl in checks], [15, 28, 110])
sheet(wb.create_sheet('Indexes'), ['Table', 'Index', 'Columns', 'Unique', 'Used by'],
      [[t, n, cs, 'YES' if not int(nu) else 'NO', {
          'idx_users_role': 'Admin user lists by role', 'idx_menu_items_category_avail': 'Menu filter by category (7.2, 7.4)',
          'idx_menu_items_name_search': 'Menu search by name prefix', 'idx_orders_user_created': 'My orders, newest first (8.6)',
          'idx_orders_status_created': 'Staff board / pending orders (8.10, 8.11)', 'idx_orders_created': 'Dashboard by date (9.x)',
          'idx_order_details_item': 'Best sellers, FK check', 'idx_vouchers_validity': 'Active/upcoming voucher list (8.2a)',
       }.get(n, 'Primary key' if n == 'PRIMARY' else ('Uniqueness rule' if not int(nu) else 'Foreign key lookup'))] for t, n, cs, nu in indexes],
      [15, 32, 36, 8, 45])
sheet(wb.create_sheet('Enum values'), ['Table.column', 'Value', 'Meaning'], [
    ['users.role', 'CUSTOMER', 'Registers on the website, orders food, sees only own orders'],
    ['users.role', 'STAFF', 'Sees all orders, updates statuses, marks dishes sold out'],
    ['users.role', 'ADMIN', 'Everything staff can do + manage menu, categories, vouchers, users, dashboard'],
    ['orders.order_type', 'DINE_IN', 'Eat at the restaurant; table_id required'],
    ['orders.order_type', 'TAKEAWAY', 'Pick up; table_id must be NULL'],
    *[['orders.order_status', s, m] for s, m in [('PENDING', 'Just placed, waiting for staff. Customer may cancel.'), ('CONFIRMED', 'Accepted by staff'),
        ('PREPARING', 'Kitchen is cooking'), ('READY', 'Ready to serve / pick up'), ('SERVED', 'Delivered to the table or handed over'),
        ('PAID', 'Paid, final. Counts as revenue. paid_at is set.'), ('CANCELLED', 'Cancelled by customer (PENDING) or rejected by staff (PENDING/CONFIRMED). Final.')]],
    ['orders.payment_method', 'CASH / CARD / TRANSFER', 'Simulated: only the choice is recorded, payment happens at the restaurant'],
    ['vouchers.discount_type', 'PERCENT', 'discount = subtotal x value / 100, capped by max_discount'],
    ['vouchers.discount_type', 'FIXED', 'discount = value (never more than subtotal)'],
], [26, 26, 90])
os.makedirs(out_dir, exist_ok=True)
wb.save(os.path.join(out_dir, 'Data_Dictionary.xlsx'))

# ---------------- testing report ----------------
tests = json.load(open(results_path, encoding='utf-8'))
wb = Workbook(); ws = wb.active; ws.title = 'Test cases'
sheet(ws, ['Test case ID', 'Area', 'Test description', 'Input data', 'Expected result', 'Actual result', 'Pass/Fail'],
      [[t['id'], t['area'], t['desc'], t['input'], t['expected'], t['actual'], t['status']] for t in tests],
      [11, 13, 42, 42, 44, 60, 10])
for row in ws.iter_rows(min_row=2):
    row[6].fill = PASS if row[6].value == 'PASS' else FAIL
    row[6].font = Font(bold=True)
s = wb.create_sheet('Summary')
passed = sum(t['status'] == 'PASS' for t in tests)
areas = {}
for t in tests: areas.setdefault(t['area'], [0, 0]); areas[t['area']][0] += 1; areas[t['area']][1] += t['status'] == 'PASS'
sheet(s, ['Area', 'Test cases', 'Passed', 'Failed'], [[a, n, p, n - p] for a, (n, p) in areas.items()] + [['TOTAL', len(tests), passed, len(tests) - passed]], [18, 12, 10, 10])
for c in s[s.max_row]: c.font = Font(bold=True)
s.append([]); s.append(['Environment', 'MySQL 8.0 (InnoDB, utf8mb4_0900_ai_ci, STRICT_TRANS_TABLES).'])
s.append(['Method', 'Automated: tools/run_tests.py re-imports database.sql + sample_data.sql before EVERY test case, runs it, and records the real MySQL result.'])
s.append(['Run date', '2026-12-05'])
wb.save(os.path.join(out_dir, 'database_testing.xlsx'))
print('Excel files written to', out_dir, f'({passed}/{len(tests)} tests passed)')
