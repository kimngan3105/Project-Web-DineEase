"""Exports DineEase data to CSV.

  data/<table>.csv        one file per table (the sample data), ready for load_csv.sql
  docs/csv/<file>_<sheet>.csv   every sheet of docs/*.xlsx (data dictionary, testing report)

Usage: python3 tools/export_csv.py            (run from the project folder; needs pymysql, openpyxl)
CSV format: UTF-8 with BOM (Excel shows Vietnamese correctly), comma separated, header row,
CRLF line endings, NULL written as an empty cell, booleans as 1 / 0.
"""
import csv, glob, os
import pymysql
from openpyxl import load_workbook

TABLES = ['users', 'categories', 'menu_items', 'dining_tables', 'vouchers', 'orders', 'order_details']
kw = dict(user=os.getenv('DB_USER', 'root'), password=os.getenv('DB_PASSWORD', ''), database='dineease', charset='utf8mb4')
if os.getenv('DB_HOST'): kw['host'] = os.getenv('DB_HOST')
else: kw['unix_socket'] = '/var/run/mysqld/mysqld.sock'
db = pymysql.connect(**kw); cur = db.cursor()

def fmt(v):
    if v is None: return ''
    if hasattr(v, 'strftime'): return v.strftime('%Y-%m-%d %H:%M:%S')
    return str(v)

os.makedirs('data', exist_ok=True)
for t in TABLES:
    # skip generated columns: MySQL computes them on import
    cur.execute("""SELECT COLUMN_NAME FROM information_schema.COLUMNS
                   WHERE TABLE_SCHEMA='dineease' AND TABLE_NAME=%s AND EXTRA NOT IN ('STORED GENERATED', 'VIRTUAL GENERATED')
                   ORDER BY ORDINAL_POSITION""", (t,))
    cols = [r[0] for r in cur.fetchall()]
    cur.execute(f"SELECT {', '.join(cols)} FROM {t} ORDER BY 1")
    rows = cur.fetchall()
    with open(f'data/{t}.csv', 'w', newline='', encoding='utf-8-sig') as f:
        w = csv.writer(f); w.writerow(cols); w.writerows([fmt(v) for v in r] for r in rows)
    print(f'data/{t}.csv  {len(rows)} rows, {len(cols)} columns')

os.makedirs('docs/csv', exist_ok=True)
for x in sorted(glob.glob('docs/*.xlsx')):
    base = os.path.splitext(os.path.basename(x))[0]
    for ws in load_workbook(x, data_only=True):
        name = f"docs/csv/{base}_{ws.title.replace(' ', '_')}.csv"
        with open(name, 'w', newline='', encoding='utf-8-sig') as f:
            w = csv.writer(f)
            for r in ws.iter_rows(values_only=True):
                w.writerow(['' if v is None else v for v in r])
        print(name, ws.max_row, 'rows')
