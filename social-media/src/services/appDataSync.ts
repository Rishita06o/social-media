import { hasApiSession } from "../utils/authToken";

/**
 * Frontend chooses mode from env:
 * - `REACT_APP_MONGODB_URI` present -> API mode enabled
 * - missing/empty (or "none")      -> localStorage-only mode
 */
/**
 * Browser never connects to Mongo directly; this flag only controls whether
 * frontend is allowed to call backend REST endpoints.
 */

const API_BASE =
  (typeof process !== "undefined" &&
    process.env.REACT_APP_API_URL &&
    process.env.REACT_APP_API_URL.replace(/\/$/, "")) ||
  "http://localhost:4000";

/** When true, the app may call the backend for health + app-state sync (see USE_BACKEND_SYNC). */
export function isFrontendMongoConfigured(): boolean {
  const uri = process.env.REACT_APP_MONGODB_URI;
  if (typeof uri !== "string") return false;
  const normalized = uri.trim();
  if (!normalized) return false;
  return normalized.toLowerCase() !== "none";
}

/** localStorage keys included in the Mongo snapshot (shared app demo state). */
export const SYNCED_STORAGE_KEYS = [
  "users",
  "posts",
  "stories",
  "loggedUser",
  "pixora_feed_seed_version",
  "pixora_social_connections",
  "pixora_follow_requests_seen",
  "pixora_saved_posts",
  "pixora_user_settings",
] as const;

let mongoBackendAvailable = false;
let pushTimer: ReturnType<typeof setTimeout> | null = null;
const PUSH_DEBOUNCE_MS = 450;

export function isMongoBackendAvailable(): boolean {
  return mongoBackendAvailable;
}

function parseStoredValue(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return raw;
  }
}

export function collectAppStateForSync(): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const key of SYNCED_STORAGE_KEYS) {
    const raw = localStorage.getItem(key);
    if (raw == null) continue;
    out[key] = parseStoredValue(raw);
  }
  return out;
}

export function applyAppStateFromServer(data: Record<string, unknown>): void {
  if (!data || Object.keys(data).length === 0) {
    return;
  }
  for (const key of SYNCED_STORAGE_KEYS) {
    if (!(key in data)) {
      localStorage.removeItem(key);
      continue;
    }
    const v = data[key as string];
    if (v === undefined) continue;
    if (typeof v === "string") {
      localStorage.setItem(key, v);
    } else {
      try {
        localStorage.setItem(key, JSON.stringify(v));
      } catch {
        /* ignore */
      }
    }
  }
  window.dispatchEvent(new CustomEvent("pixora-remote-synced"));
}

async function fetchHealth(): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/api/health`, {
      method: "GET",
      credentials: "omit",
    });
    if (!res.ok) return false;
    const j = (await res.json()) as { mongodb?: boolean };
    return j.mongodb === true;
  } catch {
    return false;
  }
}

async function pullFromApi(): Promise<void> {
  const res = await fetch(`${API_BASE}/api/app-state`, {
    method: "GET",
    credentials: "omit",
  });
  if (!res.ok) return;
  const j = (await res.json()) as { data?: Record<string, unknown> };
  if (j.data && typeof j.data === "object") {
    applyAppStateFromServer(j.data);
  }
}

export async function pushAppStateToApi(): Promise<void> {
  if (!mongoBackendAvailable) return;
  const data = collectAppStateForSync();
  try {
    const res = await fetch(`${API_BASE}/api/app-state`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ data }),
      credentials: "omit",
    });
    if (res.status === 503) {
      mongoBackendAvailable = false;
    }
  } catch {
    mongoBackendAvailable = false;
  }
}

/** Clears debounce and sends immediately (e.g. before full page navigation). */
export async function flushAppStatePush(): Promise<void> {
  if (pushTimer != null) {
    clearTimeout(pushTimer);
    pushTimer = null;
  }
  if (
    isFrontendMongoConfigured() &&
    mongoBackendAvailable &&
    hasApiSession()
  ) {
    return;
  }
  await pushAppStateToApi();
}

/** Call after any write to synced localStorage keys (debounced PUT). */
export function scheduleAppStatePush(): void {
  /* Bulk snapshot only if not using authenticated REST (see backendApi). */
  if (
    isFrontendMongoConfigured() &&
    mongoBackendAvailable &&
    hasApiSession()
  ) {
    return;
  }
  if (!mongoBackendAvailable) return;
  if (pushTimer != null) clearTimeout(pushTimer);
  pushTimer = setTimeout(() => {
    pushTimer = null;
    void pushAppStateToApi();
  }, PUSH_DEBOUNCE_MS);
}

/**
 * Probe backend + hydrate from REST when MongoDB is up and
 * `REACT_APP_MONGODB_URI` is set.
 */
export async function initMongoSync(): Promise<void> {
  if (!isFrontendMongoConfigured()) {
    mongoBackendAvailable = false;
    return;
  }
  mongoBackendAvailable = await fetchHealth();
  if (!mongoBackendAvailable) return;
  try {
    const { hydrateClientFromRestApi } = await import("./backendApi");
    await hydrateClientFromRestApi();
  } catch {
    mongoBackendAvailable = false;
  }
}
