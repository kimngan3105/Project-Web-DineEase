export default function LiveStatus({ live }) {
  return (
    <span
      className="inline-flex items-center gap-2 text-sm text-cream-400"
      title={live ? 'Updates arrive as soon as an order changes' : 'Refreshing every 30 seconds'}
    >
      <span
        aria-hidden="true"
        className={`h-2 w-2 rounded-full ${live ? 'bg-gold-500 motion-safe:animate-pulse' : 'bg-night-600'}`}
      />
      {live ? 'Live' : 'Auto-refresh'}
    </span>
  );
}
