import { LogOut, Menu, ShoppingBag, User, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import Logo from '../components/Logo.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { PUBLIC_NAV, STAFF_HOME } from './navConfig.js';

function linkClass({ isActive }) {
  return `px-1 py-2 text-sm tracking-wide transition-colors ${isActive ? 'text-gold-300' : 'text-cream-200 hover:text-gold-200'}`;
}

export default function Navbar() {
  const { user, logout, isStaff } = useAuth();
  const { count } = useCart();
  const [open, setOpen] = useState(false);
  const { pathname, hash } = useLocation();
  const navigate = useNavigate();

  useEffect(() => setOpen(false), [pathname, hash]);

  async function handleLogout() {
    await logout();
    navigate('/');
  }

  const links = [...PUBLIC_NAV, ...(user?.role === 'CUSTOMER' ? [{ to: '/my-orders', label: 'My orders' }] : [])];

  return (
    <header className="sticky top-0 z-40 border-b border-night-700 bg-night-950/95 backdrop-blur">
      <div className="mx-auto flex h-[4.25rem] max-w-6xl items-center justify-between gap-6 px-5">
        <Logo />
        <nav aria-label="Main" className="hidden items-center gap-7 md:flex">
          {links.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={
                item.to.includes('#') ? () => linkClass({ isActive: `${pathname}${hash}` === item.to }) : linkClass
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="flex items-center gap-1">
          {!isStaff && (
            <Link
              to="/cart"
              className="relative flex h-11 w-11 items-center justify-center rounded text-cream-200 hover:bg-night-800 hover:text-gold-200"
              aria-label={`Cart, ${count} ${count === 1 ? 'dish' : 'dishes'}`}
            >
              <ShoppingBag size={20} strokeWidth={1.6} aria-hidden="true" />
              {count > 0 && (
                <span className="absolute top-1.5 right-1 min-w-5 rounded-full bg-gold-400 px-1 text-center text-[0.7rem] leading-5 font-semibold text-night-950">
                  {count}
                </span>
              )}
            </Link>
          )}
          {user ? (
            <div className="hidden items-center gap-1 md:flex">
              {isStaff ? (
                <Link
                  to={STAFF_HOME[user.role]}
                  className="rounded px-3 py-2 text-sm font-medium text-gold-200 hover:bg-night-800"
                >
                  Staff area
                </Link>
              ) : (
                <Link
                  to="/profile"
                  className="flex h-11 items-center gap-2 rounded px-3 text-sm text-cream-200 hover:bg-night-800 hover:text-gold-200"
                >
                  <User size={18} strokeWidth={1.6} aria-hidden="true" />
                  {user.fullName?.split(' ').slice(-1)[0]}
                </Link>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="flex h-11 w-11 cursor-pointer items-center justify-center rounded text-cream-400 hover:bg-night-800 hover:text-cream-50"
                aria-label="Sign out"
              >
                <LogOut size={18} strokeWidth={1.6} aria-hidden="true" />
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              className="hidden rounded border border-gold-500/60 px-4 py-2 text-sm font-medium text-gold-200 hover:bg-night-800 md:inline-flex"
            >
              Sign in
            </Link>
          )}
          <button
            type="button"
            className="flex h-11 w-11 cursor-pointer items-center justify-center rounded text-cream-200 hover:bg-night-800 md:hidden"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
          </button>
        </div>
      </div>
      {open && (
        <nav aria-label="Mobile" className="border-t border-night-700 px-5 pt-2 pb-5 md:hidden">
          <ul className="flex flex-col">
            {links.map((item) => (
              <li key={item.to}>
                <Link to={item.to} className="block border-b border-night-800 py-3 text-cream-200">
                  {item.label}
                </Link>
              </li>
            ))}
            {user && isStaff && (
              <li>
                <Link to={STAFF_HOME[user.role]} className="block border-b border-night-800 py-3 text-gold-200">
                  Staff area
                </Link>
              </li>
            )}
            {user && !isStaff && (
              <li>
                <Link to="/profile" className="block border-b border-night-800 py-3 text-cream-200">
                  Profile
                </Link>
              </li>
            )}
            <li>
              {user ? (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full cursor-pointer py-3 text-left text-cream-400"
                >
                  Sign out
                </button>
              ) : (
                <Link to="/login" className="block py-3 text-gold-200">
                  Sign in
                </Link>
              )}
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
