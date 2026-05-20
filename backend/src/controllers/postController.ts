import { Request, Response, NextFunction } from "express";
import { PostModel } from "../models/PostModel.js";
import pool from "../db.js";
import { InteractionModel } from "../models/InteractionModel.js";
import { FollowModel } from "../models/FollowModel.js";

/**
 * Controller class managing Express HTTP request-response flow for 3D Art Posts.
 * Implements Dependency Injection by requiring a PostModel instance.
 */
export class PostController {
  private interactionModel = new InteractionModel();
  private followModel = new FollowModel();

  constructor(private postModel: PostModel) {}

  /**
   * Retrieves all posts ordered by newest creation date.
   */
  getAllPosts = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const search = req.query.search as string || undefined;
      const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 20;
      const offset = req.query.offset ? parseInt(req.query.offset as string, 10) : 0;

      let posts: any[] = [];

      if (req.query.algorithm === "true") {
        // Fetch all matching posts to calculate correct global recommendation ranks
        posts = await this.postModel.findAll(search);
        
        const userId = req.user?.id; // Optional: logged in user context
        
        // Fetch all interactions
        const interactionsResult = await pool.query<{ user_id: string; post_id: string; type: string }>(
          "SELECT user_id, post_id, type FROM interactions"
        );
        const interactions = interactionsResult.rows;

        // Group interactions by post_id
        const postInteractions = new Map<string, { likes: number; saves: number; views: number; skips: number }>();
        interactions.forEach((inter) => {
          if (!postInteractions.has(inter.post_id)) {
            postInteractions.set(inter.post_id, { likes: 0, saves: 0, views: 0, skips: 0 });
          }
          const stats = postInteractions.get(inter.post_id)!;
          if (inter.type === "like") stats.likes++;
          else if (inter.type === "save") stats.saves++;
          else if (inter.type === "view") stats.views++;
          else if (inter.type === "skip") stats.skips++;
        });

        // Setup personalized features if authenticated
        let userInteractions: { post_id: string; type: string }[] = [];
        let followedUserIds: string[] = [];
        const positiveTags = new Map<string, number>();
        const negativeTags = new Map<string, number>();
        const userSkips = new Set<string>();
        const userViews = new Set<string>();

        if (userId) {
          followedUserIds = await this.followModel.getFollowing(userId);
          
          const userInterResult = await pool.query<{ post_id: string; type: string }>(
            "SELECT post_id, type FROM interactions WHERE user_id = $1",
            [userId]
          );
          userInteractions = userInterResult.rows;

          userInteractions.forEach((inter) => {
            if (inter.type === "skip") userSkips.add(inter.post_id);
            if (inter.type === "view") userViews.add(inter.post_id);
          });

          // Tag affinity profiles
          posts.forEach((post) => {
            if (!post.tags) return;
            const hasLiked = userInteractions.some(ui => ui.post_id === post.id && ui.type === "like");
            const hasSaved = userInteractions.some(ui => ui.post_id === post.id && ui.type === "save");
            const hasSkipped = userInteractions.some(ui => ui.post_id === post.id && ui.type === "skip");

            post.tags.forEach((tag: string) => {
              const lowerTag = tag.toLowerCase();
              if (hasLiked || hasSaved) {
                positiveTags.set(lowerTag, (positiveTags.get(lowerTag) || 0) + 1);
              }
              if (hasSkipped) {
                negativeTags.set(lowerTag, (negativeTags.get(lowerTag) || 0) + 1);
              }
            });
          });
        }

        // Group likes by post_id for followed users (friend likes)
        const followLikes = new Map<string, number>();
        if (userId && followedUserIds.length > 0) {
          interactions.forEach((inter) => {
            if (inter.type === "like" && followedUserIds.includes(inter.user_id)) {
              followLikes.set(inter.post_id, (followLikes.get(inter.post_id) || 0) + 1);
            }
          });
        }

        // Score posts
        const scoredPosts = posts.map((post) => {
          let score = 0;

          // 1. Recency Decay
          const ageInMs = Date.now() - new Date(post.created_at).getTime();
          const ageInDays = ageInMs / (1000 * 60 * 60 * 24);
          const recencyBoost = Math.max(0, 10 - ageInDays);
          score += recencyBoost;

          // 2. Global Popularity
          const stats = postInteractions.get(post.id) || { likes: 0, saves: 0, views: 0, skips: 0 };
          score += (stats.likes * 5) + (stats.saves * 8) + (stats.views * 1);

          // 3. Personalized Scoring
          if (userId) {
            // High penalty for skipped posts
            if (userSkips.has(post.id)) {
              score -= 100;
            }
            // Small variety penalty for viewed posts
            if (userViews.has(post.id)) {
              score -= 5;
            }

            // Tag correlation
            if (post.tags) {
              post.tags.forEach((tag: string) => {
                const lowerTag = tag.toLowerCase();
                const posCount = positiveTags.get(lowerTag) || 0;
                const negCount = negativeTags.get(lowerTag) || 0;
                score += (posCount * 15);
                score -= (negCount * 10);
              });
            }

            // 4. Social Factor ("Friends Like")
            const friendLikesCount = followLikes.get(post.id) || 0;
            score += (friendLikesCount * 40);
          }

          return { post, score };
        });

        // Sort by computed score (descending), then chronological (newest first)
        scoredPosts.sort((a, b) => {
          if (b.score !== a.score) {
            return b.score - a.score;
          }
          return new Date(b.post.created_at).getTime() - new Date(a.post.created_at).getTime();
        });

        posts = scoredPosts.map(sp => sp.post);
        // Slice output for paginated response
        posts = posts.slice(offset, offset + limit);
      } else {
        // Retrieve slice directly from SQL for the Latest feed
        posts = await this.postModel.findAll(search, limit, offset);
      }

