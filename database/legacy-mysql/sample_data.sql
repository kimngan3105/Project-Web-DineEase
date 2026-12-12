-- =====================================================================
-- DineEase - sample_data.sql : realistic test data
-- Run AFTER database.sql:  mysql -u root -p dineease < sample_data.sql
-- Generated with consistent money values:
--   line_total = quantity * unit_price,  subtotal = SUM(line_total),
--   vat_amount = ROUND((subtotal - discount_amount) * 0.10),
--   total = subtotal - discount_amount + vat_amount
-- Every sample account has the password:  Password123
--   (stored as a BCrypt $2a$10$ hash, compatible with Spring BCryptPasswordEncoder)
-- Price history: Phở Bò Tái (item 6) cost 60,000 before 2026-12-01 and
--   65,000 after, so older orders keep 60,000 in order_details.unit_price.
-- =====================================================================
USE dineease;
SET NAMES utf8mb4;

START TRANSACTION;

-- ---------- users (1 admin, 2 staff, 11 customers; user 14 is locked) ----------
INSERT INTO users (user_id, full_name, email, password_hash, phone, address, role, is_active, created_at, updated_at) VALUES
  (1, 'Pham Minh Quan', 'admin@dineease.vn', '$2a$10$D/h3g9JV/ldUgqbduqfa6.GZ5S2pW30Gn/9rIakvQbNNJwNB2K9VG', '0901000001', NULL, 'ADMIN', TRUE, '2026-09-01 08:00:00', '2026-09-01 08:00:00'),
  (2, 'Vo Thanh Tam', 'tam.staff@dineease.vn', '$2a$10$D/h3g9JV/ldUgqbduqfa6.GZ5S2pW30Gn/9rIakvQbNNJwNB2K9VG', '0901000002', NULL, 'STAFF', TRUE, '2026-09-01 08:10:00', '2026-09-01 08:10:00'),
  (3, 'Dang Ngoc Lan', 'lan.staff@dineease.vn', '$2a$10$D/h3g9JV/ldUgqbduqfa6.GZ5S2pW30Gn/9rIakvQbNNJwNB2K9VG', '0901000003', NULL, 'STAFF', TRUE, '2026-09-05 09:00:00', '2026-09-05 09:00:00'),
  (4, 'Nguyen Thu Ha', 'ha.nguyen@example.com', '$2a$10$D/h3g9JV/ldUgqbduqfa6.GZ5S2pW30Gn/9rIakvQbNNJwNB2K9VG', '0912345601', '12 Nguyen Du, District 1, Ho Chi Minh City', 'CUSTOMER', TRUE, '2026-10-02 19:12:00', '2026-10-02 19:12:00'),
  (5, 'Tran Quang Huy', 'huy.tran@example.com', '$2a$10$D/h3g9JV/ldUgqbduqfa6.GZ5S2pW30Gn/9rIakvQbNNJwNB2K9VG', '0912345602', '45 Le Loi, Thu Duc City', 'CUSTOMER', TRUE, '2026-10-05 11:30:00', '2026-10-05 11:30:00'),
  (6, 'Le Minh Chau', 'chau.le@example.com', '$2a$10$D/h3g9JV/ldUgqbduqfa6.GZ5S2pW30Gn/9rIakvQbNNJwNB2K9VG', '0912345603', NULL, 'CUSTOMER', TRUE, '2026-10-08 12:05:00', '2026-10-08 12:05:00'),
  (7, 'Hoang Gia Bao', 'bao.hoang@example.com', '$2a$10$D/h3g9JV/ldUgqbduqfa6.GZ5S2pW30Gn/9rIakvQbNNJwNB2K9VG', '0912345604', 'VNU Dormitory Zone A, Dong Hoa Ward', 'CUSTOMER', TRUE, '2026-10-12 18:40:00', '2026-10-12 18:40:00'),
  (8, 'Bui Khanh Linh', 'linh.bui@example.com', '$2a$10$D/h3g9JV/ldUgqbduqfa6.GZ5S2pW30Gn/9rIakvQbNNJwNB2K9VG', '0912345605', NULL, 'CUSTOMER', TRUE, '2026-10-15 20:01:00', '2026-10-15 20:01:00'),
  (9, 'Do Duc Anh', 'anh.do@example.com', '$2a$10$D/h3g9JV/ldUgqbduqfa6.GZ5S2pW30Gn/9rIakvQbNNJwNB2K9VG', '0912345606', '88 Vo Van Ngan, Thu Duc City', 'CUSTOMER', TRUE, '2026-10-20 07:45:00', '2026-10-20 07:45:00'),
  (10, 'Ngo Phuong Thao', 'thao.ngo@example.com', '$2a$10$D/h3g9JV/ldUgqbduqfa6.GZ5S2pW30Gn/9rIakvQbNNJwNB2K9VG', '0912345607', NULL, 'CUSTOMER', TRUE, '2026-10-28 13:22:00', '2026-10-28 13:22:00'),
  (11, 'Vu Hai Nam', 'nam.vu@example.com', '$2a$10$D/h3g9JV/ldUgqbduqfa6.GZ5S2pW30Gn/9rIakvQbNNJwNB2K9VG', '0912345608', '5 Pham Van Dong, Thu Duc City', 'CUSTOMER', TRUE, '2026-11-03 17:10:00', '2026-11-03 17:10:00'),
  (12, 'Phan My Duyen', 'duyen.phan@example.com', '$2a$10$D/h3g9JV/ldUgqbduqfa6.GZ5S2pW30Gn/9rIakvQbNNJwNB2K9VG', '0912345609', NULL, 'CUSTOMER', TRUE, '2026-11-10 10:00:00', '2026-11-10 10:00:00'),
  (13, 'Truong Tuan Kiet', 'kiet.truong@example.com', '$2a$10$D/h3g9JV/ldUgqbduqfa6.GZ5S2pW30Gn/9rIakvQbNNJwNB2K9VG', '0912345610', NULL, 'CUSTOMER', TRUE, '2026-11-25 21:15:00', '2026-11-25 21:15:00'),
  (14, 'Ly Hoang Phuc', 'phuc.ly@example.com', '$2a$10$D/h3g9JV/ldUgqbduqfa6.GZ5S2pW30Gn/9rIakvQbNNJwNB2K9VG', '0912345611', NULL, 'CUSTOMER', FALSE, '2026-11-02 09:30:00', '2026-11-02 09:30:00');

