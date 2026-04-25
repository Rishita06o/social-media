const express = require("express");
const PostFeed = require("../models/PostFeed");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

async function getOrCreateFeed() {
  let doc = await PostFeed.findById("feed");
  if (!doc) {
    doc = await PostFeed.create({ _id: "feed", posts: [] });
  }
  return doc;
}

function sameKey(a, b) {
  return String(a || "").trim().toLowerCase() === String(b || "").trim().toLowerCase();
}

function keyOfId(id) {
  return String(id);
}

function findPostIndex(posts, postId) {
  return posts.findIndex((p) => keyOfId(p.id) === keyOfId(postId));
}

function findCommentIndex(comments, commentId) {
  return comments.findIndex((c) => keyOfId(c.id) === keyOfId(commentId));
}

function canEditPost(post, accountKey) {
  return sameKey(post.email, accountKey);
}

function canDeleteComment(comment, post, user, accountKey) {
  if (canEditPost(post, accountKey)) return true;
  if (comment.authorKey && accountKey && sameKey(comment.authorKey, accountKey)) return true;
  return sameKey(comment.userName, user && user.userName);
}

router.get("/", async (req, res) => {
  if (!req.app.locals.mongoReady) {
    return res.status(503).json({ error: "MongoDB unavailable" });
  }
  try {
    const doc = await getOrCreateFeed();
    res.json({ posts: doc.posts || [] });
  } catch (e) {
    console.error("[posts get]", e);
    res.status(500).json({ error: "Failed to load posts" });
  }
});

/** Replace entire feed (debounced client sync). */
router.put("/", requireAuth, async (req, res) => {
  if (!req.app.locals.mongoReady) {
    return res.status(503).json({ error: "MongoDB unavailable" });
  }
  const posts = req.body && Array.isArray(req.body.posts) ? req.body.posts : null;
  if (!posts) {
    return res.status(400).json({ error: "Expected { posts: [...] }" });
  }
  try {
    await PostFeed.findByIdAndUpdate(
      "feed",
      { $set: { posts } },
      { upsert: true, new: true },
    );
    res.json({ ok: true, posts });
  } catch (e) {
    console.error("[posts put]", e);
    res.status(500).json({ error: "Failed to save posts" });
  }
});

router.patch("/:postId", requireAuth, async (req, res) => {
  if (!req.app.locals.mongoReady) {
    return res.status(503).json({ error: "MongoDB unavailable" });
  }
  const text = req.body && typeof req.body.text === "string" ? req.body.text.trim() : "";
  if (!text) {
    return res.status(400).json({ error: "text is required" });
  }
  try {
    const doc = await getOrCreateFeed();
    const posts = Array.isArray(doc.posts) ? doc.posts : [];
    const postIdx = findPostIndex(posts, req.params.postId);
    if (postIdx < 0) return res.status(404).json({ error: "Post not found" });
    const post = posts[postIdx];
    if (!canEditPost(post, req.accountKey)) {
      return res.status(403).json({ error: "Not allowed to edit this post" });
    }
    post.text = text;
    posts[postIdx] = post;
    doc.posts = posts;
    doc.markModified("posts");
    await doc.save();
    return res.json({ ok: true, posts: doc.posts || [] });
  } catch (e) {
    console.error("[posts patch]", e);
    return res.status(500).json({ error: "Failed to update post" });
  }
});

router.delete("/:postId", requireAuth, async (req, res) => {
  if (!req.app.locals.mongoReady) {
    return res.status(503).json({ error: "MongoDB unavailable" });
  }
  try {
    const doc = await getOrCreateFeed();
    const posts = Array.isArray(doc.posts) ? doc.posts : [];
    const postIdx = findPostIndex(posts, req.params.postId);
    if (postIdx < 0) return res.status(404).json({ error: "Post not found" });
    const post = posts[postIdx];
    if (!canEditPost(post, req.accountKey)) {
      return res.status(403).json({ error: "Not allowed to delete this post" });
    }
    posts.splice(postIdx, 1);
    doc.posts = posts;
    doc.markModified("posts");
    await doc.save();
    return res.json({ ok: true, posts: doc.posts || [] });
  } catch (e) {
    console.error("[posts delete]", e);
    return res.status(500).json({ error: "Failed to delete post" });
  }
});

