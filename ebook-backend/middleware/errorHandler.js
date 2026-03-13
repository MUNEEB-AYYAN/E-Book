/**
 * Centralized error handling middleware.
 * Maps known Mongoose / JWT / Stripe errors to clean HTTP responses.
 */
const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let errors = null;

  // ── Mongoose: CastError (invalid ObjectId) ──────────────────────────────────
  if (err.name === 'CastError') {
    statusCode = 404;
    message = `Resource not found with id: ${err.value}`;
  }

  // ── Mongoose: duplicate key ──────────────────────────────────────────────────
  if (err.code === 11000) {
    statusCode = 400;
    const field = Object.keys(err.keyValue || {})[0];
    const value = err.keyValue ? err.keyValue[field] : 'value';
    message = `${field ? field.charAt(0).toUpperCase() + field.slice(1) : 'Field'} '${value}' already exists.`;
  }

  // ── Mongoose: ValidationError ────────────────────────────────────────────────
  if (err.name === 'ValidationError') {
    statusCode = 400;
    errors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    message = errors.map((e) => e.message).join('. ');
  }

  // ── JWT: invalid signature ───────────────────────────────────────────────────
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid authentication token.';
  }

  // ── JWT: expired ─────────────────────────────────────────────────────────────
  if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Authentication token has expired.';
  }

  // ── Multer: file size ────────────────────────────────────────────────────────
  if (err.code === 'LIMIT_FILE_SIZE') {
    statusCode = 400;
    message = 'File is too large. Maximum size is 50MB.';
  }

  // ── Multer: unexpected field ──────────────────────────────────────────────────
  if (err.code === 'LIMIT_UNEXPECTED_FILE') {
    statusCode = 400;
    message = `Unexpected file field: ${err.field}`;
  }

  // ── Stripe: card errors ───────────────────────────────────────────────────────
  if (err.type === 'StripeCardError') {
    statusCode = 402;
    message = err.message;
  }

  if (err.type && err.type.startsWith('Stripe')) {
    statusCode = 400;
    message = err.message;
  }

  // ── Log in development ────────────────────────────────────────────────────────
  if (process.env.NODE_ENV === 'development') {
    console.error('──────────────── ERROR ────────────────');
    console.error(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`);
    console.error(`Status: ${statusCode}`);
    console.error(`Message: ${message}`);
    console.error(err.stack);
    console.error('───────────────────────────────────────');
  }

  const response = {
    success: false,
    message,
  };

  if (errors) response.errors = errors;

  if (process.env.NODE_ENV === 'development') {
    response.stack = err.stack;
  }

  res.status(statusCode).json(response);
};

module.exports = errorHandler;
