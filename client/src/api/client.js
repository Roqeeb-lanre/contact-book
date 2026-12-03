import axios from 'axios';

export const TOKEN_KEY = 'contactbook_token';

// One Axios instance for the whole app
const client = axios.create({
  baseURL: `${(import.meta.env.VITE_API_URL || '').replace(/\/+$/, '')}/api`,
});

// Attach the saved login token to every request
client.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// If the server says the token is invalid or expired, log the user out everywhere
client.interceptors.response.use(
  (res) => res,
  (err) => {
    const url = err.config?.url || '';
    const isAuthForm = url.includes('/auth/login') || url.includes('/auth/register');
    if (err.response?.status === 401 && !isAuthForm) {
      localStorage.removeItem(TOKEN_KEY);
      window.dispatchEvent(new Event('auth:logout'));
    }
    return Promise.reject(err);
  }
);

// Turns an Axios error into { message, fieldErrors } for the UI
export const parseError = (err) => {
  const data = err.response?.data;
  const fieldErrors = {};
  (data?.errors || []).forEach((e) => {
    if (!fieldErrors[e.field]) fieldErrors[e.field] = e.message;
  });
  return {
    message: data?.message || (err.request ? 'Cannot reach the server. Is the API running?' : err.message),
    fieldErrors,
  };
};

export default client;
