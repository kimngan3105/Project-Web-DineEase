import { Link } from 'react-router-dom';
import Logo from '../components/Logo.jsx';
import { RESTAURANT } from '../config/restaurant.js';

export default function Footer() {
  return (
    <footer className="mt-24 border-t border-night-700 bg-night-900">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-3">
          <Logo />
          <p className="max-w-xs text-sm text-cream-400">
            Vietnamese home cooking, ordered from your table or ahead for pickup.
          </p>
        </div>
        <div>
          <h2 className="mb-3 text-sm font-medium text-gold-300 [font-family:var(--font-sans)]">Opening hours</h2>
          <dl className="space-y-2 text-sm">
            {RESTAURANT.hours.map((h) => (
              <div key={h.days}>
                <dt className="text-cream-400">{h.days}</dt>
                <dd className="text-cream-50 tabular-nums">{h.time}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div>
          <h2 className="mb-3 text-sm font-medium text-gold-300 [font-family:var(--font-sans)]">Find us</h2>
          <address className="space-y-2 text-sm not-italic">
            <p className="text-cream-200">{RESTAURANT.address}</p>
            <p>
              <a href={`tel:${RESTAURANT.phone.replaceAll(' ', '')}`} className="text-cream-50 hover:text-gold-200">
                {RESTAURANT.phone}
              </a>
            </p>
            <p>
              <a href={`mailto:${RESTAURANT.email}`} className="text-cream-50 hover:text-gold-200">
                {RESTAURANT.email}
              </a>
            </p>
          </address>
        </div>
        <div>
          <h2 className="mb-3 text-sm font-medium text-gold-300 [font-family:var(--font-sans)]">Order</h2>
          <ul className="space-y-2 text-sm">
            <li>
              <Link to="/menu" className="text-cream-200 hover:text-gold-200">
                Full menu
              </Link>
            </li>
            <li>
              <Link to="/cart" className="text-cream-200 hover:text-gold-200">
                Your cart
              </Link>
            </li>
            <li>
              <Link to="/my-orders" className="text-cream-200 hover:text-gold-200">
                Track an order
              </Link>
            </li>
          </ul>
        </div>
      </div>
      <p className="border-t border-night-800 py-5 text-center text-xs text-cream-500">© 2026 {RESTAURANT.name}</p>
    </footer>
  );
}
