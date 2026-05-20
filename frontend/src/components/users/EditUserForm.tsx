import { useState, useEffect } from "react";
import { useUserStore } from "../../hooks/useUserStore";
import type { CreateUserPayload } from "../../services/useService";
import "./dashboard.scss";
import { useNavigate, useParams } from "react-router-dom";

/**
 * Functional component facilitating user profile updates.
 * Identifies users using the route parameter `:id`, populates inputs using target data,
 * and handles conditional password updates.
 */
const EditUserForm = () => {
    const { id } = useParams();
    const navigate = useNavigate();

    const users = useUserStore((s) => s.users);
    const isLoading = useUserStore((s) => s.isLoading);
    const error = useUserStore((s) => s.error);
    const updateUser = useUserStore((s) => s.updateUser);
    const reset = useUserStore((s) => s.reset);

    // Locate target user from cached array in Zustand store
    const targetUser = users.find((u) => u.id === id);

    const [isSuccess, setIsSuccess] = useState(false);
    const [formData, setFormData] = useState({
        username: "",
        email: "",
        password: "",
        avatar_url: "",
    });

    // Populate local input states once target user caches resolve
    useEffect(() => {
        if (targetUser) {
            setFormData({
                username: targetUser.username || "",
                email: targetUser.email || "",
                password: "",
                avatar_url: targetUser.avatar_url || "",
            });
        }
    }, [targetUser]);

    /**
     * Handles text changes and applies them to form fields.
     */
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    };

    /**
     * Prepares update fields payload and triggers the state store action.
     * Conditionally appends password changes only if the field is not blank.
     */
    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        const updates: Partial<CreateUserPayload> = {
            username: formData.username,
            email: formData.email,
            avatar_url: formData.avatar_url,
        };

        if (formData.password.trim() !== "") {
            updates.password = formData.password;
        }

        await updateUser(id, updates);

        const currentError = useUserStore.getState().error;
        if (!currentError) {
            setIsSuccess(true);
        }
    };

    /**
     * Resets component store residuals and routes back to the directory listing.
     */
    const handleExit = () => {
        setIsSuccess(false);
        reset();
        navigate("/users");
    };

    // Render alert if no target user matches
    if (!targetUser) {
        return (
            <div className="page-container">
                <div className="state-message error">User not found.</div>
            </div>
        );
    }

    // Render success block on modification success
    if (isSuccess) {
        return (
            <div className="page-container">
                <div className="ui-card success-card">
                    <div className="success-icon">✓</div>
                    <h3>User Updated Successfully</h3>
                    <div className="user-summary">
                        <p><strong>Username:</strong> {formData.username}</p>
                        <p><strong>Email:</strong> {formData.email}</p>
                    </div>
                    <button className="btn-secondary" onClick={handleExit}>
                        Back to Directory
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="page-container">
            <div className="ui-card form-card">
                <div className="card-header">
                    <h2>Edit User</h2>
                    <p>Update information for {targetUser.username}.</p>
                </div>

                {error && <div className="alert-error">{error}</div>}

                <form onSubmit={handleSubmit} className="modern-form">
                    <div className="form-group">
                        <label htmlFor="username">Username</label>
                        <input
                            id="username"
                            name="username"
                            type="text"
                            placeholder="johndoe"
                            value={formData.username}
                            onChange={handleChange}
                            required
                            autoComplete="off"
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="email">Email Address</label>
                        <input
                            id="email"
                            name="email"
                            type="email"
                            placeholder="john@example.com"
                            value={formData.email}
                            onChange={handleChange}
                            required
                            autoComplete="off"
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="password">
                            New Password <span className="optional">(Leave blank to keep current)</span>
                        </label>
                        <input
                            id="password"
                            name="password"
                            type="password"
                            placeholder="••••••••"
                            value={formData.password}
                            onChange={handleChange}
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="avatar_url">Avatar URL <span className="optional">(Optional)</span></label>
                        <input
                            id="avatar_url"
                            name="avatar_url"
                            type="text"
                            placeholder="https://example.com/avatar.jpg"
                            value={formData.avatar_url}
                            onChange={handleChange}
                        />
                    </div>

                    <div className="form-actions">
                        <button
                            type="button"
                            className="btn-secondary"
                            onClick={handleExit}
                            disabled={isLoading}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="btn-primary"
                            disabled={isLoading}
                        >
                            {isLoading ? "Saving..." : "Save Changes"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default EditUserForm;