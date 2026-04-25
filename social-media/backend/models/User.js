const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    email: { type: String, default: "" },
    number: { type: String, default: "" },
    userName: { type: String, required: true },
    passwordHash: { type: String, required: true },
    fullName: { type: String, default: "" },
    birthMonth: { type: String, default: "" },
    birthDay: { type: String, default: "" },
    birthYear: { type: String, default: "" },
    avatarUrl: { type: String, default: "" },
    bio: { type: String, default: "" },
    website: { type: String, default: "" },
    settings: {
      privateAccount: { type: Boolean, default: true },
      emailNotifications: { type: Boolean, default: true },
      pushNotifications: { type: Boolean, default: true },
    },
  },
  { timestamps: true },
);

userSchema.index({ userName: 1 }, { unique: true });

module.exports =
  mongoose.models.User || mongoose.model("User", userSchema);
