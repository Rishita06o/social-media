/**
 * REST client — used only when `isRestApiEnabled()` (Mongo URL on frontend + DB up).
 */

import type { FeedPost } from "../types";
import {
  isFrontendMongoConfigured,
  isMongoBackendAvailable,
} from "./appDataSync";
import {
  getAuthToken,
  setAuthToken,
} from "../utils/authToken";

const API_BASE =
  (typeof process !== "undefined" &&
    process.env.REACT_APP_API_URL &&
    process.env.REACT_APP_API_URL.replace(/\/$/, "")) ||
  "http://localhost:4000";

export { getAuthToken, setAuthToken } from "../utils/authToken";

/** Mongo env + server DB up (hydrate / public GETs). */
export function isRestApiBackendReady(): boolean {
  return isFrontendMongoConfigured() && isMongoBackendAvailable();
}

/** Authenticated REST (mutations: posts, stories, social). */
export function isRestApiEnabled(): boolean {
  return isRestApiBackendReady() && !!getAuthToken();
}

function authHeaders(): HeadersInit {
  const t = getAuthToken();
  const h: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (t) h.Authorization = `Bearer ${t}`;
  return h;
}

function applySocialState(state: {
  following: Record<string, string[]>;
  outgoing: Record<string, string[]>;
  incoming: Record<string, string[]>;
}) {
  localStorage.setItem("pixora_social_connections", JSON.stringify(state));
  window.dispatchEvent(new CustomEvent("pixora-connections-changed"));
  window.dispatchEvent(new CustomEvent("pixora-notifications-changed"));
}

export async function apiRegister(body: Record<string, unknown>) {
  const res = await fetch(`${API_BASE}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as {
    error?: string;
    user?: unknown;
    token?: string;
  };
  if (!res.ok) throw new Error(data.error || "Registration failed");
  return data;
}

/** Refresh `users` in localStorage from GET /api/users (after signup, etc.). */
export async function refreshUsersRegistryFromApi(): Promise<void> {
  if (!isFrontendMongoConfigured() || !isMongoBackendAvailable()) return;
  const users = await apiGetUsers();
  if (!users) return;
  const cleaned = users.map((u) => {
    const { settings: _s, passwordHash: _p, ...rest } = u as Record<
      string,
      unknown
    >;
    return rest;
  });
  localStorage.setItem("users", JSON.stringify(cleaned));
}

export async function apiLogin(identifier: string, password: string) {
  const res = await fetch(`${API_BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ identifier, password }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    error?: string;
    user?: Record<string, unknown>;
    token?: string;
  };
  if (!res.ok) throw new Error(data.error || "Login failed");
  if (data.token) setAuthToken(data.token);
  if (data.user) {
    localStorage.setItem("loggedUser", JSON.stringify(data.user));
  }
  return data;
}

export async function apiLogout() {
  try {
    await fetch(`${API_BASE}/api/auth/logout`, {
      method: "POST",
      headers: authHeaders(),
    });
  } catch {
    /* ignore */
  }
  setAuthToken(null);
}

export async function apiFetchMe() {
  const res = await fetch(`${API_BASE}/api/auth/me`, {
    headers: authHeaders(),
  });
  if (res.status === 401) {
    setAuthToken(null);
    return null;
  }
  if (!res.ok) return null;
  const data = (await res.json()) as { user?: Record<string, unknown> };
  return data.user || null;
}

export async function apiGetUsers(): Promise<Record<string, unknown>[] | null> {
  const res = await fetch(`${API_BASE}/api/users`);
  if (!res.ok) return null;
  const data = (await res.json()) as { users?: Record<string, unknown>[] };
  return data.users ?? null;
}

export async function apiGetPosts(): Promise<FeedPost[] | null> {
  const res = await fetch(`${API_BASE}/api/posts`);
  if (!res.ok) return null;
  const data = (await res.json()) as { posts?: FeedPost[] };
  return data.posts ?? null;
}

export async function apiGetStories(): Promise<unknown[] | null> {
  const res = await fetch(`${API_BASE}/api/stories`);
  if (!res.ok) return null;
  const data = (await res.json()) as { stories?: unknown[] };
  return data.stories ?? null;
}

export async function apiGetSocialConnections(): Promise<{
  following: Record<string, string[]>;
  outgoing: Record<string, string[]>;
  incoming: Record<string, string[]>;
} | null> {
  const res = await fetch(`${API_BASE}/api/social/connections`);
  if (!res.ok) return null;
  return (await res.json()) as {
    following: Record<string, string[]>;
    outgoing: Record<string, string[]>;
    incoming: Record<string, string[]>;
  };
}

let postsDebounce: ReturnType<typeof setTimeout> | null = null;
let storiesDebounce: ReturnType<typeof setTimeout> | null = null;
const DEBOUNCE_MS = 400;

