import pool from "../db.js";
/**
 * Data access layer for the 'posts' table.
 * Isolates SQL calls and handles type casting for posts.
 */
export class PostModel {
    /**
     * Retrieves all posts ordered by their creation timestamp (newest first).
     */
    async findAll() {
        const result = await pool.query("SELECT * FROM posts ORDER BY created_at DESC");
        return result.rows;
    }
    /**
     * Retrieves a single post by its ID.
     */
    async findById(id) {
        const result = await pool.query("SELECT * FROM posts WHERE id = $1", [id]);
        return result.rows[0] || null;
    }
    /**
     * Creates a new post record.
     */
    async create(post) {
        const result = await pool.query(`INSERT INTO posts (user_id, title, description, thumbnail_url, scene_url, tags)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`, [post.user_id, post.title, post.description, post.thumbnail_url, post.scene_url, post.tags]);
        return result.rows[0];
    }
    /**
     * Updates fields of an existing post.
     * Fallback values are used if fields are omitted in the updates payload.
     */
    async update(id, updates) {
        const existing = await this.findById(id);
        if (!existing)
            return null;
        const title = updates.title !== undefined ? updates.title : existing.title;
        const description = updates.description !== undefined ? updates.description : existing.description;
        const thumbnailUrl = updates.thumbnail_url !== undefined ? updates.thumbnail_url : existing.thumbnail_url;
        const sceneUrl = updates.scene_url !== undefined ? updates.scene_url : existing.scene_url;
        const tags = updates.tags !== undefined ? updates.tags : existing.tags;
        const result = await pool.query(`UPDATE posts
       SET title = $1, description = $2, thumbnail_url = $3, scene_url = $4, tags = $5
       WHERE id = $6
       RETURNING *`, [title, description, thumbnailUrl, sceneUrl, tags, id]);
        return result.rows[0] || null;
    }
    /**
     * Deletes a post by its ID.
     */
    async delete(id) {
        const result = await pool.query("DELETE FROM posts WHERE id = $1 RETURNING *", [id]);
        return result.rows[0] || null;
    }
}
