const express = require('express');
const {
  getContacts,
  getContactById,
  createContact,
  updateContact,
  deleteContact,
} = require('../controllers/contactController');
const { validateContact } = require('../middleware/validateContact');

const router = express.Router();

router.route('/')
  .get(getContacts)                      // GET    /api/contacts?search=
  .post(validateContact, createContact); // POST   /api/contacts

router.route('/:id')
  .get(getContactById)                   // GET    /api/contacts/:id
  .put(validateContact, updateContact)   // PUT    /api/contacts/:id
  .delete(deleteContact);                // DELETE /api/contacts/:id

module.exports = router;
