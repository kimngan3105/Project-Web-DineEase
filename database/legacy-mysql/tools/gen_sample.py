"""Re-generates sample_data.sql with consistent money values (and fresh BCrypt hashes).

Usage: python3 tools/gen_sample.py sample_data.sql      (needs: pip install bcrypt)
Edit the users / items / orders lists below, run, then re-import. Voucher rules are asserted.
"""
import bcrypt, json, sys
from datetime import datetime

OUT = sys.argv[1]
PASSWORD = 'Password123'
HASH = bcrypt.hashpw(PASSWORD.encode(), bcrypt.gensalt(rounds=10, prefix=b'2a')).decode()
VAT = 0.10

def q(v):
    if v is None: return 'NULL'
    if isinstance(v, bool): return 'TRUE' if v else 'FALSE'
    if isinstance(v, (int, float)): return str(v)
    return "'" + str(v).replace("\\", "\\\\").replace("'", "''") + "'"

users = [  # full_name, email, phone, address, role, active, created
    ('Pham Minh Quan', 'admin@dineease.vn', '0901000001', None, 'ADMIN', True, '2026-09-01 08:00:00'),
    ('Vo Thanh Tam', 'tam.staff@dineease.vn', '0901000002', None, 'STAFF', True, '2026-09-01 08:10:00'),
    ('Dang Ngoc Lan', 'lan.staff@dineease.vn', '0901000003', None, 'STAFF', True, '2026-09-05 09:00:00'),
    ('Nguyen Thu Ha', 'ha.nguyen@example.com', '0912345601', '12 Nguyen Du, District 1, Ho Chi Minh City', 'CUSTOMER', True, '2026-10-02 19:12:00'),
    ('Tran Quang Huy', 'huy.tran@example.com', '0912345602', '45 Le Loi, Thu Duc City', 'CUSTOMER', True, '2026-10-05 11:30:00'),
    ('Le Minh Chau', 'chau.le@example.com', '0912345603', None, 'CUSTOMER', True, '2026-10-08 12:05:00'),
    ('Hoang Gia Bao', 'bao.hoang@example.com', '0912345604', 'VNU Dormitory Zone A, Dong Hoa Ward', 'CUSTOMER', True, '2026-10-12 18:40:00'),
    ('Bui Khanh Linh', 'linh.bui@example.com', '0912345605', None, 'CUSTOMER', True, '2026-10-15 20:01:00'),
    ('Do Duc Anh', 'anh.do@example.com', '0912345606', '88 Vo Van Ngan, Thu Duc City', 'CUSTOMER', True, '2026-10-20 07:45:00'),
    ('Ngo Phuong Thao', 'thao.ngo@example.com', '0912345607', None, 'CUSTOMER', True, '2026-10-28 13:22:00'),
    ('Vu Hai Nam', 'nam.vu@example.com', '0912345608', '5 Pham Van Dong, Thu Duc City', 'CUSTOMER', True, '2026-11-03 17:10:00'),
    ('Phan My Duyen', 'duyen.phan@example.com', '0912345609', None, 'CUSTOMER', True, '2026-11-10 10:00:00'),
    ('Truong Tuan Kiet', 'kiet.truong@example.com', '0912345610', None, 'CUSTOMER', True, '2026-11-25 21:15:00'),
    ('Ly Hoang Phuc', 'phuc.ly@example.com', '0912345611', None, 'CUSTOMER', False, '2026-11-02 09:30:00'),
]

categories = [  # name, desc, sort, active
    ('Appetizers', 'Fresh rolls, crispy rolls and light starters to share.', 1, True),
    ('Noodle Soups', 'Pho, bun and hu tieu in slow-cooked broths.', 2, True),
    ('Rice Dishes', 'Broken rice and rice plates served with soup and pickles.', 3, True),
    ('Main Course', 'Family-style dishes to share, best with steamed rice.', 4, True),
    ('Fast Food', 'Quick bites: banh mi, banh xeo and fried snacks.', 5, True),
    ('Desserts', 'Sweet soups, flan and traditional Vietnamese desserts.', 6, True),
    ('Drinks', 'Vietnamese coffee, fruit teas, juices and smoothies.', 7, True),
    ('Seasonal Specials', 'Limited dishes for holidays such as Tet. Hidden outside the season.', 8, False),
]

