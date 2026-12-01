const mongoose = require('mongoose');
const Contact = require('../models/Contact');

// Escape special regex characters so user search text is treated literally
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Helper: throw a 404-friendly error for bad or missing IDs
const notFound = (res) => res.status(404).json({ message: 'Contact not found' });

// @desc    Get all contacts (optionally search by name)
// @route   GET /api/contacts?search=ada
const getContacts = async (req, res, next) => {
  try {
    const { search } = req.query;
    const filter = {};

    if (search && search.trim()) {
      filter.name = { $regex: escapeRegex(search.trim()), $options: 'i' };
    }

    const contacts = await Contact.find(filter).sort({ name: 1 });
    res.status(200).json(contacts);
  } catch (error) {
    next(error);
  }
};

// @desc    Get a single contact
// @route   GET /api/contacts/:id
const getContactById = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) return notFound(res);

    const contact = await Contact.findById(req.params.id);
    if (!contact) return notFound(res);

    res.status(200).json(contact);
  } catch (error) {
    next(error);
  }
};

// @desc    Create a contact
// @route   POST /api/contacts
const createContact = async (req, res, next) => {
  try {
    const { name, phone, email } = req.body;
    const contact = await Contact.create({ name, phone, email });
    res.status(201).json(contact);
  } catch (error) {
    next(error);
  }
};

// @desc    Update a contact
// @route   PUT /api/contacts/:id
const updateContact = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) return notFound(res);

    const { name, phone, email } = req.body;
    const contact = await Contact.findByIdAndUpdate(
      req.params.id,
      { name, phone, email },
      { new: true, runValidators: true }
    );
    if (!contact) return notFound(res);

    res.status(200).json(contact);
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a contact
// @route   DELETE /api/contacts/:id
const deleteContact = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) return notFound(res);

    const contact = await Contact.findByIdAndDelete(req.params.id);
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
