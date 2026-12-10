// Birthday helpers. Birthdays are stored as dates (e.g. "1998-12-25T00:00:00.000Z");
// only the year, month and day matter, so everything here reads the UTC date.

const parts = (value) => {
  if (!value) return null;
  const iso = String(value).slice(0, 10);
  const [y, m, d] = iso.split('-').map(Number);
  return y && m && d ? { y, m, d, iso } : null;
};

// "1998-12-25" for a date input
export const birthdayInputValue = (value) => parts(value)?.iso || '';

// "25 December 1998"
export const formatBirthday = (value) => {
  const p = parts(value);
  if (!p) return '';
  return new Date(Date.UTC(p.y, p.m - 1, p.d)).toLocaleDateString(undefined, {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
  });
};

// Days from today until the next birthday (0 = today). 29 February counts as 28 February in other years.
export const daysUntilBirthday = (value, now = new Date()) => {
  const p = parts(value);
  if (!p) return null;
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const next = (year) => {
    const day = p.m === 2 && p.d === 29 && new Date(Date.UTC(year, 1, 29)).getUTCMonth() !== 1 ? 28 : p.d;
    return Date.UTC(year, p.m - 1, day);
  };
  let target = next(now.getFullYear());
  if (target < today) target = next(now.getFullYear() + 1);
  return Math.round((target - today) / 864e5);
};

// The age they turn on their next birthday
export const nextAge = (value, now = new Date()) => {
  const p = parts(value);
  if (!p) return null;
  const days = daysUntilBirthday(value, now);
  const nextDate = new Date(now.getTime() + days * 864e5);
  return nextDate.getFullYear() - p.y;
};

export const isBirthdayThisMonth = (value, now = new Date()) => parts(value)?.m === now.getMonth() + 1;

// "Today", "Tomorrow", "In 12 days"
export const birthdayCountdown = (value) => {
  const days = daysUntilBirthday(value);
  if (days === null) return '';
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  return `In ${days} days`;
};
