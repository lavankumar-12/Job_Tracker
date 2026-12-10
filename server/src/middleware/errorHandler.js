export function errorHandler(err, _req, res, _next) {
  if (err?.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Invalid JSON request body" });
  }

  if (err?.code === 11000) {
    return res.status(409).json({
      error: "A record with that unique value already exists",
    });
  }

  if (err?.name === "ValidationError") {
    const errors = {};
    for (const [field, detail] of Object.entries(err.errors || {})) {
      errors[field] = detail.message;
    }
    return res.status(400).json({
      error: "Validation failed",
      errors,
    });
  }

  if (err?.name === "CastError") {
    return res.status(400).json({ error: "Invalid identifier format" });
  }

  console.error("Unhandled server error:", err);
  return res.status(500).json({ error: "Internal server error" });
}
