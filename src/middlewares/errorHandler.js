import { HttpError } from "../utils/HttpError.js";

export function notFound(req, res) {
  res.status(404).json({ message: "Route not found" });
}

// One place that turns every error into a clean JSON response.
export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);
  if (err instanceof HttpError) return res.status(err.status).json({ message: err.message });
  if (err.type === "entity.parse.failed") return res.status(400).json({ message: "Invalid JSON body" });
  if (err.name === "CastError") return res.status(404).json({ message: "Not found" });
  if (err.name === "ValidationError") return res.status(400).json({ message: err.message });
  if (err.code === 11000) return res.status(409).json({ message: "That value already exists" });
  console.error(err);
  res.status(500).json({ message: "Internal server error" });
}
