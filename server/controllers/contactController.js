const mongoose = require('mongoose');
const Contact = require('../models/Contact');
const { findDuplicates, phoneKey: dupPhoneKey } = require('../utils/duplicates');
const { nextDue, isoDay, validToday } = require('../utils/insights');

const { PHOTO_RE, MAX_PHOTO_LENGTH, MAX_CUSTOM_FIELDS, MAX_INTERACTIONS, MAX_REMINDERS, PROFILE_COLORS, FOLLOW_UP_OPTIONS } = Contact;
const newId = () => new mongoose.Types.ObjectId();
const plain = (doc) => (doc && typeof doc.toObject === 'function' ? doc.toObject() : doc);

// Every function below only touches contacts where owner = the logged-in user (req.user),
// so one user can never see, change or delete another user's contacts.

// Escape special regex characters so user search text is treated literally
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const notFound = (res) => res.status(404).json({ message: 'Contact not found' });

// Optional fields: an empty value means "remove it"
const OPTIONAL_FIELDS = ['email', 'photo', 'address', 'notes', 'birthday', 'profileColor'];

// The list page doesn't need the full history, reminders or duplicate settings
const LIST_FIELDS = '-interactions -reminders -notDuplicateOf';

// Takes only the fields a user may set, and splits them into $set / $unset for an update
const buildUpdate = (body) => {
  const set = { name: body.name, phone: body.phone };
  const unset = {};
  OPTIONAL_FIELDS.forEach((field) => {
    const value = body[field];
    if (value === undefined || value === null || value === '') unset[field] = '';
    else set[field] = value;
  });
  if (Array.isArray(body.groups)) set.groups = cleanGroups(body.groups);
  if (typeof body.favorite === 'boolean') set.favorite = body.favorite;
  if (Array.isArray(body.customFields)) set.customFields = cleanCustomFields(body.customFields);
  if (body.followUpEvery !== undefined && body.followUpEvery !== null && body.followUpEvery !== '') {
    set.followUpEvery = Number(body.followUpEvery);
  }
  return { set, unset };
};

// Trim extra fields, drop empty ones and repeated names, keep at most 10
const cleanCustomFields = (fields) => {
  const seen = new Set();
  return fields
    .map((f) => ({ label: String(f?.label ?? '').trim(), value: String(f?.value ?? '').trim() }))
    .filter((f) => f.label && f.value && !seen.has(f.label.toLowerCase()) && seen.add(f.label.toLowerCase()))
    .slice(0, MAX_CUSTOM_FIELDS);
};

// Trim, drop empties and duplicates (ignoring capital letters), keep at most 5
const cleanGroups = (groups) => {
  const seen = new Set();
  return groups
    .map((g) => String(g).trim())
    .filter((g) => g && !seen.has(g.toLowerCase()) && seen.add(g.toLowerCase()))
    .slice(0, 5);
};

// @desc    Get the user's contacts (optionally search by name)
// @route   GET /api/contacts?search=ada
const getContacts = async (req, res, next) => {
  try {
    const { search } = req.query;
    const filter = { owner: req.user._id };

    if (search && search.trim()) {
      filter.name = { $regex: escapeRegex(search.trim()), $options: 'i' };
    }

    const contacts = await Contact.find(filter).select(LIST_FIELDS).sort({ name: 1 });
    res.status(200).json(contacts);
  } catch (error) {
    next(error);
  }
};

// @desc    Get one of the user's contacts
// @route   GET /api/contacts/:id
const getContactById = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) return notFound(res);

    const contact = await Contact.findOne({ _id: req.params.id, owner: req.user._id });
    if (!contact) return notFound(res);

    res.status(200).json(contact);
  } catch (error) {
    next(error);
  }
};

// @desc    Create a contact for the user
// @route   POST /api/contacts
const createContact = async (req, res, next) => {
  try {
    const { set } = buildUpdate(req.body);
    const contact = await Contact.create({ ...set, owner: req.user._id });
    res.status(201).json(contact);
  } catch (error) {
    next(error);
  }
};

// @desc    Update one of the user's contacts
// @route   PUT /api/contacts/:id
const updateContact = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) return notFound(res);

    const { set, unset } = buildUpdate(req.body);
    const contact = await Contact.findOneAndUpdate(
      { _id: req.params.id, owner: req.user._id },
      { $set: set, ...(Object.keys(unset).length && { $unset: unset }) },
      { new: true, runValidators: true }
    );
    if (!contact) return notFound(res);

    res.status(200).json(contact);
  } catch (error) {
    next(error);
  }
};

