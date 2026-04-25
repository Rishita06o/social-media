import React, { useState, useEffect, useCallback } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  Settings,
  Grid,
  Bookmark,
  Tag,
  Link as LinkIcon,
  X,
  Camera,
  Video,
} from "lucide-react";
import {
  getLoggedUser,
  saveLoggedUserProfile,
  getSavedPostIds,
  getCanonicalAccountKey,
} from "../../utils/userProfile";
import { getPostsFromStorage } from "../../utils/postsStorage";
import { canViewerSeePost } from "../../utils/postVisibility";
import { isSameConnectionKey } from "../../utils/socialConnections";

const Heart = ({ size, fill }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill={fill}
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
  </svg>
);
const MessageCircle = ({ size, fill }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill={fill}
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z" />
  </svg>
);

const Profile = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState(() => getLoggedUser());
  const [activeTab, setActiveTab] = useState("posts");
  const [showEdit, setShowEdit] = useState(false);
  const [editForm, setEditForm] = useState({
    fullName: "",
    userName: "",
    bio: "",
    website: "",
    avatarUrl: "",
  });

  const refreshUser = useCallback(() => {
    setUser(getLoggedUser());
  }, []);

  useEffect(() => {
    if (!user) navigate("/login");
  }, [user, navigate]);

  useEffect(() => {
    refreshUser();
  }, [location.key, refreshUser]);

  if (!user) return null;

  const userKey = getCanonicalAccountKey(user);

  const allPosts = getPostsFromStorage();

  const myPosts = allPosts.filter((p) => isSameConnectionKey(p.email, userKey));

  const savedPosts = (() => {
    const ids = new Set(getSavedPostIds(userKey));
    return allPosts.filter(
      (p) => ids.has(String(p.id)) && canViewerSeePost(p, userKey),
    );
  })();

  const taggedPosts = !user?.userName
    ? []
    : allPosts.filter((p) => {
        const handle = `@${user.userName}`.toLowerCase();
        return (
          p.text &&
          p.text.toLowerCase().includes(handle) &&
          !isSameConnectionKey(p.email, userKey) &&
          canViewerSeePost(p, userKey)
        );
      });

  const openEdit = () => {
    if (!user) return;
    setEditForm({
      fullName: user.fullName || user.userName || "",
      userName: user.userName || "",
      bio: user.bio || "Digital Creator | Pixora User ✨",
      website: user.website || "",
      avatarUrl: user.avatarUrl || "",
    });
    setShowEdit(true);
  };

  const saveEdit = (e) => {
    e.preventDefault();
    if (!user) return;
    const prev = { ...user };
    const next = {
      ...user,
      fullName: editForm.fullName.trim() || editForm.userName.trim(),
      userName: editForm.userName.trim(),
      bio: editForm.bio.trim(),
      website: editForm.website.trim(),
      avatarUrl: editForm.avatarUrl || "",
    };
    saveLoggedUserProfile(next, prev);
    refreshUser();
    setShowEdit(false);
  };

  const onAvatarFile = (e) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => {
      const url = typeof reader.result === "string" ? reader.result : "";
      setEditForm((f) => ({ ...f, avatarUrl: url }));
    };
    reader.readAsDataURL(file);
  };

  const displayName = user.fullName || user.userName;
  const websiteHref =
    user.website && /^https?:\/\//i.test(user.website)
      ? user.website
      : `https://pixora.me/${encodeURIComponent(user.userName || "")}`;

  const websiteLabel =
    user.website && /^https?:\/\//i.test(user.website)
      ? user.website.replace(/^https?:\/\//, "")
      : `pixora.me/${user.userName}`;

  const gridPosts =
    activeTab === "posts"
      ? myPosts
      : activeTab === "saved"
        ? savedPosts
        : taggedPosts;

  const followers = Array.isArray(user.followers) ? user.followers.length : 0;
  const following = Array.isArray(user.following) ? user.following.length : 0;

  return (
    <div className="min-h-screen pb-10 pt-20 text-pixora-ice">
      <div className="mx-auto max-w-4xl px-4">
        <div className="flex flex-col items-center gap-8 border-b border-pixora-stroke/50 py-10 md:flex-row md:gap-20">
          <div className="relative">
            <div className="h-24 w-24 rounded-full bg-gradient-to-tr from-pixora-violet-deep via-fuchsia-500 to-pixora-cyan p-[3px] shadow-pixora-glow md:h-40 md:w-40">
              <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-full border-4 border-pixora-deep bg-pixora-surface text-4xl font-bold">
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                ) : (
                  (user.userName || "?")[0].toUpperCase()
                )}
              </div>
            </div>
          </div>

          <div className="flex-1 space-y-4 text-center md:text-left">
            <div className="flex flex-col gap-4 md:flex-row md:items-center">
              <h2 className="font-display text-2xl font-semibold tracking-tight text-pixora-ice">
                @{user.userName}
              </h2>
              <div className="flex justify-center gap-2">
                <button
                  type="button"
                  onClick={openEdit}
                  className="rounded-xl border border-pixora-stroke bg-pixora-raised px-4 py-1.5 text-sm font-semibold text-pixora-ice transition hover:border-pixora-violet/40 hover:bg-pixora-surface"
                >
                  Edit Profile
                </button>
                <button
                  type="button"
                  onClick={() => navigate("/settings")}
                  className="rounded-xl border border-pixora-stroke bg-pixora-raised p-1.5 transition hover:border-pixora-cyan/40"
                  aria-label="Settings"
                >
                  <Settings size={20} />
                </button>
              </div>
            </div>

            <div className="flex justify-center md:justify-start gap-8 text-sm">
              <span>
                <strong>{myPosts.length}</strong> posts
              </span>
              <span>
                <strong>{followers}</strong> followers
              </span>
              <span>
                <strong>{following}</strong> following
              </span>
            </div>

            <div className="space-y-1">
              <p className="font-bold text-sm">{displayName}</p>
              <p className="whitespace-pre-wrap text-sm text-pixora-muted">
                {user.bio || "Digital Creator | Pixora User ✨"}
              </p>
              <div className="flex items-center justify-center gap-1 text-xs text-pixora-cyan md:justify-start">
                <LinkIcon size={12} />
                <a
                  href={websiteHref}
                  className="hover:underline"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {websiteLabel}
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-center gap-8 md:gap-12 border-t border-transparent -mt-[1px]">
          <button
            type="button"
            onClick={() => setActiveTab("posts")}
            className={`flex items-center gap-2 py-4 border-t cursor-pointer transition ${
              activeTab === "posts"
                ? "border-white text-white"
                : "border-transparent text-zinc-500 hover:text-zinc-300"
            }`}
          >
            <Grid size={16} />
            <span className="text-xs font-bold uppercase tracking-widest">
              Posts
            </span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("saved")}
            className={`flex items-center gap-2 py-4 border-t cursor-pointer transition ${
              activeTab === "saved"
                ? "border-pixora-cyan text-pixora-ice shadow-[0_-1px_0_0_rgba(34,211,238,0.4)]"
                : "border-transparent text-pixora-muted hover:text-pixora-dim"
            }`}
          >
            <Bookmark size={16} />
            <span className="text-xs font-bold uppercase tracking-widest">
              Saved
            </span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("tagged")}
            className={`flex items-center gap-2 py-4 border-t cursor-pointer transition ${
              activeTab === "tagged"
                ? "border-pixora-cyan text-pixora-ice shadow-[0_-1px_0_0_rgba(34,211,238,0.4)]"
                : "border-transparent text-pixora-muted hover:text-pixora-dim"
            }`}
          >
            <Tag size={16} />
            <span className="text-xs font-bold uppercase tracking-widest">
              Tagged
            </span>
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1 md:gap-8 mt-4">
          {gridPosts.length > 0 ? (
            gridPosts.map((post) => (
              <div
                key={post.id}
                className="group relative aspect-square cursor-pointer overflow-hidden rounded-md bg-pixora-surface"
              >
                {post.image || post.poster ? (
                  <>
                    <img
                      src={post.image || post.poster}
                      alt="post"
                      className="w-full h-full object-cover transition duration-300 group-hover:brightness-50"
                    />
                    {post.video && (
                      <div className="absolute right-1.5 top-1.5 rounded-full bg-black/55 p-1 text-white backdrop-blur-sm">
                        <Video size={14} strokeWidth={2.5} aria-hidden />
                      </div>
                    )}
                  </>
                ) : (
                  <div className="flex h-full w-full items-center justify-center p-2 text-center text-[10px] text-pixora-muted">
                    {post.text}
                  </div>
                )}
                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition duration-200">
                  <div className="flex gap-4 font-bold">
                    <span className="flex items-center gap-1">
                      <Heart size={18} fill="white" /> {post.likes?.length || 0}
                    </span>
                    <span className="flex items-center gap-1">
                      <MessageCircle size={18} fill="white" />{" "}
                      {post.comments?.length || 0}
                    </span>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="col-span-3 py-20 text-center text-pixora-muted">
              <div className="flex flex-col items-center gap-4">
                {activeTab === "posts" && (
                  <>
                    <div className="rounded-full border-2 border-pixora-stroke p-4">
                      <Grid size={40} />
                    </div>
                    <p className="text-xl font-bold">No Posts Yet</p>
                  </>
                )}
                {activeTab === "saved" && (
                  <>
                    <Bookmark size={40} className="opacity-50" />
                    <p className="text-xl font-bold">No saved posts</p>
                    <p className="text-sm max-w-xs">
                      Save photos and videos that you want to see again. Only you
                      can see what you&apos;ve saved.
                    </p>
                  </>
                )}
                {activeTab === "tagged" && (
                  <>
                    <Tag size={40} className="opacity-50" />
                    <p className="text-xl font-bold">No tagged posts</p>
                    <p className="text-sm max-w-xs">
                      When people tag you in photos, they&apos;ll appear here.
                    </p>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {showEdit && (
        <div className="fixed inset-0 z-[5000] flex items-center justify-center bg-pixora-void/80 p-4 backdrop-blur-md">
          <div className="pixora-card max-h-[90vh] w-full max-w-md overflow-y-auto p-6 shadow-pixora-glow">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-pixora-ice">Edit profile</h3>
              <button
                type="button"
                onClick={() => setShowEdit(false)}
                className="rounded-lg p-1 text-pixora-muted hover:bg-pixora-raised hover:text-pixora-ice"
              >
                <X size={22} />
              </button>
            </div>
            <form onSubmit={saveEdit} className="space-y-4">
              <div className="flex flex-col items-center gap-2">
                <div className="relative h-24 w-24 overflow-hidden rounded-full border-2 border-pixora-violet/60 bg-pixora-deep">
                  {editForm.avatarUrl ? (
                    <img
                      src={editForm.avatarUrl}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-2xl font-bold">
                      {(editForm.userName || "?")[0].toUpperCase()}
                    </div>
                  )}
                  <label className="absolute inset-0 flex cursor-pointer items-center justify-center bg-pixora-void/60 opacity-0 transition hover:opacity-100">
                    <Camera className="text-pixora-ice" size={28} />
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={onAvatarFile}
                    />
                  </label>
                </div>
                <span className="text-xs text-pixora-muted">Change photo</span>
              </div>

              <div>
                <label className="text-xs text-pixora-muted">Name</label>
                <input
                  className="pixora-input mt-1 rounded-xl py-2 text-sm"
                  value={editForm.fullName}
                  onChange={(e) =>
                    setEditForm((f) => ({ ...f, fullName: e.target.value }))
                  }
                />
              </div>
              <div>
                <label className="text-xs text-pixora-muted">Username</label>
                <input
                  className="pixora-input mt-1 rounded-xl py-2 text-sm"
                  value={editForm.userName}
                  onChange={(e) =>
                    setEditForm((f) => ({ ...f, userName: e.target.value }))
                  }
                  required
                />
              </div>
              <div>
                <label className="text-xs text-pixora-muted">Bio</label>
                <textarea
                  className="pixora-input mt-1 min-h-[80px] rounded-xl py-2 text-sm"
                  value={editForm.bio}
                  onChange={(e) =>
                    setEditForm((f) => ({ ...f, bio: e.target.value }))
                  }
                  rows={3}
                />
              </div>
              <div>
                <label className="text-xs text-pixora-muted">Website</label>
                <input
                  className="pixora-input mt-1 rounded-xl py-2 text-sm"
                  placeholder="https://your-site.com"
                  value={editForm.website}
                  onChange={(e) =>
                    setEditForm((f) => ({ ...f, website: e.target.value }))
                  }
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 rounded-xl bg-gradient-to-r from-pixora-violet-deep to-cyan-600 py-2 text-sm font-semibold text-white shadow-pixora-cyan hover:brightness-110"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => setShowEdit(false)}
                  className="flex-1 rounded-xl border border-pixora-stroke py-2 text-sm text-pixora-dim hover:bg-pixora-raised"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Profile;
