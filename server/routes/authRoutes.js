const express = require('express');
const { register, login, me } = require('../controllers/authController');
const { validateRegister, validateLogin } = require('../middleware/validateAuth');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.post('/register', validateRegister, register); // POST /api/auth/register
router.post('/login', validateLogin, login);          // POST /api/auth/login
router.get('/me', protect, me);                       // GET  /api/auth/me

module.exports = router;
