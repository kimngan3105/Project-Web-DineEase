import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import Footer from './Footer.jsx';
import Navbar from './Navbar.jsx';
import TopBar from './TopBar.jsx';

/**When the page changes, scroll to the top; if the URL has a #section (for example /#about), scroll to that section. */
function ScrollManager() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const timer = setTimeout(
        () => document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' }),
        80,
      );
      return () => clearTimeout(timer);
    }
    window.scrollTo(0, 0);
    return undefined;
  }, [pathname, hash]);
  return null;
}

/** Round yellow button at the bottom right to go back to the top of the page. */
function ScrollTopButton() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 400);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  if (!show) return null;
  return (
    <button
      type="button"
      aria-label="Back to top"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      className="fixed bottom-6 right-6 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-brand-500 text-on-brand shadow-lg hover:bg-brand-600"
    >
      <Icon name="arrowUp" className="h-6 w-6" />
    </button>
  );
}

/**
 * Shared frame of every page: top bar, navigation bar, content (Outlet), footer.
 * on other pages the content stays inside a container with a max width of 6xl like the original.
 */
export default function MainLayout() {
  const { pathname } = useLocation();
  const isHome = pathname === '/';
  return (
    <div className="flex min-h-screen flex-col">
      <ScrollManager />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2"
      >
        Skip navigation
      </a>
      <TopBar />
      <Navbar />
      <main id="main" className={isHome ? 'flex-1' : 'mx-auto w-full max-w-6xl flex-1 px-4 py-10'}>
        <Outlet />
      </main>
      <Footer />
      <ScrollTopButton />
    </div>
  );
}
