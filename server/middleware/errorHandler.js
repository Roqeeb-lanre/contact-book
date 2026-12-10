// 404 for any route that doesn't exist
const notFoundRoute = (req, res) => {
  res.status(404).json({ message: `Route not found: ${req.originalUrl}` });
};

// Central error handler: turns errors into clean JSON responses
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  // Mongoose schema validation errors
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      message: 'Validation failed',
      errors: Object.values(err.errors).map((e) => ({ field: e.path, message: e.message })),
    });
  }

  // Duplicate unique value (e.g. an email that is already registered)
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    return res.status(409).json({
      message: `That ${field} is already in use`,
      errors: [{ field, message: `That ${field} is already in use` }],
    });
  }

  // Malformed ObjectId
  if (err.name === 'CastError') {
    return res.status(400).json({ message: `Invalid ${err.path}: ${err.value}` });
  }

  // Request body too big (e.g. a huge photo or import)
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ message: 'That is too much data at once. Try a smaller photo or fewer contacts.' });
  }

  // Bad JSON in request body
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Invalid JSON in request body' });
  }

  console.error(err);
  res.status(err.status || 500).json({
    message: err.message || 'Server error',
    ...(process.env.NODE_ENV !== 'production' && { stack: err.stack }),
  });
};

module.exports = { notFoundRoute, errorHandler };
