export default function PageHeader({ title, intro, actions, eyebrow }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4 pb-6">
      <div>
        {eyebrow && <p className="mb-2 text-sm text-gold-500">{eyebrow}</p>}
        <h1 className="display-caps text-4xl sm:text-5xl">{title}</h1>
        {intro && <p className="mt-2 max-w-2xl text-cream-400">{intro}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}
