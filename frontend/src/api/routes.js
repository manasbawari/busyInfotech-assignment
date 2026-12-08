const rawEnvUrl = import.meta.env.VITE_API_URL;

/**
 * Normalizes VITE_API_URL so changing it between a local proxy ("/api"),
 * a root server origin ("https://api.example.com"), or a full API base
 * ("https://api.example.com/api") updates every route uniformly.
 */
function normalizeApiBaseUrl(value) {
  if (!value || !String(value).trim()) {
    return '/api';
  }
  const trimmed = String(value).trim().replace(/\/+$/, '');
  return trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`;
}

export const API_BASE_URL = normalizeApiBaseUrl(rawEnvUrl);

/**
 * Builds a complete backend endpoint URL from the configured API_BASE_URL.
 */
export function buildApiUrl(path = '', query = '') {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const qs =
    query instanceof URLSearchParams
      ? query.toString()
      : String(query || '').replace(/^\?/, '');
  return qs
    ? `${API_BASE_URL}${normalizedPath}?${qs}`
    : `${API_BASE_URL}${normalizedPath}`;
}

export const API_ROUTES = {
  health: buildApiUrl('/health'),
  auth: {
    register: buildApiUrl('/auth/register'),
    login: buildApiUrl('/auth/login'),
    me: buildApiUrl('/auth/me'),
    owners: buildApiUrl('/auth/owners'),
  },
  requisitions: {
    list: (query = '') => buildApiUrl('/requisitions', query),
    create: buildApiUrl('/requisitions'),
    byId: (id) => buildApiUrl(`/requisitions/${id}`),
    archive: (id) => buildApiUrl(`/requisitions/${id}/archive`),
    restore: (id) => buildApiUrl(`/requisitions/${id}/restore`),
    toggleArchive: (id, isArchived) =>
      buildApiUrl(`/requisitions/${id}/${isArchived ? 'restore' : 'archive'}`),
    lines: (id) => buildApiUrl(`/requisitions/${id}/lines`),
    lineById: (id, lineId) => buildApiUrl(`/requisitions/${id}/lines/${lineId}`),
    comments: (id) => buildApiUrl(`/requisitions/${id}/comments`),
    exportOpenCommitments: (query = '') =>
      buildApiUrl('/requisitions/export/open-commitments', query),
  },
  workflow: {
    approvers: buildApiUrl('/workflow/approvers'),
    bulkApprove: buildApiUrl('/workflow/bulk-approve'),
    submit: (id) => buildApiUrl(`/workflow/${id}/submit`),
    approve: (id) => buildApiUrl(`/workflow/${id}/approve`),
    reject: (id) => buildApiUrl(`/workflow/${id}/reject`),
    order: (id) => buildApiUrl(`/workflow/${id}/order`),
    neededByDate: (id) => buildApiUrl(`/workflow/${id}/needed-by-date`),
    receipts: (id) => buildApiUrl(`/workflow/${id}/receipts`),
    reqApprovers: (id) => buildApiUrl(`/workflow/${id}/approvers`),
    reqApproverById: (id, approverId) =>
      buildApiUrl(`/workflow/${id}/approvers/${approverId}`),
  },
  dashboard: {
    summary: (quarter = '') =>
      buildApiUrl(
        '/dashboard',
        quarter ? `quarter=${encodeURIComponent(quarter)}` : ''
      ),
    alerts: buildApiUrl('/dashboard/alerts'),
    dismissAlert: (id) => buildApiUrl(`/dashboard/alerts/${id}/dismiss`),
  },
  catalog: {
    departments: buildApiUrl('/catalog/departments'),
    vendors: ({ activeOnly = false } = {}) =>
      buildApiUrl('/catalog/vendors', activeOnly ? 'activeOnly=true' : ''),
    items: ({ vendorId = '', activeOnly = false } = {}) => {
      const params = new URLSearchParams();
      if (vendorId) params.set('vendorId', vendorId);
      if (activeOnly) params.set('activeOnly', 'true');
      return buildApiUrl('/catalog/items', params);
    },
    itemActive: (id) => buildApiUrl(`/catalog/items/${id}/active`),
    budgets: (quarter = '') =>
      buildApiUrl(
        '/catalog/budgets',
        quarter ? `quarter=${encodeURIComponent(quarter)}` : ''
      ),
  },
};
