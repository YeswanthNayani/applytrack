const ApiError = require('../utils/ApiError');

// validate(schema) returns middleware that checks body, query and params against a Zod schema.
// On success the cleaned data (trimmed, coerced, unknown keys stripped) is placed on req.validated.
// We don't overwrite req.query because it is read-only in newer Express versions.
const validate = (schema) => (req, _res, next) => {
  const result = schema.safeParse({
    body: req.body,
    query: req.query,
    params: req.params,
  });

  if (!result.success) {
    const errors = result.error.issues.map((issue) => ({
      field: issue.path.slice(1).join('.'), // drop the "body"/"query"/"params" prefix
      message: issue.message,
    }));
    return next(new ApiError(400, 'Validation failed', errors));
  }

  req.validated = result.data;
  next();
};

module.exports = validate;
