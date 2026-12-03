import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { listCategories, listMenu, listVouchers } from '../api/endpoints.js';
import { ErrorState } from '../components/EmptyState.jsx';
import FoodCard from '../components/FoodCard.jsx';
import FoodDetailModal from '../components/FoodDetailModal.jsx';
import Icon from '../components/Icon.jsx';
import LinkButton from '../components/LinkButton.jsx';
import Button from '../components/Button.jsx';
import { SectionTitle } from '../components/SectionTitle.jsx';
import { PageSpinner } from '../components/Spinner.jsx';
import { useToast } from '../components/Toast.jsx';
import { HERO_SLIDES, RESTAURANT, TESTIMONIALS, USP_ITEMS } from '../config/restaurant.js';
import { useCart } from '../context/CartContext.jsx';
import { useAsync } from '../hooks/useAsync.js';
import { useVoucherPicker } from '../hooks/useVoucherPicker.js';
import { voucherBadge, voucherConditions } from '../utils/voucher.js';
import VoucherCard from '../components/VoucherCard.jsx';
import Photo from '../components/Photo.jsx';
import { inputClass } from '../components/Field.jsx';
/** 1. Top banner. Background: a real image if configured, otherwise a dark brown background with a lamp-like glow. */
function HeroSlider() {
  const [index, setIndex] = useState(0);
  const slide = HERO_SLIDES[index];
  const bg = RESTAURANT.images.hero[index];
  const go = (step) => setIndex((i) => (i + step + HERO_SLIDES.length) % HERO_SLIDES.length);

  const arrow =
    'absolute top-1/2 z-10 hidden h-14 w-14 -translate-y-1/2 items-center justify-center rounded-full bg-white text-brand-600 shadow-lg hover:bg-brand-50 md:flex';
  return (
    <section
      aria-roledescription="carousel"
      aria-label="Introduction banner"
      className="relative -mt-20 overflow-hidden bg-dark-900 text-white"
    >
      {bg ? (
        <img src={bg} alt="" className="absolute inset-0 h-full w-full object-cover" />
      ) : (
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse at 50% 20%, rgba(247,178,77,.35), transparent 55%), radial-gradient(circle at 15% 70%, rgba(201,120,15,.25), transparent 40%), radial-gradient(circle at 85% 75%, rgba(201,120,15,.2), transparent 40%)',
          }}
        />
      )}
      <div aria-hidden="true" className="absolute inset-0 bg-black/55" />

      <button type="button" aria-label="Previous slide" onClick={() => go(-1)} className={`${arrow} left-6`}>
        <Icon name="arrowLeft" className="h-7 w-7" />
      </button>
      <button type="button" aria-label="Next slide" onClick={() => go(1)} className={`${arrow} right-6`}>
        <Icon name="arrowRight" className="h-7 w-7" />
      </button>

      <div
        className="relative mx-auto flex min-h-[640px] max-w-5xl flex-col items-center justify-center px-4 pb-40 pt-36 text-center md:min-h-[780px]"
        aria-live="polite"
      >
        <p className="font-script text-4xl text-brand-500 sm:text-6xl">{slide.script}</p>
        <h1 className="mt-4 text-balance font-display text-5xl font-extrabold leading-tight !text-white sm:text-7xl">
          {slide.before} <span className="text-outline">{slide.outline}</span> {slide.after}
        </h1>
        <p className="mt-5 max-w-2xl text-lg font-medium text-white/95">{slide.text}</p>
        <div className="mt-8 flex flex-wrap justify-center gap-4">
          <LinkButton to="/#about" arrow>
            More About Us
          </LinkButton>
          <LinkButton to="/menu" variant="accent" arrow>
            Check Our Menu
          </LinkButton>
        </div>
      </div>
    </section>
  );
}

