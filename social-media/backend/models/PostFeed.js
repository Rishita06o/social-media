const mongoose = require("mongoose");

/** Single document holding the full feed (matches client `posts` array). */
const postFeedSchema = new mongoose.Schema(
  {
    _id: { type: String, default: "feed" },
    posts: { type: [mongoose.Schema.Types.Mixed], default: [] },
  },
  { collection: "post_feeds" },
);

module.exports =
  mongoose.models.PostFeed || mongoose.model("PostFeed", postFeedSchema);
