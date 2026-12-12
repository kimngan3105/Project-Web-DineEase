import { api, toQuery } from './client.js';

const get = (path, params) => api(`${path}${toQuery(params)}`);
const post = (path, body) => api(path, { method: 'POST', body });
const put = (path, body) => api(path, { method: 'PUT', body });
const patch = (path, body) => api(path, { method: 'PATCH', body });
const remove = (path) => api(path, { method: 'DELETE' });

export const registerUser = (body) => post('/auth/register', body);
export const getProfile = () => get('/users/me');
export const updateProfile = (body) => put('/users/me', body);
export const changePassword = (body) => put('/users/me/password', body);

export const listCategories = () => get('/categories');
export const listMenu = (params) => get('/menu-items', params);

export const listTables = () => get('/tables');
export const createOrder = (body) => post('/orders', body);
export const myOrders = (params) => get('/orders/my', params);
export const getOrder = (id) => get(`/orders/${id}`);
export const cancelOrder = (id, reason) => patch(`/orders/${id}/status`, { status: 'CANCELLED', reason });

export const listVouchers = () => get('/vouchers');
export const validateVoucher = (body) => post('/vouchers/validate', body);

export const staff = {
  dashboard: (params) => get('/dashboard/summary', params),

  orders: (params) => get('/orders', params),
  kitchenOrders: () => get('/orders/kitchen'),
  setOrderStatus: (id, status, reason) => patch(`/orders/${id}/status`, { status, reason }),
  recordPayment: (id, body) => post(`/orders/${id}/payment`, body),

  categories: () => get('/categories/manage'),
  createCategory: (body) => post('/categories', body),
  updateCategory: (id, body) => put(`/categories/${id}`, body),
  deleteCategory: (id) => remove(`/categories/${id}`),

  menuItems: (params) => get('/menu-items/manage', params),
  menuItem: (id) => get(`/menu-items/${id}`),
  createMenuItem: (body) => post('/menu-items', body),
  updateMenuItem: (id, body) => put(`/menu-items/${id}`, body),
  setAvailability: (id, available) => patch(`/menu-items/${id}/availability`, { available }),
  deleteMenuItem: (id) => remove(`/menu-items/${id}`),
  restoreMenuItem: (id) => patch(`/menu-items/${id}/restore`),

  ingredients: (params) => get('/ingredients', params),
  createIngredient: (body) => post('/ingredients', body),
  updateIngredient: (id, body) => put(`/ingredients/${id}`, body),
  restock: (id, quantity) => post(`/ingredients/${id}/restock`, { quantity }),
  deleteIngredient: (id) => remove(`/ingredients/${id}`),

  tables: () => get('/tables'),
  createTable: (body) => post('/tables', body),
  updateTable: (id, body) => put(`/tables/${id}`, body),
  deleteTable: (id) => remove(`/tables/${id}`),

  vouchers: (params) => get('/vouchers/manage', params),
  createVoucher: (body) => post('/vouchers', body),
  updateVoucher: (id, body) => put(`/vouchers/${id}`, body),

  users: (params) => get('/users', params),
  createUser: (body) => post('/users', body),
  updateUser: (id, body) => put(`/users/${id}`, body),
  setUserStatus: (id, body) => patch(`/users/${id}/status`, body),

  shifts: (params) => get('/shifts', params),
  createShift: (body) => post('/shifts', body),
  updateShift: (id, body) => put(`/shifts/${id}`, body),
  deleteShift: (id) => remove(`/shifts/${id}`),

  auditLogs: (params) => get('/audit-logs', params),
};
