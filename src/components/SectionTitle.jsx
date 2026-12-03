// Heading style: a yellow handwriting line, a divider with a diamond, then a large bold heading
// with one phrase highlighted in yellow. Used for every major home page section and the top of inner pages.

/**
 * <SectionTitle script="Menu" before="Check Our" highlight="Menu" after="" align="center" />
 * - script: handwriting line above (not shown if empty)
 * - before / highlight / after: the heading is split into 3 parts, the middle part (highlight) is colored yellow
 */
export function SectionTitle({
  script,
  before = '',
  highlight = '',
  after = '',
  align = 'center',
  as: Tag = 'h2',
  className = '',
}) {
  const center = align === 'center';
  return (
    <div
      className={`flex flex-col gap-2 ${center ? 'items-center text-center' : 'items-start text-left'} ${className}`}
    >
      {script && <p className="font-script text-4xl leading-none text-brand-500 sm:text-5xl">{script}</p>}
      <div className="diamond-divider" aria-hidden="true">
        <span />
      </div>
      <Tag className="mt-1 text-3xl font-extrabold sm:text-5xl">
        {before && <>{before} </>}
        {highlight && <span className="text-brand-500">{highlight}</span>}
        {after && <> {after}</>}
      </Tag>
    </div>
  );
}

/** Heading at the top of inner pages (Menu, Cart...): automatically colors the LAST WORD of the heading yellow. */
export function PageTitle({ children, script, className = '' }) {
  const words = String(children).split(' ');
  const last = words.pop();
  return (
    <SectionTitle
      as="h1"
      align="left"
      script={script}
      before={words.join(' ')}
      highlight={last}
      className={className}
    />
  );
}
