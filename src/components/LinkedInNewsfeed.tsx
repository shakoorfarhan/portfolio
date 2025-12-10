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
  FaEllipsisH,
  FaThumbsUp,
  FaImage,
  FaLink,
  FaCopy,
  FaUsers,
  FaUserCheck,
} from "react-icons/fa";
import styles from "../styles/Newsfeed.module.css";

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

interface Connection {
  id: string;
  status: "pending" | "accepted" | "rejected";
  user: {
    id: string;
    name: string;
    email: string;
    avatarUrl: string;
    headline: string | null;
    location: string | null;
  };
  isRequester: boolean;
  createdAt: string;
}

export default function LinkedInNewsfeed() {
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
  const [pendingConnections, setPendingConnections] = useState<Connection[]>([]);
  const [showShareModal, setShowShareModal] = useState(false);
  const [sharePostId, setSharePostId] = useState<string | null>(null);
  const [shareUrl, setShareUrl] = useState("");
  const [sharing, setSharing] = useState(false);
  const commentInputRefs = useRef<Record<string, HTMLTextAreaElement | null>>({});

  useEffect(() => {
    fetchNewsfeed();
    fetchConnections();
    fetchPendingConnections();
  }, []);

  const fetchNewsfeed = async () => {
    try {
      const res = await fetch("/api/newsfeed");
      if (res.ok) {
        const data = await res.json();
        setPosts(data.posts || []);
      } else {
        // If tables don't exist, just show empty feed
        console.warn("Newsfeed not available - tables may not be set up");
        setPosts([]);
      }
    } catch (error) {
      console.error("Failed to fetch newsfeed:", error);
      setPosts([]);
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
        const formattedConnections = (data.connections || []).map((conn: Connection) => ({
          id: conn.user.id,
          name: conn.user.name,
          email: conn.user.email,
          avatarUrl: conn.user.avatarUrl,
          headline: conn.user.headline,
          location: conn.user.location,
          connectionStatus: "accepted" as const,
        }));
        setConnections(formattedConnections);
      } else {
        console.warn("Connections not available - tables may not be set up");
        setConnections([]);
      }
    } catch (error) {
      console.error("Failed to fetch connections:", error);
      setConnections([]);
    } finally {
      setLoadingConnections(false);
    }
  };

  const fetchPendingConnections = async () => {
    try {
      const res = await fetch("/api/connections?status=pending");
      if (res.ok) {
        const data = await res.json();
        // Only show connections where current user is the receiver
        const pending = (data.connections || []).filter(
          (conn: Connection) => !conn.isRequester
        );
        setPendingConnections(pending);
      }
    } catch (error) {
      console.error("Failed to fetch pending connections:", error);
    }
  };

  const handleLike = async (postId: string) => {
    const post = posts.find((p) => p.id === postId);
    if (!post) return;

    const wasLiked = post.isLiked;
    const previousLikesCount = post.likesCount;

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
      } else {
        let errorMessage = "Failed to create post";
        try {
          const errorData = await res.json();
          errorMessage = errorData.error || errorData.message || errorMessage;
          if (errorData.details) {
            errorMessage += `: ${JSON.stringify(errorData.details)}`;
          }
        } catch {
          errorMessage = `Failed to create post (Status: ${res.status}). Please run database migrations: npx prisma migrate dev`;
        }
        console.error("Failed to create post:", errorMessage);
        alert(errorMessage);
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
        fetchPendingConnections();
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
        fetchPendingConnections();
        fetchNewsfeed();
      }
    } catch (error) {
      console.error("Failed to accept connection:", error);
    }
  };

  const handleRejectConnection = async (connectionId: string) => {
    try {
      const res = await fetch(`/api/connections/${connectionId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "rejected" }),
      });

      if (res.ok) {
        fetchPendingConnections();
      }
    } catch (error) {
      console.error("Failed to reject connection:", error);
    }
  };

  const handleShare = async (postId: string) => {
    setSharePostId(postId);
    setShowShareModal(true);
    
    try {
      const res = await fetch(`/api/posts/${postId}/share`);
      if (res.ok) {
        const data = await res.json();
        setShareUrl(data.shareUrl || "");
      }
    } catch (error) {
      console.error("Failed to get share URL:", error);
    }
  };

  const copyShareUrl = async () => {
    if (shareUrl) {
      try {
        await navigator.clipboard.writeText(shareUrl);
        alert("Link copied to clipboard!");
      } catch (error) {
        console.error("Failed to copy:", error);
      }
    }
  };

  const sharePost = async () => {
    if (!sharePostId) return;
    
    setSharing(true);
    try {
      const res = await fetch(`/api/posts/${sharePostId}/share`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });

      if (res.ok) {
        const data = await res.json();
        setPosts((prev) => [data.post, ...prev]);
        setShowShareModal(false);
        setSharePostId(null);
        setShareUrl("");
      }
    } catch (error) {
      console.error("Failed to share post:", error);
    } finally {
      setSharing(false);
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
    if (diffMins < 60) return `${diffMins}m`;
    if (diffHours < 24) return `${diffHours}h`;
    if (diffDays < 7) return `${diffDays}d`;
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
      <div className={styles.newsfeedLoading}>
        <FaSpinner className={styles.spinner} />
      </div>
    );
  }

  return (
    <div className={styles.newsfeedContainer}>
      {/* Newsfeed */}
      <div className={styles.newsfeedContent}>
        <div className={styles.newsfeedHeader}>
          <h2 className={styles.newsfeedTitle}>Newsfeed</h2>
          <button
            onClick={() => setShowConnectModal(true)}
            className={styles.connectHeaderButton}
          >
            <FaUserPlus /> Connect
          </button>
        </div>

        {/* Create Post Card */}
        <div className={styles.createPostCard}>
            <div className={styles.createPostHeader}>
              <div className={styles.createPostInput}>
                <textarea
                  value={newPostContent}
                  onChange={(e) => setNewPostContent(e.target.value)}
                  placeholder="Share job trends, salary insights, or market updates..."
                  className={styles.postTextarea}
                  rows={3}
                />
              </div>
            </div>
            <div className={styles.createPostActions}>
              <div className={styles.postTypeSelector}>
                <select
                  value={newPostType}
                  onChange={(e) => setNewPostType(e.target.value as Post["type"])}
                  className={styles.typeSelect}
                >
                  <option value="general">General</option>
                  <option value="job_trend">Job Trend</option>
                  <option value="salary_trend">Salary Trend</option>
                  <option value="market_trend">Market Trend</option>
                </select>
              </div>
              <button
                onClick={handleCreatePost}
                disabled={posting || !newPostContent.trim()}
                className={`${styles.postButton} ${posting || !newPostContent.trim() ? styles.postButtonDisabled : ""}`}
              >
                {posting ? "Posting..." : "Post"}
              </button>
            </div>
          </div>

        {/* Posts Feed - Scrollable */}
        <div className={styles.postsFeed}>
        {posts.length === 0 ? (
          <div className={styles.emptyState}>
            <p>No posts yet. Be the first to share!</p>
          </div>
        ) : (
          posts.map((post) => (
            <div key={post.id} className={styles.postCard}>
              {/* Post Header */}
              <div className={styles.postHeader}>
                <div className={styles.postAuthor}>
                  <img
                    src={post.author.avatarUrl}
                    alt={post.author.name}
                    className={styles.authorAvatar}
                  />
                  <div className={styles.authorInfo}>
                    <div className={styles.authorName}>{post.author.name}</div>
                    {post.author.headline && (
                      <div className={styles.authorHeadline}>{post.author.headline}</div>
                    )}
                    <div className={styles.postMeta}>
                      <span>{formatTimeAgo(post.createdAt)}</span>
                      {post.type !== "general" && (
                        <>
                          <span className={styles.metaSeparator}>•</span>
                          <span className={styles.postTypeBadge}>{getTypeLabel(post.type)}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
                <button className={styles.postMenuButton}>
                  <FaEllipsisH />
                </button>
              </div>

              {/* Post Content */}
              <div className={styles.postContent}>
                <p className={styles.postText}>{post.content}</p>
              </div>

              {/* Link Preview */}
              {post.linkUrl && (
                <a
                  href={post.linkUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.linkPreview}
                >
                  {post.linkImage && (
                    <div className={styles.linkPreviewImage}>
                      <img src={post.linkImage} alt={post.linkTitle || "Link preview"} />
                    </div>
                  )}
                  <div className={styles.linkPreviewContent}>
                    {post.linkTitle && (
                      <div className={styles.linkPreviewTitle}>{post.linkTitle}</div>
                    )}
                    {post.linkDescription && (
                      <div className={styles.linkPreviewDescription}>{post.linkDescription}</div>
                    )}
                    <div className={styles.linkPreviewDomain}>
                      {new URL(post.linkUrl).hostname}
                    </div>
                  </div>
                </a>
              )}

              {/* Post Image */}
              {post.imageUrl && (
                <div className={styles.postImageContainer}>
                  <img src={post.imageUrl} alt="Post" className={styles.postImage} />
                </div>
              )}

              {/* Post Stats */}
              {(post.likesCount > 0 || post.commentsCount > 0) && (
                <div className={styles.postStats}>
                  {post.likesCount > 0 && (
                    <span className={styles.statItem}>
                      <FaThumbsUp /> {post.likesCount}
                    </span>
                  )}
                  {post.commentsCount > 0 && (
                    <span className={styles.statItem}>
                      {post.commentsCount} comment{post.commentsCount !== 1 ? "s" : ""}
                    </span>
                  )}
                </div>
              )}

              {/* Post Actions */}
              <div className={styles.postActions}>
                <button
                  onClick={() => handleLike(post.id)}
                  className={`${styles.actionButton} ${post.isLiked ? styles.actionButtonActive : ""}`}
                >
                  {post.isLiked ? <FaHeart /> : <FaRegHeart />}
                  <span>Like</span>
                </button>
                <button
                  onClick={() => toggleComments(post.id)}
                  className={styles.actionButton}
                >
                  <FaComment />
                  <span>Comment</span>
                </button>
                <button
                  onClick={() => handleShare(post.id)}
                  className={styles.actionButton}
                >
                  <FaShare />
                  <span>Share</span>
                </button>
              </div>

              {/* Comments Section */}
              {expandedComments.has(post.id) && (
                <div className={styles.commentsSection}>
                  {loadingComments.has(post.id) ? (
                    <div className={styles.commentsLoading}>
                      <FaSpinner className={styles.spinner} />
                    </div>
                  ) : (
                    <>
                      <div className={styles.commentsList}>
                        {(comments[post.id] || []).map((comment) => (
                          <div key={comment.id} className={styles.comment}>
                            <img
                              src={comment.author.avatarUrl}
                              alt={comment.author.name}
                              className={styles.commentAvatar}
                            />
                            <div className={styles.commentContent}>
                              <div className={styles.commentBubble}>
                                <div className={styles.commentAuthor}>{comment.author.name}</div>
                                <div className={styles.commentText}>{comment.content}</div>
                              </div>
                              <div className={styles.commentActions}>
                                <button className={styles.commentAction}>Like</button>
                                <span className={styles.commentTime}>
                                  {formatTimeAgo(comment.createdAt)}
                                </span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Add Comment */}
                      <div className={styles.addComment}>
                        <img
                          src="/profile.png"
                          alt="You"
                          className={styles.commentInputAvatar}
                        />
                        <div className={styles.commentInputWrapper}>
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
                            placeholder="Add a comment..."
                            className={styles.commentInput}
                            rows={1}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" && e.ctrlKey) {
                                handleComment(post.id);
                              }
                            }}
                          />
                          <button
                            onClick={() => handleComment(post.id)}
                            disabled={postingComment.has(post.id) || !newComment[post.id]?.trim()}
                            className={`${styles.commentSubmit} ${
                              postingComment.has(post.id) || !newComment[post.id]?.trim()
                                ? styles.commentSubmitDisabled
                                : ""
                            }`}
                          >
                            {postingComment.has(post.id) ? "..." : "Post"}
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          ))
        )}
        </div>
      </div>

      {/* Connect Modal - LinkedIn Style */}
      {showConnectModal && (
        <div className={styles.modalOverlay} onClick={() => setShowConnectModal(false)}>
          <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3>Connect with People</h3>
              <button
                onClick={() => setShowConnectModal(false)}
                className={styles.modalClose}
              >
                <FaTimes />
              </button>
            </div>

            <div className={styles.searchContainer}>
              <FaSearch className={styles.searchIcon} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  searchUsers(e.target.value);
                }}
                placeholder="Search by name, email, or location..."
                className={styles.searchInput}
              />
              {searchQuery && (
                <button
                  onClick={() => {
                    setSearchQuery("");
                    setSearchResults([]);
                  }}
                  className={styles.searchClear}
                >
                  <FaTimesCircle />
                </button>
              )}
            </div>

            {searching && (
              <div className={styles.searchLoading}>
                <FaSpinner className={styles.spinner} />
              </div>
            )}

            {!searching && searchResults.length > 0 && (
              <div className={styles.searchResults}>
                {searchResults.map((user) => (
                  <div key={user.id} className={styles.userCard}>
                    <img
                      src={user.avatarUrl}
                      alt={user.name}
                      className={styles.userAvatar}
                    />
                    <div className={styles.userInfo}>
                      <div className={styles.userName}>{user.name}</div>
                      {user.headline && (
                        <div className={styles.userHeadline}>{user.headline}</div>
                      )}
                      {user.location && (
                        <div className={styles.userLocation}>{user.location}</div>
                      )}
                    </div>
                    {user.connectionStatus === "accepted" ? (
                      <span className={styles.connectionBadge}>Connected</span>
                    ) : user.connectionStatus === "pending" ? (
                      <span className={styles.connectionBadgePending}>Pending</span>
                    ) : (
                      <button
                        onClick={() => handleConnect(user.id)}
                        className={styles.connectButton}
                      >
                        <FaUserPlus /> Connect
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            {!searching && searchQuery.length >= 2 && searchResults.length === 0 && (
              <div className={styles.emptySearch}>
                <p>No users found</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Share Modal */}
      {showShareModal && (
        <div className={styles.modalOverlay} onClick={() => setShowShareModal(false)}>
          <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3>Share Post</h3>
              <button
                onClick={() => setShowShareModal(false)}
                className={styles.modalClose}
              >
                <FaTimes />
              </button>
            </div>
            <div className={styles.shareModalBody}>
              <div className={styles.shareOptions}>
                <button
                  onClick={sharePost}
                  disabled={sharing}
                  className={styles.shareOptionButton}
                >
                  <FaShare />
                  <span>{sharing ? "Sharing..." : "Share to your feed"}</span>
                </button>
                <div className={styles.shareUrlSection}>
                  <label>Or copy link:</label>
                  <div className={styles.shareUrlInput}>
                    <input
                      type="text"
                      value={shareUrl}
                      readOnly
                      className={styles.shareUrlText}
                    />
                    <button
                      onClick={copyShareUrl}
                      className={styles.copyButton}
                      title="Copy link"
                    >
                      <FaCopy />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

