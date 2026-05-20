import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useUserStore } from "../../hooks/useUserStore";
import "../users/dashboard.scss";

/**
 * Functional component facilitating new account signup.
 * Controls username, email, password, and avatar inputs, integrates with useUserStore,
 * and handles login transitions on success.
 */
const SignupForm = () => {
  const navigate = useNavigate();
  const register = useUserStore((s) => s.register);
  const isLoading = useUserStore((s) => s.isLoading);
  const error = useUserStore((s) => s.error);
  const isAuthenticated = useUserStore((s) => s.isAuthenticated);
  const resetError = useUserStore((s) => s.resetError);

  const [formData, setFormData] = useState({
    username: "",
    email: "",
    password: "",
    avatar_url: "",
  });

  // Reset store errors on mount
  useEffect(() => {
    resetError();
  }, [resetError]);

  // Redirect to directory dashboard upon successful signup verification
  useEffect(() => {
    if (isAuthenticated) {
      navigate("/users");
    }
  }, [isAuthenticated, navigate]);

  /**
   * Syncs input field changes to state values.
   */
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  /**
   * Submits credentials to register action.
   */
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    try {
      await register(formData);
    } catch {
      // Ignored: Error is captured and handled within the store
    }
  };

  return (
    <div className="page-container">
      <div className="ui-card form-card">
        <div className="card-header">
          <h2>Create Account</h2>
          <p>Join the directory and share your 3D Art.</p>
        </div>

        {error && <div className="alert-error auth-alert">{error}</div>}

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
              autoComplete="username"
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
              autoComplete="email"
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
              autoComplete="new-password"
            />
          </div>

          <div className="form-group">
            <label htmlFor="avatar_url">
              Avatar URL <span className="optional">(Optional)</span>
            </label>
            <input
              id="avatar_url"
              name="avatar_url"
              type="text"
              placeholder="https://example.com/avatar.jpg"
              value={formData.avatar_url}
              onChange={handleChange}
            />
          </div>

          <div className="form-actions auth-actions">
            <button type="submit" className="btn-primary btn-full" disabled={isLoading}>
              {isLoading ? "Creating Account..." : "Create Account"}
            </button>
            <p className="auth-switch-text">
              Already have an account?{" "}
              <Link to="/login" className="auth-switch-link">
                Sign in
              </Link>
            </p>
          </div>
        </form>
      </div>
    </div>
  );
};

export default SignupForm;
