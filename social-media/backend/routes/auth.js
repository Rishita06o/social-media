const express = require("express");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const { signToken, stripUser, requireAuth } = require("../middleware/auth");

const router = express.Router();

function digitsOnly(value) {
  return String(value).replace(/\D/g, "");
}

function isEmailLike(value) {
  return /\S+@\S+\.\S+/.test(String(value).trim());
}

async function findUserByIdentifier(raw) {
  const trimmed = String(raw).trim();
  if (!trimmed) return null;
  const lower = trimmed.toLowerCase();
  const digits = digitsOnly(trimmed);
  return (
    (await User.findOne({ email: lower })) ||
    (await User.findOne({ userName: new RegExp(`^${escapeRegex(lower)}$`, "i") })) ||
    (await User.findOne({
      $or: [{ number: digits }, { number: trimmed }],
    }))
  );
}

function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

router.post("/register", async (req, res) => {
  if (!req.app.locals.mongoReady) {
    return res.status(503).json({ error: "MongoDB unavailable" });
  }
  const b = req.body || {};
  const {
    email = "",
    number = "",
    userName,
    password,
    fullName = "",
    birthMonth = "",
    birthDay = "",
    birthYear = "",
  } = b;
  if (!userName || !password) {
    return res.status(400).json({ error: "userName and password are required" });
  }
  const uname = String(userName).trim();
  const exists = await User.findOne({
    userName: new RegExp(`^${escapeRegex(uname)}$`, "i"),
  });
  if (exists) {
    return res.status(409).json({ error: "Username already taken" });
  }
  if (email) {
    const e = String(email).toLowerCase().trim();
    if (await User.findOne({ email: e })) {
      return res.status(409).json({ error: "Email already registered" });
    }
  }
  if (number) {
    const n = digitsOnly(number);
    if (n && (await User.findOne({ number: n }))) {
      return res.status(409).json({ error: "Phone number already registered" });
    }
  }

  const passwordHash = await bcrypt.hash(String(password), 10);
  const doc = await User.create({
    email: email ? String(email).toLowerCase().trim() : "",
    number: number ? digitsOnly(number) : "",
    userName: uname,
    passwordHash,
    fullName: String(fullName).trim(),
    birthMonth: String(birthMonth),
    birthDay: String(birthDay),
    birthYear: String(birthYear),
  });

  const user = stripUser(doc);
  const token = signToken(doc);
  return res.status(201).json({ user, token });
});

router.post("/login", async (req, res) => {
  if (!req.app.locals.mongoReady) {
    return res.status(503).json({ error: "MongoDB unavailable" });
  }
  const { identifier, password } = req.body || {};
  if (!identifier || password == null) {
    return res.status(400).json({ error: "identifier and password are required" });
  }
  const u = await findUserByIdentifier(identifier);
  if (!u || !(await bcrypt.compare(String(password), u.passwordHash))) {
    return res.status(401).json({ error: "Invalid credentials" });
  }
  const user = stripUser(u);
  const token = signToken(u);
  return res.json({ user, token });
});

router.get("/me", requireAuth, (req, res) => {
  res.json({ user: stripUser(req.user) });
});

router.patch("/me", requireAuth, async (req, res) => {
  if (!req.app.locals.mongoReady) {
    return res.status(503).json({ error: "MongoDB unavailable" });
  }
  const allowed = [
    "fullName",
    "userName",
    "avatarUrl",
    "bio",
    "website",
    "birthMonth",
    "birthDay",
    "birthYear",
    "email",
    "number",
    "settings",
  ];
  const patch = {};
  for (const k of allowed) {
    if (req.body && Object.prototype.hasOwnProperty.call(req.body, k)) {
      patch[k] = req.body[k];
    }
  }
  Object.assign(req.user, patch);
  try {
    await req.user.save();
  } catch (e) {
    if (e.code === 11000) {
      return res.status(409).json({ error: "Duplicate email or username" });
    }
    throw e;
  }
  res.json({ user: stripUser(req.user) });
});

router.post("/logout", (_req, res) => {
  res.json({ ok: true });
});

module.exports = router;
