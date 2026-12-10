// Reads contacts from the files phones and Google export:
//  - vCard (.vcf): iPhone "Export vCard", Android "Export to .vcf", Google Contacts "vCard"
//  - CSV (.csv): Google Contacts "Google CSV", Outlook CSV, or any sheet with name/phone columns
// Each contact comes back as { name, phone, email, address, notes, birthday (YYYY-MM-DD), groups: [] }.

// ---------- shared helpers ----------

const pad = (n) => String(n).padStart(2, '0');

// Turns the many birthday styles into YYYY-MM-DD, or '' when there is no full date (e.g. no year)
export function normalizeBirthday(raw) {
  const text = String(raw || '').trim();
  if (!text) return '';
  let m = text.match(/^(\d{4})-?(\d{2})-?(\d{2})(?:T.*)?$/); // 1998-12-25, 19981225, 1998-12-25T00:00:00Z
  if (m) return validDate(m[1], m[2], m[3]);
  m = text.match(/^([A-Za-z]{3,9})\.? (\d{1,2}),? (\d{4})$/); // December 25, 1998
  if (m) {
    const month = 'janfebmaraprmayjunjulaugsepoctnovdec'.indexOf(m[1].slice(0, 3).toLowerCase()) / 3 + 1;
    if (month >= 1) return validDate(m[3], pad(month), pad(m[2]));
  }
  m = text.match(/^(\d{1,2}) ([A-Za-z]{3,9}),? (\d{4})$/); // 25 December 1998
  if (m) {
    const month = 'janfebmaraprmayjunjulaugsepoctnovdec'.indexOf(m[2].slice(0, 3).toLowerCase()) / 3 + 1;
    if (month >= 1) return validDate(m[3], pad(month), pad(m[1]));
  }
  return ''; // --12-25 (no year) or ambiguous 12/05/1998: left out rather than guessed
}

function validDate(y, mo, d) {
  const iso = `${y}-${mo}-${d}`;
  const date = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.getUTCDate() !== Number(d)) return '';
  if (Number(y) < 1900 || date > new Date()) return '';
  return iso;
}

const cleanGroupList = (list) => {
  const seen = new Set();
  return list
    .map((g) => g.trim().replace(/^\*\s*/, '').trim())
    .filter((g) => g && !/^(mycontacts|starred|my contacts)$/i.test(g)) // Google's built-in labels
    .filter((g) => g.length <= 20 && !seen.has(g.toLowerCase()) && seen.add(g.toLowerCase()))
    .slice(0, 5);
};

const finish = (c) => ({
  name: (c.name || '').replace(/\s+/g, ' ').trim(),
  phone: (c.phone || '').trim(),
  email: (c.email || '').trim(),
  address: (c.address || '').replace(/\s*\n\s*/g, ', ').replace(/\s+/g, ' ').trim(),
  notes: (c.notes || '').trim(),
  birthday: normalizeBirthday(c.birthday),
  groups: cleanGroupList(c.groups || []),
});

// ---------- vCard ----------

// Undoes vCard's backslash escapes
const unescapeV = (s) => s.replace(/\\n/gi, '\n').replace(/\\([,;:\\])/g, '$1');

// Older Android phones write non-English names as QUOTED-PRINTABLE (=C3=A9 …)
function decodeQuotedPrintable(text) {
  const bytes = [];
  const clean = text.replace(/=\r?\n/g, '');
  for (let i = 0; i < clean.length; i += 1) {
    if (clean[i] === '=' && /^[0-9A-F]{2}$/i.test(clean.slice(i + 1, i + 3))) {
      bytes.push(parseInt(clean.slice(i + 1, i + 3), 16));
      i += 2;
    } else {
      bytes.push(clean.charCodeAt(i) & 0xff);
    }
  }
  try {
    return new TextDecoder('utf-8').decode(new Uint8Array(bytes));
  } catch {
    return clean;
  }
}