/** 2. Quick dish search box overlapping the bottom of the banner. Pressing "Order Now" goes to /menu with the keyword and category. */
function QuickOrder({ categories }) {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [orderType, setOrderType] = useState('DINE_IN');

  function submit(event) {
    event.preventDefault();
    try {
      localStorage.setItem('dineease-order-type', orderType); // the Checkout page will preselect this dining type
    } catch {
      // ignore if the browser does not allow saving
    }
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (categoryId) params.set('categoryId', categoryId);
    navigate(`/menu${params.toString() ? `?${params}` : ''}`);
  }

  // Input with a yellow icon on the left, like the fields of the template's reservation box
  const withIcon = (icon, control) => (
    <div className="relative">
      <Icon
        name={icon}
        className="pointer-events-none absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 text-brand-500"
      />
      {control}
    </div>
  );
  const field = `${inputClass(false)} pl-12`;

  return (
    <div className="relative z-10 mx-auto -mt-28 max-w-6xl px-4">
      <form
        onSubmit={submit}
        className="rounded-[40px] rounded-br-[100px] border-b-4 border-brand-500 bg-white p-6 shadow-xl sm:p-8"
      >
        <div className="grid items-end gap-4 lg:grid-cols-[auto_1fr_1fr_1fr_auto]">
          <h2 className="text-2xl font-extrabold lg:pr-4">Order now</h2>
          <div>
            <label htmlFor="quick-q" className="sr-only">
              Search dishes
            </label>
            {withIcon(
              'search',
              <input
                id="quick-q"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search dishes, e.g. pho"
                className={field}
              />,
            )}
          </div>
          <div>
            <label htmlFor="quick-category" className="sr-only">
              Category
            </label>
            {withIcon(
              'menuBook',
              <select
                id="quick-category"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className={field}
              >
                <option value="">All categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>,
            )}
          </div>
          <div>
            <label htmlFor="quick-type" className="sr-only">
              Dining type
            </label>
            {withIcon(
              'users',
              <select
                id="quick-type"
                value={orderType}
                onChange={(e) => setOrderType(e.target.value)}
                className={field}
              >
                <option value="DINE_IN">Dine in</option>
                <option value="TAKEAWAY">Takeaway</option>
              </select>,
            )}
          </div>
          <Button type="submit" className="lg:min-h-14 lg:px-8">
            Order Now
          </Button>
        </div>
      </form>
    </div>
  );
}

