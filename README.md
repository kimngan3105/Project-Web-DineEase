# DineEase

Restaurant ordering and management web application. Customers browse the menu and place dine-in or takeaway orders. Staff confirm and cook orders, take payments, and manage menu, stock, tables and shifts.

## Structure

```
backend/    Spring Boot REST API
frontend/   React web app
database/   Database documentation
docs/       Project documentation
```

## Requirements

- Docker Desktop
- Java 17 or newer
- Node.js 20.19 or newer

## Run everything with Docker

```
cp .env.example .env
docker compose up -d --build
```

The first build downloads the base images and libraries and takes a few minutes. When both containers are healthy, open http://localhost:8088. One image holds the whole app: Spring Boot serves the React pages, the API and the API documentation (http://localhost:8088/swagger-ui.html). Uploaded pictures and log files are kept in Docker volumes.

To put the app online for free, follow [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

Stop with `docker compose down`. Add `-v` to also delete the database and uploads.

## Run the database only

```
cp .env.example .env
docker compose up -d db
```

## Run the backend

```
cd backend
./mvnw spring-boot:run
```

On Windows use `.\mvnw.cmd spring-boot:run`. The API listens on http://localhost:8080 and creates the tables and sample data on first start. API documentation is at http://localhost:8080/swagger-ui.html.

Sample accounts (password `Password123`):

| Role | Email |
| --- | --- |
| Manager | admin@dineease.vn |
| Cook | tam.staff@dineease.vn, nam.staff@dineease.vn |
| Cashier | lan.staff@dineease.vn, ngoc.staff@dineease.vn |
| Customer | ha.nguyen@example.com |

Run the tests against a local PostgreSQL database named `dineease_test`:

```
docker compose exec db createdb -U dineease dineease_test
./mvnw test
```

## Run the frontend

```
cd frontend
npm install
npm run dev
```

The app opens at http://localhost:5173 and sends API calls to the backend on port 8080. To try the screens without the backend, run `npm run dev:demo`, which uses built-in sample data.

## Business rules

- Orders move PENDING → CONFIRMED → PREPARING → READY → SERVED → PAID. Cashiers confirm and serve, cooks prepare, guests can cancel while pending.
- Placing an order takes ingredients out of stock using each dish's recipe; cancelling puts them back. Orders that need more than the stock are refused.
- A pending order that is not confirmed within 30 minutes is cancelled automatically.
- VAT is 10% of the total after the promo discount.
- An account is locked for 15 minutes after 5 wrong passwords.
- Each IP address may make 300 API requests per minute, 10 sign-in attempts per minute and 10 sign-ups per hour; above that the API answers 429.
- The kitchen, cashier and order pages receive order changes as they happen through server-sent events (`GET /api/v1/orders/stream`).
- Lists can be sorted by up to three columns: click a column header to sort by it, shift-click to add another column.

## License

MIT
