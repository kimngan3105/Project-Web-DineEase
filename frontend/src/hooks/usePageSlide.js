import { useRef } from 'react';

export function usePageSlide(pathname, rankOf) {
  const previous = useRef({ path: pathname, direction: '' });
  if (previous.current.path !== pathname) {
    const forward = rankOf(pathname) >= rankOf(previous.current.path);
    previous.current = { path: pathname, direction: forward ? 'page-from-right' : 'page-from-left' };
  }
  return previous.current.direction;
}
