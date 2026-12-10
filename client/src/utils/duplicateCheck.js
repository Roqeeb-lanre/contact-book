// Live duplicate warning for the Add / Edit form: "You already have Chioma Okafor with this number".
// (The full scan with merging is on the Duplicates page and runs on the server.)

const TITLES = new Set(['mr', 'mrs', 'ms', 'miss', 'dr', 'prof', 'chief', 'engr', 'pastor', 'rev', 'alhaji', 'alhaja', 'hajia', 'barr', 'sir', 'madam', 'aunty', 'uncle']);
const phoneKey = (p = '') => String(p).replace(/\D/g, '').slice(-10);
const tokens = (name = '') => String(name).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/[^a-z0-9\s-]/g, ' ').split(/[\s-]+/).filter((t) => t && !TITLES.has(t));

export function findSimilar(values, contacts, ignoreId) {
  const out = [];
  const key = phoneKey(values.phone);
  const email = (values.email || '').trim().toLowerCase();
  const name = tokens(values.name).sort().join(' ');
  contacts.forEach((c) => {
    if (c._id === ignoreId) return;
    if (key.length >= 7 && phoneKey(c.phone) === key) out.push({ contact: c, reason: 'has this phone number' });
    else if (email && c.email && c.email.toLowerCase() === email) out.push({ contact: c, reason: 'has this email' });
    else if (name.includes(' ') && tokens(c.name).sort().join(' ') === name) out.push({ contact: c, reason: 'has the same name' });
  });
  return out.slice(0, 3);
}
