import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useToast } from "../../context/ToastContext";
import { isFrontendMongoConfigured } from "../../services/appDataSync";
import { apiLogin } from "../../services/backendApi";
import { PIXORA_INPUT } from "../../constants/formStyles";
import { Camera, Heart, MessageCircle, Star } from "lucide-react";

const inputClass = PIXORA_INPUT.compact;

const FacebookIcon = () => (
  <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden>
    <path
      fill="currentColor"
      className="text-[#0064E0]"
      d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"
    />
  </svg>
);

const PixoraMark = () => (
  <div className="flex items-center gap-2 text-pixora-muted">
    <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-pixora-violet-deep to-cyan-600 p-[2px] shadow-pixora-cyan">
      <div className="flex h-full w-full items-center justify-center rounded-[6px] bg-pixora-deep">
        <Camera className="h-4 w-4 text-pixora-ice" strokeWidth={2} />
      </div>
    </div>
    <span className="text-sm font-semibold tracking-tight text-pixora-dim">
      Pixora
    </span>
  </div>
);

const footerLinks = [
  "Pixora",
  "About",
  "Blog",
  "Jobs",
  "Help",
  "API",
  "Privacy",
  "Terms",
  "Locations",
  "Pixora Lite",
  "Pixora AI",
  "Contact",
  "Verified",
];

