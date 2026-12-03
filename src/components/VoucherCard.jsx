import { formatDate, voucherBadge, voucherConditions } from '../utils/voucher.js';
import Button from './Button.jsx';
import Icon from './Icon.jsx';
import Photo from './Photo.jsx';

/**
 * Voucher card:
 * image on the left (very large rounded bottom-right corner), on the right the validity dates, conditions, title, description and button.
 * The template shows "date" and "location"; here it shows "validity dates" and "conditions" (tag icon).
 * A voucher with imageUrl shows the real image, otherwise it shows a color block with a ticket icon.
 */
export default function VoucherCard({ voucher, onUse }) {
  const upcoming = voucher.status === 'UPCOMING';
  const conditions = voucherConditions(voucher);
  return (
    <article className="relative flex flex-col gap-5 rounded-br-[80px] rounded-tl-[80px] border border-brand-100 bg-white p-5 shadow-sm sm:flex-row sm:p-6">
      {/* Vertical yellow bar on the left, like the template */}
      <span aria-hidden="true" className="absolute left-0 top-16 hidden h-24 w-1 bg-brand-500 sm:block" />
      <div className="relative shrink-0">
        <Photo
          src={voucher.imageUrl}
          alt={`Offer: ${voucher.title}`}
          icon="ticket"
          className="aspect-[4/3] w-full rounded-br-[80px] sm:aspect-square sm:h-52 sm:w-52"
        />
        <span className="absolute left-3 top-3 flex h-14 w-14 items-center justify-center rounded-full border-2 border-dashed border-white bg-brand-500 text-center font-display text-base font-extrabold leading-tight text-on-brand">
          {voucherBadge(voucher)}
        </span>
      </div>
      <div className="flex flex-1 flex-col">
        <ul className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm font-semibold text-ink-500">
          <li className="flex items-center gap-2">
            <Icon name="calendar" className="h-4 w-4 text-brand-500" />
            {formatDate(voucher.validFrom)} - {formatDate(voucher.validTo)}
          </li>
          <li className="flex items-center gap-2">
            <Icon name="tag" className="h-4 w-4 text-brand-500" />
            {conditions[0]}
          </li>
        </ul>
        <h3 className="mt-3 text-2xl font-bold leading-snug">{voucher.title}</h3>
        <p className="mt-2 leading-relaxed text-ink-500">{voucher.description}</p>
        {conditions.length > 1 && <p className="mt-2 text-sm text-ink-500">{conditions.slice(1).join(' · ')}</p>}
        <p className="mt-3 text-sm text-ink-700">
          Code:{' '}
          <code className="rounded-md bg-brand-100 px-2 py-0.5 font-bold tracking-wide text-ink-900">
            {voucher.code}
          </code>
        </p>
        <div className="mt-auto pt-4">
          <Button arrow={!upcoming} disabled={upcoming} onClick={() => onUse(voucher)}>
            {upcoming ? 'Coming soon' : 'Use Now'}
          </Button>
        </div>
      </div>
    </article>
  );
}
