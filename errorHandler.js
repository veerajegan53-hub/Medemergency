/* eslint-disable no-unused-vars */

/**
 * Central error handler. Never leaks stack traces or internal details
 * to the client — logs full detail server-side only.
 */
function errorHandler(err, req, res, next) {
  // eslint-disable-next-line no-console
  console.error(`[error] ${req.method} ${req.originalUrl}:`, err.message);
  if (process.env.NODE_ENV !== 'production') {
    // eslint-disable-next-line no-console
    console.error(err.stack);
  }

  const status = err.statusCode || 500;
  const message = status === 500 ? 'An unexpected error occurred. Please try again.' : err.message;

  res.status(status).json({ error: message });
}

function notFoundHandler(req, res) {
  res.status(404).json({ error: 'The requested resource was not found.' });
}

class AppError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}

module.exports = { errorHandler, notFoundHandler, AppError };