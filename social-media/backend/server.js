/**
 * Pixora API — MongoDB + REST (auth, users, posts, stories, social).
 * Bulk /api/app-state kept for optional migration tools.
 */

require("dotenv").config();

const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");

const authRoutes = require("./routes/auth");
const usersRoutes = require("./routes/users");
const postsRoutes = require("./routes/posts");
const storiesRoutes = require("./routes/stories");
const socialRoutes = require("./routes/social");

const PORT = Number(process.env.PORT) || 4000;

function normalizeOrigin(value) {
  return String(value || "").trim().replace(/\/+$/, "");
}

function parseOriginList(value) {
  return String(value || "")
    .split(",")
    .map((part) => normalizeOrigin(part))
    .filter(Boolean);
}

const DEFAULT_FRONTEND_ORIGINS = [
  "http://localhost:3000",
  "http://127.0.0.1:3000",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
];

const configuredOrigins = [
  ...parseOriginList(process.env.FRONTEND_ORIGINS),
  ...parseOriginList(process.env.FRONTEND_ORIGIN),
];

const allowedOriginsSet = new Set(
  (configuredOrigins.length > 0 ? configuredOrigins : DEFAULT_FRONTEND_ORIGINS).map(
    normalizeOrigin,
  ),
);

function isAllowedOrigin(origin) {
  if (!origin) return true; // same-origin/server calls and tools like curl/postman
  return allowedOriginsSet.has(normalizeOrigin(origin));
}

const DEFAULT_TEST_MONGODB_URI =
  process.env.DEFAULT_TEST_MONGODB_URI ||
  "mongodb://127.0.0.1:27017/pixora";

const SKIP_MONGODB =
  process.env.SKIP_MONGODB === "1" || process.env.MONGODB_URI === "none";

const MONGODB_URI = SKIP_MONGODB
  ? ""
  : (process.env.MONGODB_URI || "").trim() || DEFAULT_TEST_MONGODB_URI;

const appSnapshotSchema = new mongoose.Schema(
  {
    _id: { type: String, default: "singleton" },
    payload: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { collection: "app_snapshots" },
);

const AppSnapshot =
  mongoose.models.AppSnapshot || mongoose.model("AppSnapshot", appSnapshotSchema);

let mongoReady = false;

async function connectMongo() {
  if (!MONGODB_URI) {
    console.warn(
      "[pixora-backend] MongoDB skipped (SKIP_MONGODB=1 or MONGODB_URI=none) — API runs without database persistence.",
    );
    mongoReady = false;
    return;
  }
  if (!process.env.MONGODB_URI || !String(process.env.MONGODB_URI).trim()) {
    console.warn(
      `[pixora-backend] MONGODB_URI not set — using default test URI: ${DEFAULT_TEST_MONGODB_URI}`,
    );
  }
  try {
    await mongoose.connect(MONGODB_URI);
    mongoReady = true;
    console.log("[pixora-backend] Connected to MongoDB.");
  } catch (err) {
    mongoReady = false;
    console.error("[pixora-backend] MongoDB connection failed:", err.message);
  }
}

const app = express();
app.locals.mongoReady = false;

app.use(
  cors({
    origin(origin, cb) {
      if (isAllowedOrigin(origin)) return cb(null, true);
      return cb(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true,
  }),
);
app.use(express.json({ limit: "12mb" }));

app.use((req, _res, next) => {
  app.locals.mongoReady = mongoReady && mongoose.connection.readyState === 1;
  next();
});

app.get("/api/health", (req, res) => {
  res.json({
    ok: true,
    mongodb: !!req.app.locals.mongoReady,
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/users", usersRoutes);
app.use("/api/posts", postsRoutes);
app.use("/api/stories", storiesRoutes);
app.use("/api/social", socialRoutes);

app.get("/api/app-state", async (req, res) => {
  if (!req.app.locals.mongoReady) {
    return res.status(503).json({
      error: "MongoDB unavailable",
      mongodb: false,
    });
  }
  try {
    const doc = await AppSnapshot.findById("singleton").lean();
    if (!doc || !doc.payload) {
      return res.json({ mongodb: true, data: {} });
    }
    return res.json({ mongodb: true, data: doc.payload });
  } catch (e) {
    console.error("[pixora-backend] GET /api/app-state", e);
    return res.status(500).json({ error: "Failed to read app state" });
  }
});

app.put("/api/app-state", async (req, res) => {
  if (!req.app.locals.mongoReady) {
    return res.status(503).json({
      error: "MongoDB unavailable",
      mongodb: false,
    });
  }
  const body = req.body;
  const data =
    body && typeof body === "object" && body.data && typeof body.data === "object"
      ? body.data
      : body && typeof body === "object" && !Array.isArray(body)
        ? body
        : null;
  if (!data) {
    return res.status(400).json({ error: "Expected JSON object with app keys" });
  }
  try {
    await AppSnapshot.findByIdAndUpdate(
      "singleton",
      { $set: { payload: data } },
      { upsert: true, new: true },
    );
    return res.json({ ok: true, mongodb: true });
  } catch (e) {
    console.error("[pixora-backend] PUT /api/app-state", e);
    return res.status(500).json({ error: "Failed to save app state" });
  }
});

connectMongo().then(() => {
  const server = app.listen(PORT, () => {
    console.log(`[pixora-backend] Listening on http://localhost:${PORT}`);
  });
  server.on("error", (err) => {
    if (err && err.code === "EADDRINUSE") {
      console.error(
        `[pixora-backend] Port ${PORT} is already in use. Stop the other process (e.g. kill $(lsof -t -i:${PORT})) or set PORT=4001 in .env.`,
      );
    } else {
      console.error("[pixora-backend] Server error:", err);
    }
    process.exit(1);
  });
});
