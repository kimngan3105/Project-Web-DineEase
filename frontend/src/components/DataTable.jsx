import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';

export default function DataTable({
  columns,
  rows,
  sort,
  onSort,
  rowKey = 'id',
  empty = 'Nothing here yet.',
  onRowClick,
}) {
  const [sortField, sortDir] = (sort || '').split(',');
  return (
    <div className="overflow-x-auto rounded border border-night-700">
      <table className="w-full min-w-[640px] border-collapse text-left text-sm">
        <thead className="bg-night-850 text-xs text-cream-400">
          <tr>
            {columns.map((c) => {
              const active = sortField === c.sortKey;
              const Icon = !active ? ArrowUpDown : sortDir === 'asc' ? ArrowUp : ArrowDown;
              return (
                <th
                  key={c.key}
                  scope="col"
                  className={`px-4 py-3 font-medium ${c.align === 'right' ? 'text-right' : ''}`}
                  aria-sort={active ? (sortDir === 'asc' ? 'ascending' : 'descending') : undefined}
                >
                  {c.sortKey && onSort ? (
                    <button
                      type="button"
                      className={`inline-flex cursor-pointer items-center gap-1 hover:text-gold-200 ${active ? 'text-gold-300' : ''}`}
                      onClick={() => onSort(`${c.sortKey},${active && sortDir === 'asc' ? 'desc' : 'asc'}`)}
                    >
                      {c.label}
                      <Icon size={13} aria-hidden="true" />
                    </button>
                  ) : (
                    c.label
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="px-4 py-12 text-center text-cream-400">
                {empty}
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr
                key={row[rowKey]}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={`border-t border-night-700 ${onRowClick ? 'cursor-pointer hover:bg-night-850' : ''}`}
              >
                {columns.map((c) => (
                  <td
                    key={c.key}
                    className={`px-4 py-3 align-middle text-cream-200 ${c.align === 'right' ? 'text-right tabular-nums' : ''} ${c.className || ''}`}
                  >
                    {c.render ? c.render(row) : row[c.key]}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