router.patch("/:postId/visibility", requireAuth, async (req, res) => {
  if (!req.app.locals.mongoReady) {
    return res.status(503).json({ error: "MongoDB unavailable" });
  }
  const visibility = req.body && req.body.visibility === "friends" ? "friends" : "public";
  try {
    const doc = await getOrCreateFeed();
    const posts = Array.isArray(doc.posts) ? doc.posts : [];
    const postIdx = findPostIndex(posts, req.params.postId);
    if (postIdx < 0) return res.status(404).json({ error: "Post not found" });
    const post = posts[postIdx];
    if (!canEditPost(post, req.accountKey)) {
      return res.status(403).json({ error: "Not allowed to change post visibility" });
    }
    post.visibility = visibility;
    posts[postIdx] = post;
    doc.posts = posts;
    doc.markModified("posts");
    await doc.save();
    return res.json({ ok: true, posts: doc.posts || [] });
  } catch (e) {
    console.error("[posts visibility]", e);
    return res.status(500).json({ error: "Failed to change post visibility" });
  }
});

router.post("/:postId/like", requireAuth, async (req, res) => {
  if (!req.app.locals.mongoReady) {
    return res.status(503).json({ error: "MongoDB unavailable" });
  }
  try {
    const doc = await getOrCreateFeed();
    const posts = Array.isArray(doc.posts) ? doc.posts : [];
    const postIdx = findPostIndex(posts, req.params.postId);
    if (postIdx < 0) return res.status(404).json({ error: "Post not found" });
    const post = posts[postIdx];
    const likes = Array.isArray(post.likes) ? post.likes : [];
    const hasLiked = likes.some((k) => sameKey(k, req.accountKey));
    post.likes = hasLiked
      ? likes.filter((k) => !sameKey(k, req.accountKey))
      : [...likes, req.accountKey];
    posts[postIdx] = post;
    doc.posts = posts;
    doc.markModified("posts");
    await doc.save();
    return res.json({ ok: true, posts: doc.posts || [] });
  } catch (e) {
    console.error("[posts like]", e);
    return res.status(500).json({ error: "Failed to toggle like" });
  }
});

router.post("/:postId/comments", requireAuth, async (req, res) => {
  if (!req.app.locals.mongoReady) {
    return res.status(503).json({ error: "MongoDB unavailable" });
  }
  const text = req.body && typeof req.body.text === "string" ? req.body.text.trim() : "";
  if (!text) {
    return res.status(400).json({ error: "text is required" });
  }
  try {
    const doc = await getOrCreateFeed();
    const posts = Array.isArray(doc.posts) ? doc.posts : [];
    const postIdx = findPostIndex(posts, req.params.postId);
    if (postIdx < 0) return res.status(404).json({ error: "Post not found" });
    const post = posts[postIdx];
    const comments = Array.isArray(post.comments) ? post.comments : [];
    comments.push({
      id: Date.now(),
      userName: req.user.userName || "User",
      authorKey: req.accountKey,
      text,
      replies: [],
    });
    post.comments = comments;
    posts[postIdx] = post;
    doc.posts = posts;
    doc.markModified("posts");
    await doc.save();
    return res.json({ ok: true, posts: doc.posts || [] });
  } catch (e) {
    console.error("[posts comment add]", e);
    return res.status(500).json({ error: "Failed to add comment" });
  }
});

