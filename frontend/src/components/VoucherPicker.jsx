import { useCallback, useEffect, useState } from 'react';
import { listVouchers, validateVoucher } from '../api/endpoints.js';
import { useVoucher } from '../context/VoucherContext.jsx';
import { useAsync } from '../hooks/useAsync.js';
import { formatVND } from '../utils/orderStatus.js';
import { voucherBadge } from '../utils/voucher.js';
import Button from './Button.jsx';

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
        setError('Enter a promo code');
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

  useEffect(() => {
    if (saved.code) apply(saved.code);
  }, [subtotal, orderType]);

  function removeCode() {
    saved.clear();
    setInput('');
    setError('');
    onChange(null);
  }

  const suggestions = (available.data || []).filter((v) => v.status === 'ACTIVE');
  const message = serverError || error;

  return (
    <section aria-labelledby="voucher-title" className="space-y-3">
      <h2 id="voucher-title" className="text-sm font-medium text-cream-50">
        Promo code
      </h2>
      {applied ? (
        <div className="flex items-center justify-between gap-3 rounded border border-gold-500/50 bg-wine-900 px-4 py-3">
          <div>
            <p className="font-semibold tracking-wide text-gold-200">{applied.code}</p>
            <p className="text-sm text-cream-400">
              {applied.title}, saves {formatVND(applied.discount)}
            </p>
          </div>
          <button
            type="button"
            onClick={removeCode}
            className="min-h-11 cursor-pointer px-2 text-sm font-medium text-danger-300 hover:underline"
          >
            Remove
          </button>
        </div>
      ) : (
        <div className="flex gap-2">
          <label htmlFor="voucher-code" className="sr-only">
            Promo code
          </label>
          <input
            id="voucher-code"
            value={input}
            onChange={(e) => setInput(e.target.value.toUpperCase())}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                apply(input);
              }
            }}
            placeholder="LUNCH15"
            autoComplete="off"
            className="field flex-1 uppercase"
            aria-invalid={Boolean(message)}
            aria-describedby={message ? 'voucher-error' : undefined}
          />
          <Button variant="secondary" loading={applying} onClick={() => apply(input)}>
            Apply
          </Button>
        </div>
      )}
      {message && (
        <p id="voucher-error" role="alert" className="text-sm text-danger-300">
          {message}
        </p>
      )}
      {!applied && suggestions.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label="Codes you can use now">
          {suggestions.map((v) => (
            <li key={v.code}>
              <button
                type="button"
                onClick={() => {
                  setInput(v.code);
                  apply(v.code);
                }}
                className="min-h-9 cursor-pointer rounded border border-night-600 px-3 text-xs font-semibold tracking-wide text-cream-200 hover:border-gold-500 hover:text-gold-200"
              >
                {v.code} · {voucherBadge(v)}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