# cat, name, desc, price, available, active
items = [
    (1, 'Gỏi Cuốn Tôm Thịt', 'Fresh rice paper rolls with shrimp, pork, herbs and peanut dipping sauce (2 rolls).', 45000, True, True),
    (1, 'Chả Giò Rế', 'Crispy net-wrapped spring rolls with pork and taro, served with fish sauce.', 55000, True, True),
    (1, 'Gỏi Ngó Sen Tôm Thịt', 'Lotus stem salad with shrimp, pork, herbs and roasted peanuts.', 65000, True, True),
    (1, 'Đậu Hũ Chiên Sả', 'Fried tofu tossed with lemongrass and chili. Vegetarian.', 40000, True, True),
    (1, 'Nem Nướng Nha Trang', 'Grilled pork sausage rolls with rice paper and herbs.', 60000, False, True),
    (2, 'Phở Bò Tái', 'Rice noodle soup with rare beef slices in a 12-hour beef bone broth.', 65000, True, True),
    (2, 'Phở Gà', 'Rice noodle soup with shredded free-range chicken.', 60000, True, True),
    (2, 'Bún Bò Huế', 'Spicy lemongrass beef noodle soup from Hue with beef shank and pork knuckle.', 70000, True, True),
    (2, 'Hủ Tiếu Nam Vang', 'Clear pork broth noodle soup with shrimp, minced pork and quail eggs.', 65000, True, True),
    (2, 'Bún Riêu Cua', 'Crab and tomato noodle soup with tofu and fresh herbs.', 60000, True, True),
    (3, 'Cơm Gà Nướng Sả', 'Lemongrass grilled chicken with steamed rice, pickles and soup.', 55000, True, True),
    (3, 'Cơm Tấm Sườn Bì Chả', 'Broken rice with grilled pork chop, shredded pork skin and egg meatloaf.', 60000, True, True),
    (3, 'Cơm Chiên Dương Châu', 'Yangzhou fried rice with shrimp, Chinese sausage and egg.', 55000, True, True),
    (3, 'Cơm Bò Lúc Lắc', 'Shaking beef cubes with tomato rice and watercress salad.', 85000, True, True),
    (4, 'Cá Kho Tộ', 'Caramelized braised catfish in a clay pot, served with rice.', 95000, True, True),
    (4, 'Gà Kho Gừng', 'Chicken braised with ginger and caramel sauce.', 85000, True, True),
    (4, 'Canh Chua Cá Lóc', 'Sweet and sour snakehead fish soup with pineapple and tamarind (for 2-3 people).', 90000, True, True),
    (4, 'Sườn Nướng Mật Ong', 'Honey-glazed grilled pork ribs with steamed rice.', 110000, False, True),
    (5, 'Bánh Mì Thịt Nướng', 'Baguette with grilled pork, pate, pickled vegetables and cilantro.', 35000, True, True),
    (5, 'Bánh Mì Ốp La', 'Baguette with two fried eggs, pate and chili sauce.', 30000, True, True),
    (5, 'Bánh Xèo Miền Tây', 'Crispy turmeric pancake with shrimp, pork and bean sprouts.', 55000, True, True),
    (5, 'Khoai Tây Chiên', 'French fries with chili salt.', 35000, True, True),
    (5, 'Gà Rán Giòn', 'Crispy fried chicken (3 pieces) with fish sauce glaze.', 65000, True, True),
    (6, 'Chè Ba Màu', 'Three-color sweet soup with mung bean, red bean, jelly and coconut milk.', 30000, True, True),
    (6, 'Bánh Flan', 'Caramel custard with a splash of black coffee.', 25000, True, True),
    (6, 'Chè Khúc Bạch', 'Almond panna cotta cubes with lychee and longan.', 35000, True, True),
    (6, 'Sữa Chua Nếp Cẩm', 'Yogurt with purple sticky rice.', 30000, False, True),
    (7, 'Cà Phê Sữa Đá', 'Vietnamese iced coffee with condensed milk.', 29000, True, True),
    (7, 'Cà Phê Đen Đá', 'Strong Vietnamese iced black coffee.', 25000, True, True),
    (7, 'Trà Đào Cam Sả', 'Peach tea with orange and lemongrass.', 39000, True, True),
    (7, 'Nước Ép Cam', 'Freshly squeezed orange juice.', 35000, True, True),
    (7, 'Sinh Tố Bơ', 'Avocado smoothie with condensed milk.', 45000, True, True),
    (7, 'Trà Đá', 'Iced green tea, free refill.', 5000, True, True),
    (7, 'Nước Mía', 'Sugarcane juice with kumquat. Removed from the menu.', 20000, False, False),
    (8, 'Bánh Chưng', 'Square sticky rice cake with pork and mung bean (Tet special).', 90000, True, True),
]
price = {i + 1: it[3] for i, it in enumerate(items)}
iname = {i + 1: it[1] for i, it in enumerate(items)}
# Price history: Pho Bo Tai went from 60,000 to 65,000 on 2026-12-01.
OLD_PRICE = {6: (60000, '2026-12-01')}

