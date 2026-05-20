import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useUserStore } from "../../hooks/useUserStore";
import "../users/dashboard.scss";

/**
 * Functional component facilitating user login.
 * Integrates email and password inputs, manages state responses from useUserStore,
 * and handles transitions to directory dashboards.
 */
const LoginForm = () => {
  const navigate = useNavigate();
  const login = useUserStore((s) => s.login);
  const isLoading = useUserStore((s) => s.isLoading);
  const error = useUserStore((s) => s.error);
  const isAuthenticated = useUserStore((s) => s.isAuthenticated);
  const resetError = useUserStore((s) => s.resetError);

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  // Reset error notifications on mount
  useEffect(() => {
    resetError();
  }, [resetError]);

  // Route to the dashboard once authorization resolves
  useEffect(() => {
    if (isAuthenticated) {
      navigate("/users");
    }
  }, [isAuthenticated, navigate]);

  /**
   * Syncs form text inputs to state values.
   */
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  /**
   * Dispatches login parameters and updates state flags.
   */
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    try {
      await login(formData);
    } catch {
      // Ignored: Error is captured and handled within the store
    }
  };

  return (
    <div className="page-container">
      <div className="ui-card form-card">
        <div className="card-header">
          <h2>Welcome Back</h2>
          <p>Sign in to manage your directory and settings.</p>
        </div>

        {error && <div className="alert-error auth-alert">{error}</div>}

        <form onSubmit={handleSubmit} className="modern-form">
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
              autoComplete="current-password"
            />
          </div>

          <div className="form-actions auth-actions">
            <button type="submit" className="btn-primary btn-full" disabled={isLoading}>
              {isLoading ? "Signing In..." : "Sign In"}
            </button>
            <p className="auth-switch-text">
              Don't have an account?{" "}
              <Link to="/signup" className="auth-switch-link">
                Sign up
              </Link>
            </p>
          </div>
        </form>
      </div>
    </div>
  );
};

export default LoginForm;
