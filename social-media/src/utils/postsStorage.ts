/** Read posts array from localStorage (shared by Home seed + Profile grid). */

import type { FeedPost } from "../types";

export function getPostsFromStorage(): FeedPost[] {
  try {
    const raw = localStorage.getItem("posts");
    const p = raw ? JSON.parse(raw) : [];
    return Array.isArray(p) ? (p as FeedPost[]) : [];
  } catch {
    return [];
  }
}
