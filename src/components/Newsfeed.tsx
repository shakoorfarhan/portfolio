"use client";

import { useState, useEffect, useRef } from "react";
import {
  FaHeart,
  FaRegHeart,
  FaComment,
  FaShare,
  FaUserPlus,
  FaCheck,
  FaTimes,
  FaSpinner,
  FaSearch,
  FaTimesCircle,
} from "react-icons/fa";
import styles from "../styles/Portfolio.module.css";

interface PostAuthor {
  id: string;
  name: string;
  email: string;
  avatarUrl: string;
  headline: string | null;
}

interface Post {
  id: string;
  content: string;
  type: "job_trend" | "salary_trend" | "market_trend" | "general";
  imageUrl?: string | null;
  linkUrl?: string | null;
  linkTitle?: string | null;
  linkDescription?: string | null;
  linkImage?: string | null;
  author: PostAuthor;
  likesCount: number;
  commentsCount: number;
  isLiked: boolean;
  createdAt: string;
  updatedAt: string;
}

interface Comment {
  id: string;
  content: string;
  author: {
    id: string;
    name: string;
    avatarUrl: string;
  };
  createdAt: string;
}

interface User {
  id: string;
  name: string;
  email: string;
  avatarUrl: string;
  headline: string | null;
  location: string | null;
  connectionStatus: "pending" | "accepted" | "rejected" | null;
}

