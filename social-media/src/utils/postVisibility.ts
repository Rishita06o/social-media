import { areMutualFriends } from "./socialConnections";
import type { FeedPost } from "../types";

/**
 * Who can see a feed post.
 * - `public` (default): everyone.
 * - `friends`: author + accounts that are mutual friends with the author.
 */
export function canViewerSeePost(
  post: FeedPost | null | undefined,
  viewerAccountKey: string,
) {
  if (!post || viewerAccountKey == null || viewerAccountKey === "") {
    return false;
  }
  const visibility = post.visibility === "friends" ? "friends" : "public";
  if (visibility !== "friends") return true;
  return areMutualFriends(post.email, viewerAccountKey);
}
