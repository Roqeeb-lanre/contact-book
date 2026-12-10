// Smart contact search. Understands everyday phrases as well as names, for example:
//   "friends in lagos"            -> group Friends + address mentions Lagos
//   "birthdays in march"          -> birthday month is March
//   "favourites with no email"    -> starred + email missing
//   "haven't talked to in 2 months" / "need follow up"
//   "mtn numbers", "added this week", "chiomma" (typos still find Chioma)
// It runs in the browser on the contacts already loaded, so it is instant and free.

import { daysUntilBirthday } from './birthday.js';

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const MONTH_RE = '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
const monthIndex = (word) => MONTHS.findIndex((m) => m.startsWith(word.slice(0, 3)));
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

const CITIES = [
  'lagos', 'abuja', 'ibadan', 'kano', 'enugu', 'port harcourt', 'benin city', 'benin', 'calabar', 'kaduna', 'jos', 'owerri',
  'ikeja', 'lekki', 'surulere', 'yaba', 'ajah', 'ikoyi', 'victoria island', 'warri', 'abeokuta', 'ilorin', 'uyo', 'akure',
  'onitsha', 'aba', 'osogbo', 'asaba', 'maiduguri', 'sokoto', 'zaria', 'bauchi', 'makurdi', 'lokoja', 'minna', 'yola',
  'ogbomoso', 'ife', 'ado ekiti', 'umuahia', 'awka', 'nsukka', 'gbagada', 'festac', 'wuse', 'maitama', 'garki', 'gwarinpa',
  'accra', 'london', 'nairobi', 'johannesburg', 'dubai', 'toronto', 'houston',
];

// Nigerian networks by number prefix
const NETWORKS = {
  mtn: ['0803', '0806', '0703', '0706', '0813', '0816', '0810', '0814', '0903', '0906', '0913', '0916', '0704', '07025', '07026'],
  glo: ['0805', '0807', '0705', '0815', '0811', '0905', '0915'],
  airtel: ['0802', '0808', '0708', '0812', '0701', '0902', '0901', '0904', '0907', '0912'],
  '9mobile': ['0809', '0818', '0817', '0909', '0908'],
};
const localNumber = (phone = '') => {
  const d = String(phone).replace(/\D/g, '');
  if (d.startsWith('234') && d.length === 13) return `0${d.slice(3)}`;
  if (d.length === 10 && /^[789]/.test(d)) return `0${d}`;
  return d;
};

const STOP = new Set([
  'show', 'me', 'my', 'all', 'contacts', 'contact', 'people', 'person', 'who', 'whose', 'with', 'the', 'a', 'an', 'of', 'and',
  'find', 'list', 'that', 'are', 'is', 'everyone', 'everybody', 'from', 'in', 'numbers', 'number', 'lines', 'line', 'please',
  'give', 'get', 'those', 'them', 'i', 'have', 'has', 'any', 'some', 'to', 'for', 'on', 'at', 'search', 'only',
  'users', 'living', 'lives', 'based', 'whom', 'which', 'what',
]);

// Words that mean a group, even if the group has a slightly different name
const GROUP_SYNONYMS = {
  work: ['work', 'colleague', 'colleagues', 'coworker', 'coworkers', 'co-workers', 'office'],
  family: ['family', 'relatives', 'relative', 'relations'],
  school: ['school', 'classmate', 'classmates', 'coursemate', 'coursemates', 'schoolmates'],
  friends: ['friend', 'friends', 'buddies', 'pals'],
  church: ['church', 'church members'],
  mosque: ['mosque'],
  business: ['business', 'clients', 'customers', 'suppliers', 'vendors'],
};

const levenshtein = (a, b) => {
  if (a === b) return 0;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const cur = [i];
    for (let j = 1; j <= b.length; j += 1) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
};

const fold = (s = '') => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const dayDiff = (fromDate, today) => {
  if (!fromDate) return null;
  const a = new Date(fromDate);
  const start = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const end = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((end - start) / 864e5);
};

const amountToDays = (n, unit) => {
  const num = Number(n);
  if (/^week/.test(unit)) return num * 7;
  if (/^month/.test(unit)) return num * 30;
  if (/^year/.test(unit)) return num * 365;
  return num;
};

