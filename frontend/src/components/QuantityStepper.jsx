import { Minus, Plus } from 'lucide-react';

export default function QuantityStepper({ value, onChange, max = 50, label = 'Quantity', min = 1 }) {
  const btn =
    'flex h-10 w-10 cursor-pointer items-center justify-center rounded text-gold-200 hover:bg-night-700 disabled:cursor-not-allowed disabled:opacity-40';
  return (
    <div className="inline-flex items-center rounded border border-night-600" role="group" aria-label={label}>
      <button
        type="button"
        className={btn}
        aria-label="One less"
        onClick={() => onChange(value - 1)}
        disabled={value <= min}
      >
        <Minus size={16} aria-hidden="true" />
      </button>
      <span className="w-8 text-center font-semibold text-cream-50 tabular-nums" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        className={btn}
        aria-label="One more"
        onClick={() => onChange(value + 1)}
        disabled={value >= max}
      >
        <Plus size={16} aria-hidden="true" />
      </button>
    </div>
  );
}
