import { Router } from "express";
import { InteractionController } from "../controllers/interactionController.js";
import { InteractionModel } from "../models/InteractionModel.js";

const router = Router();

// Instantiate the model and pass it to the controller
const interactionModel = new InteractionModel();
const interactionController = new InteractionController(interactionModel);

// Map interaction endpoints
router.post("/", interactionController.logInteraction);
router.get("/user/:userId", interactionController.getUserInteractions);
router.get("/post/:postId", interactionController.getPostStats);

export default router;
