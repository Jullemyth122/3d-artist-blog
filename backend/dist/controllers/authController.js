import jwt from "jsonwebtoken";
import bcryptjs from "bcryptjs";
// Retrieve secret key from configuration variables
const JWT_SECRET = process.env.JWT_SECRET || "super_secret_development_key_for_algorithm_engine_api";
/**
 * Controller class managing Express HTTP request-response flow for Authentication.
 * Integrates dependency injection by requiring a UserModel instance.
 */
export class AuthController {
    userModel;
    constructor(userModel) {
        this.userModel = userModel;
    }
    /**
     * Registers a new user, hashes their password, signs a token, and issues an authentication cookie.
     */
    register = async (req, res, next) => {
        const { username, email, password, avatar_url } = req.body;
        try {
            // Prevent duplicate registrations by verifying email uniqueness
            const existingUser = await this.userModel.findByEmail(email);
            if (existingUser) {
                res.status(400).json({ message: "Email is already registered" });
                return;
            }
            const passwordHash = await bcryptjs.hash(password, 10);
            const user = await this.userModel.create({
                username,
                email,
                password_hash: passwordHash,
                avatar_url: avatar_url || null,
            });
            // Construct verified JWT claims payload
            const token = jwt.sign({ id: user.id, username: user.username, email: user.email }, JWT_SECRET, { expiresIn: "7d" });
            // Set cookie containing the JWT payload
            res.cookie("token", token, {
                httpOnly: true,
                secure: process.env.NODE_ENV === "production",
                sameSite: "lax",
                maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days lifespan
            });
            // Safely structure user details payload, hiding password hash
            const { password_hash, ...userResponse } = user;
            res.status(201).json(userResponse);
        }
        catch (error) {
            next(error);
        }
    };
    /**
     * Validates credentials, sets an authentication cookie on success, and logs the user profile.
     */
    login = async (req, res, next) => {
        const { email, password } = req.body;
        try {
            const user = await this.userModel.findByEmail(email);
            if (!user) {
                res.status(401).json({ message: "Invalid email or password" });
                return;
            }
            // Check user password credentials hash
            const isPasswordValid = await bcryptjs.compare(password, user.password_hash);
            if (!isPasswordValid) {
                res.status(401).json({ message: "Invalid email or password" });
                return;
            }
            const token = jwt.sign({ id: user.id, username: user.username, email: user.email }, JWT_SECRET, { expiresIn: "7d" });
            res.cookie("token", token, {
                httpOnly: true,
                secure: process.env.NODE_ENV === "production",
                sameSite: "lax",
                maxAge: 7 * 24 * 60 * 60 * 1000,
            });
            const { password_hash, ...userResponse } = user;
            res.status(200).json(userResponse);
        }
        catch (error) {
            next(error);
        }
    };
    /**
     * Resets active sessions by clearing the authentication token cookie.
     */
    logout = async (req, res, next) => {
        try {
            res.clearCookie("token", {
                httpOnly: true,
                secure: process.env.NODE_ENV === "production",
                sameSite: "lax",
            });
            res.status(200).json({ message: "Logged out successfully" });
        }
        catch (error) {
            next(error);
        }
    };
    /**
     * Checks authorization status and returns details of the currently verified identity.
     */
    me = async (req, res, next) => {
        try {
            if (!req.user) {
                res.status(401).json({ message: "Not authenticated" });
                return;
            }
            // Query database to ensure user record still exists
            const user = await this.userModel.findById(req.user.id);
            if (!user) {
                // Clear stale session cookie if database record has been deleted
                res.clearCookie("token", {
                    httpOnly: true,
                    secure: process.env.NODE_ENV === "production",
                    sameSite: "lax",
                });
                res.status(401).json({ message: "User session is invalid (account deleted)" });
                return;
            }
            // Return active user profile details excluding password hash
            const { password_hash, ...userResponse } = user;
            res.status(200).json(userResponse);
        }
        catch (error) {
            next(error);
        }
    };
}