      res.status(200).json(posts);
    } catch (error) {
      next(error);
    }
  };

  /**
   * Finds a post matching the requested id parameter.
   */
  getPostById = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const id = req.params.id as string;
    try {
      const post = await this.postModel.findById(id);
      if (!post) {
        res.status(404).json({ message: "Post not found" });
        return;
      }
      res.status(200).json(post);
    } catch (error) {
      next(error);
    }
  };

  /**
   * Creates a new 3D Art post record.
   * Pulls the user ID directly from the validated authentication context.
   */
  createPost = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const { title, description, thumbnail_url, scene_url, tags } = req.body;
    const user_id = req.user?.id;

    if (!user_id) {
      res.status(401).json({ message: "Unauthorized (missing session info)" });
      return;
    }

    try {
      const post = await this.postModel.create({
        user_id,
        title,
        description: description || null,
        thumbnail_url: thumbnail_url || null,
        scene_url: scene_url || null,
        tags: tags || null,
      });
      res.status(201).json(post);
    } catch (error) {
      next(error);
    }
  };

  /**
   * Updates fields of an existing 3D Art post.
   * Validates that the requesting user created the post.
   */
  updatePost = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const id = req.params.id as string;
    const { title, description, thumbnail_url, scene_url, tags } = req.body;

    try {
      const existingPost = await this.postModel.findById(id);
      if (!existingPost) {
        res.status(404).json({ message: "Post not found" });
        return;
      }

      // Enforce post ownership check
      if (existingPost.user_id !== req.user?.id) {
        res.status(403).json({ message: "Unauthorized (you do not own this post)" });
        return;
      }

      const result = await this.postModel.update(id, {
        title,
        description,
        thumbnail_url,
        scene_url,
        tags,
      });
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  /**
   * Deletes a post record by ID.
   * Validates that the requesting user created the post.
   */
  deletePost = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const id = req.params.id as string;

    try {
      const existingPost = await this.postModel.findById(id);
      if (!existingPost) {
        res.status(404).json({ message: "Post not found" });
        return;
      }

      // Enforce post ownership check
      if (existingPost.user_id !== req.user?.id) {
        res.status(403).json({ message: "Unauthorized (you do not own this post)" });
        return;
      }

      const result = await this.postModel.delete(id);
      res.status(200).json({ message: "Post deleted", post: result });
    } catch (error) {
      next(error);
    }
  };
}