export function schedulePostsRestSync(posts: FeedPost[]) {
  if (!isRestApiEnabled() || !getAuthToken()) return;
  if (postsDebounce != null) clearTimeout(postsDebounce);
  postsDebounce = setTimeout(() => {
    postsDebounce = null;
    void fetch(`${API_BASE}/api/posts`, {
      method: "PUT",
      headers: authHeaders(),
      body: JSON.stringify({ posts }),
    }).catch(() => undefined);
  }, DEBOUNCE_MS);
}

export function scheduleStoriesRestSync(stories: unknown[]) {
  if (!isRestApiEnabled() || !getAuthToken()) return;
  if (storiesDebounce != null) clearTimeout(storiesDebounce);
  storiesDebounce = setTimeout(() => {
    storiesDebounce = null;
    void fetch(`${API_BASE}/api/stories`, {
      method: "PUT",
      headers: authHeaders(),
      body: JSON.stringify({ stories }),
    }).catch(() => undefined);
  }, DEBOUNCE_MS);
}

function ensurePostsResponse(
  data: { error?: string; posts?: FeedPost[] },
  fallbackMessage: string,
) {
  if (!Array.isArray(data.posts)) {
    throw new Error(data.error || fallbackMessage);
  }
  return data.posts;
}

export async function apiLikePost(postId: string | number): Promise<FeedPost[]> {
  const res = await fetch(`${API_BASE}/api/posts/${postId}/like`, {
    method: "POST",
    headers: authHeaders(),
  });
  const data = (await res.json().catch(() => ({}))) as {
    error?: string;
    posts?: FeedPost[];
  };
  if (!res.ok) throw new Error(data.error || "Like failed");
  return ensurePostsResponse(data, "Like failed");
}

