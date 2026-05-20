import { Request, Response, NextFunction } from "express";
import bcryptjs from "bcryptjs";
import { UserModel } from "../models/UserModel.js";
import { FollowModel } from "../models/FollowModel.js";

/**
 * Controller class managing Express HTTP request-response flow for Users.
 * Implements Dependency Injection by requiring a UserModel instance.
 */
export class UsersController {
  private followModel = new FollowModel();

  constructor(private userModel: UserModel) {}

  /**
   * Gets a list of all registered users.
   */
  getAllUsers = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const users = await this.userModel.findAll();
      res.status(200).json(users);
    } catch (error) {
      next(error);
    }
  };

  /**
   * Finds a user matching the requested id parameter.
   */
  getUsersById = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const id = req.params.id as string;
    try {
      const user = await this.userModel.findById(id);
      if (!user) {
        res.status(404).json({ message: "User not found" });
        return;
      }
      res.status(200).json(user);
    } catch (error) {
      next(error);
    }
  };

  /**
   * Handles user creation, hashes the password, and logs the user record.
   */
  createUsers = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const { username, email, password, avatar_url } = req.body;
    try {
      const passwordHash = await bcryptjs.hash(password, 10);
      const user = await this.userModel.create({
        username,
        email,
        password_hash: passwordHash,
        avatar_url: avatar_url || null,
      });
      res.status(201).json(user);
    } catch (error) {
      next(error);
    }
  };

  /**
   * Updates an existing user record. Hashing is run if a new password is provided.
   * Enforces self-authorization checks (users can only update their own profiles).
   */
  updateUser = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const id = req.params.id as string;
    const { username, email, password, avatar_url } = req.body;

    // Enforce authentication context ownership match
    if (req.user?.id !== id) {
      res.status(403).json({ message: "Unauthorized (profile ownership mismatch)" });
      return;
    }

    try {
      const existingUser = await this.userModel.findById(id);
      if (!existingUser) {
        res.status(404).json({ message: "User not found" });
        return;
      }

      let updatedPasswordHash = existingUser.password_hash;
      if (password && password.trim() !== "") {
        updatedPasswordHash = await bcryptjs.hash(password, 10);
      }

      const result = await this.userModel.update(id, {
        username,
        email,
        password_hash: updatedPasswordHash,
        avatar_url,
      });

      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  /**
   * Deletes a user record by ID.
   * Enforces self-authorization checks (users can only delete their own profiles).
   */
  deleteUser = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const id = req.params.id as string;

    // Enforce authentication context ownership match
    if (req.user?.id !== id) {
      res.status(403).json({ message: "Unauthorized (profile ownership mismatch)" });
      return;
    }

    try {
      const result = await this.userModel.delete(id);
      if (!result) {
        res.status(404).json({ message: "User not found" });
        return;
      }

      // Clear the active session cookie since the account has been deleted
      res.clearCookie("token", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
      });

      res.status(200).json({ message: "User deleted", user: result });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Follows another user.
   */
  followUser = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const followingId = req.params.id as string;
    const followerId = req.user?.id;

    if (!followerId) {
      res.status(401).json({ message: "Authentication required" });
      return;
    }

    if (followerId === followingId) {
      res.status(400).json({ message: "You cannot follow yourself" });
      return;
    }

    try {
      const followResult = await this.followModel.follow(followerId, followingId);
      res.status(200).json(followResult);
    } catch (error) {
      next(error);
    }
  };

  /**
   * Unfollows another user.
   */
  unfollowUser = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const followingId = req.params.id as string;
    const followerId = req.user?.id;

    if (!followerId) {
      res.status(401).json({ message: "Authentication required" });
      return;
    }

    try {
      const unfollowResult = await this.followModel.unfollow(followerId, followingId);
      res.status(200).json(unfollowResult);
    } catch (error) {
      next(error);
    }
  };

  /**
   * Gets list of user IDs followed by current user.
   */
  getFollowingUsers = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const followerId = req.user?.id;

    if (!followerId) {
      res.status(401).json({ message: "Authentication required" });
      return;
    }

    try {
      const following = await this.followModel.getFollowing(followerId);
      res.status(200).json(following);
    } catch (error) {
      next(error);
    }
  };
}
