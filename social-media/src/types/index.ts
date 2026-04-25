/** Shared domain types for Pixora (localStorage-backed demo). */

export type PostVisibility = "public" | "friends";

export interface FeedCommentReply {
  id: number | string;
  userName: string;
  authorKey?: string;
  text: string;
}

/** Comment or reply — used for delete permission checks */
export type FeedCommentOrReply = FeedComment | FeedCommentReply;

export interface FeedComment {
  id: number | string;
  userName: string;
  authorKey?: string;
  text: string;
  replies: FeedCommentReply[];
}

export interface FeedPost {
  id: number | string;
  userName: string;
  email: string;
  text?: string;
  image?: string | null;
  video?: string;
  poster?: string;
  likes: string[];
  comments: FeedComment[];
  visibility?: PostVisibility;
}

export interface RegistryUser {
  email?: string;
  number?: string;
  userName?: string;
  password?: string;
  fullName?: string;
  avatarUrl?: string;
  bio?: string;
  website?: string;
  birthMonth?: string;
  birthDay?: string;
  birthYear?: string;
  followers?: unknown[];
  following?: unknown[];
}

export interface StoryItem {
  id: number;
  image: string;
  email: string;
  userName?: string;
}

export type ToastVariant = "info" | "success" | "error";

export interface ToastContextValue {
  toast: (message: string, variant?: ToastVariant) => void;
  confirmToast: (
    message: string,
    onConfirm: () => void,
    options?: { confirmLabel?: string; cancelLabel?: string },
  ) => void;
}
