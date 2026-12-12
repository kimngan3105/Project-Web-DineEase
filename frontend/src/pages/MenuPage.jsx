import { Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { listCategories, listMenu } from '../api/endpoints.js';
import EmptyState, { ErrorState } from '../components/EmptyState.jsx';
import MenuRow from '../components/MenuRow.jsx';
import PageHeader from '../components/PageHeader.jsx';
import { PageSpinner } from '../components/Spinner.jsx';
import { useToast } from '../components/Toast.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useAsync } from '../hooks/useAsync.js';
import { useDebounce } from '../hooks/useDebounce.js';
import { formatVND } from '../utils/orderStatus.js';

export default function MenuPage() {
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState(params.get('q') || '');
  const q = useDebounce(query);
  const cart = useCart();
  const toast = useToast();
  const categories = useAsync(() => listCategories(), []);
  const menu = useAsync(() => listMenu({ q }), [q]);
  const selected = Number(params.get('category')) || null;

  const groups = useMemo(() => {
    const items = menu.data || [];
    return (categories.data || [])
      .filter((c) => !selected || c.id === selected)
      .map((c) => ({ ...c, items: items.filter((m) => m.categoryId === c.id) }))
      .filter((g) => g.items.length);
  }, [categories.data, menu.data, selected]);

  function pickCategory(id) {
    const next = new URLSearchParams(params);
    if (id) next.set('category', id);
    else next.delete('category');
    setParams(next, { replace: true });
  }

  function add(item) {
    cart.add(item);
    toast.success(`${item.name} added`);
  }

  if (categories.error || (menu.error && !menu.data))
    return (
      <ErrorState
        message={(categories.error || menu.error).message}
        onRetry={() => (categories.reload(), menu.reload())}
      />
    );

  return (
    <div>
      <PageHeader
        title="Menu"
        intro="Every dish is cooked when you order. Prices are in Vietnamese dong (VND), and 10% VAT is added at checkout."
      />
      <div className="grid gap-10 lg:grid-cols-[13rem_1fr]">
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <label htmlFor="menu-search" className="sr-only">
            Search dishes
          </label>
          <div className="relative">
            <Search
              size={16}
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-cream-500"
              aria-hidden="true"
            />
            <input
              id="menu-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search dishes"
              className="field !pl-9"
            />
          </div>
          <nav aria-label="Categories" className="mt-5">
            <ul className="flex gap-2 overflow-x-auto lg:flex-col lg:gap-0">
              {[{ id: null, name: 'All dishes' }, ...(categories.data || [])].map((c) => (
                <li key={c.id ?? 'all'}>
                  <button
                    type="button"
                    onClick={() => pickCategory(c.id)}
                    aria-current={selected === c.id ? 'true' : undefined}
                    className={`w-full cursor-pointer border-l-2 px-3 py-2 text-left text-sm whitespace-nowrap transition-colors ${selected === c.id ? 'border-gold-400 text-gold-200' : 'border-transparent text-cream-400 hover:text-cream-50'}`}
                  >
                    {c.name}
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        </aside>

        <div>
          {menu.loading && !menu.data ? (
            <PageSpinner label="Loading the menu" />
          ) : groups.length === 0 ? (
            <EmptyState
              title={q ? `Nothing matches “${q}”` : 'No dishes here yet'}
              hint={q ? 'Try a shorter word, or search without accents.' : 'Pick another category.'}
              action={
                q ? (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded border border-gold-500/60 px-4 text-sm font-semibold text-gold-200 hover:bg-night-800"
                  >
                    <X size={16} aria-hidden="true" /> Clear search
                  </button>
                ) : null
              }
            />
          ) : (
            groups.map((g) => (
              <section key={g.id} aria-labelledby={`cat-${g.id}`} className="mb-12">
                <h2 id={`cat-${g.id}`} className="display-caps text-3xl">
                  {g.name}
                </h2>
                {g.description && <p className="mt-1 text-sm text-cream-400">{g.description}</p>}
                <ul className="mt-2 divide-y divide-night-800">
                  {g.items.map((item) => (
                    <MenuRow key={item.id} item={item} inCart={cart.quantityOf(item.id)} onAdd={add} />
                  ))}
                </ul>
              </section>
            ))
          )}
        </div>
      </div>

      {cart.count > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-gold-500/40 bg-night-900/95 backdrop-blur lg:hidden">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3">
            <p className="text-sm text-cream-200">
              {cart.count} {cart.count === 1 ? 'dish' : 'dishes'} ·{' '}
              <span className="text-cream-50 tabular-nums">{formatVND(cart.subtotal)}</span>
            </p>
            <Link to="/cart" className="rounded bg-gold-400 px-4 py-2.5 text-sm font-semibold text-night-950">
              View cart
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
