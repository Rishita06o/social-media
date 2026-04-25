import React from "react";

export interface UserAvatarProps {
  src?: string | null;
  displayName?: string;
  variant?: "card" | "flat";
  className?: string;
}

/**
 * Circular avatar: image or first letter of display name.
 * `variant`: card = gradient ring (feed); flat = story header bar
 */
export default function UserAvatar({
  src,
  displayName,
  variant = "card",
  className = "h-9 w-9 text-[12px]",
}: UserAvatarProps) {
  const initial = displayName ? displayName[0].toUpperCase() : "U";
  const shell =
    variant === "flat"
      ? "border border-pixora-stroke/60 bg-pixora-raised font-bold"
      : "border border-pixora-stroke/80 bg-gradient-to-br from-pixora-raised to-pixora-deep font-bold shadow-inner";
  return (
    <div
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full ${shell} ${className}`}
    >
      {src ? (
        <img src={src} alt="" className="h-full w-full object-cover" />
      ) : (
        <span className="flex h-full w-full items-center justify-center">
          {initial}
        </span>
      )}
    </div>
  );
}
