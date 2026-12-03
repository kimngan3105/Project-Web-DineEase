import { useCallback, useEffect, useState } from 'react';
import { listVouchers, validateVoucher } from '../api/endpoints.js';
import { useVoucher } from '../context/VoucherContext.jsx';
import { useAsync } from '../hooks/useAsync.js';
import { formatVND } from '../utils/orderStatus.js';
import { voucherBadge } from '../utils/voucher.js';
import Button from './Button.jsx';
import { inputClass } from './Field.jsx';

/**
 *"Promo code" box on the Checkout page.
 *  - The customer enters a code and presses "Apply", or presses one of the suggested codes below.
 *  - A code the customer selected on the home page ("Use Now" button) is APPLIED AUTOMATICALLY when entering this page.
 *  - Whenever the dining type or the dish subtotal changes, the code is re-validated (because code conditions depend on both).
 *  - The UI does NOT decide validity itself: it always asks the /vouchers/validate API and displays the result.
 * Props: subtotal, orderType (inputs for validation); applied ({code,title,discount} or null); onChange(applied); serverError (code error when submitting the order).
 */
export default function VoucherPicker({ subtotal, orderType, applied, onChange, serverError }) {
  const saved = useVoucher();
  const [input, setInput] = useState(saved.code);
  const [error, setError] = useState('');
  const [applying, setApplying] = useState(false);
  const available = useAsync(() => listVouchers(), []);

  const apply = useCallback(
    async (code) => {
      const clean = code.trim();
      if (!clean) {
        setError('Please enter a promo code');
        return;
      }
      setApplying(true);
      setError('');
      try {
        const result = await validateVoucher({ code: clean, subtotal, orderType });
        onChange(result);
        saved.setCode(result.code);
        setInput(result.code);
      } catch (err) {
        onChange(null);
        setError(err.message);
      } finally {
        setApplying(false);
      }
    },
    [subtotal, orderType, onChange, saved],
  );

  // Automatically apply the saved code when entering the page, and re-validate when the dining type or subtotal changes
  useEffect(() => {
    if (saved.code) apply(saved.code);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subtotal, orderType]);

  function remove() {
    saved.clear();
    setInput('');
    setError('');
    onChange(null);
  }

  const suggestions = (available.data || []).filter((v) => v.status === 'ACTIVE');
  const message = serverError || error;

  return (
    <section aria-labelledby="voucher-title" className="space-y-3 rounded-2xl border border-stone-200 bg-white p-5">
      <h2 id="voucher-title" className="font-display text-lg font-semibold">
        Promo code
      </h2>

      {applied ? (
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-brand-100 p-4">
          <div>
            <p className="font-display text-lg font-bold text-ink-900">{applied.code}</p>
            <p className="text-sm text-ink-700">
              {applied.title}: discount <strong>{formatVND(applied.discount)}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={remove}
            className="min-h-11 px-2 text-sm font-semibold text-danger-700 hover:underline"
          >
            Remove code
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-3 sm:flex-row">
          <label htmlFor="voucher-code" className="sr-only">
            Enter promo code
          </label>
          <input
            id="voucher-code"
            value={input}
            onChange={(e) => setInput(e.target.value.toUpperCase())}
            // Pressing Enter in this field only applies the code, it does NOT submit the whole order
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                apply(input);
              }
            }}
            placeholder="Enter a code, e.g. LUNCH20"
            autoComplete="off"
            className={`${inputClass(Boolean(message))} sm:flex-1`}
            aria-invalid={Boolean(message)}
            aria-describedby={message ? 'voucher-error' : undefined}
          />
          <Button variant="secondary" loading={applying} onClick={() => apply(input)}>
            Apply
          </Button>
        </div>
      )}

      {message && (
        <p id="voucher-error" role="alert" className="text-sm text-danger-700">
          {message}
        </p>
      )}

      {suggestions.length > 0 && (
        <div>
          <p className="text-sm text-ink-500">Codes for you:</p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {suggestions.map((v) => (
              <li key={v.code}>
                <button
                  type="button"
                  onClick={() => {
                    setInput(v.code);
                    apply(v.code);
                  }}
                  aria-pressed={applied?.code === v.code}
                  className={`min-h-11 rounded-full border px-4 text-sm font-semibold transition-colors ${
                    applied?.code === v.code
                      ? 'border-brand-500 bg-brand-500 text-on-brand'
                      : 'border-brand-200 bg-white text-ink-900 hover:bg-brand-50'
                  }`}
                >
                  {v.code} <span className="font-normal">({voucherBadge(v)})</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
