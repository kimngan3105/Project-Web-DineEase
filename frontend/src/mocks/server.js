import { parseSort } from '../utils/sort.js';
import * as seed from './seed.js';
import { ingredients as seedIngredients, recipes as seedRecipes } from './ingredients.js';

const VAT_RATE = 0.1;
const PASSWORD = 'Password123';
const SESSION_KEY = 'dineease-mock-session';
const HOUR = 3600 * 1000;
const DAY = 24 * HOUR;

const TRANSITIONS = {
  PENDING: { CONFIRMED: ['CASHIER', 'MANAGER'], CANCELLED: ['CUSTOMER', 'CASHIER', 'MANAGER'] },
  CONFIRMED: { PREPARING: ['COOK', 'MANAGER'], CANCELLED: ['CASHIER', 'MANAGER'] },
  PREPARING: { READY: ['COOK', 'MANAGER'] },
  READY: { SERVED: ['CASHIER', 'MANAGER'] },
};

const clone = (value) => JSON.parse(JSON.stringify(value));
const iso = (time) => new Date(time).toISOString();
const round = (n) => Math.round(n);

function fail(status, code, message, fieldErrors = []) {
  throw Object.assign(new Error(message), { status, code, fieldErrors });
}

function seededRandom(start) {
  let state = start;
  return () => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return state / 2147483648;
  };
}

function buildDb() {
  const now = Date.now();
  const random = seededRandom(42);
  const db = {
    users: seed.users.map((u) => ({ ...u, locked: false, failedLogins: 0, password: PASSWORD })),
    categories: clone(seed.categories),
    menuItems: seed.menuItems.map((m) => ({
      ...m,
      recipe: (seedRecipes[m.id] || []).map(([ingredientId, quantity]) => ({ ingredientId, quantity })),
    })),
    ingredients: seedIngredients.map((i) => ({ ...i, active: true })),
    tables: clone(seed.tables),
    vouchers: clone(seed.vouchers),
    orders: [],
    shifts: [],
    auditLogs: [],
    nextId: {
      users: 100,
      categories: 100,
      menuItems: 100,
      ingredients: 100,
      tables: 100,
      vouchers: 100,
      orders: 1000,
      shifts: 1,
      auditLogs: 1,
      payments: 1,
    },
  };

  const active = ['PENDING', 'CONFIRMED', 'PREPARING', 'READY', 'SERVED'];
  seed.orders.forEach((o, index) => {
    const isActive = active.includes(o.status);
    const createdAt = isActive
      ? now - (index % 6) * 9 * 60 * 1000 - 4 * 60 * 1000
      : now - (1 + (index % 12)) * DAY - (index % 5) * HOUR;
    db.orders.push({
      ...o,
      createdAt: iso(createdAt),
      paidAt: o.status === 'PAID' ? iso(createdAt + 50 * 60 * 1000) : null,
      cancelledAt: o.status === 'CANCELLED' ? iso(createdAt + 10 * 60 * 1000) : null,
    });
    if (isActive && o.tableId) {
      const table = db.tables.find((t) => t.id === o.tableId);
      if (table) table.status = 'OCCUPIED';
    }
  });

  const available = db.menuItems.filter((m) => m.active && m.available);
  for (let i = 0; i < 90; i += 1) {
    const createdAt = now - Math.floor(random() * 14) * DAY - (8 + Math.floor(random() * 12)) * HOUR;
    const count = 1 + Math.floor(random() * 4);
    const picked = new Map();
    for (let k = 0; k < count; k += 1) {
      const item = available[Math.floor(random() * available.length)];
      picked.set(item.id, (picked.get(item.id) || 0) + 1 + Math.floor(random() * 2));
    }
    const items = [...picked].map(([id, quantity]) => {
      const item = db.menuItems.find((m) => m.id === id);
      return { menuItemId: id, name: item.name, quantity, unitPrice: item.price };
    });
    const subtotal = items.reduce((s, it) => s + it.unitPrice * it.quantity, 0);
    const vat = round(subtotal * VAT_RATE);
    const id = db.nextId.orders++;
    const dineIn = random() > 0.35;
    const customers = db.users.filter((u) => u.role === 'CUSTOMER');
    db.orders.push({
      id,
      orderCode: `DE-${new Date(createdAt).toISOString().slice(0, 10).replaceAll('-', '')}-${String(id).padStart(4, '0')}`,
      customerId: customers[Math.floor(random() * customers.length)].id,
      orderType: dineIn ? 'DINE_IN' : 'TAKEAWAY',
      tableId: dineIn ? 1 + Math.floor(random() * 8) : null,
      status: 'PAID',
      paymentMethod: ['CASH', 'CARD', 'TRANSFER'][Math.floor(random() * 3)],
      voucherId: null,
      subtotal,
      discount: 0,
      vat,
      total: subtotal + vat,
      note: '',
      cancelReason: null,
      items,
      createdAt: iso(createdAt),
      paidAt: iso(createdAt + 45 * 60 * 1000),
      cancelledAt: null,
    });
  }

  const staff = db.users.filter((u) => u.role !== 'CUSTOMER');
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  for (let d = -2; d < 5; d += 1) {
    staff.forEach((u, index) => {
      const startHour = index % 2 === 0 ? 8 : 14;
      const start = today.getTime() + d * DAY + startHour * HOUR;
      db.shifts.push({
        id: db.nextId.shifts++,
        userId: u.id,
        startAt: iso(start),
        endAt: iso(start + 8 * HOUR),
        note: '',
        active: true,
      });
    });
  }

  const actions = ['LOGIN', 'UPDATE_MENU_ITEM', 'RESTOCK_INGREDIENT', 'UPDATE_ORDER_STATUS', 'CREATE_SHIFT'];
  for (let i = 0; i < 40; i += 1) {
    const action = actions[i % actions.length];
    db.auditLogs.push({
      id: db.nextId.auditLogs++,
      userId: staff[i % staff.length].id,
      action,
      entityType: {
        LOGIN: 'USER',
        UPDATE_MENU_ITEM: 'MENU_ITEM',
        RESTOCK_INGREDIENT: 'INGREDIENT',
        UPDATE_ORDER_STATUS: 'ORDER',
        CREATE_SHIFT: 'SHIFT',
      }[action],
      entityId: 1 + (i % 20),
      details: null,
      ipAddress: '127.0.0.1',
      createdAt: iso(now - i * 3 * HOUR),
    });
  }
  return db;
}

