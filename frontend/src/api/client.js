const API_BASE = import.meta.env.VITE_API_URL || '/api';

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

export async function apiRequest(path, { method = 'GET', body, token, raw = false, signal } = {}) {
  const headers = {};
  const activeToken = token ?? localStorage.getItem('pf_token');
  if (activeToken) {
    headers.Authorization = `Bearer ${activeToken}`;
  }
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    signal,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (raw) {
    if (!res.ok) {
      const errText = await res.text();
      let msg = 'Request failed';
      try {
        msg = JSON.parse(errText).error || msg;
      } catch {
        // fallback
      }
      throw new ApiError(msg, res.status);
    }
    return res.text();
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && !path.startsWith('/auth/login') && !path.startsWith('/auth/register')) {
      localStorage.removeItem('pf_token');
      localStorage.removeItem('pf_user');
    }
    throw new ApiError(data.error || `Request failed (${res.status})`, res.status);
  }
  return data;
}
