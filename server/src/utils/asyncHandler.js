// Express 4 does not catch errors thrown inside async functions.
// This wrapper forwards any rejected promise to next(), i.e. the error handler,
// so controllers can simply `throw new ApiError(...)` without try/catch everywhere.
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = asyncHandler;
