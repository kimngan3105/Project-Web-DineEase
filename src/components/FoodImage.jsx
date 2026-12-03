// Background color by category for the default placeholder image (when a dish has no real image yet)
const TINTS = ['#e6efe9', '#f6e8d4', '#e2ebf3', '#f3e1dc', '#efe6f3', '#e4f0ee'];

/** Dish image. If imageUrl exists it shows the real image; otherwise it shows a plate drawing in the category color. */
export default function FoodImage({ item, className = '' }) {
  if (item.imageUrl) {
    return <img src={item.imageUrl} alt={item.name} loading="lazy" className={`object-cover ${className}`} />;
  }
  const tint = TINTS[((item.categoryId ?? 1) - 1) % TINTS.length];
  return (
    <div
      role="img"
      aria-label={`Illustration of ${item.name}`}
      className={`flex items-center justify-center ${className}`}
      style={{ background: tint }}
    >
      <svg
        viewBox="0 0 100 100"
        className="h-3/5 w-3/5 max-h-28 max-w-28 text-brand-700/70"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        aria-hidden="true"
      >
        <circle cx="50" cy="50" r="40" />
        <circle cx="50" cy="50" r="27" />
        <path d="M30 50c6-9 14-13 20-13s14 4 20 13" strokeLinecap="round" />
      </svg>
    </div>
  );
}
