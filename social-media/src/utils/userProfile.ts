/** Helpers for logged-in user profile + saved posts (localStorage). */

import type { RegistryUser } from "../types";
import { scheduleAppStatePush } from "../services/appDataSync";

export function getLoggedUser(): RegistryUser | null {
  try {
    const raw = localStorage.getItem("loggedUser");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/** All registered accounts (sign-up + profile fields like `avatarUrl`). */
export function getRegistryUsers(): RegistryUser[] {
  try {
    const raw = localStorage.getItem("users");
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

/** Stable account id used as post `email` key: email, phone, or username. */
export function getAccountKey(user: RegistryUser | null | undefined) {
  if (!user) return "";
  return user.email || user.number || user.userName || "";
}

/**
 * Same identity as {@link getAccountKey} but always aligned with the `users` registry row.
 * Fixes mismatches when `loggedUser` omits email but registry has it (different key order).
 */
export function getCanonicalAccountKey(user: RegistryUser | null | undefined) {
  if (!user) return "";
  const users = getRegistryUsers();
  const match = users.find((u) => matchRegistryUser(u, user));
  return getAccountKey(match || user);
}

/** Find a registered user by email, phone digits, or username (login / forgot-password). */
export function findRegisteredUserByIdentifier(
  raw: string,
): RegistryUser | null {
  const users = getRegistryUsers();
  if (!Array.isArray(users) || users.length === 0) return null;
  const trimmed = String(raw).trim();
  if (!trimmed) return null;
  const lower = trimmed.toLowerCase();
  const digits = trimmed.replace(/\D/g, "");
  return (
    users.find((u) => {
      if (u.email && u.email.toLowerCase() === lower) return true;
      if (u.userName && u.userName.toLowerCase() === lower) return true;
      if (u.number && (u.number === digits || u.number === trimmed)) return true;
      return false;
    }) || null
  );
}

/** Update password for the row matching `userName` in the `users` registry. */
export function updateRegisteredUserPassword(
  userName: string,
  newPassword: string,
) {
  if (!userName || newPassword == null) return false;
  const users = getRegistryUsers();
  let replaced = false;
  const next = users.map((u) => {
    if (u.userName === userName) {
      replaced = true;
      return { ...u, password: newPassword };
    }
    return u;
  });
  if (!replaced) return false;
  try {
    localStorage.setItem("users", JSON.stringify(next));
    scheduleAppStatePush();
    return true;
  } catch {
    return false;
  }
}

/**
 * Avatar URL for a feed author. `authorKey` is post.email (email | phone | username used as id).
 */
export function getAvatarUrlForAuthor(
  authorKey: string | null | undefined,
  userName: string | undefined,
  loggedUser: RegistryUser | null | undefined,
  registryUsers?: RegistryUser[],
) {
  const reg = registryUsers || getRegistryUsers();
  if (loggedUser?.avatarUrl) {
    const uk = loggedUser.email || loggedUser.number || loggedUser.userName;
    if (authorKey && uk === authorKey) return loggedUser.avatarUrl;
  }
  const match = reg.find((u) => {
    if (authorKey) {
      if (u.email && u.email === authorKey) return true;
      if (u.number != null && String(u.number) === String(authorKey)) return true;
      if (u.userName && u.userName === authorKey) return true;
    }
    if (userName && u.userName === userName) return true;
    return false;
  });
  return match?.avatarUrl || null;
}

function matchRegistryUser(u: RegistryUser, ref: RegistryUser | null | undefined) {
  if (!ref) return false;
  if (ref.email && u.email && ref.email.toLowerCase() === u.email.toLowerCase()) {
    return true;
  }
  if (ref.number && u.number && String(u.number) === String(ref.number)) {
    return true;
  }
  if (
    ref.userName &&
    u.userName &&
    ref.userName.toLowerCase() === u.userName.toLowerCase()
  ) {
    return true;
  }
  return false;
}

/** Persist profile and sync the same object into `users` when the account exists. */
export function saveLoggedUserProfile(
  nextUser: RegistryUser,
  previousUser: RegistryUser | null | undefined,
) {
  localStorage.setItem("loggedUser", JSON.stringify(nextUser));
  try {
    const users = JSON.parse(localStorage.getItem("users") || "[]");
    if (!Array.isArray(users)) return;
    const idx = users.findIndex((u) => matchRegistryUser(u, previousUser));
    if (idx >= 0) {
      users[idx] = { ...users[idx], ...nextUser };
      localStorage.setItem("users", JSON.stringify(users));
    }
  } catch {
    /* ignore */
  }

  // Username-only accounts use userName as post owner key; keep posts aligned if handle changes.
  try {
    const oldKey =
      previousUser?.email ||
      previousUser?.number ||
      previousUser?.userName;
    const newKey =
      nextUser?.email || nextUser?.number || nextUser?.userName;
    if (
      oldKey &&
      newKey &&
      oldKey !== newKey &&
      !previousUser?.email &&
      !previousUser?.number
    ) {
      const posts = JSON.parse(localStorage.getItem("posts") || "[]");
      const stories = JSON.parse(localStorage.getItem("stories") || "[]");
      const fix = (p) =>
        p.email === oldKey ? { ...p, email: newKey } : p;
      localStorage.setItem(
        "posts",
        JSON.stringify(Array.isArray(posts) ? posts.map(fix) : posts),
      );
      localStorage.setItem(
        "stories",
        JSON.stringify(Array.isArray(stories) ? stories.map(fix) : stories),
      );
    }
  } catch {
    /* ignore */
  }
  scheduleAppStatePush();
}

const SAVED_KEY = "pixora_saved_posts";

export function getSavedPostIds(userKey) {
  if (!userKey) return [];
  try {
    const raw = localStorage.getItem(SAVED_KEY);
    const all = raw ? JSON.parse(raw) : {};
    const list = all[userKey];
    return Array.isArray(list) ? list.map(String) : [];
  } catch {
    return [];
  }
}

export function toggleSavedPost(userKey, postId) {
  if (!userKey) return;
  const id = String(postId);
  try {
    const raw = localStorage.getItem(SAVED_KEY);
    const all = raw ? JSON.parse(raw) : {};
    if (typeof all !== "object" || all === null) return;
    const list = new Set((all[userKey] || []).map(String));
    if (list.has(id)) list.delete(id);
    else list.add(id);
    all[userKey] = [...list];
    localStorage.setItem(SAVED_KEY, JSON.stringify(all));
    scheduleAppStatePush();
  } catch {
    /* ignore */
  }
}

export function isPostSaved(userKey, postId) {
  return getSavedPostIds(userKey).includes(String(postId));
}

const SETTINGS_KEY = "pixora_user_settings";

const DEFAULT_SETTINGS = {
  /** When true, others must send a follow request (shows in Alerts). */
  privateAccount: true,
  emailNotifications: true,
  pushNotifications: true,
};

export function getUserSettings(userKey) {
  if (!userKey) return { ...DEFAULT_SETTINGS };
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    const all = raw ? JSON.parse(raw) : {};
    const row = all[userKey];
    return {
      ...DEFAULT_SETTINGS,
      ...(row && typeof row === "object" ? row : {}),
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveUserSettings(userKey, settings) {
  if (!userKey) return;
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    const all = raw ? JSON.parse(raw) : {};
    all[userKey] = { ...getUserSettings(userKey), ...settings };
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(all));
    scheduleAppStatePush();
  } catch {
    /* ignore */
  }
}

