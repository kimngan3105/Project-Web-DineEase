import { useEffect, useState } from 'react';

/** Returns the value after the user has stopped typing for a moment (used for search boxes, avoids calling the API on every keystroke). */
export function useDebounce(value, delay = 400) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}
