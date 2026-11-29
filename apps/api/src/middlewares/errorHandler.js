module.exports = function errorHandler(err, req, res, next) {
  const status = err.status || 500;
  // `codigo` deja que el cliente distinga casos (p. ej. 'sin_tabla' en las reseñas)
  res.status(status).json({ error: err.message || 'Error interno', ...(err.codigo ? { codigo: err.codigo } : {}) });
};
