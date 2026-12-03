import { useCallback, useState } from 'react';
import { PageTitle } from '../components/SectionTitle.jsx';
import { Link, useNavigate } from 'react-router-dom';
import { createOrder, listTables } from '../api/endpoints.js';
import Button from '../components/Button.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Field, { inputClass } from '../components/Field.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { useToast } from '../components/Toast.jsx';
import { VAT_RATE } from '../config/restaurant.js';
import { useCart } from '../context/CartContext.jsx';
import { useVoucher } from '../context/VoucherContext.jsx';
import VoucherPicker from '../components/VoucherPicker.jsx';
import { useAsync } from '../hooks/useAsync.js';
import { ORDER_TYPE_LABEL, PAYMENT_METHOD_LABEL, formatVND } from '../utils/orderStatus.js';
import { fromServer } from '../utils/validators.js';

// Selectable card (radio) used for the dining type and the payment method
function RadioCard({ name, value, checked, onChange, label, hint }) {
  return (
    <label
      className={`flex min-h-12 cursor-pointer items-start gap-3 rounded-xl border p-3 ${checked ? 'border-brand-500 bg-brand-50' : 'border-stone-300 bg-white'}`}
    >
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={() => onChange(value)}
        className="mt-1 h-4 w-4 accent-brand-500"
      />
      <span>
        <span className="block font-medium">{label}</span>
        {hint && <span className="block text-sm text-stone-500">{hint}</span>}
      </span>
    </label>
  );
}

