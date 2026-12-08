import { API_BASE_URL, API_ROUTES, buildApiUrl } from './routes.js';

export { API_BASE_URL, API_ROUTES, buildApiUrl };

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

function resolveRequestUrl(endpoint) {
  if (
    /^https?:\/\//i.test(endpoint) ||
    endpoint === API_BASE_URL ||
    endpoint.startsWith(`${API_BASE_URL}/`) ||
    endpoint.startsWith(`${API_BASE_URL}?`)
  ) {
    return endpoint;
  }
  return buildApiUrl(endpoint);
}

export async function apiRequest(endpoint, { method = 'GET', body, token, signal } = {}) {
  const headers = {};
  const activeToken = token ?? localStorage.getItem('pf_token');
  if (activeToken) {
    headers.Authorization = `Bearer ${activeToken}`;
  }
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const url = resolveRequestUrl(endpoint);
  const res = await fetch(url, {
    method,
    headers,
    signal,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (
      res.status === 401 &&
      url !== API_ROUTES.auth.login &&
      url !== API_ROUTES.auth.register
    ) {
      localStorage.removeItem('pf_token');
      localStorage.removeItem('pf_user');
    }
    throw new ApiError(data.error || `Request failed (${res.status})`, res.status);
  }
  return data;
}
