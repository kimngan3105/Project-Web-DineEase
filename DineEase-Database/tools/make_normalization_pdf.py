"""Builds docs/Normalization_Report.pdf (Task 12). Usage: python3 tools/make_normalization_pdf.py docs"""
import os, sys
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import cm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (Image, PageBreak, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle)

out = sys.argv[1] if len(sys.argv) > 1 else 'docs'
F = '/usr/share/fonts/truetype/dejavu/'
pdfmetrics.registerFont(TTFont('DV', F + 'DejaVuSans.ttf'))
pdfmetrics.registerFont(TTFont('DVB', F + 'DejaVuSans-Bold.ttf'))
pdfmetrics.registerFont(TTFont('DVM', F + 'DejaVuSansMono.ttf'))
from reportlab.lib.fonts import addMapping
addMapping('DV', 0, 0, 'DV'); addMapping('DV', 1, 0, 'DVB'); addMapping('DV', 0, 1, 'DV'); addMapping('DV', 1, 1, 'DVB')

ss = getSampleStyleSheet()
body = ParagraphStyle('b', parent=ss['BodyText'], fontName='DV', fontSize=9.5, leading=13.5, spaceAfter=5)
small = ParagraphStyle('s', parent=body, fontSize=7.6, leading=9.6, spaceAfter=0)
h1 = ParagraphStyle('h1', parent=ss['Heading1'], fontName='DVB', fontSize=15, textColor=colors.HexColor('#1F4E79'), spaceBefore=10, spaceAfter=6)
h2 = ParagraphStyle('h2', parent=ss['Heading2'], fontName='DVB', fontSize=11.5, textColor=colors.HexColor('#1F4E79'), spaceBefore=8, spaceAfter=4)
title = ParagraphStyle('t', parent=h1, fontSize=22, alignment=TA_CENTER, spaceAfter=4)
sub = ParagraphStyle('st', parent=body, alignment=TA_CENTER, textColor=colors.HexColor('#555555'))

def tbl(rows, widths, head=True):
    data = [[Paragraph(str(c), small) for c in r] for r in rows]
    t = Table(data, colWidths=[w * cm for w in widths], repeatRows=1 if head else 0)
    st = [('GRID', (0, 0), (-1, -1), 0.4, colors.HexColor('#BFBFBF')), ('VALIGN', (0, 0), (-1, -1), 'TOP'),
          ('LEFTPADDING', (0, 0), (-1, -1), 3), ('RIGHTPADDING', (0, 0), (-1, -1), 3)]
    if head: st += [('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#DCE6F1'))]
    t.setStyle(TableStyle(st)); return t

P = lambda s: Paragraph(s, body)
S = []
S += [Spacer(1, 1.5 * cm), Paragraph('DineEase', title), Paragraph('Normalization Report', ParagraphStyle('t2', parent=title, fontSize=16)),
      Paragraph('Restaurant Ordering &amp; Management System – Database (Member 2) – Task 12', sub), Spacer(1, 0.6 * cm)]

S += [Paragraph('1. Purpose', h1), P(
    'This report checks that the DineEase database is in First, Second and Third Normal Form (1NF, 2NF, 3NF). '
    'It starts from the "one big order sheet" a restaurant would naturally keep, shows the problems that sheet causes, and '
    'normalizes it step by step until it reaches the seven tables in <b>database.sql</b>. It ends with the few columns that '
    'deliberately repeat data, and why each one is correct.')]

S += [Paragraph('2. Starting point: un-normalized order sheet (UNF)', h1), P(
    'Imagine recording every order in one spreadsheet row, with all dishes of the order in one cell:')]
S += [tbl([['order', 'date', 'customer', 'email', 'phone', 'type / table', 'voucher', 'dishes (one cell)', 'status', 'total'],
           ['#0001', '2026-11-02', 'Nguyen Thu Ha', 'ha.nguyen@…', '0912345601', 'DINE_IN / A03 (4 seats)', 'WELCOME10 (10%, max 30k)',
            '2× Phở Bò Tái (Noodle Soups) 60,000; 1× Gỏi Cuốn Tôm Thịt (Appetizers) 45,000; 2× Cà Phê Sữa Đá (Drinks) 29,000', 'PAID', '220,770'],
           ['#0005', '2026-11-09', 'Nguyen Thu Ha', 'ha.nguyen@…', '0912345601', 'TAKEAWAY', '', '2× Bánh Mì Thịt Nướng (Fast Food) 35,000; 1× Cà Phê Đen Đá (Drinks) 25,000', 'CANCELLED', '104,500']],
          [1.1, 1.6, 1.8, 1.7, 1.8, 1.9, 2.0, 4.1, 1.5, 1.5])]
