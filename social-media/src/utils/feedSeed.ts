import {
  DEFAULT_FEED_POSTS,
  FEED_SEED_VERSION,
} from "../data/defaultFeedPosts";
import { scheduleAppStatePush } from "../services/appDataSync";

const VERSION_KEY = "pixora_feed_seed_version";

function afterPostsSeedWrite() {
  scheduleAppStatePush();
}

function isSeedOnlyCatalog(parsed) {
  return (
    Array.isArray(parsed) &&
    parsed.length > 0 &&
    parsed.every((p) => p && String(p.id).startsWith("seed-"))
  );
}

/**
 * Load posts from localStorage, or seed catalog.
 * Replaces with the full default catalog when: empty, invalid, version mismatch
 * (seed-only), or seed-only feed is shorter than the current catalog (fixes stuck 3-post feeds).
 */
export function loadSeedPosts() {
  try {
    const storedVer = localStorage.getItem(VERSION_KEY);
    const raw = localStorage.getItem("posts");
    const parsed = raw ? JSON.parse(raw) : [];

    if (!Array.isArray(parsed)) {
      localStorage.setItem(VERSION_KEY, String(FEED_SEED_VERSION));
      localStorage.setItem("posts", JSON.stringify(DEFAULT_FEED_POSTS));
      afterPostsSeedWrite();
      return DEFAULT_FEED_POSTS;
    }

    if (parsed.length === 0) {
      localStorage.setItem(VERSION_KEY, String(FEED_SEED_VERSION));
      localStorage.setItem("posts", JSON.stringify(DEFAULT_FEED_POSTS));
      afterPostsSeedWrite();
      return DEFAULT_FEED_POSTS;
    }

    const seedOnly = isSeedOnlyCatalog(parsed);
    const versionOutdated = storedVer !== String(FEED_SEED_VERSION);
    const incompleteSeedCatalog =
      seedOnly && parsed.length < DEFAULT_FEED_POSTS.length;

    if (seedOnly && (versionOutdated || incompleteSeedCatalog)) {
      localStorage.setItem(VERSION_KEY, String(FEED_SEED_VERSION));
      localStorage.setItem("posts", JSON.stringify(DEFAULT_FEED_POSTS));
      afterPostsSeedWrite();
      return DEFAULT_FEED_POSTS;
    }

    if (storedVer !== String(FEED_SEED_VERSION)) {
      localStorage.setItem(VERSION_KEY, String(FEED_SEED_VERSION));
      afterPostsSeedWrite();
    }
    return parsed;
  } catch {
    localStorage.setItem(VERSION_KEY, String(FEED_SEED_VERSION));
    localStorage.setItem("posts", JSON.stringify(DEFAULT_FEED_POSTS));
    afterPostsSeedWrite();
    return DEFAULT_FEED_POSTS;
  }
}
