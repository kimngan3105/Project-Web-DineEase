import { Check } from 'lucide-react';
import { useCallback, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { createOrder, listTables } from '../api/endpoints.js';
import Button, { LinkButton } from '../components/Button.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Field from '../components/Field.jsx';
import PageHeader from '../components/PageHeader.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { useToast } from '../components/Toast.jsx';
import VoucherPicker from '../components/VoucherPicker.jsx';
import { VAT_RATE } from '../config/restaurant.js';
import { useCart } from '../context/CartContext.jsx';
import { useVoucher } from '../context/VoucherContext.jsx';
import { useAsync } from '../hooks/useAsync.js';
import { ORDER_TYPE_LABEL, PAYMENT_METHOD_LABEL, formatVND } from '../utils/orderStatus.js';
import { focusFirstError, fromServer } from '../utils/validators.js';

const ORDER_TYPE_HINT = { DINE_IN: 'Pick a free table below', TAKEAWAY: 'Collect at the counter' };

function Choice({ name, value, checked, onChange, label, hint }) {
  return (
    <label
      className={`flex min-h-14 cursor-pointer items-start gap-3 rounded border px-4 py-3 transition-colors ${checked ? 'border-gold-400 bg-wine-900' : 'border-night-600 hover:border-night-600 hover:bg-night-850'}`}
    >
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={() => onChange(value)}
        className="mt-1 h-4 w-4 accent-[var(--color-gold-400)]"
      />
      <span>
        <span className="block font-medium text-cream-50">{label}</span>
        {hint && <span className="block text-sm text-cream-400">{hint}</span>}
      </span>
    </label>
  );
}

function Placed({ order }) {
  const navigate = useNavigate();
  return (
    <div className="frame mx-auto max-w-lg bg-wine-900/80 px-8 py-12 text-center">
      <span
        className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-gold-400 text-gold-300"
        aria-hidden="true"
      >
        <Check size={22} />
      </span>
      <h1 className="display-caps mt-5 text-4xl">Order sent</h1>
      <p className="mt-2 text-cream-400">Your order code</p>
      <p className="mt-1 text-3xl font-semibold tracking-[0.08em] text-gold-200">{order.orderCode}</p>
      <div className="mt-4 flex items-center justify-center gap-3 text-sm">
        <StatusBadge status={order.status} />
        <span className="text-cream-400 tabular-nums">Total {formatVND(order.total)}</span>
      </div>
      <p className="mx-auto mt-4 max-w-xs text-sm text-cream-400">
        The restaurant confirms new orders within a few minutes. You can cancel until then.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Button onClick={() => navigate(`/orders/${order.id}`)}>Follow this order</Button>
        <Button variant="ghost" onClick={() => navigate('/menu')}>
          Back to the menu
        </Button>
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  const cart = useCart();
  const toast = useToast();
  const savedVoucher = useVoucher();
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
  const [placed, setPlaced] = useState(null);
  const [applied, setApplied] = useState(null);
  const [voucherServerError, setVoucherServerError] = useState('');
  const tables = useAsync(() => listTables(), []);

  const handleVoucherChange = useCallback((result) => {
    setApplied(result);
    if (result) setVoucherServerError('');
  }, []);

  if (placed) return <Placed order={placed} />;
  if (cart.items.length === 0)
    return (
      <EmptyState
        title="Nothing to check out"
        hint="Your cart is empty."
        action={<LinkButton to="/menu">Open the menu</LinkButton>}
      />
    );

  const discount = applied ? applied.discount : 0;
  const vat = Math.round((cart.subtotal - discount) * VAT_RATE);
  const total = cart.subtotal - discount + vat;
  const freeTables = (tables.data || []).filter((t) => t.status === 'AVAILABLE');

  function chooseType(value) {
    setOrderType(value);
    try {
      localStorage.setItem('dineease-order-type', value);
    } catch {
      return;
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting) return;
    const found = {};
    if (orderType === 'DINE_IN' && !tableId) found.tableId = 'Choose a table';
    if (note.length > 500) found.note = 'Keep the note under 500 characters';
    setErrors(found);
    if (Object.keys(found).length) {
      focusFirstError(found);
      return;
    }

    setSubmitting(true);
    setServerError('');
    try {
      const order = await createOrder({
        orderType,
        tableId: orderType === 'DINE_IN' ? Number(tableId) : null,
        note: note.trim(),
        paymentMethod,
        voucherCode: applied ? applied.code : null,
        items: cart.items.map((i) => ({ menuItemId: i.menuItemId, quantity: i.quantity })),
      });
      cart.clear();
      savedVoucher.clear();
      setPlaced(order);
      toast.success('Your order is on its way to the kitchen');
    } catch (err) {
      if (err.code?.startsWith('VOUCHER_')) {
        setApplied(null);
        setVoucherServerError(err.message);
      }
      setErrors(fromServer(err.fieldErrors));
      setServerError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <PageHeader title="Checkout" />
      <form onSubmit={handleSubmit} noValidate className="grid gap-10 lg:grid-cols-[1fr_21rem]">
        <div className="space-y-9">
          {serverError && (
            <p
              role="alert"
              className="rounded border border-danger-500/60 bg-danger-700/20 px-4 py-3 text-sm text-danger-300"
            >
              {serverError}
            </p>
          )}

          <fieldset className="space-y-3">
            <legend className="mb-3 text-sm font-medium text-cream-50">How will you eat?</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {Object.entries(ORDER_TYPE_LABEL).map(([value, label]) => (
                <Choice
                  key={value}
                  name="orderType"
                  value={value}
                  label={label}
                  hint={ORDER_TYPE_HINT[value]}
                  checked={orderType === value}
                  onChange={chooseType}
                />
              ))}
            </div>
            {orderType === 'DINE_IN' && (
              <Field
                label="Table"
                htmlFor="tableId"
                error={errors.tableId}
                hint={tables.data && `${freeTables.length} free right now`}
              >
                <select
                  id="tableId"
                  value={tableId}
                  onChange={(e) => setTableId(e.target.value)}
                  className="field"
                  aria-invalid={Boolean(errors.tableId)}
                  aria-describedby={errors.tableId ? 'tableId-error' : undefined}
                >
                  <option value="">{tables.loading ? 'Loading tables' : 'Choose a table'}</option>
                  {freeTables.map((t) => (
                    <option key={t.id} value={t.id}>
                      Table {t.code}, {t.capacity} seats
                    </option>
                  ))}
                </select>
              </Field>
            )}
          </fieldset>

          <Field label="Note for the kitchen (optional)" htmlFor="note" error={errors.note} hint={`${note.length}/500`}>
            <textarea
              id="note"
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Less spicy, no coriander"
              className="field resize-y"
              aria-invalid={Boolean(errors.note)}
            />
          </Field>

          <VoucherPicker
            subtotal={cart.subtotal}
            orderType={orderType}
            applied={applied}
            onChange={handleVoucherChange}
            serverError={voucherServerError}
          />

          <fieldset>
            <legend className="mb-1 text-sm font-medium text-cream-50">How will you pay?</legend>
            <p className="mb-3 text-sm text-cream-400">
              You pay at the counter when you finish. This only tells the cashier what to expect.
            </p>
            <div className="grid gap-3 sm:grid-cols-3">
              {Object.entries(PAYMENT_METHOD_LABEL).map(([value, label]) => (
                <Choice
                  key={value}
                  name="paymentMethod"
                  value={value}
                  label={label}
                  checked={paymentMethod === value}
                  onChange={setPaymentMethod}
                />
              ))}
            </div>
          </fieldset>
        </div>

        <aside aria-labelledby="order-title" className="frame h-fit bg-wine-900/70 p-6">
          <h2 id="order-title" className="display-caps text-2xl">
            Your order
          </h2>
          <ul className="mt-4 space-y-2 text-sm">
            {cart.items.map((i) => (
              <li key={i.menuItemId} className="flex justify-between gap-3">
                <span className="text-cream-200">
                  {i.quantity} × {i.name}
                </span>
                <span className="tabular-nums">{formatVND(i.price * i.quantity)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-2 border-t border-wine-700 pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-cream-400">Dishes</dt>
              <dd className="tabular-nums">{formatVND(cart.subtotal)}</dd>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-gold-200">
                <dt>{applied.code}</dt>
                <dd className="tabular-nums">−{formatVND(discount)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-cream-400">VAT {VAT_RATE * 100}%</dt>
              <dd className="tabular-nums">{formatVND(vat)}</dd>
            </div>
            <div className="flex justify-between border-t border-wine-700 pt-3 text-base">
              <dt className="text-cream-50">Total</dt>
              <dd className="font-semibold text-gold-300 tabular-nums">{formatVND(total)}</dd>
            </div>
          </dl>
          <Button type="submit" size="lg" loading={submitting} className="mt-6 w-full">
            Place order
          </Button>
          <Link
            to="/cart"
            className="mt-3 flex min-h-11 items-center justify-center text-sm text-cream-400 hover:text-gold-200"
          >
            Back to cart
          </Link>
        </aside>
      </form>
    </div>
  );
}
