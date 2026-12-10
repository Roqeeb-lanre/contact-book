const express = require('express');
const {
  getContacts,
  getContactById,
  createContact,
  updateContact,
  setFavorite,
  deleteContact,
  importContacts,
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
} = require('../controllers/contactController');
const {
  validateContact, validateFavorite, validateInteraction, validateReminder, validateReminderUpdate, validateSnooze,
} = require('../middleware/validateContact');
const { protect } = require('../middleware/auth');

const router = express.Router();

// Every contact route requires a logged-in user
router.use(protect);

router.route('/')
  .get(getContacts)                      // GET    /api/contacts?search=
  .post(validateContact, createContact); // POST   /api/contacts

router.post('/import', importContacts);  // POST   /api/contacts/import

// Smart duplicate detection and merging
router.get('/duplicates', getDuplicates);                 // GET  /api/contacts/duplicates
router.post('/duplicates/dismiss', dismissDuplicates);    // POST /api/contacts/duplicates/dismiss
router.post('/merge', mergeContacts);                     // POST /api/contacts/merge

// Smart categorisation: add suggested groups to many contacts
router.post('/bulk-groups', bulkAddGroups);               // POST /api/contacts/bulk-groups

router.route('/:id')
  .get(getContactById)                   // GET    /api/contacts/:id
  .put(validateContact, updateContact)   // PUT    /api/contacts/:id
  .delete(deleteContact);                // DELETE /api/contacts/:id

router.patch('/:id/favorite', validateFavorite, setFavorite); // PATCH /api/contacts/:id/favorite

// Relationship history
router.post('/:id/interactions', validateInteraction, addInteraction);      // POST   /api/contacts/:id/interactions
router.delete('/:id/interactions/:entryId', deleteInteraction);            // DELETE /api/contacts/:id/interactions/:entryId

// Reminders
router.post('/:id/reminders', validateReminder, addReminder);                         // POST   /api/contacts/:id/reminders
router.patch('/:id/reminders/:reminderId', validateReminderUpdate, updateReminder);   // PATCH  /api/contacts/:id/reminders/:reminderId
router.delete('/:id/reminders/:reminderId', deleteReminder);                          // DELETE /api/contacts/:id/reminders/:reminderId

// Follow-up suggestions
router.post('/:id/follow-up/snooze', validateSnooze, snoozeFollowUp);      // POST   /api/contacts/:id/follow-up/snooze

module.exports = router;
