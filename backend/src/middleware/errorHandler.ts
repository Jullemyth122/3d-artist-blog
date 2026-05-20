import { Request, Response, NextFunction } from "express";

/**
 * Express error handler middleware.
 * Catches all runtime exceptions in route handlers and transforms database constraint failures
 * (such as duplicate keys or foreign key check failures) into clean HTTP error responses.
 */
export const errorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  // Always log full stack trace locally for debugging
  console.error("Express Error Handler caught exception:", err);

  // PostgreSQL code '23505' indicates Unique Constraint Violation
  if (err.code === "23505") {
    res.status(409).json({
      message: "Resource already exists",
      detail: err.detail,
    });
    return;
  }

  // PostgreSQL code '23503' indicates Foreign Key Violation
  if (err.code === "23503") {
    res.status(400).json({
      message: "Invalid relational reference constraint",
      detail: err.detail,
    });
    return;
  }

  // PostgreSQL code '22P02' indicates invalid representation of type UUID (or others)
  if (err.code === "22P02") {
    res.status(400).json({
      message: "Invalid input format (expected valid UUID)",
    });
    return;
  }

  const statusCode = err.status || err.statusCode || 500;
  const message = err.message || "Internal server error occurred";

  res.status(statusCode).json({ message });
};
