import { UtensilsCrossed } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Logo({ to = '/', subtitle = 'Bistro' }) {
  return (
    <Link to={to} className="group inline-flex items-center gap-2.5 text-gold-300" aria-label="DineEase home">
      <UtensilsCrossed size={22} strokeWidth={1.5} aria-hidden="true" />
      <span className="leading-none">
        <span className="display-caps block text-[1.35rem] tracking-[0.08em]">DineEase</span>
        <span className="display-caps block text-[0.7rem] tracking-[0.35em] text-gold-500">{subtitle}</span>
      </span>
    </Link>
  );
}
