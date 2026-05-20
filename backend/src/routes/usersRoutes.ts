import { Router } from "express";
import { UsersController } from "../controllers/usersController.js";
import { UserModel } from "../models/UserModel.js";
import { authenticateToken } from "../middleware/authMiddleware.js";

const router = Router();

// Instantiate the model and pass it to the controller
const userModel = new UserModel();
const usersController = new UsersController(userModel);

// Map routes to the controller instance methods
router.get("/", usersController.getAllUsers);
router.get("/following", authenticateToken, usersController.getFollowingUsers);
router.post("/follow/:id", authenticateToken, usersController.followUser);
router.delete("/follow/:id", authenticateToken, usersController.unfollowUser);
router.get("/:id", usersController.getUsersById);
router.post("/", usersController.createUsers);
router.put("/:id", authenticateToken, usersController.updateUser);
router.delete("/:id", authenticateToken, usersController.deleteUser);

export default router;
