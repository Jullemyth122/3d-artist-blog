import { create } from "zustand";
import { postService, type CreatePostPayload } from "../services/postService";
import type { PostData } from "../constant/types";

/**
 * Interface detailing the reactive state structure and capabilities of the posts store.
 */
interface PostStore {
  posts: PostData[];
  isLoading: boolean;
  error: string | null;
  searchQuery: string;
  hasMore: boolean;

  setSearchQuery: (query: string) => void;
  getAllPosts: (algorithm?: boolean, search?: string, limit?: number, offset?: number) => Promise<void>;
  createPost: (payload: CreatePostPayload) => Promise<void>;
  deletePost: (id: string) => Promise<void>;
  logInteraction: (postId: string, type: "like" | "save" | "skip" | "view", userId: string) => Promise<void>;
  resetError: () => void;
}

/**
 * Zustand store holding posts feed status and dispatch utilities.
 */
export const usePostStore = create<PostStore>((set) => ({
  posts: [],
  isLoading: false,
  error: null,
  searchQuery: "",
  hasMore: true,

  /**
   * Sets the global filter search query.
   */
  setSearchQuery: (query: string) => set({ searchQuery: query }),

  /**
   * Fetches post entries, either appending or overwriting based on page offset.
   */
  getAllPosts: async (algorithm?: boolean, search?: string, limit?: number, offset = 0) => {
    set({ isLoading: true, error: null });
    try {
      const posts = await postService.getAllPosts(algorithm, search, limit, offset);
      set((state) => ({
        posts: offset === 0 ? posts : [...state.posts, ...posts],
        hasMore: posts.length === (limit || 20),
      }));
    } catch (err) {
      set({ error: err instanceof Error ? err.message : "Failed to load posts" });
    } finally {
      set({ isLoading: false });
    }
  },

  /**
   * Dispatches details to register a new post entry.
   * Optimistically updates the local state query list.
   */
  createPost: async (payload) => {
    set({ isLoading: true, error: null });
    try {
      const created = await postService.createPost(payload);
      set((state) => ({
        posts: [created, ...state.posts],
      }));
    } catch (err) {
      set({ error: err instanceof Error ? err.message : "Failed to create post" });
      throw err;
    } finally {
      set({ isLoading: false });
    }
  },

  /**
   * Directs removal of a post by ID.
   * Filters the target from the local store memory cache.
   */
  deletePost: async (id) => {
    set({ isLoading: true, error: null });
    try {
      await postService.deletePost(id);
      set((state) => ({
        posts: state.posts.filter((p) => p.id !== id),
      }));
    } catch (err) {
      set({ error: err instanceof Error ? err.message : "Failed to delete post" });
      throw err;
    } finally {
      set({ isLoading: false });
    }
  },

  /**
   * Logs a user interaction (like, save, skip, view) with a post.
   */
  logInteraction: async (postId, type, userId) => {
    try {
      await postService.logInteraction(postId, type, userId);
      // For immediate frontend visual responsiveness:
      if (type === "skip") {
        set((state) => ({
          posts: state.posts.filter((p) => p.id !== postId),
        }));
      }
    } catch (err) {
      console.error("Failed to log interaction:", err);
    }
  },

  /**
   * Clears currently active error flags.
   */
  resetError: () => set({ error: null }),
}));