let db = buildDb();

function sessionUser() {
  try {
    const id = Number(sessionStorage.getItem(SESSION_KEY));
    return db.users.find((u) => u.id === id) || null;
  } catch {
    return null;
  }
}

function publicUser(u) {
  if (!u) return null;
  const { password, failedLogins, ...rest } = u;
  return rest;
}

function requireUser(roles) {
  const user = sessionUser();
  if (!user) fail(401, 'UNAUTHORIZED', 'Please log in to continue.');
  if (roles && !roles.includes(user.role)) fail(403, 'FORBIDDEN', 'You do not have permission to do this.');
  return user;
}

function audit(user, action, entityType, entityId, details = null) {
  db.auditLogs.unshift({
    id: db.nextId.auditLogs++,
    userId: user?.id ?? null,
    action,
    entityType,
    entityId,
    details,
    ipAddress: '127.0.0.1',
    createdAt: iso(Date.now()),
  });
}

function paginate(list, query, defaultSort = 'id,desc') {
  const page = Math.max(0, Number(query.page ?? 0));
  const size = Math.min(100, Math.max(1, Number(query.size ?? 10)));
  const keys = parseSort(query.sort).length ? parseSort(query.sort) : parseSort(defaultSort);
  const sorted = [...list].sort((a, b) => {
    for (const { field, dir } of keys) {
      const x = a[field];
      const y = b[field];
      if (x === y) continue;
      if (x === null || x === undefined) return 1;
      if (y === null || y === undefined) return -1;
      const result = typeof x === 'string' ? x.localeCompare(y, 'vi') : x - y;
      if (result !== 0) return dir === 'desc' ? -result : result;
    }
    return 0;
  });
  return {
    content: sorted.slice(page * size, page * size + size),
    page,
    size,
    totalElements: sorted.length,
    totalPages: Math.max(1, Math.ceil(sorted.length / size)),
  };
}

