/**
 * Controller class managing Express HTTP request-response flow for User Interactions.
 * Implements Dependency Injection by requiring an InteractionModel instance.
 */
export class InteractionController {
    interactionModel;
    constructor(interactionModel) {
        this.interactionModel = interactionModel;
    }
    /**
     * Logs a new interaction (like, save, skip, view) between a user and a post.
     */
    logInteraction = async (req, res, next) => {
        const { user_id, post_id, type } = req.body;
        try {
            const interaction = await this.interactionModel.create({
                user_id,
                post_id,
                type,
            });
            res.status(201).json(interaction);
        }
        catch (error) {
            next(error);
        }
    };
    /**
     * Retrieves all interactions recorded for a specific user ID.
     */
    getUserInteractions = async (req, res, next) => {
        const userId = req.params.userId;
        try {
            const interactions = await this.interactionModel.findByUserId(userId);
            res.status(200).json(interactions);
        }
        catch (error) {
            next(error);
        }
    };
    /**
     * Retrieves aggregated statistics of interactions for a specific post.
     */
    getPostStats = async (req, res, next) => {
        const postId = req.params.postId;
        try {
            const stats = await this.interactionModel.getStatsByPostId(postId);
            res.status(200).json(stats);
        }
        catch (error) {
            next(error);
        }
    };
}