S += [Spacer(1, 4), P('<b>Problems with this design</b>')]
S += [tbl([['Anomaly', 'Example in DineEase'],
           ['Repeating group / non-atomic value', 'The "dishes" cell holds a list. You cannot ask "how many Phở Bò Tái were sold?" or enforce quantity &gt; 0 with SQL.'],
           ['Update anomaly', 'Nguyen Thu Ha changes her phone number: every one of her order rows must be edited; missing one leaves two different phone numbers.'],
           ['Insert anomaly', 'A new dish, category, table or voucher cannot be recorded until somebody orders it. A customer who registers but has not ordered has nowhere to be stored.'],
           ['Delete anomaly', 'Deleting the only order that used voucher OCTOBER30K also deletes the voucher\'s rules.'],
           ['Redundancy', 'The category name, table capacity and voucher rules are copied into every row.']], [4.5, 14.5])]

S += [Paragraph('3. First Normal Form (1NF)', h1), P(
    '<b>Rule:</b> every cell holds one atomic value, there are no repeating groups, and every row is identified by a key.'), P(
    '<b>Change:</b> split the list of dishes so that each dish of an order becomes its own row. The key becomes '
    '<b>(order_code, item_name)</b>. Each money value, quantity and name is now a single value.')]
S += [tbl([['order_code (PK)', 'item_name (PK)', 'date', 'customer, email, phone', 'type, table, capacity', 'voucher + rules', 'category', 'qty', 'unit price', 'status', 'total'],
           ['#0001', 'Phở Bò Tái', '2026-11-02', 'Nguyen Thu Ha, …', 'DINE_IN, A03, 4', 'WELCOME10, 10%, …', 'Noodle Soups', '2', '60,000', 'PAID', '220,770'],
           ['#0001', 'Gỏi Cuốn Tôm Thịt', '2026-11-02', 'Nguyen Thu Ha, …', 'DINE_IN, A03, 4', 'WELCOME10, 10%, …', 'Appetizers', '1', '45,000', 'PAID', '220,770'],
           ['#0001', 'Cà Phê Sữa Đá', '2026-11-02', 'Nguyen Thu Ha, …', 'DINE_IN, A03, 4', 'WELCOME10, 10%, …', 'Drinks', '2', '29,000', 'PAID', '220,770']],
          [1.4, 2.0, 1.6, 2.1, 1.9, 2.0, 1.8, 0.8, 1.4, 1.3, 1.5])]
S += [Spacer(1, 4), P('The table is now in 1NF, but the order and customer data are repeated on every dish row: the update, insert and delete anomalies are still there.')]

S += [Paragraph('4. Second Normal Form (2NF)', h1), P(
    '<b>Rule:</b> 1NF, and no non-key column depends on only <i>part</i> of a composite key.'), P(
    'Functional dependencies of the 1NF table, with key (order_code, item_name):')]
S += [tbl([['Determinant', 'Dependent columns', 'Kind'],
           ['order_code', 'date, customer, email, phone, order type, table, capacity, voucher, status, subtotal, discount, VAT, total, note', 'Partial (only half of the key)'],
           ['item_name', 'category, current menu price, description, availability', 'Partial (only half of the key)'],
           ['(order_code, item_name)', 'quantity, unit price at order time, line total', 'Full dependency – stays']], [3.6, 11.4, 4])]
S += [Spacer(1, 4), P('<b>Change:</b> move each partial dependency to its own table, keyed by the determinant. We also replace natural keys with '
    'surrogate integer keys (AUTO_INCREMENT) because names can change while IDs must not:')]
S += [tbl([['New table', 'Key', 'Columns'],
           ['orders', 'order_id', 'order_code, date, customer data, type, table data, voucher data, status, money totals, note'],
           ['menu_items', 'item_id', 'item_name, category name, category description, price, description, availability'],
           ['order_details', 'order_detail_id (and UNIQUE order_id + item_id)', 'order_id, item_id, quantity, unit_price, line_total']], [3, 5.5, 10.5])]
S += [Spacer(1, 4), P('Every non-key column now depends on the whole key. But inside <b>orders</b> and <b>menu_items</b> some columns still depend on another non-key column.')]

S += [Paragraph('5. Third Normal Form (3NF)', h1), P(
    '<b>Rule:</b> 2NF, and no non-key column depends on another non-key column (no transitive dependency: key → A → B).')]
S += [tbl([['Table', 'Transitive dependency found', 'Fix (new table)'],
           ['orders', 'order_id → customer email → name, phone, address, role, password', 'users (user_id, full_name, email, password_hash, phone, address, role, …); orders keeps only user_id (FK)'],
           ['orders', 'order_id → table code → capacity', 'dining_tables (table_id, table_code, capacity, is_active); orders keeps table_id (FK, NULL for takeaway)'],
           ['orders', 'order_id → voucher code → type, value, max discount, minimum, dates, limits', 'vouchers (voucher_id, code, …); orders keeps voucher_id (FK) and the discount_amount actually granted'],
           ['menu_items', 'item_id → category_name → category description, sort order', 'categories (category_id, category_name, …); menu_items keeps category_id (FK)']], [2.2, 7.3, 9.5])]