// @desc    Star or unstar a contact
// @route   PATCH /api/contacts/:id/favorite   body: { favorite: true | false }
const setFavorite = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) return notFound(res);

    const contact = await Contact.findOneAndUpdate(
      { _id: req.params.id, owner: req.user._id },
      { $set: { favorite: req.body.favorite } },
      { new: true }
    );
    if (!contact) return notFound(res);

    res.status(200).json(contact);
  } catch (error) {
    next(error);
  }
};

// @desc    Delete one of the user's contacts
// @route   DELETE /api/contacts/:id
const deleteContact = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) return notFound(res);

    const contact = await Contact.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
    if (!contact) return notFound(res);

    res.status(200).json({ message: 'Contact deleted', id: contact._id });
  } catch (error) {
    next(error);
  }
};

// ---------- Import ----------

const MAX_IMPORT = 1000;
const PHONE_RE = /^\+?[0-9\s\-()]{7,20}$/;
const EMAIL_RE = /^\S+@\S+\.\S+$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

// Two numbers are the same contact if their last 10 digits match
// (so 08031234567 and +234 803 123 4567 count as one)
const phoneKey = (phone) => phone.replace(/\D/g, '').slice(-10);

// Makes one imported row safe to save, or explains why it can't be saved
const cleanImportRow = (row) => {
  const name = String(row?.name ?? '').trim().slice(0, 100);
  const phone = String(row?.phone ?? '')
    .replace(/[^\d+\s\-()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!name) return { error: 'No name' };
  if (!PHONE_RE.test(phone)) return { error: phone ? 'Phone number not valid' : 'No phone number' };

  const contact = { name, phone };
  const email = String(row.email ?? '').trim().toLowerCase();
  if (EMAIL_RE.test(email) && email.length <= 254) contact.email = email;
  const address = String(row.address ?? '').trim();
  if (address) contact.address = address.slice(0, 200);
  const notes = String(row.notes ?? '').trim();
  if (notes) contact.notes = notes.slice(0, 1000);
  const birthday = String(row.birthday ?? '').trim();
  if (DATE_RE.test(birthday) && !Number.isNaN(Date.parse(birthday)) && new Date(birthday) <= new Date()) {
    contact.birthday = birthday;
  }
  if (Array.isArray(row.groups)) contact.groups = cleanGroups(row.groups.filter((g) => String(g).length <= 20));
  const photo = String(row.photo ?? '');
  if (photo && photo.length <= MAX_PHOTO_LENGTH && PHOTO_RE.test(photo)) contact.photo = photo;
  if (Array.isArray(row.customFields)) {
    contact.customFields = cleanCustomFields(row.customFields)
      .filter((f) => f.label.length <= 30 && f.value.length <= 200);
  }
  return { contact };
};

// @desc    Add many contacts at once (from a phone or Google export)
// @route   POST /api/contacts/import   body: { contacts: [{ name, phone, email?, address?, notes?, birthday?, groups? }] }
const importContacts = async (req, res, next) => {
  try {
    const rows = req.body?.contacts;
    if (!Array.isArray(rows) || rows.length === 0) {
      return res.status(400).json({ message: 'Send a list of contacts to import' });
    }
    if (rows.length > MAX_IMPORT) {
      return res.status(400).json({ message: `You can import up to ${MAX_IMPORT} contacts at a time` });
    }

    // Phone numbers this user already has
    const existing = await Contact.find({ owner: req.user._id }, 'phone');
    const known = new Set(existing.map((c) => phoneKey(c.phone)));

    const toAdd = [];
    const invalid = [];
    let duplicates = 0;

    rows.forEach((row, index) => {
      const { contact, error } = cleanImportRow(row);
      if (error) {
        invalid.push({ row: index + 1, name: String(row?.name ?? '').slice(0, 100), reason: error });
        return;
      }
      const key = phoneKey(contact.phone);
      if (known.has(key)) {
        duplicates += 1;
        return;
      }
      known.add(key);
      toAdd.push({ ...contact, owner: req.user._id });
    });

    if (toAdd.length) await Contact.insertMany(toAdd);

    res.status(201).json({
      added: toAdd.length,
      duplicates,
      invalid: invalid.length,
      invalidRows: invalid.slice(0, 20),
    });
  } catch (error) {
    next(error);
  }
};

// ---------- Relationship history ----------

// Finds the user's contact as a plain object, or sends a 404
const loadOwn = async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    notFound(res);
    return null;
  }
  const contact = plain(await Contact.findOne({ _id: req.params.id, owner: req.user._id }));
  if (!contact) notFound(res);
  return contact;
};