export default function Newsfeed() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);
  const [newPostContent, setNewPostContent] = useState("");
  const [newPostType, setNewPostType] = useState<Post["type"]>("general");
  const [expandedComments, setExpandedComments] = useState<Set<string>>(new Set());
  const [comments, setComments] = useState<Record<string, Comment[]>>({});
  const [loadingComments, setLoadingComments] = useState<Set<string>>(new Set());
  const [newComment, setNewComment] = useState<Record<string, string>>({});
  const [postingComment, setPostingComment] = useState<Set<string>>(new Set());
  const [showConnectModal, setShowConnectModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [searching, setSearching] = useState(false);
  const [connections, setConnections] = useState<User[]>([]);
  const [loadingConnections, setLoadingConnections] = useState(false);
  const commentInputRefs = useRef<Record<string, HTMLTextAreaElement | null>>({});

  useEffect(() => {
    fetchNewsfeed();
    fetchConnections();
  }, []);

  const fetchNewsfeed = async () => {
    try {
      const res = await fetch("/api/newsfeed");
      if (res.ok) {
        const data = await res.json();
        setPosts(data.posts || []);
      }
    } catch (error) {
      console.error("Failed to fetch newsfeed:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchConnections = async () => {
    setLoadingConnections(true);
    try {
      const res = await fetch("/api/connections?status=accepted");
      if (res.ok) {
        const data = await res.json();
        setConnections(data.connections || []);
      }
    } catch (error) {
      console.error("Failed to fetch connections:", error);
    } finally {
      setLoadingConnections(false);
    }
  };

  const handleLike = async (postId: string) => {
    const post = posts.find((p) => p.id === postId);
    if (!post) return;

    const wasLiked = post.isLiked;
    const previousLikesCount = post.likesCount;

    // Optimistic update
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? {
              ...p,
              isLiked: !p.isLiked,
              likesCount: p.isLiked ? p.likesCount - 1 : p.likesCount + 1,
            }
          : p
      )
    );

    try {
      const res = await fetch(`/api/posts/${postId}/like`, { method: "POST" });
      if (!res.ok) {
        // Revert on error
        setPosts((prev) =>
          prev.map((p) =>
            p.id === postId
              ? { ...p, isLiked: wasLiked, likesCount: previousLikesCount }
              : p
          )
        );
      }
    } catch (error) {
      console.error("Failed to like post:", error);
      // Revert on error
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? { ...p, isLiked: wasLiked, likesCount: previousLikesCount }
            : p
        )
      );
    }
  };

  const toggleComments = async (postId: string) => {
    if (expandedComments.has(postId)) {
      setExpandedComments((prev) => {
        const next = new Set(prev);
        next.delete(postId);
        return next;
      });
      return;
    }

    setExpandedComments((prev) => new Set(prev).add(postId));
    setLoadingComments((prev) => new Set(prev).add(postId));

    try {
      const res = await fetch(`/api/posts/${postId}/comments`);
      if (res.ok) {
        const data = await res.json();
        setComments((prev) => ({ ...prev, [postId]: data.comments || [] }));
      }
    } catch (error) {
      console.error("Failed to fetch comments:", error);
    } finally {
      setLoadingComments((prev) => {
        const next = new Set(prev);
        next.delete(postId);
        return next;
      });
    }
  };

  const handleComment = async (postId: string) => {
    const content = newComment[postId]?.trim();
    if (!content) return;

    setPostingComment((prev) => new Set(prev).add(postId));

    try {
      const res = await fetch(`/api/posts/${postId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });

      if (res.ok) {
        const data = await res.json();
        setComments((prev) => ({
          ...prev,
          [postId]: [...(prev[postId] || []), data.comment],
        }));
        setNewComment((prev) => ({ ...prev, [postId]: "" }));
        setPosts((prev) =>
          prev.map((p) =>
            p.id === postId ? { ...p, commentsCount: p.commentsCount + 1 } : p
          )
        );
      }
    } catch (error) {
      console.error("Failed to post comment:", error);
    } finally {
      setPostingComment((prev) => {
        const next = new Set(prev);
        next.delete(postId);
        return next;
      });
    }
  };

  const handleCreatePost = async () => {
    if (!newPostContent.trim()) return;

    setPosting(true);
    try {
      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: newPostContent,
          type: newPostType,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setPosts((prev) => [data.post, ...prev]);
        setNewPostContent("");
        setNewPostType("general");
      }
    } catch (error) {
      console.error("Failed to create post:", error);
    } finally {
      setPosting(false);
    }
  };

  const searchUsers = async (query: string) => {
    if (query.length < 2) {
      setSearchResults([]);
      return;
    }

    setSearching(true);
    try {
      const res = await fetch(`/api/users/search?q=${encodeURIComponent(query)}`);
      if (res.ok) {
        const data = await res.json();
        setSearchResults(data.users || []);
      }
    } catch (error) {
      console.error("Failed to search users:", error);
    } finally {
      setSearching(false);
    }
  };

  const handleConnect = async (userId: string) => {
    try {
      const res = await fetch("/api/connections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ receiverId: userId }),
      });

      if (res.ok) {
        setSearchResults((prev) =>
          prev.map((u) =>
            u.id === userId ? { ...u, connectionStatus: "pending" } : u
          )
        );
        fetchConnections();
      }
    } catch (error) {
      console.error("Failed to connect:", error);
    }
  };

  const handleAcceptConnection = async (connectionId: string) => {
    try {
      const res = await fetch(`/api/connections/${connectionId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "accepted" }),
      });

      if (res.ok) {
        fetchConnections();
        fetchNewsfeed();
      }
    } catch (error) {
      console.error("Failed to accept connection:", error);
    }
  };

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  const getTypeLabel = (type: Post["type"]) => {
    switch (type) {
      case "job_trend":
        return "Job Trend";
      case "salary_trend":
        return "Salary Trend";
      case "market_trend":
        return "Market Trend";
      default:
        return "General";
    }
  };

  if (loading) {
    return (
      <div style={{ padding: "2rem", textAlign: "center" }}>
        <FaSpinner style={{ animation: "spin 1s linear infinite" }} />
        <style jsx>{`
          @keyframes spin {
            from {
              transform: rotate(0deg);
            }
            to {
              transform: rotate(360deg);
            }
          }
        `}</style>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: "800px", margin: "0 auto", padding: "1rem" }}>
      <div style={{ marginBottom: "2rem" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "1rem",
          }}
        >
          <h2 style={{ fontSize: "1.5rem", fontWeight: "bold", margin: 0 }}>
            Newsfeed
          </h2>
          <button
            onClick={() => setShowConnectModal(true)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
              padding: "0.5rem 1rem",
              background: "var(--color-primary)",
              color: "white",
              border: "none",
              borderRadius: "8px",
              cursor: "pointer",
            }}
          >
            <FaUserPlus /> Connect
          </button>
        </div>

        {/* Create Post */}
        <div
          style={{
            background: "white",
            borderRadius: "12px",
            padding: "1rem",
            marginBottom: "1rem",
            boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
          }}
        >
          <textarea
            value={newPostContent}
            onChange={(e) => setNewPostContent(e.target.value)}
            placeholder="Share job trends, salary insights, or market updates..."
            style={{
              width: "100%",
              minHeight: "100px",
              padding: "0.75rem",
              border: "1px solid #e2e8f0",
              borderRadius: "8px",
              fontSize: "0.95rem",
              fontFamily: "inherit",
              resize: "vertical",
              marginBottom: "0.75rem",
            }}
          />
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <select
              value={newPostType}
              onChange={(e) => setNewPostType(e.target.value as Post["type"])}
              style={{
                padding: "0.5rem",
                border: "1px solid #e2e8f0",
                borderRadius: "6px",
                fontSize: "0.9rem",
              }}
            >
              <option value="general">General</option>
              <option value="job_trend">Job Trend</option>
              <option value="salary_trend">Salary Trend</option>
              <option value="market_trend">Market Trend</option>
            </select>
            <button
              onClick={handleCreatePost}
              disabled={posting || !newPostContent.trim()}
              style={{
                padding: "0.5rem 1.5rem",
                background: posting
                  ? "#94a3b8"
                  : newPostContent.trim()
                  ? "var(--color-primary)"
                  : "#cbd5e1",
                color: "white",
                border: "none",
                borderRadius: "6px",
                cursor: posting || !newPostContent.trim() ? "not-allowed" : "pointer",
                fontSize: "0.9rem",
                fontWeight: "500",
              }}
            >
              {posting ? "Posting..." : "Post"}
            </button>
          </div>
        </div>
      </div>

      {/* Posts */}
      <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
        {posts.length === 0 ? (
          <div
            style={{
              textAlign: "center",
              padding: "3rem",
              color: "#64748b",
            }}
          >
            <p>No posts yet. Be the first to share!</p>
          </div>
        ) : (
          posts.map((post) => (
            <div
              key={post.id}
              style={{
                background: "white",
                borderRadius: "12px",
                padding: "1.5rem",
                boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
              }}
            >
              {/* Post Header */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.75rem",
                  marginBottom: "1rem",
                }}
              >
                <img
                  src={post.author.avatarUrl}
                  alt={post.author.name}
                  style={{
                    width: "48px",
                    height: "48px",
                    borderRadius: "50%",
                    objectFit: "cover",
                  }}
                />
                <div style={{ flex: 1 }}>
                  <div
                    style={{
                      fontWeight: "600",
                      fontSize: "0.95rem",
                    }}
                  >
                    {post.author.name}
                  </div>
                  {post.author.headline && (
                    <div
                      style={{
                        fontSize: "0.85rem",
                        color: "#64748b",
                      }}
                    >
                      {post.author.headline}
                    </div>
                  )}
                  <div
                    style={{
                      fontSize: "0.8rem",
                      color: "#94a3b8",
                      display: "flex",
                      alignItems: "center",
                      gap: "0.5rem",
                      marginTop: "0.25rem",
                    }}
                  >
                    <span>{formatTimeAgo(post.createdAt)}</span>
                    {post.type !== "general" && (
                      <>
                        <span>•</span>
                        <span
                          style={{
                            background: "#e0e7ff",
                            color: "#6366f1",
                            padding: "0.125rem 0.5rem",
                            borderRadius: "12px",
                            fontSize: "0.75rem",
                          }}
                        >
                          {getTypeLabel(post.type)}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Post Content */}
              <div
                style={{
                  marginBottom: "1rem",
                  whiteSpace: "pre-wrap",
                  lineHeight: "1.6",
                }}
              >
                {post.content}
              </div>

              {/* Link Preview */}
              {post.linkUrl && (
                <a
                  href={post.linkUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: "block",
                    border: "1px solid #e2e8f0",
                    borderRadius: "8px",
                    overflow: "hidden",
                    marginBottom: "1rem",
                    textDecoration: "none",
                    color: "inherit",
                  }}
                >
                  {post.linkImage && (
                    <img
                      src={post.linkImage}
                      alt={post.linkTitle || "Link preview"}
                      style={{
                        width: "100%",
                        height: "200px",
                        objectFit: "cover",
                      }}
                    />
                  )}
                  <div style={{ padding: "1rem" }}>
                    {post.linkTitle && (
                      <div
                        style={{
                          fontWeight: "600",
                          marginBottom: "0.5rem",
                          color: "#0f172a",
                        }}
                      >
                        {post.linkTitle}
                      </div>
                    )}
                    {post.linkDescription && (
                      <div
                        style={{
                          fontSize: "0.9rem",
                          color: "#64748b",
                          marginBottom: "0.5rem",
                        }}
                      >
                        {post.linkDescription}
                      </div>
                    )}
                    <div
                      style={{
                        fontSize: "0.8rem",
                        color: "#94a3b8",
                      }}
                    >
                      {new URL(post.linkUrl).hostname}
                    </div>
                  </div>
                </a>
              )}

              {/* Post Image */}
              {post.imageUrl && (
                <img
                  src={post.imageUrl}
                  alt="Post"
                  style={{
                    width: "100%",
                    borderRadius: "8px",
                    marginBottom: "1rem",
                  }}
                />
              )}

              {/* Post Actions */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "1.5rem",
                  paddingTop: "1rem",
                  borderTop: "1px solid #e2e8f0",
                }}
              >
                <button
                  onClick={() => handleLike(post.id)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.5rem",
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    color: post.isLiked ? "#ef4444" : "#64748b",
                    fontSize: "0.9rem",
                  }}
                >
                  {post.isLiked ? <FaHeart /> : <FaRegHeart />}
                  <span>{post.likesCount}</span>
                </button>
                <button
                  onClick={() => toggleComments(post.id)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.5rem",
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    color: "#64748b",
                    fontSize: "0.9rem",
                  }}
                >
                  <FaComment />
                  <span>{post.commentsCount}</span>
                </button>
              </div>

              {/* Comments Section */}
              {expandedComments.has(post.id) && (
                <div
                  style={{
                    marginTop: "1rem",
                    paddingTop: "1rem",
                    borderTop: "1px solid #e2e8f0",
                  }}
                >
                  {loadingComments.has(post.id) ? (
                    <div style={{ textAlign: "center", padding: "1rem" }}>
                      <FaSpinner
                        style={{
                          animation: "spin 1s linear infinite",
                          color: "#64748b",
                        }}
                      />
                    </div>
                  ) : (
                    <>
                      {(comments[post.id] || []).map((comment) => (
                        <div
                          key={comment.id}
                          style={{
                            display: "flex",
                            gap: "0.75rem",
                            marginBottom: "1rem",
                          }}
                        >
                          <img
                            src={comment.author.avatarUrl}
                            alt={comment.author.name}
                            style={{
                              width: "32px",
                              height: "32px",
                              borderRadius: "50%",
                              objectFit: "cover",
                            }}
                          />
                          <div style={{ flex: 1 }}>
                            <div
                              style={{
                                background: "#f1f5f9",
                                padding: "0.75rem",
                                borderRadius: "8px",
                              }}
                            >
                              <div
                                style={{
                                  fontWeight: "600",
                                  fontSize: "0.85rem",
                                  marginBottom: "0.25rem",
                                }}
                              >
                                {comment.author.name}
                              </div>
                              <div
                                style={{
                                  fontSize: "0.9rem",
                                  whiteSpace: "pre-wrap",
                                }}
                              >
                                {comment.content}
                              </div>
                            </div>
                            <div
                              style={{
                                fontSize: "0.75rem",
                                color: "#94a3b8",
                                marginTop: "0.25rem",
                                marginLeft: "0.75rem",
                              }}
                            >
                              {formatTimeAgo(comment.createdAt)}
                            </div>
                          </div>
                        </div>
                      ))}

                      {/* Add Comment */}
                      <div style={{ display: "flex", gap: "0.5rem" }}>
                        <textarea
                          ref={(el) => {
                            commentInputRefs.current[post.id] = el;
                          }}
                          value={newComment[post.id] || ""}
                          onChange={(e) =>
                            setNewComment((prev) => ({
                              ...prev,
                              [post.id]: e.target.value,
                            }))
                          }
                          placeholder="Write a comment..."
                          style={{
                            flex: 1,
                            minHeight: "60px",
                            padding: "0.75rem",
                            border: "1px solid #e2e8f0",
                            borderRadius: "8px",
                            fontSize: "0.9rem",
                            fontFamily: "inherit",
                            resize: "vertical",
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" && e.ctrlKey) {
                              handleComment(post.id);
                            }
                          }}
                        />
                        <button
                          onClick={() => handleComment(post.id)}
                          disabled={postingComment.has(post.id) || !newComment[post.id]?.trim()}
                          style={{
                            padding: "0.5rem 1rem",
                            background:
                              postingComment.has(post.id) || !newComment[post.id]?.trim()
                                ? "#cbd5e1"
                                : "var(--color-primary)",
                            color: "white",
                            border: "none",
                            borderRadius: "6px",
                            cursor:
                              postingComment.has(post.id) || !newComment[post.id]?.trim()
                                ? "not-allowed"
                                : "pointer",
                            alignSelf: "flex-end",
                          }}
                        >
                          {postingComment.has(post.id) ? "..." : "Post"}
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Connect Modal */}
      {showConnectModal && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(0,0,0,0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
          }}
          onClick={() => setShowConnectModal(false)}
        >
          <div
            style={{
              background: "white",
              borderRadius: "12px",
              padding: "1.5rem",
              maxWidth: "500px",
              width: "90%",
              maxHeight: "80vh",
              overflow: "auto",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "1rem",
              }}
            >
              <h3 style={{ margin: 0, fontSize: "1.25rem", fontWeight: "bold" }}>
                Connect with People
              </h3>
              <button
                onClick={() => setShowConnectModal(false)}
                style={{
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  fontSize: "1.25rem",
                  color: "#64748b",
                }}
              >
                <FaTimes />
              </button>
            </div>

            {/* Search */}
            <div style={{ marginBottom: "1rem", position: "relative" }}>
              <FaSearch
                style={{
                  position: "absolute",
                  left: "0.75rem",
                  top: "50%",
                  transform: "translateY(-50%)",
                  color: "#94a3b8",
                }}
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  searchUsers(e.target.value);
                }}
                placeholder="Search by name, email, or location..."
                style={{
                  width: "100%",
                  padding: "0.75rem 0.75rem 0.75rem 2.5rem",
                  border: "1px solid #e2e8f0",
                  borderRadius: "8px",
                  fontSize: "0.9rem",
                }}
              />
              {searchQuery && (
                <button
                  onClick={() => {
                    setSearchQuery("");
                    setSearchResults([]);
                  }}
                  style={{
                    position: "absolute",
                    right: "0.75rem",
                    top: "50%",
                    transform: "translateY(-50%)",
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    color: "#94a3b8",
                  }}
                >
                  <FaTimesCircle />
                </button>
              )}
            </div>

            {/* Search Results */}
            {searching && (
              <div style={{ textAlign: "center", padding: "2rem" }}>
                <FaSpinner
                  style={{
                    animation: "spin 1s linear infinite",
                    color: "#64748b",
                  }}
                />
              </div>
            )}

            {!searching && searchResults.length > 0 && (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                {searchResults.map((user) => (
                  <div
                    key={user.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "0.75rem",
                      padding: "0.75rem",
                      border: "1px solid #e2e8f0",
                      borderRadius: "8px",
                    }}
                  >
                    <img
                      src={user.avatarUrl}
                      alt={user.name}
                      style={{
                        width: "48px",
                        height: "48px",
                        borderRadius: "50%",
                        objectFit: "cover",
                      }}
                    />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: "600", fontSize: "0.95rem" }}>
                        {user.name}
                      </div>
                      {user.headline && (
                        <div
                          style={{
                            fontSize: "0.85rem",
                            color: "#64748b",
                          }}
                        >
                          {user.headline}
                        </div>
                      )}
                      {user.location && (
                        <div
                          style={{
                            fontSize: "0.8rem",
                            color: "#94a3b8",
                          }}
                        >
                          {user.location}
                        </div>
                      )}
                    </div>
                    {user.connectionStatus === "accepted" ? (
                      <span
                        style={{
                          padding: "0.25rem 0.75rem",
                          background: "#dcfce7",
                          color: "#166534",
                          borderRadius: "12px",
                          fontSize: "0.8rem",
                        }}
                      >
                        Connected
                      </span>
                    ) : user.connectionStatus === "pending" ? (
                      <span
                        style={{
                          padding: "0.25rem 0.75rem",
                          background: "#fef3c7",
                          color: "#92400e",
                          borderRadius: "12px",
                          fontSize: "0.8rem",
                        }}
                      >
                        Pending
                      </span>
                    ) : (
                      <button
                        onClick={() => handleConnect(user.id)}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "0.5rem",
                          padding: "0.5rem 1rem",
                          background: "var(--color-primary)",
                          color: "white",
                          border: "none",
                          borderRadius: "6px",
                          cursor: "pointer",
                          fontSize: "0.85rem",
                        }}
                      >
                        <FaUserPlus /> Connect
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            {!searching && searchQuery.length >= 2 && searchResults.length === 0 && (
              <div
                style={{
                  textAlign: "center",
                  padding: "2rem",
                  color: "#64748b",
                }}
              >
                No users found
              </div>
            )}

            {/* Pending Connections */}
            {!searchQuery && (
              <>
                <h4
                  style={{
                    marginTop: "1.5rem",
                    marginBottom: "0.75rem",
                    fontSize: "1rem",
                    fontWeight: "600",
                  }}
                >
                  Pending Requests
                </h4>
                {loadingConnections ? (
                  <div style={{ textAlign: "center", padding: "1rem" }}>
                    <FaSpinner
                      style={{
                        animation: "spin 1s linear infinite",
                        color: "#64748b",
                      }}
                    />
                  </div>
                ) : connections.length === 0 ? (
                  <div
                    style={{
                      textAlign: "center",
                      padding: "1rem",
                      color: "#64748b",
                    }}
                  >
                    No connections yet
                  </div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                    {connections.map((user) => (
                      <div
                        key={user.id}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "0.75rem",
                          padding: "0.75rem",
                          border: "1px solid #e2e8f0",
                          borderRadius: "8px",
                        }}
                      >
                        <img
                          src={user.avatarUrl}
                          alt={user.name}
                          style={{
                            width: "48px",
                            height: "48px",
                            borderRadius: "50%",
                            objectFit: "cover",
                          }}
                        />
                        <div style={{ flex: 1 }}>
                          <div style={{ fontWeight: "600", fontSize: "0.95rem" }}>
                            {user.name}
                          </div>
                          {user.headline && (
                            <div
                              style={{
                                fontSize: "0.85rem",
                                color: "#64748b",
                              }}
                            >
                              {user.headline}
                            </div>
                          )}
                        </div>
                        <span
                          style={{
                            padding: "0.25rem 0.75rem",
                            background: "#dcfce7",
                            color: "#166534",
                            borderRadius: "12px",
                            fontSize: "0.8rem",
                          }}
                        >
                          Connected
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      <style jsx>{`
        @keyframes spin {
          from {
            transform: rotate(0deg);
          }
          to {
            transform: rotate(360deg);
          }
        }
      `}</style>
    </div>
  );
}