const Login = () => {
  const { toast } = useToast();
  const [loginData, setLoginData] = useState({
    email: "",
    password: "",
  });

  const [error, setError] = useState("");

  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setLoginData({ ...loginData, [name]: value });
  };

  const handleLogin = async (e) => {
    e.preventDefault();

    const raw = loginData.email.trim();
    const lower = raw.toLowerCase();
    const digits = raw.replace(/\D/g, "");

    if (isFrontendMongoConfigured()) {
      try {
        await apiLogin(raw, loginData.password);
        navigate("/home");
        return;
      } catch {
        /* fall through to local demo login */
      }
    }

    const storedUsers = JSON.parse(localStorage.getItem("users") || "[]") || [];

    const validUser = storedUsers.find((user) => {
      if (user.password !== loginData.password) return false;
      if (user.email && user.email.toLowerCase() === lower) return true;
      if (user.number && (user.number === digits || user.number === raw))
        return true;
      if (
        user.userName &&
        user.userName.toLowerCase() === lower
      )
        return true;
      return false;
    });

    if (validUser) {
      localStorage.setItem("loggedUser", JSON.stringify(validUser));
      void import("../../services/appDataSync").then((m) =>
        m.scheduleAppStatePush(),
      );
      navigate("/home");
    } else {
      setError("Invalid mobile number, email, username, or password");
    }
  };

  return (
    <div className="min-h-screen text-pixora-ice">
      {/* Mobile hero */}
      <div className="flex flex-col items-center px-6 pb-6 pt-10 lg:hidden">
        <div className="mb-4 rounded-xl bg-gradient-to-br from-pixora-violet-deep via-fuchsia-600 to-pixora-cyan p-[3px] shadow-pixora-glow">
          <div className="rounded-[10px] bg-pixora-deep px-3 py-2">
            <Camera className="h-8 w-8 text-pixora-ice" strokeWidth={1.75} />
          </div>
        </div>
        <p className="max-w-xs text-center text-lg font-light leading-snug text-pixora-dim">
          See everyday moments from your{" "}
          <span className="bg-gradient-to-r from-pixora-violet via-fuchsia-400 to-pixora-cyan bg-clip-text font-medium text-transparent">
            close friends.
          </span>
        </p>
      </div>

      <div className="mx-auto flex min-h-screen max-w-6xl flex-col lg:flex-row lg:items-stretch lg:justify-center lg:gap-8 lg:px-8 lg:py-12">
        {/* Left: marketing (desktop) */}
        <section className="relative hidden flex-1 flex-col justify-center px-6 pt-12 lg:flex lg:max-w-xl lg:pt-0">
          <div className="mb-10 flex items-center gap-2">
            <div className="rounded-xl bg-gradient-to-br from-pixora-violet-deep via-fuchsia-600 to-pixora-cyan p-[3px] shadow-pixora-glow">
              <div className="rounded-[10px] bg-pixora-deep px-3 py-2">
                <Camera className="h-8 w-8 text-pixora-ice" strokeWidth={1.75} />
              </div>
            </div>
          </div>

          <h1 className="max-w-md text-4xl font-light leading-tight tracking-tight text-pixora-ice">
            See everyday moments from your{" "}
            <span className="bg-gradient-to-r from-pixora-violet via-fuchsia-400 to-pixora-cyan bg-clip-text font-normal text-transparent">
              close friends.
            </span>
          </h1>

          <div className="relative mt-14 h-[340px] w-full max-w-lg">
            <div className="absolute left-0 top-8 z-10 h-[280px] w-[160px] rotate-[-6deg] overflow-hidden rounded-2xl border border-white/10 shadow-2xl">
              <img
                src="https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?w=400&h=600&fit=crop&q=80"
                alt=""
                className="h-full w-full object-cover"
              />
              <div className="absolute right-2 top-3 rounded-full bg-black/40 p-1.5 backdrop-blur-sm">
                <Heart className="h-4 w-4 fill-red-500 text-red-500" />
              </div>
            </div>
            <div className="absolute left-[120px] top-0 z-20 h-[300px] w-[170px] rotate-[2deg] overflow-hidden rounded-2xl border border-white/10 shadow-2xl">
              <img
                src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=600&fit=crop&q=80"
                alt=""
                className="h-full w-full object-cover"
              />
              <div className="absolute bottom-3 left-3 flex items-center gap-1 rounded-full bg-black/50 px-2 py-1 text-[10px] backdrop-blur-md">
                <MessageCircle className="h-3 w-3 text-yellow-300" />
                <span>😊✨</span>
              </div>
            </div>
            <div className="absolute left-[240px] top-12 z-30 h-[260px] w-[155px] rotate-[8deg] overflow-hidden rounded-2xl border border-white/10 shadow-2xl">
              <img
                src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&h=600&fit=crop&q=80"
                alt=""
                className="h-full w-full object-cover"
              />
              <div className="absolute right-2 top-2 flex items-center gap-1 rounded-full bg-emerald-600/90 px-2 py-0.5 text-[10px] font-semibold text-white">
                <Star className="h-3 w-3 fill-white text-white" />
                Close Friends
              </div>
            </div>
          </div>
        </section>

        {/* Right: form */}
        <section className="flex flex-1 flex-col justify-center px-4 pb-16 pt-10 lg:max-w-[400px] lg:px-0 lg:pb-0 lg:pt-0">
          <div className="pixora-card rounded-none border-0 px-8 py-10 sm:rounded-2xl sm:border lg:min-h-[580px]">
            <h2 className="mb-6 text-center font-display text-lg font-semibold tracking-tight text-pixora-ice">
              Log into Pixora
            </h2>

            <form onSubmit={handleLogin} className="flex flex-col gap-3">
              <input
                type="text"
                name="email"
                placeholder="Mobile number, username or email"
                autoComplete="username"
                value={loginData.email}
                onChange={handleChange}
                className={inputClass}
              />

              <input
                type="password"
                name="password"
                placeholder="Password"
                autoComplete="current-password"
                value={loginData.password}
                onChange={handleChange}
                className={inputClass}
              />

              {error && (
                <p className="text-center text-xs text-red-400">{error}</p>
              )}

              <button
                type="submit"
                className="mt-1 w-full rounded-xl bg-gradient-to-r from-pixora-violet-deep to-cyan-600 py-2.5 text-sm font-semibold text-white shadow-pixora-cyan transition hover:brightness-110 active:scale-[0.99]"
              >
                Log in
              </button>
            </form>

            <button
              type="button"
              onClick={() => navigate("/forgot")}
              className="mt-4 w-full text-center text-xs text-pixora-dim transition hover:text-pixora-cyan"
            >
              Forgot password?
            </button>

            <div className="my-6 border-t border-pixora-stroke/50" />

            <div className="flex flex-col gap-3">
              <button
                type="button"
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-pixora-stroke bg-pixora-deep/50 py-2 text-sm font-semibold text-pixora-cyan transition hover:border-pixora-violet/40 hover:bg-pixora-raised"
                onClick={() =>
                  toast(
                    "Facebook login is not connected in this demo.",
                    "info",
                  )
                }
              >
                <FacebookIcon />
                Log in with Facebook
              </button>

              <Link
                to="/signup"
                className="flex w-full items-center justify-center rounded-xl border border-pixora-stroke py-2 text-center text-sm font-semibold text-pixora-ice transition hover:bg-pixora-raised"
              >
                Create new account
              </Link>
            </div>

            <div className="mt-10 flex justify-center">
              <PixoraMark />
            </div>
          </div>
        </section>
      </div>

      {/* Page footer */}
      <footer className="border-t border-pixora-stroke/40 px-4 py-8">
        <div className="mx-auto flex max-w-4xl flex-wrap justify-center gap-x-4 gap-y-2 text-[11px] text-pixora-muted">
          {footerLinks.map((label) => (
            <button
              key={label}
              type="button"
              className="hover:underline"
              onClick={(e) => e.preventDefault()}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="mx-auto mt-6 flex flex-col items-center gap-2 text-[11px] text-pixora-muted sm:flex-row sm:justify-center sm:gap-4">
          <span className="flex cursor-default items-center gap-1">
            English
            <span className="text-[10px]">▼</span>
          </span>
          <span>© 2026 Pixora</span>
        </div>
      </footer>
    </div>
  );
};

export default Login;
