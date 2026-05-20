import { Request, Response, NextFunction } from "express";
import { InteractionModel } from "../models/InteractionModel.js";

/**
 * Controller class managing Express HTTP request-response flow for User Interactions.
 * Implements Dependency Injection by requiring an InteractionModel instance.
 */
export class InteractionController {
  constructor(private interactionModel: InteractionModel) { }
  /**
   * Logs a new interaction (like, save, skip, view) between a user and a post.
   */
  logInteraction = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const { user_id, post_id, type } = req.body;
    try {
      const interaction = await this.interactionModel.create({
        user_id,
        post_id,
        type,
      });
      res.status(201).json(interaction);
    } catch (error) {
      next(error);
    }
  };

  /**
   * Retrieves all interactions recorded for a specific user ID.
   */
  getUserInteractions = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const userId = req.params.userId as string;
    try {
      const interactions = await this.interactionModel.findByUserId(userId);
      res.status(200).json(interactions);
    } catch (error) {
      next(error);
    }
  };

  /**
   * Retrieves aggregated statistics of interactions for a specific post.
   */
  getPostStats = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const postId = req.params.postId as string;
    try {
      const stats = await this.interactionModel.getStatsByPostId(postId);
      res.status(200).json(stats);
    } catch (error) {
      next(error);
    }
  };
}
