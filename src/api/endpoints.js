import { api, toQuery } from './client.js';

// All API calls of the customer UI are here.

// ----- accounts -----
export const registerUser = (body) => api('/auth/register', { method: 'POST', body });
export const getProfile = () => api('/users/me');
export const updateProfile = (body) => api('/users/me', { method: 'PUT', body });

// ----- menu -----
export const listCategories = () => api('/categories');
export const listMenu = (params = {}) => api(`/menu-items${toQuery(params)}`); // params: categoryId, q

// ----- tables and orders -----
export const listTables = () => api('/tables');
export const createOrder = (body) => api('/orders', { method: 'POST', body });
export const myOrders = (params = {}) => api(`/orders/my${toQuery(params)}`);
export const getOrder = (id) => api(`/orders/${id}`);
export const cancelOrder = (id) => api(`/orders/${id}/status`, { method: 'PATCH', body: { status: 'CANCELLED' } });

// ----- vouchers -----
// List of codes that are usable now or upcoming (each code has status: ACTIVE or UPCOMING, featured: true marks a highlighted code).
export const listVouchers = () => api('/vouchers');
// Check one code against the current cart. On success returns { code, title, discount }; on error returns a VOUCHER_* code with a message.
export const validateVoucher = ({ code, subtotal, orderType }) =>
  api('/vouchers/validate', { method: 'POST', body: { code, subtotal, orderType } });
