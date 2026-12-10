const { body, validationResult } = require('express-validator');
const {
  PHOTO_RE, MAX_PHOTO_LENGTH, MAX_CUSTOM_FIELDS, PROFILE_COLORS, FOLLOW_UP_OPTIONS, INTERACTION_TYPES, REPEAT_OPTIONS,
} = require('../models/Contact');

// Accepts YYYY-MM-DD only
const isDay = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));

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
  body('customFields')
    .optional()
    .isArray({ max: MAX_CUSTOM_FIELDS }).withMessage(`A contact can have at most ${MAX_CUSTOM_FIELDS} extra fields`),
  body('customFields.*.label')
    .isString().withMessage('Each extra field needs a name')
    .trim()
    .isLength({ max: 30 }).withMessage('A field name cannot exceed 30 characters'),
  body('customFields.*.value')
    .isString().withMessage('Each extra field needs a value')
    .trim()
    .isLength({ max: 200 }).withMessage('A field value cannot exceed 200 characters'),
  body('profileColor')
    .optional({ values: 'falsy' })
    .isIn(PROFILE_COLORS).withMessage('Choose one of the profile colours'),
  body('followUpEvery')
    .optional({ values: 'null' })
    .isIn(FOLLOW_UP_OPTIONS.map(String)).withMessage('Choose how often to keep in touch'),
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

const validateInteraction = [
  body('type').isIn(INTERACTION_TYPES).withMessage(`Type must be one of: ${INTERACTION_TYPES.join(', ')}`),
  body('date')
    .optional({ values: 'falsy' })
    .isISO8601().withMessage('Date must be a valid date').bail()
    .custom((value) => new Date(value).getTime() <= Date.now() + 36 * 3600e3).withMessage('Date cannot be in the future'),
  body('note').optional({ values: 'falsy' }).isString().trim()
    .isLength({ max: 300 }).withMessage('A history note cannot exceed 300 characters'),
  handleValidation,
];

const validateReminder = [
  body('title').isString().withMessage('Write what to be reminded about').bail().trim()
    .notEmpty().withMessage('Write what to be reminded about').bail()
    .isLength({ max: 100 }).withMessage('A reminder cannot exceed 100 characters'),
  body('dueDate').custom(isDay).withMessage('Choose a date'),
  body('repeat').optional().isIn(REPEAT_OPTIONS).withMessage('Repeat must be none, weekly, monthly or yearly'),
  handleValidation,
];

const validateReminderUpdate = [
  body('done').optional().isBoolean().withMessage('Done must be true or false').toBoolean(),
  body('snoozeDays').optional().isInt({ min: 1, max: 365 }).withMessage('Snooze for 1 to 365 days').toInt(),
  body('title').optional().isString().trim().notEmpty().isLength({ max: 100 }).withMessage('A reminder cannot exceed 100 characters'),
  body('dueDate').optional().custom(isDay).withMessage('Choose a date'),
  body('repeat').optional().isIn(REPEAT_OPTIONS).withMessage('Repeat must be none, weekly, monthly or yearly'),
  handleValidation,
];

const validateSnooze = [
  body('days').isInt({ min: 1, max: 365 }).withMessage('Snooze for 1 to 365 days').toInt(),
  handleValidation,
];

module.exports = { validateInteraction, validateReminder, validateReminderUpdate, validateSnooze, validateContact: [...contactRules, handleValidation], validateFavorite, handleValidation };
