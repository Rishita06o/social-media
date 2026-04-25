import React from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Home as HomeIcon, User, LogOut, Settings } from "lucide-react";
import NotificationsBell from "./NotificationsBell";
import { flushAppStatePush, isFrontendMongoConfigured } from "../../services/appDataSync";
import { apiLogout } from "../../services/backendApi";
import ConnectDropdown from "./ConnectDropdown";

/** SVG wordmark avoids bg-clip-text + flex/backdrop bugs that hide the last letter. */
function PixoraNavLogo() {
  return (
    <svg
      className="block h-9 w-[7.5rem] shrink-0 md:h-11 md:w-[9rem]"
      viewBox="0 0 150 30"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
    >
      <defs>
        <linearGradient
          id="pixoraNavLogoGrad"
          x1="0"
          y1="0"
          x2="1"
          y2="0"
          gradientUnits="objectBoundingBox"
        >
          <stop offset="0%" stopColor="#a78bfa" />
          <stop offset="50%" stopColor="#e879f9" />
          <stop offset="100%" stopColor="#22d3ee" />
        </linearGradient>
      </defs>
      <text
        x="0"
        y="22"
        fill="url(#pixoraNavLogoGrad)"
        style={{
          fontFamily: '"Outfit", "Plus Jakarta Sans", system-ui, sans-serif',
          fontSize: "22px",
          fontWeight: 800,
          letterSpacing: "-0.02em",
        }}
      >
        PIXORA
      </text>
    </svg>
  );
}

const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    localStorage.removeItem("loggedUser");
    if (isFrontendMongoConfigured()) {
      void apiLogout().finally(() => {
        window.location.href = "/";
      });
    } else {
      void flushAppStatePush().finally(() => {
        window.location.href = "/";
      });
    }
  };

  const linkClass = (path) => {
    const active = location.pathname === path;
    return `flex flex-col items-center cursor-pointer transition ${
      active
        ? "text-pixora-cyan drop-shadow-[0_0_12px_rgba(34,211,238,0.35)]"
        : "text-pixora-muted hover:text-pixora-ice"
    }`;
  };

  return (
    <nav className="fixed top-0 z-[999] flex w-full min-w-0 items-center justify-between gap-3 overflow-visible border-b border-pixora-stroke/80 bg-pixora-deep/85 px-5 py-3 shadow-pixora backdrop-blur-xl">
      <h1
        className="relative z-[1] w-max shrink-0 cursor-pointer overflow-visible"
        onClick={() => navigate("/home")}
      >
        <span className="sr-only">Pixora</span>
        <PixoraNavLogo />
      </h1>

      <div className="flex items-center gap-5 md:gap-7">
        <div
          className={linkClass("/home")}
          onClick={() => navigate("/home")}
        >
          <HomeIcon size={21} strokeWidth={location.pathname === "/home" ? 2.5 : 2} />
          <span className="mt-1 text-[9px] font-bold uppercase tracking-wider">
            Home
          </span>
        </div>

        <NotificationsBell />

        <ConnectDropdown />

        <div
          className={linkClass("/settings")}
          onClick={() => navigate("/settings")}
        >
          <Settings size={21} strokeWidth={location.pathname === "/settings" ? 2.5 : 2} />
          <span className="mt-1 text-[9px] font-bold uppercase tracking-wider">
            Setting
          </span>
        </div>

        <div
          className={linkClass("/profile")}
          onClick={() => navigate("/profile")}
        >
          <User size={21} strokeWidth={location.pathname === "/profile" ? 2.5 : 2} />
          <span className="mt-1 text-[9px] font-bold uppercase tracking-wider">
            Profile
          </span>
        </div>

        <div
          className="flex cursor-pointer flex-col items-center text-pixora-muted transition hover:text-rose-400"
          onClick={handleLogout}
        >
          <LogOut size={21} />
          <span className="mt-1 text-[9px] font-bold uppercase tracking-wider">
            Exit
          </span>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
