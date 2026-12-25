import axios from 'axios';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';

const TOKEN_STORAGE_KEY = 'sentry_access_token';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 120000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const token = getAuthToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function getAuthToken() {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage restriction errors in private browsing.
  }
}

export async function checkBackendHealth() {
  try {
    const rootUrl = API_BASE_URL.replace(/\/api\/v1\/?$/, '');
    const response = await axios.get(`${rootUrl}/health`, { timeout: 2500 });
    return { connected: true, data: response.data };
  } catch {
    return {
      connected: false,
      message: 'Backend API offline — start FastAPI on port 8000.',
    };
  }
}

export async function fetchSystemSummary() {
  const response = await apiClient.get('/system/summary');
  return response.data;
}

export async function loginWithCredentials(email, password) {
  const response = await apiClient.post('/auth/login', { email, password });
  return response.data;
}

export async function fetchCurrentUser() {
  const response = await apiClient.get('/auth/me');
  return response.data;
}
