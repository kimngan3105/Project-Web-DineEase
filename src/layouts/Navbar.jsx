import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import LinkButton from '../components/LinkButton.jsx';
import Logo from '../components/Logo.jsx';
import { useToast } from '../components/Toast.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { visibleItems } from './navConfig.js';

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { user, logout } = useAuth();
  const { count } = useCart();
  const toast = useToast();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const items = visibleItems(user);
  const close = () => setOpen(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setOpen(false); // close the mobile menu when the page changes
  }, [pathname]);

  const overHero = pathname === '/' && !scrolled && !open;

  async function handleLogout() {
    close();
    await logout();
    toast.info('You have been logged out');
    navigate('/');
  }

  const base = 'relative flex min-h-11 items-center px-3 font-display text-lg font-semibold transition-colors';
  const idle = overHero ? 'text-white hover:text-brand-400' : 'text-ink-900 hover:text-brand-700';
  const active = overHero ? 'text-brand-400' : 'text-brand-700';
  const bar = <span aria-hidden="true" className="absolute left-3 top-0 h-[3px] w-5 bg-brand-500" />; // yellow bar of the active item

  const renderItem = (item) =>
    item.to.includes('#') ? (
      <Link key={item.to} to={item.to} className={`${base} ${idle}`}>
        {item.label}
      </Link>
    ) : (
      <NavLink
        key={item.to}
        to={item.to}
        end={item.to === '/'}
        className={({ isActive }) => `${base} ${isActive ? active : idle}`}
      >
        {({ isActive }) => (
          <>
            {isActive && bar}
            {item.label}
          </>
        )}
      </NavLink>
    );

  return (
    <header className={`sticky top-0 z-40 transition-colors ${overHero ? 'bg-transparent' : 'bg-white shadow-sm'}`}>
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-4 px-4">
        <Logo onClick={close} />

        <nav aria-label="Main navigation" className="hidden items-center gap-1 lg:flex">
          {items.map(renderItem)}
        </nav>

        <div className="flex items-center gap-1 sm:gap-2">
          <Link
            to="/menu"
            aria-label="Search dishes"
            className={`hidden h-11 w-11 items-center justify-center rounded-full sm:flex ${overHero ? 'text-white hover:bg-white/10' : 'text-ink-900 hover:bg-brand-50'}`}
          >
            <Icon name="search" className="h-6 w-6" />
          </Link>
          <Link
            to="/cart"
            aria-label={`Cart, ${count} items`}
            className={`relative flex h-11 w-11 items-center justify-center rounded-full ${overHero ? 'text-white hover:bg-white/10' : 'text-ink-900 hover:bg-brand-50'}`}
          >
            <Icon name="cart" className="h-6 w-6" />
            {count > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent-500 px-1 text-xs font-bold text-white">
                {count}
              </span>
            )}
          </Link>
          {/* Wrapped in a div to show/hide by screen size (the button's hidden class is overridden by its inline-flex class) */}
          <div className="hidden sm:block">
            <LinkButton to="/menu" arrow>
              Order Now
            </LinkButton>
          </div>
          <button
            type="button"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((v) => !v)}
            className={`flex h-11 w-11 items-center justify-center rounded-full lg:hidden ${overHero ? 'text-white hover:bg-white/10' : 'text-ink-900 hover:bg-brand-50'}`}
          >
            <Icon name={open ? 'close' : 'menu'} className="h-7 w-7" />
          </button>
        </div>
      </div>

      {open && (
        <nav
          id="mobile-menu"
          aria-label="Main navigation"
          className="border-t border-brand-100 bg-white px-4 py-3 lg:hidden"
        >
          <div className="flex flex-col gap-1">
            {items.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={close}
                className="flex min-h-11 items-center rounded-xl px-3 font-display text-lg font-semibold text-ink-900 hover:bg-brand-50"
              >
                {item.label}
              </Link>
            ))}
            {user ? (
              <>
                <Link
                  to="/profile"
                  onClick={close}
                  className="flex min-h-11 items-center rounded-xl px-3 font-display text-lg font-semibold text-ink-900 hover:bg-brand-50"
                >
                  My profile
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex min-h-11 items-center rounded-xl px-3 text-left font-display text-lg font-semibold text-danger-700 hover:bg-brand-50"
                >
                  Log out
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={close}
                  className="flex min-h-11 items-center rounded-xl px-3 font-display text-lg font-semibold text-ink-900 hover:bg-brand-50"
                >
                  Log in
                </Link>
                <Link
                  to="/register"
                  onClick={close}
                  className="flex min-h-11 items-center rounded-xl px-3 font-display text-lg font-semibold text-ink-900 hover:bg-brand-50"
                >
                  Sign up
                </Link>
              </>
            )}
            <div className="mt-2 sm:hidden">
              <LinkButton to="/menu" arrow onClick={close} className="w-full">
                Order Now
              </LinkButton>
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}
