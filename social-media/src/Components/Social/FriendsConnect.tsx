import React, { useState, useEffect, useCallback } from "react";
import { useLocation } from "react-router-dom";
import { Search, UserCheck, Users } from "lucide-react";
import { useToast } from "../../context/ToastContext";
import {
  getLoggedUser,
  getRegistryUsers,
  getAccountKey,
  getCanonicalAccountKey,
} from "../../utils/userProfile";
import {
  filterUsersForDiscovery,
  getConnectionStats,
  getIncomingRequests,
  markIncomingFollowRequestsSeen,
} from "../../utils/socialConnections";
import ConnectionUserRow from "./ConnectionUserRow";
import type { RegistryUser } from "../../types";

const FriendsConnect = () => {
  const { toast } = useToast();
  const location = useLocation();
  const [user, setUser] = useState<RegistryUser>(
    () => getLoggedUser() || {},
  );
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState("discover");
  const [version, setVersion] = useState(0);

  useEffect(() => {
    setUser(getLoggedUser() || {});
  }, [location.pathname, location.key]);

  const meKey = getCanonicalAccountKey(user);
  const registryUsers = getRegistryUsers();

  const bump = useCallback(() => {
    setVersion((v) => v + 1);
  }, []);

  useEffect(() => {
    const h = () => bump();
    window.addEventListener("pixora-connections-changed", h);
    window.addEventListener("pixora-notifications-changed", h);
    return () => {
      window.removeEventListener("pixora-connections-changed", h);
      window.removeEventListener("pixora-notifications-changed", h);
    };
  }, [bump]);

  useEffect(() => {
    if (tab === "requests" && meKey) {
      markIncomingFollowRequestsSeen(meKey);
      bump();
    }
  }, [tab, meKey, bump]);

  void version;
  const stats = getConnectionStats(meKey);
  const discoverList = filterUsersForDiscovery(registryUsers, meKey, query);
  const incomingKeys = getIncomingRequests(meKey);
  const incomingUsers = incomingKeys
    .map((fromKey: string) => {
      const u = registryUsers.find((r) => getAccountKey(r) === fromKey);
      return u ? { u, fromKey } : null;
    })
    .filter(
      (x): x is { u: RegistryUser; fromKey: string } => x !== null,
    );

  return (
    <main className="mx-auto min-h-screen max-w-lg px-4 pb-24 pt-24 md:max-w-2xl">
      <header className="mb-8">
        <h1 className="font-display text-2xl font-bold text-pixora-ice md:text-3xl">
          Friend connect
        </h1>
        <p className="mt-1 text-sm text-pixora-muted">
          Search registered members, follow people you know, and manage
          requests.
        </p>
      </header>

      <section className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="pixora-card px-4 py-3 text-center">
          <p className="text-2xl font-bold text-pixora-cyan">{stats.following}</p>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-pixora-muted">
            Following
          </p>
        </div>
        <div className="pixora-card px-4 py-3 text-center">
          <p className="text-2xl font-bold text-pixora-violet">{stats.followers}</p>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-pixora-muted">
            Followers
          </p>
        </div>
        <div className="pixora-card px-4 py-3 text-center">
          <p className="text-2xl font-bold text-teal-300">{stats.mutual}</p>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-pixora-muted">
            Friends
          </p>
        </div>
        <div className="pixora-card px-4 py-3 text-center">
          <p className="text-2xl font-bold text-pixora-rose">
            {stats.pendingIncoming + stats.pendingOutgoing}
          </p>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-pixora-muted">
            Pending
          </p>
        </div>
      </section>

      <div className="mb-4 flex gap-2 rounded-xl border border-pixora-stroke/80 bg-pixora-deep/60 p-1">
        <button
          type="button"
          onClick={() => setTab("discover")}
          className={`flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold transition ${
            tab === "discover"
              ? "bg-pixora-raised text-pixora-ice shadow-pixora"
              : "text-pixora-muted hover:text-pixora-dim"
          }`}
        >
          <Users size={16} />
          Discover
        </button>
        <button
          type="button"
          onClick={() => setTab("requests")}
          className={`flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold transition ${
            tab === "requests"
              ? "bg-pixora-raised text-pixora-ice shadow-pixora"
              : "text-pixora-muted hover:text-pixora-dim"
          }`}
        >
          <UserCheck size={16} />
          <span>Requests</span>
          {stats.pendingIncoming > 0 ? (
            <span className="rounded-full bg-pixora-rose px-2 py-0.5 text-[10px] font-bold text-white">
              {stats.pendingIncoming}
            </span>
          ) : null}
        </button>
      </div>

      {tab === "discover" ? (
        <>
          <div className="relative mb-4">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-pixora-muted"
              size={18}
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name or username…"
              className="pixora-input w-full pl-10"
              autoComplete="off"
            />
          </div>

          <div className="pixora-card px-4 py-2">
            {discoverList.length === 0 ? (
              <p className="py-8 text-center text-sm text-pixora-muted">
                No users match your search. Try another name or invite friends
                to sign up.
              </p>
            ) : (
              discoverList.map((u) => (
                <ConnectionUserRow
                  key={getAccountKey(u)}
                  u={u}
                  meKey={meKey}
                  onUpdate={bump}
                  toast={toast}
                />
              ))
            )}
          </div>
        </>
      ) : (
        <div className="pixora-card px-4 py-2">
          {incomingUsers.length === 0 ? (
            <p className="py-8 text-center text-sm text-pixora-muted">
              No incoming follow requests.
            </p>
          ) : (
            incomingUsers.map(({ u, fromKey }) => (
              <ConnectionUserRow
                key={fromKey}
                u={u}
                meKey={meKey}
                onUpdate={bump}
                toast={toast}
                showIncomingActions
                fromKeyIncoming={fromKey}
              />
            ))
          )}
        </div>
      )}
    </main>
  );
};

export default FriendsConnect;