-- ---------- categories (category 8 is inactive) ----------
INSERT INTO categories (category_id, category_name, description, sort_order, is_active) VALUES
  (1, 'Appetizers', 'Fresh rolls, crispy rolls and light starters to share.', 1, TRUE),
  (2, 'Noodle Soups', 'Pho, bun and hu tieu in slow-cooked broths.', 2, TRUE),
  (3, 'Rice Dishes', 'Broken rice and rice plates served with soup and pickles.', 3, TRUE),
  (4, 'Main Course', 'Family-style dishes to share, best with steamed rice.', 4, TRUE),
  (5, 'Fast Food', 'Quick bites: banh mi, banh xeo and fried snacks.', 5, TRUE),
  (6, 'Desserts', 'Sweet soups, flan and traditional Vietnamese desserts.', 6, TRUE),
  (7, 'Drinks', 'Vietnamese coffee, fruit teas, juices and smoothies.', 7, TRUE),
  (8, 'Seasonal Specials', 'Limited dishes for holidays such as Tet. Hidden outside the season.', 8, FALSE);

-- ---------- menu_items (is_available = FALSE -> "sold out"; is_active = FALSE -> removed) ----------
-- image_url is NULL on purpose: the frontend then draws its placeholder plate.
INSERT INTO menu_items (item_id, category_id, item_name, description, price, image_url, is_available, is_active, created_at, updated_at) VALUES
  (1, 1, 'Gỏi Cuốn Tôm Thịt', 'Fresh rice paper rolls with shrimp, pork, herbs and peanut dipping sauce (2 rolls).', 45000.00, NULL, TRUE, TRUE, '2026-10-01 08:00:00', '2026-10-01 08:00:00'),
  (2, 1, 'Chả Giò Rế', 'Crispy net-wrapped spring rolls with pork and taro, served with fish sauce.', 55000.00, NULL, TRUE, TRUE, '2026-10-01 08:00:00', '2026-10-01 08:00:00'),
  (3, 1, 'Gỏi Ngó Sen Tôm Thịt', 'Lotus stem salad with shrimp, pork, herbs and roasted peanuts.', 65000.00, NULL, TRUE, TRUE, '2026-10-01 08:00:00', '2026-10-01 08:00:00'),
  (4, 1, 'Đậu Hũ Chiên Sả', 'Fried tofu tossed with lemongrass and chili. Vegetarian.', 40000.00, NULL, TRUE, TRUE, '2026-10-01 08:00:00', '2026-10-01 08:00:00'),
  (5, 1, 'Nem Nướng Nha Trang', 'Grilled pork sausage rolls with rice paper and herbs.', 60000.00, NULL, FALSE, TRUE, '2026-10-01 08:00:00', '2026-10-01 08:00:00'),
  (6, 2, 'Phở Bò Tái', 'Rice noodle soup with rare beef slices in a 12-hour beef bone broth.', 65000.00, NULL, TRUE, TRUE, '2026-10-01 08:00:00', '2026-12-01 08:00:00'),
  (7, 2, 'Phở Gà', 'Rice noodle soup with shredded free-range chicken.', 60000.00, NULL, TRUE, TRUE, '2026-10-01 08:00:00', '2026-10-01 08:00:00'),
  (8, 2, 'Bún Bò Huế', 'Spicy lemongrass beef noodle soup from Hue with beef shank and pork knuckle.', 70000.00, NULL, TRUE, TRUE, '2026-10-01 08:00:00', '2026-10-01 08:00:00'),
  (9, 2, 'Hủ Tiếu Nam Vang', 'Clear pork broth noodle soup with shrimp, minced pork and quail eggs.', 65000.00, NULL, TRUE, TRUE, '2026-10-01 08:00:00', '2026-10-01 08:00:00'),
  (10, 2, 'Bún Riêu Cua', 'Crab and tomato noodle soup with tofu and fresh herbs.', 60000.00, NULL, TRUE, TRUE, '2026-10-01 08:00:00', '2026-10-01 08:00:00'),
  (11, 3, 'Cơm Gà Nướng Sả', 'Lemongrass grilled chicken with steamed rice, pickles and soup.', 55000.00, NULL, TRUE, TRUE, '2026-10-01 08:00:00', '2026-10-01 08:00:00'),
  (12, 3, 'Cơm Tấm Sườn Bì Chả', 'Broken rice with grilled pork chop, shredded pork skin and egg meatloaf.', 60000.00, NULL, TRUE, TRUE, '2026-10-01 08:00:00', '2026-10-01 08:00:00'),
  (13, 3, 'Cơm Chiên Dương Châu', 'Yangzhou fried rice with shrimp, Chinese sausage and egg.', 55000.00, NULL, TRUE, TRUE, '2026-10-01 08:00:00', '2026-10-01 08:00:00'),
  (14, 3, 'Cơm Bò Lúc Lắc', 'Shaking beef cubes with tomato rice and watercress salad.', 85000.00, NULL, TRUE, TRUE, '2026-10-01 08:00:00', '2026-10-01 08:00:00'),
  (15, 4, 'Cá Kho Tộ', 'Caramelized braised catfish in a clay pot, served with rice.', 95000.00, NULL, TRUE, TRUE, '2026-10-01 08:00:00', '2026-10-01 08:00:00'),
  (16, 4, 'Gà Kho Gừng', 'Chicken braised with ginger and caramel sauce.', 85000.00, NULL, TRUE, TRUE, '2026-10-01 08:00:00', '2026-10-01 08:00:00'),
  (17, 4, 'Canh Chua Cá Lóc', 'Sweet and sour snakehead fish soup with pineapple and tamarind (for 2-3 people).', 90000.00, NULL, TRUE, TRUE, '2026-10-01 08:00:00', '2026-10-01 08:00:00'),
  (18, 4, 'Sườn Nướng Mật Ong', 'Honey-glazed grilled pork ribs with steamed rice.', 110000.00, NULL, FALSE, TRUE, '2026-10-01 08:00:00', '2026-10-01 08:00:00'),
  (19, 5, 'Bánh Mì Thịt Nướng', 'Baguette with grilled pork, pate, pickled vegetables and cilantro.', 35000.00, NULL, TRUE, TRUE, '2026-10-01 08:00:00', '2026-10-01 08:00:00'),
  (20, 5, 'Bánh Mì Ốp La', 'Baguette with two fried eggs, pate and chili sauce.', 30000.00, NULL, TRUE, TRUE, '2026-10-01 08:00:00', '2026-10-01 08:00:00'),
  (21, 5, 'Bánh Xèo Miền Tây', 'Crispy turmeric pancake with shrimp, pork and bean sprouts.', 55000.00, NULL, TRUE, TRUE, '2026-10-01 08:00:00', '2026-10-01 08:00:00'),
  (22, 5, 'Khoai Tây Chiên', 'French fries with chili salt.', 35000.00, NULL, TRUE, TRUE, '2026-10-01 08:00:00', '2026-10-01 08:00:00'),
  (23, 5, 'Gà Rán Giòn', 'Crispy fried chicken (3 pieces) with fish sauce glaze.', 65000.00, NULL, TRUE, TRUE, '2026-10-01 08:00:00', '2026-10-01 08:00:00'),
  (24, 6, 'Chè Ba Màu', 'Three-color sweet soup with mung bean, red bean, jelly and coconut milk.', 30000.00, NULL, TRUE, TRUE, '2026-10-01 08:00:00', '2026-10-01 08:00:00'),
  (25, 6, 'Bánh Flan', 'Caramel custard with a splash of black coffee.', 25000.00, NULL, TRUE, TRUE, '2026-10-01 08:00:00', '2026-10-01 08:00:00'),
  (26, 6, 'Chè Khúc Bạch', 'Almond panna cotta cubes with lychee and longan.', 35000.00, NULL, TRUE, TRUE, '2026-10-01 08:00:00', '2026-10-01 08:00:00'),
  (27, 6, 'Sữa Chua Nếp Cẩm', 'Yogurt with purple sticky rice.', 30000.00, NULL, FALSE, TRUE, '2026-10-01 08:00:00', '2026-10-01 08:00:00'),
  (28, 7, 'Cà Phê Sữa Đá', 'Vietnamese iced coffee with condensed milk.', 29000.00, NULL, TRUE, TRUE, '2026-10-01 08:00:00', '2026-10-01 08:00:00'),
  (29, 7, 'Cà Phê Đen Đá', 'Strong Vietnamese iced black coffee.', 25000.00, NULL, TRUE, TRUE, '2026-10-01 08:00:00', '2026-10-01 08:00:00'),
  (30, 7, 'Trà Đào Cam Sả', 'Peach tea with orange and lemongrass.', 39000.00, NULL, TRUE, TRUE, '2026-10-01 08:00:00', '2026-10-01 08:00:00'),
  (31, 7, 'Nước Ép Cam', 'Freshly squeezed orange juice.', 35000.00, NULL, TRUE, TRUE, '2026-10-01 08:00:00', '2026-10-01 08:00:00'),
  (32, 7, 'Sinh Tố Bơ', 'Avocado smoothie with condensed milk.', 45000.00, NULL, TRUE, TRUE, '2026-10-01 08:00:00', '2026-10-01 08:00:00'),
  (33, 7, 'Trà Đá', 'Iced green tea, free refill.', 5000.00, NULL, TRUE, TRUE, '2026-10-01 08:00:00', '2026-10-01 08:00:00'),
  (34, 7, 'Nước Mía', 'Sugarcane juice with kumquat. Removed from the menu.', 20000.00, NULL, FALSE, FALSE, '2026-10-01 08:00:00', '2026-10-01 08:00:00'),
  (35, 8, 'Bánh Chưng', 'Square sticky rice cake with pork and mung bean (Tet special).', 90000.00, NULL, TRUE, TRUE, '2026-10-01 08:00:00', '2026-10-01 08:00:00');