const plain = (text) =>
  String(text ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
const matches = (text, q) => !q || plain(text).includes(plain(q));

function inStock(item, quantity = 1) {
  return item.recipe.every((line) => {
    const ingredient = db.ingredients.find((i) => i.id === line.ingredientId);
    return ingredient && ingredient.active && ingredient.stock >= line.quantity * quantity;
  });
}

function menuView(item) {
  const category = db.categories.find((c) => c.id === item.categoryId);
  return {
    id: item.id,
    categoryId: item.categoryId,
    categoryName: category?.name,
    name: item.name,
    nameVi: item.nameVi || null,
    description: item.description,
    price: item.price,
    imageUrl: item.imageUrl || null,
    available: item.available && inStock(item),
    manuallyAvailable: item.available,
    active: item.active,
    recipe: item.recipe.map((line) => ({
      ...line,
      ingredientName: db.ingredients.find((i) => i.id === line.ingredientId)?.name,
      unit: db.ingredients.find((i) => i.id === line.ingredientId)?.unit,
    })),
  };
}

function voucherStatus(v) {
  const now = Date.now();
  if (!v.active) return 'DISABLED';
  if (new Date(v.validFrom).getTime() > now) return 'UPCOMING';
  if (new Date(v.validTo).getTime() < now) return 'EXPIRED';
  return 'ACTIVE';
}

function voucherDiscount(v, subtotal) {
  const raw = v.type === 'PERCENT' ? (subtotal * v.value) / 100 : v.value;
  return round(Math.min(raw, v.maxDiscount ?? raw, subtotal));
}

function checkVoucher(code, subtotal, orderType, user) {
  const v = db.vouchers.find(
    (x) =>
      x.code ===
      String(code || '')
        .trim()
        .toUpperCase(),
  );
  if (!v || !v.active) fail(400, 'VOUCHER_NOT_FOUND', 'This code does not exist or is no longer available.');
  const status = voucherStatus(v);
  if (status === 'UPCOMING')
    fail(400, 'VOUCHER_NOT_STARTED', `This code starts on ${new Date(v.validFrom).toLocaleDateString('en-GB')}.`);
  if (status === 'EXPIRED') fail(400, 'VOUCHER_EXPIRED', 'This code has expired.');
  if (subtotal < v.minSubtotal)
    fail(
      400,
      'VOUCHER_MIN_SUBTOTAL',
      `This code needs an order of at least ${v.minSubtotal.toLocaleString('en-US')} VND.`,
    );
  if (v.orderType && v.orderType !== orderType)
    fail(
      400,
      'VOUCHER_ORDER_TYPE',
      v.orderType === 'TAKEAWAY' ? 'This code is for takeaway orders only.' : 'This code is for dine-in orders only.',
    );
  if (v.firstOrderOnly && user && db.orders.some((o) => o.customerId === user.id && o.status !== 'CANCELLED'))
    fail(400, 'VOUCHER_FIRST_ORDER', 'This code is for your first order only.');
  return v;
}

function orderView(o) {
  const customer = db.users.find((u) => u.id === o.customerId);
  const table = db.tables.find((t) => t.id === o.tableId);
  const voucher = db.vouchers.find((v) => v.id === o.voucherId);
  return {
    ...o,
    customerName: customer?.fullName,
    customerPhone: customer?.phone,
    tableCode: table?.code ?? null,
    voucherCode: voucher?.code ?? null,
    items: o.items.map((it) => ({ ...it, lineTotal: it.unitPrice * it.quantity })),
  };
}

function changeStock(items, direction) {
  items.forEach((it) => {
    const item = db.menuItems.find((m) => m.id === it.menuItemId);
    item?.recipe.forEach((line) => {
      const ingredient = db.ingredients.find((i) => i.id === line.ingredientId);
      if (ingredient)
        ingredient.stock = Math.max(0, +(ingredient.stock + direction * line.quantity * it.quantity).toFixed(3));
    });
  });
}

function releaseTable(order) {
  if (!order.tableId) return;
  const stillUsed = db.orders.some(
    (o) => o.id !== order.id && o.tableId === order.tableId && !['PAID', 'CANCELLED'].includes(o.status),
  );
  const table = db.tables.find((t) => t.id === order.tableId);
  if (table && !stillUsed) table.status = 'AVAILABLE';
}

function expirePendingOrders() {
  const limit = Date.now() - 30 * 60 * 1000;
  db.orders.forEach((o) => {
    if (o.status === 'PENDING' && new Date(o.createdAt).getTime() < limit && o.autoCancel) {
      o.status = 'CANCELLED';
      o.cancelReason = 'Not confirmed within 30 minutes';
      o.cancelledAt = iso(Date.now());
      changeStock(o.items, 1);
      releaseTable(o);
    }
  });
}

function requireFields(body, fields) {
  const errors = fields
    .filter((f) => body[f] === undefined || body[f] === null || String(body[f]).trim() === '')
    .map((field) => ({ field, message: 'This field is required' }));
  if (errors.length) fail(400, 'VALIDATION_FAILED', 'Please check the highlighted fields.', errors);
}

const routes = [];
const route = (method, pattern, handler) => {
  const keys = [];
  const regex = new RegExp(
    `^${pattern.replace(/:(\w+)/g, (_, key) => {
      keys.push(key);
      return '([^/]+)';
    })}$`,
  );
  routes.push({ method, regex, keys, handler });
};

route('GET', '/auth/me', () => {
  const user = sessionUser();
  if (!user) fail(401, 'UNAUTHORIZED', 'Not logged in');
  return publicUser(user);
});

route('POST', '/auth/login', ({ body }) => {
  const user = db.users.find(
    (u) =>
      u.email.toLowerCase() ===
      String(body.email || '')
        .trim()
        .toLowerCase(),
  );
  if (user?.locked)
    fail(423, 'ACCOUNT_LOCKED', 'This account is locked after 5 failed attempts. Please try again in 15 minutes.');
  if (!user || user.password !== body.password) {
    if (user) {
      user.failedLogins += 1;
      if (user.failedLogins >= 5) user.locked = true;
    }
    fail(401, 'BAD_CREDENTIALS', 'Email or password is incorrect.');
  }
  if (!user.active) fail(403, 'ACCOUNT_DISABLED', 'This account has been disabled.');
  user.failedLogins = 0;
  sessionStorage.setItem(SESSION_KEY, String(user.id));
  audit(user, 'LOGIN', 'USER', user.id);
  return publicUser(user);
});

route('POST', '/auth/logout', () => {
  sessionStorage.removeItem(SESSION_KEY);
  return null;
});

route('POST', '/auth/register', ({ body }) => {
  requireFields(body, ['fullName', 'email', 'phone', 'password']);
  if (db.users.some((u) => u.email.toLowerCase() === body.email.trim().toLowerCase()))
    fail(409, 'EMAIL_TAKEN', 'This email is already registered.', [
      { field: 'email', message: 'This email is already registered' },
    ]);
  const user = {
    id: db.nextId.users++,
    fullName: body.fullName.trim(),
    email: body.email.trim(),
    phone: body.phone.trim(),
    address: body.address?.trim() || null,
    role: 'CUSTOMER',
    active: true,
    locked: false,
    failedLogins: 0,
    password: body.password,
    createdAt: iso(Date.now()),
  };
  db.users.push(user);
  return publicUser(user);
});

route('GET', '/users/me', () => publicUser(requireUser()));

route('PUT', '/users/me', ({ body }) => {
  const user = requireUser();
  requireFields(body, ['fullName', 'phone']);
  Object.assign(user, {
    fullName: body.fullName.trim(),
    phone: body.phone.trim(),
    address: body.address?.trim() || null,
  });
  return publicUser(user);
});

route('PUT', '/users/me/password', ({ body }) => {
  const user = requireUser();
  if (user.password !== body.currentPassword)
    fail(400, 'WRONG_PASSWORD', 'Current password is incorrect.', [
      { field: 'currentPassword', message: 'Current password is incorrect' },
    ]);
  user.password = body.newPassword;
  audit(user, 'CHANGE_PASSWORD', 'USER', user.id);
  return null;
});

route('GET', '/categories', () =>
  db.categories
    .filter((c) => c.active)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((c) => ({ ...c, itemCount: db.menuItems.filter((m) => m.categoryId === c.id && m.active).length })),
);

route('GET', '/categories/manage', () => {
  requireUser(['MANAGER']);
  return db.categories
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((c) => ({ ...c, itemCount: db.menuItems.filter((m) => m.categoryId === c.id && m.active).length }));
});

route('POST', '/categories', ({ body }) => {
  const user = requireUser(['MANAGER']);
  requireFields(body, ['name']);
  if (db.categories.some((c) => c.name.toLowerCase() === body.name.trim().toLowerCase()))
    fail(409, 'DUPLICATE', 'A category with this name already exists.', [
      { field: 'name', message: 'Name already exists' },
    ]);
  const category = {
    id: db.nextId.categories++,
    name: body.name.trim(),
    description: body.description || '',
    sortOrder: Number(body.sortOrder) || db.categories.length + 1,
    active: true,
  };
  db.categories.push(category);
  audit(user, 'CREATE_CATEGORY', 'CATEGORY', category.id);
  return category;
});

route('PUT', '/categories/:id', ({ params, body }) => {
  const user = requireUser(['MANAGER']);
  const category =
    db.categories.find((c) => c.id === Number(params.id)) || fail(404, 'NOT_FOUND', 'Category not found.');
  requireFields(body, ['name']);
  Object.assign(category, {
    name: body.name.trim(),
    description: body.description || '',
    sortOrder: Number(body.sortOrder) || category.sortOrder,
    active: body.active ?? category.active,
  });
  audit(user, 'UPDATE_CATEGORY', 'CATEGORY', category.id);
  return category;
});

route('DELETE', '/categories/:id', ({ params }) => {
  const user = requireUser(['MANAGER']);
  const category =
    db.categories.find((c) => c.id === Number(params.id)) || fail(404, 'NOT_FOUND', 'Category not found.');
  if (db.menuItems.some((m) => m.categoryId === category.id && m.active))
    fail(409, 'CATEGORY_IN_USE', 'Move or remove the dishes in this category first.');
  category.active = false;
  audit(user, 'DELETE_CATEGORY', 'CATEGORY', category.id);
  return null;
});

route('GET', '/menu-items', ({ query }) =>
  db.menuItems
    .filter((m) => m.active && db.categories.find((c) => c.id === m.categoryId)?.active)
    .filter((m) => !query.categoryId || m.categoryId === Number(query.categoryId))
    .filter((m) => matches(`${m.name} ${m.nameVi || ''} ${m.description}`, query.q))
    .map(menuView),
);

route('GET', '/menu-items/manage', ({ query }) => {
  requireUser(['MANAGER']);
  const list = db.menuItems
    .filter((m) => (query.status === 'DELETED' ? !m.active : m.active))
    .filter((m) => !query.categoryId || m.categoryId === Number(query.categoryId))
    .filter((m) => matches(`${m.name} ${m.nameVi || ''}`, query.q))
    .filter((m) => !query.minPrice || m.price >= Number(query.minPrice))
    .filter((m) => !query.maxPrice || m.price <= Number(query.maxPrice))
    .map(menuView)
    .filter((m) => query.available === undefined || query.available === '' || String(m.available) === query.available);
  return paginate(list, query, 'name,asc');
});

route('GET', '/menu-items/:id', ({ params }) =>
  menuView(db.menuItems.find((m) => m.id === Number(params.id)) || fail(404, 'NOT_FOUND', 'Dish not found.')),
);

function saveMenuItem(item, body) {
  requireFields(body, ['name', 'categoryId', 'price']);
  if (Number(body.price) < 0)
    fail(400, 'VALIDATION_FAILED', 'Please check the highlighted fields.', [
      { field: 'price', message: 'Price cannot be negative' },
    ]);
  if (db.menuItems.some((m) => m.id !== item.id && m.name.toLowerCase() === body.name.trim().toLowerCase()))
    fail(409, 'DUPLICATE', 'A dish with this name already exists.', [
      { field: 'name', message: 'Name already exists' },
    ]);
  Object.assign(item, {
    name: body.name.trim(),
    nameVi: body.nameVi?.trim() || null,
    categoryId: Number(body.categoryId),
    price: Number(body.price),
    description: body.description || '',
    imageUrl: body.imageUrl || null,
    available: body.available ?? true,
    recipe: (body.recipe || [])
      .filter((r) => r.ingredientId && Number(r.quantity) > 0)
      .map((r) => ({ ingredientId: Number(r.ingredientId), quantity: Number(r.quantity) })),
  });
}

route('POST', '/menu-items', ({ body }) => {
  const user = requireUser(['MANAGER']);
  const item = { id: db.nextId.menuItems++, active: true, recipe: [] };
  saveMenuItem(item, body);
  db.menuItems.push(item);
  audit(user, 'CREATE_MENU_ITEM', 'MENU_ITEM', item.id);
  return menuView(item);
});

route('PUT', '/menu-items/:id', ({ params, body }) => {
  const user = requireUser(['MANAGER']);
  const item = db.menuItems.find((m) => m.id === Number(params.id)) || fail(404, 'NOT_FOUND', 'Dish not found.');
  saveMenuItem(item, body);
  audit(user, 'UPDATE_MENU_ITEM', 'MENU_ITEM', item.id);
  return menuView(item);
});

route('PATCH', '/menu-items/:id/availability', ({ params, body }) => {
  const user = requireUser(['MANAGER', 'COOK']);
  const item = db.menuItems.find((m) => m.id === Number(params.id)) || fail(404, 'NOT_FOUND', 'Dish not found.');
  item.available = Boolean(body.available);
  audit(user, 'UPDATE_MENU_ITEM', 'MENU_ITEM', item.id, { available: item.available });
  return menuView(item);
});

route('DELETE', '/menu-items/:id', ({ params }) => {
  const user = requireUser(['MANAGER']);
  const item = db.menuItems.find((m) => m.id === Number(params.id)) || fail(404, 'NOT_FOUND', 'Dish not found.');
  item.active = false;
  audit(user, 'DELETE_MENU_ITEM', 'MENU_ITEM', item.id);
  return null;
});

route('PATCH', '/menu-items/:id/restore', ({ params }) => {
  const user = requireUser(['MANAGER']);
  const item = db.menuItems.find((m) => m.id === Number(params.id)) || fail(404, 'NOT_FOUND', 'Dish not found.');
  item.active = true;
  audit(user, 'RESTORE_MENU_ITEM', 'MENU_ITEM', item.id);
  return menuView(item);
});

const ingredientView = (i) => ({
  ...i,
  lowStock: i.stock < i.reorderLevel,
  usedIn: db.menuItems.filter((m) => m.active && m.recipe.some((r) => r.ingredientId === i.id)).length,
});

route('GET', '/ingredients', ({ query }) => {
  requireUser(['MANAGER', 'COOK']);
  const list = db.ingredients
    .filter((i) => i.active)
    .filter((i) => matches(i.name, query.q))
    .filter((i) => !query.unit || i.unit === query.unit)
    .map(ingredientView)
    .filter((i) => query.lowStock !== 'true' || i.lowStock);
  if (query.all === 'true') return list.sort((a, b) => a.name.localeCompare(b.name));
  return paginate(list, query, 'name,asc');
});

function saveIngredient(ingredient, body) {
  requireFields(body, ['name', 'unit']);
  if (
    db.ingredients.some(
      (i) => i.id !== ingredient.id && i.active && i.name.toLowerCase() === body.name.trim().toLowerCase(),
    )
  )
    fail(409, 'DUPLICATE', 'An ingredient with this name already exists.', [
      { field: 'name', message: 'Name already exists' },
    ]);
  Object.assign(ingredient, {
    name: body.name.trim(),
    unit: body.unit,
    stock: Number(body.stock ?? ingredient.stock ?? 0),
    reorderLevel: Number(body.reorderLevel ?? 0),
  });
}

route('POST', '/ingredients', ({ body }) => {
  const user = requireUser(['MANAGER']);
  const ingredient = { id: db.nextId.ingredients++, active: true };
  saveIngredient(ingredient, body);
  db.ingredients.push(ingredient);
  audit(user, 'CREATE_INGREDIENT', 'INGREDIENT', ingredient.id);
  return ingredientView(ingredient);
});

route('PUT', '/ingredients/:id', ({ params, body }) => {
  const user = requireUser(['MANAGER']);
  const ingredient =
    db.ingredients.find((i) => i.id === Number(params.id)) || fail(404, 'NOT_FOUND', 'Ingredient not found.');
  saveIngredient(ingredient, body);
  audit(user, 'UPDATE_INGREDIENT', 'INGREDIENT', ingredient.id);
  return ingredientView(ingredient);
});

route('POST', '/ingredients/:id/restock', ({ params, body }) => {
  const user = requireUser(['MANAGER', 'COOK']);
  const ingredient =
    db.ingredients.find((i) => i.id === Number(params.id)) || fail(404, 'NOT_FOUND', 'Ingredient not found.');
  const quantity = Number(body.quantity);
  if (!(quantity > 0))
    fail(400, 'VALIDATION_FAILED', 'Please check the highlighted fields.', [
      { field: 'quantity', message: 'Enter a quantity above 0' },
    ]);
  ingredient.stock = +(ingredient.stock + quantity).toFixed(3);
  audit(user, 'RESTOCK_INGREDIENT', 'INGREDIENT', ingredient.id, { quantity });
  return ingredientView(ingredient);
});

route('DELETE', '/ingredients/:id', ({ params }) => {
  const user = requireUser(['MANAGER']);
  const ingredient =
    db.ingredients.find((i) => i.id === Number(params.id)) || fail(404, 'NOT_FOUND', 'Ingredient not found.');
  if (db.menuItems.some((m) => m.active && m.recipe.some((r) => r.ingredientId === ingredient.id)))
    fail(409, 'INGREDIENT_IN_USE', 'This ingredient is used in a recipe. Remove it from those dishes first.');
  ingredient.active = false;
  audit(user, 'DELETE_INGREDIENT', 'INGREDIENT', ingredient.id);
  return null;
});

route('GET', '/tables', () =>
  db.tables.filter((t) => t.active).sort((a, b) => a.code.localeCompare(b.code, 'en', { numeric: true })),
);

route('POST', '/tables', ({ body }) => {
  const user = requireUser(['MANAGER']);
  requireFields(body, ['code', 'capacity']);
  if (db.tables.some((t) => t.active && t.code.toLowerCase() === body.code.trim().toLowerCase()))
    fail(409, 'DUPLICATE', 'A table with this code already exists.', [
      { field: 'code', message: 'Code already exists' },
    ]);
  const table = {
    id: db.nextId.tables++,
    code: body.code.trim().toUpperCase(),
    capacity: Number(body.capacity),
    status: 'AVAILABLE',
    active: true,
  };
  db.tables.push(table);
  audit(user, 'CREATE_TABLE', 'TABLE', table.id);
  return table;
});

route('PUT', '/tables/:id', ({ params, body }) => {
  const user = requireUser(['MANAGER', 'CASHIER']);
  const table = db.tables.find((t) => t.id === Number(params.id)) || fail(404, 'NOT_FOUND', 'Table not found.');
  Object.assign(table, {
    code: body.code ? body.code.trim().toUpperCase() : table.code,
    capacity: Number(body.capacity ?? table.capacity),
    status: body.status ?? table.status,
  });
  audit(user, 'UPDATE_TABLE', 'TABLE', table.id);
  return table;
});

route('DELETE', '/tables/:id', ({ params }) => {
  const user = requireUser(['MANAGER']);
  const table = db.tables.find((t) => t.id === Number(params.id)) || fail(404, 'NOT_FOUND', 'Table not found.');
  if (table.status === 'OCCUPIED') fail(409, 'TABLE_IN_USE', 'This table has an open order.');
  table.active = false;
  audit(user, 'DELETE_TABLE', 'TABLE', table.id);
  return null;
});

route('GET', '/vouchers', () =>
  db.vouchers.map((v) => ({ ...v, status: voucherStatus(v) })).filter((v) => ['ACTIVE', 'UPCOMING'].includes(v.status)),
);

route('GET', '/vouchers/manage', ({ query }) => {
  requireUser(['MANAGER']);
  const list = db.vouchers
    .map((v) => ({
      ...v,
      status: voucherStatus(v),
      used: db.orders.filter((o) => o.voucherId === v.id && o.status !== 'CANCELLED').length,
    }))
    .filter((v) => matches(`${v.code} ${v.title}`, query.q))
    .filter((v) => !query.status || v.status === query.status);
  return paginate(list, query, 'validTo,desc');
});

function saveVoucher(voucher, body) {
  requireFields(body, ['code', 'title', 'type', 'value', 'validFrom', 'validTo']);
  const code = body.code.trim().toUpperCase();
  if (db.vouchers.some((v) => v.id !== voucher.id && v.code === code))
    fail(409, 'DUPLICATE', 'This code already exists.', [{ field: 'code', message: 'Code already exists' }]);
  if (new Date(body.validTo) <= new Date(body.validFrom))
    fail(400, 'VALIDATION_FAILED', 'Please check the highlighted fields.', [
      { field: 'validTo', message: 'End date must be after the start date' },
    ]);
  Object.assign(voucher, {
    code,
    title: body.title.trim(),
    description: body.description || '',
    type: body.type,
    value: Number(body.value),
    maxDiscount: body.maxDiscount ? Number(body.maxDiscount) : null,
    minSubtotal: Number(body.minSubtotal || 0),
    orderType: body.orderType || null,
    firstOrderOnly: Boolean(body.firstOrderOnly),
    validFrom: new Date(body.validFrom).toISOString(),
    validTo: new Date(body.validTo).toISOString(),
    active: body.active ?? true,
    featured: Boolean(body.featured),
  });
}

route('POST', '/vouchers', ({ body }) => {
  const user = requireUser(['MANAGER']);
  const voucher = { id: db.nextId.vouchers++ };
  saveVoucher(voucher, body);
  db.vouchers.push(voucher);
  audit(user, 'CREATE_VOUCHER', 'VOUCHER', voucher.id);
  return voucher;
});

route('PUT', '/vouchers/:id', ({ params, body }) => {
  const user = requireUser(['MANAGER']);
  const voucher = db.vouchers.find((v) => v.id === Number(params.id)) || fail(404, 'NOT_FOUND', 'Voucher not found.');
  saveVoucher(voucher, body);
  audit(user, 'UPDATE_VOUCHER', 'VOUCHER', voucher.id);
  return voucher;
});

route('POST', '/vouchers/validate', ({ body }) => {
  const v = checkVoucher(body.code, Number(body.subtotal), body.orderType, sessionUser());
  return { code: v.code, title: v.title, discount: voucherDiscount(v, Number(body.subtotal)) };
});

route('POST', '/orders', ({ body }) => {
  const user = requireUser(['CUSTOMER']);
  const lines = (body.items || []).filter((i) => Number(i.quantity) > 0);
  if (!lines.length) fail(400, 'EMPTY_ORDER', 'Your order has no dishes.');
  if (body.orderType === 'DINE_IN' && !body.tableId)
    fail(400, 'VALIDATION_FAILED', 'Please choose a table.', [{ field: 'tableId', message: 'Please choose a table' }]);
  const items = lines.map((l) => {
    const item = db.menuItems.find((m) => m.id === Number(l.menuItemId) && m.active);
    if (!item || !item.available) fail(409, 'ITEM_UNAVAILABLE', `${item?.name || 'A dish'} is no longer available.`);
    if (!inStock(item, Number(l.quantity)))
      fail(
        409,
        'OUT_OF_STOCK',
        `Not enough ingredients left for ${l.quantity} × ${item.name}. Please lower the quantity.`,
      );
    return { menuItemId: item.id, name: item.name, quantity: Number(l.quantity), unitPrice: item.price };
  });
  const subtotal = items.reduce((s, it) => s + it.unitPrice * it.quantity, 0);
  let voucher = null;
  let discount = 0;
  if (body.voucherCode) {
    voucher = checkVoucher(body.voucherCode, subtotal, body.orderType, user);
    discount = voucherDiscount(voucher, subtotal);
  }
  const vat = round((subtotal - discount) * VAT_RATE);
  const id = db.nextId.orders++;
  const now = Date.now();
  const order = {
    id,
    orderCode: `DE-${new Date(now).toISOString().slice(0, 10).replaceAll('-', '')}-${String(id).padStart(4, '0')}`,
    customerId: user.id,
    orderType: body.orderType,
    tableId: body.orderType === 'DINE_IN' ? Number(body.tableId) : null,
    status: 'PENDING',
    paymentMethod: body.paymentMethod || 'CASH',
    voucherId: voucher?.id ?? null,
    subtotal,
    discount,
    vat,
    total: subtotal - discount + vat,
    note: (body.note || '').slice(0, 500),
    cancelReason: null,
    items,
    createdAt: iso(now),
    paidAt: null,
    cancelledAt: null,
    autoCancel: true,
  };
  changeStock(items, -1);
  db.orders.push(order);
  if (order.tableId) {
    const table = db.tables.find((t) => t.id === order.tableId);
    if (table) table.status = 'OCCUPIED';
  }
  return orderView(order);
});

route('GET', '/orders/my', ({ query }) => {
  const user = requireUser(['CUSTOMER']);
  expirePendingOrders();
  const finals = ['PAID', 'CANCELLED'];
  return db.orders
    .filter((o) => o.customerId === user.id)
    .filter((o) => !query.scope || (query.scope === 'active' ? !finals.includes(o.status) : finals.includes(o.status)))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map(orderView);
});

route('GET', '/orders/kitchen', () => {
  requireUser(['COOK', 'MANAGER', 'CASHIER']);
  expirePendingOrders();
  return db.orders
    .filter((o) => ['CONFIRMED', 'PREPARING', 'READY'].includes(o.status))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .map(orderView);
});

route('GET', '/orders', ({ query }) => {
  requireUser(['MANAGER', 'CASHIER', 'COOK']);
  expirePendingOrders();
  const from = query.from ? new Date(`${query.from}T00:00:00`).getTime() : null;
  const to = query.to ? new Date(`${query.to}T23:59:59`).getTime() : null;
  const statuses = query.status ? String(query.status).split(',') : null;
  const list = db.orders
    .filter((o) => !statuses || statuses.includes(o.status))
    .filter((o) => !query.orderType || o.orderType === query.orderType)
    .filter((o) => !query.paymentMethod || o.paymentMethod === query.paymentMethod)
    .filter((o) => !from || new Date(o.createdAt).getTime() >= from)
    .filter((o) => !to || new Date(o.createdAt).getTime() <= to)
    .map(orderView)
    .filter((o) => matches(`${o.orderCode} ${o.customerName} ${o.tableCode || ''}`, query.q));
  return paginate(list, query, 'createdAt,desc');
});

route('GET', '/orders/:id', ({ params }) => {
  const user = requireUser();
  expirePendingOrders();
  const order = db.orders.find((o) => o.id === Number(params.id)) || fail(404, 'NOT_FOUND', 'Order not found.');
  if (user.role === 'CUSTOMER' && order.customerId !== user.id) fail(404, 'NOT_FOUND', 'Order not found.');
  return orderView(order);
});

route('PATCH', '/orders/:id/status', ({ params, body }) => {
  const user = requireUser();
  const order = db.orders.find((o) => o.id === Number(params.id)) || fail(404, 'NOT_FOUND', 'Order not found.');
  if (user.role === 'CUSTOMER' && order.customerId !== user.id) fail(404, 'NOT_FOUND', 'Order not found.');
  const allowed = TRANSITIONS[order.status]?.[body.status];
  if (!allowed)
    fail(
      409,
      'INVALID_TRANSITION',
      `An order that is ${order.status.toLowerCase()} cannot move to ${String(body.status).toLowerCase()}.`,
    );
  if (!allowed.includes(user.role)) fail(403, 'FORBIDDEN', 'Your role cannot make this change.');
  order.status = body.status;
  if (body.status === 'CONFIRMED') order.confirmedAt = iso(Date.now());
  if (body.status === 'CANCELLED') {
    order.cancelledAt = iso(Date.now());
    order.cancelReason = body.reason || (user.role === 'CUSTOMER' ? 'Cancelled by customer' : 'Cancelled by staff');
    changeStock(order.items, 1);
    releaseTable(order);
  }
  audit(user, 'UPDATE_ORDER_STATUS', 'ORDER', order.id, { status: body.status });
  return orderView(order);
});

route('POST', '/orders/:id/payment', ({ params, body }) => {
  const user = requireUser(['CASHIER', 'MANAGER']);
  const order = db.orders.find((o) => o.id === Number(params.id)) || fail(404, 'NOT_FOUND', 'Order not found.');
  if (order.status !== 'SERVED') fail(409, 'INVALID_TRANSITION', 'Only served orders can be paid.');
  const method = body.method || order.paymentMethod;
  const received = method === 'CASH' ? Number(body.receivedAmount) : order.total;
  if (!(received >= order.total))
    fail(400, 'VALIDATION_FAILED', 'Please check the highlighted fields.', [
      { field: 'receivedAmount', message: 'Amount received is less than the total' },
    ]);
  order.status = 'PAID';
  order.paymentMethod = method;
  order.paidAt = iso(Date.now());
  order.payment = {
    id: db.nextId.payments++,
    method,
    amount: order.total,
    receivedAmount: received,
    changeAmount: received - order.total,
    cashierId: user.id,
    paidAt: order.paidAt,
  };
  releaseTable(order);
  audit(user, 'RECORD_PAYMENT', 'ORDER', order.id, { method });
  return orderView(order);
});

route('GET', '/dashboard/summary', ({ query }) => {
  requireUser(['MANAGER']);
  const days = Math.min(31, Number(query.days || 7));
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const todayStart = start.getTime();
  const rangeStart = todayStart - (days - 1) * DAY;
  const paid = db.orders.filter((o) => o.status === 'PAID');
  const revenueByDay = Array.from({ length: days }, (_, i) => {
    const dayStart = rangeStart + i * DAY;
    const list = paid.filter((o) => {
      const t = new Date(o.paidAt).getTime();
      return t >= dayStart && t < dayStart + DAY;
    });
    return { date: iso(dayStart).slice(0, 10), revenue: list.reduce((s, o) => s + o.total, 0), orders: list.length };
  });
  const inRange = paid.filter((o) => new Date(o.paidAt).getTime() >= rangeStart);
  const counts = new Map();
  inRange.forEach((o) => o.items.forEach((it) => counts.set(it.name, (counts.get(it.name) || 0) + it.quantity)));
  const topItems = [...counts]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, quantity]) => ({ name, quantity }));
  const todayOrders = db.orders.filter((o) => new Date(o.createdAt).getTime() >= todayStart);
  const ordersByStatus = Object.fromEntries(
    ['PENDING', 'CONFIRMED', 'PREPARING', 'READY', 'SERVED', 'PAID', 'CANCELLED'].map((s) => [
      s,
      todayOrders.filter((o) => o.status === s).length,
    ]),
  );
  const rangeRevenue = inRange.reduce((s, o) => s + o.total, 0);
  return {
    revenueToday: revenueByDay[revenueByDay.length - 1].revenue,
    ordersToday: todayOrders.length,
    revenueRange: rangeRevenue,
    averageOrderValue: inRange.length ? round(rangeRevenue / inRange.length) : 0,
    lowStockCount: db.ingredients.filter((i) => i.active && i.stock < i.reorderLevel).length,
    activeOrders: db.orders.filter((o) => !['PAID', 'CANCELLED'].includes(o.status)).length,
    revenueByDay,
    topItems,
    ordersByStatus,
  };
});