const FIELD_LABEL = { email: 'email', photo: 'photo', address: 'address', birthday: 'birthday', notes: 'notes', groups: 'group' };
const fieldFrom = (word) => {
  if (/^e-?mail/.test(word)) return 'email';
  if (/^(photo|picture|pic)/.test(word)) return 'photo';
  if (/^address/.test(word)) return 'address';
  if (/^(birthday|bday|dob)/.test(word)) return 'birthday';
  if (/^note/.test(word)) return 'notes';
  if (/^group/.test(word)) return 'groups';
  return null;
};
const hasField = (c, f) => (f === 'groups' ? (c.groups || []).length > 0 : !!c[f]);

// Turns the search box text into filters (with a plain label each) and leftover words
export function parseQuery(query, { groups = [], today = new Date() } = {}) {
  let text = ` ${fold(query).replace(/[’']/g, "'").replace(/[^\p{L}\p{N}'@.+\-\s]/gu, ' ').replace(/\s+/g, ' ')} `;
  const filters = [];
  const take = (re, handler) => {
    text = text.replace(re, (...m) => {
      const keep = handler(...m);
      return keep === false ? m[0] : ' ';
    });
  };

  // Favourites
  take(/\s(favou?rites?|favs?|starred|stars?)(?=\s)/g, () => {
    if (!filters.some((f) => f.key === 'fav')) filters.push({ key: 'fav', label: 'Favourites', test: (c) => !!c.favorite });
  });

  // Missing / has a detail
  take(/\s(?:no|without|missing|with no|has no|lacking)\s(e-?mails?(?: address(?:es)?)?|photos?|pictures?|pics?|address(?:es)?|birthdays?|bdays?|notes?|groups?)(?=\s)/g, (_, w) => {
    const f = fieldFrom(w);
    filters.push({ key: `no-${f}`, label: `No ${FIELD_LABEL[f]}`, test: (c) => !hasField(c, f) });
  });
  take(/\s(?:with|has|have|having)\s(?:an?\s)?(e-?mails?|photos?|pictures?|address(?:es)?|birthdays?|notes?)(?=\s)/g, (_, w) => {
    const f = fieldFrom(w);
    filters.push({ key: `has-${f}`, label: `Has ${FIELD_LABEL[f]}`, test: (c) => hasField(c, f) });
  });

  // Birthdays
  const birthdayRule = (when) => {
    if (/today/.test(when)) return { label: 'Birthday today', test: (c) => daysUntilBirthday(c.birthday, today) === 0 };
    if (/tomorrow/.test(when)) return { label: 'Birthday tomorrow', test: (c) => daysUntilBirthday(c.birthday, today) === 1 };
    if (/this week|soon|coming up|upcoming/.test(when)) return { label: 'Birthday in the next 7 days', test: (c) => c.birthday && daysUntilBirthday(c.birthday, today) <= 7 };
    if (/next week/.test(when)) return { label: 'Birthday next week', test: (c) => { const d = daysUntilBirthday(c.birthday, today); return d !== null && d > 7 && d <= 14; } };
    if (/next month/.test(when)) {
      const m = (today.getMonth() + 1) % 12;
      return { label: `Birthday in ${cap(MONTHS[m])}`, test: (c) => c.birthday && Number(String(c.birthday).slice(5, 7)) === m + 1 };
    }
    if (/this month/.test(when) || !when) {
      const m = today.getMonth();
      return { label: when ? 'Birthday this month' : 'Has a birthday saved', test: when ? (c) => c.birthday && Number(String(c.birthday).slice(5, 7)) === m + 1 : (c) => !!c.birthday };
    }
    const m = monthIndex(when);
    return { label: `Birthday in ${cap(MONTHS[m])}`, test: (c) => c.birthday && Number(String(c.birthday).slice(5, 7)) === m + 1 };
  };
  const WHEN = `(today|tomorrow|this week|next week|this month|next month|soon|coming up|upcoming|${MONTH_RE})`;
  take(new RegExp(`\\s(?:birthdays?|bdays?|born|celebrating)\\s(?:is\\s|are\\s)?(?:in\\s|on\\s|during\\s)?${WHEN}(?=\\s)`, 'g'), (_, when) => {
    filters.push({ key: 'bday', ...birthdayRule(when) });
  });
  take(new RegExp(`\\s${WHEN}\\s(?:birthdays?|bdays?)(?=\\s)`, 'g'), (_, when) => {
    filters.push({ key: 'bday', ...birthdayRule(when) });
  });
  take(/\s(?:upcoming\s)?birthdays?(?=\s)/g, () => {
    if (!filters.some((f) => f.key === 'bday')) filters.push({ key: 'bday', ...birthdayRule('soon') });
  });

  // Keeping in touch
  take(/\snever\s(?:been\s)?(?:contacted|called|talked to|spoken to|messaged)(?=\s)/g, () => {
    filters.push({ key: 'never', label: 'Never contacted', test: (c) => !c.lastContactedAt });
  });
  take(/\s(?:not contacted|haven'?t (?:talked|spoken|called|contacted|messaged|reached)|have not (?:talked|spoken|called|contacted)|not (?:talked|spoken|called)|lost touch(?: with)?|no contact|need(?:s|ing)? (?:a )?follow[- ]?ups?|follow[- ]?ups?|overdue|neglected)(?:\s(?:to|with))?(?:\s(?:in|for|since)\s(?:the\s(?:last|past)\s)?(\d+|a|one|two|three|six)\s(days?|weeks?|months?|years?))?(?=\s)/g, (_, n, unit) => {
    const words = { a: 1, one: 1, two: 2, three: 3, six: 6 };
    const days = n ? amountToDays(words[n] ?? n, unit) : 30;
    filters.push({
      key: 'quiet',
      label: n ? `No contact for ${n === 'a' ? 'a' : words[n] ?? n} ${unit.replace(/s$/, '')}${(words[n] ?? Number(n)) > 1 ? 's' : ''}+` : 'No contact for 30+ days',
      test: (c) => !c.lastContactedAt || dayDiff(c.lastContactedAt, today) >= days,
    });
  });
  take(/\s(?:contacted|talked to|spoken to|called|messaged)\s(today|this week|this month|recently|lately)(?=\s)/g, (_, when) => {
    const days = { today: 0, 'this week': 7, 'this month': 30, recently: 14, lately: 14 }[when];
    filters.push({ key: 'recent', label: `Contacted ${when}`, test: (c) => c.lastContactedAt && dayDiff(c.lastContactedAt, today) <= days });
  });

  // When they were added
  take(/\s(?:added|new|joined|saved|created)\s(today|yesterday|this week|this month|last month|recently|lately)(?=\s)/g, (_, when) => {
    const label = `Added ${when}`;
    const test = (c) => {
      const d = dayDiff(c.createdAt, today);
      if (d === null) return false;
      if (when === 'today') return d === 0;
      if (when === 'yesterday') return d === 1;
      if (when === 'this week') return d <= 7;
      if (when === 'this month') { const a = new Date(c.createdAt); return a.getMonth() === today.getMonth() && a.getFullYear() === today.getFullYear(); }
      if (when === 'last month') { const a = new Date(c.createdAt); const lm = new Date(today.getFullYear(), today.getMonth() - 1, 1); return a.getMonth() === lm.getMonth() && a.getFullYear() === lm.getFullYear(); }
      return d <= 14;
    };
    filters.push({ key: 'added', label, test });
  });
  take(/\s(?:new|newest|latest|recent)\s(?:contacts?|people|ones)(?=\s)/g, () => {
    filters.push({ key: 'added', label: 'Added in the last 14 days', test: (c) => { const d = dayDiff(c.createdAt, today); return d !== null && d <= 14; } });
  });

  // Mobile network
  take(/\s(mtn|glo|airtel|9mobile|etisalat)(?=\s)/g, (_, net) => {
    const key = net === 'etisalat' ? '9mobile' : net;
    const prefixes = NETWORKS[key];
    filters.push({ key: `net-${key}`, label: `${key === 'mtn' ? 'MTN' : cap(key)} numbers`, test: (c) => prefixes.some((p) => localNumber(c.phone).startsWith(p)) });
  });

  // Groups the user has (and everyday words for them)
  groups.forEach((g) => {
    const name = fold(g);
    const words = new Set([name, `${name}s`, name.replace(/s$/, '')]);
    (GROUP_SYNONYMS[name] || GROUP_SYNONYMS[name.replace(/s$/, '')] || []).forEach((w) => words.add(w));
    const pattern = [...words].filter(Boolean).sort((a, b) => b.length - a.length).map(escapeRe).join('|');
    take(new RegExp(`\\s(?:${pattern})(?=\\s)`, 'g'), () => {
      if (!filters.some((f) => f.key === `group-${name}`)) {
        filters.push({ key: `group-${name}`, label: `Group: ${g}`, test: (c) => (c.groups || []).some((x) => fold(x) === name) });
      }
    });
  });

  // Places: "in Lagos", "from Abuja", or a known city on its own
  const placeFilter = (place) => {
    const p = place.trim();
    if (!p || filters.some((f) => f.key === `place-${p}`)) return;
    filters.push({ key: `place-${p}`, label: `Lives in ${p.split(' ').map(cap).join(' ')}`, test: (c) => fold(c.address).includes(p) });
  };
  const cityPattern = CITIES.map(escapeRe).join('|');
  take(new RegExp(`\\s(?:in|from|at|around|lives in|living in|based in|near)?\\s?(${cityPattern})(?=\\s)`, 'g'), (_, city) => placeFilter(city));
  take(/\s(?:lives in|living in|based in|from|in)\s([a-z][a-z-]{2,}(?:\s[a-z][a-z-]{2,})?)(?=\s)/g, (all, place) => {
    if (STOP.has(place) || new RegExp(`^${MONTH_RE}$`).test(place)) return false;
    placeFilter(place);
    return true;
  });

  const words = text.split(/\s+/).filter((w) => w && !STOP.has(w));
  return { filters, words };
}

