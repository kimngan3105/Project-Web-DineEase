# DineEase Frontend (customer)

React 19 + Vite + Tailwind CSS 4. The UI follows the style of the Hotika template.

## Requirements

- Node.js 20.19 or newer (check with `node -v`)
- A running DineEase backend. During development, requests starting with `/api` are proxied to `http://localhost:8080`.

## Run

```
npm install
npm run dev      # opens http://localhost:5173
npm run build    # production build into the dist folder
npm run preview  # preview the production build
npm run format   # format the code with Prettier
```

## Structure

```
src/
  api/         client.js (fetch wrapper with CSRF and error handling), endpoints.js (every API call)
  components/  shared components (Button, Field, Modal, FoodCard, SectionTitle...)
  config/      restaurant.js: restaurant content, banner, highlights, testimonials, image paths
  context/     AuthContext (login), CartContext + cartReducer (cart), VoucherContext (selected promo code)
  hooks/       useAsync, useForm, useDebounce, useVoucherPicker
  layouts/     TopBar, Navbar, Footer, MainLayout, navConfig
  pages/       the pages
  utils/       validators.js, orderStatus.js, voucher.js
```

## Known limitations

- The "Order now" box and the newsletter signup in the footer do not send data anywhere (the newsletter signup is UI only).
- Dish images and banners use default placeholder graphics until you fill in real images in `src/config/restaurant.js`.
- Error messages returned by the backend are shown as-is, so their language depends on the backend.
