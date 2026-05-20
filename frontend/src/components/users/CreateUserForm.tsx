import { useState } from "react";
import { useUserStore } from "../../hooks/useUserStore";
import "./dashboard.scss";

/**
 * Functional component rendering user registration forms.
 * Synchronizes inputs to local React state, coordinates user creation in the Zustand store,
 * and handles UI loading, success, and error messages.
 */
const CreateUserForm = () => {
    // Pull global state values and creation actions from store
    const user = useUserStore((s) => s.user);
    const isLoading = useUserStore((s) => s.isLoading);
    const error = useUserStore((s) => s.error);
    const createUser = useUserStore((s) => s.createUser);
    const reset = useUserStore((s) => s.reset);

    // Form inputs state
    const [formData, setFormData] = useState({
        username: "",
        email: "",
        password: "",
        avatar_url: "",
    });

    /**
     * Updates form field values dynamically based on input name properties.
     */
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    };

    /**
     * Validates and submits registration form inputs to the Zustand action.
     */
    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        await createUser(formData);
    };

    /**
     * Flushes form fields and clears any state leftovers from the store.
     */
    const handleReset = () => {
        setFormData({ username: "", email: "", password: "", avatar_url: "" });
        reset();
    };

    // Render success state template if user creation succeeds
    if (user) {
        return (
            <div className="page-container">
                <div className="ui-card success-card">
                    <div className="success-icon">✓</div>
                    <h3>User Created Successfully</h3>
                    <div className="user-summary">
                        <p><strong>Username:</strong> {user.username}</p>
                        <p><strong>Email:</strong> {user.email}</p>
                    </div>
                    <button className="btn-secondary" onClick={handleReset}>
                        Create another user
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="page-container">
            <div className="ui-card form-card">
                <div className="card-header">
                    <h2>Create New User</h2>
                    <p>Add a new member to the directory.</p>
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
                        <label htmlFor="password">Password</label>
                        <input
                            id="password"
                            name="password"
                            type="password"
                            placeholder="••••••••"
                            value={formData.password}
                            onChange={handleChange}
                            required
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
                        <button type="button" className="btn-secondary" onClick={handleReset} disabled={isLoading}>
                            Clear
                        </button>
                        <button type="submit" className="btn-primary" disabled={isLoading}>
                            {isLoading ? "Creating..." : "Create User"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default CreateUserForm;