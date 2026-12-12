import { Search } from 'lucide-react';

export function FilterBar({ children, onReset }) {
  return (
    <div className="mb-5 flex flex-wrap items-end gap-3">
      {children}
      {onReset && (
        <button
          type="button"
          onClick={onReset}
          className="min-h-11 cursor-pointer px-2 text-sm text-cream-400 hover:text-gold-200"
        >
          Clear filters
        </button>
      )}
    </div>
  );
}

export function SearchFilter({ value, onChange, label = 'Search', placeholder }) {
  return (
    <label className="block min-w-56 flex-1">
      <span className="mb-1.5 block text-xs text-cream-400">{label}</span>
      <span className="relative block">
        <Search
          size={15}
          className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-cream-500"
          aria-hidden="true"
        />
        <input
          type="search"
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="field !pl-9"
        />
      </span>
    </label>
  );
}

export function SelectFilter({ label, value, onChange, options, all = 'All' }) {
  return (
    <label className="block w-44">
      <span className="mb-1.5 block text-xs text-cream-400">{label}</span>
      <select value={value || ''} onChange={(e) => onChange(e.target.value)} className="field">
        <option value="">{all}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function DateFilter({ label, value, onChange }) {
  return (
    <label className="block w-40">
      <span className="mb-1.5 block text-xs text-cream-400">{label}</span>
      <input type="date" value={value || ''} onChange={(e) => onChange(e.target.value)} className="field" />
    </label>
  );
}

export const toOptions = (map) => Object.entries(map).map(([value, label]) => ({ value, label }));
