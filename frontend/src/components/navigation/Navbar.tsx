import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useUserStore } from "../../hooks/useUserStore";
import { usePostStore } from "../../hooks/usePostStore";
import "./navbar.scss";

/**
 * Main application navigation header.
 * Controls dark/light theme options, persists dark mode values on HTML tags,
 * and maintains application menu routes.
 */
const Navbar = () => {
    const [isDarkMode, setIsDarkMode] = useState<boolean>(false);

    // Retrieve authentication status and info from global store (consolidated inside useUserStore)
    const currentUser = useUserStore((s) => s.currentUser);
    const isAuthenticated = useUserStore((s) => s.isAuthenticated);
    const logout = useUserStore((s) => s.logout);

    // Search synchronization states
    const searchQuery = usePostStore((s) => s.searchQuery);
    const setSearchQuery = usePostStore((s) => s.setSearchQuery);
    const [localQuery, setLocalQuery] = useState(searchQuery);

    // Debounce search input changes by 400ms
    useEffect(() => {
        const handler = setTimeout(() => {
            setSearchQuery(localQuery);
        }, 400);
        return () => clearTimeout(handler);
    }, [localQuery, setSearchQuery]);

    // Handle incoming store search queries (e.g. if cleared from other pages)
    useEffect(() => {
        setLocalQuery(searchQuery);
    }, [searchQuery]);

    // Sync theme adjustments directly onto root HTML tags
    useEffect(() => {
        const root = document.documentElement;
        if (isDarkMode) {
            root.classList.add("dark");
            root.classList.remove("light");
        } else {
            root.classList.add("light");
            root.classList.remove("dark");
        }
    }, [isDarkMode]);

    /**
     * Toggles the user interface dark mode flag.
     */
    const toggleTheme = () => setIsDarkMode(!isDarkMode);

    // Cache the application links to prevent recalculating array items on each render
    const userLinks = useMemo(() => {
        return [
            { label: "Feed", to: "/", ready: true },
            { label: "Directory", to: "/users", ready: true },
        ];
    }, []);

    return (
        <div className="navbar-wrapper">
            <header className="navbar-pill">
                {/* Minimalist Logo Icon */}
                <div className="navbar-brand">
                    <Link to="/" aria-label="Home">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <circle cx="12" cy="12" r="10"></circle>
                            <circle cx="12" cy="12" r="4"></circle>
                        </svg>
                    </Link>
                </div>

                {/* Vertical Divider */}
                <div className="navbar-divider"></div>

                {/* Navigation Links */}
                <nav className="navbar-menu">
                    <ul className="navbar-links">
                        {userLinks.map(({ label, to, ready }) => (
                            <li key={to} className="navbar-item">
                                {ready ? (
                                    <Link to={to} className="navbar-link">
                                        {label}
                                    </Link>
                                ) : (
                                    <div className="navbar-link disabled" title="Coming soon">
                                        {label}
                                        <span className="badge-dot"></span>
                                    </div>
                                )}
                            </li>
                        ))}
                    </ul>
                </nav>

                {/* Global Search Bar */}
                <div className="navbar-search">
                    <svg className="search-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <circle cx="11" cy="11" r="8"></circle>
                        <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                    </svg>
                    <input
                        type="text"
                        placeholder="Search posts, tags, users..."
                        value={localQuery}
                        onChange={(e) => setLocalQuery(e.target.value)}
                        className="search-input"
                    />
                    {localQuery && (
                        <button className="search-clear-btn" onClick={() => setLocalQuery("")} title="Clear search">
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                                <line x1="18" y1="6" x2="6" y2="18"></line>
                                <line x1="6" y1="6" x2="18" y2="18"></line>
                            </svg>
                        </button>
                    )}
                </div>

                {/* Right Actions - Auth Status Sensitive */}
                <div className="navbar-actions">
                    {isAuthenticated && currentUser ? (
                        <>
                            <span className="navbar-greeting">
                                Hello, <strong>{currentUser.username}</strong>
                            </span>
                            <button className="btn-secondary" onClick={logout}>
                                Sign Out
                            </button>
                        </>
                    ) : (
                        <>
                            <Link to="/login" className="navbar-link">
                                Sign In
                            </Link>
                            <Link to="/signup" className="btn-primary">
                                Sign Up
                            </Link>
                        </>
                    )}
                </div>

                {/* Theme Mode Toggle Button */}
                <div
                    className={`theme-mode ${isDarkMode ? "dark-active" : "light-active"}`}
                    onClick={toggleTheme}
                    title="Toggle Theme"
                >
                    <svg className="darkmode" width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M8 15.5805C5.778 15.5805 3.889 14.8025 2.333 13.2465C0.777 11.6905 -0.000666238 9.8018 4.28266e-07 7.58046C4.28266e-07 5.9338 0.471001 4.42213 1.413 3.04546C2.35567 1.66746 3.69233 0.676462 5.423 0.0724622C5.627 0.00112887 5.80567 -0.017538 5.959 0.016462C6.11233 0.050462 6.23933 0.116796 6.34 0.215462C6.44067 0.314129 6.50467 0.440795 6.532 0.595462C6.55867 0.750795 6.53767 0.913796 6.469 1.08446C6.33967 1.40246 6.24567 1.72446 6.187 2.05046C6.12833 2.37646 6.09933 2.7198 6.1 3.08046C6.1 4.85846 6.722 6.36946 7.966 7.61346C9.21 8.85746 10.7213 9.4798 12.5 9.48046C12.9653 9.48046 13.391 9.43113 13.777 9.33246C14.1637 9.2338 14.493 9.1538 14.765 9.09246C14.9103 9.0658 15.0433 9.06913 15.164 9.10246C15.2847 9.1358 15.381 9.19446 15.453 9.27846C15.5317 9.3618 15.585 9.46446 15.613 9.58646C15.6397 9.70846 15.6237 9.84746 15.565 10.0035C15.0883 11.6368 14.154 12.9745 12.762 14.0165C11.37 15.0585 9.78267 15.5798 8 15.5805ZM8 14.5805C9.46667 14.5805 10.7833 14.1761 11.95 13.3675C13.1167 12.5588 13.9667 11.5048 14.5 10.2055C14.1667 10.2888 13.8333 10.3555 13.5 10.4055C13.1667 10.4555 12.8333 10.4805 12.5 10.4805C10.45 10.4805 8.704 9.7598 7.262 8.31846C5.82 6.87713 5.09933 5.13113 5.1 3.08046C5.1 2.74713 5.125 2.4138 5.175 2.08046C5.225 1.74713 5.29167 1.4138 5.375 1.08046C4.075 1.6138 3.02067 2.4638 2.212 3.63046C1.40333 4.79713 0.999334 6.1138 1 7.58046C1 9.5138 1.68333 11.1638 3.05 12.5305C4.41667 13.8971 6.06667 14.5805 8 14.5805Z" />
                    </svg>
                    <svg className="lightmode" width="19" height="19" viewBox="0 0 19 19" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M13 9.5C13 7.567 11.433 6 9.5 6C7.567 6 6 7.567 6 9.5C6 11.433 7.567 13 9.5 13C11.433 13 13 11.433 13 9.5ZM14 9.5C14 11.9853 11.9853 14 9.5 14C7.01472 14 5 11.9853 5 9.5C5 7.01472 7.01472 5 9.5 5C11.9853 5 14 7.01472 14 9.5Z" />
                        <path d="M9 18.5V17.5C9 17.2239 9.22386 17 9.5 17C9.77614 17 10 17.2239 10 17.5V18.5C10 18.7761 9.77614 19 9.5 19C9.22386 19 9 18.7761 9 18.5ZM3.48926 14.8037C3.68452 14.6084 4.00103 14.6084 4.19629 14.8037C4.39155 14.999 4.39155 15.3155 4.19629 15.5107L3.48926 16.2178C3.29398 16.4128 2.9774 16.4129 2.78223 16.2178C2.58705 16.0226 2.58722 15.706 2.78223 15.5107L3.48926 14.8037ZM14.8037 14.8037C14.999 14.6084 15.3155 14.6084 15.5107 14.8037L16.2178 15.5107C16.4128 15.706 16.4129 16.0226 16.2178 16.2178C16.0226 16.4129 15.706 16.4128 15.5107 16.2178L14.8037 15.5107C14.6084 15.3155 14.6084 14.999 14.8037 14.8037ZM1.5 9C1.77614 9 2 9.22386 2 9.5C2 9.77614 1.77614 10 1.5 10H0.5C0.223858 10 0 9.77614 0 9.5C0 9.22386 0.223858 9 0.5 9H1.5ZM18.5 9C18.7761 9 19 9.22386 19 9.5C19 9.77614 18.7761 10 18.5 10H17.5C17.2239 10 17 9.77614 17 9.5C17 9.22386 17.2239 9 17.5 9H18.5ZM2.78223 2.78223C2.9774 2.58705 3.29398 2.58722 3.48926 2.78223L4.19629 3.48926C4.39155 3.68452 4.39155 4.00103 4.19629 4.19629C4.00103 4.39155 3.68452 4.39155 3.48926 4.19629L2.78223 3.48926C2.58722 3.29398 2.58705 2.9774 2.78223 2.78223ZM15.5107 2.78223C15.706 2.58722 16.0226 2.58705 16.2178 2.78223C16.4129 2.9774 16.4128 3.29398 16.2178 3.48926L15.5107 4.19629C15.3155 4.39155 14.999 4.39155 14.8037 4.19629C14.6084 4.00103 14.6084 3.68452 14.8037 3.48926L15.5107 2.78223ZM9 1.5V0.5C9 0.223858 9.22386 0 9.5 0C9.77614 0 10 0.223858 10 0.5V1.5C10 1.77614 9.77614 2 9.5 2C9.22386 2 9 1.77614 9 1.5Z" />
                    </svg>
                </div>
            </header>
        </div>
    );
};

export default Navbar;