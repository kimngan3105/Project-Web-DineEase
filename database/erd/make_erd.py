"""Draws the DineEase ERD (crow's foot) from the Flyway schema, so it always matches V1__create_schema.sql.

Usage:  python database/erd/make_erd.py
Writes DineEase_ERD.dot next to this script. Render it with Graphviz:
    dot -Tsvg DineEase_ERD.dot -o DineEase_ERD.svg
    dot -Tpng -Gdpi=150 DineEase_ERD.dot -o DineEase_ERD.png
No database connection needed: the script parses the SQL file.
"""
import os, re

HERE = os.path.dirname(os.path.abspath(__file__))
SQL = os.path.join(HERE, '..', '..', 'backend', 'src', 'main', 'resources', 'db', 'migration', 'V1__create_schema.sql')
AUDIT_COLS = {'created_at', 'updated_at', 'created_by', 'updated_by'}

MODULES = {
    'A. Users and security': (['roles', 'users', 'user_roles', 'shifts', 'audit_logs'], '#1f4e79', '#eef3f9'),
    'B. Menu and stock': (['categories', 'menu_items', 'ingredients', 'menu_item_ingredients'], '#2e6b3a', '#eef6ef'),
    'C. Orders and operations': (['dining_tables', 'vouchers', 'orders', 'order_items', 'payments'], '#8a4b0f', '#fbf3ea'),
}

# (child table, fk column) -> (parent end, child end, label). Audit FKs (created_by/updated_by) are left out.
CARD = {
    ('user_roles', 'user_id'): ('teetee', 'crowtee', 'has'),
    ('user_roles', 'role_id'): ('teetee', 'crowodot', 'granted as'),
    ('user_roles', 'granted_by'): ('teeodot', 'crowodot', 'grants'),
    ('shifts', 'user_id'): ('teetee', 'crowodot', 'works'),
    ('audit_logs', 'user_id'): ('teeodot', 'crowodot', 'performs'),
    ('menu_items', 'category_id'): ('teetee', 'crowodot', 'groups'),
    ('menu_item_ingredients', 'menu_item_id'): ('teetee', 'crowodot', 'recipe'),
    ('menu_item_ingredients', 'ingredient_id'): ('teetee', 'crowodot', 'used in'),
    ('orders', 'customer_id'): ('teetee', 'crowodot', 'places'),
    ('orders', 'table_id'): ('teeodot', 'crowodot', 'seats'),
    ('orders', 'voucher_id'): ('teeodot', 'crowodot', 'applied to'),
    ('order_items', 'order_id'): ('teetee', 'crowtee', 'contains'),
    ('order_items', 'menu_item_id'): ('teetee', 'crowodot', 'ordered as'),
    ('payments', 'order_id'): ('teetee', 'teeodot', 'paid by'),
    ('payments', 'cashier_id'): ('teeodot', 'crowodot', 'collects'),
}


def parse(sql):
    tables = {}
    for m in re.finditer(r'CREATE TABLE (\w+) \((.*?)\n\);', sql, re.S):
        name, body = m.group(1), m.group(2)
        cols, pk, fks, uq, checks = [], set(), {}, set(), {}
        for line in (l.strip().rstrip(',') for l in body.splitlines()):
            if not line:
                continue
            if line.startswith('PRIMARY KEY'):
                pk |= {c.strip() for c in re.search(r'\((.*)\)', line).group(1).split(',')}
            elif line.startswith('CONSTRAINT'):
                if ' FOREIGN KEY ' in line:
                    c, rt, rc = re.search(r'FOREIGN KEY \((\w+)\) REFERENCES (\w+) \((\w+)\)', line).groups()
                    fks[c] = (rt, rc)
                elif ' UNIQUE ' in line:
                    cs = [c.strip() for c in re.search(r'UNIQUE \((.*?)\)', line).group(1).split(',')]
                    uq.add(tuple(cs))
                elif ' CHECK ' in line:
                    e = re.search(r"(\w+) IN \(([^)]*)\)", line)
                    if e:
                        checks[e.group(1)] = [v.strip(" '") for v in e.group(2).split(',')]
            elif not line.startswith(('EXCLUDE', 'user_id WITH', 'tstzrange', ')')):
                parts = line.split()
                col, typ = parts[0], parts[1]
                if typ in ('GENERATED',):
                    continue
                if 'PRIMARY KEY' in line:
                    pk.add(col)
                cols.append((col, typ, 'NOT NULL' in line or 'PRIMARY KEY' in line))
        tables[name] = dict(cols=cols, pk=pk, fks=fks, uq=uq, checks=checks)
    return tables


