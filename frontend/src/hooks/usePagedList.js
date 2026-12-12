import { useState } from 'react';
import { useAsync } from './useAsync.js';
import { useDebounce } from './useDebounce.js';

export function usePagedList(
  fetcher,
  { filters: initialFilters = {}, sort: initialSort, size: initialSize = 10 } = {},
) {
  const [filters, setFilters] = useState(initialFilters);
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(initialSize);
  const [sort, setSort] = useState(initialSort);
  const debounced = useDebounce(filters);
  const result = useAsync(
    () => fetcher({ ...debounced, page, size, sort }),
    [JSON.stringify(debounced), page, size, sort],
  );

  return {
    ...result,
    filters,
    page,
    size,
    sort,
    setFilter: (key, value) => {
      setFilters((f) => ({ ...f, [key]: value }));
      setPage(0);
    },
    resetFilters: () => {
      setFilters(initialFilters);
      setPage(0);
    },
    setPage,
    setSize: (s) => {
      setSize(s);
      setPage(0);
    },
    setSort: (s) => {
      setSort(s);
      setPage(0);
    },
    rows: result.data?.content || [],
    pageInfo: result.data
      ? { page: result.data.page, totalPages: result.data.totalPages, totalElements: result.data.totalElements, size }
      : null,
  };
}
