import { Link } from 'react-router-dom';
import { RESTAURANT } from '../config/restaurant.js';

/**
 * Logo design: a yellow circle with a fork and knife, with the restaurant name in yellow next to it.
 * To use a real logo: replace the <svg> with <img src="/images/logo.png" alt="..." />.
 */
export default function Logo({ onClick, light = false }) {
  return (
    <Link to="/" onClick={onClick} className="flex items-center gap-2" aria-label={`${RESTAURANT.name}, back to home`}>
      <svg viewBox="0 0 48 48" className="h-11 w-11" aria-hidden="true">
        <circle cx="24" cy="24" r="22" fill="var(--color-brand-500)" />
        <g stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M16 12v9a3 3 0 0 0 3 3h0v12M13 12v7M19 12v7" />
          <path d="M33 12c-3 2-5 6-5 11h5v13" />
        </g>
      </svg>
      <span
        className={`font-display text-3xl font-extrabold tracking-tight ${light ? 'text-white' : 'text-brand-500'}`}
      >
        {RESTAURANT.shortName}
      </span>
    </Link>
  );
}
