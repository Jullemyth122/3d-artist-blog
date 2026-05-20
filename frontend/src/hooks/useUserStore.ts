import { create } from "zustand";
import { userService, type CreateUserPayload, type LoginPayload } from "../services/useService";
import type { UserData } from "../constant/types";

/**
 * Interface defining the shape of the global user state and operations.
 */
interface UserStore {
  // Global CRUD State
  user: UserData | null;
  users: UserData[];
  isLoading: boolean;
  error: string | null;

  // Global Auth State
  currentUser: UserData | null;
  isAuthenticated: boolean;

  // CRUD Actions
  createUser: (payload: CreateUserPayload) => Promise<void>;
  getAllUsers: () => Promise<void>;
  updateUser: (id: any, updates: Partial<CreateUserPayload>) => Promise<void>;
  deleteUser: (id: any) => Promise<void>;
  reset: () => void;
  resetError: () => void;

  // Auth Actions
  login: (payload: LoginPayload) => Promise<void>;
  register: (payload: CreateUserPayload) => Promise<void>;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;

  // Following Actions
  followingList: string[];
  followUser: (id: string) => Promise<void>;
  unfollowUser: (id: string) => Promise<void>;
  getFollowingList: () => Promise<void>;
}

/**
 * Zustand store containing reactive state for user management and authentication.
 * Controls API interactions, loading flags, and session attributes.
 */
export const useUserStore = create<UserStore>((set) => ({
  // Initial States
  user: null,
  users: [],
  isLoading: false,
  error: null,
  currentUser: null,
  isAuthenticated: false,
  followingList: [],

  /**
   * Dispatches the payload to create a new user.
   * Optimistically updates the local user array upon successful API completion.
   */
  createUser: async (payload) => {
    set({ isLoading: true, error: null });
    try {
      const created = await userService.createUser(payload);
      set((state) => ({
        user: created,
        users: [...state.users, created],
      }));
    } catch (err) {
      set({ error: err instanceof Error ? err.message : "Unknown error" });
    } finally {
      set({ isLoading: false });
    }
  },

  /**
   * Fetches all registered users from the service layer and updates the state.
   */
  getAllUsers: async () => {
    set({ isLoading: true, error: null });
    try {
      const fetchedUsers = await userService.getAllUsers();
      set({ users: fetchedUsers });
    } catch (err) {
      set({ error: err instanceof Error ? err.message : "Unknown error" });
    } finally {
      set({ isLoading: false });
    }
  },

  /**
   * Triggers user modification on the server.
   * Maps the local state with the returned updated user to avoid reloading the page.
   */
  updateUser: async (id: any, updates: Partial<CreateUserPayload>) => {
    set({ isLoading: true, error: null });
    try {
      const updatedUser = await userService.updateUser(id, updates);
      set((state) => ({
        user: updatedUser,
        users: state.users.map((u) => (u.id === id ? updatedUser : u)),
        currentUser: state.currentUser?.id === id ? updatedUser : state.currentUser,
        isAuthenticated: state.currentUser?.id === id ? true : state.isAuthenticated,
      }));
    } catch (err) {
      set({ error: err instanceof Error ? err.message : "Unknown error" });
    } finally {
      set({ isLoading: false });
    }
  },

  /**
   * Sends a deletion command to the API.
   * Filters the user out of the state store array.
   */
  deleteUser: async (id: any) => {
    set({ isLoading: true, error: null });
    try {
      await userService.deleteUser(id);
      set((state) => ({
        users: state.users.filter((u) => u.id !== id),
        currentUser: state.currentUser?.id === id ? null : state.currentUser,
        isAuthenticated: state.currentUser?.id === id ? false : state.isAuthenticated,
      }));
    } catch (err) {
      set({ error: err instanceof Error ? err.message : "Unknown error" });
    } finally {
      set({ isLoading: false });
    }
  },

  /**
   * Restores temporary user and error states to initial null values.
   */
  reset: () => set({ user: null, error: null }),

  /**
   * Resets active error messages.
   */
  resetError: () => set({ error: null }),

  /**
   * Logs in a user using credentials.
   * Caches returned user profile in store and sets authenticated flag.
   */
  login: async (payload) => {
    set({ isLoading: true, error: null });
    try {
      const user = await userService.login(payload);
      set({ currentUser: user, isAuthenticated: true });
      try {
        const following = await userService.getFollowing();
        set({ followingList: following });
      } catch {}
    } catch (err) {
      set({ error: err instanceof Error ? err.message : "Invalid credentials" });
      throw err;
    } finally {
      set({ isLoading: false });
    }
  },

  /**
   * Registers a new account and establishes a session.
   */
  register: async (payload) => {
    set({ isLoading: true, error: null });
    try {
      const user = await userService.register(payload);
      set({ currentUser: user, isAuthenticated: true, followingList: [] });
    } catch (err) {
      set({ error: err instanceof Error ? err.message : "Failed to register" });
      throw err;
    } finally {
      set({ isLoading: false });
    }
  },

  /**
   * Clears session cookies on the backend and resets the store values.
   */
  logout: async () => {
    set({ isLoading: true, error: null });
    try {
      await userService.logout();
      set({ currentUser: null, isAuthenticated: false, followingList: [] });
    } catch (err) {
      set({ error: err instanceof Error ? err.message : "Failed to log out" });
    } finally {
      set({ isLoading: false });
    }
  },

  /**
   * Re-verifies auth state on reload to query active HTTP-only session cookies.
   */
  checkAuth: async () => {
    set({ isLoading: true, error: null });
    try {
      const user = await userService.me();
      set({ currentUser: user, isAuthenticated: true });
      try {
        const following = await userService.getFollowing();
        set({ followingList: following });
      } catch {}
    } catch (err) {
      // Fail silently for checkAuth on mount to prevent noise
      set({ currentUser: null, isAuthenticated: false, followingList: [] });
    } finally {
      set({ isLoading: false });
    }
  },

  /**
   * Follows a target user.
   */
  followUser: async (id) => {
    try {
      await userService.followUser(id);
      set((state) => ({ followingList: [...state.followingList, id] }));
    } catch (err) {
      console.error(err);
    }
  },

  /**
   * Unfollows a target user.
   */
  unfollowUser: async (id) => {
    try {
      await userService.unfollowUser(id);
      set((state) => ({ followingList: state.followingList.filter((fId) => fId !== id) }));
    } catch (err) {
      console.error(err);
    }
  },

  /**
   * Manually fetches the current user's followed list.
   */
  getFollowingList: async () => {
    try {
      const following = await userService.getFollowing();
      set({ followingList: following });
    } catch (err) {
      console.error(err);
    }
  },
}));
