const { body, validationResult } = require('express-validator');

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

module.exports = { validateContact: [...contactRules, handleValidation], handleValidation };
