const BASE_URL = '/api/v1';
export const USE_MOCK = import.meta.env.MODE === 'demo' || import.meta.env.VITE_USE_MOCK === 'true';

function csrfToken() {
  const cookie = document.cookie.split('; ').find((c) => c.startsWith('XSRF-TOKEN='));
  return cookie ? decodeURIComponent(cookie.split('=')[1]) : '';
}

async function realRequest(path, method, body) {
  const headers = { 'Content-Type': 'application/json' };
  if (method !== 'GET') headers['X-XSRF-TOKEN'] = csrfToken();

  let res;
  try {
    res = await fetch(BASE_URL + path, {
      method,
      headers,
      credentials: 'include',
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw Object.assign(new Error('Cannot reach the server. Check your connection and try again.'), { status: 0 });
  }

  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }

  if (!res.ok) {
    const error = new Error(data?.message || `Something went wrong (status ${res.status})`);
    error.status = res.status;
    error.code = data?.code;
    error.fieldErrors = data?.fieldErrors || [];
    throw error;
  }
  return data;
}

export async function api(path, { method = 'GET', body } = {}) {
  if (USE_MOCK) {
    const { mockRequest } = await import('../mocks/server.js');
    return mockRequest(method, path, body);
  }
  return realRequest(path, method, body);
}

export function toQuery(params = {}) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') search.set(key, value);
  });
  const text = search.toString();
  return text ? `?${text}` : '';
}