const saveOwn = (req, set, unset = {}) =>
  Contact.findOneAndUpdate(
    { _id: req.params.id, owner: req.user._id },
    { $set: set, ...(Object.keys(unset).length && { $unset: unset }) },
    { new: true, runValidators: true }
  );

const newestDate = (interactions) =>
  interactions.reduce((latest, i) => (!latest || new Date(i.date) > new Date(latest) ? i.date : latest), null);

// @desc    Log a call, message, meeting, email or note in a contact's history
// @route   POST /api/contacts/:id/interactions   body: { type, date?, note? }
const addInteraction = async (req, res, next) => {
  try {
    const contact = await loadOwn(req, res);
    if (!contact) return;
    const entry = {
      _id: newId(),
      type: req.body.type,
      date: req.body.date ? new Date(req.body.date) : new Date(),
      ...(req.body.note && { note: String(req.body.note).trim() }),
    };
    // newest first; the oldest entries drop off past the limit
    const interactions = [entry, ...(contact.interactions || [])]
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, MAX_INTERACTIONS);
    const updated = await saveOwn(req, { interactions, lastContactedAt: newestDate(interactions) });
    res.status(201).json(updated);
  } catch (error) {
    next(error);
  }
};

// @desc    Remove an entry from a contact's history
// @route   DELETE /api/contacts/:id/interactions/:entryId
const deleteInteraction = async (req, res, next) => {
  try {
    const contact = await loadOwn(req, res);
    if (!contact) return;
    const interactions = (contact.interactions || []).filter((i) => String(i._id) !== req.params.entryId);
    if (interactions.length === (contact.interactions || []).length) {
      return res.status(404).json({ message: 'History entry not found' });
    }
    const last = newestDate(interactions);
    const updated = await saveOwn(req, { interactions, ...(last && { lastContactedAt: last }) }, last ? {} : { lastContactedAt: '' });
    res.status(200).json(updated);
  } catch (error) {
    next(error);
  }
};

// ---------- Reminders ----------

// @desc    Add a reminder for a contact
// @route   POST /api/contacts/:id/reminders   body: { title, dueDate, repeat? }
const addReminder = async (req, res, next) => {
  try {
    const contact = await loadOwn(req, res);
    if (!contact) return;
    const reminders = contact.reminders || [];
    if (reminders.filter((r) => !r.done).length >= MAX_REMINDERS) {
      return res.status(400).json({ message: `A contact can have at most ${MAX_REMINDERS} open reminders` });
    }
    const reminder = {
      _id: newId(),
      title: String(req.body.title).trim(),
      dueDate: new Date(`${req.body.dueDate}T00:00:00Z`),
      repeat: req.body.repeat || 'none',
      done: false,
    };
    // keep the list within the limit by dropping the oldest finished reminders
    const finished = reminders.filter((r) => r.done).sort((a, b) => new Date(b.doneAt || 0) - new Date(a.doneAt || 0));
    const open = reminders.filter((r) => !r.done);
    const next = [...open, reminder, ...finished].slice(0, MAX_REMINDERS);
    const updated = await saveOwn(req, { reminders: next });
    res.status(201).json(updated);
  } catch (error) {
    next(error);
  }
};

