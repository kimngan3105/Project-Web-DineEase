import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { USE_MOCK } from '../api/client.js';
import Footer from './Footer.jsx';
import { usePageSlide } from '../hooks/usePageSlide.js';
import Navbar from './Navbar.jsx';

function ScrollManager() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) {
      window.scrollTo(0, 0);
      return undefined;
    }
    let tries = 0;
    let found = false;
    let lastHeight = 0;
    const stop = () => clearInterval(timer);
    const timer = setInterval(() => {
      tries += 1;
      const target = document.getElementById(hash.slice(1));
      const height = document.documentElement.scrollHeight;
      if (target && !found) {
        found = true;
        target.scrollIntoView({ behavior: 'smooth' });
      } else if (target && height !== lastHeight) {
        target.scrollIntoView();
      }
      lastHeight = height;
      if (tries > 40) stop();
    }, 50);
    window.addEventListener('wheel', stop, { once: true });
    window.addEventListener('touchstart', stop, { once: true });
    return () => {
      stop();
      window.removeEventListener('wheel', stop);
      window.removeEventListener('touchstart', stop);
    };
  }, [pathname, hash]);
  return null;
}

export function MockBanner() {
  if (!USE_MOCK) return null;
  return (
    <p className="bg-wine-800 py-1.5 text-center text-xs text-gold-200">
      Demo mode: sample data, nothing is saved to the server.
    </p>
  );
}

const PAGE_ORDER = ['/', '/menu', '/cart', '/checkout', '/orders', '/my-orders', '/profile', '/login', '/register'];

function pageRank(path) {
  const index = PAGE_ORDER.findIndex((p) => p !== '/' && path.startsWith(p));
  return path === '/' ? 0 : index === -1 ? PAGE_ORDER.length : index;
}

export default function MainLayout() {
  const { pathname } = useLocation();
  const slide = usePageSlide(pathname, pageRank);
  const wide = pathname === '/';
  return (
    <div className="flex min-h-screen flex-col">
      <ScrollManager />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded focus:bg-gold-400 focus:px-3 focus:py-2 focus:text-night-950"
      >
        Skip to content
      </a>
      <MockBanner />
      <Navbar />
      <main id="main" className="flex-1 overflow-x-clip">
        <div key={pathname} className={`${slide} ${wide ? '' : 'mx-auto w-full max-w-6xl px-5 py-12'}`}>
          <Outlet />
        </div>
      </main>
      <Footer />
    </div>
  );
}
