import React, { useState, useEffect, useMemo, useRef } from "react";
import { useLocation } from "react-router-dom";
import { useToast } from "../../context/ToastContext";
import {
  toggleSavedPost,
  isPostSaved,
  getLoggedUser,
  getRegistryUsers,
  getAvatarUrlForAuthor,
  getCanonicalAccountKey,
} from "../../utils/userProfile";
import { isSameConnectionKey } from "../../utils/socialConnections";
import { canViewerSeePost } from "../../utils/postVisibility";
import { compressImageToJpeg } from "../../utils/imageCompression";
import UserAvatar from "./UserAvatar";
import {
  Trash2,
  X,
  Heart,
  MessageCircle,
  Image as ImageIcon,
  Send,
  Pencil,
  Share2,
  MoreHorizontal,
  Reply,
  Bookmark,
  Globe,
  Users,
} from "lucide-react";
import { loadSeedPosts } from "../../utils/feedSeed";
import { scheduleAppStatePush } from "../../services/appDataSync";
import {
  isRestApiEnabled,
  schedulePostsRestSync,
  scheduleStoriesRestSync,
  apiLikePost,
  apiUpdatePost,
  apiDeletePost,
  apiSetPostVisibility,
  apiAddComment,
  apiDeleteComment,
  apiAddReply,
  apiDeleteReply,
} from "../../services/backendApi";
import type {
  FeedPost,
  FeedComment,
  FeedCommentOrReply,
  StoryItem,
  RegistryUser,
  PostVisibility,
} from "../../types";

const FEED_PAGE_SIZE = 10;
const FEED_INITIAL_VISIBLE = 10;
const LOAD_MORE_DELAY_MS = 2000;

function normalizeComment(c: FeedComment): FeedComment {
  return {
    ...c,
    replies: Array.isArray(c.replies) ? c.replies : [],
    authorKey: c.authorKey || undefined,
  };
}

function normalizePost(p: FeedPost): FeedPost {
  const vis: PostVisibility =
    p.visibility === "friends" ? "friends" : "public";
  return {
    ...p,
    visibility: vis,
    comments: (p.comments || []).map(normalizeComment),
    likes: Array.isArray(p.likes) ? p.likes : [],
  };
}

function getInitialFeed(): { posts: FeedPost[]; visible: number } {
  const raw = loadSeedPosts() as FeedPost[];
  const list = raw.map(normalizePost);
  return {
    posts: list,
    visible: Math.min(FEED_INITIAL_VISIBLE, list.length),
  };
}

