const express = require("express");
const User = require("../models/User");
const { stripUser } = require("../middleware/auth");

const router = express.Router();

/** Public user list for discover (no passwords). */
router.get("/", async (req, res) => {
  if (!req.app.locals.mongoReady) {
    return res.status(503).json({ error: "MongoDB unavailable" });
  }
  try {
    const users = await User.find().lean();
    const list = users.map((u) => stripUser(u));
    res.json({ users: list });
  } catch (e) {
    console.error("[users]", e);
    res.status(500).json({ error: "Failed to list users" });
  }
});

module.exports = router;
