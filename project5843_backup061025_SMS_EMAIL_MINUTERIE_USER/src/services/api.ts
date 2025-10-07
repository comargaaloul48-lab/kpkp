const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const getAuthHeader = () => {
  const token = localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const apiCall = async (endpoint: string, options: RequestInit = {}) => {
  const response = await fetch(`${API_BASE}/api${endpoint}`, {
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeader(),
      ...options.headers,
    },
    ...options,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Network error' }));
    throw new Error(error.error || 'Request failed');
  }

  return response.json();
};

// -------------------- Auth --------------------
export const authAPI = {
  login: (username: string, password: string) =>
    apiCall('/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) }),
  register: (userData: Record<string, any>) =>
    apiCall('/auth/register', { method: 'POST', body: JSON.stringify(userData) }),
};

// -------------------- Servers --------------------
export const serversAPI = {
  getAll: () => apiCall('/servers'),
  getByUser: (userId: number) => apiCall(`/servers/by-user/${userId}`), // <--- AJOUTÉ
  create: (server: Record<string, any>) =>
    apiCall('/servers', { method: 'POST', body: JSON.stringify(server) }),
  update: (id: number, server: Record<string, any>) =>
    apiCall(`/servers/${id}`, { method: 'PUT', body: JSON.stringify(server) }),
  delete: (id: number) =>
    apiCall(`/servers/${id}`, { method: 'DELETE' }),
};

// -------------------- Monitoring --------------------
export const monitoringAPI = {
  getStatus: () => apiCall('/monitoring/status'),
  getHistory: (serverId: number, limit?: number) =>
    apiCall(`/monitoring/history/${serverId}${limit ? `?limit=${limit}` : ''}`),
};

// -------------------- Restart --------------------
export const restartAPI = {
  // serverIds peut être un tableau d'ID ou un tableau { id, restartDelay }
  execute: (serverIds: number[] | Array<{ id: number; restartDelay?: number }>) =>
    apiCall('/restart', { method: 'POST', body: JSON.stringify({ serverIds }) }),
  restartProdNoDigitale: () =>
    apiCall('/restart/prod-no-digitale', { method: 'POST' }),
  restartProdDigitale: () =>
    apiCall('/restart/prod-digitale', { method: 'POST' }),
};

// -------------------- Logs --------------------
export const logsAPI = {
  getRestartLogs: (page = 1, limit = 20) =>
    apiCall(`/logs/restart?page=${page}&limit=${limit}`),
  getMonitorLogs: (page = 1, limit = 50, serverId?: number) =>
    apiCall(`/logs/monitor?page=${page}&limit=${limit}${serverId ? `&serverId=${serverId}` : ''}`),
};

// -------------------- Scheduler --------------------
export const schedulerAPI = {
  getTasks: () => apiCall('/scheduler'),
  createTask: (task: Record<string, any>) =>
    apiCall('/scheduler', { method: 'POST', body: JSON.stringify(task) }),
  cancelTask: (id: number) =>
    apiCall(`/scheduler/${id}`, { method: 'DELETE' }),
};

// -------------------- Users --------------------
export const usersAPI = {
  getAll: () => apiCall('/users'),
  update: (id: number, userData: Record<string, any>) =>
    apiCall(`/users/${id}`, { method: 'PUT', body: JSON.stringify(userData) }),
  // Ajoute d'autres méthodes ici si besoin (ex: assignation serveurs)
};