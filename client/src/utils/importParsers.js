// Reads contacts exported from any platform:
//  - vCard (.vcf): iPhone / iCloud, Android, Samsung, Google Contacts "vCard", Outlook "vCard"
//  - CSV (.csv): Google CSV, Outlook CSV, Yahoo CSV, or any sheet with name/phone columns
//  - JSON (.json): Telegram "Export Telegram data" (contacts list)
//  - Pasted text: one person per line, e.g. "Chioma Okafor, 0803 123 4567"
// Each contact comes back as
// { name, phone, email, address, notes, birthday (YYYY-MM-DD), groups: [], customFields: [{label, value}], photo }
// (photo is the raw image from the file; the import page shrinks it before saving).

// ---------- shared helpers ----------

const pad = (n) => String(n).padStart(2, '0');

// Turns the many birthday styles into YYYY-MM-DD, or '' when there is no full date (e.g. no year)
export function normalizeBirthday(raw, { usDates = false } = {}) {
  const text = String(raw || '').trim();
  if (!text) return '';
  if (usDates) {
    const us = text.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/); // Outlook: 12/25/1998
    if (us) return validDate(us[3], pad(us[1]), pad(us[2]));
  }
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

const cleanFields = (list = []) => {
  const seen = new Set();
  return list
    .map((f) => ({ label: String(f.label || '').trim().slice(0, 30), value: String(f.value || '').replace(/\s+/g, ' ').trim().slice(0, 200) }))
    .filter((f) => f.label && f.value && !seen.has(f.label.toLowerCase()) && seen.add(f.label.toLowerCase()))
    .slice(0, 10);
};

