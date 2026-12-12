import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { nextSort, parseSort } from '../utils/sort.js';

export default function DataTable({
  columns,
  rows,
  sort,
  onSort,
  rowKey = 'id',
  empty = 'Nothing here yet.',
  onRowClick,
}) {
  const keys = parseSort(sort);
  return (
    <div className="overflow-x-auto rounded border border-night-700">
      <table className="w-full min-w-[640px] border-collapse text-left text-sm">
        <thead className="bg-night-850 text-xs text-cream-400">
          <tr>
            {columns.map((c) => {
              const position = keys.findIndex((k) => k.field === c.sortKey);
              const active = position >= 0;
              const sortDir = active ? keys[position].dir : null;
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
                      title="Click to sort. Shift-click to add a second or third sort column."
                      onClick={(e) => onSort(nextSort(sort, c.sortKey, e.shiftKey))}
                    >
                      {c.label}
                      <Icon size={13} aria-hidden="true" />
                      {active && keys.length > 1 && (
                        <span className="tabular-nums text-[10px] text-gold-400">{position + 1}</span>
                      )}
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
