import { ArrowRight, Clock, MapPin, Phone } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { listCategories, listMenu, listVouchers } from '../api/endpoints.js';
import { LinkButton } from '../components/Button.jsx';
import MenuRow from '../components/MenuRow.jsx';
import { useToast } from '../components/Toast.jsx';
import { RESTAURANT } from '../config/restaurant.js';
import { useCart } from '../context/CartContext.jsx';
import { useAsync } from '../hooks/useAsync.js';
import { useVoucherPicker } from '../hooks/useVoucherPicker.js';
import { formatDate, voucherBadge, voucherConditions } from '../utils/voucher.js';

const FEATURED_IDS = [6, 12, 15];

function todayHours() {
  const day = new Date().getDay();
  return RESTAURANT.hours[day === 0 || day === 6 ? 1 : 0];
}

function useAddToCart() {
  const cart = useCart();
  const toast = useToast();
  return {
    cart,
    add: (item) => {
      cart.add(item);
      toast.success(`${item.name} added to your cart`);
    },
  };
}

function Hero({ menu }) {
  const navigate = useNavigate();
  const { add } = useAddToCart();
  const featured = FEATURED_IDS.map((id) => menu.find((m) => m.id === id)).filter(Boolean);
  const hours = todayHours();

  function orderTakeaway() {
    try {
      localStorage.setItem('dineease-order-type', 'TAKEAWAY');
    } finally {
      navigate('/menu');
    }
  }

  return (
    <section className="border-b border-night-700 bg-night-950">
      <div className="mx-auto grid max-w-6xl gap-12 px-5 pt-16 pb-20 lg:grid-cols-[1fr_29rem] lg:items-center lg:pt-24 lg:pb-28">
        <div>
          <p className="font-script text-3xl text-gold-300 sm:text-4xl">Vietnamese bistro</p>
          <h1 className="display-caps mt-2 text-[clamp(4.5rem,13vw,9.5rem)] leading-[0.85] tracking-[0.06em]">
            DineEase
          </h1>
          <div className="rule mt-6 w-40" aria-hidden="true" />
          <p className="mt-6 max-w-md text-lg leading-relaxed text-cream-200">
            Pho, broken rice and clay-pot fish, cooked when you order. Pick a table or order for pickup, then follow
            your order from the kitchen to your hands.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <LinkButton to="/menu" size="lg">
              See the menu
            </LinkButton>
            <button
              type="button"
              onClick={orderTakeaway}
              className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded px-4 font-semibold text-gold-200 hover:text-gold-100"
            >
              Order for pickup <ArrowRight size={18} aria-hidden="true" />
            </button>
          </div>
        </div>

        <aside aria-labelledby="today-title" className="frame bg-wine-900/80 p-7 sm:p-9">
          <h2 id="today-title" className="display-caps text-3xl">
            Open today
          </h2>
          <p className="mt-1 text-sm text-cream-400 tabular-nums">{hours.time} · a few dishes to start with</p>
          <ul className="mt-3 divide-y divide-wine-700">
            {featured.map((item) => (
              <MenuRow key={item.id} item={item} onAdd={add} compact />
            ))}
          </ul>
        </aside>
      </div>
    </section>
  );
}

function MenuPreview({ categories, menu }) {
  const [categoryId, setCategoryId] = useState(null);
  const { cart, add } = useAddToCart();
  const active = categoryId ?? categories[0]?.id;
  const items = useMemo(() => menu.filter((m) => m.categoryId === active).slice(0, 6), [menu, active]);

  return (
    <section aria-labelledby="menu-title" className="mx-auto max-w-6xl px-5 pt-20">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 id="menu-title" className="display-caps text-5xl sm:text-6xl">
          From the menu
        </h2>
        <Link
          to="/menu"
          className="inline-flex items-center gap-2 text-sm font-medium text-gold-200 hover:text-gold-100"
        >
          Full menu <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
      <div role="tablist" aria-label="Categories" className="mt-8 flex gap-6 overflow-x-auto border-b border-night-700">
        {categories.map((c) => (
          <button
            key={c.id}
            role="tab"
            type="button"
            aria-selected={c.id === active}
            onClick={() => setCategoryId(c.id)}
            className={`-mb-px shrink-0 cursor-pointer border-b-2 pb-3 text-sm whitespace-nowrap transition-colors ${c.id === active ? 'border-gold-400 text-gold-200' : 'border-transparent text-cream-400 hover:text-cream-50'}`}
          >
            {c.name}
          </button>
        ))}
      </div>
      <ul className="grid gap-x-14 divide-y divide-night-800 md:grid-cols-2 md:divide-y-0">
        {items.map((item) => (
          <MenuRow key={item.id} item={item} inCart={cart.quantityOf(item.id)} onAdd={add} />
        ))}
      </ul>
    </section>
  );
}