tables = [('A01', 2), ('A02', 2), ('A03', 4), ('A04', 4), ('A05', 4), ('A06', 4),
          ('B01', 6), ('B02', 6), ('B03', 8), ('VIP1', 12), ('A07', 2)]
tables_active = [True] * 10 + [False]

vouchers = [  # code,title,desc,type,value,max,min,otype,first,limit,per_user,from,to,featured,active
    ('WELCOME10', 'Welcome Offer 10%', '10% off your first DineEase order.', 'PERCENT', 10, 30000, 0, None, True, None, 1, '2026-01-01 00:00:00', '2027-12-31 23:59:59', False, True),
    ('TAKEAWAY20K', 'Takeaway Saver', '20,000 VND off takeaway orders from 100,000 VND.', 'FIXED', 20000, None, 100000, 'TAKEAWAY', False, None, None, '2026-11-01 00:00:00', '2027-03-31 23:59:59', False, True),
    ('LUNCH15', 'Lunch Together 15%', '15% off dine-in orders from 150,000 VND.', 'PERCENT', 15, 50000, 150000, 'DINE_IN', False, None, 3, '2026-11-01 00:00:00', '2027-06-30 23:59:59', False, True),
    ('FAMILY50K', 'Family Feast', '50,000 VND off orders from 400,000 VND. Great for groups.', 'FIXED', 50000, None, 400000, None, False, 200, 2, '2026-11-15 00:00:00', '2027-01-31 23:59:59', True, True),
    ('TET2027', 'Lunar New Year 2027', '20% off during Tet holiday week.', 'PERCENT', 20, 80000, 200000, None, False, 500, 1, '2027-01-25 00:00:00', '2027-02-20 23:59:59', False, True),
    ('OCTOBER30K', 'October Treat', '30,000 VND off orders from 200,000 VND. Expired.', 'FIXED', 30000, None, 200000, None, False, 100, 1, '2026-10-01 00:00:00', '2026-10-31 23:59:59', False, True),
    ('TESTDISABLED', 'Disabled Test Code', 'Disabled by admin, must always be rejected.', 'PERCENT', 50, 100000, 0, None, False, None, 1, '2026-01-01 00:00:00', '2027-12-31 23:59:59', False, False),
]
vid = {v[0]: i + 1 for i, v in enumerate(vouchers)}
tid = {t[0]: i + 1 for i, t in enumerate(tables)}

