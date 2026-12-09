class AppError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
  }
}

const catchAsync = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

const notFound = (req, res, next) => {
  next(new AppError(`Route introuvable : ${req.originalUrl}`, 404));
};

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  const statusCode = err.statusCode || err.status || 500;
  const isKnownError = err.isOperational || err.expose === true;

  if (statusCode >= 500) console.error(err);

  res.status(statusCode).json({
    message: isKnownError ? err.message : "Erreur interne du serveur.",
  });
};

module.exports = { AppError, catchAsync, notFound, errorHandler };
