const MAX_QUANTITY = 50;
const clamp = (n) => Math.max(1, Math.min(n, MAX_QUANTITY));

export function cartReducer(items, action) {
  switch (action.type) {
    case 'ADD': {
      const existing = items.find((i) => i.menuItemId === action.item.menuItemId);
      if (existing) {
        return items.map((i) => (i === existing ? { ...i, quantity: clamp(i.quantity + action.quantity) } : i));
      }
      return [...items, { ...action.item, quantity: clamp(action.quantity) }];
    }
    case 'SET_QTY':
      return items.map((i) => (i.menuItemId === action.id ? { ...i, quantity: clamp(action.quantity) } : i));
    case 'REMOVE':
      return items.filter((i) => i.menuItemId !== action.id);
    case 'CLEAR':
      return [];
    default:
      return items;
  }
}