export async function apiUpdatePost(
  postId: string | number,
  text: string,
): Promise<FeedPost[]> {
  const res = await fetch(`${API_BASE}/api/posts/${postId}`, {
    method: "PATCH",
    headers: authHeaders(),
    body: JSON.stringify({ text }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    error?: string;
    posts?: FeedPost[];
  };
  if (!res.ok) throw new Error(data.error || "Post update failed");
  return ensurePostsResponse(data, "Post update failed");
}

export async function apiDeletePost(postId: string | number): Promise<FeedPost[]> {
  const res = await fetch(`${API_BASE}/api/posts/${postId}`, {
    method: "DELETE",
    headers: authHeaders(),
  });
  const data = (await res.json().catch(() => ({}))) as {
    error?: string;
    posts?: FeedPost[];
  };
  if (!res.ok) throw new Error(data.error || "Post delete failed");
  return ensurePostsResponse(data, "Post delete failed");
}

export async function apiSetPostVisibility(
  postId: string | number,
  visibility: "public" | "friends",
): Promise<FeedPost[]> {
  const res = await fetch(`${API_BASE}/api/posts/${postId}/visibility`, {
    method: "PATCH",
    headers: authHeaders(),
    body: JSON.stringify({ visibility }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    error?: string;
    posts?: FeedPost[];
  };
  if (!res.ok) throw new Error(data.error || "Visibility update failed");
  return ensurePostsResponse(data, "Visibility update failed");
}

export async function apiAddComment(
  postId: string | number,
  text: string,
): Promise<FeedPost[]> {
  const res = await fetch(`${API_BASE}/api/posts/${postId}/comments`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({ text }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    error?: string;
    posts?: FeedPost[];
  };
  if (!res.ok) throw new Error(data.error || "Add comment failed");
  return ensurePostsResponse(data, "Add comment failed");
}

export async function apiDeleteComment(
  postId: string | number,
  commentId: string | number,
): Promise<FeedPost[]> {
  const res = await fetch(`${API_BASE}/api/posts/${postId}/comments/${commentId}`, {
    method: "DELETE",
    headers: authHeaders(),
  });
  const data = (await res.json().catch(() => ({}))) as {
    error?: string;
    posts?: FeedPost[];
  };
  if (!res.ok) throw new Error(data.error || "Delete comment failed");
  return ensurePostsResponse(data, "Delete comment failed");
}

export async function apiAddReply(
  postId: string | number,
  commentId: string | number,
  text: string,
): Promise<FeedPost[]> {
  const res = await fetch(
    `${API_BASE}/api/posts/${postId}/comments/${commentId}/replies`,
    {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({ text }),
    },
  );
  const data = (await res.json().catch(() => ({}))) as {
    error?: string;
    posts?: FeedPost[];
  };
  if (!res.ok) throw new Error(data.error || "Add reply failed");
  return ensurePostsResponse(data, "Add reply failed");
}

export async function apiDeleteReply(
  postId: string | number,
  commentId: string | number,
  replyId: string | number,
): Promise<FeedPost[]> {
  const res = await fetch(
    `${API_BASE}/api/posts/${postId}/comments/${commentId}/replies/${replyId}`,
    {
      method: "DELETE",
      headers: authHeaders(),
    },
  );
  const data = (await res.json().catch(() => ({}))) as {
    error?: string;
    posts?: FeedPost[];
  };
  if (!res.ok) throw new Error(data.error || "Delete reply failed");
  return ensurePostsResponse(data, "Delete reply failed");
}

export async function apiSocialFollow(targetKey: string) {
  const res = await fetch(`${API_BASE}/api/social/follow`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({ targetKey }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    error?: string;
    result?: string;
    state?: {
      following: Record<string, string[]>;
      outgoing: Record<string, string[]>;
      incoming: Record<string, string[]>;
    };
  };
  if (!res.ok) throw new Error(data.error || "Follow failed");
  if (data.state) applySocialState(data.state);
  return data.result as "following" | "pending" | "noop" | "self" | undefined;
}

export async function apiSocialUnfollow(targetKey: string) {
  const res = await fetch(`${API_BASE}/api/social/unfollow`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({ targetKey }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    error?: string;
    state?: {
      following: Record<string, string[]>;
      outgoing: Record<string, string[]>;
      incoming: Record<string, string[]>;
    };
  };
  if (!res.ok) throw new Error(data.error || "Unfollow failed");
  if (data.state) applySocialState(data.state);
}

export async function apiSocialCancelOutgoing(targetKey: string) {
  const res = await fetch(`${API_BASE}/api/social/cancel-outgoing`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({ targetKey }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    error?: string;
    state?: {
      following: Record<string, string[]>;
      outgoing: Record<string, string[]>;
      incoming: Record<string, string[]>;
    };
  };
  if (!res.ok) throw new Error(data.error || "Cancel failed");
  if (data.state) applySocialState(data.state);
}

export async function apiSocialAccept(fromKey: string) {
  const res = await fetch(`${API_BASE}/api/social/accept`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({ fromKey }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    error?: string;
    state?: {
      following: Record<string, string[]>;
      outgoing: Record<string, string[]>;
      incoming: Record<string, string[]>;
    };
  };
  if (!res.ok) throw new Error(data.error || "Accept failed");
  if (data.state) applySocialState(data.state);
}

export async function apiSocialReject(fromKey: string) {
  const res = await fetch(`${API_BASE}/api/social/reject`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({ fromKey }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    error?: string;
    state?: {
      following: Record<string, string[]>;
      outgoing: Record<string, string[]>;
      incoming: Record<string, string[]>;
    };
  };
  if (!res.ok) throw new Error(data.error || "Reject failed");
  if (data.state) applySocialState(data.state);
}

/** Load users, posts, stories, social + optional session user into localStorage. */
export async function hydrateClientFromRestApi(): Promise<void> {
  if (!isRestApiBackendReady()) return;

  const token = getAuthToken();
  if (token) {
    const me = await apiFetchMe();
    if (me) {
      const { settings: _s, passwordHash: _p, ...rest } = me as Record<
        string,
        unknown
      >;
      localStorage.setItem("loggedUser", JSON.stringify(rest));
    } else {
      localStorage.removeItem("loggedUser");
    }
  }

  const [users, posts, stories, social] = await Promise.all([
    apiGetUsers(),
    apiGetPosts(),
    apiGetStories(),
    apiGetSocialConnections(),
  ]);

  if (users) {
    const cleaned = users.map((u) => {
      const { settings: _s, passwordHash: _p, ...rest } = u as Record<
        string,
        unknown
      >;
      return rest;
    });
    localStorage.setItem("users", JSON.stringify(cleaned));
  }

  if (posts && posts.length >= 0) {
    localStorage.setItem("posts", JSON.stringify(posts));
  }

  if (stories) {
    localStorage.setItem("stories", JSON.stringify(stories));
  }

  if (social) {
    applySocialState(social);
  }

  if (users) {
    const settingsMap: Record<string, Record<string, unknown>> = {};
    for (const u of users) {
      const o = u as {
        email?: string;
        number?: string;
        userName?: string;
        settings?: Record<string, unknown>;
      };
      const k = o.email || o.number || o.userName;
      if (k && o.settings && typeof o.settings === "object") {
        settingsMap[k] = {
          privateAccount: o.settings.privateAccount !== false,
          emailNotifications: o.settings.emailNotifications !== false,
          pushNotifications: o.settings.pushNotifications !== false,
        };
      }
    }
    if (Object.keys(settingsMap).length > 0) {
      localStorage.setItem(
        "pixora_user_settings",
        JSON.stringify(settingsMap),
      );
    }
  }

  window.dispatchEvent(new CustomEvent("pixora-remote-synced"));
}
