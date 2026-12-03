const jwt = require('jsonwebtoken');

// Creates a signed token that proves who the user is. It expires after 7 days.
const generateToken = (userId) =>
  jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: '7d' });

module.exports = generateToken;
