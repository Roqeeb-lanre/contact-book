// Profile colours a user can pick for a contact's card
export const PROFILE_COLORS = [
  { value: 'navy', label: 'Navy' },
  { value: 'blue', label: 'Blue' },
  { value: 'teal', label: 'Teal' },
  { value: 'green', label: 'Green' },
  { value: 'gold', label: 'Gold' },
  { value: 'rose', label: 'Rose' },
  { value: 'purple', label: 'Purple' },
];

// Ready-made names for extra fields
export const FIELD_SUGGESTIONS = ['Company', 'Job title', 'Nickname', 'WhatsApp', 'Instagram', 'X (Twitter)', 'LinkedIn', 'Website', 'How we met', 'Relationship', 'Other phone'];

// Turns an extra field into a link where it makes sense
export function linkFor({ label, value }) {
  const v = value.trim();
  const l = label.toLowerCase();
  const handle = v.replace(/^@/, '');
  if (/^https?:\/\/\S+$/i.test(v)) return v;
  if (/^(www\.)?[a-z0-9-]+\.[a-z]{2,}(\/\S*)?$/i.test(v) && /web|site|url|link/.test(l)) return `https://${v}`;
  if (/instagram/.test(l) && /^[\w.]+$/.test(handle)) return `https://instagram.com/${handle}`;
  if (/(^x\b|twitter)/.test(l) && /^\w+$/.test(handle)) return `https://x.com/${handle}`;
  if (/linkedin/.test(l) && /^[\w-]+$/.test(handle)) return `https://www.linkedin.com/in/${handle}`;
  if (/whatsapp/.test(l)) {
    const digits = v.replace(/\D/g, '');
    if (digits.length >= 10) return `https://wa.me/${digits.startsWith('0') ? `234${digits.slice(1)}` : digits}`;
  }
  if (/phone/.test(l) && /^\+?[\d\s\-()]{7,}$/.test(v)) return `tel:${v.replace(/\s/g, '')}`;
  if (/e-?mail/.test(l) && /^\S+@\S+\.\S+$/.test(v)) return `mailto:${v}`;
  return null;
}

// WhatsApp link for a phone number (Nigerian 0... numbers become 234...)
export const whatsappLink = (phone = '') => {
  const d = phone.replace(/\D/g, '');
  if (d.length < 10) return null;
  return `https://wa.me/${d.startsWith('0') ? `234${d.slice(1)}` : d}`;
};
