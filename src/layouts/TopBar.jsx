import { Link, useNavigate } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import { useToast } from '../components/Toast.jsx';
import { RESTAURANT } from '../config/restaurant.js';
import { useAuth } from '../context/AuthContext.jsx';

/**left: email, phone, opening hours; right: Log in (or name + Log out) and social media.
 * Only shown on medium screens and larger (on phones these items are inside the hamburger menu).
 */
export default function TopBar() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    toast.info('You have been logged out');
    navigate('/');
  }

  const item = 'flex items-center gap-2';
  return (
    <div className="hidden border-b border-dashed border-white/20 bg-dark-900 text-sm text-white md:block">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-2.5">
        <ul className="flex flex-wrap items-center gap-x-6 gap-y-1">
          <li className={item}>
            <Icon name="mail" className="h-4 w-4 text-brand-500" />
            <a href={`mailto:${RESTAURANT.email}`} className="hover:text-brand-400">
              {RESTAURANT.email}
            </a>
          </li>
          <li className={item}>
            <Icon name="phone" className="h-4 w-4 text-brand-500" />
            <a href={`tel:${RESTAURANT.phone.replace(/\s/g, '')}`} className="hover:text-brand-400">
              {RESTAURANT.phone}
            </a>
          </li>
          <li className={item}>
            <Icon name="clock" className="h-4 w-4 text-brand-500" />
            <span>
              {RESTAURANT.hours[0].days}: {RESTAURANT.hours[0].time}
            </span>
          </li>
        </ul>
        <ul className="flex flex-wrap items-center gap-x-5 gap-y-1">
          {user ? (
            <>
              <li>
                <Link to="/profile" className={`${item} hover:text-brand-400`}>
                  <Icon name="user" className="h-4 w-4 text-brand-500" />
                  {user.fullName || user.email}
                </Link>
              </li>
              <li>
                <button type="button" onClick={handleLogout} className="hover:text-brand-400">
                  Log out
                </button>
              </li>
            </>
          ) : (
            <>
              <li>
                <Link to="/login" className={`${item} hover:text-brand-400`}>
                  <Icon name="user" className="h-4 w-4 text-brand-500" />
                  Log in
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-brand-400">
                  Sign up
                </Link>
              </li>
            </>
          )}
          <li className="flex items-center gap-3">
            <span>Follow us:</span>
            {RESTAURANT.socials.map((s) => (
              <a
                key={s.name}
                href={s.href}
                target="_blank"
                rel="noreferrer"
                aria-label={s.name}
                className="hover:text-brand-400"
              >
                <Icon name={s.icon} className="h-4 w-4" />
              </a>
            ))}
          </li>
        </ul>
      </div>
    </div>
  );
}
