import pool from "../db.js";

/**
 * Representational schema matching the database 'posts' table structure.
 */
export interface Post {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  thumbnail_url: string | null;
  scene_url: string | null;
  tags: string[] | null;
  created_at: Date;
  author_name?: string;
  author_avatar?: string;
  likes_count?: number;
  saves_count?: number;
}

/**
 * Data access layer for the 'posts' table.
 * Isolates SQL calls and handles type casting for posts.
 */
export class PostModel {
  /**
   * Retrieves all posts ordered by their creation timestamp (newest first).
   * Supports optional search filters, limits, and offsets.
   */
  async findAll(search?: string, limit?: number, offset?: number): Promise<Post[]> {
    let query = `
      SELECT p.*, u.username as author_name, u.avatar_url as author_avatar,
             COALESCE((SELECT COUNT(*) FROM interactions WHERE post_id = p.id AND type = 'like'), 0)::integer as likes_count,
             COALESCE((SELECT COUNT(*) FROM interactions WHERE post_id = p.id AND type = 'save'), 0)::integer as saves_count
      FROM posts p
      LEFT JOIN users u ON p.user_id = u.id
    `;
    const params: any[] = [];

    if (search) {
      query += `
        WHERE p.title ILIKE $1
           OR p.description ILIKE $1
           OR u.username ILIKE $1
           OR EXISTS (
             SELECT 1 FROM unnest(p.tags) tag WHERE tag ILIKE $1
           )
      `;
      params.push(`%${search}%`);
    }

    query += ` ORDER BY p.created_at DESC`;

    if (limit !== undefined && offset !== undefined) {
      const limitIndex = params.length + 1;
      const offsetIndex = params.length + 2;
      query += ` LIMIT $${limitIndex} OFFSET $${offsetIndex}`;
      params.push(limit, offset);
    }

    const result = await pool.query<Post>(query, params);
    return result.rows;
  }

  /**
   * Finds a specific post matching the UUID criteria.
   */
  async findById(id: string): Promise<Post | null> {
    const result = await pool.query<Post>(
      `SELECT p.*, u.username as author_name, u.avatar_url as author_avatar,
              COALESCE((SELECT COUNT(*) FROM interactions WHERE post_id = p.id AND type = 'like'), 0)::integer as likes_count,
              COALESCE((SELECT COUNT(*) FROM interactions WHERE post_id = p.id AND type = 'save'), 0)::integer as saves_count
       FROM posts p
       LEFT JOIN users u ON p.user_id = u.id
       WHERE p.id = $1`,
      [id]
    );
    return result.rows[0] || null;
  }

  /**
   * Creates a new post record.
   */
  async create(post: Omit<Post, "id" | "created_at">): Promise<Post> {
    const result = await pool.query<Post>(
      `INSERT INTO posts (user_id, title, description, thumbnail_url, scene_url, tags)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [post.user_id, post.title, post.description, post.thumbnail_url, post.scene_url, post.tags]
    );
    const created = result.rows[0];
    const fullPost = await this.findById(created.id);
    return fullPost || created;
  }

  /**
   * Updates fields of an existing post.
   * Fallback values are used if fields are omitted in the updates payload.
   */
  async update(id: string, updates: Partial<Omit<Post, "id" | "created_at" | "user_id">>): Promise<Post | null> {
    const existing = await this.findById(id);
    if (!existing) return null;

    const title = updates.title !== undefined ? updates.title : existing.title;
    const description = updates.description !== undefined ? updates.description : existing.description;
    const thumbnailUrl = updates.thumbnail_url !== undefined ? updates.thumbnail_url : existing.thumbnail_url;
    const sceneUrl = updates.scene_url !== undefined ? updates.scene_url : existing.scene_url;
    const tags = updates.tags !== undefined ? updates.tags : existing.tags;

    const result = await pool.query<Post>(
      `UPDATE posts
       SET title = $1, description = $2, thumbnail_url = $3, scene_url = $4, tags = $5
       WHERE id = $6
       RETURNING *`,
      [title, description, thumbnailUrl, sceneUrl, tags, id]
    );
    return result.rows[0] || null;
  }

  /**
   * Deletes a post by its ID.
   */
  async delete(id: string): Promise<Post | null> {
    const result = await pool.query<Post>(
      "DELETE FROM posts WHERE id = $1 RETURNING *",
      [id]
    );
    return result.rows[0] || null;
  }
}
