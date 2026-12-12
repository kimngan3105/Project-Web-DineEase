# ERD

ERD của schema PostgreSQL hiện tại (14 bảng), vẽ từ `backend/src/main/resources/db/migration/V1__create_schema.sql`.

![DineEase ERD](DineEase_ERD.png)

| File | Nội dung |
|---|---|
| `make_erd.py` | Đọc file SQL migration và ghi ra `DineEase_ERD.dot` (không cần kết nối DB) |
| `DineEase_ERD.dot` | Nguồn Graphviz |
| `DineEase_ERD.svg` / `.png` | Bản đã render |

Ba nhóm bảng: **A. Users and security** (xanh dương), **B. Menu and stock** (xanh lá), **C. Orders and operations** (nâu).
Các khóa ngoại audit `created_by` / `updated_by` → `users` có trong mọi bảng nghiệp vụ nhưng không vẽ, để sơ đồ dễ đọc.

## Vẽ lại sau khi đổi schema

```powershell
python database/erd/make_erd.py
dot -Tsvg database/erd/DineEase_ERD.dot -o database/erd/DineEase_ERD.svg
dot -Tpng -Gdpi=150 database/erd/DineEase_ERD.dot -o database/erd/DineEase_ERD.png
```

Nếu thêm bảng hoặc khóa ngoại mới, khai báo nó trong `MODULES` và `CARD` ở đầu `make_erd.py`. Script sẽ báo lỗi nếu có bảng chưa được xếp vào nhóm nào.