function Offers({ vouchers }) {
  const pick = useVoucherPicker();
  if (!vouchers.length) return null;
  return (
    <section id="offers" aria-labelledby="offers-title" className="mx-auto max-w-6xl scroll-mt-24 px-5 pt-24">
      <h2 id="offers-title" className="display-caps text-5xl sm:text-6xl">
        Offers
      </h2>
      <p className="mt-3 max-w-xl text-cream-400">Pick a code here and it is applied for you at checkout.</p>
      <ul className="mt-8 border-t border-night-700">
        {vouchers.map((v) => {
          const upcoming = v.status === 'UPCOMING';
          return (
            <li
              key={v.code}
              className="grid gap-3 border-b border-night-700 py-5 sm:grid-cols-[11rem_1fr_auto] sm:items-center sm:gap-8"
            >
              <p className={`text-xl font-semibold tracking-[0.12em] ${upcoming ? 'text-cream-400' : 'text-gold-300'}`}>
                {v.code}
              </p>
              <div>
                <p className="text-cream-50">
                  {v.title} <span className="text-cream-400">· {voucherBadge(v)}</span>
                </p>
                <p className="mt-1 text-sm text-cream-400">
                  {upcoming
                    ? `Starts ${formatDate(v.validFrom)}`
                    : `${voucherConditions(v).join(' · ')} · until ${formatDate(v.validTo)}`}
                </p>
              </div>
              {upcoming ? (
                <span className="text-sm text-cream-500">Not yet</span>
              ) : (
                <button
                  type="button"
                  onClick={() => pick(v)}
                  className="min-h-11 cursor-pointer justify-self-start rounded border border-gold-500/60 px-4 text-sm font-semibold text-gold-200 hover:bg-night-800 sm:justify-self-end"
                >
                  Use code
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Visit() {
  return (
    <section id="visit" aria-labelledby="visit-title" className="mx-auto max-w-6xl scroll-mt-24 px-5 pt-24">
      <div className="frame grid gap-10 bg-wine-900/70 p-8 sm:p-12 lg:grid-cols-[1fr_1.2fr]">
        <div>
          <h2 id="visit-title" className="display-caps text-5xl sm:text-6xl">
            Visit us
          </h2>
          <p className="mt-4 max-w-sm text-cream-200">
            Walk in, pick a free table at checkout, and your order goes straight to the kitchen.
          </p>
        </div>
        <dl className="grid gap-6 sm:grid-cols-2">
          <div className="flex gap-3">
            <MapPin size={20} className="mt-0.5 shrink-0 text-gold-400" aria-hidden="true" />
            <div>
              <dt className="text-sm text-cream-400">Address</dt>
              <dd className="mt-1 text-cream-50">
                <a href={RESTAURANT.mapUrl} target="_blank" rel="noreferrer" className="hover:text-gold-200">
                  {RESTAURANT.address}
                </a>
              </dd>
            </div>
          </div>
          <div className="flex gap-3">
            <Phone size={20} className="mt-0.5 shrink-0 text-gold-400" aria-hidden="true" />
            <div>
              <dt className="text-sm text-cream-400">Phone</dt>
              <dd className="mt-1">
                <a href={`tel:${RESTAURANT.phone.replaceAll(' ', '')}`} className="text-cream-50 hover:text-gold-200">
                  {RESTAURANT.phone}
                </a>
              </dd>
            </div>
          </div>
          {RESTAURANT.hours.map((h) => (
            <div key={h.days} className="flex gap-3">
              <Clock size={20} className="mt-0.5 shrink-0 text-gold-400" aria-hidden="true" />
              <div>
                <dt className="text-sm text-cream-400">{h.days}</dt>
                <dd className="mt-1 text-cream-50 tabular-nums">{h.time}</dd>
              </div>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

export default function HomePage() {
  const data = useAsync(() => Promise.all([listCategories(), listMenu(), listVouchers()]), []);
  const [categories, menu, vouchers] = data.data || [[], [], []];
  return (
    <>
      <Hero menu={menu} />
      {data.error ? (
        <p role="alert" className="mx-auto max-w-6xl px-5 pt-16 text-danger-300">
          The menu could not be loaded right now. {data.error.message}
        </p>
      ) : (
        <>
          <MenuPreview categories={categories} menu={menu} />
          <Offers vouchers={vouchers} />
        </>
      )}
      <Visit />
    </>
  );
}
