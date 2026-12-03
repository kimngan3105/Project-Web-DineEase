/** Quantity increase/decrease buttons. Limited to 1..max (the backend also limits to 50 per dish). */
export default function QuantityStepper({
  value,
  onChange,
  max = 50,
  label = "Quantity",
}) {
  const btn =
    "flex h-11 w-11 items-center justify-center rounded-lg border border-stone-300 bg-white text-lg font-semibold hover:bg-stone-50 disabled:opacity-40";
  return (
    <div
      className="inline-flex items-center gap-2"
      role="group"
      aria-label={label}
    >
      <button
        type="button"
        className={btn}
        aria-label="Decrease by one"
        onClick={() => onChange(value - 1)}
        disabled={value <= 1}
      >
        −
      </button>
      <span
        className="w-8 text-center font-semibold tabular-nums"
        aria-live="polite"
      >
        {value}
      </span>
      <button
        type="button"
        className={btn}
        aria-label="Increase by one"
        onClick={() => onChange(value + 1)}
        disabled={value >= max}
      >
        +
      </button>
    </div>
  );
}
