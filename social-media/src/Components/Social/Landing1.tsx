import React from "react";
import { useNavigate } from "react-router-dom";

const Landing1 = () => {
  const navigate = useNavigate();
  return (
    <div className="relative flex min-h-screen flex-col items-center overflow-x-hidden px-6 pt-24 pb-16">
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_50%_at_50%_-20%,rgba(109,40,217,0.25),transparent)]"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute bottom-0 right-0 h-96 w-96 rounded-full bg-pixora-cyan/5 blur-3xl"
        aria-hidden
      />

      <div className="relative mb-8 flex h-24 w-24 items-center justify-center rounded-3xl border border-pixora-stroke/60 bg-pixora-surface/80 shadow-pixora-glow backdrop-blur-md md:h-28 md:w-28">
        <i className="ri-camera-lens-fill bg-gradient-to-br from-pixora-violet to-pixora-cyan bg-clip-text text-6xl text-transparent md:text-7xl" />
      </div>

      <h1 className="font-display relative mb-3 w-full max-w-4xl px-4 text-center text-5xl font-extrabold leading-tight tracking-tight md:text-7xl">
        <span
          className="inline-block bg-gradient-to-r from-fuchsia-400 via-violet-600 to-cyan-300 bg-clip-text pb-1.5 pl-0.5 pr-1.5 text-transparent"
          style={{
            WebkitBackgroundClip: "text",
            backgroundClip: "text",
          }}
        >
          Pixora
        </span>
      </h1>

      <p className="relative mb-12 max-w-lg text-center text-lg font-medium leading-relaxed text-pixora-dim md:text-xl">
        Share moments, discover voices, and connect — in a calmer, more
        colorful space than the usual feed.
      </p>

      <div className="relative grid w-full max-w-lg grid-cols-1 gap-4 sm:grid-cols-2">
        <button
          type="button"
          className="w-full rounded-2xl bg-gradient-to-r from-pixora-violet-deep via-violet-600 to-cyan-600 px-6 py-3.5 text-sm font-bold text-white shadow-pixora-glow transition hover:brightness-110 active:scale-[0.98] md:text-base"
          onClick={() => navigate("/signup")}
        >
          Create account
        </button>
        <button
          type="button"
          className="w-full rounded-2xl bg-gradient-to-r from-pixora-violet-deep via-violet-600 to-cyan-600 px-6 py-3.5 text-sm font-bold text-white shadow-pixora-glow transition hover:brightness-110 active:scale-[0.98] md:text-base"
          onClick={() => navigate("/login")}
        >
          Log in
        </button>
      </div>
    </div>
  );
};

export default Landing1;
