const ApiError = require('../utils/ApiError');
// Validate req[part] with a Zod schema; replaces it with the parsed (sanitised) value.
module.exports = (schema, part = 'body') => (req, _res, next) => {
  const r = schema.safeParse(req[part]);
  if (!r.success) return next(ApiError.badRequest('Validation failed', r.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message }))));
  req[part] = r.data; return next();
};
