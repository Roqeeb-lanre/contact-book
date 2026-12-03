const User = require('../models/User');
const generateToken = require('../utils/generateToken');

// What we send back about a user (never the password)
const publicUser = (user) => ({ _id: user._id, name: user.name, email: user.email });

// @desc    Create an account
// @route   POST /api/auth/register
const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    if (await User.exists({ email })) {
      return res.status(409).json({
        message: 'An account with this email already exists',
        errors: [{ field: 'email', message: 'This email is already registered. Log in instead.' }],
      });
    }

    const user = await User.create({ name, email, password });
    res.status(201).json({ user: publicUser(user), token: generateToken(user._id) });
  } catch (error) {
    next(error);
  }
};

// @desc    Log in
// @route   POST /api/auth/login
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).select('+password');

    // Same message for "no such user" and "wrong password", so attackers can't tell which emails exist
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: 'Incorrect email or password' });
    }

    res.status(200).json({ user: publicUser(user), token: generateToken(user._id) });
  } catch (error) {
    next(error);
  }
};

// @desc    Get the logged-in user
// @route   GET /api/auth/me
const me = (req, res) => {
  res.status(200).json({ user: publicUser(req.user) });
};

module.exports = { register, login, me };
