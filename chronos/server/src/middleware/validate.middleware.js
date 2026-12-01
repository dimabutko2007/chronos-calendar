import AppError from '../utils/appError.js';

export function validate(schema, source = 'body') {
  return (req, _res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const issues = result.error.issues.map((issue) => ({
        field: issue.path.join('.') || source,
        message: issue.message,
      }));
      const summary = issues.map((i) => `${i.field}: ${i.message}`).join('; ');
      return next(new AppError(summary || 'Validation failed.', 400, issues));
    }
    req[source] = result.data;
    return next();
  };
}
