import client from './client';

export { parseError } from './client';

export const getContacts = (search = '') =>
  client.get('/contacts', { params: search ? { search } : {} }).then((res) => res.data);

export const getContact = (id) => client.get(`/contacts/${id}`).then((res) => res.data);

export const createContact = (data) => client.post('/contacts', data).then((res) => res.data);

export const updateContact = (id, data) => client.put(`/contacts/${id}`, data).then((res) => res.data);

export const deleteContact = (id) => client.delete(`/contacts/${id}`).then((res) => res.data);

export const setFavorite = (id, favorite) =>
  client.patch(`/contacts/${id}/favorite`, { favorite }).then((res) => res.data);

export const importContacts = (contacts) =>
  client.post('/contacts/import', { contacts }).then((res) => res.data);
