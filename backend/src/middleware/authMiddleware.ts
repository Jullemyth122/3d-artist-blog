import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

// Load signing secret from environment, ensuring a fallback is in place for development stability
const JWT_SECRET = process.env.JWT_SECRET || "super_secret_development_key_for_algorithm_engine_api";

/**
 * Middleware enforcing JWT token verification.
 * Extracts tokens from cookies (browser clients) or bearer headers (API tests/requests).
 * Rejects unauthorized calls with 401.
 */
export const authenticateToken = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  let token = req.cookies?.token;

  // Fallback to checking HTTP Authorization headers for API client flexibility
  if (!token && req.headers.authorization) {
    const authHeader = req.headers.authorization;
    if (authHeader.startsWith("Bearer ")) {
      token = authHeader.split(" ")[1];
    }
  }

  if (!token) {
    res.status(401).json({ message: "Authentication required (missing token)" });
    return;
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as {
      id: string;
      username: string;
      email: string;
    };

    // Attach verified user payload context to the request lifecycle
    req.user = {
      id: decoded.id,
      username: decoded.username,
      email: decoded.email,
    };

    next();
  } catch (error) {
    res.status(403).json({ message: "Access forbidden (invalid or expired token)" });
  }
};
