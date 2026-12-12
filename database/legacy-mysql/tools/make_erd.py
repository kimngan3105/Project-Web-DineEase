"""Draws the DineEase ERD (crow's foot) from the LIVE schema, so it always matches database.sql.

Usage:  python3 tools/make_erd.py [output_dir]      (needs: pip install pymysql, apt install graphviz)
Connects as root through the local socket; set DB_HOST/DB_USER/DB_PASSWORD to override.
"""
import os, subprocess, sys
import pymysql

out_dir = sys.argv[1] if len(sys.argv) > 1 else 'erd'
os.makedirs(out_dir, exist_ok=True)
kw = dict(user=os.getenv('DB_USER', 'root'), password=os.getenv('DB_PASSWORD', ''), database='information_schema')
if os.getenv('DB_HOST'):
    kw['host'] = os.getenv('DB_HOST')
else:
    kw['unix_socket'] = '/var/run/mysqld/mysqld.sock'
cur = pymysql.connect(**kw).cursor()

ORDER = ['users', 'orders', 'order_details', 'menu_items', 'categories', 'dining_tables', 'vouchers']
CORE = {'users', 'categories', 'menu_items', 'orders', 'order_details'}

cur.execute("""SELECT TABLE_NAME, COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE, COLUMN_KEY, EXTRA
               FROM COLUMNS WHERE TABLE_SCHEMA='dineease' ORDER BY TABLE_NAME, ORDINAL_POSITION""")
cols = {}
for t, c, typ, nul, key, extra in cur.fetchall():
    cols.setdefault(t, []).append((c, typ, nul, key, extra))
cur.execute("""SELECT TABLE_NAME, COLUMN_NAME, REFERENCED_TABLE_NAME, REFERENCED_COLUMN_NAME
               FROM KEY_COLUMN_USAGE WHERE TABLE_SCHEMA='dineease' AND REFERENCED_TABLE_NAME IS NOT NULL""")
fks = cur.fetchall()
fkcols = {(t, c) for t, c, _, _ in fks}
cur.execute("""SELECT s.TABLE_NAME, s.COLUMN_NAME FROM STATISTICS s WHERE s.TABLE_SCHEMA='dineease'
               AND s.NON_UNIQUE=0 AND s.INDEX_NAME <> 'PRIMARY'""")
uq = set(cur.fetchall())

def esc(s): return s.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')

lines = ['digraph ERD {', 'graph [rankdir=LR, splines=spline, nodesep=0.5, ranksep=1.4, bgcolor="white", pad=0.3,',
         '       label=<<b>DineEase - Entity Relationship Diagram</b><br/><font point-size="11">PK = primary key, FK = foreign key, UQ = unique, * = NOT NULL. Blue header = 5 core tables, grey header = supporting tables.</font>>, labelloc=t, fontname="Helvetica", fontsize=18];',
         'node [shape=plain, fontname="Helvetica", fontsize=11];',
         'edge [dir=both, color="#444444", penwidth=1.3, fontname="Helvetica", fontsize=10];']
for t in ORDER:
    head = '#1f4e79' if t in CORE else '#6b6b6b'
    rows = [f'<tr><td colspan="3" bgcolor="{head}"><font color="white"><b>{t}</b></font></td></tr>']
    for c, typ, nul, key, extra in cols[t]:
        tags = []
        if key == 'PRI': tags.append('PK')
        if (t, c) in fkcols: tags.append('FK')
        if (t, c) in uq and key != 'PRI': tags.append('UQ')
        name = f'<b>{c}</b>' if key == 'PRI' else (f'<i>{c}</i>' if (t, c) in fkcols else c)
        star = ' *' if nul == 'NO' and 'STORED GENERATED' not in extra else ''
        typ = typ.replace(" unsigned", " UNSIGNED").upper()
        if typ.startswith('ENUM'): typ = 'ENUM(' + ', '.join(x.strip("'") for x in typ[5:-1].split("','")).replace("'", '') + ')'
        if 'STORED GENERATED' in extra: typ += ' (generated)'
        if len(typ) > 46: typ = typ[:44] + '...)'
        rows.append(f'<tr><td align="left" port="{c}" bgcolor="#f3f6fa">{" ".join(tags)}</td>'
                    f'<td align="left">{name}{star}</td><td align="left"><font color="#555555">{esc(typ)}</font></td></tr>')
    lines.append(f'{t} [label=<<table border="0" cellborder="1" cellspacing="0" cellpadding="4">{"".join(rows)}</table>>];')

# cardinality: parent side, child side (crow's foot)
CARD = {
    ('orders', 'user_id'): ('teetee', 'crowodot', 'places'),
    ('orders', 'table_id'): ('teeodot', 'crowodot', 'seats'),
    ('orders', 'voucher_id'): ('teeodot', 'crowodot', 'applied to'),
    ('order_details', 'order_id'): ('teetee', 'crowtee', 'contains'),
    ('order_details', 'item_id'): ('teetee', 'crowodot', 'ordered as'),
    ('menu_items', 'category_id'): ('teetee', 'crowodot', 'groups'),
}
for t, c, rt, rc in fks:
    tail, head, label = CARD[(t, c)]
    lines.append(f'{rt}:{rc} -> {t}:{c} [arrowtail={tail}, arrowhead={head}, xlabel="{label}"];')
lines.append('}')
dot = os.path.join(out_dir, 'DineEase_ERD.dot')
open(dot, 'w').write('\n'.join(lines))
for fmt in ('png', 'pdf'):
    args = ['dot', f'-T{fmt}', dot, '-o', os.path.join(out_dir, f'DineEase_ERD.{fmt}')]
    if fmt == 'png': args.insert(1, '-Gdpi=170')
    subprocess.run(args, check=True)
print('ERD written to', out_dir)
