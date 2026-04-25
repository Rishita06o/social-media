import React from "react";
import { UserPlus, Clock } from "lucide-react";
import { getAccountKey } from "../../utils/userProfile";
import type { RegistryUser, ToastVariant } from "../../types";
import {
  isFollowing,
  hasOutgoingRequest,
  sendFollowOrRequest,
  cancelOutgoingRequest,
  acceptFollowRequest,
  rejectFollowRequest,
  unfollow,
} from "../../utils/socialConnections";
import {
  isRestApiEnabled,
  apiSocialFollow,
  apiSocialUnfollow,
  apiSocialCancelOutgoing,
  apiSocialAccept,
  apiSocialReject,
} from "../../services/backendApi";
import UserAvatar from "./UserAvatar";

function displayLabel(u: RegistryUser) {
  return u.fullName?.trim() || u.userName || u.email || "User";
}

export interface ConnectionUserRowProps {
  u: RegistryUser;
  meKey: string;
  onUpdate: () => void;
  toast: (message: string, variant?: ToastVariant) => void;
  showIncomingActions?: boolean;
  fromKeyIncoming?: string;
  compact?: boolean;
}

/**
 * Row for discover / requests: shows avatar, name, and follow or request actions.
 */
export default function ConnectionUserRow({
  u,
  meKey,
  onUpdate,
  toast,
  showIncomingActions,
  fromKeyIncoming,
  compact,
}: ConnectionUserRowProps) {
  const key = getAccountKey(u);
  const following = isFollowing(meKey, key);
  const pending = hasOutgoingRequest(meKey, key);
  const avatarUrl = u.avatarUrl || null;
  const label = displayLabel(u);

  const primary = () => {
    if (showIncomingActions && fromKeyIncoming) {
      return (
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            className="pixora-btn-primary rounded-lg px-2.5 py-1 text-[11px] sm:px-3 sm:text-xs"
            onClick={async () => {
              try {
                if (isRestApiEnabled()) {
                  await apiSocialAccept(fromKeyIncoming);
                } else {
                  acceptFollowRequest(meKey, fromKeyIncoming);
                }
                toast("You accepted the follow request.", "success");
                onUpdate();
              } catch (err) {
                toast(
                  err instanceof Error ? err.message : "Could not accept.",
                  "error",
                );
              }
            }}
          >
            Accept
          </button>
          <button
            type="button"
            className="pixora-btn-ghost rounded-lg px-2.5 py-1 text-[11px] sm:px-3 sm:text-xs"
            onClick={async () => {
              try {
                if (isRestApiEnabled()) {
                  await apiSocialReject(fromKeyIncoming);
                } else {
                  rejectFollowRequest(meKey, fromKeyIncoming);
                }
                toast("Request declined.", "success");
                onUpdate();
              } catch (err) {
                toast(
                  err instanceof Error ? err.message : "Could not decline.",
                  "error",
                );
              }
            }}
          >
            Decline
          </button>
        </div>
      );
    }
    if (following) {
      return (
        <button
          type="button"
          className="pixora-btn-ghost rounded-lg px-2.5 py-1 text-[11px] sm:px-3 sm:text-xs"
          onClick={async () => {
            try {
              if (isRestApiEnabled()) {
                await apiSocialUnfollow(key);
              } else {
                unfollow(meKey, key);
              }
              toast("Unfollowed.", "success");
              onUpdate();
            } catch (err) {
              toast(
                err instanceof Error ? err.message : "Could not unfollow.",
                "error",
              );
            }
          }}
        >
          Following
        </button>
      );
    }
    if (pending) {
      return (
        <button
          type="button"
          className="flex items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2 py-1 text-[11px] font-medium text-amber-200 sm:text-xs"
          onClick={async () => {
            try {
              if (isRestApiEnabled()) {
                await apiSocialCancelOutgoing(key);
              } else {
                cancelOutgoingRequest(meKey, key);
              }
              toast("Follow request cancelled.", "success");
              onUpdate();
            } catch (err) {
              toast(
                err instanceof Error ? err.message : "Could not cancel.",
                "error",
              );
            }
          }}
        >
          <Clock size={12} />
          Sent
        </button>
      );
    }
    return (
      <button
        type="button"
        className="pixora-btn-primary flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] sm:px-3 sm:text-xs"
        onClick={async () => {
          try {
            if (isRestApiEnabled()) {
              const r = await apiSocialFollow(key);
              if (r === "following")
                toast(`You are now following ${label}.`, "success");
              else if (r === "pending") toast("Follow request sent.", "success");
              else if (r === "self") return;
            } else {
              const r = sendFollowOrRequest(meKey, key);
              if (r === "following")
                toast(`You are now following ${label}.`, "success");
              else if (r === "pending") toast("Follow request sent.", "success");
              else if (r === "self") return;
            }
            onUpdate();
          } catch (err) {
            toast(
              err instanceof Error ? err.message : "Could not follow.",
              "error",
            );
          }
        }}
      >
        <UserPlus size={12} />
        Follow
      </button>
    );
  };

  return (
    <div
      className={`flex items-center justify-between gap-2 border-b border-pixora-stroke/50 last:border-0 ${
        compact ? "py-2" : "py-3"
      }`}
    >
      <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
        <UserAvatar
          src={avatarUrl}
          displayName={label}
          className={compact ? "h-9 w-9 text-[11px]" : "h-11 w-11 text-sm"}
        />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-pixora-ice">
            {label}
          </p>
          {u.userName ? (
            <p className="truncate text-[10px] text-pixora-muted sm:text-xs">
              @{u.userName}
            </p>
          ) : null}
        </div>
      </div>
      <div className="shrink-0">{primary()}</div>
    </div>
  );
}
