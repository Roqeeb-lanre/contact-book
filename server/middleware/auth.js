const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Protects routes: only requests with a valid "Authorization: Bearer <token>" header get through.
// On success, the logged-in user is available as req.user.
const protect = async (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ message: 'Please log in to continue' });
  }

  try {
    const { id } = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(id);
    if (!user) {
      return res.status(401).json({ message: 'Your account no longer exists. Please sign up again.' });
    }
    req.user = user;
    next();
  } catch (error) {
    const message =
      error.name === 'TokenExpiredError'
        ? 'Your session has expired. Please log in again.'
        : 'Please log in to continue';
    res.status(401).json({ message });
  }
};

module.exports = { protect };