export function parseVCard(text) {
  // Join folded lines: a line that starts with a space or tab continues the one before.
  // Quoted-printable lines that end in "=" also continue.
  const lines = [];
  text.replace(/\r\n/g, '\n').split('\n').forEach((line) => {
    if (/^[ \t]/.test(line) && lines.length) lines[lines.length - 1] += line.slice(1);
    else if (lines.length && /QUOTED-PRINTABLE/i.test(lines[lines.length - 1]) && lines[lines.length - 1].endsWith('=')) {
      lines[lines.length - 1] = lines[lines.length - 1].slice(0, -1) + line;
    } else lines.push(line);
  });

  const contacts = [];
  let card = null;

  lines.forEach((line) => {
    if (/^BEGIN:VCARD/i.test(line)) {
      card = { phones: [], emails: [], groups: [] };
      return;
    }
    if (/^END:VCARD/i.test(line)) {
      if (card) {
        const phone = (card.phones.find((p) => p.preferred) || card.phones[0])?.value;
        contacts.push(finish({
          name: card.fn || card.n,
          phone,
          email: card.emails[0],
          address: card.address,
          notes: card.notes,
          birthday: card.birthday,
          groups: card.groups,
        }));
      }
      card = null;
      return;
    }
    if (!card) return;

    const colon = line.indexOf(':');
    if (colon < 0) return;
    const head = line.slice(0, colon);
    let value = line.slice(colon + 1);
    const [rawKey, ...params] = head.split(';');
    const key = rawKey.replace(/^[^.]+\./, '').toUpperCase(); // "item1.TEL" -> "TEL"
    const paramText = params.join(';').toUpperCase();
    if (paramText.includes('QUOTED-PRINTABLE')) value = decodeQuotedPrintable(value);

    switch (key) {
      case 'FN':
        card.fn = unescapeV(value);
        break;
      case 'N': {
        const [family = '', given = '', middle = '', prefix = '', suffix = ''] = value.split(';').map(unescapeV);
        card.n = [prefix, given, middle, family, suffix].filter(Boolean).join(' ');
        break;
      }
      case 'TEL':
        card.phones.push({
          value: unescapeV(value).replace(/^tel:/i, ''),
          preferred: /CELL|MOBILE|PREF/.test(paramText),
        });
        break;
      case 'EMAIL':
        card.emails.push(unescapeV(value));
        break;
      case 'ADR':
        if (!card.address) {
          // ADR = post box ; extended ; street ; city ; region ; postcode ; country
          card.address = value.split(';').map(unescapeV).map((p) => p.trim()).filter(Boolean).join(', ');
        }
        break;
      case 'NOTE':
        card.notes = unescapeV(value);
        break;
      case 'BDAY':
        card.birthday = value;
        break;
      case 'CATEGORIES':
        card.groups.push(...value.split(',').map(unescapeV));
        break;
      default:
    }
  });

  return contacts;
}

// ---------- CSV ----------

// Splits CSV text into rows of cells, handling "quoted, cells" and line breaks inside quotes
export function parseCsvRows(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  const src = text.replace(/^﻿/, ''); // drop a byte-order mark from Excel

  for (let i = 0; i < src.length; i += 1) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i += 1;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else cell += ch;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim()));
}

export function parseCsv(text) {
  const rows = parseCsvRows(text);
  if (rows.length < 2) return [];
  const headers = rows[0].map((h) => h.trim().toLowerCase());
  const find = (test) => headers.findIndex(test);

  // Which column holds what. Works for Google CSV ("Phone 1 - Value"), Outlook ("Mobile Phone")
  // and simple sheets ("Name, Phone, Email").
  const col = {
    name: find((h) => /^(name|full name|display name|contact name)$/.test(h)),
    first: find((h) => /^(first name|given name)$/.test(h)),
    middle: find((h) => /^(middle name|additional name)$/.test(h)),
    last: find((h) => /^(last name|family name|surname)$/.test(h)),
    phone: [
      find((h) => /^(mobile phone|mobile|cell|cell phone)$/.test(h)),
      find((h) => /phone.*value/.test(h)),
      find((h) => /^(phone|phone number|telephone|tel|primary phone|home phone|business phone)$/.test(h)),
    ].find((i) => i >= 0) ?? -1,
    email: [
      find((h) => /e-?mail.*value/.test(h)),
      find((h) => /^(e-?mail|e-?mail address|email 1)$/.test(h)),
    ].find((i) => i >= 0) ?? -1,
    address: [
      find((h) => /address.*formatted/.test(h)),
      find((h) => /^(address|home address|street address)$/.test(h)),
    ].find((i) => i >= 0) ?? -1,
    notes: find((h) => /^(notes?|comments?)$/.test(h)),
    birthday: find((h) => /^(birthday|birth date|date of birth|dob)$/.test(h)),
    groups: find((h) => /^(labels|group membership|categories|groups?)$/.test(h)),
  };

  const get = (r, i) => (i >= 0 ? (r[i] || '').trim() : '');
  const firstOfMany = (v) => v.split(':::')[0].trim(); // Google puts several numbers in one cell

  return rows.slice(1).map((r) => finish({
    name: get(r, col.name) || [get(r, col.first), get(r, col.middle), get(r, col.last)].filter(Boolean).join(' '),
    phone: firstOfMany(get(r, col.phone)),
    email: firstOfMany(get(r, col.email)),
    address: firstOfMany(get(r, col.address)),
    notes: get(r, col.notes),
    birthday: get(r, col.birthday),
    groups: get(r, col.groups).split(/:::|;/),
  }));
}

// ---------- entry point ----------

export function parseContactsFile(fileName, text) {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.vcf') || lower.endsWith('.vcard') || /BEGIN:VCARD/i.test(text.slice(0, 2000))) {
    return { format: 'vCard', contacts: parseVCard(text) };
  }
  if (lower.endsWith('.csv')) return { format: 'CSV', contacts: parseCsv(text) };
  throw new Error('Choose a .vcf (vCard) or .csv file.');
}

// The same checks the server makes, so problems show before importing
export const PHONE_RE = /^\+?[0-9\s\-()]{7,20}$/;
export const cleanPhone = (phone) => phone.replace(/[^\d+\s\-()]/g, ' ').replace(/\s+/g, ' ').trim();
export const phoneKey = (phone) => phone.replace(/\D/g, '').slice(-10);
