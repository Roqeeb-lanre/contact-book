const mongoose = require('mongoose');
const Contact = require('../models/Contact');

// Every function below only touches contacts where owner = the logged-in user (req.user),
// so one user can never see, change or delete another user's contacts.

// Escape special regex characters so user search text is treated literally
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const notFound = (res) => res.status(404).json({ message: 'Contact not found' });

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
    const { name, phone, email } = req.body;
    const contact = await Contact.create({ owner: req.user._id, name, phone, email });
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

    const { name, phone, email } = req.body;
    const contact = await Contact.findOneAndUpdate(
      { _id: req.params.id, owner: req.user._id },
      { name, phone, email },
      { new: true, runValidators: true }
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

module.exports = {
  getContacts,
  getContactById,
  createContact,
  updateContact,
  deleteContact,
};
