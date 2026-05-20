import pool from "../db.js";

/**
 * Representational schema matching the database 'interactions' table structure.
 */
export interface Interaction {
  id: string;
  user_id: string;
  post_id: string;
  type: "like" | "save" | "skip" | "view";
  created_at: Date;
}

/**
 * Data access layer for user post interactions.
 * Helps power recommendation logic through clean CRUD APIs.
 */
export class InteractionModel {
  /**
   * Logs or updates an interaction.
   * Leverages PostgreSQL ON CONFLICT to refresh timestamp if duplicate action occurs.
   */
  async create(interaction: Omit<Interaction, "id" | "created_at">): Promise<Interaction> {
    const result = await pool.query<Interaction>(
      `INSERT INTO interactions (user_id, post_id, type)
       VALUES ($1, $2, $3)
       ON CONFLICT (user_id, post_id, type) DO UPDATE 
       SET created_at = NOW()
       RETURNING *`,
      [interaction.user_id, interaction.post_id, interaction.type]
    );
    return result.rows[0];
  }

  /**
   * Finds all interactions logged by a specific user.
   */
  async findByUserId(userId: string): Promise<Interaction[]> {
    const result = await pool.query<Interaction>(
      "SELECT * FROM interactions WHERE user_id = $1 ORDER BY created_at DESC",
      [userId]
    );
    return result.rows;
  }

  /**
   * Aggregates interaction types count for a given post.
   */
  async getStatsByPostId(postId: string): Promise<{ type: string; count: number }[]> {
    const result = await pool.query<{ type: string; count: string }>(
      `SELECT type, COUNT(*)::integer as count 
       FROM interactions 
       WHERE post_id = $1 
       GROUP BY type`,
      [postId]
    );
    return result.rows.map(row => ({
      type: row.type,
      count: Number(row.count)
    }));
  }
}
