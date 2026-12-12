import { createContext, useCallback, useContext, useMemo, useState } from 'react';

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
      return;
    }
  }, []);

  const value = useMemo(() => ({ code, setCode, clear: () => setCode('') }), [code, setCode]);
  return <VoucherContext.Provider value={value}>{children}</VoucherContext.Provider>;
}

export function useVoucher() {
  return useContext(VoucherContext);
}