route('GET', '/users', ({ query }) => {
  requireUser(['MANAGER']);
  const from = query.createdFrom ? new Date(`${query.createdFrom}T00:00:00`).getTime() : null;
  const to = query.createdTo ? new Date(`${query.createdTo}T23:59:59`).getTime() : null;
  const list = db.users
    .filter((u) => matches(`${u.fullName} ${u.email} ${u.phone || ''}`, query.q))
    .filter((u) => !query.role || u.role === query.role)
    .filter(
      (u) =>
        !query.status ||
        (query.status === 'ACTIVE' ? u.active && !u.locked : query.status === 'LOCKED' ? u.locked : !u.active),
    )
    .filter((u) => !from || new Date(u.createdAt).getTime() >= from)
    .filter((u) => !to || new Date(u.createdAt).getTime() <= to)
    .filter((u) => !query.hasPhone || (query.hasPhone === 'true' ? Boolean(u.phone) : !u.phone))
    .map(publicUser);
  return paginate(list, query, 'createdAt,desc');
});

route('POST', '/users', ({ body }) => {
  const manager = requireUser(['MANAGER']);
  requireFields(body, ['fullName', 'email', 'role', 'password']);
  if (db.users.some((u) => u.email.toLowerCase() === body.email.trim().toLowerCase()))
    fail(409, 'EMAIL_TAKEN', 'This email is already registered.', [
      { field: 'email', message: 'This email is already registered' },
    ]);
  const user = {
    id: db.nextId.users++,
    fullName: body.fullName.trim(),
    email: body.email.trim(),
    phone: body.phone || null,
    address: null,
    role: body.role,
    active: true,
    locked: false,
    failedLogins: 0,
    password: body.password,
    createdAt: iso(Date.now()),
  };
  db.users.push(user);
  audit(manager, 'CREATE_USER', 'USER', user.id, { role: user.role });
  return publicUser(user);
});

