/**
 * Follow / follow-request graph stored in localStorage (client-only).
 * following[A] = account keys that A follows (accepted).
 * outgoing[A] = pending follow requests sent by A (waiting on target).
 * incoming[B] = account keys that requested to follow B.
 */

import {
  getAccountKey,
  getCanonicalAccountKey,
  getLoggedUser,
  getRegistryUsers,
  getUserSettings,
} from "./userProfile";
import { scheduleAppStatePush } from "../services/appDataSync";

const KEY = "pixora_social_connections";

/** Align a string key with the `users` registry + current session (fixes Alerts missing requests). */
function normalizeStorageKey(key) {
  if (!key) return "";
  const users = getRegistryUsers();
  const row = users.find((u) => getAccountKey(u) === key);
  if (row) return getAccountKey(row);
  const lu = getLoggedUser();
  if (lu) {
    const raw = getAccountKey(lu);
    const canon = getCanonicalAccountKey(lu);
    if (key === raw || key === canon) return canon || key;
  }
  return key;
}

function emptyState() {
  return { following: {}, outgoing: {}, incoming: {} };
}

export function loadConnectionsState() {
  try {
    const raw = localStorage.getItem(KEY);
    const s = raw ? JSON.parse(raw) : {};
    return {
      following:
        s.following && typeof s.following === "object" ? s.following : {},
      outgoing:
        s.outgoing && typeof s.outgoing === "object" ? s.outgoing : {},
      incoming:
        s.incoming && typeof s.incoming === "object" ? s.incoming : {},
    };
  } catch {
    return emptyState();
  }
}

function saveConnectionsState(state) {
  localStorage.setItem(KEY, JSON.stringify(state));
  scheduleAppStatePush();
  window.dispatchEvent(new CustomEvent("pixora-connections-changed"));
  window.dispatchEvent(new CustomEvent("pixora-notifications-changed"));
}

/** Last snapshot of incoming requester keys the user has opened in notifications (per account). */
const SEEN_INCOMING_KEY = "pixora_follow_requests_seen";

function loadSeenIncomingMap() {
  try {
    const raw = localStorage.getItem(SEEN_INCOMING_KEY);
    const o = raw ? JSON.parse(raw) : {};
    return o && typeof o === "object" ? o : {};
  } catch {
    return {};
  }
}

function saveSeenIncomingMap(map) {
  localStorage.setItem(SEEN_INCOMING_KEY, JSON.stringify(map));
  scheduleAppStatePush();
  window.dispatchEvent(new CustomEvent("pixora-notifications-changed"));
}

/**
 * Mark current pending incoming requests as "seen" (clears unread badge).
 * Call when the user opens the notification panel or the Requests tab.
 */
export function markIncomingFollowRequestsSeen(meKey) {
  const lu = getLoggedUser();
  const storeKey =
    (lu && getCanonicalAccountKey(lu)) || normalizeStorageKey(meKey || "");
  if (!storeKey) return;
  const incoming = getIncomingRequests(meKey || storeKey);
  const map = loadSeenIncomingMap();
  map[storeKey] = [...incoming];
  saveSeenIncomingMap(map);
}

/** Unread = incoming requester keys not yet in the last-seen snapshot. */
export function getUnreadIncomingFollowRequestCount(meKey) {
  if (!meKey) return 0;
  const incoming = getIncomingRequests(meKey);
  const map = loadSeenIncomingMap();
  const seen = new Set();
  const lu = getLoggedUser();
  const seenKeys = new Set([meKey, normalizeStorageKey(meKey)]);
  if (lu) {
    const canon = getCanonicalAccountKey(lu);
    const raw = getAccountKey(lu);
    if (
      meKey === canon ||
      meKey === raw ||
      normalizeStorageKey(meKey) === canon ||
      normalizeStorageKey(meKey) === raw
    ) {
      seenKeys.add(canon);
      seenKeys.add(raw);
    }
  }
  for (const sk of seenKeys) {
    if (Array.isArray(map[sk])) map[sk].forEach((x) => seen.add(x));
  }
  return incoming.filter((k) => !seen.has(k)).length;
}

function uniqPush(arr, id) {
  if (!arr.includes(id)) arr.push(id);
}

