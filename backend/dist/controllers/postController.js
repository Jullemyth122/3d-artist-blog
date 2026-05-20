/**
 * Controller class managing Express HTTP request-response flow for 3D Art Posts.
 * Implements Dependency Injection by requiring a PostModel instance.
 */
export class PostController {
    postModel;
    constructor(postModel) {
        this.postModel = postModel;
    }
    /**
     * Retrieves all posts ordered by newest creation date.
     */
    getAllPosts = async (req, res, next) => {
        try {
            const posts = await this.postModel.findAll();
            res.status(200).json(posts);
        }
        catch (error) {
            next(error);
        }
    };
    /**
     * Finds a post matching the requested id parameter.
     */
    getPostById = async (req, res, next) => {
        const id = req.params.id;
        try {
            const post = await this.postModel.findById(id);
            if (!post) {
                res.status(404).json({ message: "Post not found" });
                return;
            }
            res.status(200).json(post);
        }
        catch (error) {
            next(error);
        }
    };
    /**
     * Creates a new 3D Art post record.
     * Pulls the user ID directly from the validated authentication context.
     */
    createPost = async (req, res, next) => {
        const { title, description, thumbnail_url, scene_url, tags } = req.body;
        const user_id = req.user?.id;
        if (!user_id) {
            res.status(401).json({ message: "Unauthorized (missing session info)" });
            return;
        }
        try {
            const post = await this.postModel.create({
                user_id,
                title,
                description: description || null,
                thumbnail_url: thumbnail_url || null,
                scene_url: scene_url || null,
                tags: tags || null,
            });
            res.status(201).json(post);
        }
        catch (error) {
            next(error);
        }
    };
    /**
     * Updates fields of an existing 3D Art post.
     * Validates that the requesting user created the post.
     */
    updatePost = async (req, res, next) => {
        const id = req.params.id;
        const { title, description, thumbnail_url, scene_url, tags } = req.body;
        try {
            const existingPost = await this.postModel.findById(id);
            if (!existingPost) {
                res.status(404).json({ message: "Post not found" });
                return;
            }
            // Enforce post ownership check
            if (existingPost.user_id !== req.user?.id) {
                res.status(403).json({ message: "Unauthorized (you do not own this post)" });
                return;
            }
            const result = await this.postModel.update(id, {
                title,
                description,
                thumbnail_url,
                scene_url,
                tags,
            });
            res.status(200).json(result);
        }
        catch (error) {
            next(error);
        }
    };
    /**
     * Deletes a post record by ID.
     * Validates that the requesting user created the post.
     */
    deletePost = async (req, res, next) => {
        const id = req.params.id;
        try {
            const existingPost = await this.postModel.findById(id);
            if (!existingPost) {
                res.status(404).json({ message: "Post not found" });
                return;
            }
            // Enforce post ownership check
            if (existingPost.user_id !== req.user?.id) {
                res.status(403).json({ message: "Unauthorized (you do not own this post)" });
                return;
            }
            const result = await this.postModel.delete(id);
            res.status(200).json({ message: "Post deleted", post: result });
        }
        catch (error) {
            next(error);
        }
    };
}
