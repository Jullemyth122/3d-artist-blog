import { useEffect, useState } from "react";
import { useUserStore } from "../../hooks/useUserStore";
import { usePostStore } from "../../hooks/usePostStore";
import "./dashboard.scss";
import { Link, useNavigate } from "react-router-dom";

/**
 * Functional component displaying the directory listing of users.
 * Offers options to navigate to Edit routes and triggers a modal to confirm deletion.
 */
const UserList = () => {
    const navigate = useNavigate();
    const setSearchQuery = usePostStore((s) => s.setSearchQuery);

    // Connect to global store state & dispatch methods
    const users = useUserStore((s) => s.users);
    const isLoading = useUserStore((s) => s.isLoading);
    const error = useUserStore((s) => s.error);
    const getAllUsers = useUserStore((s) => s.getAllUsers);
    const deleteUser = useUserStore((s) => s.deleteUser);

    // Auth and follow states
    const currentUser = useUserStore((s) => s.currentUser);
    const isAuthenticated = useUserStore((s) => s.isAuthenticated);
    const followingList = useUserStore((s) => s.followingList);
    const followUser = useUserStore((s) => s.followUser);
    const unfollowUser = useUserStore((s) => s.unfollowUser);

    // Modal view states
    const [deleteModal, setDeleteModal] = useState({
        isOpen: false,
        userId: null as any,
        username: "",
    });

    // Populate user directory on initial mount
    useEffect(() => {
        getAllUsers();
    }, [getAllUsers]);

    /**
     * Activates the deletion check modal and cache target identifier details.
     */
    const triggerDelete = (id: any, username: string) => {
        setDeleteModal({ isOpen: true, userId: id, username });
    };

    /**
     * Confirms profile removal, dispatches state action, and closes the modal.
     */
    const confirmDelete = async () => {
        if (deleteModal.userId) {
            await deleteUser(deleteModal.userId);
        }
        closeModal();
    };

    /**
     * Resets deletion check modal values.
     */
    const closeModal = () => {
        setDeleteModal({ isOpen: false, userId: null, username: "" });
    };

    return (
        <>
            <div className="page-container">
                <div className="list-header">
                    <h2>Directory</h2>
                    <p>Manage and view all platform users.</p>
                </div>

                <div className="ui-card list-card">
                    {isLoading && <div className="state-message">Loading users...</div>}
                    {error && <div className="state-message error">{error}</div>}

                    {!isLoading && !error && users.length === 0 && (
                        <div className="state-message empty">No users found.</div>
                    )}

                    {!isLoading && users.length > 0 && (
                        <ul className="modern-list">
                            {users.map((user) => {
                                const isSelf = currentUser && currentUser.id === user.id;
                                const isFollowing = followingList.includes(user.id);

                                return (
                                    <li key={user.id} className="list-row">
                                        <div
                                            className="user-identity"
                                            onClick={() => {
                                                setSearchQuery(user.username);
                                                navigate("/");
                                            }}
                                            style={{ cursor: "pointer" }}
                                            title={`View ${user.username}'s posts`}
                                        >
                                            {user.avatar_url ? (
                                                <img src={user.avatar_url} alt={user.username} className="avatar" />
                                            ) : (
                                                <div className="avatar-fallback">
                                                    {user.username.charAt(0).toUpperCase()}
                                                </div>
                                            )}
                                            <div className="user-details">
                                                <span className="username" style={{ textDecoration: "underline", textUnderlineOffset: "3px" }}>
                                                    {user.username} {isSelf && <span className="self-tag">(You)</span>}
                                                </span>
                                                <span className="email">{user.email}</span>
                                            </div>
                                        </div>
                                        <div className="user-actions">
                                            {isAuthenticated && !isSelf && (
                                                <button
                                                    className={`btn-follow ${isFollowing ? "following" : ""}`}
                                                    onClick={() => {
                                                        if (isFollowing) {
                                                            unfollowUser(user.id);
                                                        } else {
                                                            followUser(user.id);
                                                        }
                                                    }}
                                                >
                                                    {isFollowing ? "Following" : "Follow"}
                                                </button>
                                            )}

                                            {isSelf && (
                                                <>
                                                    <Link
                                                        to={`/users/edit/${user.id}`}
                                                        className="btn-icon"
                                                        aria-label={`Edit ${user.username}`}
                                                    >
                                                        Edit
                                                    </Link>

                                                    <button
                                                        className="btn-icon btn-icon-danger"
                                                        aria-label={`Delete ${user.username}`}
                                                        onClick={() => triggerDelete(user.id, user.username)}
                                                    >
                                                        Delete
                                                    </button>
                                                </>
                                            )}
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </div>
            </div>

            {/* Confirmation Overlay Modal */}
            {deleteModal.isOpen && (
                <div className="modal-overlay" onClick={closeModal}>
                    <div className="ui-card modal-content" onClick={(e) => e.stopPropagation()}>
                        <div className="card-header">
                            <h2>Confirm Deletion</h2>
                        </div>
                        <div className="modal-body">
                            <p>
                                Are you sure you want to delete <strong>{deleteModal.username}</strong>? This action cannot be undone.
                            </p>
                        </div>
                        <div className="form-actions">
                            <button className="btn-secondary" onClick={closeModal}>
                                Cancel
                            </button>
                            <button className="btn-primary btn-danger" onClick={confirmDelete}>
                                Delete User
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

export default UserList;