// One axios instance for the whole app.
// - Adds the JWT to every request
// - Turns the backend's { success, message, data, meta } into a simple result
// - Signs the user out when the token is rejected (401)
import axios from 'axios';

const ORIGIN = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
const TOKEN_KEY = 'uptmcares_token';

export const tokenStore = {
  get: () => {
    try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
  },
  set: (t) => {
    try { localStorage.setItem(TOKEN_KEY, t); } catch { /* storage unavailable */ }
  },
  clear: () => {
    try { localStorage.removeItem(TOKEN_KEY); } catch { /* storage unavailable */ }
  },
};

const client = axios.create({ baseURL: `${ORIGIN}/api`, timeout: 20000 });

client.interceptors.request.use((config) => {
  const token = tokenStore.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn; };

client.interceptors.response.use(
  (res) => res,
  (err) => {
    const status = err.response?.status;
    const body = err.response?.data;
    // Don't sign out when the wrong password is typed on the login form
    if (status === 401 && !err.config?.url?.startsWith('/auth/login')) onUnauthorized();

    const error = new Error(
      body?.message ||
        (err.code === 'ECONNABORTED' ? 'The server took too long to respond.' : null) ||
        (err.response ? 'Something went wrong. Please try again.' : 'Could not reach the server. Check your connection and try again.')
    );
    error.status = status;
    error.fieldErrors = Object.fromEntries((body?.errors || []).map((e) => [e.field, e.message]));
    return Promise.reject(error);
  }
);

// Evidence saved locally comes back as "/uploads/..."; Cloudinary URLs are already absolute.
export const fileUrl = (url) => (url && url.startsWith('/') ? `${ORIGIN}${url}` : url);

export default client;
