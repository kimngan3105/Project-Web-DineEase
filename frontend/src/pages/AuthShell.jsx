export default function AuthShell({ title, intro, children, footer }) {
  return (
    <div className="mx-auto max-w-md py-4">
      <div className="frame bg-wine-900/70 px-7 py-9 sm:px-10">
        <h1 className="display-caps text-center text-5xl">{title}</h1>
        {intro && <p className="mt-2 text-center text-cream-400">{intro}</p>}
        <div className="mt-8">{children}</div>
      </div>
      {footer && <div className="mt-6 text-center text-sm text-cream-400">{footer}</div>}
    </div>
  );
}
