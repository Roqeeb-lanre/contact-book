import axios from 'axios';

const api = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL || ''}/api/contacts`,
});

export const getContacts = (search = '') =>
  api.get('/', { params: search ? { search } : {} }).then((res) => res.data);

export const getContact = (id) => api.get(`/${id}`).then((res) => res.data);

export const createContact = (data) => api.post('/', data).then((res) => res.data);

export const updateContact = (id, data) => api.put(`/${id}`, data).then((res) => res.data);

export const deleteContact = (id) => api.delete(`/${id}`).then((res) => res.data);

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
