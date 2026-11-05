const API_BASE = '/api';

async function request(path, options = {}) {
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {})
      },
      ...options
    });
    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.error || `Request failed with status ${res.status}`);
    }
    return json.data !== undefined ? json.data : json;
  } catch (err) {
    console.warn(`API call failed for ${path}:`, err.message);
    throw err;
  }
}

export const api = {
  // Authentication
  authRegister: (data) => request('/auth/register', { method: 'POST', body: JSON.stringify(data) }),
  authLogin: (data) => request('/auth/login', { method: 'POST', body: JSON.stringify(data) }),
  authLogout: () => request('/auth/logout', { method: 'POST' }),
  authMe: () => request('/auth/me'),
  // Overview / Dashboard
  getOverview: () => request('/overview'),
  // Check Before You Act
  checkMessage: (messageText) => request('/check', { method: 'POST', body: JSON.stringify({ messageText }) }),
  // Transaction Monitor
  getTransactions: (params = {}) => {
    const q = new URLSearchParams();
    if (params.search) q.set('search', params.search);
    if (params.category) q.set('category', params.category);
    if (params.status) q.set('status', params.status);
    const qs = q.toString();
    return request(`/transactions${qs ? `?${qs}` : ''}`);
  },
  uploadCsv: (csvContent, filename) => request('/transactions/upload', { method: 'POST', body: JSON.stringify({ csvContent, filename }) }),
  resetTransactions: () => request('/transactions/reset', { method: 'POST' }),
  // Financial Advisor
  calculateEmi: (params) => request('/advisor/calculate', { method: 'POST', body: JSON.stringify(params) }),
  calculateAffordability: (params) => request('/advisor/affordability', { method: 'POST', body: JSON.stringify(params) }),
  runStressTest: (params) => request('/advisor/stress-test', { method: 'POST', body: JSON.stringify(params) }),
  calculateBudget: (params) => request('/advisor/budget', { method: 'POST', body: JSON.stringify(params) }),
  // AI Assistant (RAG)
  sendChatMessage: (message) => request('/assistant/chat', { method: 'POST', body: JSON.stringify({ message }) }),
  // Recovery Assistant
  getRecoveryData: () => request('/recovery/checklist'),
  toggleChecklistItem: (id, completed) => request('/recovery/checklist/toggle', { method: 'POST', body: JSON.stringify({ id, completed }) }),
  draftComplaint: (incidentData) => request('/recovery/complaint-draft', { method: 'POST', body: JSON.stringify(incidentData) }),
  // Analyst Console
  getAnalystAlerts: (status) => request(`/analyst/alerts${status ? `?status=${status}` : ''}`),
  submitDisposition: (alertId, status, analystNotes) => request('/analyst/disposition', { method: 'POST', body: JSON.stringify({ alertId, status, analystNotes }) }),
  getAuditLogs: (limit = 20) => request(`/analyst/audit-logs?limit=${limit}`),
};
