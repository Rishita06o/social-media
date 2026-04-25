import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ChevronLeft } from "lucide-react";
import { useToast } from "../../context/ToastContext";
import { PIXORA_INPUT } from "../../constants/formStyles";
import {
  findRegisteredUserByIdentifier,
  updateRegisteredUserPassword,
} from "../../utils/userProfile";
import type { RegistryUser } from "../../types";

const inputClass = PIXORA_INPUT.full;

const ForgotPassword1 = () => {
  const navigate = useNavigate();
  const { toast } = useToast();

  const [step, setStep] = useState(1);
  const [contact, setContact] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [matchedUser, setMatchedUser] = useState<RegistryUser | null>(null);
  const [error, setError] = useState("");

  const handleFindAccount = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = contact.trim();
    if (!trimmed) {
      setError("Enter your mobile number, username, or email.");
      return;
    }

    const found = findRegisteredUserByIdentifier(trimmed);
    if (!found) {
      setError("No account found with that information.");
      return;
    }

    setError("");
    setMatchedUser(found);
    setStep(2);
  };

  const handleResetPassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword || !confirmPassword) {
      setError("Enter and confirm your new password.");
      return;
    }
    if (newPassword.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    const uname = matchedUser?.userName;
    if (!uname) {
      setError("Account data is missing. Go back and try again.");
      return;
    }
    const ok = updateRegisteredUserPassword(uname, newPassword);
    if (!ok) {
      setError("Could not update password. Try again.");
      return;
    }

    toast("Your password has been updated. You can log in now.", "info");
    navigate("/login");
  };

  const handleBackToFind = () => {
    setStep(1);
    setError("");
    setNewPassword("");
    setConfirmPassword("");
    setMatchedUser(null);
  };

  return (
    <div className="min-h-screen text-pixora-ice">
      <div className="mx-auto flex min-h-screen max-w-lg flex-col px-4 pb-16 pt-8 sm:px-6">
        <div className="mb-6">
          {step === 1 ? (
            <Link
              to="/login"
              className="inline-flex items-center gap-1 text-sm text-pixora-dim transition hover:text-pixora-cyan"
            >
              <ChevronLeft className="h-5 w-5" strokeWidth={2} />
              Back
            </Link>
          ) : (
            <button
              type="button"
              onClick={handleBackToFind}
              className="inline-flex items-center gap-1 text-sm text-pixora-dim transition hover:text-pixora-cyan"
            >
              <ChevronLeft className="h-5 w-5" strokeWidth={2} />
              Back
            </button>
          )}
        </div>

        {step === 1 && (
          <>
            <h1 className="mb-2 font-display text-2xl font-bold tracking-tight md:text-3xl">
              <span className="bg-gradient-to-r from-fuchsia-400 via-violet-400 to-cyan-300 bg-clip-text text-transparent">
                Find your account
              </span>
            </h1>
            <p className="mb-6 text-sm leading-relaxed text-pixora-dim">
              Enter your mobile number, username or email.{" "}
              <button
                type="button"
                className="text-pixora-cyan underline-offset-2 hover:underline"
                onClick={() =>
                  toast(
                    "If you can't reset here, make sure you use the same email, phone, or username you signed up with.",
                    "info",
                  )
                }
              >
                Can&apos;t reset your password?
              </button>
            </p>

            <form onSubmit={handleFindAccount} className="flex flex-col gap-4">
              <div>
                <input
                  type="text"
                  name="contact"
                  autoComplete="username"
                  placeholder="Mobile number, username or email"
                  value={contact}
                  onChange={(e) => {
                    setContact(e.target.value);
                    if (error) setError("");
                  }}
                  className={inputClass}
                />
                <p className="mt-2 text-xs leading-relaxed text-pixora-muted">
                  You may receive notifications from us for security and login
                  purposes.
                </p>
                {error && (
                  <p className="mt-2 text-xs text-red-400">{error}</p>
                )}
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-gradient-to-r from-pixora-violet-deep to-cyan-600 py-3.5 text-base font-semibold text-white shadow-pixora-cyan transition hover:brightness-110 active:scale-[0.99]"
              >
                Continue
              </button>
            </form>
          </>
        )}

        {step === 2 && matchedUser && (
          <>
            <h1 className="mb-2 font-display text-2xl font-bold tracking-tight md:text-3xl">
              <span className="bg-gradient-to-r from-fuchsia-400 via-violet-400 to-cyan-300 bg-clip-text text-transparent">
                Create a new password
              </span>
            </h1>
            <p className="mb-6 text-sm text-pixora-dim">
              {matchedUser.userName && (
                <>
                  Account:{" "}
                  <span className="font-medium text-pixora-ice">
                    {matchedUser.userName}
                  </span>
                  {matchedUser.email ? (
                    <span className="text-pixora-muted">
                      {" "}
                      · {matchedUser.email}
                    </span>
                  ) : null}
                </>
              )}
            </p>

            <form onSubmit={handleResetPassword} className="flex flex-col gap-4">
              <input
                type="password"
                name="newPassword"
                autoComplete="new-password"
                placeholder="New password"
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  if (error) setError("");
                }}
                className={inputClass}
              />
              <input
                type="password"
                name="confirmPassword"
                autoComplete="new-password"
                placeholder="Confirm new password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (error) setError("");
                }}
                className={inputClass}
              />
              {error && (
                <p className="text-xs text-red-400">{error}</p>
              )}
              <button
                type="submit"
                className="w-full rounded-xl bg-gradient-to-r from-pixora-violet-deep to-cyan-600 py-3.5 text-base font-semibold text-white shadow-pixora-cyan transition hover:brightness-110 active:scale-[0.99]"
              >
                Reset password
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
};

export default ForgotPassword1;
