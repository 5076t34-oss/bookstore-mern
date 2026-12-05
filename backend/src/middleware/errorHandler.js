import mongoose from 'mongoose';

/** 404 for any route that doesn't exist */
export function notFound(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

/**
 * Central error handler. Express 5 forwards errors from async handlers here
 * automatically, so controllers don't need try/catch.
 */
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  // Invalid data according to the Mongoose schema
  if (err instanceof mongoose.Error.ValidationError) {
    const errors = Object.fromEntries(Object.entries(err.errors).map(([k, v]) => [k, v.message]));
    return res.status(400).json({ message: 'Validation failed', errors });
  }
  // Malformed ObjectId, e.g. /api/books/abc
  if (err instanceof mongoose.Error.CastError) {
    return res.status(400).json({ message: `Invalid ${err.path}: ${err.value}` });
  }
  // Unique index violation (e.g. two sign-ups with the same email at the same moment)
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue ?? {})[0] ?? 'value';
    return res.status(409).json({ message: `That ${field} is already in use` });
  }
  // Bad JSON body
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Malformed JSON body' });
  }

  console.error(err);
  res.status(err.status || 500).json({ message: 'Internal server error' });
}
