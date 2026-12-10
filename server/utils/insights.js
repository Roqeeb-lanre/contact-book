// Contact analytics, reminders and follow-up suggestions.
// Plain functions of (contacts, today) so they are easy to test.
// "today" is the user's own date as YYYY-MM-DD (sent by the website), so Lagos midnight is used, not the server's.

const DAY = 864e5;

const isoDay = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');
const dayNumber = (iso) => Math.floor(Date.parse(`${iso}T00:00:00Z`) / DAY);
const daysBetween = (fromIso, toIso) => dayNumber(toIso) - dayNumber(fromIso);
const validToday = (value) => (/^\d{4}-\d{2}-\d{2}$/.test(value || '') && !Number.isNaN(Date.parse(value)) ? value : isoDay(new Date()));

// Days until the next birthday (0 = today). 29 Feb counts as 28 Feb in other years.
const daysUntilBirthday = (birthday, today) => {
  if (!birthday) return null;
  const [, m, d] = isoDay(birthday).split('-').map(Number);
  const [ty] = today.split('-').map(Number);
  const target = (year) => {
    const leap = new Date(Date.UTC(year, 1, 29)).getUTCMonth() === 1;
    const day = m === 2 && d === 29 && !leap ? 28 : d;
    return isoDay(Date.UTC(year, m - 1, day));
  };
  let next = target(ty);
  if (next < today) next = target(ty + 1);
  return daysBetween(today, next);
};

const ageOn = (birthday, onIso) => {
  const [by, bm, bd] = isoDay(birthday).split('-').map(Number);
  const [y, m, d] = onIso.split('-').map(Number);
  return y - by - (m < bm || (m === bm && d < bd) ? 1 : 0);
};

const lastTouch = (c) => {
  const dates = (c.interactions || []).map((i) => isoDay(i.date));
  if (c.lastContactedAt) dates.push(isoDay(c.lastContactedAt));
  return dates.sort().pop() || '';
};

const everyLabel = (days) =>
  ({ 7: 'every week', 14: 'every 2 weeks', 30: 'every month', 60: 'every 2 months', 90: 'every 3 months', 180: 'every 6 months', 365: 'every year' }[days] ||
  `every ${days} days`);

const pick = (c) => ({ contactId: c._id, name: c.name, photo: c.photo || null, phone: c.phone });

// ---------- Nigerian mobile networks, from the number's prefix ----------
const NETWORKS = {
  MTN: ['0803', '0806', '0703', '0706', '0813', '0816', '0810', '0814', '0903', '0906', '0913', '0916', '0704', '07025', '07026'],
  Glo: ['0805', '0807', '0705', '0815', '0811', '0905', '0915'],
  Airtel: ['0802', '0808', '0708', '0812', '0701', '0902', '0901', '0904', '0907', '0912'],
  '9mobile': ['0809', '0818', '0817', '0909', '0908'],
};

const localNumber = (phone = '') => {
  const digits = String(phone).replace(/\D/g, '');
  if (digits.startsWith('234') && digits.length === 13) return `0${digits.slice(3)}`;
  if (digits.startsWith('0') && digits.length === 11) return digits;
  if (digits.length === 10 && /^[789]/.test(digits)) return `0${digits}`;
  return '';
};

const networkOf = (phone) => {
  const local = localNumber(phone);
  if (!local) return String(phone).trim().startsWith('+') ? 'Outside Nigeria' : 'Other';
  const found = Object.entries(NETWORKS).find(([, prefixes]) => prefixes.some((p) => local.startsWith(p)));
  return found ? found[0] : 'Other';
};

