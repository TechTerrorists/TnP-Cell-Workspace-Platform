function errorHandler(err, req, res, _next) {
  console.error(err.stack || err.message || err);

  if (err.code === "23505") {
    return res.status(409).json({ error: "Duplicate entry" });
  }

  if (err.code === "23503") {
    return res.status(400).json({ error: "Referenced record not found" });
  }

  const status = err.status || 500;
  res.status(status).json({
    error: err.message || "Internal server error",
  });
}

module.exports = { errorHandler };
