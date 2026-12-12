import { ChevronLeft, ChevronRight } from 'lucide-react';

const SIZES = [10, 20, 50, 100];

export default function Pagination({ page, totalPages, totalElements, size, onPage, onSize }) {
  const btn =
    'flex h-9 w-9 cursor-pointer items-center justify-center rounded border border-night-600 text-cream-200 hover:border-gold-500 disabled:cursor-not-allowed disabled:opacity-40';
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 pt-4 text-sm text-cream-400">
      <p>
        {totalElements} {totalElements === 1 ? 'result' : 'results'}
      </p>
      <div className="flex items-center gap-3">
        {onSize && (
          <label className="flex items-center gap-2">
            Rows
            <select
              value={size}
              onChange={(e) => onSize(Number(e.target.value))}
              className="field !min-h-9 !w-auto !py-1"
            >
              {SIZES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
        )}
        <button
          type="button"
          className={btn}
          onClick={() => onPage(page - 1)}
          disabled={page <= 0}
          aria-label="Previous page"
        >
          <ChevronLeft size={16} aria-hidden="true" />
        </button>
        <span className="tabular-nums text-cream-200">
          {page + 1} / {totalPages}
        </span>
        <button
          type="button"
          className={btn}
          onClick={() => onPage(page + 1)}
          disabled={page + 1 >= totalPages}
          aria-label="Next page"
        >
          <ChevronRight size={16} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
