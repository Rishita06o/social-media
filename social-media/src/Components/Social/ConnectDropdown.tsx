import React, { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Users, Search, ChevronRight } from "lucide-react";
import { useToast } from "../../context/ToastContext";
import {
  getLoggedUser,
  getRegistryUsers,
  getAccountKey,
  getCanonicalAccountKey as canonAccountKey,
} from "../../utils/userProfile";
import {
  filterUsersForDiscovery,
  getConnectionStats,
} from "../../utils/socialConnections";
import ConnectionUserRow from "./ConnectionUserRow";

/**
 * Navbar control: quick search + short list; full hub at /connect.
 */
export default function ConnectDropdown() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [version, setVersion] = useState(0);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const onConnectPage = location.pathname === "/connect";

  const user = getLoggedUser();
  const meKey = canonAccountKey(user || {});
  const registryUsers = getRegistryUsers();

  const bump = () => {
    setVersion((v) => v + 1);
  };

  useEffect(() => {
    const h = () => bump();
    window.addEventListener("pixora-connections-changed", h);
    return () => window.removeEventListener("pixora-connections-changed", h);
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

  void version;
  const list = filterUsersForDiscovery(registryUsers, meKey, query).slice(0, 6);
  const stats = getConnectionStats(meKey);

  if (!user) return null;

  return (
    <div className="relative z-[1000]" ref={wrapRef}>
      <button
        type="button"
        className={`relative flex cursor-pointer flex-col items-center transition ${
          onConnectPage
            ? "text-pixora-cyan drop-shadow-[0_0_12px_rgba(34,211,238,0.35)]"
            : "text-pixora-muted hover:text-pixora-ice"
        }`}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen((o) => !o)}
      >
        <Users
          size={21}
          strokeWidth={open || onConnectPage ? 2.5 : 2}
        />
        <span className="mt-1 text-[9px] font-bold uppercase tracking-wider">
          Connect
        </span>
      </button>

      {open ? (
        <div
          className="absolute right-0 top-full z-[1001] mt-3 w-[min(calc(100vw-2.5rem),20rem)] rounded-2xl border border-pixora-stroke/90 bg-pixora-deep/95 p-3 shadow-pixora backdrop-blur-xl"
          role="dialog"
          aria-label="Find friends"
        >
          <div className="mb-2 flex items-start justify-between gap-2 border-b border-pixora-stroke/60 pb-2">
            <div>
              <p className="text-xs font-bold text-pixora-ice">Find friends</p>
              <p className="text-[10px] text-pixora-muted">
                {stats.mutual} friends · {stats.following} following
              </p>
            </div>
          </div>

          <div className="relative mb-2">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-pixora-muted"
              size={15}
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search members…"
              className="w-full rounded-xl border border-pixora-stroke bg-pixora-raised/80 py-2 pl-8 pr-3 text-xs text-pixora-ice placeholder-pixora-muted outline-none focus:border-pixora-violet/50"
              autoComplete="off"
            />
          </div>

          <div className="max-h-[min(40vh,240px)] overflow-y-auto">
            {list.length === 0 ? (
              <p className="py-4 text-center text-[11px] text-pixora-muted">
                No matches. Try another search on the full page.
              </p>
            ) : (
              list.map((u) => (
                <ConnectionUserRow
                  key={getAccountKey(u)}
                  u={u}
                  meKey={meKey}
                  onUpdate={bump}
                  toast={toast}
                  compact
                />
              ))
            )}
          </div>

          <button
            type="button"
            className="mt-2 flex w-full items-center justify-center gap-1 rounded-xl border border-pixora-stroke/80 bg-pixora-raised/60 py-2 text-xs font-semibold text-pixora-dim transition hover:border-pixora-violet/40 hover:text-pixora-ice"
            onClick={() => {
              navigate("/connect");
              setOpen(false);
            }}
          >
            Open connect hub
            <ChevronRight size={14} />
          </button>
        </div>
      ) : null}
    </div>
  );
}
