import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PageTitle } from '../components/SectionTitle.jsx';
import { listCategories, listMenu } from '../api/endpoints.js';
import EmptyState, { ErrorState } from '../components/EmptyState.jsx';
import FoodCard from '../components/FoodCard.jsx';
import FoodDetailModal from '../components/FoodDetailModal.jsx';
import { PageSpinner } from '../components/Spinner.jsx';
import { useToast } from '../components/Toast.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useAsync } from '../hooks/useAsync.js';
import { useDebounce } from '../hooks/useDebounce.js';

/** Menu page: filter by category, search by name (accents not required), view details, add to cart. */
export default function MenuPage() {
  const cart = useCart();
  const toast = useToast();
  // Pre-read the keyword and category from the URL (/menu?q=pho&categoryId=2) created by the "Order now" box on the home page.
  const [params] = useSearchParams();
  const [categoryId, setCategoryId] = useState(params.get('categoryId') ? Number(params.get('categoryId')) : '');
  const [search, setSearch] = useState(params.get('q') || '');
  const [selected, setSelected] = useState(null);
  const q = useDebounce(search.trim(), 350); // wait until the user stops typing before calling the API

  const categories = useAsync(() => listCategories(), []);
  const menu = useAsync(() => listMenu({ categoryId, q }), [categoryId, q]);

  function addToCart(item, quantity = 1) {
    cart.add(item, quantity);
    toast.success(`Added ${quantity} ${item.name} to cart`);
    setSelected(null);
  }

  const chip = (active) =>
    `min-h-11 shrink-0 rounded-full border px-4 text-sm font-medium transition-colors ${
      active
        ? 'border-brand-500 bg-brand-500 text-on-brand'
        : 'border-brand-200 bg-white text-ink-900 hover:bg-brand-50'
    }`;

  return (
    <div>
      {/* Pill-shaped search box, category filter buttons with a light yellow border. Page title in the template style: handwriting line + large heading with the last word in yellow (PageTitle). Original: bold green <h1>. */}
      <PageTitle script="Delicious Every Day">Menu</PageTitle>

      <div className="mt-5 space-y-4">
        <div>
          <label htmlFor="menu-search" className="sr-only">
            Search dishes by name
          </label>
          <input
            id="menu-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search dishes, e.g. pho, coffee..."
            className="min-h-12 w-full rounded-full border border-brand-200 bg-white px-5 sm:max-w-md"
          />
        </div>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1" role="group" aria-label="Filter by category">
          <button
            type="button"
            aria-pressed={categoryId === ''}
            onClick={() => setCategoryId('')}
            className={chip(categoryId === '')}
          >
            All
          </button>
          {(categories.data || []).map((c) => (
            <button
              key={c.id}
              type="button"
              aria-pressed={categoryId === c.id}
              onClick={() => setCategoryId(c.id)}
              className={chip(categoryId === c.id)}
            >
              {c.name}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6" aria-busy={menu.loading}>
        {menu.error ? (
          <ErrorState message={menu.error.message} onRetry={menu.reload} />
        ) : menu.loading && !menu.data ? (
          <PageSpinner label="Loading menu..." />
        ) : menu.data.length === 0 ? (
          <EmptyState
            title="No matching dishes"
            hint={
              q
                ? `No dishes found matching "${q}". Try another keyword or remove the category filter.`
                : 'This category has no dishes yet.'
            }
            action={
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setCategoryId('');
                }}
                className="min-h-11 btn-shape bg-brand-500 px-4 text-sm font-semibold text-on-brand hover:bg-brand-600"
              >
                View all dishes
              </button>
            }
          />
        ) : (
          <div
            className={`grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 ${menu.loading ? 'opacity-60' : ''}`}
          >
            {menu.data.map((item) => (
              <FoodCard key={item.id} item={item} onOpen={setSelected} onAdd={addToCart} />
            ))}
          </div>
        )}
      </div>

      {selected && (
        <FoodDetailModal key={selected.id} item={selected} onClose={() => setSelected(null)} onAdd={addToCart} />
      )}
    </div>
  );
}