// "27 Bode Thomas Street, Surulere, Lagos" -> "Lagos"
const cityOf = (address = '') => {
  const parts = String(address).split(',').map((p) => p.trim()).filter(Boolean);
  if (!parts.length) return '';
  let city = parts[parts.length - 1];
  if (/^(nigeria|ng)$/i.test(city) && parts.length > 1) city = parts[parts.length - 2];
  city = city.replace(/\bstate\b/i, '').replace(/\d+/g, '').trim();
  if (/^fct$/i.test(city)) city = 'Abuja';
  return city ? city.charAt(0).toUpperCase() + city.slice(1) : '';
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// The last 12 months, oldest first: [{ key: '2026-01', label: 'Jan' }, ...]
const lastMonths = (today, count = 12) => {
  const [y, m] = today.split('-').map(Number);
  return Array.from({ length: count }, (_, i) => {
    const date = new Date(Date.UTC(y, m - 1 - (count - 1 - i), 1));
    return { key: isoDay(date).slice(0, 7), label: MONTHS[date.getUTCMonth()], year: date.getUTCFullYear() };
  });
};

const OPTIONAL = ['email', 'photo', 'address', 'birthday', 'notes', 'groups'];
const filled = (c, field) => (field === 'groups' ? (c.groups || []).length > 0 : !!c[field]);

// ---------- Analytics dashboard ----------
const buildInsights = (contacts, todayRaw) => {
  const today = validToday(todayRaw);
  const thisMonth = today.slice(0, 7);
  const months = lastMonths(today);
  const prevMonth = months[months.length - 2].key;

  const count = (list, keyFn) => {
    const out = {};
    list.forEach((item) => {
      const key = keyFn(item);
      if (key) out[key] = (out[key] || 0) + 1;
    });
    return out;
  };
  const top = (obj, n) =>
    Object.entries(obj)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, n)
      .map(([name, value]) => ({ name, count: value }));

  const added = count(contacts, (c) => isoDay(c.createdAt).slice(0, 7));
  const allInteractions = contacts.flatMap((c) => (c.interactions || []).map((i) => ({ ...i, contact: c })));
  const interactionMonths = count(allInteractions, (i) => isoDay(i.date).slice(0, 7));

  const groupCounts = {};
  contacts.forEach((c) => (c.groups || []).forEach((g) => { groupCounts[g] = (groupCounts[g] || 0) + 1; }));

  const missing = Object.fromEntries(OPTIONAL.map((f) => [f, contacts.filter((c) => !filled(c, f)).length]));
  const completenessAvg = contacts.length
    ? Math.round((contacts.reduce((sum, c) => sum + OPTIONAL.filter((f) => filled(c, f)).length / OPTIONAL.length, 0) / contacts.length) * 100)
    : 0;

  const touched = contacts.map((c) => ({ c, last: lastTouch(c) }));
  const contactedLast30 = touched.filter((t) => t.last && daysBetween(t.last, today) <= 30).length;
  const neverContacted = touched.filter((t) => !t.last).length;

  const since90 = isoDay(dayNumber(today) * DAY - 90 * DAY);
  const mostContacted = contacts
    .map((c) => ({ ...pick(c), count: (c.interactions || []).filter((i) => isoDay(i.date) >= since90).length, lastContactedAt: lastTouch(c) || null }))
    .filter((c) => c.count > 0)
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, 5);

  const withPlan = contacts.filter((c) => c.followUpEvery > 0);
  const onTrack = withPlan.filter((c) => {
    const last = lastTouch(c);
    return last && daysBetween(last, today) < c.followUpEvery;
  }).length;

  const byType = count(allInteractions, (i) => i.type);
  const birthdayMonths = Array(12).fill(0);
  contacts.forEach((c) => {
    if (c.birthday) birthdayMonths[Number(isoDay(c.birthday).slice(5, 7)) - 1] += 1;
  });

  const networks = count(contacts, (c) => networkOf(c.phone));
  const networkOrder = ['MTN', 'Airtel', 'Glo', '9mobile', 'Outside Nigeria', 'Other'];

  return {
    today,
    totals: {
      contacts: contacts.length,
      favorites: contacts.filter((c) => c.favorite).length,
      groups: Object.keys(groupCounts).length,
      addedThisMonth: added[thisMonth] || 0,
      addedLastMonth: added[prevMonth] || 0,
      interactions: allInteractions.length,
      interactionsThisMonth: interactionMonths[thisMonth] || 0,
      contactedLast30,
      neverContacted,
      completeness: completenessAvg,
      followUpPlans: withPlan.length,
      followUpOnTrack: onTrack,
    },
    addedByMonth: months.map((m) => ({ ...m, count: added[m.key] || 0 })),
    interactionsByMonth: months.map((m) => ({ ...m, count: interactionMonths[m.key] || 0 })),
    interactionsByType: ['call', 'message', 'meeting', 'email', 'note'].map((t) => ({ name: t, count: byType[t] || 0 })),
    groups: top(groupCounts, 10),
    ungrouped: contacts.filter((c) => !(c.groups || []).length).length,
    locations: top(count(contacts, (c) => cityOf(c.address)), 8),
    noLocation: contacts.filter((c) => !cityOf(c.address)).length,
    networks: networkOrder.filter((n) => networks[n]).map((n) => ({ name: n, count: networks[n] })),
    birthdaysByMonth: MONTHS.map((label, i) => ({ label, count: birthdayMonths[i] })),
    missing,
    mostContacted,
  };
};

