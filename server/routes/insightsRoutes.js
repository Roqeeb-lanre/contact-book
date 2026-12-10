const express = require('express');
const { getInsights, getAgenda } = require('../controllers/insightsController');
const { protect } = require('../middleware/auth');

const router = express.Router();

// Both need a logged-in user
router.get('/insights', protect, getInsights);   // GET /api/insights?today=YYYY-MM-DD
router.get('/reminders', protect, getAgenda);    // GET /api/reminders?today=YYYY-MM-DD

module.exports = router;
