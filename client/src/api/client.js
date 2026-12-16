import axios from 'axios';

const TOKEN_KEY = 'applytrack_token';

// localStorage can throw (private mode, blocked storage), so every access is wrapped.
export const tokenStore = {
  get() {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set(token) {
    try {
      localStorage.setItem(TOKEN_KEY, token);
    } catch {
      /* ignore: user just won't stay logged in after a refresh */
    }
  },
  clear() {
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {
      /* ignore */
    }
  },
};

// One configured axios instance for the whole app.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 15000,
});

// Attach the JWT to every request automatically.
api.interceptors.request.use((config) => {
  const token = tokenStore.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// If the server says our token is bad or expired, log out everywhere.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && tokenStore.get()) {
      tokenStore.clear();
      window.dispatchEvent(new Event('auth:expired'));
    }
    return Promise.reject(error);
  }
);

// Turns any axios error into one readable sentence for the UI.
export function getErrorMessage(error) {
  if (error.response) {
    const { message, errors } = error.response.data || {};
    if (Array.isArray(errors) && errors.length) {
      return errors.map((e) => (e.field ? `${e.field}: ${e.message}` : e.message)).join('. ');
    }
    return message || `Request failed (${error.response.status})`;
  }
  if (error.request) return 'Cannot reach the server. Check that the API is running.';
  return error.message || 'Something went wrong';
}

export default api;
