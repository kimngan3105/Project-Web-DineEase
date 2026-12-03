import { formatVND } from '../utils/orderStatus.js';
import Button from './Button.jsx';
import FoodImage from './FoodImage.jsx';

/**
 * ROUND dish image at the top left, deep yellow PRICE at the top right
 * slightly tilted yellow patch sits behind the card and shows at the bottom right (the <span aria-hidden> below)
 * large rounded corners (36px)
 * the template has a star rating row; it is removed here because the system has no rating data, replaced by "Details" and "Add" buttons
 */
export default function FoodCard({ item, onOpen, onAdd }) {
  return (
    <article className="relative isolate">
      {/* Tilted yellow patch behind the card */}
      <span
        aria-hidden="true"
        className="absolute -bottom-3 -right-2 left-10 top-24 -z-10 rotate-[1.5deg] rounded-br-[44px] bg-brand-500"
      />
      <div
        className={`flex h-full flex-col rounded-[36px] bg-white p-5 shadow-sm ${item.available ? '' : 'opacity-75'}`}
      >
        <div className="flex items-start justify-between gap-3">
          <button
            type="button"
            onClick={() => onOpen(item)}
            aria-label={`View details of ${item.name}`}
            className="relative shrink-0 rounded-full"
          >
            <FoodImage item={item} className="h-28 w-28 rounded-full" />
          </button>
          <p className="pt-3 font-display text-2xl font-extrabold text-brand-600">{formatVND(item.price)}</p>
        </div>
        <div className="mt-4">
          <h3 className="text-xl font-bold leading-snug">{item.name}</h3>
          <p className="text-sm font-medium text-brand-700">{item.categoryName}</p>
        </div>
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-ink-500">{item.description}</p>
        {!item.available && <p className="mt-2 text-sm font-semibold text-danger-700">Currently sold out</p>}
        <div className="mt-auto flex items-center justify-between gap-2 pt-4">
          <button
            type="button"
            onClick={() => onOpen(item)}
            className="min-h-11 px-1 text-sm font-semibold text-ink-900 underline-offset-4 hover:underline"
          >
            Details
          </button>
          <Button
            className="px-4"
            disabled={!item.available}
            onClick={() => onAdd(item)}
            aria-label={`Add ${item.name} to cart`}
          >
            Add
          </Button>
        </div>
      </div>
    </article>
  );
}