-- ---------- dining_tables (A07 is out of service) ----------
INSERT INTO dining_tables (table_id, table_code, capacity, is_active) VALUES
  (1, 'A01', 2, TRUE),
  (2, 'A02', 2, TRUE),
  (3, 'A03', 4, TRUE),
  (4, 'A04', 4, TRUE),
  (5, 'A05', 4, TRUE),
  (6, 'A06', 4, TRUE),
  (7, 'B01', 6, TRUE),
  (8, 'B02', 6, TRUE),
  (9, 'B03', 8, TRUE),
  (10, 'VIP1', 12, TRUE),
  (11, 'A07', 2, FALSE);

-- ---------- vouchers (TET2027 = upcoming, OCTOBER30K = expired, TESTDISABLED = disabled) ----------
INSERT INTO vouchers (voucher_id, code, title, description, discount_type, discount_value, max_discount, min_subtotal, order_type, first_order_only, usage_limit, per_user_limit, valid_from, valid_to, is_featured, is_active, image_url, created_at, updated_at) VALUES
  (1, 'WELCOME10', 'Welcome Offer 10%', '10% off your first DineEase order.', 'PERCENT', 10, 30000, 0, NULL, TRUE, NULL, 1, '2026-01-01 00:00:00', '2027-12-31 23:59:59', FALSE, TRUE, NULL, '2026-10-01 08:00:00', '2026-10-01 08:00:00'),
  (2, 'TAKEAWAY20K', 'Takeaway Saver', '20,000 VND off takeaway orders from 100,000 VND.', 'FIXED', 20000, NULL, 100000, 'TAKEAWAY', FALSE, NULL, NULL, '2026-11-01 00:00:00', '2027-03-31 23:59:59', FALSE, TRUE, NULL, '2026-10-01 08:00:00', '2026-10-01 08:00:00'),
  (3, 'LUNCH15', 'Lunch Together 15%', '15% off dine-in orders from 150,000 VND.', 'PERCENT', 15, 50000, 150000, 'DINE_IN', FALSE, NULL, 3, '2026-11-01 00:00:00', '2027-06-30 23:59:59', FALSE, TRUE, NULL, '2026-10-01 08:00:00', '2026-10-01 08:00:00'),
  (4, 'FAMILY50K', 'Family Feast', '50,000 VND off orders from 400,000 VND. Great for groups.', 'FIXED', 50000, NULL, 400000, NULL, FALSE, 200, 2, '2026-11-15 00:00:00', '2027-01-31 23:59:59', TRUE, TRUE, NULL, '2026-10-01 08:00:00', '2026-10-01 08:00:00'),
  (5, 'TET2027', 'Lunar New Year 2027', '20% off during Tet holiday week.', 'PERCENT', 20, 80000, 200000, NULL, FALSE, 500, 1, '2027-01-25 00:00:00', '2027-02-20 23:59:59', FALSE, TRUE, NULL, '2026-10-01 08:00:00', '2026-10-01 08:00:00'),
  (6, 'OCTOBER30K', 'October Treat', '30,000 VND off orders from 200,000 VND. Expired.', 'FIXED', 30000, NULL, 200000, NULL, FALSE, 100, 1, '2026-10-01 00:00:00', '2026-10-31 23:59:59', FALSE, TRUE, NULL, '2026-10-01 08:00:00', '2026-10-01 08:00:00'),
  (7, 'TESTDISABLED', 'Disabled Test Code', 'Disabled by admin, must always be rejected.', 'PERCENT', 50, 100000, 0, NULL, FALSE, NULL, 1, '2026-01-01 00:00:00', '2027-12-31 23:59:59', FALSE, FALSE, NULL, '2026-10-01 08:00:00', '2026-10-01 08:00:00');

