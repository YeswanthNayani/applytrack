// An error we throw on purpose (bad input, not found, unauthorised...).
// The central error handler turns it into a clean JSON response.
class ApiError extends Error {
  constructor(statusCode, message, errors) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors; // optional: field-level details
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = ApiError;
