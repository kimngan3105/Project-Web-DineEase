import { Plus } from 'lucide-react';
import { formatVND } from '../utils/orderStatus.js';

export default function MenuRow({ item, inCart = 0, onAdd, compact = false }) {
  const soldOut = !item.available;
  return (
    <li className={`group flex gap-4 py-4 ${soldOut ? 'opacity-55' : ''}`}>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline">
          <h3 className="text-lg font-medium text-cream-50 [font-family:var(--font-sans)] [font-stretch:100%]">
            {item.name}
          </h3>
          <span className="leader" aria-hidden="true" />
          <span className="whitespace-nowrap text-cream-50 tabular-nums">{formatVND(item.price)}</span>
        </div>
        {item.nameVi && (
          <p lang="vi" className="text-sm text-gold-500">
            {item.nameVi}
          </p>
        )}
        {!compact && item.description && <p className="mt-1 text-sm text-cream-400">{item.description}</p>}
        {soldOut && <p className="mt-1 text-sm font-medium text-danger-300">Sold out today</p>}
      </div>
      {onAdd && (
        <button
          type="button"
          onClick={() => onAdd(item)}
          disabled={soldOut}
          aria-label={`Add ${item.name} to cart`}
          className="relative mt-0.5 flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded border border-gold-500/50 text-gold-200 transition-colors hover:bg-gold-400 hover:text-night-950 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Plus size={18} aria-hidden="true" />
          {inCart > 0 && (
            <span className="absolute -top-2 -right-2 min-w-5 rounded-full bg-gold-400 px-1 text-center text-[0.7rem] leading-5 font-semibold text-night-950">
              {inCart}
            </span>
          )}
        </button>
      )}
    </li>
  );
}