def esc(s):
    return s.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')


def node(name, t, head, tint):
    uq_single = {u[0] for u in t['uq'] if len(u) == 1}
    uq_multi = {c for u in t['uq'] if len(u) > 1 for c in u}
    rows = [f'<tr><td colspan="3" bgcolor="{head}"><font color="white"><b>{name}</b></font></td></tr>']
    hidden = []
    for c, typ, nn in t['cols']:
        if c in AUDIT_COLS:
            hidden.append(c)
            continue
        tags = []
        if c in t['pk']: tags.append('PK')
        if c in t['fks']: tags.append('FK')
        if c in uq_single: tags.append('UQ')
        elif c in uq_multi: tags.append('UQ*')
        label = f'<b>{c}</b>' if c in t['pk'] else (f'<i>{c}</i>' if c in t['fks'] else c)
        star = ' *' if nn else ''
        shown = typ.upper()
        if c in t['checks']:
            shown += ' {' + ', '.join(t['checks'][c]) + '}'
            if len(shown) > 80: shown = shown[:78] + '...}'
        rows.append(f'<tr><td align="left" port="{c}_in" bgcolor="{tint}">{" ".join(tags)}</td>'
                    f'<td align="left">{label}{star}</td>'
                    f'<td align="left" port="{c}_out"><font color="#555555">{esc(shown)}</font></td></tr>')
    if hidden:
        rows.append(f'<tr><td colspan="3" align="left" bgcolor="#fafafa"><font color="#888888" point-size="9">'
                    f'+ {", ".join(hidden)}</font></td></tr>')
    return f'{name} [label=<<table border="0" cellborder="1" cellspacing="0" cellpadding="4">{"".join(rows)}</table>>];'


def main():
    tables = parse(open(SQL, encoding='utf-8').read())
    missing = set(tables) - {t for ts, _, _ in MODULES.values() for t in ts}
    assert not missing, f'tables not placed in a module: {missing}'
    out = ['digraph ERD {',
           'graph [rankdir=LR, splines=ortho, nodesep=0.8, ranksep=1.0, bgcolor="white", pad=0.3, newrank=true,',
           f'       label=<<b>DineEase - Entity Relationship Diagram (PostgreSQL, {len(tables)} tables)</b><br/>'
           '<font point-size="11">PK = primary key, FK = foreign key, UQ = unique, UQ* = part of a composite unique, * = NOT NULL. '
           'Audit FKs created_by/updated_by -&gt; users are not drawn.</font>>, labelloc=t, fontname="Helvetica", fontsize=18];',
           'node [shape=plain, fontname="Helvetica", fontsize=11];',
           'edge [dir=both, color="#444444", penwidth=1.2, fontname="Helvetica", fontsize=10];']
    for i, (title, (names, head, tint)) in enumerate(MODULES.items()):
        out.append(f'subgraph cluster_{i} {{ label=<<b>{title}</b>>; fontname="Helvetica"; fontsize=13; labeljust=l; '
                   f'style="rounded,dashed"; color="{head}"; fontcolor="{head}";')
        out += ['  ' + node(n, tables[n], head, tint) for n in names]
        out.append('}')
    for child, t in tables.items():
        for c, (parent, pc) in t['fks'].items():
            if c in ('created_by', 'updated_by'):
                continue
            tail, head, label = CARD[(child, c)]
            # ortho routing ignores ports, so edges join whole tables; the FK column is named in the tooltip
            out.append(f'{parent} -> {child} [arrowtail={tail}, arrowhead={head}, tooltip="{child}.{c} -> {parent}.{pc} ({label})"];')
    out.append('}')
    dot = os.path.join(HERE, 'DineEase_ERD.dot')
    open(dot, 'w', encoding='utf-8').write('\n'.join(out) + '\n')
    print('wrote', dot)


if __name__ == '__main__':
    main()
