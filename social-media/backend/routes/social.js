const express = require("express");
const User = require("../models/User");
const SocialGraph = require("../models/SocialGraph");
const { requireAuth } = require("../middleware/auth");
const {
  sendFollowOrRequestWithUsers,
  cancelOutgoingRequest,
  unfollowState,
  acceptFollowRequestState,
} = require("../lib/socialEngine");

const router = express.Router();

function stateFromDoc(g) {
  return {
    following:
      g.following && typeof g.following === "object" ? g.following : {},
    outgoing: g.outgoing && typeof g.outgoing === "object" ? g.outgoing : {},
    incoming: g.incoming && typeof g.incoming === "object" ? g.incoming : {},
  };
}

async function saveGraph(graph, state) {
  graph.following = state.following;
  graph.outgoing = state.outgoing;
  graph.incoming = state.incoming;
  graph.markModified("following");
  graph.markModified("outgoing");
  graph.markModified("incoming");
  await graph.save();
}

async function loadGraphDoc() {
  let g = await SocialGraph.findById("singleton");
  if (!g) {
    g = await SocialGraph.create({
      _id: "singleton",
      following: {},
      outgoing: {},
      incoming: {},
    });
  }
  return g;
}

function findUserByAccountKey(users, key) {
  if (!key) return null;
  const lower = String(key).toLowerCase();
  return (
    users.find(
      (u) =>
        (u.email && u.email.toLowerCase() === lower) ||
        (u.number &&
          (String(u.number) === String(key) ||
            u.number === key ||
            String(u.number) === String(key).replace(/\D/g, ""))) ||
        (u.userName && u.userName.toLowerCase() === lower),
    ) || null
  );
}

function isPrivateTarget(users, targetKey) {
  const row = findUserByAccountKey(users, targetKey);
  if (!row) return true;
  return row.settings && row.settings.privateAccount !== false;
}

router.get("/connections", async (req, res) => {
  if (!req.app.locals.mongoReady) {
    return res.status(503).json({ error: "MongoDB unavailable" });
  }
  try {
    const g = await loadGraphDoc();
    res.json(stateFromDoc(g));
  } catch (e) {
    console.error("[social get]", e);
    res.status(500).json({ error: "Failed to load social graph" });
  }
});

router.post("/follow", requireAuth, async (req, res) => {
  if (!req.app.locals.mongoReady) {
    return res.status(503).json({ error: "MongoDB unavailable" });
  }
  const { targetKey } = req.body || {};
  if (!targetKey) {
    return res.status(400).json({ error: "targetKey required" });
  }
  try {
    const users = await User.find().lean();
    const graph = await loadGraphDoc();
    let state = stateFromDoc(graph);
    const privateTarget = isPrivateTarget(users, targetKey);
    const { state: next, result } = sendFollowOrRequestWithUsers(
      state,
      users,
      req.accountKey,
      targetKey,
      privateTarget,
    );
    await saveGraph(graph, next);
    res.json({ result, state: stateFromDoc(graph) });
  } catch (e) {
    console.error("[social follow]", e);
    res.status(500).json({ error: "Follow failed" });
  }
});

router.post("/unfollow", requireAuth, async (req, res) => {
  if (!req.app.locals.mongoReady) {
    return res.status(503).json({ error: "MongoDB unavailable" });
  }
  const { targetKey } = req.body || {};
  if (!targetKey) {
    return res.status(400).json({ error: "targetKey required" });
  }
  try {
    const users = await User.find().lean();
    const graph = await loadGraphDoc();
    let state = stateFromDoc(graph);
    state = unfollowState(state, users, req.accountKey, targetKey);
    await saveGraph(graph, state);
    res.json({ state: stateFromDoc(graph) });
  } catch (e) {
    console.error("[social unfollow]", e);
    res.status(500).json({ error: "Unfollow failed" });
  }
});

router.post("/cancel-outgoing", requireAuth, async (req, res) => {
  if (!req.app.locals.mongoReady) {
    return res.status(503).json({ error: "MongoDB unavailable" });
  }
  const { targetKey } = req.body || {};
  if (!targetKey) {
    return res.status(400).json({ error: "targetKey required" });
  }
  try {
    const users = await User.find().lean();
    const graph = await loadGraphDoc();
    let state = stateFromDoc(graph);
    state = cancelOutgoingRequest(state, req.accountKey, targetKey, users);
    await saveGraph(graph, state);
    res.json({ state: stateFromDoc(graph) });
  } catch (e) {
    console.error("[social cancel]", e);
    res.status(500).json({ error: "Cancel failed" });
  }
});

router.post("/accept", requireAuth, async (req, res) => {
  if (!req.app.locals.mongoReady) {
    return res.status(503).json({ error: "MongoDB unavailable" });
  }
  const { fromKey } = req.body || {};
  if (!fromKey) {
    return res.status(400).json({ error: "fromKey required" });
  }
  try {
    const users = await User.find().lean();
    const graph = await loadGraphDoc();
    let state = stateFromDoc(graph);
    state = acceptFollowRequestState(state, users, req.accountKey, fromKey);
    await saveGraph(graph, state);
    res.json({ state: stateFromDoc(graph) });
  } catch (e) {
    console.error("[social accept]", e);
    res.status(500).json({ error: "Accept failed" });
  }
});

router.post("/reject", requireAuth, async (req, res) => {
  if (!req.app.locals.mongoReady) {
    return res.status(503).json({ error: "MongoDB unavailable" });
  }
  const { fromKey } = req.body || {};
  if (!fromKey) {
    return res.status(400).json({ error: "fromKey required" });
  }
  try {
    const users = await User.find().lean();
    const graph = await loadGraphDoc();
    let state = stateFromDoc(graph);
    state = cancelOutgoingRequest(state, fromKey, req.accountKey, users);
    await saveGraph(graph, state);
    res.json({ state: stateFromDoc(graph) });
  } catch (e) {
    console.error("[social reject]", e);
    res.status(500).json({ error: "Reject failed" });
  }
});

module.exports = router;