const finish = (c, opts) => ({
  customFields: cleanFields(c.customFields),
  photo: c.photo || '',
  name: (c.name || '').replace(/\s+/g, ' ').trim(),
  phone: (c.phone || '').trim(),
  email: (c.email || '').trim(),
  address: (c.address || '').replace(/\s*\n\s*/g, ', ').replace(/\s+/g, ' ').trim(),
  notes: (c.notes || '').trim(),
  birthday: normalizeBirthday(c.birthday, opts),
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
      card = { phones: [], emails: [], groups: [], fields: [] };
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
          customFields: card.fields,
          photo: card.photo,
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
      case 'ORG': {
        const org = value.split(';').map(unescapeV).filter(Boolean).join(', ');
        if (org) card.fields.push({ label: 'Company', value: org });
        break;
      }
      case 'TITLE':
        card.fields.push({ label: 'Job title', value: unescapeV(value) });
        break;
      case 'NICKNAME':
        card.fields.push({ label: 'Nickname', value: unescapeV(value) });
        break;
      case 'URL':
        card.fields.push({ label: 'Website', value: unescapeV(value) });
        break;
      case 'PHOTO': {
        // iPhone / Android: PHOTO;ENCODING=b;TYPE=JPEG:<base64>   vCard 4: PHOTO:data:image/jpeg;base64,<base64>
        if (/^data:image\//i.test(value)) card.photo = value.trim();
        else if (/ENCODING=(B|BASE64)/.test(paramText) || /^[A-Za-z0-9+/=\s]{100,}$/.test(value)) {
          const type = /PNG/.test(paramText) ? 'png' : 'jpeg';
          card.photo = `data:image/${type};base64,${value.replace(/\s+/g, '')}`;
        }
        break;
      }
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

// Which app made the CSV, from its column names
export function detectCsvSource(headers) {
  const h = headers.map((x) => x.trim().toLowerCase());
  if (h.some((x) => /phone 1 - value|e-mail 1 - value|group membership/.test(x)) || h.includes('labels')) return 'Google CSV';
  if (h.includes('e-mail address') && (h.includes('mobile phone') || h.includes('first name'))) return 'Outlook CSV';
  if (h.includes('first') && h.includes('last') && (h.includes('mobile') || h.includes('email'))) return 'Yahoo CSV';
  return 'CSV';
}

export function parseCsv(text) {
  return parseCsvWithSource(text).contacts;
}

export function parseCsvWithSource(text) {
  const rows = parseCsvRows(text);
  if (rows.length < 2) return { source: 'CSV', contacts: [] };
  const headers = rows[0].map((h) => h.trim().toLowerCase());
  const source = detectCsvSource(headers);
  const find = (test) => headers.findIndex(test);

  // Which column holds what. Works for Google CSV ("Phone 1 - Value"), Outlook ("Mobile Phone")
  // and simple sheets ("Name, Phone, Email").
  const col = {
    name: find((h) => /^(name|full name|display name|contact name)$/.test(h)),
    first: find((h) => /^(first name|given name|first)$/.test(h)),
    middle: find((h) => /^(middle name|additional name|middle)$/.test(h)),
    last: find((h) => /^(last name|family name|surname|last)$/.test(h)),
    phone: [
      find((h) => /^(mobile phone|mobile|cell|cell phone|mobile number|phone_number)$/.test(h)),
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
    street: find((h) => /^(home street|street)$/.test(h)),
    city: find((h) => /^(home city|city)$/.test(h)),
    state: find((h) => /^(home state|state|region)$/.test(h)),
    country: find((h) => /^(home country|home country\/region|country)$/.test(h)),
    notes: find((h) => /^(notes?|comments?)$/.test(h)),
    birthday: find((h) => /^(birthday|birth date|date of birth|dob)$/.test(h)),
    groups: find((h) => /^(labels|group membership|categories|category|groups?)$/.test(h)),
    company: find((h) => /^(organi[sz]ation name|organi[sz]ation 1 - name|company|organi[sz]ation)$/.test(h)),
    title: find((h) => /^(job title|organi[sz]ation title|organi[sz]ation 1 - title|title|position)$/.test(h)),
    website: find((h) => /^(website|web page|website 1 - value|web site)$/.test(h)),
    nickname: find((h) => /^(nickname)$/.test(h)),
  };

  const get = (r, i) => (i >= 0 ? (r[i] || '').trim() : '');
  const firstOfMany = (v) => v.split(':::')[0].trim(); // Google puts several numbers in one cell

  const usDates = source === 'Outlook CSV';
  const contacts = rows.slice(1).map((r) => finish({
    name: get(r, col.name) || [get(r, col.first), get(r, col.middle), get(r, col.last)].filter(Boolean).join(' '),
    phone: firstOfMany(get(r, col.phone)),
    email: firstOfMany(get(r, col.email)),
    address: firstOfMany(get(r, col.address)) || [get(r, col.street), get(r, col.city), get(r, col.state), get(r, col.country)].filter(Boolean).join(', '),
    notes: get(r, col.notes),
    birthday: get(r, col.birthday),
    groups: get(r, col.groups).split(/:::|;/),
    customFields: [
      { label: 'Company', value: firstOfMany(get(r, col.company)) },
      { label: 'Job title', value: firstOfMany(get(r, col.title)) },
      { label: 'Website', value: firstOfMany(get(r, col.website)) },
      { label: 'Nickname', value: get(r, col.nickname) },
    ],
  }, { usDates }));
  return { source, contacts };
}

// ---------- Telegram (Settings → Advanced → Export Telegram data → Contacts, JSON) ----------

export function parseTelegramJson(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('This JSON file could not be read.');
  }
  const list = data?.contacts?.list || data?.frequent_contacts?.list || (Array.isArray(data) ? data : null);
  if (!Array.isArray(list)) throw new Error('No contacts list found. Export "Contacts" from Telegram in JSON format.');
  return list.map((c) => finish({
    name: [c.first_name, c.last_name].filter(Boolean).join(' ') || c.name || '',
    phone: c.phone_number || c.phone || '',
    email: c.email || '',
  }));
}

// ---------- Pasted text: one person per line ----------
const PASTE_PHONE = /(\+?\d[\d\s\-().]{5,}\d)/;
const PASTE_EMAIL = /([^\s,;<>]+@[^\s,;<>]+\.[^\s,;<>]+)/;

export function parsePastedText(text) {
  return String(text || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const phone = (line.match(PASTE_PHONE) || [])[1] || '';
      const email = (line.match(PASTE_EMAIL) || [])[1] || '';
      const name = line
        .replace(phone, ' ')
        .replace(email, ' ')
        .replace(/^[-*•\d.)\s]+(?=\D)/, ' ') // list bullets / numbering
        .replace(/[,;:|\t<>]+/g, ' ')
        .replace(/(^|\s)[-–—()]+(?=\s|$)/g, ' ')
        .replace(/[()]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      return finish({ name, phone: phone.replace(/\./g, ' '), email });
    });
}

// ---------- entry point ----------

export function parseContactsFile(fileName, text) {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.vcf') || lower.endsWith('.vcard') || /BEGIN:VCARD/i.test(text.slice(0, 2000))) {
    const isApple = /PRODID:-\/\/Apple/i.test(text.slice(0, 5000));
    return { format: isApple ? 'vCard (iPhone / iCloud)' : 'vCard', contacts: parseVCard(text) };
  }
  if (lower.endsWith('.csv')) {
    const { source, contacts } = parseCsvWithSource(text);
    return { format: source, contacts };
  }
  if (lower.endsWith('.json')) return { format: 'Telegram JSON', contacts: parseTelegramJson(text) };
  if (lower.endsWith('.txt')) return { format: 'Text list', contacts: parsePastedText(text) };
  throw new Error('Choose a .vcf, .csv, .json (Telegram) or .txt file.');
}

// The same checks the server makes, so problems show before importing
export const PHONE_RE = /^\+?[0-9\s\-()]{7,20}$/;
export const cleanPhone = (phone) => phone.replace(/[^\d+\s\-()]/g, ' ').replace(/\s+/g, ' ').trim();
export const phoneKey = (phone) => phone.replace(/\D/g, '').slice(-10);
