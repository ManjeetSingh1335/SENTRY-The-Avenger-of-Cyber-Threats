import axios from 'axios';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 6000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export async function checkBackendHealth() {
  try {
    const rootUrl = API_BASE_URL.replace(/\/api\/v1\/?$/, '');
    const response = await axios.get(`${rootUrl}/health`, { timeout: 2500 });
    return { connected: true, data: response.data };
  } catch {
    return {
      connected: false,
      message: 'Backend API offline (expected during Stage 2 — Demo Data active)',
    };
  }
}
