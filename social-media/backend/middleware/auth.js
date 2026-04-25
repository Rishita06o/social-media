const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { accountKeyFromDoc } = require("../lib/accountKey");

const JWT_SECRET = process.env.JWT_SECRET || "pixora-dev-secret-change-me";

function signToken(user) {
  const key = accountKeyFromDoc(user);
  return jwt.sign(
    { uid: String(user._id), key },
    JWT_SECRET,
    { expiresIn: "14d" },
  );
}

function stripUser(doc) {
  if (!doc) return null;
  const o = doc.toObject ? doc.toObject() : { ...doc };
  delete o.passwordHash;
  return o;
}

async function requireAuth(req, res, next) {
  const h = req.headers.authorization || "";
  const m = /^Bearer\s+(.+)$/i.exec(h);
  if (!m) {
    return res.status(401).json({ error: "Missing or invalid Authorization header" });
  }
  try {
    const payload = jwt.verify(m[1], JWT_SECRET);
    const user = await User.findById(payload.uid);
    if (!user) {
      return res.status(401).json({ error: "User not found" });
    }
    req.user = user;
    req.accountKey = accountKeyFromDoc(user);
    next();
  } catch {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
}

module.exports = { JWT_SECRET, signToken, stripUser, requireAuth };