// @desc    Mark a reminder done, snooze it, or change it
// @route   PATCH /api/contacts/:id/reminders/:reminderId
//          body: { done: true } | { snoozeDays: 1 } | { title?, dueDate?, repeat? }   (+ today: 'YYYY-MM-DD')
const updateReminder = async (req, res, next) => {
  try {
    const contact = await loadOwn(req, res);
    if (!contact) return;
    const today = validToday(req.body.today);
    const reminders = (contact.reminders || []).map((r) => ({ ...r }));
    const reminder = reminders.find((r) => String(r._id) === req.params.reminderId);
    if (!reminder) return res.status(404).json({ message: 'Reminder not found' });

    let message = 'Reminder updated';
    if (req.body.done === true) {
      if (reminder.repeat && reminder.repeat !== 'none') {
        // a repeating reminder moves on to its next date instead of closing
        reminder.dueDate = new Date(`${nextDue(isoDay(reminder.dueDate), reminder.repeat, today)}T00:00:00Z`);
        message = `Done. Next one is on ${isoDay(reminder.dueDate)}`;
      } else {
        reminder.done = true;
        reminder.doneAt = new Date();
        message = 'Reminder done';
      }
    } else if (req.body.done === false) {
      reminder.done = false;
      delete reminder.doneAt;
    } else if (req.body.snoozeDays) {
      const from = isoDay(reminder.dueDate) > today ? isoDay(reminder.dueDate) : today;
      reminder.dueDate = new Date(Date.parse(`${from}T00:00:00Z`) + Number(req.body.snoozeDays) * 864e5);
      message = `Snoozed until ${isoDay(reminder.dueDate)}`;
    }
    if (req.body.title) reminder.title = String(req.body.title).trim();
    if (req.body.dueDate) reminder.dueDate = new Date(`${req.body.dueDate}T00:00:00Z`);
    if (req.body.repeat) reminder.repeat = req.body.repeat;

    const updated = await saveOwn(req, { reminders });
    res.status(200).json({ message, contact: updated });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a reminder
// @route   DELETE /api/contacts/:id/reminders/:reminderId
const deleteReminder = async (req, res, next) => {
  try {
    const contact = await loadOwn(req, res);
    if (!contact) return;
    const reminders = (contact.reminders || []).filter((r) => String(r._id) !== req.params.reminderId);
    if (reminders.length === (contact.reminders || []).length) return res.status(404).json({ message: 'Reminder not found' });
    const updated = await saveOwn(req, { reminders });
    res.status(200).json(updated);
  } catch (error) {
    next(error);
  }
};

// @desc    Hide follow-up suggestions for a contact for a while
// @route   POST /api/contacts/:id/follow-up/snooze   body: { days, today? }
const snoozeFollowUp = async (req, res, next) => {
  try {
    const contact = await loadOwn(req, res);
    if (!contact) return;
    const today = validToday(req.body.today);
    const until = new Date(Date.parse(`${today}T00:00:00Z`) + Number(req.body.days) * 864e5);
    const updated = await saveOwn(req, { followUpSnoozedUntil: until });
    res.status(200).json(updated);
  } catch (error) {
    next(error);
  }
};

// ---------- Duplicates ----------

// @desc    Groups of contacts that look like the same person
// @route   GET /api/contacts/duplicates
const getDuplicates = async (req, res, next) => {
  try {
    const contacts = (await Contact.find({ owner: req.user._id }).select('-reminders')).map(plain);
    const groups = findDuplicates(contacts).map((g) => ({
      ...g,
      contacts: g.contacts.map(({ interactions, notDuplicateOf, ...c }) => ({ ...c, historyCount: (interactions || []).length })),
    }));
    res.status(200).json({ groups, count: groups.length });
  } catch (error) {
    next(error);
  }
};

const ownAll = async (req, ids) => {
  const found = [];
  for (const id of ids) {
    if (!mongoose.Types.ObjectId.isValid(id)) return null;
    const contact = plain(await Contact.findOne({ _id: id, owner: req.user._id }));
    if (!contact) return null;
    found.push(contact);
  }
  return found;
};

// @desc    "These are different people": stop suggesting them as duplicates
// @route   POST /api/contacts/duplicates/dismiss   body: { ids: [id, id, ...] }
const dismissDuplicates = async (req, res, next) => {
  try {
    const ids = [...new Set((req.body.ids || []).map(String))];
    if (ids.length < 2 || ids.length > 20) return res.status(400).json({ message: 'Send between 2 and 20 contact ids' });
    const contacts = await ownAll(req, ids);
    if (!contacts) return res.status(404).json({ message: 'Contact not found' });
    for (const c of contacts) {
      const others = ids.filter((i) => i !== String(c._id));
      const notDuplicateOf = [...new Set([...(c.notDuplicateOf || []).map(String), ...others])];
      await Contact.findOneAndUpdate({ _id: c._id, owner: req.user._id }, { $set: { notDuplicateOf } });
    }
    res.status(200).json({ message: 'Marked as different people' });
  } catch (error) {
    next(error);
  }
};

// @desc    Merge duplicates into one contact. Nothing is lost: empty details are filled from the others,
//          groups, extra fields, history and reminders are combined, and other phone numbers are kept as extra fields.
// @route   POST /api/contacts/merge   body: { keepId, mergeIds: [...] }
const mergeContacts = async (req, res, next) => {
  try {
    const keepId = String(req.body.keepId || '');
    const mergeIds = [...new Set((req.body.mergeIds || []).map(String))].filter((i) => i !== keepId);
    if (!keepId || !mergeIds.length || mergeIds.length > 19) {
      return res.status(400).json({ message: 'Choose the contact to keep and at least one to merge into it' });
    }
    const all = await ownAll(req, [keepId, ...mergeIds]);
    if (!all) return res.status(404).json({ message: 'Contact not found' });
    const [keep, ...others] = all;

    const set = {};
    ['email', 'photo', 'address', 'birthday', 'profileColor'].forEach((field) => {
      if (!keep[field]) {
        const from = others.find((o) => o[field]);
        if (from) set[field] = from[field];
      }
    });

    const notes = [...new Set([keep, ...others].map((c) => (c.notes || '').trim()).filter(Boolean))];
    if (notes.length) set.notes = notes.join('\n\n').slice(0, 1000);

    set.groups = cleanGroups([keep, ...others].flatMap((c) => c.groups || []));
    set.favorite = [keep, ...others].some((c) => c.favorite);

    const extra = [...(keep.customFields || []), ...others.flatMap((o) => o.customFields || [])];
    const phones = new Set([dupPhoneKey(keep.phone)]);
    const emails = new Set([(set.email || keep.email || '').toLowerCase()]);
    others.forEach((o) => {
      if (!phones.has(dupPhoneKey(o.phone))) {
        phones.add(dupPhoneKey(o.phone));
        extra.push({ label: phones.size === 2 ? 'Other phone' : `Other phone ${phones.size - 1}`, value: o.phone });
      }
      if (o.email && !emails.has(o.email.toLowerCase())) {
        emails.add(o.email.toLowerCase());
        extra.push({ label: emails.size === 2 ? 'Other email' : `Other email ${emails.size - 1}`, value: o.email });
      }
    });
    set.customFields = cleanCustomFields(extra);

    set.interactions = [keep, ...others]
      .flatMap((c) => c.interactions || [])
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, MAX_INTERACTIONS);
    const last = newestDate(set.interactions);
    if (last) set.lastContactedAt = last;
    set.reminders = [keep, ...others].flatMap((c) => c.reminders || []).slice(0, MAX_REMINDERS);
    set.followUpEvery = keep.followUpEvery || Math.max(0, ...others.map((o) => o.followUpEvery || 0));
    set.notDuplicateOf = [...new Set([keep, ...others].flatMap((c) => (c.notDuplicateOf || []).map(String)))]
      .filter((i) => i !== keepId && !mergeIds.includes(i));

    const merged = await Contact.findOneAndUpdate(
      { _id: keepId, owner: req.user._id },
      { $set: set },
      { new: true, runValidators: true }
    );
    for (const id of mergeIds) await Contact.findOneAndDelete({ _id: id, owner: req.user._id });

    res.status(200).json({ message: `Merged ${others.length + 1} contacts into ${merged.name}`, contact: merged, removed: mergeIds });
  } catch (error) {
    next(error);
  }
};

// ---------- Smart categorisation ----------

// @desc    Add suggested groups to many contacts at once
// @route   POST /api/contacts/bulk-groups   body: { updates: [{ id, add: ['Work'] }] }
const bulkAddGroups = async (req, res, next) => {
  try {
    const updates = req.body.updates;
    if (!Array.isArray(updates) || !updates.length || updates.length > 1000) {
      return res.status(400).json({ message: 'Send between 1 and 1000 updates' });
    }
    let changed = 0;
    for (const u of updates) {
      if (!mongoose.Types.ObjectId.isValid(u?.id) || !Array.isArray(u.add)) continue;
      const add = u.add.map((g) => String(g).trim()).filter((g) => g && g.length <= 20);
      if (!add.length) continue;
      const contact = plain(await Contact.findOne({ _id: u.id, owner: req.user._id }));
      if (!contact) continue;
      const groups = cleanGroups([...(contact.groups || []), ...add]);
      if (groups.length !== (contact.groups || []).length) {
        await Contact.findOneAndUpdate({ _id: u.id, owner: req.user._id }, { $set: { groups } }, { runValidators: true });
        changed += 1;
      }
    }
    res.status(200).json({ message: `${changed} ${changed === 1 ? 'contact' : 'contacts'} sorted into groups`, changed });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  addInteraction,
  deleteInteraction,
  addReminder,
  updateReminder,
  deleteReminder,
  snoozeFollowUp,
  getDuplicates,
  dismissDuplicates,
  mergeContacts,
  bulkAddGroups,
  cleanCustomFields,
  PROFILE_COLORS,
  FOLLOW_UP_OPTIONS,
  getContacts,
  getContactById,
  createContact,
  updateContact,
  setFavorite,
  deleteContact,
  importContacts,
  phoneKey,
  cleanImportRow,
};
