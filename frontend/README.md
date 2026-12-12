# DineEase frontend

React 19, Vite 7, Tailwind CSS 4, React Router 6, Chart.js, Lucide icons.

## Run

```
npm install
npm run dev
```

`npm run dev` talks to the backend at `http://localhost:8080` through the Vite proxy (`/api`).

To try the interface without the backend, run `npm run dev:demo`. It uses in-browser sample data from `src/mocks` and resets on reload. Demo accounts use the password `Password123`:

| Role | Email |
|---|---|
| Customer | `ha.nguyen@example.com` |
| Cook | `tam.staff@dineease.vn` |
| Cashier | `lan.staff@dineease.vn` |
| Manager | `admin@dineease.vn` |

## Structure

```
src/
  api/          HTTP client and endpoint functions
  components/   Shared UI
  config/       Restaurant details and VAT rate
  context/      Auth, cart and saved promo code
  hooks/        Data loading, forms, paging
  layouts/      Guest layout and staff layout
  mocks/        Demo data, only bundled in demo mode
  pages/        Guest pages
  pages/staff/  Kitchen, cashier and management pages
  utils/        Formatting and validation
```

## Look

Colors and type follow the first slide of the team presentation: near-black background, wine panels with a gold frame, Noto Serif Display (condensed) for headings, Pinyon Script for the hero line, Be Vietnam Pro for text.
