import bcryptjs from "bcryptjs";
/**
 * Controller class managing Express HTTP request-response flow for Users.
 * Implements Dependency Injection by requiring a UserModel instance.
 */
export class UsersController {
    userModel;
    constructor(userModel) {
        this.userModel = userModel;
    }
    /**
     * Gets a list of all registered users.
     */
    getAllUsers = async (req, res, next) => {
        try {
            const users = await this.userModel.findAll();
            res.status(200).json(users);
        }
        catch (error) {
            next(error);
        }
    };
    /**
     * Finds a user matching the requested id parameter.
     */
    getUsersById = async (req, res, next) => {
        const id = req.params.id;
        try {
            const user = await this.userModel.findById(id);
            if (!user) {
                res.status(404).json({ message: "User not found" });
                return;
            }
            res.status(200).json(user);
        }
        catch (error) {
            next(error);
        }
    };
    /**
     * Handles user creation, hashes the password, and logs the user record.
     */
    createUsers = async (req, res, next) => {
        const { username, email, password, avatar_url } = req.body;
        try {
            const passwordHash = await bcryptjs.hash(password, 10);
            const user = await this.userModel.create({
                username,
                email,
                password_hash: passwordHash,
                avatar_url: avatar_url || null,
            });
            res.status(201).json(user);
        }
        catch (error) {
            next(error);
        }
    };
    /**
     * Updates an existing user record. Hashing is run if a new password is provided.
     * Enforces self-authorization checks (users can only update their own profiles).
     */
    updateUser = async (req, res, next) => {
        const id = req.params.id;
        const { username, email, password, avatar_url } = req.body;
        // Enforce authentication context ownership match
        if (req.user?.id !== id) {
            res.status(403).json({ message: "Unauthorized (profile ownership mismatch)" });
            return;
        }
        try {
            const existingUser = await this.userModel.findById(id);
            if (!existingUser) {
                res.status(404).json({ message: "User not found" });
                return;
            }
            let updatedPasswordHash = existingUser.password_hash;
            if (password && password.trim() !== "") {
                updatedPasswordHash = await bcryptjs.hash(password, 10);
            }
            const result = await this.userModel.update(id, {
                username,
                email,
                password_hash: updatedPasswordHash,
                avatar_url,
            });
            res.status(200).json(result);
        }
        catch (error) {
            next(error);
        }
    };
    /**
     * Deletes a user record by ID.
     * Enforces self-authorization checks (users can only delete their own profiles).
     */
    deleteUser = async (req, res, next) => {
        const id = req.params.id;
        // Enforce authentication context ownership match
        if (req.user?.id !== id) {
            res.status(403).json({ message: "Unauthorized (profile ownership mismatch)" });
            return;
        }
        try {
            const result = await this.userModel.delete(id);
            if (!result) {
                res.status(404).json({ message: "User not found" });
                return;
            }
            // Clear the active session cookie since the account has been deleted
            res.clearCookie("token", {
                httpOnly: true,
                secure: process.env.NODE_ENV === "production",
                sameSite: "lax",
            });
            res.status(200).json({ message: "User deleted", user: result });
        }
        catch (error) {
            next(error);
        }
    };
}
