import { Link } from 'react-router-dom';
import { useState } from 'react';
import Button from '../components/Button.jsx';
import Icon from '../components/Icon.jsx';
import Logo from '../components/Logo.jsx';
import { useToast } from '../components/Toast.jsx';
import { RESTAURANT } from '../config/restaurant.js';

export default function Footer() {
  const toast = useToast();
  const [email, setEmail] = useState('');

  function subscribe(event) {
    event.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      toast.error('Email format is invalid, for example name@gmail.com');
      return;
    }
    toast.success('Thank you for subscribing!');
    setEmail('');
  }

  const heading =
    'font-display text-2xl font-bold text-white after:mt-2 after:block after:h-[3px] after:w-8 after:bg-brand-500';
  const link = 'text-white/90 hover:text-brand-400';

  return (
    <footer id="contact" className="scroll-mt-24 bg-dark-700 text-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 md:grid-cols-2 lg:grid-cols-[1.4fr_0.8fr_1fr_1fr]">
        <div>
          <Logo light />
          <p className="mt-5 max-w-sm leading-relaxed text-white/90">{RESTAURANT.tagline}.</p>
          <p className="mt-6 font-semibold">Subscribe to our newsletter</p>
          <form
            onSubmit={subscribe}
            noValidate
            className="mt-3 flex max-w-md items-center rounded-full bg-white p-1.5 pl-5"
          >
            <label htmlFor="newsletter" className="sr-only">
              Newsletter email
            </label>
            <Icon name="mail" className="h-5 w-5 shrink-0 text-brand-500" />
            <input
              id="newsletter"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Your email"
              className="min-w-0 flex-1 bg-transparent px-3 text-ink-900 placeholder:text-ink-500 focus:outline-none"
            />
            <Button type="submit" className="shrink-0">
              Subscribe <Icon name="send" className="h-4 w-4" />
            </Button>
          </form>
        </div>

        <div>
          <h2 className={heading}>Quick links</h2>
          <ul className="mt-6 space-y-3">
            <li>
              <Link to="/#about" className={link}>
                About us
              </Link>
            </li>
            <li>
              <Link to="/menu" className={link}>
                Menu
              </Link>
            </li>
            <li>
              <Link to="/my-orders" className={link}>
                My orders
              </Link>
            </li>
            <li>
              <Link to="/profile" className={link}>
                Profile
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h2 className={heading}>Opening hours</h2>
          <ul className="mt-6 space-y-3 rounded-2xl bg-dark-800 p-5">
            {RESTAURANT.hours.map((h) => (
              <li
                key={h.days}
                className="flex flex-wrap justify-between gap-x-4 border-b border-dotted border-white/30 pb-3 last:border-0 last:pb-0"
              >
                <span>{h.days}</span>
                <span className="font-semibold">{h.time}</span>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className={heading}>Contact information</h2>
          <ul className="mt-6 space-y-5">
            {[
              { icon: 'pin', label: 'Address', value: RESTAURANT.address },
              {
                icon: 'phone',
                label: 'Call us',
                value: RESTAURANT.phone,
                href: `tel:${RESTAURANT.phone.replace(/\s/g, '')}`,
              },
              { icon: 'mail', label: 'Email', value: RESTAURANT.email, href: `mailto:${RESTAURANT.email}` },
            ].map((c) => (
              <li key={c.label} className="flex items-start gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-500 text-on-brand">
                  <Icon name={c.icon} />
                </span>
                <div>
                  <p className="font-semibold">{c.label}</p>
                  {c.href ? (
                    <a href={c.href} className={link}>
                      {c.value}
                    </a>
                  ) : (
                    <p className="text-white/90">{c.value}</p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4">
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-dashed border-white/25 py-6">
          <p className="text-white/90">
            © {new Date().getFullYear()} <span className="font-semibold text-brand-500">{RESTAURANT.name}</span>. Web
            Application Development course project.
          </p>
          <ul className="flex gap-3">
            {RESTAURANT.socials.map((s) => (
              <li key={s.name}>
                <a
                  href={s.href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={s.name}
                  className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-brand-600 hover:bg-brand-500 hover:text-on-brand"
                >
                  <Icon name={s.icon} />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
