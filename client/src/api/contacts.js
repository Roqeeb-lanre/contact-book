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

// ---------- Local date (Lagos midnight, not the server's) ----------
export const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// ---------- Relationship history ----------
export const addInteraction = (id, entry) =>
  client.post(`/contacts/${id}/interactions`, entry).then((res) => res.data);

export const deleteInteraction = (id, entryId) =>
  client.delete(`/contacts/${id}/interactions/${entryId}`).then((res) => res.data);

// ---------- Reminders and follow-ups ----------
export const addReminder = (id, reminder) =>
  client.post(`/contacts/${id}/reminders`, reminder).then((res) => res.data);

export const updateReminder = (id, reminderId, change) =>
  client.patch(`/contacts/${id}/reminders/${reminderId}`, { ...change, today: todayIso() }).then((res) => res.data);

export const deleteReminder = (id, reminderId) =>
  client.delete(`/contacts/${id}/reminders/${reminderId}`).then((res) => res.data);

export const snoozeFollowUp = (id, days) =>
  client.post(`/contacts/${id}/follow-up/snooze`, { days, today: todayIso() }).then((res) => res.data);

export const getAgenda = () => client.get('/reminders', { params: { today: todayIso() } }).then((res) => res.data);

// ---------- Analytics ----------
export const getInsights = () => client.get('/insights', { params: { today: todayIso() } }).then((res) => res.data);

// ---------- Duplicates and groups ----------
export const getDuplicates = () => client.get('/contacts/duplicates').then((res) => res.data);

export const dismissDuplicates = (ids) => client.post('/contacts/duplicates/dismiss', { ids }).then((res) => res.data);

export const mergeContacts = (keepId, mergeIds) =>
  client.post('/contacts/merge', { keepId, mergeIds }).then((res) => res.data);

export const bulkAddGroups = (updates) => client.post('/contacts/bulk-groups', { updates }).then((res) => res.data);
