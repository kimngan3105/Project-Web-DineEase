import { Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Button, { LinkButton } from '../components/Button.jsx';
import EmptyState from '../components/EmptyState.jsx';
import PageHeader from '../components/PageHeader.jsx';
import QuantityStepper from '../components/QuantityStepper.jsx';
import { VAT_RATE } from '../config/restaurant.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { formatVND } from '../utils/orderStatus.js';

export default function CartPage() {
  const cart = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  if (cart.items.length === 0) {
    return (
      <EmptyState
        title="Your cart is empty"
        hint="Add a few dishes from the menu and they will show up here."
        action={<LinkButton to="/menu">Open the menu</LinkButton>}
      />
    );
  }

  const vat = Math.round(cart.subtotal * VAT_RATE);

  return (
    <div>
      <PageHeader
        title="Your cart"
        intro="Check the dishes and quantities. You choose dine in or takeaway on the next step."
      />
      <div className="grid gap-10 lg:grid-cols-[1fr_20rem]">
        <ul className="divide-y divide-night-800 border-y border-night-800">
          {cart.items.map((i) => (
            <li key={i.menuItemId} className="flex flex-wrap items-center gap-x-6 gap-y-3 py-5">
              <div className="min-w-0 flex-1">
                <p className="text-lg text-cream-50">{i.name}</p>
                <p className="text-sm text-cream-400 tabular-nums">{formatVND(i.price)} each</p>
              </div>
              <QuantityStepper
                value={i.quantity}
                onChange={(q) => cart.setQuantity(i.menuItemId, q)}
                label={`Quantity of ${i.name}`}
              />
              <p className="w-32 text-right text-cream-50 tabular-nums">{formatVND(i.price * i.quantity)}</p>
              <button
                type="button"
                onClick={() => cart.remove(i.menuItemId)}
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded text-cream-500 hover:bg-night-800 hover:text-danger-300"
                aria-label={`Remove ${i.name}`}
              >
                <Trash2 size={18} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>

        <aside aria-labelledby="summary-title" className="frame h-fit bg-wine-900/70 p-6">
          <h2 id="summary-title" className="display-caps text-2xl">
            Summary
          </h2>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-cream-400">Dishes ({cart.count})</dt>
              <dd className="tabular-nums">{formatVND(cart.subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-cream-400">VAT {VAT_RATE * 100}%, estimated</dt>
              <dd className="tabular-nums">{formatVND(vat)}</dd>
            </div>
            <div className="flex justify-between border-t border-wine-700 pt-3 text-base">
              <dt className="text-cream-50">Estimated total</dt>
              <dd className="font-semibold text-gold-300 tabular-nums">{formatVND(cart.subtotal + vat)}</dd>
            </div>
          </dl>
          <p className="mt-3 text-xs text-cream-500">Promo codes are applied on the next step.</p>
          <Button
            className="mt-5 w-full"
            size="lg"
            onClick={() => navigate(user ? '/checkout' : '/login', { state: { from: '/checkout' } })}
          >
            {user ? 'Continue to checkout' : 'Sign in to order'}
          </Button>
          <LinkButton to="/menu" variant="ghost" className="mt-2 w-full">
            Add more dishes
          </LinkButton>
        </aside>
      </div>
    </div>
  );
}
