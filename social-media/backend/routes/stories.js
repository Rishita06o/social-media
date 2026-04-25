const express = require("express");
const StoryFeed = require("../models/StoryFeed");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

async function getOrCreate() {
  let doc = await StoryFeed.findById("stories");
  if (!doc) {
    doc = await StoryFeed.create({ _id: "stories", stories: [] });
  }
  return doc;
}

router.get("/", async (req, res) => {
  if (!req.app.locals.mongoReady) {
    return res.status(503).json({ error: "MongoDB unavailable" });
  }
  try {
    const doc = await getOrCreate();
    res.json({ stories: doc.stories || [] });
  } catch (e) {
    console.error("[stories get]", e);
    res.status(500).json({ error: "Failed to load stories" });
  }
});

router.put("/", requireAuth, async (req, res) => {
  if (!req.app.locals.mongoReady) {
    return res.status(503).json({ error: "MongoDB unavailable" });
  }
  const stories =
    req.body && Array.isArray(req.body.stories) ? req.body.stories : null;
  if (!stories) {
    return res.status(400).json({ error: "Expected { stories: [...] }" });
  }
  try {
    await StoryFeed.findByIdAndUpdate(
      "stories",
      { $set: { stories } },
      { upsert: true, new: true },
    );
    res.json({ ok: true, stories });
  } catch (e) {
    console.error("[stories put]", e);
    res.status(500).json({ error: "Failed to save stories" });
  }
});

module.exports = router;
