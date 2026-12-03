// Every backend call goes through this file. If the team changes the authentication method, only edit here.
const BASE_URL = '/api/v1';

// The backend (Spring Security) sets an XSRF-TOKEN cookie; for requests that change data we send it back in the X-XSRF-TOKEN header.
function csrfToken() {
  const cookie = document.cookie.split('; ').find((c) => c.startsWith('XSRF-TOKEN='));
  return cookie ? decodeURIComponent(cookie.split('=')[1]) : '';
}

/**
 * Call the API and return the JSON data.
 * On error, throws an Error with extra fields: status (HTTP status), code (backend error code), fieldErrors (per-input errors).
 */
export async function api(path, { method = 'GET', body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (method !== 'GET') headers['X-XSRF-TOKEN'] = csrfToken();

  let res;
  try {
    res = await fetch(BASE_URL + path, {
      method,
      headers,
      credentials: 'include', // send the login session cookie along
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw Object.assign(new Error('Cannot connect to the server. Please check your network and try again.'), { status: 0 });
  }

  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null; // the response is not JSON (for example an error page)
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

/** Build query string parameters, skipping empty values. */
export function toQuery(params) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') search.set(key, value);
  });
  const text = search.toString();
  return text ? `?${text}` : '';
}