-- ---------- orders (20 orders, all 7 statuses) ----------
INSERT INTO orders (order_id, order_code, user_id, order_type, table_id, order_status, payment_method, voucher_id, subtotal, discount_amount, vat_amount, total, notes, cancel_reason, paid_at, created_at, updated_at) VALUES
  (1, 'DE-20261102-0001', 4, 'DINE_IN', 3, 'PAID', 'CASH', 1, 223000.00, 22300.00, 20070.00, 220770.00, 'Less spicy please', NULL, '2026-11-02 13:05:00', '2026-11-02 12:10:00', '2026-11-02 13:05:00'),
  (2, 'DE-20261104-0002', 5, 'TAKEAWAY', NULL, 'PAID', 'TRANSFER', 1, 198000.00, 19800.00, 17820.00, 196020.00, NULL, NULL, '2026-11-04 18:55:00', '2026-11-04 18:30:00', '2026-11-04 18:55:00'),
  (3, 'DE-20261106-0003', 6, 'DINE_IN', 1, 'PAID', 'CARD', NULL, 115000.00, 0.00, 11500.00, 126500.00, NULL, NULL, '2026-11-06 19:50:00', '2026-11-06 19:00:00', '2026-11-06 19:50:00'),
  (4, 'DE-20261108-0004', 7, 'DINE_IN', 7, 'PAID', 'CASH', 3, 345000.00, 50000.00, 29500.00, 324500.00, 'Table near the window if possible', NULL, '2026-11-08 12:50:00', '2026-11-08 11:45:00', '2026-11-08 12:50:00'),
  (5, 'DE-20261109-0005', 4, 'TAKEAWAY', NULL, 'CANCELLED', 'CASH', NULL, 95000.00, 0.00, 9500.00, 104500.00, NULL, 'Customer cancelled before confirmation', NULL, '2026-11-09 17:20:00', '2026-11-09 17:24:00'),
  (6, 'DE-20261112-0006', 8, 'TAKEAWAY', NULL, 'PAID', 'TRANSFER', 2, 154000.00, 20000.00, 13400.00, 147400.00, 'No cilantro', NULL, '2026-11-12 12:25:00', '2026-11-12 12:00:00', '2026-11-12 12:25:00'),
  (7, 'DE-20261115-0007', 9, 'DINE_IN', 4, 'PAID', 'CARD', NULL, 285000.00, 0.00, 28500.00, 313500.00, NULL, NULL, '2026-11-15 19:55:00', '2026-11-15 18:40:00', '2026-11-15 19:55:00'),
  (8, 'DE-20261120-0008', 10, 'DINE_IN', 10, 'PAID', 'TRANSFER', 4, 991000.00, 50000.00, 94100.00, 1035100.00, 'Birthday dinner, please bring the cake at 20:00', NULL, '2026-11-20 21:10:00', '2026-11-20 19:00:00', '2026-11-20 21:10:00'),
  (9, 'DE-20261122-0009', 5, 'DINE_IN', 2, 'CANCELLED', 'CASH', NULL, 160000.00, 0.00, 16000.00, 176000.00, NULL, 'Rejected by staff: kitchen closing', NULL, '2026-11-22 20:45:00', '2026-11-22 20:50:00'),
  (10, 'DE-20261125-0010', 11, 'TAKEAWAY', NULL, 'PAID', 'CASH', NULL, 110000.00, 0.00, 11000.00, 121000.00, NULL, NULL, '2026-11-25 08:05:00', '2026-11-25 07:50:00', '2026-11-25 08:05:00'),
  (11, 'DE-20261128-0011', 12, 'DINE_IN', 5, 'PAID', 'CARD', 1, 185000.00, 18500.00, 16650.00, 183150.00, NULL, NULL, '2026-11-28 13:00:00', '2026-11-28 12:15:00', '2026-11-28 13:00:00'),
  (12, 'DE-20261201-0012', 6, 'TAKEAWAY', NULL, 'CANCELLED', 'TRANSFER', NULL, 100000.00, 0.00, 10000.00, 110000.00, NULL, 'Customer cancelled before confirmation', NULL, '2026-12-01 11:30:00', '2026-12-01 11:33:00'),
  (13, 'DE-20261204-0013', 13, 'DINE_IN', 8, 'SERVED', 'CASH', 3, 415000.00, 50000.00, 36500.00, 401500.00, NULL, NULL, NULL, '2026-12-04 12:20:00', '2026-12-04 12:55:00'),
  (14, 'DE-20261205-0014', 4, 'TAKEAWAY', NULL, 'READY', 'TRANSFER', 2, 253000.00, 20000.00, 23300.00, 256300.00, 'I will pick up at 11:15', NULL, NULL, '2026-12-05 10:40:00', '2026-12-05 11:00:00'),
  (15, 'DE-20261205-0015', 7, 'DINE_IN', 3, 'PREPARING', 'CARD', NULL, 139000.00, 0.00, 13900.00, 152900.00, NULL, NULL, NULL, '2026-12-05 11:05:00', '2026-12-05 11:10:00'),
  (16, 'DE-20261205-0016', 9, 'DINE_IN', 9, 'PREPARING', 'CASH', NULL, 365000.00, 0.00, 36500.00, 401500.00, 'Two extra bowls of rice', NULL, NULL, '2026-12-05 11:12:00', '2026-12-05 11:20:00'),
  (17, 'DE-20261205-0017', 8, 'TAKEAWAY', NULL, 'CONFIRMED', 'CASH', NULL, 105000.00, 0.00, 10500.00, 115500.00, NULL, NULL, NULL, '2026-12-05 11:18:00', '2026-12-05 11:21:00'),
  (18, 'DE-20261205-0018', 10, 'DINE_IN', 6, 'CONFIRMED', 'TRANSFER', NULL, 180000.00, 0.00, 18000.00, 198000.00, NULL, NULL, NULL, '2026-12-05 11:22:00', '2026-12-05 11:24:00'),
  (19, 'DE-20261205-0019', 11, 'DINE_IN', 1, 'PENDING', 'CASH', NULL, 94000.00, 0.00, 9400.00, 103400.00, NULL, NULL, NULL, '2026-12-05 11:25:00', '2026-12-05 11:25:00'),
  (20, 'DE-20261205-0020', 12, 'TAKEAWAY', NULL, 'PENDING', 'CARD', NULL, 184000.00, 0.00, 18400.00, 202400.00, 'Extra sauce', NULL, NULL, '2026-12-05 11:27:00', '2026-12-05 11:27:00');