S += [Spacer(1, 4), P('After these splits every non-key column in every table depends on <b>the key, the whole key and nothing but the key</b>. '
    'The candidate keys that are not the primary key (users.email, categories.category_name, menu_items.item_name, dining_tables.table_code, '
    'vouchers.code, orders.order_code, order_details (order_id, item_id)) all determine the full row, so the design also satisfies <b>BCNF</b>.')]

S += [PageBreak(), Paragraph('6. Final structure', h1)]
S += [tbl([['Table', 'Primary key', 'Foreign keys', 'Holds facts about'],
           ['users', 'user_id', '–', 'one account'],
           ['categories', 'category_id', '–', 'one category'],
           ['menu_items', 'item_id', 'category_id → categories', 'one dish (current price)'],
           ['dining_tables', 'table_id', '–', 'one restaurant table'],
           ['vouchers', 'voucher_id', '–', 'one promo code and its rules'],
           ['orders', 'order_id', 'user_id → users, table_id → dining_tables, voucher_id → vouchers', 'one order'],
           ['order_details', 'order_detail_id', 'order_id → orders, item_id → menu_items', 'one dish inside one order']], [3, 3, 7.5, 5.5])]
erd = os.path.join(os.path.dirname(out.rstrip('/')) or '.', 'erd', 'DineEase_ERD.png')
if os.path.exists(erd):
    from reportlab.lib.utils import ImageReader
    w, h = ImageReader(erd).getSize(); W = 17.5 * cm
    S += [Spacer(1, 6), Image(erd, width=W, height=W * h / w)]

S += [PageBreak(), Paragraph('7. Deliberate repeated data (and why it is not a 3NF violation)', h1), P(
    'A few columns look like copies of data that exists elsewhere. Each one stores a <b>different fact</b> or is protected so it cannot become inconsistent:')]
S += [tbl([['Column', 'Looks like a copy of', 'Why it is kept'],
           ['order_details.unit_price', 'menu_items.price', 'It is the price <i>at the time of the order</i> – a historical fact that depends on the order line, not on the dish. '
            'When Phở Bò Tái went from 60,000 to 65,000 on 2026-12-01, order DE-20261102-0001 had to keep 60,000 (test case TC37).'],
           ['order_details.item_name', 'menu_items.item_name', 'Same reason: the name printed on the order must not change if the dish is renamed later.'],
           ['order_details.line_total', 'quantity × unit_price', 'Stored for simple reports; a CHECK constraint (chk_order_details_total) makes a wrong value impossible.'],
           ['orders.subtotal / vat_amount / total', 'sums of order_details', 'The amount the customer was charged is a legal/financial record and must never be recalculated. '
            'chk_orders_total enforces total = subtotal − discount + VAT; the backend computes subtotal inside the order transaction; queries.sql 9.11 is a health check.'],
           ['orders.discount_amount', 'voucher rules', 'The voucher rules can change later; the discount actually granted is a fact of the order.'],
           ['menu_items.item_name_search', 'item_name', 'A STORED GENERATED column: MySQL computes it, nobody can write a different value. Needed for accent-free search (đ → d).']], [3.8, 3.4, 11.8])]
S += [Paragraph('Values that are NOT stored because they can be derived', h2), P(
    '• Voucher status ACTIVE / UPCOMING / EXPIRED – calculated from valid_from / valid_to and NOW().<br/>'
    '• Number of times a voucher was used – counted from orders (cancelled orders excluded).<br/>'
    '• Customer order count and total spent, best sellers, revenue – calculated by the queries in queries.sql section 9.')]

S += [Paragraph('8. Why the final structure is better', h1)]
S += [tbl([['Before (one order sheet)', 'After (7 normalized tables)'],
           ['A phone change must be made on every order row', 'Change one row in users'],
           ['Cannot add a dish, table or voucher until it is ordered', 'Insert directly into menu_items / dining_tables / vouchers'],
           ['Deleting an order may delete the only copy of a voucher\'s rules', 'Vouchers live on their own; FK RESTRICT stops deleting anything still referenced'],
           ['"Dishes" is free text: no totals per dish, no validation', 'One row per dish: quantity 1–50, price ≥ 0, line total checked, best-seller queries possible'],
           ['Category names and table capacities repeated and can disagree', 'Stored once, referenced by foreign key'],
           ['Typos create "new" customers or dishes', 'UNIQUE email / item name / codes and FK checks reject invalid data']], [9.5, 9.5])]

def footer(c, d):
    c.saveState(); c.setFont('DV', 7.5); c.setFillColor(colors.grey)
    c.drawString(2 * cm, 1.2 * cm, 'DineEase – Normalization Report'); c.drawRightString(19 * cm, 1.2 * cm, f'Page {d.page}'); c.restoreState()

os.makedirs(out, exist_ok=True)
SimpleDocTemplate(os.path.join(out, 'Normalization_Report.pdf'), pagesize=A4, leftMargin=1.6 * cm, rightMargin=1.6 * cm,
                  topMargin=1.6 * cm, bottomMargin=1.8 * cm, title='DineEase Normalization Report').build(S, onFirstPage=footer, onLaterPages=footer)
print('PDF written')
