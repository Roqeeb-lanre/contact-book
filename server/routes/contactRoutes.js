const express = require('express');
const {
  getContacts,
  getContactById,
  createContact,
  updateContact,
  setFavorite,
  deleteContact,
  importContacts,
} = require('../controllers/contactController');
const { validateContact, validateFavorite } = require('../middleware/validateContact');
const { protect } = require('../middleware/auth');

const router = express.Router();

// Every contact route requires a logged-in user
router.use(protect);

router.route('/')
  .get(getContacts)                      // GET    /api/contacts?search=
  .post(validateContact, createContact); // POST   /api/contacts

router.post('/import', importContacts);  // POST   /api/contacts/import

router.route('/:id')
  .get(getContactById)                   // GET    /api/contacts/:id
  .put(validateContact, updateContact)   // PUT    /api/contacts/:id
  .delete(deleteContact);                // DELETE /api/contacts/:id

router.patch('/:id/favorite', validateFavorite, setFavorite); // PATCH /api/contacts/:id/favorite

module.exports = router;