-- ---------- order_details (60 lines) ----------
INSERT INTO order_details (order_detail_id, order_id, item_id, item_name, quantity, unit_price, line_total) VALUES
  (1, 1, 6, 'Phở Bò Tái', 2, 60000.00, 120000.00),
  (2, 1, 1, 'Gỏi Cuốn Tôm Thịt', 1, 45000.00, 45000.00),
  (3, 1, 28, 'Cà Phê Sữa Đá', 2, 29000.00, 58000.00),
  (4, 2, 12, 'Cơm Tấm Sườn Bì Chả', 2, 60000.00, 120000.00),
  (5, 2, 30, 'Trà Đào Cam Sả', 2, 39000.00, 78000.00),
  (6, 3, 11, 'Cơm Gà Nướng Sả', 1, 55000.00, 55000.00),
  (7, 3, 31, 'Nước Ép Cam', 1, 35000.00, 35000.00),
  (8, 3, 25, 'Bánh Flan', 1, 25000.00, 25000.00),
  (9, 4, 8, 'Bún Bò Huế', 2, 70000.00, 140000.00),
  (10, 4, 9, 'Hủ Tiếu Nam Vang', 2, 65000.00, 130000.00),
  (11, 4, 2, 'Chả Giò Rế', 1, 55000.00, 55000.00),
  (12, 4, 33, 'Trà Đá', 4, 5000.00, 20000.00),
  (13, 5, 19, 'Bánh Mì Thịt Nướng', 2, 35000.00, 70000.00),
  (14, 5, 29, 'Cà Phê Đen Đá', 1, 25000.00, 25000.00),
  (15, 6, 21, 'Bánh Xèo Miền Tây', 1, 55000.00, 55000.00),
  (16, 6, 19, 'Bánh Mì Thịt Nướng', 2, 35000.00, 70000.00),
  (17, 6, 28, 'Cà Phê Sữa Đá', 1, 29000.00, 29000.00),
  (18, 7, 15, 'Cá Kho Tộ', 1, 95000.00, 95000.00),
  (19, 7, 17, 'Canh Chua Cá Lóc', 1, 90000.00, 90000.00),
  (20, 7, 16, 'Gà Kho Gừng', 1, 85000.00, 85000.00),
  (21, 7, 33, 'Trà Đá', 3, 5000.00, 15000.00),
  (22, 8, 6, 'Phở Bò Tái', 4, 60000.00, 240000.00),
  (23, 8, 14, 'Cơm Bò Lúc Lắc', 3, 85000.00, 255000.00),
  (24, 8, 3, 'Gỏi Ngó Sen Tôm Thịt', 2, 65000.00, 130000.00),
  (25, 8, 17, 'Canh Chua Cá Lóc', 1, 90000.00, 90000.00),
  (26, 8, 30, 'Trà Đào Cam Sả', 4, 39000.00, 156000.00),
  (27, 8, 24, 'Chè Ba Màu', 4, 30000.00, 120000.00),
  (28, 9, 26, 'Chè Khúc Bạch', 2, 35000.00, 70000.00),
  (29, 9, 32, 'Sinh Tố Bơ', 2, 45000.00, 90000.00),
  (30, 10, 20, 'Bánh Mì Ốp La', 2, 30000.00, 60000.00),
  (31, 10, 29, 'Cà Phê Đen Đá', 2, 25000.00, 50000.00),
  (32, 11, 10, 'Bún Riêu Cua', 1, 60000.00, 60000.00),
  (33, 11, 13, 'Cơm Chiên Dương Châu', 1, 55000.00, 55000.00),
  (34, 11, 31, 'Nước Ép Cam', 2, 35000.00, 70000.00),
  (35, 12, 23, 'Gà Rán Giòn', 1, 65000.00, 65000.00),
  (36, 12, 22, 'Khoai Tây Chiên', 1, 35000.00, 35000.00),
  (37, 13, 6, 'Phở Bò Tái', 2, 65000.00, 130000.00),
  (38, 13, 7, 'Phở Gà', 1, 60000.00, 60000.00),
  (39, 13, 11, 'Cơm Gà Nướng Sả', 2, 55000.00, 110000.00),
  (40, 13, 1, 'Gỏi Cuốn Tôm Thịt', 2, 45000.00, 90000.00),
  (41, 13, 33, 'Trà Đá', 5, 5000.00, 25000.00),
  (42, 14, 12, 'Cơm Tấm Sườn Bì Chả', 2, 60000.00, 120000.00),
  (43, 14, 2, 'Chả Giò Rế', 1, 55000.00, 55000.00),
  (44, 14, 30, 'Trà Đào Cam Sả', 2, 39000.00, 78000.00),
  (45, 15, 8, 'Bún Bò Huế', 1, 70000.00, 70000.00),
  (46, 15, 4, 'Đậu Hũ Chiên Sả', 1, 40000.00, 40000.00),
  (47, 15, 28, 'Cà Phê Sữa Đá', 1, 29000.00, 29000.00),
  (48, 16, 15, 'Cá Kho Tộ', 1, 95000.00, 95000.00),
  (49, 16, 16, 'Gà Kho Gừng', 1, 85000.00, 85000.00),
  (50, 16, 3, 'Gỏi Ngó Sen Tôm Thịt', 1, 65000.00, 65000.00),
  (51, 16, 33, 'Trà Đá', 6, 5000.00, 30000.00),
  (52, 16, 24, 'Chè Ba Màu', 3, 30000.00, 90000.00),
  (53, 17, 19, 'Bánh Mì Thịt Nướng', 3, 35000.00, 105000.00),
  (54, 18, 9, 'Hủ Tiếu Nam Vang', 2, 65000.00, 130000.00),
  (55, 18, 25, 'Bánh Flan', 2, 25000.00, 50000.00),
  (56, 19, 6, 'Phở Bò Tái', 1, 65000.00, 65000.00),
  (57, 19, 28, 'Cà Phê Sữa Đá', 1, 29000.00, 29000.00),
  (58, 20, 21, 'Bánh Xèo Miền Tây', 2, 55000.00, 110000.00),
  (59, 20, 30, 'Trà Đào Cam Sả', 1, 39000.00, 39000.00),
  (60, 20, 26, 'Chè Khúc Bạch', 1, 35000.00, 35000.00);

COMMIT;

-- Quick check after import (expected: users 14, categories 8, menu_items 35,
-- dining_tables 11, vouchers 7, orders 20, order_details 60):
SELECT 'users' AS table_name, COUNT(*) AS row_count FROM users UNION ALL SELECT 'categories', COUNT(*) FROM categories UNION ALL SELECT 'menu_items', COUNT(*) FROM menu_items UNION ALL SELECT 'dining_tables', COUNT(*) FROM dining_tables UNION ALL SELECT 'vouchers', COUNT(*) FROM vouchers UNION ALL SELECT 'orders', COUNT(*) FROM orders UNION ALL SELECT 'order_details', COUNT(*) FROM order_details;