// ---------- Reminders, birthdays and follow-up suggestions ----------
const buildAgenda = (contacts, todayRaw) => {
  const today = validToday(todayRaw);

  const reminders = contacts
    .flatMap((c) =>
      (c.reminders || [])
        .filter((r) => !r.done)
        .map((r) => {
          const due = isoDay(r.dueDate);
          const days = daysBetween(today, due);
          return {
            _id: r._id,
            ...pick(c),
            title: r.title,
            dueDate: due,
            repeat: r.repeat || 'none',
            days,
            status: days < 0 ? 'overdue' : days === 0 ? 'today' : 'upcoming',
          };
        })
    )
    .filter((r) => r.days <= 30)
    .sort((a, b) => a.days - b.days || a.name.localeCompare(b.name));

  const birthdays = contacts
    .filter((c) => c.birthday)
    .map((c) => {
      const days = daysUntilBirthday(c.birthday, today);
      const on = isoDay(dayNumber(today) * DAY + days * DAY);
      return { ...pick(c), days, turns: ageOn(c.birthday, on) };
    })
    .filter((b) => b.days <= 14)
    .sort((a, b) => a.days - b.days || a.name.localeCompare(b.name));

  const suggestions = [];
  contacts.forEach((c) => {
    if (c.followUpSnoozedUntil && isoDay(c.followUpSnoozedUntil) > today) return;
    const last = lastTouch(c);
    const since = last ? daysBetween(last, today) : null;
    const age = c.createdAt ? daysBetween(isoDay(c.createdAt), today) : 0;
    const timesTalked = (c.interactions || []).length;

    if (c.followUpEvery > 0) {
      const waited = since ?? age;
      if (waited >= c.followUpEvery) {
        suggestions.push({
          ...pick(c),
          kind: 'plan',
          days: waited,
          priority: 3 + Math.min(2, waited / c.followUpEvery - 1),
          message: last
            ? `You planned to keep in touch ${everyLabel(c.followUpEvery)}. Your last contact was ${since} days ago.`
            : `You planned to keep in touch ${everyLabel(c.followUpEvery)}, but no contact is logged yet.`,
        });
      }
      return;
    }
    if (timesTalked >= 3 && since !== null && since >= 60) {
      suggestions.push({ ...pick(c), kind: 'quiet', days: since, priority: 2.2, message: `You've talked ${timesTalked} times, but not for ${since} days. Check in?` });
      return;
    }
    if (c.favorite && (since === null ? age >= 30 : since >= 30)) {
      suggestions.push({
        ...pick(c),
        kind: 'favourite',
        days: since ?? age,
        priority: 2,
        message: since === null ? 'A favourite with no contact logged yet.' : `A favourite you haven't been in touch with for ${since} days.`,
      });
      return;
    }
    if (timesTalked === 0 && age <= 14) {
      suggestions.push({ ...pick(c), kind: 'new', days: age, priority: 1, message: 'New contact. Say hello so they remember you.' });
    }
  });
  suggestions.sort((a, b) => b.priority - a.priority || b.days - a.days || a.name.localeCompare(b.name));

  const overdue = reminders.filter((r) => r.status === 'overdue').length;
  const dueToday = reminders.filter((r) => r.status === 'today').length;
  const birthdaysToday = birthdays.filter((b) => b.days === 0).length;

  return {
    today,
    reminders,
    birthdays,
    suggestions: suggestions.slice(0, 25),
    counts: {
      overdue,
      today: dueToday,
      upcoming: reminders.length - overdue - dueToday,
      birthdaysToday,
      suggestions: Math.min(25, suggestions.length),
      // the number shown on the bell in the navbar
      attention: overdue + dueToday + birthdaysToday,
    },
  };
};

// The next due date of a repeating reminder
const nextDue = (dueIso, repeat, todayIso) => {
  const step = (iso) => {
    const [y, m, d] = iso.split('-').map(Number);
    if (repeat === 'weekly') return isoDay(Date.UTC(y, m - 1, d + 7));
    if (repeat === 'monthly') {
      const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
      return isoDay(Date.UTC(y, m, Math.min(d, last)));
    }
    if (repeat === 'yearly') return isoDay(Date.UTC(y + 1, m - 1, m === 2 && d === 29 ? 28 : d));
    return iso;
  };
  let next = step(dueIso);
  // skip past dates, so a long-overdue weekly reminder lands on its next future week
  while (next <= todayIso && next !== dueIso) next = step(next);
  return next;
};

module.exports = {
  buildInsights,
  buildAgenda,
  nextDue,
  daysUntilBirthday,
  networkOf,
  cityOf,
  lastTouch,
  isoDay,
  validToday,
  daysBetween,
};
