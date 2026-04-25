import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Bell } from "lucide-react";
import { useToast } from "../../context/ToastContext";
import {
  getLoggedUser,
  getRegistryUsers,
  getAccountKey,
  getCanonicalAccountKey as canonAccountKey,
} from "../../utils/userProfile";
import {
  getIncomingRequests,
  getUnreadIncomingFollowRequestCount,
  markIncomingFollowRequestsSeen,
} from "../../utils/socialConnections";
import ConnectionUserRow from "./ConnectionUserRow";
import type { RegistryUser } from "../../types";

/**
 * Navbar bell: unread badge for new follow requests; panel to accept or decline.
 */
export default function NotificationsBell() {
  const [open, setOpen] = useState(false);
  const [tick, setTick] = useState(0);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const { toast } = useToast();
  const navigate = useNavigate();

  const user = getLoggedUser();
  const meKey = canonAccountKey(user || {});
  const registryUsers = getRegistryUsers();

  const bump = () => setTick((t) => t + 1);

  useEffect(() => {
    const sync = () => bump();
    window.addEventListener("pixora-connections-changed", sync);
    window.addEventListener("pixora-notifications-changed", sync);
    return () => {
      window.removeEventListener("pixora-connections-changed", sync);
      window.removeEventListener("pixora-notifications-changed", sync);
    };
  }, []);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      const t = e.target;
      if (
        wrapRef.current &&
        t instanceof Node &&
        !wrapRef.current.contains(t)
      ) {
        setOpen(false);
      }
    };
    if (open) {
      document.addEventListener("mousedown", onDoc);
    }
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  useEffect(() => {
    if (open && meKey) {
      markIncomingFollowRequestsSeen(meKey);
      bump();
    }
  }, [open, meKey]);

  void tick;
  const unread = getUnreadIncomingFollowRequestCount(meKey);
  const incomingKeys = getIncomingRequests(meKey);
  const incomingUsers = incomingKeys
    .map((fromKey: string) => {
      const u = registryUsers.find((r) => getAccountKey(r) === fromKey);
      return u ? { u, fromKey } : null;
    })
    .filter(
      (x): x is { u: RegistryUser; fromKey: string } => x !== null,
    );

  if (!user) return null;

  return (
    <div className="relative z-[1000]" ref={wrapRef}>
      <button
        type="button"
        className="relative flex cursor-pointer flex-col items-center text-pixora-muted transition hover:text-pixora-ice"
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label="Notifications"
        onClick={() => setOpen((o) => !o)}
      >
        <Bell size={21} strokeWidth={open ? 2.5 : 2} />
        {unread > 0 ? (
          <span className="absolute -right-1 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-pixora-rose px-1 text-[10px] font-bold leading-none text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        ) : null}
        <span className="mt-1 max-w-[3.5rem] truncate text-[9px] font-bold uppercase tracking-wider">
          Alerts
        </span>
      </button>

      {open ? (
        <div
          className="absolute right-0 top-full z-[1001] mt-3 w-[min(calc(100vw-2.5rem),22rem)] rounded-2xl border border-pixora-stroke/90 bg-pixora-deep/95 p-3 shadow-pixora backdrop-blur-xl"
          role="dialog"
          aria-label="Follow requests"
        >
          <div className="mb-2 border-b border-pixora-stroke/60 pb-2">
            <p className="text-xs font-bold text-pixora-ice">Follow requests</p>
            <p className="text-[10px] text-pixora-muted">
              Accept or decline when someone asks to follow you (private
              accounts).
            </p>
          </div>

          <div className="max-h-[min(50vh,280px)] overflow-y-auto">
            {incomingUsers.length === 0 ? (
              <p className="py-6 text-center text-[11px] text-pixora-muted">
                No pending follow requests.
              </p>
            ) : (
              incomingUsers.map(({ u, fromKey }) => (
                <ConnectionUserRow
                  key={fromKey}
                  u={u}
                  meKey={meKey}
                  onUpdate={() => {
                    bump();
                  }}
                  toast={toast}
                  showIncomingActions
                  fromKeyIncoming={fromKey}
                  compact
                />
              ))
            )}
          </div>

          <button
            type="button"
            className="mt-2 w-full rounded-xl border border-pixora-stroke/80 bg-pixora-raised/50 py-2 text-center text-[11px] font-semibold text-pixora-dim transition hover:border-pixora-violet/40 hover:text-pixora-ice"
            onClick={() => {
              navigate("/connect");
              setOpen(false);
            }}
          >
            Open friend connect
          </button>
        </div>
      ) : null}
    </div>
  );
}