route('PUT', '/users/:id', ({ params, body }) => {
  const manager = requireUser(['MANAGER']);
  const user = db.users.find((u) => u.id === Number(params.id)) || fail(404, 'NOT_FOUND', 'User not found.');
  if (user.id === manager.id && body.role && body.role !== user.role)
    fail(409, 'SELF_ROLE', 'You cannot change your own role.');
  Object.assign(user, {
    fullName: body.fullName?.trim() || user.fullName,
    phone: body.phone ?? user.phone,
    role: body.role || user.role,
  });
  audit(manager, 'UPDATE_USER', 'USER', user.id, { role: user.role });
  return publicUser(user);
});

route('PATCH', '/users/:id/status', ({ params, body }) => {
  const manager = requireUser(['MANAGER']);
  const user = db.users.find((u) => u.id === Number(params.id)) || fail(404, 'NOT_FOUND', 'User not found.');
  if (user.id === manager.id) fail(409, 'SELF_DISABLE', 'You cannot disable your own account.');
  if (body.unlock) {
    user.locked = false;
    user.failedLogins = 0;
  }
  if (body.active !== undefined) user.active = Boolean(body.active);
  audit(manager, body.unlock ? 'UNLOCK_USER' : body.active ? 'ENABLE_USER' : 'DISABLE_USER', 'USER', user.id);
  return publicUser(user);
});

