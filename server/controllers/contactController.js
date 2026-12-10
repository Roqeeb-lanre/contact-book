const mongoose = require('mongoose');
const Contact = require('../models/Contact');

// Every function below only touches contacts where owner = the logged-in user (req.user),
// so one user can never see, change or delete another user's contacts.

// Escape special regex characters so user search text is treated literally
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const notFound = (res) => res.status(404).json({ message: 'Contact not found' });

// Optional fields: an empty value means "remove it"
const OPTIONAL_FIELDS = ['email', 'photo', 'address', 'notes', 'birthday'];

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
  return { set, unset };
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

    const contacts = await Contact.find(filter).sort({ name: 1 });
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

module.exports = {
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
