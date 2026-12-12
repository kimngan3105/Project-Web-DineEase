import { ExternalLink, LogOut, Menu, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import Logo from '../components/Logo.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { usePageSlide } from '../hooks/usePageSlide.js';
import { MockBanner } from './MainLayout.jsx';
import { ROLE_LABEL, STAFF_NAV } from './navConfig.js';

function SideNav({ items }) {
  return (
    <ul className="space-y-0.5">
      {items.map(({ to, label, icon: Icon, end }) => (
        <li key={to}>
          <NavLink
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex min-h-10 items-center gap-3 rounded px-3 text-sm transition-colors ${isActive ? 'bg-wine-800 text-gold-200' : 'text-cream-400 hover:bg-night-800 hover:text-cream-50'}`
            }
          >
            <Icon size={17} strokeWidth={1.6} aria-hidden="true" />
            {label}
          </NavLink>
        </li>
      ))}
    </ul>
  );
}

export default function StaffLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const items = STAFF_NAV.filter((i) => i.roles.includes(user.role));
  const slide = usePageSlide(pathname, (path) => STAFF_NAV.findIndex((i) => i.to === path));

  useEffect(() => setOpen(false), [pathname]);

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  const footer = (
    <div className="space-y-3 border-t border-night-700 pt-4">
      <div>
        <p className="truncate text-sm text-cream-50">{user.fullName}</p>
        <p className="text-xs text-gold-500">{ROLE_LABEL[user.role]}</p>
      </div>
      <div className="flex gap-1">
        <Link
          to="/"
          className="flex min-h-9 flex-1 items-center justify-center gap-2 rounded text-xs text-cream-400 hover:bg-night-800 hover:text-cream-50"
        >
          <ExternalLink size={14} aria-hidden="true" /> Guest site
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="flex min-h-9 flex-1 cursor-pointer items-center justify-center gap-2 rounded text-xs text-cream-400 hover:bg-night-800 hover:text-cream-50"
        >
          <LogOut size={14} aria-hidden="true" /> Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen">
      <MockBanner />
      <div className="flex">
        <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col justify-between border-r border-night-700 bg-night-900 px-4 py-5 lg:flex">
          <div>
            <div className="px-2 pb-6">
              <Logo to={items[0]?.to || '/staff'} subtitle="Staff" />
            </div>
            <nav aria-label="Staff">
              <SideNav items={items} />
            </nav>
          </div>
          {footer}
        </aside>

        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-night-700 bg-night-950/95 px-4 backdrop-blur lg:hidden">
            <Logo to={items[0]?.to || '/staff'} subtitle="Staff" />
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-label={open ? 'Close menu' : 'Open menu'}
              className="flex h-11 w-11 cursor-pointer items-center justify-center rounded text-cream-200 hover:bg-night-800"
            >
              {open ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
            </button>
          </header>
          {open && (
            <nav aria-label="Staff" className="border-b border-night-700 bg-night-900 px-4 py-4 lg:hidden">
              <SideNav items={items} />
              <div className="mt-4">{footer}</div>
            </nav>
          )}
          <main id="main" className="overflow-x-clip">
            <div key={pathname} className={`mx-auto max-w-7xl px-5 py-8 lg:px-10 lg:py-10 ${slide}`}>
              <Outlet />
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
