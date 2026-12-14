export function notFound(req, res) {
  res.status(404).json({ success: false, data: null, message: `Route not found: ${req.method} ${req.path}` });
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  const status = error.status || (error.name === 'ValidationError' || error.code === 11000 ? 400 : 500);
  const message = status >= 500 ? 'Internal server error' : error.message;
  if (status >= 500) {
    console.error(error);
  }
  return res.status(status).json({
    success: false,
    data: null,
    message: error.code === 11000 ? 'A record with these unique values already exists' : message
  });
}
