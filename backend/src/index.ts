import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import dotenv from "dotenv";
import pool from "./db.js";

// Routes & Middleware imports
import postRoutes from "./routes/postRoutes.js";
import usersRoutes from "./routes/usersRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import interactionRoutes from "./routes/interactionRoutes.js";
import { errorHandler } from "./middleware/errorHandler.js";

// Configure local environment configuration before initializing app components
dotenv.config();

const app = express();
const port = process.env.PORT || 5000;

// Set up cross-origin resource sharing to communicate with the Vite frontend
app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true,
  }),
);

// Standard parsers for JSON request bodies and cookie data
app.use(express.json());
app.use(cookieParser());

/**
 * Health check endpoint.
 * Acts as a diagnostic check to verify that both the HTTP server and the database pool are healthy.
 */
app.get("/api/health", async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const result = await pool.query("SELECT NOW()");
    res.status(200).json({
      status: "ok",
      dbTime: result.rows[0].now,
      message: "Algorithm Engine API is running successfully!",
    });
  } catch (error) {
    next(error);
  }
});

// Register route handlers
app.use("/api/auth", authRoutes);
app.use("/api/posts", postRoutes);
app.use("/api/users", usersRoutes);
app.use("/api/interactions", interactionRoutes);

// Centralized error handling middleware. Must be registered after all route handlers.
app.use(errorHandler);

// Start the Express HTTP listener
app.listen(port, () => {
  console.log(`🚀 Server running on http://localhost:${port}`);
});