# user_id, type, table, status, payment, voucher, created, items, notes, cancel_reason, status_updated
orders = [
    (4, 'DINE_IN', 'A03', 'PAID', 'CASH', 'WELCOME10', '2026-11-02 12:10:00', [(6, 2), (1, 1), (28, 2)], 'Less spicy please', None, '2026-11-02 13:05:00'),
    (5, 'TAKEAWAY', None, 'PAID', 'TRANSFER', 'WELCOME10', '2026-11-04 18:30:00', [(12, 2), (30, 2)], None, None, '2026-11-04 18:55:00'),
    (6, 'DINE_IN', 'A01', 'PAID', 'CARD', None, '2026-11-06 19:00:00', [(11, 1), (31, 1), (25, 1)], None, None, '2026-11-06 19:50:00'),
    (7, 'DINE_IN', 'B01', 'PAID', 'CASH', 'LUNCH15', '2026-11-08 11:45:00', [(8, 2), (9, 2), (2, 1), (33, 4)], 'Table near the window if possible', None, '2026-11-08 12:50:00'),
    (4, 'TAKEAWAY', None, 'CANCELLED', 'CASH', None, '2026-11-09 17:20:00', [(19, 2), (29, 1)], None, 'Customer cancelled before confirmation', '2026-11-09 17:24:00'),
    (8, 'TAKEAWAY', None, 'PAID', 'TRANSFER', 'TAKEAWAY20K', '2026-11-12 12:00:00', [(21, 1), (19, 2), (28, 1)], 'No cilantro', None, '2026-11-12 12:25:00'),
    (9, 'DINE_IN', 'A04', 'PAID', 'CARD', None, '2026-11-15 18:40:00', [(15, 1), (17, 1), (16, 1), (33, 3)], None, None, '2026-11-15 19:55:00'),
    (10, 'DINE_IN', 'VIP1', 'PAID', 'TRANSFER', 'FAMILY50K', '2026-11-20 19:00:00', [(6, 4), (14, 3), (3, 2), (17, 1), (30, 4), (24, 4)], 'Birthday dinner, please bring the cake at 20:00', None, '2026-11-20 21:10:00'),
    (5, 'DINE_IN', 'A02', 'CANCELLED', 'CASH', None, '2026-11-22 20:45:00', [(26, 2), (32, 2)], None, 'Rejected by staff: kitchen closing', '2026-11-22 20:50:00'),
    (11, 'TAKEAWAY', None, 'PAID', 'CASH', None, '2026-11-25 07:50:00', [(20, 2), (29, 2)], None, None, '2026-11-25 08:05:00'),
    (12, 'DINE_IN', 'A05', 'PAID', 'CARD', 'WELCOME10', '2026-11-28 12:15:00', [(10, 1), (13, 1), (31, 2)], None, None, '2026-11-28 13:00:00'),
    (6, 'TAKEAWAY', None, 'CANCELLED', 'TRANSFER', None, '2026-12-01 11:30:00', [(23, 1), (22, 1)], None, 'Customer cancelled before confirmation', '2026-12-01 11:33:00'),
    (13, 'DINE_IN', 'B02', 'SERVED', 'CASH', 'LUNCH15', '2026-12-04 12:20:00', [(6, 2), (7, 1), (11, 2), (1, 2), (33, 5)], None, None, '2026-12-04 12:55:00'),
    (4, 'TAKEAWAY', None, 'READY', 'TRANSFER', 'TAKEAWAY20K', '2026-12-05 10:40:00', [(12, 2), (2, 1), (30, 2)], 'I will pick up at 11:15', None, '2026-12-05 11:00:00'),
    (7, 'DINE_IN', 'A03', 'PREPARING', 'CARD', None, '2026-12-05 11:05:00', [(8, 1), (4, 1), (28, 1)], None, None, '2026-12-05 11:10:00'),
    (9, 'DINE_IN', 'B03', 'PREPARING', 'CASH', None, '2026-12-05 11:12:00', [(15, 1), (16, 1), (3, 1), (33, 6), (24, 3)], 'Two extra bowls of rice', None, '2026-12-05 11:20:00'),
    (8, 'TAKEAWAY', None, 'CONFIRMED', 'CASH', None, '2026-12-05 11:18:00', [(19, 3)], None, None, '2026-12-05 11:21:00'),
    (10, 'DINE_IN', 'A06', 'CONFIRMED', 'TRANSFER', None, '2026-12-05 11:22:00', [(9, 2), (25, 2)], None, None, '2026-12-05 11:24:00'),
    (11, 'DINE_IN', 'A01', 'PENDING', 'CASH', None, '2026-12-05 11:25:00', [(6, 1), (28, 1)], None, None, '2026-12-05 11:25:00'),
    (12, 'TAKEAWAY', None, 'PENDING', 'CARD', None, '2026-12-05 11:27:00', [(21, 2), (30, 1), (26, 1)], 'Extra sauce', None, '2026-12-05 11:27:00'),
]

