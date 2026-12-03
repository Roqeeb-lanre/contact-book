const { body } = require('express-validator');
const { handleValidation } = require('./validateContact');

const validateRegister = [
  body('name')
    .trim()
    .notEmpty().withMessage('Enter your name').bail()
    .isLength({ max: 60 }).withMessage('Name cannot exceed 60 characters'),
  body('email')
    .trim()
    .notEmpty().withMessage('Enter your email').bail()
    .isEmail().withMessage('Enter an email like name@example.com')
    .normalizeEmail({ gmail_remove_dots: false }),
  body('password')
    .isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  handleValidation,
];

const validateLogin = [
  body('email')
    .trim()
    .notEmpty().withMessage('Enter your email').bail()
    .isEmail().withMessage('Enter an email like name@example.com')
    .normalizeEmail({ gmail_remove_dots: false }),
  body('password').notEmpty().withMessage('Enter your password'),
  handleValidation,
];

module.exports = { validateRegister, validateLogin };
