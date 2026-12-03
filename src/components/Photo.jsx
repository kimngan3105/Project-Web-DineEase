import Icon from './Icon.jsx';

/**
 * An image, or a color block placeholder when there is no real image (extracted from HomePage so the voucher card can reuse it).
 * icon: 'plate' (plate drawing, default) or an icon name from Icon.jsx, for example 'ticket' for vouchers.
 */
export default function Photo({ src, alt, className = '', icon = 'plate' }) {
  if (src) return <img src={src} alt={alt} loading="lazy" className={`object-cover ${className}`} />;
  return (
    <div role="img" aria-label={alt} className={`flex items-center justify-center bg-brand-100 ${className}`}>
      {icon === 'plate' ? (
        <svg
          viewBox="0 0 100 100"
          className="h-1/3 w-1/3 text-brand-500"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          aria-hidden="true"
        >
          <circle cx="50" cy="50" r="40" />
          <circle cx="50" cy="50" r="27" />
          <path d="M30 50c6-9 14-13 20-13s14 4 20 13" strokeLinecap="round" />
        </svg>
      ) : (
        <Icon name={icon} className="h-1/3 w-1/3 text-brand-500" />
      )}
    </div>
  );
}
