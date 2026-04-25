/** Shared auth / contact validation helpers (no I/O). */

export function digitsOnly(value) {
  return String(value).replace(/\D/g, "");
}

/** Quick check used to decide email vs phone path. */
export function isEmailLike(value) {
  return /\S+@\S+\.\S+/.test(String(value).trim());
}

/** Stricter email format for sign-up validation. */
export function isValidEmailFormat(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value).trim());
}
