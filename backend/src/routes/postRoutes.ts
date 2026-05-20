import { Router } from "express";
import { PostController } from "../controllers/postController.js";
import { PostModel } from "../models/PostModel.js";
import { authenticateToken } from "../middleware/authMiddleware.js";

const router = Router();

// Instantiate the model and pass it to the controller
const postModel = new PostModel();
const postController = new PostController(postModel);

// Map routes to the controller instance methods
router.get("/", postController.getAllPosts);
router.get("/:id", postController.getPostById);
router.post("/", authenticateToken, postController.createPost);
router.put("/:id", authenticateToken, postController.updatePost);
router.delete("/:id", authenticateToken, postController.deletePost);

export default router;
