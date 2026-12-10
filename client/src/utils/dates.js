// Friendly dates: "Today", "Yesterday", "3 days ago", "In 5 days", "12 Mar 2026"

const startOfDay = (d) => {
  const x = new Date(d);
  return Date.UTC(x.getFullYear(), x.getMonth(), x.getDate());
};

// For dates stored as a whole day (reminders): read the YYYY-MM-DD part, not the local time
const dayOnly = (iso) => {
  const [y, m, d] = String(iso).slice(0, 10).split('-').map(Number);
  return Date.UTC(y, m - 1, d);
};

export const daysAgo = (date) => Math.round((startOfDay(new Date()) - startOfDay(date)) / 864e5);
export const daysUntilDay = (iso) => Math.round((dayOnly(iso) - startOfDay(new Date())) / 864e5);

export const shortDate = (date) =>
  new Date(date).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
export const dayLabel = (iso) =>
  new Date(dayOnly(iso)).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });

export const agoLabel = (date) => {
  const d = daysAgo(date);
  if (d <= 0) return 'Today';
  if (d === 1) return 'Yesterday';
  if (d < 7) return `${d} days ago`;
  if (d < 14) return 'Last week';
  if (d < 60) return `${Math.round(d / 7)} weeks ago`;
  if (d < 365) return `${Math.round(d / 30)} months ago`;
  return shortDate(date);
};

export const dueLabel = (iso) => {
  const d = daysUntilDay(iso);
  if (d === 0) return 'Today';
  if (d === 1) return 'Tomorrow';
  if (d === -1) return 'Yesterday';
  if (d < 0) return `${-d} days overdue`;
  if (d < 7) return `In ${d} days`;
  return dayLabel(iso);
};

export const localIso = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const addDaysIso = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return localIso(d);
};

export const FOLLOW_UP_CHOICES = [
  { value: 0, label: 'No plan' },
  { value: 7, label: 'Every week' },
  { value: 14, label: 'Every 2 weeks' },
  { value: 30, label: 'Every month' },
  { value: 60, label: 'Every 2 months' },
  { value: 90, label: 'Every 3 months' },
  { value: 180, label: 'Every 6 months' },
  { value: 365, label: 'Every year' },
];
export const followUpLabel = (days) => FOLLOW_UP_CHOICES.find((c) => c.value === days)?.label || 'No plan';
