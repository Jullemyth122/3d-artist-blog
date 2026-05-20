import pool from "../db.js";

/**
 * Representational schema matching the database 'users' table structure.
 */
export interface User {
  id: string;
  username: string;
  email: string;
  password_hash: string;
  avatar_url: string | null;
  created_at: Date;
}

/**
 * Data access layer for the 'users' table.
 * Encapsulates raw SQL queries into clean, typed async methods.
 */
export class UserModel {
  /**
   * Retrieves all users currently registered in the database.
   */
  async findAll(): Promise<User[]> {
    const result = await pool.query<User>("SELECT * FROM users");
    return result.rows;
  }

  /**
   * Finds a specific user by their unique UUID.
   * Returns null if no user matches the ID.
   */
  async findById(id: string): Promise<User | null> {
    const result = await pool.query<User>("SELECT * FROM users WHERE id = $1", [id]);
    return result.rows[0] || null;
  }

  /**
   * Finds a specific user by their unique email address.
   * Used primarily for authentication or validation.
   */
  async findByEmail(email: string): Promise<User | null> {
    const result = await pool.query<User>("SELECT * FROM users WHERE email = $1", [email]);
    return result.rows[0] || null;
  }

  /**
   * Inserts a new user record into the database.
   */
  async create(user: Omit<User, "id" | "created_at">): Promise<User> {
    const result = await pool.query<User>(
      `INSERT INTO users (username, email, password_hash, avatar_url)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [user.username, user.email, user.password_hash, user.avatar_url]
    );
    return result.rows[0];
  }

  /**
   * Updates an existing user's fields dynamically.
   * Preserves previous field values if they are not explicitly specified in the updates payload.
   */
  async update(id: string, updates: Partial<Omit<User, "id" | "created_at">>): Promise<User | null> {
    const existing = await this.findById(id);
    if (!existing) return null;

    const username = updates.username !== undefined ? updates.username : existing.username;
    const email = updates.email !== undefined ? updates.email : existing.email;
    const passwordHash = updates.password_hash !== undefined ? updates.password_hash : existing.password_hash;
    const avatarUrl = updates.avatar_url !== undefined ? updates.avatar_url : existing.avatar_url;

    const result = await pool.query<User>(
      `UPDATE users
       SET username = $1, email = $2, password_hash = $3, avatar_url = $4
       WHERE id = $5
       RETURNING *`,
      [username, email, passwordHash, avatarUrl, id]
    );
    return result.rows[0] || null;
  }

  /**
   * Deletes a user record by ID.
   * Returns the deleted user details on success, or null if no user existed.
   */
  async delete(id: string): Promise<User | null> {
    const result = await pool.query<User>(
      "DELETE FROM users WHERE id = $1 RETURNING *",
      [id]
    );
    return result.rows[0] || null;
  }
}
