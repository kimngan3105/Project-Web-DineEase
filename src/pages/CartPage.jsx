import { Link, useNavigate } from 'react-router-dom';
import { PageTitle } from '../components/SectionTitle.jsx';
import Button from '../components/Button.jsx';
import EmptyState from '../components/EmptyState.jsx';
import FoodImage from '../components/FoodImage.jsx';
import QuantityStepper from '../components/QuantityStepper.jsx';
import { VAT_RATE } from '../config/restaurant.js';
import { useCart } from '../context/CartContext.jsx';
import { useVoucher } from '../context/VoucherContext.jsx';
import { formatVND } from '../utils/orderStatus.js';

/** Cart. The cart is stored in localStorage so it survives navigation and page reloads. */
export default function CartPage() {
  const cart = useCart();
  const voucher = useVoucher(); // [NEW] the promo code the customer selected on the home page
  const navigate = useNavigate();

  if (cart.items.length === 0) {
    return (
      <EmptyState
        title="Your cart is empty"
        hint="Pick a few dishes from the menu and come back here."
        action={
          <Link
            to="/menu"
            className="flex min-h-11 items-center btn-shape bg-brand-500 px-4 text-sm font-semibold text-on-brand hover:bg-brand-600"
          >
            View menu
          </Link>
        }
      />
    );
  }

  const vat = Math.round(cart.subtotal * VAT_RATE);

  return (
    <div>
      {/* [UI REDESIGN] Page title in the template style: handwriting line + large heading with the last word in yellow (PageTitle). Original: bold green <h1>. */}
      <PageTitle script="Your Order">Cart</PageTitle>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_20rem]">
        <ul className="divide-y divide-stone-200 rounded-2xl border border-stone-200 bg-white">
          {cart.items.map((item) => (
            <li key={item.menuItemId} className="flex gap-4 p-4">
              <FoodImage item={{ ...item, name: item.name }} className="h-20 w-20 shrink-0 rounded-lg" />
              <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="font-semibold">{item.name}</p>
                  <p className="text-sm text-stone-500">{formatVND(item.price)} / item</p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <QuantityStepper
                    value={item.quantity}
                    onChange={(q) => cart.setQuantity(item.menuItemId, q)}
                    label={`Quantity of ${item.name}`}
                  />
                  <p className="w-28 text-right font-semibold tabular-nums">{formatVND(item.price * item.quantity)}</p>
                  <button
                    type="button"
                    onClick={() => cart.remove(item.menuItemId)}
                    aria-label={`Remove ${item.name} from cart`}
                    className="min-h-11 rounded-lg px-3 text-sm font-medium text-danger-700 hover:bg-stone-100"
                  >
                    Remove
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>

        <aside className="h-fit rounded-2xl border border-stone-200 bg-white p-5">
          <h2 className="text-lg font-semibold">Summary</h2>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-stone-600">Items ({cart.count} items)</dt>
              <dd className="tabular-nums">{formatVND(cart.subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-stone-600">VAT {VAT_RATE * 100}%</dt>
              <dd className="tabular-nums">{formatVND(vat)}</dd>
            </div>
            <div className="flex justify-between border-t border-stone-200 pt-3 text-base font-semibold">
              <dt>Total</dt>
              <dd className="tabular-nums text-brand-700">{formatVND(cart.subtotal + vat)}</dd>
            </div>
          </dl>
          <p className="mt-3 text-xs text-stone-500">
            The official amount is calculated by the system when you place your order.
          </p>
          {/* [NEW] Reminder of the selected promo code; the code is actually validated and applied at the Checkout step */}
          {voucher.code && (
            <p className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-brand-100 px-3 py-2 text-sm text-ink-900">
              <span>
                Code <strong>{voucher.code}</strong> will be applied at checkout.
              </span>
              <button
                type="button"
                onClick={voucher.clear}
                className="min-h-8 font-semibold text-danger-700 hover:underline"
              >
                Remove
              </button>
            </p>
          )}
          <Button className="mt-5 w-full" onClick={() => navigate('/checkout')}>
            Proceed to checkout
          </Button>
          <Link
            to="/menu"
            className="mt-2 flex min-h-11 items-center justify-center text-sm font-medium text-brand-700 hover:underline"
          >
            Add more dishes
          </Link>
        </aside>
      </div>
    </div>
  );
}