export default function HomePage() {
  const cart = useCart();
  const toast = useToast();
  const [selected, setSelected] = useState(null);
  const [categoryId, setCategoryId] = useState('');
  const menu = useAsync(() => listMenu(), []);
  const categories = useAsync(() => listCategories(), []);

  const cats = categories.data || [];
  const shown = (menu.data || []).filter((m) => !categoryId || m.categoryId === Number(categoryId)).slice(0, 8);
  const vouchers = useAsync(() => listVouchers(), []);
  const pickVoucher = useVoucherPicker();
  const allVouchers = vouchers.data || [];
  const featured = allVouchers.find((v) => v.featured && v.status === 'ACTIVE');
  const otherVouchers = allVouchers.filter((v) => v !== featured);
  const gallery = RESTAURANT.images.gallery.filter(Boolean);

  function addToCart(item, quantity = 1) {
    cart.add(item, quantity);
    toast.success(`Added ${quantity} ${item.name} to cart`);
    setSelected(null);
  }

  const chip = (active) =>
    `min-h-11 shrink-0 rounded-full px-5 font-display text-base font-semibold transition-colors ${active ? 'bg-brand-500 text-on-brand' : 'bg-white text-ink-900 hover:bg-brand-100'}`;

  return (
    <>
      <HeroSlider />
      <QuickOrder categories={cats} />

      {/* 3. Four numbered cards (template: 01 02 03 04). The number is hollow text with only an outline (class text-outline). */}
      <section aria-label="Highlights" className="mx-auto max-w-7xl px-4 pb-8 pt-20">
        <ul className="grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-4">
          {USP_ITEMS.map((u, i) => (
            <li key={u.title} className="relative flex pt-10">
              <span className="absolute left-3 top-0 z-10 flex h-24 w-24 items-center justify-center rounded-full bg-brand-500 text-white ring-8 ring-white">
                <Icon name={u.icon} className="h-11 w-11" />
              </span>
              <div className="relative flex-1 rounded-br-[120px] bg-brand-100 px-6 pb-10 pt-16">
                <span
                  aria-hidden="true"
                  className="text-outline absolute right-6 top-2 font-display text-6xl font-extrabold [--outline-color:var(--color-brand-500)]"
                >
                  0{i + 1}
                </span>
                <h3 className="mt-6 text-2xl font-bold">{u.title}</h3>
                <p className="mt-2 leading-relaxed text-ink-700">{u.text}</p>
                <span aria-hidden="true" className="absolute bottom-0 left-12 h-[3px] w-2/3 bg-brand-500" />
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* 4. About us */}
      <section id="about" className="scroll-mt-24 mx-auto grid max-w-7xl items-center gap-12 px-4 py-20 lg:grid-cols-2">
        <div className="relative mx-auto grid w-full max-w-xl grid-cols-2 gap-4">
          <Photo
            src={RESTAURANT.images.about[0]}
            alt="Restaurant interior"
            className="aspect-[3/4] rounded-br-[120px]"
          />
          <Photo
            src={RESTAURANT.images.about[1]}
            alt="Restaurant dishes"
            className="mt-14 aspect-[3/4] rounded-tl-[120px]"
          />
          {/* Dashed-border circle: years of experience (template: "30+ Years of experience") */}
          <div className="absolute left-1/2 top-1/2 flex h-36 w-36 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white p-2 shadow-lg">
            <div className="flex h-full w-full flex-col items-center justify-center rounded-full border-2 border-dashed border-white bg-brand-500 text-center text-white">
              <span className="font-display text-4xl font-extrabold leading-none">{RESTAURANT.years}+</span>
              <span className="text-sm font-semibold leading-tight">
                Years of
                <br />
                experience
              </span>
            </div>
          </div>
        </div>
        <div>
          <SectionTitle
            align="left"
            script="About Us"
            before="We Are Always"
            highlight="Here To Serve You"
            after="Delicious Dishes"
          />
          <p className="mt-5 text-lg leading-relaxed text-ink-500">{RESTAURANT.intro}</p>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2">
            {[
              {
                icon: 'bowl',
                title: 'Quality ingredients',
                text: 'Selected every morning and carefully checked before cooking.',
              },
              { icon: 'chef', title: 'Delicious food', text: 'Cooked to order and served hot.' },
            ].map((f) => (
              <li key={f.title} className="flex items-start gap-3 rounded-br-[60px] rounded-tl-[30px] bg-brand-100 p-4">
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-white text-brand-600">
                  <Icon name={f.icon} className="h-7 w-7" />
                </span>
                <div>
                  <p className="font-display text-lg font-bold text-ink-900">{f.title}</p>
                  <p className="text-sm text-ink-700">{f.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 5. Menu: cream background, category filter chips, dish cards */}
      <section aria-labelledby="home-menu" className="bg-brand-50 py-20">
        <div className="mx-auto max-w-7xl px-4">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <SectionTitle as="h2" align="left" script="Menu" before="Check Our" highlight="Menu" />
            <div className="flex max-w-full gap-2 overflow-x-auto pb-1" role="group" aria-label="Filter by category">
              <button
                type="button"
                aria-pressed={categoryId === ''}
                onClick={() => setCategoryId('')}
                className={chip(categoryId === '')}
              >
                All
              </button>
              {cats.map((c) => (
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
          <span id="home-menu" className="sr-only">
            Featured menu
          </span>
          <div className="mt-12">
            {menu.error ? (
              <ErrorState message={menu.error.message} onRetry={menu.reload} />
            ) : menu.loading && !menu.data ? (
              <PageSpinner label="Loading dishes..." />
            ) : (
              <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
                {shown.map((m) => (
                  <FoodCard key={m.id} item={m} onOpen={setSelected} onAdd={addToCart} />
                ))}
              </div>
            )}
          </div>
          <div className="mt-12 flex justify-center">
            <LinkButton to="/menu" arrow>
              View Full Menu
            </LinkButton>
          </div>
        </div>
      </section>

      {/* 6. VOUCHERS. [CHANGED] The original used PROMOTIONS from config (display only). Now these are real vouchers, applicable when placing an order. */}
      <div id="vouchers" className="scroll-mt-24">
        {/* 6a. FEATURED voucher: dark brown banner (template: "Get a 20% discount") */}
        {featured && (
          <section
            aria-label="Featured offer"
            className="relative overflow-hidden bg-dark-900 py-16 text-white"
            style={{
              backgroundImage:
                'radial-gradient(circle at 80% 50%, rgba(247,178,77,.22), transparent 45%), radial-gradient(circle at 10% 20%, rgba(201,120,15,.2), transparent 40%)',
            }}
          >
            <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 lg:grid-cols-2">
              <div>
                <p className="font-display text-lg font-bold uppercase tracking-[0.35em] text-brand-500">
                  Featured offer
                </p>
                <h2 className="mt-4 text-4xl font-extrabold !text-white sm:text-5xl">
                  {featured.title.split(' ').slice(0, -2).join(' ')}{' '}
                  <span className="text-brand-500">{featured.title.split(' ').slice(-2).join(' ')}</span>
                </h2>
                <p className="mt-4 max-w-xl text-lg text-white/90">{featured.description}</p>
                <p className="mt-4 text-white/90">
                  Code:{' '}
                  <code className="rounded-md bg-white/15 px-2 py-0.5 font-bold tracking-wide text-brand-400">
                    {featured.code}
                  </code>
                  <span className="ml-3 text-sm text-white/70">{voucherConditions(featured).join(' · ')}</span>
                </p>
                <Button arrow className="mt-8" onClick={() => pickVoucher(featured)}>
                  Use Now
                </Button>
              </div>
              <div className="relative mx-auto aspect-square w-full max-w-sm">
                <Photo
                  src={featured.imageUrl || RESTAURANT.images.promo}
                  alt="Featured offer dish"
                  icon="bowl"
                  className="h-full w-full rounded-full border-[12px] border-brand-100"
                />
                <div className="absolute -left-2 top-2 flex h-28 w-28 items-center justify-center rounded-full border-2 border-dashed border-white bg-brand-500 text-center font-display text-2xl font-extrabold leading-tight text-on-brand">
                  {voucherBadge(featured)}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* 6b. REMAINING vouchers: cards in the template's "Upcoming events" style, 2 columns */}
        {(otherVouchers.length > 0 || vouchers.error) && (
          <section aria-labelledby="home-vouchers" className="mx-auto max-w-7xl px-4 py-20">
            <SectionTitle script="More Offers" before="Check Out" highlight="Offers" after="Just For You" />
            <span id="home-vouchers" className="sr-only">
              Voucher list
            </span>
            {vouchers.error ? (
              <div className="mt-10">
                <ErrorState message={vouchers.error.message} onRetry={vouchers.reload} />
              </div>
            ) : (
              <div className="mt-12 grid gap-8 lg:grid-cols-2">
                {otherVouchers.map((v) => (
                  <VoucherCard key={v.code} voucher={v} onUse={pickVoucher} />
                ))}
              </div>
            )}
          </section>
        )}
      </div>

      {/* 7. Testimonials: peach background cards, yellow stars, faded quotation mark (template: "See what customers say") */}
      <section aria-labelledby="home-reviews" className="mx-auto max-w-7xl px-4 py-20">
        <SectionTitle script="Testimonials" before="See" highlight="What Customers Say" after="About Us" />
        <span id="home-reviews" className="sr-only">
          Customer reviews
        </span>
        <ul className="mt-12 grid gap-6 lg:grid-cols-3">
          {TESTIMONIALS.map((t) => (
            <li key={t.name} className="relative overflow-hidden bg-brand-100 p-6">
              <div className="flex items-center gap-4">
                <span
                  aria-hidden="true"
                  className="flex h-16 w-16 items-center justify-center bg-white font-display text-2xl font-extrabold text-brand-600"
                >
                  {t.name.split(' ').pop()[0]}
                </span>
                <div>
                  <p className="font-display text-xl font-bold text-ink-900">{t.name}</p>
                  <p className="font-semibold text-accent-600">Customer</p>
                </div>
              </div>
              <p className="mt-5 text-lg italic leading-relaxed text-ink-700">{t.text}</p>
              <p className="mt-4 flex gap-1 text-brand-500" aria-label={`${t.stars} out of 5 stars`}>
                {Array.from({ length: t.stars }).map((_, i) => (
                  <Icon key={i} name="star" filled className="h-6 w-6" />
                ))}
              </p>
              <span
                aria-hidden="true"
                className="absolute -bottom-6 right-4 font-display text-[9rem] leading-none text-brand-200"
              >
                ”
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* 8. Photo gallery: only shown when you fill in image paths in config/restaurant.js (images.gallery) */}
      {gallery.length > 0 && (
        <section aria-labelledby="home-gallery" className="mx-auto max-w-7xl px-4 pb-20">
          <SectionTitle script="Photo Gallery" before="See Our" highlight="Memorable Moments" after="With Us" />
          <span id="home-gallery" className="sr-only">
            Photo gallery
          </span>
          <ul className="mt-12 grid gap-4 sm:grid-cols-3">
            {gallery.map((src, i) => (
              <li key={src}>
                <Photo
                  src={src}
                  alt={`Restaurant photo ${i + 1}`}
                  className={`aspect-[4/5] w-full ${i % 2 === 0 ? 'rounded-br-[100px] rounded-tl-[40px]' : 'rounded-bl-[100px] rounded-tr-[40px]'}`}
                />
              </li>
            ))}
          </ul>
        </section>
      )}

      {selected && (
        <FoodDetailModal key={selected.id} item={selected} onClose={() => setSelected(null)} onAdd={addToCart} />
      )}
    </>
  );
}
