import { createContext, useCallback, useContext, useMemo, useState } from 'react';

// Remembers the voucher code the customer selected (by pressing "Use Now" on the home page). The checkout page applies it automatically.
// Stored in localStorage so it survives a page reload.
const KEY = 'dineease-voucher';
const VoucherContext = createContext(null);

export function VoucherProvider({ children }) {
  const [code, setCodeState] = useState(() => {
    try {
      return localStorage.getItem(KEY) || '';
    } catch {
      return '';
    }
  });

  const setCode = useCallback((next) => {
    setCodeState(next);
    try {
      if (next) localStorage.setItem(KEY, next);
      else localStorage.removeItem(KEY);
    } catch {
      // ignore if the browser does not allow saving
    }
  }, []);

  const value = useMemo(() => ({ code, setCode, clear: () => setCode('') }), [code, setCode]);
  return <VoucherContext.Provider value={value}>{children}</VoucherContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useVoucher() {
  return useContext(VoucherContext);
}