def unit_price(item, created):
    if item in OLD_PRICE and created < OLD_PRICE[item][1]:
        return OLD_PRICE[item][0]
    return price[item]

def discount(code, sub, otype, uid, created, prior):
    v = vouchers[vid[code] - 1]
    _, _, _, t, val, mx, mn, vo, first, *_ = v
    assert v[11] <= created <= v[12], (code, created)
    assert sub >= mn, (code, sub)
    assert vo in (None, otype), (code, otype)
    if first: assert prior == 0, (code, uid)
    d = sub * val / 100 if t == 'PERCENT' else val
    if mx: d = min(d, mx)
    return round(min(d, sub))

L = []
w = L.append
w('-- =====================================================================')
w('-- DineEase - sample_data.sql : realistic test data')
w('-- Run AFTER database.sql:  mysql -u root -p dineease < sample_data.sql')
w('-- Generated with consistent money values:')
w('--   line_total = quantity * unit_price,  subtotal = SUM(line_total),')
w('--   vat_amount = ROUND((subtotal - discount_amount) * 0.10),')
w('--   total = subtotal - discount_amount + vat_amount')
w(f"-- Every sample account has the password:  {PASSWORD}")
w('--   (stored as a BCrypt $2a$10$ hash, compatible with Spring BCryptPasswordEncoder)')
w('-- Price history: Phở Bò Tái (item 6) cost 60,000 before 2026-12-01 and')
w('--   65,000 after, so older orders keep 60,000 in order_details.unit_price.')
w('-- =====================================================================')
w('USE dineease;\nSET NAMES utf8mb4;\n')
w('START TRANSACTION;\n')

w('-- ---------- users (1 admin, 2 staff, 11 customers; user 14 is locked) ----------')
w('INSERT INTO users (user_id, full_name, email, password_hash, phone, address, role, is_active, created_at, updated_at) VALUES')
w(',\n'.join(f"  ({i+1}, {q(u[0])}, {q(u[1])}, {q(HASH)}, {q(u[2])}, {q(u[3])}, {q(u[4])}, {q(u[5])}, {q(u[6])}, {q(u[6])})" for i, u in enumerate(users)) + ';\n')

w('-- ---------- categories (category 8 is inactive) ----------')
w('INSERT INTO categories (category_id, category_name, description, sort_order, is_active) VALUES')
w(',\n'.join(f"  ({i+1}, {q(c[0])}, {q(c[1])}, {c[2]}, {q(c[3])})" for i, c in enumerate(categories)) + ';\n')

w('-- ---------- menu_items (is_available = FALSE -> "sold out"; is_active = FALSE -> removed) ----------')
w("-- image_url is NULL on purpose: the frontend then draws its placeholder plate.")
w('INSERT INTO menu_items (item_id, category_id, item_name, description, price, image_url, is_available, is_active, created_at, updated_at) VALUES')
rows = []
for i, it in enumerate(items):
    upd = '2026-12-01 08:00:00' if (i + 1) in OLD_PRICE else '2026-10-01 08:00:00'
    rows.append(f"  ({i+1}, {it[0]}, {q(it[1])}, {q(it[2])}, {it[3]:.2f}, NULL, {q(it[4])}, {q(it[5])}, '2026-10-01 08:00:00', {q(upd)})")
