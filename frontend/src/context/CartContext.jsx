import { createContext, useContext, useEffect, useMemo, useReducer } from 'react';
import { cartReducer } from './cartReducer.js';

const CartContext = createContext(null);
const STORAGE_KEY = 'dineease-cart';

function load() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const [items, dispatch] = useReducer(cartReducer, undefined, load);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      return;
    }
  }, [items]);

  const value = useMemo(
    () => ({
      items,
      count: items.reduce((sum, i) => sum + i.quantity, 0),
      subtotal: items.reduce((sum, i) => sum + i.price * i.quantity, 0),
      quantityOf: (id) => items.find((i) => i.menuItemId === id)?.quantity || 0,
      add: (menu, quantity = 1) =>
        dispatch({
          type: 'ADD',
          quantity,
          item: { menuItemId: menu.id, name: menu.name, price: menu.price, categoryId: menu.categoryId },
        }),
      setQuantity: (id, quantity) => dispatch({ type: 'SET_QTY', id, quantity }),
      remove: (id) => dispatch({ type: 'REMOVE', id }),
      clear: () => dispatch({ type: 'CLEAR' }),
    }),
    [items],
  );
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  return useContext(CartContext);
}
