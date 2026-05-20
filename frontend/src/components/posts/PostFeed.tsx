import { useEffect, useState, useRef } from "react";
import { useUserStore } from "../../hooks/useUserStore";
import { usePostStore } from "../../hooks/usePostStore";
import { Link } from "react-router-dom";
import "./posts.scss";

/**
 * Functional view rendering the social feed for algorithm blog posts.
 * Incorporates options to view existing posts, delete personal posts, and submit new posts.
 */

const PostFeed = () => {
  // Global auth state
  const currentUser = useUserStore((s) => s.currentUser);
  const isAuthenticated = useUserStore((s) => s.isAuthenticated);

  // Global post state
  const posts = usePostStore((s) => s.posts);
  const isLoading = usePostStore((s) => s.isLoading);
  const error = usePostStore((s) => s.error);
  const searchQuery = usePostStore((s) => s.searchQuery);
  const hasMore = usePostStore((s) => s.hasMore);
  const getAllPosts = usePostStore((s) => s.getAllPosts);
  const createPost = usePostStore((s) => s.createPost);
  const deletePost = usePostStore((s) => s.deletePost);
  const logInteraction = usePostStore((s) => s.logInteraction);
  const resetError = usePostStore((s) => s.resetError);

  // Feed mode toggle state (algorithm/latest)
  const [feedMode, setFeedMode] = useState<"algorithm" | "latest">("algorithm");

  // Local user interactions log
  const [userInteractions, setUserInteractions] = useState<{ post_id: string; type: string }[]>([]);

  // Skipped posts animation IDs
  const [skippedPostIds, setSkippedPostIds] = useState<Set<string>>(new Set());

  // Component UI states
  const [showCompose, setShowCompose] = useState(false);
  const [activeEmbedId, setActiveEmbedId] = useState<string | null>(null);

  // Pagination page / offset state
  const [offset, setOffset] = useState(0);
  const loaderRef = useRef<HTMLDivElement>(null);

  // Form compose states
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    thumbnail_url: "",
    scene_url: "",
    tagsInput: "",
  });

  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Reset offset and fetch first page on tab or search change
  useEffect(() => {
    setOffset(0);
    getAllPosts(feedMode === "algorithm", searchQuery, 20, 0);
    resetError();
  }, [getAllPosts, resetError, feedMode, searchQuery]);

  // Load next pages when offset changes
  useEffect(() => {
    if (offset > 0) {
      getAllPosts(feedMode === "algorithm", searchQuery, 20, offset);
    }
  }, [getAllPosts, feedMode, searchQuery, offset]);

  // Setup intersection observer to trigger loading next page
  useEffect(() => {
    if (!hasMore || isLoading) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setOffset((prev) => prev + 20);
        }
      },
      { threshold: 0.1 }
    );
    if (loaderRef.current) {
      observer.observe(loaderRef.current);
    }
    return () => observer.disconnect();
  }, [hasMore, isLoading, posts.length]);

  // Fetch current user's interactions on mount / login
  useEffect(() => {
    if (isAuthenticated && currentUser) {
      fetch(`${import.meta.env.VITE_BASE_URL.replace("/users", "/interactions")}/user/${currentUser.id}`, {
        credentials: "include"
      })
        .then(res => res.json())
        .then(data => {
          if (Array.isArray(data)) {
            setUserInteractions(data);
          }
        })
        .catch(err => console.error("Failed to load user interactions:", err));
    } else {
      setUserInteractions([]);
    }
  }, [isAuthenticated, currentUser]);

  // Handle inputs
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  // Submit new post
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError(null);
    setIsSubmitting(true);

    if (!formData.title.trim()) {
      setFormError("Title is required");
      setIsSubmitting(false);
      return;
    }

    // Process tags comma-separated values
    const tags = formData.tagsInput
      ? formData.tagsInput
        .split(",")
        .map((tag) => tag.trim())
        .filter((tag) => tag.length > 0)
      : [];

    try {
      await createPost({
        title: formData.title,
        description: formData.description || undefined,
        thumbnail_url: formData.thumbnail_url || undefined,
        scene_url: formData.scene_url || undefined,
        tags,
      });

      // Clear compose form and hide it
      setFormData({
        title: "",
        description: "",
        thumbnail_url: "",
        scene_url: "",
        tagsInput: "",
      });
      setShowCompose(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to create post");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Helper date formatter
  const formatDate = (dateString?: string) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    return date.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  };

  // Embed toggle handler
  const toggleEmbed = async (postId: string) => {
    setActiveEmbedId((prev) => (prev === postId ? null : postId));
    
    // Log active view engagement if opening the model
    const isOpening = activeEmbedId !== postId;
    if (isOpening && isAuthenticated && currentUser) {
      try {
        await logInteraction(postId, "view", currentUser.id);
      } catch (err) {
        console.error(err);
      }
    }
  };

  // Social actions handlers
  const handleLike = async (postId: string) => {
    if (!isAuthenticated || !currentUser) return;
    try {
      const isLiked = userInteractions.some(ui => ui.post_id === postId && ui.type === 'like');
      if (isLiked) {
        setUserInteractions(prev => prev.filter(ui => !(ui.post_id === postId && ui.type === 'like')));
      } else {
        setUserInteractions(prev => [...prev, { post_id: postId, type: 'like' }]);
      }

      // Optimistic update of counts in Zustand store
      usePostStore.setState((state) => ({
        posts: state.posts.map(p =>
          p.id === postId
            ? { ...p, likes_count: isLiked ? Math.max(0, (p.likes_count || 1) - 1) : (p.likes_count || 0) + 1 }
            : p
        )
      }));

      await logInteraction(postId, "like", currentUser.id);
    } catch (err) {
      console.error(err);
    }
  };

  const handleSave = async (postId: string) => {
    if (!isAuthenticated || !currentUser) return;
    try {
      const isSaved = userInteractions.some(ui => ui.post_id === postId && ui.type === 'save');
      if (isSaved) {
        setUserInteractions(prev => prev.filter(ui => !(ui.post_id === postId && ui.type === 'save')));
      } else {
        setUserInteractions(prev => [...prev, { post_id: postId, type: 'save' }]);
      }

      // Optimistic update of counts in Zustand store
      usePostStore.setState((state) => ({
        posts: state.posts.map(p =>
          p.id === postId
            ? { ...p, saves_count: isSaved ? Math.max(0, (p.saves_count || 1) - 1) : (p.saves_count || 0) + 1 }
            : p
        )
      }));

      await logInteraction(postId, "save", currentUser.id);
    } catch (err) {
      console.error(err);
    }
  };

  const handleSkip = async (postId: string) => {
    if (!isAuthenticated || !currentUser) return;
    try {
      // 1. Trigger skip animation class locally
      setSkippedPostIds(prev => {
        const next = new Set(prev);
        next.add(postId);
        return next;
      });

      // 2. Perform backend logging in parallel
      await logInteraction(postId, "skip", currentUser.id);

      // 3. Remove from local store cache after the transition finishes (400ms)
      setTimeout(() => {
        usePostStore.setState((state) => ({
          posts: state.posts.filter((p) => p.id !== postId)
        }));
      }, 400);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="feed-container">
      {/* Header section */}
      <div className="feed-header">
        <div className="header-info">
          <h1>{feedMode === "algorithm" ? "For You Engine" : "Latest Activity"}</h1>
          <p>Explore high-fidelity 3D assets and social blog updates.</p>
        </div>

        {isAuthenticated && (
          <button
            className={`btn-primary compose-trigger ${showCompose ? "btn-secondary" : ""}`}
            onClick={() => setShowCompose(!showCompose)}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              {showCompose ? (
                <line x1="18" y1="6" x2="6" y2="18"></line>
              ) : (
                <>
                  <line x1="12" y1="5" x2="12" y2="19"></line>
                  <line x1="5" y1="12" x2="19" y2="12"></line>
                </>
              )}
            </svg>
            {showCompose ? "Close Editor" : "Create Post"}
          </button>
        )}
      </div>

      {/* Feed Mode Select Selection Tabs */}
      <div className="feed-tabs">
        <button
          className={`tab-btn ${feedMode === "algorithm" ? "active" : ""}`}
          onClick={() => setFeedMode("algorithm")}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <polygon points="12 2 2 7 12 12 22 7 12 2"></polygon>
            <polyline points="2 17 12 22 22 17"></polyline>
            <polyline points="2 12 12 17 22 12"></polyline>
          </svg>
          Recommended Feed
        </button>
        <button
          className={`tab-btn ${feedMode === "latest" ? "active" : ""}`}
          onClick={() => setFeedMode("latest")}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <circle cx="12" cy="12" r="10"></circle>
            <polyline points="12 6 12 12 16 14"></polyline>
          </svg>
          Latest Feed
        </button>
      </div>

      {/* Auth Call-to-Action for visitors */}
      {!isAuthenticated && (
        <div className="prompt-card">
          <h3>Share your 3D creations</h3>
          <p>Sign in to post new models, tags, and descriptions to the directory feed.</p>
          <div className="prompt-actions">
            <Link to="/login" className="btn-secondary">Sign In</Link>
            <Link to="/signup" className="btn-primary">Create Account</Link>
          </div>
        </div>
      )}

      {/* Compose post card */}
      {isAuthenticated && showCompose && (
        <div className="ui-card compose-card">
          <div className="card-header">
            <h2>New Post</h2>
            <p>Compose a new algorithm post with optional media and interactive files.</p>
          </div>

          {(formError || error) && (
            <div className="alert-error" style={{ margin: "1rem 1.5rem 0 1.5rem" }}>
              {formError || error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="modern-form">
            <div className="form-group">
              <label htmlFor="title">Post Title</label>
              <input
                id="title"
                name="title"
                type="text"
                placeholder="Enter title (e.g. Neon Lowpoly Cyber Car)"
                value={formData.title}
                onChange={handleChange}
                required
                autoComplete="off"
              />
            </div>

            <div className="form-group">
              <label htmlFor="description">Description</label>
              <textarea
                id="description"
                name="description"
                placeholder="Write detail information about the model, design, or algorithmic steps..."
                value={formData.description}
                onChange={handleChange}
                rows={4}
              />
            </div>

            <div className="form-group">
              <label htmlFor="thumbnail_url">Thumbnail URL <span className="optional">(Optional)</span></label>
              <input
                id="thumbnail_url"
                name="thumbnail_url"
                type="url"
                placeholder="https://images.unsplash.com/... (Image URL)"
                value={formData.thumbnail_url}
                onChange={handleChange}
                autoComplete="off"
              />
            </div>

            <div className="form-group">
              <label htmlFor="scene_url">Interactive 3D Embed URL <span className="optional">(Optional)</span></label>
              <input
                id="scene_url"
                name="scene_url"
                type="url"
                placeholder="https://sketchfab.com/models/.../embed (iframe source URL)"
                value={formData.scene_url}
                onChange={handleChange}
                autoComplete="off"
              />
            </div>

            <div className="form-group">
              <label htmlFor="tagsInput">Tags <span className="optional">(Optional, comma-separated)</span></label>
              <input
                id="tagsInput"
                name="tagsInput"
                type="text"
                placeholder="3d, lowpoly, blender, abstract"
                value={formData.tagsInput}
                onChange={handleChange}
                autoComplete="off"
              />
            </div>

            <div className="form-actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setShowCompose(false)}
                disabled={isSubmitting}
              >
                Cancel
              </button>
              <button type="submit" className="btn-primary" disabled={isSubmitting}>
                {isSubmitting ? "Posting..." : "Publish Post"}
              </button>
            </div>
          </form>
        </div>
      )}

      {searchQuery && (
        <div className="search-active-banner">
          <span>Showing timeline / search matches for: <strong>{searchQuery}</strong></span>
          <button className="btn-clear-search" onClick={() => usePostStore.getState().setSearchQuery("")}>
            Show All Posts
          </button>
        </div>
      )}

      {/* Posts listing */}
      <div className="posts-grid">
        {isLoading && posts.length === 0 && (
          <div className="state-message">Syncing latest feeds...</div>
        )}
        {error && posts.length === 0 && (
          <div className="state-message error">{error}</div>
        )}
        {!isLoading && posts.length === 0 && (
          <div className="ui-card empty-state">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect>
              <line x1="8" y1="21" x2="16" y2="21"></line>
              <line x1="12" y1="17" x2="12" y2="21"></line>
            </svg>
            <h3>No posts yet</h3>
            <p>Publish the very first post of the algorithm social engine directory!</p>
          </div>
        )}

        {posts.map((post) => {
          const isAuthor = currentUser && currentUser.id === post.user_id;
          const showEmbed = activeEmbedId === post.id;
          const isSkipped = skippedPostIds.has(post.id);

          return (
            <article key={post.id} className={`post-card ${isSkipped ? "anim-skip" : ""}`}>
              <div className="post-top">
                <div
                  className="author-info"
                  onClick={() => post.author_name && usePostStore.getState().setSearchQuery(post.author_name)}
                  style={{ cursor: "pointer" }}
                  title={`View ${post.author_name || "user"}'s timeline`}
                >
                  {post.author_avatar ? (
                    <img
                      src={post.author_avatar}
                      alt={post.author_name || "User avatar"}
                      className="avatar"
                      onError={(e) => {
                        (e.target as HTMLElement).style.display = "none";
                      }}
                    />
                  ) : (
                    <div className="avatar-fallback">
                      {(post.author_name || "U").charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <span className="author-name" style={{ textDecoration: "underline", textUnderlineOffset: "3px" }}>
                      {post.author_name || "Anonymous User"}
                    </span>
                    <span className="post-date">{formatDate(post.created_at)}</span>
                  </div>
                </div>

                {isAuthor && (
                  <div className="post-actions">
                    <button
                      className="btn-icon btn-icon-danger"
                      onClick={() => deletePost(post.id)}
                      title="Delete post"
                    >
                      Delete
                    </button>
                  </div>
                )}
              </div>

              <div className="post-content">
                <h2 className="post-title">{post.title}</h2>
                {post.description && <p className="post-desc">{post.description}</p>}
              </div>

              {/* Optional 3D/Interactive View Embed */}
              {showEmbed && post.scene_url && (
                <div className="embed-container">
                  <iframe
                    title={`${post.title} 3D View`}
                    src={post.scene_url}
                    allow="autoplay; fullscreen; xr-spatial-tracking"
                  ></iframe>
                </div>
              )}

              {/* Optional Thumbnail Image */}
              {post.thumbnail_url && !showEmbed && (
                <div className="post-media">
                  <img
                    src={post.thumbnail_url}
                    alt={post.title}
                    className="thumbnail-img"
                    loading="lazy"
                  />
                  {post.scene_url && (
                    <button className="scene-overlay-btn" onClick={() => toggleEmbed(post.id)}>
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <polygon points="5 3 19 12 5 21 5 3"></polygon>
                      </svg>
                      View 3D Model
                    </button>
                  )}
                </div>
              )}

              {/* Toggle view if only scene_url is present without thumbnail */}
              {!post.thumbnail_url && post.scene_url && (
                <div style={{ marginBottom: "1rem" }}>
                  <button
                    className="btn-secondary"
                    style={{ fontSize: "0.75rem", padding: "0.4rem 0.8rem" }}
                    onClick={() => toggleEmbed(post.id)}
                  >
                    {showEmbed ? "Close 3D View" : "Load Interactive 3D View"}
                  </button>
                </div>
              )}

              {/* Tag capsules footer */}
              {post.tags && post.tags.length > 0 && (
                <div className="post-footer">
                  {post.tags.map((tag, idx) => (
                    <span key={idx} className="tag-pill">
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              {/* Interactive Social Buttons (Like, Save, Skip) */}
              {isAuthenticated && currentUser && (
                <div className="post-social-bar">
                  <button
                    className={`social-btn btn-like ${userInteractions.some(ui => ui.post_id === post.id && ui.type === "like") ? "active" : ""}`}
                    onClick={() => handleLike(post.id)}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                    </svg>
                    Like ({post.likes_count || 0})
                  </button>

                  <button
                    className={`social-btn btn-save ${userInteractions.some(ui => ui.post_id === post.id && ui.type === "save") ? "active" : ""}`}
                    onClick={() => handleSave(post.id)}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
                    </svg>
                    Save ({post.saves_count || 0})
                  </button>

                  <button
                    className="social-btn btn-skip"
                    onClick={() => handleSkip(post.id)}
                    title="Skip (hide from feed)"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <line x1="18" y1="6" x2="6" y2="18"></line>
                      <line x1="6" y1="6" x2="18" y2="18"></line>
                    </svg>
                    Skip
                  </button>
                </div>
              )}
            </article>
          );
        })}
      </div>

      {/* Intersection Observer Sentinel & Pagination States */}
      {hasMore && (
        <div ref={loaderRef} className="state-message" style={{ margin: "2rem 0", textAlign: "center" }}>
          {isLoading ? "Syncing recommendations..." : "Scroll down to load more..."}
        </div>
      )}

      {!hasMore && posts.length > 0 && (
        <div className="state-message" style={{ margin: "2rem 0", textAlign: "center", opacity: 0.5 }}>
          🎉 You've reached the end of the algorithm feed!
        </div>
      )}
    </div>
  );
};

export default PostFeed;
