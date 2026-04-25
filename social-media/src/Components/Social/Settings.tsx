import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import {
  getLoggedUser,
  getUserSettings,
  saveUserSettings,
  getAccountKey,
} from "../../utils/userProfile";

const Settings = () => {
  const navigate = useNavigate();
  const user = getLoggedUser();
  const userKey = getAccountKey(user);

  const [hydrated, setHydrated] = useState(false);
  const [privateAccount, setPrivateAccount] = useState(false);
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [pushNotifications, setPushNotifications] = useState(true);

  // Depend only on `userKey` (stable string). `getLoggedUser()` returns a new object every render,
  // so `[user]` would re-run this effect every frame and reset toggles — checkbox tick blinks.
  useEffect(() => {
    if (!userKey) {
      navigate("/login");
      return;
    }
    const s = getUserSettings(userKey);
    setPrivateAccount(!!s.privateAccount);
    setEmailNotifications(s.emailNotifications !== false);
    setPushNotifications(s.pushNotifications !== false);
    setHydrated(true);
  }, [userKey, navigate]);

  useEffect(() => {
    if (!hydrated || !userKey) return;
    saveUserSettings(userKey, {
      privateAccount,
      emailNotifications,
      pushNotifications,
    });
  }, [
    hydrated,
    userKey,
    privateAccount,
    emailNotifications,
    pushNotifications,
  ]);

  if (!user) return null;

  return (
    <div className="min-h-screen pt-24 pb-16 px-4 max-w-lg mx-auto text-pixora-ice">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="mb-8 flex items-center gap-2 text-pixora-muted transition hover:text-pixora-cyan"
      >
        <ArrowLeft size={20} /> Back
      </button>

      <h1 className="font-display mb-2 text-2xl font-bold tracking-tight">Settings</h1>
      <p className="mb-8 text-sm text-pixora-muted">
        Control privacy and notifications for your Pixora account.
      </p>

      <div className="pixora-card space-y-6 p-6">
        <label className="flex cursor-pointer items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold">Private account</p>
            <p className="mt-1 text-xs text-pixora-muted">
              Only approved followers see your posts (demo toggle).
            </p>
          </div>
          <input
            type="checkbox"
            className="h-5 w-10 accent-pixora-violet-deep"
            checked={privateAccount}
            onChange={(e) => setPrivateAccount(e.target.checked)}
          />
        </label>

        <label className="flex cursor-pointer items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold">Email notifications</p>
            <p className="mt-1 text-xs text-pixora-muted">
              Tips and activity summaries by email.
            </p>
          </div>
          <input
            type="checkbox"
            className="h-5 w-10 accent-pixora-cyan"
            checked={emailNotifications}
            onChange={(e) => setEmailNotifications(e.target.checked)}
          />
        </label>

        <label className="flex cursor-pointer items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold">Push notifications</p>
            <p className="mt-1 text-xs text-pixora-muted">
              Alerts for likes, comments, and follows.
            </p>
          </div>
          <input
            type="checkbox"
            className="h-5 w-10 accent-pixora-teal"
            checked={pushNotifications}
            onChange={(e) => setPushNotifications(e.target.checked)}
          />
        </label>
      </div>
    </div>
  );
};

export default Settings;
