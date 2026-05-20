import type { PostData } from "../constant/types";

/**
 * Payload interface for creating a new post.
 */
export type CreatePostPayload = {
  title: string;
  description?: string;
  thumbnail_url?: string;
  scene_url?: string;
  tags?: string[];
};

const BASE_URL = import.meta.env.VITE_BASE_URL.replace("/users", "/posts");
const INTERACTIONS_URL = import.meta.env.VITE_BASE_URL.replace("/users", "/interactions");

/**
 * Service handler for API requests to the posts resource endpoints.
 */
export const postService = {
  getAllPosts: async (algorithm?: boolean, search?: string, limit?: number, offset?: number): Promise<PostData[]> => {
    const params = new URLSearchParams();
    if (algorithm) params.append("algorithm", "true");
    if (search) params.append("search", search);
    if (limit !== undefined) params.append("limit", limit.toString());
    if (offset !== undefined) params.append("offset", offset.toString());

    const queryString = params.toString();
    const url = queryString ? `${BASE_URL}?${queryString}` : BASE_URL;

    const res = await fetch(url, {
      method: "GET",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
    });
    if (!res.ok) {
      const error = await res.json();
      throw new Error(error.message || "Failed to fetch posts");
    }
    return res.json();
  },

  /**
   * Dispatches a new post entry creation request to the API.
   */
  createPost: async (payload: CreatePostPayload): Promise<PostData> => {
    const res = await fetch(BASE_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const error = await res.json();
      throw new Error(error.message || "Failed to create post");
    }
    return res.json();
  },

  /**
   * Deletes a specific post by its ID.
   */
  deletePost: async (id: string): Promise<void> => {
    const res = await fetch(`${BASE_URL}/${id}`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
    });
    if (!res.ok) {
      const error = await res.json();
      throw new Error(error.message || "Failed to delete post");
    }
  },

  /**
   * Logs a user interaction (like, save, skip, view) on a post.
   */
  logInteraction: async (postId: string, type: "like" | "save" | "skip" | "view", userId: string): Promise<any> => {
    const res = await fetch(INTERACTIONS_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ user_id: userId, post_id: postId, type }),
    });
    if (!res.ok) {
      const error = await res.json();
      throw new Error(error.message || "Failed to log interaction");
    }
    return res.json();
  },

  /**
   * Retrieves interaction statistics for a specific post.
   */
  getPostStats: async (postId: string): Promise<{ type: string; count: number }[]> => {
    const res = await fetch(`${INTERACTIONS_URL}/post/${postId}`, {
      method: "GET",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
    });
    if (!res.ok) {
      const error = await res.json();
      throw new Error(error.message || "Failed to fetch post stats");
    }
    return res.json();
  },
};