/** Checkout: choose the dining type, add a note, pick the payment method (simulated), validate, then send the order to the backend. */
export default function CheckoutPage() {
  const cart = useCart();
  const toast = useToast();
  const navigate = useNavigate();
  // [UI REDESIGN] If the customer already chose a dining type in the "Order now" box on the home page, preselect it.
  const [orderType, setOrderType] = useState(() => {
    try {
      return localStorage.getItem('dineease-order-type') === 'TAKEAWAY' ? 'TAKEAWAY' : 'DINE_IN';
    } catch {
      return 'DINE_IN';
    }
  });
  const [tableId, setTableId] = useState('');
  const [note, setNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [placed, setPlaced] = useState(null); // the order that was just placed successfully

  const tables = useAsync(() => listTables(), []);
  // Voucher: applied = validation result from the API ({code, title, discount}); VAT is calculated on the amount AFTER the discount (same as the backend)
  const savedVoucher = useVoucher();
  const [applied, setApplied] = useState(null);
  const [voucherServerError, setVoucherServerError] = useState('');
  const handleVoucherChange = useCallback((result) => {
    setApplied(result);
    if (result) setVoucherServerError('');
  }, []);
  const discount = applied ? applied.discount : 0;
  const vat = Math.round((cart.subtotal - discount) * VAT_RATE);
  const total = cart.subtotal - discount + vat;

  // ----- Order placed successfully: show the confirmation and the order code -----
  if (placed) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-brand-500/30 bg-white p-8 text-center">
        <div
          className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-100 text-brand-700"
          aria-hidden="true"
        >
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M5 12.5l4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <h1 className="mt-4 text-2xl font-bold text-ink-900">Order placed successfully</h1>
        <p className="mt-1 text-stone-600">Your order code</p>
        <p className="mt-1 text-3xl font-bold tracking-tight text-brand-700">{placed.orderCode}</p>
        <div className="mt-4 flex items-center justify-center gap-3 text-sm">
          <StatusBadge status={placed.status} />
          <span className="text-stone-600">Total {formatVND(placed.total)}</span>
        </div>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button onClick={() => navigate(`/orders/${placed.id}`)}>Track order</Button>
          <Button variant="secondary" onClick={() => navigate('/menu')}>
            Order more dishes
          </Button>
        </div>
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <EmptyState
        title="Your cart is empty"
        hint="Please choose some dishes before checking out."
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

  // Validate data before sending (the backend validates again anyway)
  function validate() {
    const next = {};
    if (orderType === 'DINE_IN' && !tableId) next.tableId = 'Please choose a table';
    if (note.length > 500) next.note = 'Note can be at most 500 characters';
    return next;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting) return; // prevent multiple clicks
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) return;

    setSubmitting(true);
    setServerError('');
    try {
      const order = await createOrder({
        orderType,
        tableId: orderType === 'DINE_IN' ? Number(tableId) : null,
        note: note.trim(),
        paymentMethod,
        voucherCode: applied ? applied.code : null, // [NEW] the backend re-validates the code and calculates the discount itself
        items: cart.items.map((i) => ({ menuItemId: i.menuItemId, quantity: i.quantity })),
      });
      cart.clear();
      savedVoucher.clear(); // [NEW] the code has been used
      setPlaced(order);
      toast.success('Your order has been sent to the restaurant');
    } catch (err) {
      if (err.code && err.code.startsWith('VOUCHER_')) {
        // The code is no longer valid at submission: remove the discount and show the error right in the code box
        setApplied(null);
        setVoucherServerError(err.message);
      }
      setErrors(fromServer(err.fieldErrors));
      setServerError(err.message); // the cart and the entered data are kept as they are
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      {/* [UI REDESIGN] Page title in the template style: handwriting line + large heading with the last word in yellow (PageTitle). Original: bold green <h1>. */}
      <PageTitle script="Almost Done">Checkout</PageTitle>
      <form onSubmit={handleSubmit} noValidate className="mt-6 grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-6">
          {serverError && (
            <p role="alert" className="rounded-lg bg-danger-600/10 px-4 py-3 text-sm text-danger-700">
              {serverError}
            </p>
          )}

          <fieldset className="space-y-3 rounded-2xl border border-stone-200 bg-white p-5">
            <legend className="px-1 text-lg font-semibold">Dining type</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {Object.entries(ORDER_TYPE_LABEL).map(([value, label]) => (
                <RadioCard
                  key={value}
                  name="orderType"
                  value={value}
                  label={label}
                  checked={orderType === value}
                  onChange={setOrderType}
                />
              ))}
            </div>
            {orderType === 'DINE_IN' && (
              <Field label="Choose a table" htmlFor="tableId" error={errors.tableId}>
                <select
                  id="tableId"
                  value={tableId}
                  onChange={(e) => setTableId(e.target.value)}
                  className={inputClass(errors.tableId)}
                  aria-invalid={Boolean(errors.tableId)}
                >
                  <option value="">{tables.loading ? 'Loading tables...' : 'Choose a table'}</option>
                  {(tables.data || []).map((t) => (
                    <option key={t.id} value={t.id}>
                      Table {t.code} ({t.capacity} seats)
                    </option>
                  ))}
                </select>
              </Field>
            )}
          </fieldset>

          <div className="rounded-2xl border border-stone-200 bg-white p-5">
            <Field
              label="Note for the restaurant (optional)"
              htmlFor="note"
              error={errors.note}
              hint={`${note.length}/500 characters`}
            >
              <textarea
                id="note"
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="For example: less spicy, no onions"
                className={`${inputClass(errors.note)} resize-y rounded-3xl!`}
              />
            </Field>
          </div>

          {/* [NEW] Box to enter and apply a promo code */}
          <VoucherPicker
            subtotal={cart.subtotal}
            orderType={orderType}
            applied={applied}
            onChange={handleVoucherChange}
            serverError={voucherServerError}
          />

          <fieldset className="space-y-3 rounded-2xl border border-stone-200 bg-white p-5">
            <legend className="px-1 text-lg font-semibold">Payment method</legend>
            <p className="text-sm text-stone-500">
              This is a simulation: the system only records your choice, and you pay directly at the restaurant.
            </p>
            <div className="grid gap-3 sm:grid-cols-3">
              {Object.entries(PAYMENT_METHOD_LABEL).map(([value, label]) => (
                <RadioCard
                  key={value}
                  name="paymentMethod"
                  value={value}
                  label={label}
                  checked={paymentMethod === value}
                  onChange={setPaymentMethod}
                />
              ))}
            </div>
            {errors.paymentMethod && (
              <p role="alert" className="text-sm text-danger-700">
                {errors.paymentMethod}
              </p>
            )}
          </fieldset>
        </div>

        <aside className="h-fit rounded-2xl border border-stone-200 bg-white p-5">
          <h2 className="text-lg font-semibold">Your order</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {cart.items.map((i) => (
              <li key={i.menuItemId} className="flex justify-between gap-3">
                <span>
                  {i.quantity} × {i.name}
                </span>
                <span className="tabular-nums">{formatVND(i.price * i.quantity)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-2 border-t border-stone-200 pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-stone-600">Items</dt>
              <dd className="tabular-nums">{formatVND(cart.subtotal)}</dd>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-brand-700">
                <dt>Code {applied.code}</dt>
                <dd className="tabular-nums">−{formatVND(discount)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-stone-600">VAT {VAT_RATE * 100}%</dt>
              <dd className="tabular-nums">{formatVND(vat)}</dd>
            </div>
            <div className="flex justify-between text-base font-semibold">
              <dt>Total</dt>
              <dd className="tabular-nums text-brand-700">{formatVND(total)}</dd>
            </div>
          </dl>
          <Button type="submit" loading={submitting} className="mt-5 w-full">
            Confirm order
          </Button>
          <Link
            to="/cart"
            className="mt-2 flex min-h-11 items-center justify-center text-sm font-medium text-brand-700 hover:underline"
          >
            Back to cart
          </Link>
        </aside>
      </form>
    </div>
  );
}
