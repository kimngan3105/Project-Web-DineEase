# ERD

ERD of the current PostgreSQL schema (14 tables), drawn from `backend/src/main/resources/db/migration/V1__create_schema.sql`.

![DineEase ERD](DineEase_ERD.png)

| File | Content |
|---|---|
| `make_erd.py` | Reads the SQL migration and writes `DineEase_ERD.dot` (no database connection needed) |
| `DineEase_ERD.dot` | Graphviz source |
| `DineEase_ERD.svg` / `.png` | Rendered diagram |

Three table groups: **A. Users and security** (blue), **B. Menu and stock** (green), **C. Orders and operations** (brown).
Every business table also has the audit foreign keys `created_by` / `updated_by` → `users`. They are not drawn, to keep the diagram readable.

## Redraw after a schema change

```powershell
python database/erd/make_erd.py
dot -Tsvg database/erd/DineEase_ERD.dot -o database/erd/DineEase_ERD.svg
dot -Tpng -Gdpi=150 database/erd/DineEase_ERD.dot -o database/erd/DineEase_ERD.png
```

When you add a table or a foreign key, declare it in `MODULES` and `CARD` at the top of `make_erd.py`. The script stops with an error if a table is not placed in a group.