route('GET', '/shifts', ({ query }) => {
  requireUser(['MANAGER', 'COOK', 'CASHIER']);
  const from = query.from ? new Date(`${query.from}T00:00:00`).getTime() : -Infinity;
  const to = query.to ? new Date(`${query.to}T23:59:59`).getTime() : Infinity;
  return db.shifts
    .filter((s) => s.active)
    .filter((s) => !query.userId || s.userId === Number(query.userId))
    .filter((s) => new Date(s.startAt).getTime() >= from && new Date(s.startAt).getTime() <= to)
    .sort((a, b) => a.startAt.localeCompare(b.startAt))
    .map((s) => {
      const u = db.users.find((x) => x.id === s.userId);
      return { ...s, userName: u?.fullName, userRole: u?.role };
    });
});

function saveShift(shift, body) {
  requireFields(body, ['userId', 'startAt', 'endAt']);
  const start = new Date(body.startAt).getTime();
  const end = new Date(body.endAt).getTime();
  if (!(end > start))
    fail(400, 'VALIDATION_FAILED', 'Please check the highlighted fields.', [
      { field: 'endAt', message: 'End time must be after the start time' },
    ]);
  if (end - start > 12 * HOUR)
    fail(400, 'VALIDATION_FAILED', 'Please check the highlighted fields.', [
      { field: 'endAt', message: 'A shift can be at most 12 hours' },
    ]);
  const clash = db.shifts.find(
    (s) =>
      s.active &&
      s.id !== shift.id &&
      s.userId === Number(body.userId) &&
      new Date(s.startAt).getTime() < end &&
      new Date(s.endAt).getTime() > start,
  );
  if (clash)
    fail(
      409,
      'SHIFT_OVERLAP',
      `This person already has a shift from ${new Date(clash.startAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })} to ${new Date(clash.endAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })} that day.`,
    );
  Object.assign(shift, { userId: Number(body.userId), startAt: iso(start), endAt: iso(end), note: body.note || '' });
}

