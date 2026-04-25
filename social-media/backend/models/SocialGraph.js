const mongoose = require("mongoose");

const socialGraphSchema = new mongoose.Schema(
  {
    _id: { type: String, default: "singleton" },
    following: { type: mongoose.Schema.Types.Mixed, default: {} },
    outgoing: { type: mongoose.Schema.Types.Mixed, default: {} },
    incoming: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { collection: "social_graphs" },
);

module.exports =
  mongoose.models.SocialGraph ||
  mongoose.model("SocialGraph", socialGraphSchema);
