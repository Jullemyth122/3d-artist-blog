import { Router } from "express";
import { AuthController } from "../controllers/authController.js";
import { UserModel } from "../models/UserModel.js";
import { authenticateToken } from "../middleware/authMiddleware.js";

const router = Router();

// Instantiate dependency objects
const userModel = new UserModel();
const authController = new AuthController(userModel);

// Map routes
router.post("/register", authController.register);
router.post("/login", authController.login);
router.post("/logout", authController.logout);
router.get("/me", authenticateToken, authController.me);

export default router;