const Home = () => {
  const [feedBootstrap] = useState(() => getInitialFeed());
  const { toast, confirmToast } = useToast();
  const location = useLocation();
  const [user, setUser] = useState<RegistryUser>(
    () => getLoggedUser() || {},
  );

  useEffect(() => {
    setUser(getLoggedUser() || {});
  }, [location.pathname, location.key]);

  const userKey = getCanonicalAccountKey(user) || "";
  const displayName = user.userName || "You";
  const profileAvatarUrl = user.avatarUrl || "";

  const registryUsers = getRegistryUsers();

  const [posts, setPosts] = useState<FeedPost[]>(feedBootstrap.posts);
  const [visibleCount, setVisibleCount] = useState(feedBootstrap.visible);
  const loadMoreSentinelRef = useRef<HTMLDivElement | null>(null);
  const loadMoreInProgressRef = useRef(false);
  const loadMoreTimeoutRef = useRef<number | null>(null);
  const [feedLoading, setFeedLoading] = useState(false);
  const [connTick, setConnTick] = useState(0);
  const [postAudience, setPostAudience] = useState<PostVisibility>("public");

  useEffect(() => {
    const onConn = () => setConnTick((t) => t + 1);
    window.addEventListener("pixora-connections-changed", onConn);
    return () => window.removeEventListener("pixora-connections-changed", onConn);
  }, []);

  useEffect(() => {
    const onRemote = () => {
      const next = getInitialFeed();
      setPosts(next.posts);
      setVisibleCount((c) => Math.min(c, next.posts.length));
      try {
        const raw = localStorage.getItem("stories");
        const p = raw ? JSON.parse(raw) : [];
        setStories(Array.isArray(p) ? p : []);
      } catch {
        setStories([]);
      }
    };
    window.addEventListener("pixora-remote-synced", onRemote);
    return () =>
      window.removeEventListener("pixora-remote-synced", onRemote);
  }, []);

  const feedPosts = useMemo(() => {
    void connTick;
    return posts.filter((p) => canViewerSeePost(p, userKey));
  }, [posts, userKey, connTick]);

  const visiblePosts = useMemo(
    () => feedPosts.slice(0, visibleCount),
    [feedPosts, visibleCount],
  );

  useEffect(() => {
    setVisibleCount((c) => Math.min(c, feedPosts.length));
  }, [feedPosts.length]);

  useEffect(() => {
    const node = loadMoreSentinelRef.current;
    if (!node || visibleCount >= feedPosts.length) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (!entry?.isIntersecting || loadMoreInProgressRef.current) return;

        loadMoreInProgressRef.current = true;
        setFeedLoading(true);

        loadMoreTimeoutRef.current = window.setTimeout(() => {
          setVisibleCount((c) => Math.min(c + FEED_PAGE_SIZE, feedPosts.length));
          setFeedLoading(false);
          loadMoreInProgressRef.current = false;
          loadMoreTimeoutRef.current = null;
        }, LOAD_MORE_DELAY_MS);
      },
      { root: null, rootMargin: "320px", threshold: 0 },
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
      if (loadMoreTimeoutRef.current != null) {
        window.clearTimeout(loadMoreTimeoutRef.current);
        loadMoreTimeoutRef.current = null;
        setFeedLoading(false);
      }
      loadMoreInProgressRef.current = false;
    };
  }, [visibleCount, feedPosts.length]);

  const [stories, setStories] = useState<StoryItem[]>(() => {
    try {
      const raw = localStorage.getItem("stories");
      const p = raw ? JSON.parse(raw) : [];
      return Array.isArray(p) ? p : [];
    } catch {
      return [];
    }
  });

  const [text, setText] = useState("");
  const [commentText, setCommentText] = useState("");
  const [replyDraft, setReplyDraft] = useState("");
  const [preview, setPreview] = useState<string | null>(null);
  const [viewStory, setViewStory] = useState<StoryItem | null>(null);
  const [activeCommentId, setActiveCommentId] = useState<
    string | number | null
  >(null);
  const [editingPostId, setEditingPostId] = useState<string | number | null>(
    null,
  );
  const [editText, setEditText] = useState("");
  const [postMenuOpen, setPostMenuOpen] = useState<string | number | null>(
    null,
  );
  const [replyingTo, setReplyingTo] = useState<{
    postId: string | number;
    commentId: string | number;
  } | null>(null);
  const [savedTick, setSavedTick] = useState(0);

  const persist = (next: FeedPost[]) => {
    setPosts(next);
    localStorage.setItem("posts", JSON.stringify(next));
    if (isRestApiEnabled()) {
      schedulePostsRestSync(next);
    } else {
      scheduleAppStatePush();
    }
  };

  const applyPostsFromApi = (next: FeedPost[]) => {
    const normalized = next.map(normalizePost);
    setPosts(normalized);
    localStorage.setItem("posts", JSON.stringify(normalized));
  };

  const isOwnPost = (post: FeedPost) =>
    isSameConnectionKey(post.email, userKey);

  const canDeleteComment = (c: FeedCommentOrReply, post: FeedPost) => {
    if (isOwnPost(post)) return true;
    if (c.authorKey && userKey) return c.authorKey === userKey;
    return c.userName === displayName;
  };


  const handlePost = () => {
    if (!text.trim() && !preview) return;
    const newPost: FeedPost = {
      id: Date.now(),
      userName: displayName,
      email: userKey,
      text,
      image: preview ?? undefined,
      likes: [],
      comments: [],
      visibility: postAudience === "friends" ? "friends" : "public",
    };
    const next = [newPost, ...posts];
    persist(next);
    setVisibleCount((c) => c + 1);
    setText("");
    setPreview(null);
    setPostAudience("public");
  };

  const handleUpdatePost = async (postId) => {
    const t = editText.trim();
    if (!t) return;
    if (isRestApiEnabled()) {
      try {
        const next = await apiUpdatePost(postId, t);
        applyPostsFromApi(next);
      } catch (err) {
        toast(err instanceof Error ? err.message : "Could not update post.", "error");
        return;
      }
    } else {
      persist(
        posts.map((p) =>
          p.id === postId ? { ...p, text: t } : p,
        ),
      );
    }
    setEditingPostId(null);
    setEditText("");
    setPostMenuOpen(null);
  };

  const startEdit = (post) => {
    setEditingPostId(post.id);
    setEditText(post.text || "");
    setPostMenuOpen(null);
  };

  const handleDeletePost = (postId) => {
    confirmToast("Are you sure you want to delete this post?", () => {
      if (isRestApiEnabled()) {
        void (async () => {
          try {
            const next = await apiDeletePost(postId);
            applyPostsFromApi(next);
            setPostMenuOpen(null);
            toast("Post deleted successfully", "success");
          } catch (err) {
            toast(err instanceof Error ? err.message : "Could not delete post.", "error");
          }
        })();
      } else {
        persist(posts.filter((p) => p.id !== postId));
        setPostMenuOpen(null);
        toast("Post deleted successfully", "success");
      }
    });
  };

  const setPostVisibility = async (postId, visibility) => {
    const nextVis = visibility === "friends" ? "friends" : "public";
    if (isRestApiEnabled()) {
      try {
        const next = await apiSetPostVisibility(postId, nextVis);
        applyPostsFromApi(next);
      } catch (err) {
        toast(
          err instanceof Error
            ? err.message
            : "Could not update post visibility.",
          "error",
        );
        return;
      }
    } else {
      persist(
        posts.map((p) =>
          p.id === postId ? { ...p, visibility: nextVis } : p,
        ),
      );
    }
    setPostMenuOpen(null);
    toast(
      nextVis === "friends"
        ? "Only mutual friends can see this post."
        : "Everyone can see this post.",
      "success",
    );
  };

  const handleLike = async (postId) => {
    if (isRestApiEnabled()) {
      try {
        const next = await apiLikePost(postId);
        applyPostsFromApi(next);
      } catch (err) {
        toast(err instanceof Error ? err.message : "Could not like post.", "error");
      }
      return;
    }
    persist(
      posts.map((p) => {
        if (p.id !== postId) return p;
        const hasLiked = p.likes.includes(userKey);
        return {
          ...p,
          likes: hasLiked
            ? p.likes.filter((e) => e !== userKey)
            : [...p.likes, userKey],
        };
      }),
    );
  };

  const handleComment = async (postId) => {
    if (!commentText.trim()) return;
    const textValue = commentText.trim();
    if (isRestApiEnabled()) {
      try {
        const next = await apiAddComment(postId, textValue);
        applyPostsFromApi(next);
        setCommentText("");
        setActiveCommentId(null);
      } catch (err) {
        toast(err instanceof Error ? err.message : "Could not add comment.", "error");
      }
      return;
    }
    const newComment = {
      id: Date.now(),
      userName: displayName,
      authorKey: userKey,
      text: textValue,
      replies: [],
    };
    persist(
      posts.map((p) =>
        p.id === postId
          ? { ...p, comments: [...(p.comments || []), newComment] }
          : p,
      ),
    );
    setCommentText("");
    setActiveCommentId(null);
  };

  const handleReply = async (postId, commentId) => {
    if (!replyDraft.trim()) return;
    const textValue = replyDraft.trim();
    if (isRestApiEnabled()) {
      try {
        const next = await apiAddReply(postId, commentId, textValue);
        applyPostsFromApi(next);
        setReplyDraft("");
        setReplyingTo(null);
      } catch (err) {
        toast(err instanceof Error ? err.message : "Could not add reply.", "error");
      }
      return;
    }
    const reply = {
      id: Date.now(),
      userName: displayName,
      authorKey: userKey,
      text: textValue,
    };
    persist(
      posts.map((p) => {
        if (p.id !== postId) return p;
        return {
          ...p,
          comments: p.comments.map((c) =>
            c.id === commentId
              ? { ...c, replies: [...(c.replies || []), reply] }
              : c,
          ),
        };
      }),
    );
    setReplyDraft("");
    setReplyingTo(null);
  };

  const deleteComment = async (postId, commentId) => {
    if (isRestApiEnabled()) {
      try {
        const next = await apiDeleteComment(postId, commentId);
        applyPostsFromApi(next);
      } catch (err) {
        toast(err instanceof Error ? err.message : "Could not delete comment.", "error");
      }
      return;
    }
    persist(
      posts.map((p) =>
        p.id === postId
          ? {
              ...p,
              comments: p.comments.filter((c) => c.id !== commentId),
            }
          : p,
      ),
    );
  };

  const deleteReply = async (postId, commentId, replyId) => {
    if (isRestApiEnabled()) {
      try {
        const next = await apiDeleteReply(postId, commentId, replyId);
        applyPostsFromApi(next);
      } catch (err) {
        toast(err instanceof Error ? err.message : "Could not delete reply.", "error");
      }
      return;
    }
    persist(
      posts.map((p) => {
        if (p.id !== postId) return p;
        return {
          ...p,
          comments: p.comments.map((c) =>
            c.id === commentId
              ? {
                  ...c,
                  replies: (c.replies || []).filter((r) => r.id !== replyId),
                }
              : c,
          ),
        };
      }),
    );
  };

  const handleBookmark = (postId) => {
    const was = isPostSaved(userKey, postId);
    toggleSavedPost(userKey, postId);
    setSavedTick((n) => n + 1);
    toast(was ? "Removed from saved" : "Saved to your profile", "success");
  };

  const sharePost = (post) => {
    const url = `${window.location.origin}/home#post-${post.id}`;
    const snippet = (post.text || "").slice(0, 120);
    const payload = {
      title: "Pixora",
      text: `${post.userName}: ${snippet}${post.text?.length > 120 ? "…" : ""}`,
      url,
    };
    if (navigator.share) {
      navigator.share(payload).catch(() => {
        navigator.clipboard.writeText(url);
        toast("Link copied to clipboard", "success");
      });
    } else {
      navigator.clipboard.writeText(url);
      toast("Link copied to clipboard", "success");
    }
  };

  const deleteStory = (id) => {
    const updated = stories.filter((s) => s.id !== id);
    setStories(updated);
    localStorage.setItem("stories", JSON.stringify(updated));
    if (isRestApiEnabled()) {
      scheduleStoriesRestSync(updated);
    } else {
      scheduleAppStatePush();
    }
    setViewStory(null);
  };

  const storyViewerAvatar = viewStory
    ? getAvatarUrlForAuthor(
        viewStory.email,
        viewStory.userName,
        user,
        registryUsers,
      )
    : null;

  return (
    <div className="mx-auto min-h-screen w-[min(100%,560px)] max-w-full px-4 pb-20 pt-24 text-pixora-ice md:w-[50%]">
      {/* Story List */}
      <div className="mb-6 flex gap-4 overflow-x-auto border-b border-pixora-stroke/50 py-2 no-scrollbar">
        <label className="group flex min-w-[75px] cursor-pointer flex-col items-center">
          <div
            className={`relative flex h-16 w-16 items-center justify-center rounded-full transition ${
              profileAvatarUrl
                ? "bg-gradient-to-tr from-pixora-violet-deep via-fuchsia-500 to-pixora-cyan p-[2px] shadow-pixora-cyan/20 hover:brightness-110"
                : "border-2 border-dashed border-pixora-stroke hover:border-pixora-cyan/60"
            }`}
          >
            {profileAvatarUrl ? (
              <>
                <img
                  src={profileAvatarUrl}
                  alt=""
                  className="h-full w-full rounded-full border-2 border-pixora-deep object-cover"
                />
                <span
                  className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-pixora-deep bg-gradient-to-br from-pixora-violet-deep to-cyan-600 text-[11px] font-bold leading-none text-white shadow-sm"
                  aria-hidden
                >
                  +
                </span>
              </>
            ) : (
              <span className="text-xl text-pixora-muted transition group-hover:text-pixora-cyan">
                +
              </span>
            )}
          </div>
          <input
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              compressImageToJpeg(file, (d) => {
                const newList: StoryItem[] = [
                  {
                    id: Date.now(),
                    image: d,
                    email: userKey,
                    userName: user.userName,
                  },
                  ...stories,
                ];
                setStories(newList);
                localStorage.setItem("stories", JSON.stringify(newList));
                if (isRestApiEnabled()) {
                  scheduleStoriesRestSync(newList);
                } else {
                  scheduleAppStatePush();
                }
              });
            }}
          />
          <span className="mt-1 max-w-[72px] truncate text-center text-[10px] text-pixora-muted">
            Add Story
          </span>
        </label>
        {stories.map((s) => (
          <div
            key={s.id}
            onClick={() => setViewStory(s)}
            className="min-w-[75px] flex flex-col items-center cursor-pointer"
          >
            <div className="h-16 w-16 rounded-full bg-gradient-to-tr from-pixora-violet-deep via-fuchsia-500 to-pixora-cyan p-[2px]">
              <img
                src={s.image}
                className="h-full w-full rounded-full border-2 border-pixora-deep object-cover"
                alt="story"
              />
            </div>
            <span className="text-[10px] mt-1 truncate w-14 text-center">
              {s.userName}
            </span>
          </div>
        ))}
      </div>

      {/* Create Post */}
      <div className="pixora-card mb-8 p-4">
        <textarea
          className="w-full resize-none bg-transparent text-sm text-pixora-ice outline-none placeholder:text-pixora-muted"
          placeholder={`What's on your mind, ${displayName}?`}
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={2}
        />
        {preview && (
          <div className="relative mt-2">
            <img
              src={preview}
              className="rounded-xl w-full h-48 object-cover shadow-lg"
              alt="preview"
            />
            <X
              className="absolute right-2 top-2 cursor-pointer rounded-full bg-pixora-deep/80 p-1 text-pixora-ice"
              onClick={() => setPreview(null)}
            />
          </div>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-pixora-stroke/50 pt-3">
          <span className="text-[10px] font-semibold uppercase tracking-wide text-pixora-muted">
            Audience
          </span>
          <button
            type="button"
            onClick={() => setPostAudience("public")}
            className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
              postAudience === "public"
                ? "border-pixora-cyan/60 bg-pixora-cyan/15 text-pixora-cyan"
                : "border-pixora-stroke text-pixora-muted hover:border-pixora-stroke/80 hover:text-pixora-dim"
            }`}
          >
            <Globe size={14} strokeWidth={2} />
            Public
          </button>
          <button
            type="button"
            onClick={() => setPostAudience("friends")}
            title="Only mutual friends (you follow each other) can see this"
            className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
              postAudience === "friends"
                ? "border-pixora-violet/60 bg-pixora-violet/15 text-pixora-violet"
                : "border-pixora-stroke text-pixora-muted hover:border-pixora-stroke/80 hover:text-pixora-dim"
            }`}
          >
            <Users size={14} strokeWidth={2} />
            Friends
          </button>
        </div>
        <div className="mt-2 flex items-center justify-between">
          <label className="cursor-pointer text-pixora-cyan transition hover:text-pixora-violet">
            <ImageIcon size={22} />
            <input
              type="file"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) compressImageToJpeg(f, setPreview);
              }}
            />
          </label>
          <button
            type="button"
            onClick={handlePost}
            className="rounded-full bg-gradient-to-r from-pixora-violet-deep to-cyan-600 px-6 py-1.5 text-xs font-black text-white shadow-pixora-cyan transition hover:brightness-110 active:scale-[0.98]"
          >
            POST
          </button>
        </div>
      </div>

      {/* Feed Section — infinite scroll loads more posts as you scroll down */}
      <div className="space-y-12">
        {visiblePosts.map((post) => {
          const authorAvatar = getAvatarUrlForAuthor(
            post.email,
            post.userName,
            user,
            registryUsers,
          );
          return (
          <article
            key={post.id}
            id={`post-${post.id}`}
            className="border-b border-pixora-stroke/40 pb-10"
          >
            <div className="mb-4 flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-3">
                <UserAvatar
                  src={authorAvatar}
                  displayName={post.userName}
                />
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <span className="truncate text-sm font-bold tracking-tight text-pixora-ice">
                    @{post.userName}
                  </span>
                  {post.visibility === "friends" ? (
                    <span className="shrink-0 rounded-md border border-pixora-violet/35 bg-pixora-violet/10 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-pixora-violet">
                      Friends only
                    </span>
                  ) : null}
                </div>
              </div>
              {isOwnPost(post) && (
                <div className="relative shrink-0">
                  <button
                    type="button"
                    aria-label="Post options"
                    className="rounded-lg p-1 text-pixora-muted hover:bg-pixora-raised hover:text-pixora-ice"
                    onClick={() =>
                      setPostMenuOpen(postMenuOpen === post.id ? null : post.id)
                    }
                  >
                    <MoreHorizontal size={22} />
                  </button>
                  {postMenuOpen === post.id && (
                    <div className="absolute right-0 top-10 z-20 min-w-[200px] rounded-xl border border-pixora-stroke bg-pixora-surface py-1 shadow-pixora">
                      <p className="px-3 pb-1 pt-1.5 text-[10px] font-bold uppercase tracking-wide text-pixora-muted">
                        Audience
                      </p>
                      <button
                        type="button"
                        className={`flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-pixora-raised ${
                          post.visibility !== "friends"
                            ? "bg-pixora-raised/60 text-pixora-cyan"
                            : "text-pixora-ice"
                        }`}
                        onClick={() => setPostVisibility(post.id, "public")}
                      >
                        <Globe size={16} strokeWidth={2} />
                        Public
                        {post.visibility !== "friends" ? (
                          <span className="ml-auto text-[11px] font-semibold">✓</span>
                        ) : null}
                      </button>
                      <button
                        type="button"
                        title="Only mutual friends (you follow each other)"
                        className={`flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-pixora-raised ${
                          post.visibility === "friends"
                            ? "bg-pixora-raised/60 text-pixora-violet"
                            : "text-pixora-ice"
                        }`}
                        onClick={() => setPostVisibility(post.id, "friends")}
                      >
                        <Users size={16} strokeWidth={2} />
                        Private
                        {post.visibility === "friends" ? (
                          <span className="ml-auto text-[11px] font-semibold">✓</span>
                        ) : null}
                      </button>
                      <div className="my-1 border-t border-pixora-stroke/60" />
                      <button
                        type="button"
                        className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-pixora-ice hover:bg-pixora-raised"
                        onClick={() => startEdit(post)}
                      >
                        <Pencil size={16} /> Edit
                      </button>
                      <button
                        type="button"
                        className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-rose-400 hover:bg-pixora-raised"
                        onClick={() => handleDeletePost(post.id)}
                      >
                        <Trash2 size={16} /> Delete
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {(post.video || post.image) && (
              <div className="mb-4 overflow-hidden rounded-2xl border border-pixora-stroke/60 bg-black/40 shadow-pixora">
                {post.video ? (
                  <video
                    className="max-h-[70vh] w-full object-contain"
                    src={post.video}
                    poster={post.image || post.poster}
                    controls
                    playsInline
                    preload="metadata"
                  />
                ) : (
                  <img
                    src={post.image ?? ""}
                    className="w-full rounded-2xl"
                    alt=""
                  />
                )}
              </div>
            )}

            {editingPostId === post.id ? (
              <div className="mb-3 space-y-2">
                <textarea
                  value={editText}
                  onChange={(e) => setEditText(e.target.value)}
                  className="w-full rounded-xl border border-pixora-stroke bg-pixora-deep px-3 py-2 text-sm text-pixora-ice outline-none focus:border-pixora-violet/60 focus:ring-1 focus:ring-pixora-violet-deep/30"
                  rows={3}
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleUpdatePost(post.id)}
                    className="rounded-full bg-gradient-to-r from-pixora-violet-deep to-cyan-600 px-4 py-1 text-xs font-bold text-white shadow-sm hover:brightness-110"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingPostId(null);
                      setEditText("");
                    }}
                    className="rounded-full border border-pixora-stroke px-4 py-1 text-xs text-pixora-dim hover:bg-pixora-raised"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <p className="px-1 text-sm leading-relaxed text-pixora-dim">
                <span className="mr-2 font-bold text-pixora-ice">{post.userName}</span>
                {post.text}
              </p>
            )}

            <div
              className="flex items-center gap-6 mt-4 mb-2"
              data-saved-rev={savedTick}
            >
              <button
                type="button"
                onClick={() => handleLike(post.id)}
                className="p-0 bg-transparent border-0"
              >
                <Heart
                  size={28}
                  className={`cursor-pointer transition-all active:scale-125 ${
                    post.likes.includes(userKey)
                      ? "fill-pixora-rose text-pixora-rose drop-shadow-[0_0_8px_rgba(251,113,133,0.5)]"
                      : "text-pixora-ice hover:text-pixora-muted"
                  }`}
                />
              </button>
              <button
                type="button"
                onClick={() =>
                  setActiveCommentId(
                    activeCommentId === post.id ? null : post.id,
                  )
                }
                className="p-0 bg-transparent border-0"
              >
                <MessageCircle
                  size={28}
                  className="cursor-pointer text-pixora-ice transition-all hover:text-pixora-cyan"
                />
              </button>
              <button
                type="button"
                onClick={() => sharePost(post)}
                className="border-0 bg-transparent p-0 text-pixora-ice hover:text-pixora-violet"
                aria-label="Share post"
              >
                <Share2 size={26} className="cursor-pointer" />
              </button>
              <button
                type="button"
                onClick={() => handleBookmark(post.id)}
                className="border-0 bg-transparent p-0 text-pixora-ice hover:text-pixora-cyan"
                aria-label={isPostSaved(userKey, post.id) ? "Unsave" : "Save"}
              >
                <Bookmark
                  size={26}
                  className={`cursor-pointer ${
                    isPostSaved(userKey, post.id)
                      ? "fill-pixora-cyan text-pixora-cyan drop-shadow-[0_0_10px_rgba(34,211,238,0.4)]"
                      : ""
                  }`}
                />
              </button>
            </div>

            <p className="mb-3 px-1 text-xs font-bold tracking-wide text-pixora-muted">
              {post.likes.length} likes
            </p>

            {/* Comments */}
            {post.comments?.length > 0 && (
              <div className="mt-3 space-y-3 px-1">
                {post.comments.map((c) => (
                  <div key={c.id} className="text-[12px]">
                    <div className="group flex gap-2">
                      <p className="flex-1 text-pixora-dim">
                        <span className="mr-2 font-bold text-pixora-ice">
                          {c.userName}
                        </span>
                        {c.text}
                      </p>
                      {canDeleteComment(c, post) && (
                        <button
                          type="button"
                          className="shrink-0 text-pixora-muted opacity-0 hover:text-rose-400 group-hover:opacity-100"
                          aria-label="Delete comment"
                          onClick={() => deleteComment(post.id, c.id)}
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                    {(c.replies || []).map((r) => (
                      <div
                        key={r.id}
                        className="group ml-4 mt-2 flex gap-2 border-l border-pixora-stroke/60 pl-3"
                      >
                        <p className="flex-1 text-pixora-muted">
                          <span className="mr-2 font-semibold text-pixora-dim">
                            {r.userName}
                          </span>
                          {r.text}
                        </p>
                        {canDeleteComment(r, post) && (
                          <button
                            type="button"
                            className="shrink-0 text-pixora-muted opacity-0 hover:text-rose-400 group-hover:opacity-100"
                            onClick={() =>
                              deleteReply(post.id, c.id, r.id)
                            }
                          >
                            <Trash2 size={12} />
                          </button>
                        )}
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() =>
                        setReplyingTo(
                          replyingTo?.postId === post.id &&
                            replyingTo?.commentId === c.id
                            ? null
                            : { postId: post.id, commentId: c.id },
                        )
                      }
                      className="mt-1 flex items-center gap-1 text-[11px] text-pixora-muted hover:text-pixora-cyan"
                    >
                      <Reply size={12} /> Reply
                    </button>
                    {replyingTo?.postId === post.id &&
                      replyingTo?.commentId === c.id && (
                        <div className="ml-4 mt-2 flex gap-2">
                          <input
                            type="text"
                            className="flex-1 rounded-lg border border-pixora-stroke bg-pixora-deep px-3 py-1.5 text-[11px] text-pixora-ice outline-none focus:border-pixora-violet/50"
                            placeholder={`Reply as ${displayName}...`}
                            value={replyDraft}
                            onChange={(e) => setReplyDraft(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                handleReply(post.id, c.id);
                              }
                            }}
                          />
                          <button
                            type="button"
                            onClick={() => handleReply(post.id, c.id)}
                            className="rounded-lg bg-gradient-to-r from-pixora-violet-deep to-cyan-600 p-2 hover:brightness-110"
                          >
                            <Send size={14} />
                          </button>
                        </div>
                      )}
                  </div>
                ))}
              </div>
            )}

            {activeCommentId === post.id && (
              <div className="mt-4 flex gap-2">
                <input
                  type="text"
                  autoFocus
                  className="flex-1 rounded-xl border border-pixora-stroke bg-pixora-deep px-4 py-2 text-xs text-pixora-ice outline-none transition-all focus:border-pixora-violet/50"
                  placeholder="Add a comment..."
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleComment(post.id);
                    }
                  }}
                />
                <button
                  type="button"
                  onClick={() => handleComment(post.id)}
                  className="rounded-xl bg-gradient-to-r from-pixora-violet-deep to-cyan-600 p-2 transition-all hover:brightness-110"
                >
                  <Send size={16} />
                </button>
              </div>
            )}
          </article>
          );
        })}

        {visibleCount < feedPosts.length && (
          <div
            ref={loadMoreSentinelRef}
            className="flex min-h-[5rem] flex-col items-center justify-center gap-3 py-8"
            aria-busy={feedLoading}
            aria-label={feedLoading ? "Loading more posts" : "Load more posts"}
          >
            {feedLoading ? (
              <>
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-pixora-stroke border-t-pixora-cyan" />
                <span className="text-xs font-medium text-pixora-muted">
                  Loading more posts…
                </span>
              </>
            ) : (
              <span className="text-[11px] text-pixora-muted/80">
                Scroll for more
              </span>
            )}
          </div>
        )}

        {visibleCount >= feedPosts.length && feedPosts.length > 0 && (
          <p className="pb-8 pt-2 text-center text-xs text-pixora-muted">
            You&apos;ve reached the end · {feedPosts.length} posts in your feed
          </p>
        )}
      </div>

      {postMenuOpen !== null && (
        <button
          type="button"
          className="fixed inset-0 z-10 cursor-default bg-pixora-void/20"
          aria-label="Close menu"
          onClick={() => setPostMenuOpen(null)}
        />
      )}

      {/* Story Viewer Modal */}
      {viewStory && (
        <div className="fixed inset-0 z-[2000] flex items-center justify-center bg-pixora-void/95 backdrop-blur-sm">
          <div className="absolute top-10 z-[2010] flex w-full justify-between bg-gradient-to-b from-pixora-deep/95 to-transparent px-8 py-4 text-pixora-ice">
            <div className="flex items-center gap-3">
              <UserAvatar
                variant="flat"
                src={storyViewerAvatar}
                displayName={viewStory.userName}
                className="h-8 w-8 text-[10px]"
              />
              <span className="text-sm font-bold tracking-wide">
                {viewStory.userName}
              </span>
            </div>
            <div className="flex items-center gap-6">
              {viewStory.email === userKey && (
                <Trash2
                  size={20}
                  onClick={() => deleteStory(viewStory.id)}
                  className="cursor-pointer text-rose-400 transition hover:scale-110"
                />
              )}
              <X
                size={24}
                onClick={() => setViewStory(null)}
                className="cursor-pointer text-pixora-muted transition-all hover:rotate-90 hover:text-pixora-ice"
              />
            </div>
          </div>
          <img
            src={viewStory.image}
            className="w-full max-h-screen object-contain"
            alt="fullscreen story"
          />
        </div>
      )}
    </div>
  );
};

export default Home;
