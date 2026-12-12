export const MAX_SORT_KEYS = 3;

export function parseSort(sort) {
  const tokens = String(sort || '')
    .split(/[,;]/)
    .map((t) => t.trim())
    .filter(Boolean);
  const keys = [];
  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i];
    if (token === 'asc' || token === 'desc') continue;
    const dir = tokens[i + 1] === 'desc' ? 'desc' : 'asc';
    if (!keys.some((k) => k.field === token)) keys.push({ field: token, dir });
  }
  return keys.slice(0, MAX_SORT_KEYS);
}

export function formatSort(keys) {
  return keys.map((k) => `${k.field},${k.dir}`).join(',');
}

export function nextSort(sort, field, additive) {
  const keys = parseSort(sort);
  const current = keys.find((k) => k.field === field);
  if (!additive) {
    return formatSort([{ field, dir: current && keys.length === 1 && current.dir === 'asc' ? 'desc' : 'asc' }]);
  }
  if (current) {
    return formatSort(keys.map((k) => (k.field === field ? { ...k, dir: k.dir === 'asc' ? 'desc' : 'asc' } : k)));
  }
  return formatSort([...keys, { field, dir: 'asc' }].slice(-MAX_SORT_KEYS));
}
