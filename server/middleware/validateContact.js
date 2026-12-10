const { body, validationResult } = require('express-validator');
const { PHOTO_RE, MAX_PHOTO_LENGTH } = require('../models/Contact');

// Rules shared by create (POST) and update (PUT)
const contactRules = [
  body('name')
    .trim()
    .notEmpty().withMessage('Name is required').bail()
    .isLength({ max: 100 }).withMessage('Name cannot exceed 100 characters'),
  body('phone')
    .trim()
    .notEmpty().withMessage('Phone number is required').bail()
    .matches(/^\+?[0-9\s\-()]{7,20}$/).withMessage('Please enter a valid phone number'),
  body('email')
    .optional({ values: 'falsy' })
    .trim()
    .isEmail().withMessage('Please enter a valid email address')
    .normalizeEmail({ gmail_remove_dots: false }),
  body('favorite')
    .optional()
    .isBoolean().withMessage('Favourite must be true or false')
    .toBoolean(),
  body('photo')
    .optional({ values: 'falsy' })
    .isLength({ max: MAX_PHOTO_LENGTH }).withMessage('Photo is too large. Choose a smaller picture.').bail()
    .matches(PHOTO_RE).withMessage('Photo must be a JPEG, PNG or WebP image'),
  body('groups')
    .optional()
    .isArray({ max: 5 }).withMessage('A contact can be in at most 5 groups'),
  body('groups.*')
    .isString().withMessage('Each group must be text')
    .trim()
    .notEmpty().withMessage('A group name cannot be empty')
    .isLength({ max: 20 }).withMessage('A group name cannot exceed 20 characters'),
  body('address')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 200 }).withMessage('Address cannot exceed 200 characters'),
  body('notes')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 1000 }).withMessage('Notes cannot exceed 1000 characters'),
  body('birthday')
    .optional({ values: 'falsy' })
    .isISO8601({ strict: true }).withMessage('Birthday must be a valid date').bail()
    .custom((value) => new Date(value) <= new Date()).withMessage('Birthday cannot be in the future'),
];

// Stops the request with a 400 if any rule failed
const handleValidation = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      message: 'Validation failed',
      errors: errors.array().map((e) => ({ field: e.path, message: e.msg })),
    });
  }
  next();
};

const validateFavorite = [
  body('favorite').isBoolean().withMessage('Favourite must be true or false').toBoolean(),
  handleValidation,
];

module.exports = { validateContact: [...contactRules, handleValidation], validateFavorite, handleValidation };