router.delete("/:postId/comments/:commentId", requireAuth, async (req, res) => {
  if (!req.app.locals.mongoReady) {
    return res.status(503).json({ error: "MongoDB unavailable" });
  }
  try {
    const doc = await getOrCreateFeed();
    const posts = Array.isArray(doc.posts) ? doc.posts : [];
    const postIdx = findPostIndex(posts, req.params.postId);
    if (postIdx < 0) return res.status(404).json({ error: "Post not found" });
    const post = posts[postIdx];
    const comments = Array.isArray(post.comments) ? post.comments : [];
    const commentIdx = findCommentIndex(comments, req.params.commentId);
    if (commentIdx < 0) return res.status(404).json({ error: "Comment not found" });
    const comment = comments[commentIdx];
    if (!canDeleteComment(comment, post, req.user, req.accountKey)) {
      return res.status(403).json({ error: "Not allowed to delete this comment" });
    }
    comments.splice(commentIdx, 1);
    post.comments = comments;
    posts[postIdx] = post;
    doc.posts = posts;
    doc.markModified("posts");
    await doc.save();
    return res.json({ ok: true, posts: doc.posts || [] });
  } catch (e) {
    console.error("[posts comment delete]", e);
    return res.status(500).json({ error: "Failed to delete comment" });
  }
});

router.post("/:postId/comments/:commentId/replies", requireAuth, async (req, res) => {
  if (!req.app.locals.mongoReady) {
    return res.status(503).json({ error: "MongoDB unavailable" });
  }
  const text = req.body && typeof req.body.text === "string" ? req.body.text.trim() : "";
  if (!text) {
    return res.status(400).json({ error: "text is required" });
  }
  try {
    const doc = await getOrCreateFeed();
    const posts = Array.isArray(doc.posts) ? doc.posts : [];
    const postIdx = findPostIndex(posts, req.params.postId);
    if (postIdx < 0) return res.status(404).json({ error: "Post not found" });
    const post = posts[postIdx];
    const comments = Array.isArray(post.comments) ? post.comments : [];
    const commentIdx = findCommentIndex(comments, req.params.commentId);
    if (commentIdx < 0) return res.status(404).json({ error: "Comment not found" });
    const comment = comments[commentIdx];
    const replies = Array.isArray(comment.replies) ? comment.replies : [];
    replies.push({
      id: Date.now(),
      userName: req.user.userName || "User",
      authorKey: req.accountKey,
      text,
    });
    comment.replies = replies;
    comments[commentIdx] = comment;
    post.comments = comments;
    posts[postIdx] = post;
    doc.posts = posts;
    doc.markModified("posts");
    await doc.save();
    return res.json({ ok: true, posts: doc.posts || [] });
  } catch (e) {
    console.error("[posts reply add]", e);
    return res.status(500).json({ error: "Failed to add reply" });
  }
});

router.delete(
  "/:postId/comments/:commentId/replies/:replyId",
  requireAuth,
  async (req, res) => {
    if (!req.app.locals.mongoReady) {
      return res.status(503).json({ error: "MongoDB unavailable" });
    }
    try {
      const doc = await getOrCreateFeed();
      const posts = Array.isArray(doc.posts) ? doc.posts : [];
      const postIdx = findPostIndex(posts, req.params.postId);
      if (postIdx < 0) return res.status(404).json({ error: "Post not found" });
      const post = posts[postIdx];
      const comments = Array.isArray(post.comments) ? post.comments : [];
      const commentIdx = findCommentIndex(comments, req.params.commentId);
      if (commentIdx < 0) return res.status(404).json({ error: "Comment not found" });
      const comment = comments[commentIdx];
      const replies = Array.isArray(comment.replies) ? comment.replies : [];
      const replyIdx = findCommentIndex(replies, req.params.replyId);
      if (replyIdx < 0) return res.status(404).json({ error: "Reply not found" });
      const reply = replies[replyIdx];
      if (!canDeleteComment(reply, post, req.user, req.accountKey)) {
        return res.status(403).json({ error: "Not allowed to delete this reply" });
      }
      replies.splice(replyIdx, 1);
      comment.replies = replies;
      comments[commentIdx] = comment;
      post.comments = comments;
      posts[postIdx] = post;
      doc.posts = posts;
      doc.markModified("posts");
      await doc.save();
      return res.json({ ok: true, posts: doc.posts || [] });
    } catch (e) {
      console.error("[posts reply delete]", e);
      return res.status(500).json({ error: "Failed to delete reply" });
    }
  },
);

module.exports = router;
