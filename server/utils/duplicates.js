// Smart duplicate detection.
// Compares every pair of a user's contacts and groups the ones that look like the same person:
//   - same phone number (last 10 digits, so 0803... and +234 803... match)  -> high confidence
//   - same email address                                                     -> high confidence
//   - same name, ignoring titles, accents, order and capital letters        -> medium confidence
//   - very similar name (a typo or a missing middle name)                    -> low confidence

const TITLES = new Set([
  'mr', 'mrs', 'ms', 'miss', 'dr', 'prof', 'chief', 'engr', 'eng', 'pastor', 'rev', 'alhaji', 'alhaja',
  'hajia', 'barr', 'sir', 'madam', 'aunty', 'auntie', 'uncle', 'bro', 'sis', 'mallam', 'oga',
]);

const phoneKey = (phone = '') => String(phone).replace(/\D/g, '').slice(-10);

// "Dr. Chíoma  OKAFOR" -> ['chioma', 'okafor']
const nameTokens = (name = '') =>
  String(name)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/[\s-]+/)
    .filter((t) => t && !TITLES.has(t));

// Number of single-letter edits needed to turn a into b
const levenshtein = (a, b) => {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const cur = [i];
    for (let j = 1; j <= b.length; j += 1) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[b.length];
};

// Why two contacts look like the same person, or null if they don't
const compare = (a, b) => {
  const pa = phoneKey(a.phone);
  if (pa.length >= 7 && pa === phoneKey(b.phone)) return { reason: 'Same phone number', level: 3 };
  if (a.email && b.email && a.email.toLowerCase() === b.email.toLowerCase()) return { reason: 'Same email address', level: 3 };

  const ta = nameTokens(a.name);
  const tb = nameTokens(b.name);
  if (!ta.length || !tb.length) return null;
  const sa = [...ta].sort().join(' ');
  const sb = [...tb].sort().join(' ');
  if (sa === sb && (ta.length > 1 || tb.length > 1)) return { reason: 'Same name', level: 2 };

  // One name is the other plus a middle name, e.g. "Chioma Okafor" and "Chioma Ada Okafor"
  const [short, long] = ta.length <= tb.length ? [ta, tb] : [tb, ta];
  if (short.length >= 2 && short.length < long.length && short.every((t) => long.includes(t))) {
    return { reason: 'Similar name', level: 1 };
  }

  // A small typo, e.g. "Chiamaka Okonkwo" and "Chiamka Okonkwo"
  if (ta.length === tb.length && ta.length >= 2) {
    const joinedA = ta.join(' ');
    const joinedB = tb.join(' ');
    const allowed = joinedA.length >= 12 ? 2 : 1;
    if (joinedA.length >= 6 && levenshtein(joinedA, joinedB) <= allowed) {
      // the first letters of the first and last names must still agree
      if (ta[0][0] === tb[0][0] && ta[ta.length - 1][0] === tb[tb.length - 1][0]) return { reason: 'Similar name', level: 1 };
    }
  }
  return null;
};

// How complete a contact is; the most complete one is suggested as the one to keep
const completeness = (c) =>
  ['email', 'photo', 'address', 'notes', 'birthday'].filter((f) => c[f]).length +
  (c.groups?.length ? 1 : 0) +
  (c.customFields?.length ? 1 : 0) +
  Math.min(3, c.interactions?.length || 0) +
  (c.favorite ? 1 : 0);

const LEVEL_NAME = { 3: 'high', 2: 'medium', 1: 'low' };

// Returns [{ confidence, reasons, keepId, contacts }] for every group of likely duplicates
const findDuplicates = (contacts) => {
  const parent = contacts.map((_, i) => i);
  const root = (i) => (parent[i] === i ? i : (parent[i] = root(parent[i])));
  const pairs = [];

  for (let i = 0; i < contacts.length; i += 1) {
    const a = contacts[i];
    const ignoredA = new Set((a.notDuplicateOf || []).map(String));
    for (let j = i + 1; j < contacts.length; j += 1) {
      const b = contacts[j];
      if (ignoredA.has(String(b._id)) || (b.notDuplicateOf || []).map(String).includes(String(a._id))) continue;
      const match = compare(a, b);
      if (match) {
        pairs.push({ i, j, ...match });
        parent[root(i)] = root(j);
      }
    }
  }

  const groups = new Map();
  pairs.forEach((p) => {
    const r = root(p.i);
    if (!groups.has(r)) groups.set(r, { members: new Set(), reasons: new Set(), level: 0 });
    const g = groups.get(r);
    g.members.add(p.i);
    g.members.add(p.j);
    g.reasons.add(p.reason);
    g.level = Math.max(g.level, p.level);
  });

  return [...groups.values()]
    .map((g) => {
      const members = [...g.members].map((i) => contacts[i]);
      const keep = [...members].sort((x, y) => completeness(y) - completeness(x) || new Date(x.createdAt) - new Date(y.createdAt))[0];
      return {
        confidence: LEVEL_NAME[g.level],
        reasons: [...g.reasons],
        keepId: keep._id,
        contacts: members,
      };
    })
    .sort((x, y) => ({ high: 3, medium: 2, low: 1 }[y.confidence] - { high: 3, medium: 2, low: 1 }[x.confidence]));
};

module.exports = { findDuplicates, compare, nameTokens, levenshtein, phoneKey, completeness };
