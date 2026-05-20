/**
 * Shape of the payload required to provision a new user on the platform.
 */
export type CreateUserPayload = {
  username: string;
  email: string;
  password: string;
  avatar_url?: string;
};

/**
 * Shape of the credentials payload required for logging in.
 */
export type LoginPayload = {
  email: string;
  password: string;
};

const BASE_URL = import.meta.env.VITE_BASE_URL;
const AUTH_URL = import.meta.env.VITE_BASE_URL.replace("/users", "/auth");

/**
 * Service handler containing network request calls for user and authentication actions.
 * Interacts with the backend user and authentication endpoints.
 */
export const userService = {
  /**
   * Dispatches a POST request to provision a new user profile.
   */
  createUser: async (payload: CreateUserPayload) => {
    const res = await fetch(BASE_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const error = await res.json();
      throw new Error(error.message || "Failed to create user");
    }

    return res.json();
  },

  /**
   * Fetches all registered users from the system.
   */
  getAllUsers: async () => {
    const res = await fetch(BASE_URL, {
      method: "GET",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
    });
    if (!res.ok) {
      const error = await res.json();
      throw new Error(error.message || "Failed to fetch users");
    }
    return res.json();
  },

  /**
   * Updates fields on an existing user via PUT, identified by a specific ID.
   */
  updateUser: async (id: number | string, updates: Partial<CreateUserPayload>) => {
    const res = await fetch(`${BASE_URL}/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(updates),
    });

    if (!res.ok) {
      const error = await res.json();
      throw new Error(error.message || "Failed to update user");
    }

    return res.json();
  },

  /**
   * Deletes a user from the system by their ID.
   */
  deleteUser: async (id: number | string) => {
    const res = await fetch(`${BASE_URL}/${id}`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
    });

    if (!res.ok) {
      const error = await res.json();
      throw new Error(error.message || "Failed to delete user");
    }

    return res.json();
  },

  /**
   * Submits registration parameters to provision a new session for a user.
   */
  register: async (payload: CreateUserPayload) => {
    const res = await fetch(`${AUTH_URL}/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const error = await res.json();
      throw new Error(error.message || "Failed to register account");
    }

    return res.json();
  },

  /**
   * Submits login credentials to authorize a user session.
   */
  login: async (payload: LoginPayload) => {
    const res = await fetch(`${AUTH_URL}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const error = await res.json();
      throw new Error(error.message || "Invalid credentials");
    }

    return res.json();
  },

  /**
   * Revokes the current session authorization on the server.
   */
  logout: async () => {
    const res = await fetch(`${AUTH_URL}/logout`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
    });

    if (!res.ok) {
      const error = await res.json();
      throw new Error(error.message || "Failed to log out");
    }

    return res.json();
  },

  /**
   * Fetches the current user profile context for the active session.
   */
  me: async () => {
    const res = await fetch(`${AUTH_URL}/me`, {
      method: "GET",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
    });

    if (!res.ok) {
      const error = await res.json();
      throw new Error(error.message || "Not authenticated");
    }

    return res.json();
  },

  /**
   * Follows another user in the system.
   */
  followUser: async (id: number | string) => {
    const res = await fetch(`${BASE_URL}/follow/${id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
    });

    if (!res.ok) {
      const error = await res.json();
      throw new Error(error.message || "Failed to follow user");
    }

    return res.json();
  },

  /**
   * Unfollows another user in the system.
   */
  unfollowUser: async (id: number | string) => {
    const res = await fetch(`${BASE_URL}/follow/${id}`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
    });

    if (!res.ok) {
      const error = await res.json();
      throw new Error(error.message || "Failed to unfollow user");
    }

    return res.json();
  },

  /**
   * Retrieves user IDs that the current user follows.
   */
  getFollowing: async () => {
    const res = await fetch(`${BASE_URL}/following`, {
      method: "GET",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
    });

    if (!res.ok) {
      const error = await res.json();
      throw new Error(error.message || "Failed to fetch followed users");
    }

    return res.json();
  },
};
