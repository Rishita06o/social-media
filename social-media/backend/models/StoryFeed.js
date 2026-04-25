const mongoose = require("mongoose");

const storyFeedSchema = new mongoose.Schema(
  {
    _id: { type: String, default: "stories" },
    stories: { type: [mongoose.Schema.Types.Mixed], default: [] },
  },
  { collection: "story_feeds" },
);

module.exports =
  mongoose.models.StoryFeed || mongoose.model("StoryFeed", storyFeedSchema);
