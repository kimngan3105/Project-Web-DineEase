// reducer: takes the old state + an action and returns the new state (never mutates the old state directly)
export function cartReducer(items, action) {
  switch (action.type) {
    case "ADD": {
      const existing = items.find(
        (i) => i.menuItemId === action.item.menuItemId,
      );
      if (existing) {
        return items.map((i) =>
          i === existing
            ? { ...i, quantity: Math.min(i.quantity + action.quantity, 50) }
            : i,
        );
      }
      return [
        ...items,
        { ...action.item, quantity: Math.min(action.quantity, 50) },
      ];
    }
    case "SET_QTY":
      return items.map((i) =>
        i.menuItemId === action.id
          ? { ...i, quantity: Math.max(1, Math.min(action.quantity, 50)) }
          : i,
      );
    case "REMOVE":
      return items.filter((i) => i.menuItemId !== action.id);
    case "CLEAR":
      return [];
    default:
      return items;
  }
}