// Does one search word match this contact? Returns a score (0 = no match) and whether it was a fuzzy (typo) match
function matchWord(c, word) {
  const name = fold(c.name);
  const digits = word.replace(/\D/g, '');
  if (digits.length >= 3 && digits.length === word.replace(/[\s+\-()]/g, '').length) {
    const phone = String(c.phone || '').replace(/\D/g, '');
    if (phone.includes(digits) || localNumber(c.phone).includes(digits)) return { score: 2 };
    return { score: 0 };
  }
  const tokens = name.split(/[\s-]+/);
  if (tokens.some((t) => t.startsWith(word))) return { score: 3 };
  if (name.includes(word)) return { score: 2 };
  const others = [c.email, c.address, c.notes, ...(c.groups || []), ...(c.customFields || []).map((f) => `${f.label} ${f.value}`)].map(fold);
  if (others.some((o) => o.includes(word))) return { score: 1 };
  if (word.length >= 4) {
    const allowed = word.length >= 7 ? 2 : 1;
    if (tokens.some((t) => Math.abs(t.length - word.length) <= allowed && levenshtein(t, word) <= allowed)) return { score: 1.5, fuzzy: true };
    // a typo in the first few letters someone is still typing: "chiom" vs "chioma"
    if (tokens.some((t) => t.length > word.length && levenshtein(t.slice(0, word.length), word) <= 1)) return { score: 1.2, fuzzy: true };
  }
  return { score: 0 };
}

// Runs the search. Returns { results, filters (labels), words, fuzzy, smart }
export function smartSearch(contacts, query, options = {}) {
  const trimmed = String(query || '').trim();
  if (!trimmed) return { results: contacts, filters: [], words: [], fuzzy: false, smart: false };
  const { filters, words } = parseQuery(trimmed, options);
  let fuzzy = false;

  const scored = [];
  contacts.forEach((c) => {
    if (!filters.every((f) => f.test(c))) return;
    let score = 0;
    for (const w of words) {
      const m = matchWord(c, w);
      if (!m.score) return;
      score += m.score;
      if (m.fuzzy) fuzzy = true;
    }
    scored.push({ c, score });
  });
  scored.sort((a, b) => b.score - a.score || a.c.name.localeCompare(b.c.name));

  return {
    results: scored.map((s) => s.c),
    filters: filters.map((f) => f.label),
    words,
    fuzzy,
    smart: filters.length > 0,
  };
}

// Example searches shown under the search box
export const SEARCH_EXAMPLES = ['friends in lagos', 'birthdays this month', 'favourites with no email', "haven't talked to in 2 months", 'mtn numbers', 'added this week'];