function removeFrom(arr, id) {
  const i = arr.indexOf(id);
  if (i >= 0) arr.splice(i, 1);
}

export function getFollowing(userKey) {
  if (!userKey) return [];
  const nk = normalizeStorageKey(userKey);
  const list = loadConnectionsState().following[nk];
  return Array.isArray(list) ? [...list] : [];
}

export function isFollowing(fromKey, toKey) {
  if (!fromKey || !toKey) return false;
  return getFollowing(normalizeStorageKey(fromKey)).includes(
    normalizeStorageKey(toKey),
  );
}

/** Same account id as used in connection storage (normalized). */
export function isSameConnectionKey(a, b) {
  if (!a || !b) return false;
  return normalizeStorageKey(a) === normalizeStorageKey(b);
}

/** Friends = mutual follows (you follow each other). Used for friends-only posts. */
export function areMutualFriends(userKeyA, userKeyB) {
  if (!userKeyA || !userKeyB) return false;
  if (isSameConnectionKey(userKeyA, userKeyB)) return true;
  return isFollowing(userKeyA, userKeyB) && isFollowing(userKeyB, userKeyA);
}

export function hasOutgoingRequest(fromKey, toKey) {
  if (!fromKey || !toKey) return false;
  const nf = normalizeStorageKey(fromKey);
  const nt = normalizeStorageKey(toKey);
  const list = loadConnectionsState().outgoing[nf];
  return Array.isArray(list) && list.includes(nt);
}

export function getIncomingRequests(userKey: string): string[] {
  if (!userKey) return [];
  const state = loadConnectionsState();
  const merged = new Set<string>();
  const keysToRead = new Set([userKey, normalizeStorageKey(userKey)]);
  const lu = getLoggedUser();
  if (lu) {
    const canon = getCanonicalAccountKey(lu);
    const raw = getAccountKey(lu);
    const forMe =
      userKey === canon ||
      userKey === raw ||
      normalizeStorageKey(userKey) === canon ||
      normalizeStorageKey(userKey) === raw;
    if (forMe) {
      keysToRead.add(canon);
      keysToRead.add(raw);
    }
  }
  for (const k of keysToRead) {
    if (!k) continue;
    const list = state.incoming[k];
    if (Array.isArray(list))
      list.forEach((id: string) => merged.add(String(id)));
  }
  return [...merged];
}

/** How many accounts follow this user (accepted). */
export function getFollowersCount(forUserKey) {
  if (!forUserKey) return 0;
  const { following } = loadConnectionsState();
  const target = normalizeStorageKey(forUserKey);
  let n = 0;
  for (const k of Object.keys(following)) {
    const list = following[k];
    if (!Array.isArray(list)) continue;
    if (
      list.some(
        (id) => normalizeStorageKey(String(id)) === target,
      )
    ) {
      n += 1;
    }
  }
  return n;
}

/** Mutual: both follow each other. */
export function getMutualConnectionCount(userKey) {
  if (!userKey) return 0;
  const mine = getFollowing(userKey);
  let mutual = 0;
  for (const other of mine) {
    if (isFollowing(other, userKey)) mutual += 1;
  }
  return mutual;
}

export function getConnectionStats(userKey) {
  if (!userKey) {
    return {
      following: 0,
      followers: 0,
      mutual: 0,
      pendingIncoming: 0,
      pendingOutgoing: 0,
    };
  }
  const following = getFollowing(userKey).length;
  const followers = getFollowersCount(userKey);
  const mutual = getMutualConnectionCount(userKey);
  const state = loadConnectionsState();
  const nk = normalizeStorageKey(userKey);
  const out = state.outgoing[nk];
  return {
    following,
    followers,
    mutual,
    pendingIncoming: getIncomingRequests(userKey).length,
    pendingOutgoing: Array.isArray(out) ? out.length : 0,
  };
}

/**
 * Follow or enqueue a request. Uses target's privacy setting.
 * @returns {"following"|"pending"|"noop"|"self"}
 */
