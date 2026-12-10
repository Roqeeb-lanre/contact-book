// Builds a vCard (the standard contact card phones understand) for sharing and QR codes

const esc = (s = '') => String(s).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');

export function toVCard(c, { withPhoto = false } = {}) {
  const parts = c.name.trim().split(/\s+/);
  const last = parts.length > 1 ? parts.pop() : '';
  const lines = ['BEGIN:VCARD', 'VERSION:3.0', `N:${esc(last)};${esc(parts.join(' '))};;;`, `FN:${esc(c.name)}`, `TEL;TYPE=CELL:${c.phone}`];
  if (c.email) lines.push(`EMAIL:${c.email}`);
  if (c.address) lines.push(`ADR;TYPE=HOME:;;${esc(c.address)};;;;`);
  if (c.birthday) lines.push(`BDAY:${String(c.birthday).slice(0, 10)}`);
  const company = (c.customFields || []).find((f) => /^(company|organi[sz]ation|employer)$/i.test(f.label));
  const title = (c.customFields || []).find((f) => /^(job title|title|role|position)$/i.test(f.label));
  const site = (c.customFields || []).find((f) => /^(website|site|url)$/i.test(f.label));
  if (company) lines.push(`ORG:${esc(company.value)}`);
  if (title) lines.push(`TITLE:${esc(title.value)}`);
  if (site) lines.push(`URL:${site.value}`);
  if (withPhoto && c.photo) {
    const m = c.photo.match(/^data:image\/(jpeg|png|webp);base64,(.+)$/);
    if (m) lines.push(`PHOTO;ENCODING=b;TYPE=${m[1].toUpperCase()}:${m[2]}`);
  }
  lines.push('END:VCARD');
  return lines.join('\r\n');
}

export const vcardFileName = (c) => `${c.name.trim().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-') || 'contact'}.vcf`;