w(',\n'.join(rows) + ';\n')

w('-- ---------- dining_tables (A07 is out of service) ----------')
w('INSERT INTO dining_tables (table_id, table_code, capacity, is_active) VALUES')
w(',\n'.join(f"  ({i+1}, {q(t[0])}, {t[1]}, {q(a)})" for i, (t, a) in enumerate(zip(tables, tables_active))) + ';\n')

w('-- ---------- vouchers (TET2027 = upcoming, OCTOBER30K = expired, TESTDISABLED = disabled) ----------')
w('INSERT INTO vouchers (voucher_id, code, title, description, discount_type, discount_value, max_discount, min_subtotal, order_type, first_order_only, usage_limit, per_user_limit, valid_from, valid_to, is_featured, is_active, image_url, created_at, updated_at) VALUES')
w(',\n'.join("  (" + ', '.join([str(i+1)] + [q(x) for x in v] + ['NULL', "'2026-10-01 08:00:00'", "'2026-10-01 08:00:00'"]) + ")" for i, v in enumerate(vouchers)) + ';\n')

orow, drow = [], []
seen_orders = {}
summary = []
did = 0
for oid, o in enumerate(orders, 1):
    uid, ot, tb, st, pm, vc, created, its, notes, reason, upd = o
    lines = [(it, qty, unit_price(it, created)) for it, qty in its]
    sub = sum(qty * up for _, qty, up in lines)
    prior = seen_orders.get(uid, 0)
    d = discount(vc, sub, ot, uid, created, prior) if vc else 0
    vat = round((sub - d) * VAT)
    tot = sub - d + vat
    if st != 'CANCELLED': seen_orders[uid] = prior + 1
    code = f"DE-{created[:10].replace('-', '')}-{oid:04d}"
    paid = upd if st == 'PAID' else None
    orow.append(f"  ({oid}, {q(code)}, {uid}, {q(ot)}, {tid[tb] if tb else 'NULL'}, {q(st)}, {q(pm)}, {vid[vc] if vc else 'NULL'}, "
                f"{sub:.2f}, {d:.2f}, {vat:.2f}, {tot:.2f}, {q(notes)}, {q(reason)}, {q(paid)}, {q(created)}, {q(upd)})")
    for it, qty, up in lines:
        did += 1
        drow.append(f"  ({did}, {oid}, {it}, {q(iname[it])}, {qty}, {up:.2f}, {qty*up:.2f})")
    summary.append((oid, code, st, sub, d, vat, tot))

w('-- ---------- orders (20 orders, all 7 statuses) ----------')
w('INSERT INTO orders (order_id, order_code, user_id, order_type, table_id, order_status, payment_method, voucher_id, subtotal, discount_amount, vat_amount, total, notes, cancel_reason, paid_at, created_at, updated_at) VALUES')
w(',\n'.join(orow) + ';\n')
w(f'-- ---------- order_details ({did} lines) ----------')
w('INSERT INTO order_details (order_detail_id, order_id, item_id, item_name, quantity, unit_price, line_total) VALUES')
w(',\n'.join(drow) + ';\n')
w('COMMIT;\n')
w('-- Quick check after import (expected: users 14, categories 8, menu_items 35,')
w(f'-- dining_tables 11, vouchers 7, orders 20, order_details {did}):')
w("SELECT 'users' AS table_name, COUNT(*) AS row_count FROM users UNION ALL SELECT 'categories', COUNT(*) FROM categories UNION ALL SELECT 'menu_items', COUNT(*) FROM menu_items UNION ALL SELECT 'dining_tables', COUNT(*) FROM dining_tables UNION ALL SELECT 'vouchers', COUNT(*) FROM vouchers UNION ALL SELECT 'orders', COUNT(*) FROM orders UNION ALL SELECT 'order_details', COUNT(*) FROM order_details;")
open(OUT, 'w').write('\n'.join(L) + '\n')
print('details', did)
for s in summary: print(s)