export function sendFollowOrRequest(fromKey, toKey) {
  const nf = normalizeStorageKey(fromKey);
  const nt = normalizeStorageKey(toKey);
  if (!nf || !nt || nf === nt) return "self";
  const state = loadConnectionsState();
  const f = state.following[nf] || [];
  if (f.includes(nt)) return "noop";
  const out = state.outgoing[nf] || [];
  if (out.includes(nt)) return "noop";

  const privateTarget = !!getUserSettings(nt).privateAccount;

  if (!privateTarget) {
    state.following[nf] = [...f, nt];
    saveConnectionsState(state);
    return "following";
  }

  state.outgoing[nf] = [...out, nt];
  const inc = state.incoming[nt] || [];
  state.incoming[nt] = [...inc, nf];
  saveConnectionsState(state);
  return "pending";
}

export function cancelOutgoingRequest(fromKey, toKey) {
  const nf = normalizeStorageKey(fromKey);
  const nt = normalizeStorageKey(toKey);
  if (!nf || !nt) return;
  const state = loadConnectionsState();
  const out = state.outgoing[nf];
  if (!Array.isArray(out) || !out.includes(nt)) return;
  removeFrom(out, nt);
  if (out.length === 0) delete state.outgoing[nf];
  const inc = state.incoming[nt];
  if (Array.isArray(inc)) {
    removeFrom(inc, nf);
    if (inc.length === 0) delete state.incoming[nt];
  }
  saveConnectionsState(state);
}

/** Target accepts: requester now follows target. */
export function acceptFollowRequest(targetKey, fromKey) {
  if (!targetKey || !fromKey) return;
  const nf = normalizeStorageKey(fromKey);
  const state = loadConnectionsState();
  const targetBuckets = [
    normalizeStorageKey(targetKey),
    targetKey,
  ];
  const lu = getLoggedUser();
  if (lu) {
    targetBuckets.push(getCanonicalAccountKey(lu), getAccountKey(lu));
  }
  const uniqueTargets = [...new Set(targetBuckets.filter(Boolean))];

  let tb = null;
  let fromInList = null;
  for (const t of uniqueTargets) {
    const inc = state.incoming[t];
    if (!Array.isArray(inc)) continue;
    if (inc.includes(nf)) {
      tb = t;
      fromInList = nf;
      break;
    }
    if (inc.includes(fromKey)) {
      tb = t;
      fromInList = fromKey;
      break;
    }
  }
  if (tb == null || fromInList == null) return;

  const inc = state.incoming[tb];
  removeFrom(inc, fromInList);
  if (inc.length === 0) delete state.incoming[tb];

  const out = state.outgoing[nf];
  if (Array.isArray(out)) {
    removeFrom(out, normalizeStorageKey(targetKey));
    removeFrom(out, targetKey);
    if (out.length === 0) delete state.outgoing[nf];
  }
  const followTo = normalizeStorageKey(targetKey);
  const f = state.following[nf] || [];
  uniqPush(f, followTo);
  state.following[nf] = f;
  saveConnectionsState(state);
}

export function rejectFollowRequest(targetKey, fromKey) {
  cancelOutgoingRequest(fromKey, targetKey);
}

export function unfollow(fromKey, toKey) {
  const nf = normalizeStorageKey(fromKey);
  const nt = normalizeStorageKey(toKey);
  if (!nf || !nt) return;
  const state = loadConnectionsState();
  const f = state.following[nf];
  if (!Array.isArray(f) || !f.includes(nt)) return;
  removeFrom(f, nt);
  if (f.length === 0) delete state.following[nf];
  saveConnectionsState(state);
}

/** Filter registry list for discover UI; excludes self. */
export function filterUsersForDiscovery(registryUsers, meKey, searchQuery) {
  const q = String(searchQuery || "")
    .trim()
    .toLowerCase();
  const myNorm = normalizeStorageKey(meKey);
  return (registryUsers || []).filter((u) => {
    const key = getAccountKey(u);
    if (!key || normalizeStorageKey(key) === myNorm) return false;
    if (!q) return true;
    const name = (u.userName || "").toLowerCase();
    const full = (u.fullName || "").toLowerCase();
    const email = (u.email || "").toLowerCase();
    const num = String(u.number || "");
    return (
      name.includes(q) ||
      full.includes(q) ||
      email.includes(q) ||
      num.includes(q)
    );
  });
}
