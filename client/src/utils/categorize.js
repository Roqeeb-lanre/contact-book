// Intelligent contact categorisation.
// Reads a contact's notes, email, extra fields and surname and suggests groups, with the reason,
// e.g. "Church - notes mention 'choir'". Nothing changes until the user accepts a suggestion.

const RULES = [
  { group: 'Family', words: ['mum', 'mom', 'mummy', 'mother', 'dad', 'daddy', 'father', 'brother', 'sister', 'bro', 'sis', 'aunt', 'aunty', 'auntie', 'uncle', 'cousin', 'niece', 'nephew', 'grandma', 'grandpa', 'grandmother', 'grandfather', 'wife', 'husband', 'in-law', 'family', 'twin', 'son', 'daughter'] },
  { group: 'Work', words: ['colleague', 'coworker', 'co-worker', 'boss', 'manager', 'office', 'work', 'team lead', 'hr', 'supervisor', 'intern', 'department', 'bank', 'company'] },
  { group: 'School', words: ['school', 'classmate', 'coursemate', 'course mate', 'class', 'university', 'uni', 'unilag', 'unn', 'oau', 'ui', 'lecturer', 'teacher', 'student', 'alumni', 'alumnus', 'secondary', 'hostel', 'roommate', 'nysc', 'bootcamp'] },
  { group: 'Church', words: ['church', 'choir', 'pastor', 'fellowship', 'bible', 'rccg', 'deacon', 'deaconess', 'ministry', 'sunday service', 'cell group', 'usher'] },
  { group: 'Mosque', words: ['mosque', 'imam', 'jumat', "jumu'ah", 'jummah', 'ramadan', 'islamic', 'alfa', 'quran', 'eid'] },
  { group: 'Business', words: ['business', 'customer', 'client', 'supplier', 'vendor', 'shop', 'market', 'sells', 'seller', 'store', 'invoice', 'deal', 'partner', 'investor', 'boutique', 'fashion business'] },
  { group: 'Services', words: ['plumber', 'tailor', 'mechanic', 'electrician', 'carpenter', 'barber', 'hairdresser', 'salon', 'driver', 'doctor', 'dentist', 'lawyer', 'landlord', 'agent', 'cleaner', 'painter', 'welder', 'vulcanizer', 'nanny', 'gardener'] },
  { group: 'Friends', words: ['friend', 'bestie', 'buddy', 'football', 'gym', 'hangout', 'hang out', 'party', 'neighbour', 'neighbor', 'game night'] },
];

// Email providers anyone can sign up to (an address there says nothing about work)
const FREE_MAIL = /@(gmail|yahoo|ymail|hotmail|outlook|live|icloud|me|aol|proton|protonmail|example)\./i;

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const RULE_RES = RULES.map((r) => ({ ...r, re: new RegExp(`\\b(${r.words.map(escapeRe).join('|')})\\b`, 'i') }));

const lastName = (name = '') => name.trim().split(/\s+/).slice(-1)[0]?.toLowerCase() || '';

// Returns [{ group, reason }] for groups the contact is not already in
export function suggestGroups(contact, { userName = '' } = {}) {
  const have = new Set((contact.groups || []).map((g) => g.toLowerCase()));
  if (have.size >= 5) return [];
  const out = [];
  const add = (group, reason) => {
    if (!have.has(group.toLowerCase()) && !out.some((o) => o.group === group)) out.push({ group, reason });
  };

  const notes = contact.notes || '';
  const extra = (contact.customFields || []).map((f) => f.value).join(' '); // the values, not field names like "Company"
  RULE_RES.forEach((rule) => {
    const inNotes = notes.match(rule.re);
    if (inNotes) return add(rule.group, `Notes mention “${inNotes[1].toLowerCase()}”`);
    const inExtra = extra.match(rule.re);
    if (inExtra) return add(rule.group, `Profile mentions “${inExtra[1].toLowerCase()}”`);
    return undefined;
  });

  const email = contact.email || '';
  if (/\.edu(\.[a-z]{2})?$/i.test(email) || /\.(sch|ac)\.[a-z]{2}$/i.test(email)) add('School', 'School email address');
  else if (email.includes('@') && !FREE_MAIL.test(email)) add('Work', `Work email (${email.split('@')[1]})`);
  if ((contact.customFields || []).some((f) => /^(company|job title|role|position|employer|work)$/i.test(f.label))) {
    add('Work', 'Has a company or job title');
  }

  const mine = lastName(userName);
  if (mine.length > 2 && lastName(contact.name) === mine && contact.name.trim().split(/\s+/).length > 1) {
    add('Family', `Same surname as you (${contact.name.trim().split(/\s+/).slice(-1)[0]})`);
  }

  return out.slice(0, 5 - have.size);
}

// Suggestions for a whole list: [{ contact, suggestions }]
export const suggestForAll = (contacts, options) =>
  contacts
    .map((contact) => ({ contact, suggestions: suggestGroups(contact, options) }))
    .filter((x) => x.suggestions.length);