route('POST', '/shifts', ({ body }) => {
  const user = requireUser(['MANAGER']);
  const shift = { id: db.nextId.shifts++, active: true };
  saveShift(shift, body);
  db.shifts.push(shift);
  audit(user, 'CREATE_SHIFT', 'SHIFT', shift.id);
  return shift;
});

route('PUT', '/shifts/:id', ({ params, body }) => {
  const user = requireUser(['MANAGER']);
  const shift = db.shifts.find((s) => s.id === Number(params.id)) || fail(404, 'NOT_FOUND', 'Shift not found.');
  saveShift(shift, body);
  audit(user, 'UPDATE_SHIFT', 'SHIFT', shift.id);
  return shift;
});

route('DELETE', '/shifts/:id', ({ params }) => {
  const user = requireUser(['MANAGER']);
  const shift = db.shifts.find((s) => s.id === Number(params.id)) || fail(404, 'NOT_FOUND', 'Shift not found.');
  shift.active = false;
  audit(user, 'DELETE_SHIFT', 'SHIFT', shift.id);
  return null;
});

route('GET', '/audit-logs', ({ query }) => {
  requireUser(['MANAGER']);
  const from = query.from ? new Date(`${query.from}T00:00:00`).getTime() : null;
  const to = query.to ? new Date(`${query.to}T23:59:59`).getTime() : null;
  const list = db.auditLogs
    .map((l) => ({ ...l, userName: db.users.find((u) => u.id === l.userId)?.fullName || 'System' }))
    .filter((l) => !query.action || l.action === query.action)
    .filter((l) => !query.entityType || l.entityType === query.entityType)
    .filter((l) => !from || new Date(l.createdAt).getTime() >= from)
    .filter((l) => !to || new Date(l.createdAt).getTime() <= to)
    .filter((l) => matches(l.userName, query.q));
  return paginate(list, query, 'createdAt,desc');
});

export async function mockRequest(method, fullPath, body) {
  await new Promise((resolve) => setTimeout(resolve, 180));
  const [path, search = ''] = fullPath.split('?');
  const query = Object.fromEntries(new URLSearchParams(search));
  for (const r of routes) {
    if (r.method !== method) continue;
    const match = path.match(r.regex);
    if (!match) continue;
    const params = Object.fromEntries(r.keys.map((k, i) => [k, decodeURIComponent(match[i + 1])]));
    return clone(r.handler({ params, query, body: body || {} }) ?? null);
  }
  fail(404, 'NOT_FOUND', `No mock route for ${method} ${path}`);
}

export function resetMock() {
  db = buildDb();
}
