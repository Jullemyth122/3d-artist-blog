import pool from "../db.js";

export interface Follow {
  id: string;
  follower_id: string;
  following_id: string;
  created_at: Date;
}

/**
 * Data access layer for user follow connections ("friendships").
 */
export class FollowModel {
  /**
   * Creates a follow link between two users.
   */
  async follow(followerId: string, followingId: string): Promise<Follow> {
    const result = await pool.query<Follow>(
      `INSERT INTO follows (follower_id, following_id)
       VALUES ($1, $2)
       ON CONFLICT (follower_id, following_id) DO NOTHING
       RETURNING *`,
      [followerId, followingId]
    );
    return result.rows[0];
  }

  /**
   * Deletes a follow link.
   */
  async unfollow(followerId: string, followingId: string): Promise<Follow | null> {
    const result = await pool.query<Follow>(
      `DELETE FROM follows
       WHERE follower_id = $1 AND following_id = $2
       RETURNING *`,
      [followerId, followingId]
    );
    return result.rows[0] || null;
  }

  /**
   * Gets the list of user IDs that a user is following.
   */
  async getFollowing(followerId: string): Promise<string[]> {
    const result = await pool.query<{ following_id: string }>(
      "SELECT following_id FROM follows WHERE follower_id = $1",
      [followerId]
    );
    return result.rows.map(row => row.following_id);
  }

  /**
   * Checks if followerId follows followingId.
   */
  async isFollowing(followerId: string, followingId: string): Promise<boolean> {
    const result = await pool.query<{ count: string }>(
      "SELECT COUNT(*)::integer as count FROM follows WHERE follower_id = $1 AND following_id = $2",
      [followerId, followingId]
    );
    return Number(result.rows[0].count) > 0;
  }
}
