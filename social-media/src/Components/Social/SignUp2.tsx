import React, { useState, useMemo, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { HelpCircle } from "lucide-react";
import { PIXORA_INPUT } from "../../constants/formStyles";
import {
  digitsOnly,
  isEmailLike,
  isValidEmailFormat,
} from "../../utils/authHelpers";
import { getRegistryUsers } from "../../utils/userProfile";
import { isFrontendMongoConfigured } from "../../services/appDataSync";
import {
  apiRegister,
  refreshUsersRegistryFromApi,
} from "../../services/backendApi";

const inputClass = PIXORA_INPUT.fullWithSelect;
const labelClass = PIXORA_INPUT.label;

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const MONTHS = [
  { value: "", label: "Month" },
  ...MONTH_NAMES.map((name, i) => ({ value: String(i + 1), label: name })),
];

const SignUp2 = () => {
  const [form, setForm] = useState({
    contact: "",
    password: "",
    birthMonth: "",
    birthDay: "",
    birthYear: "",
    fullName: "",
    userName: "",
  });
  const [error, setError] = useState<Record<string, string>>({});
  const [showPassword, setShowPassword] = useState(false);

  const navigate = useNavigate();

  const years = useMemo(() => {
    const y = new Date().getFullYear();
    const minAge = 13;
    const list = [{ value: "", label: "Year" }];
    for (let i = y - minAge; i >= y - 100; i--) {
      list.push({ value: String(i), label: String(i) });
    }
    return list;
  }, []);

  const daysInMonth = useMemo(() => {
    const m = parseInt(form.birthMonth, 10);
    const y = parseInt(form.birthYear, 10);
    if (!m || !y) return 31;
    return new Date(y, m, 0).getDate();
  }, [form.birthMonth, form.birthYear]);

  const dayOptions = useMemo(() => {
    const list = [{ value: "", label: "Day" }];
    const max = daysInMonth;
    for (let d = 1; d <= max; d++) {
      list.push({ value: String(d), label: String(d) });
    }
    return list;
  }, [daysInMonth]);

  useEffect(() => {
    if (!form.birthDay) return;
    const d = parseInt(form.birthDay, 10);
    if (d > daysInMonth) {
      setForm((prev) => ({ ...prev, birthDay: "" }));
    }
  }, [form.birthMonth, form.birthYear, daysInMonth, form.birthDay]);

  const validate = (): Record<string, string> => {
    const e: Record<string, string> = {};
    const c = form.contact.trim();

    if (!c) e.contact = "Enter a mobile number or email.";
    else if (isEmailLike(c)) {
      if (!isValidEmailFormat(c)) e.contact = "Enter a valid email.";
    } else {
      const d = digitsOnly(c);
      if (d.length < 10) e.contact = "Enter a valid mobile number.";
    }

    if (!form.password) e.password = "Password is required.";
    else if (form.password.length < 6)
      e.password = "Password must be at least 6 characters.";

    if (!form.birthMonth || !form.birthDay || !form.birthYear)
      e.birthday = "Enter your birthday.";

    if (!form.fullName.trim()) e.fullName = "Enter your name.";
    if (!form.userName.trim()) e.userName = "Choose a username.";

    return e;
  };

  const handleChange = (ev) => {
    const { name, value } = ev.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSave = async (ev) => {
    ev.preventDefault();
    const validationError = validate();
    if (Object.keys(validationError).length > 0) {
      setError(validationError);
      return;
    }

    const storedUsers = getRegistryUsers();

    const c = form.contact.trim();
    const email = isEmailLike(c) ? c.toLowerCase() : "";
    const number = !isEmailLike(c) ? digitsOnly(c) : "";

    const userNameLower = form.userName.trim().toLowerCase();
    if (
      storedUsers.some(
        (u) =>
          (u.userName && u.userName.toLowerCase() === userNameLower) ||
          (email && u.email === email) ||
          (number && u.number === number),
      )
    ) {
      setError({
        general: "An account with this email, phone, or username already exists.",
      });
      return;
    }

    const newUser = {
      userName: form.userName.trim(),
      fullName: form.fullName.trim(),
      email,
      number,
      password: form.password,
      birthMonth: form.birthMonth,
      birthDay: form.birthDay,
      birthYear: form.birthYear,
    };

    if (isFrontendMongoConfigured()) {
      try {
        await apiRegister({
          userName: newUser.userName,
          fullName: newUser.fullName,
          email: newUser.email,
          number: newUser.number,
          password: newUser.password,
          birthMonth: newUser.birthMonth,
          birthDay: newUser.birthDay,
          birthYear: newUser.birthYear,
        });
        await refreshUsersRegistryFromApi();
        setError({});
        navigate("/login");
        return;
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Could not create account.";
        setError({ general: msg });
        return;
      }
    }

    localStorage.setItem("users", JSON.stringify([...storedUsers, newUser]));
    void import("../../services/appDataSync").then((m) =>
      m.scheduleAppStatePush(),
    );
    setError({});
    navigate("/login");
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-start px-4 pb-12 pt-10 sm:px-8">
      <div className="w-full max-w-2xl">
        <h1 className="mb-2 text-center font-display text-2xl font-bold tracking-tight">
          <span className="bg-gradient-to-r from-fuchsia-400 via-violet-400 to-cyan-300 bg-clip-text text-transparent">
            Get started on Pixora
          </span>
        </h1>
        <p className="mb-8 text-center text-sm text-cyan-300/95">
          Sign up to see photos and videos from your friends.
        </p>

        <form onSubmit={handleSave} className="flex flex-col gap-5">
          <div>
            <label htmlFor="contact" className={labelClass}>
              Mobile number or email
            </label>
            <input
              id="contact"
              name="contact"
              type="text"
              autoComplete="username"
              placeholder="Mobile number or email"
              className={inputClass}
              value={form.contact}
              onChange={handleChange}
            />
            <p className="mt-1.5 text-xs leading-relaxed text-pixora-muted">
              You may receive notifications from us.{" "}
              <button
                type="button"
                className="cursor-pointer border-0 bg-transparent p-0 text-xs text-pixora-ice/90 underline-offset-2 hover:underline"
              >
                Learn why we ask for your contact information
              </button>
            </p>
            {error.contact && (
              <p className="text-red-400 text-xs mt-1">{error.contact}</p>
            )}
          </div>

          <div>
            <label htmlFor="password" className={labelClass}>
              Password
            </label>
            <div className="relative">
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Password"
                className={`${inputClass} pr-10`}
                value={form.password}
                onChange={handleChange}
              />
              <button
                type="button"
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-pixora-muted hover:text-pixora-ice"
                onClick={() => setShowPassword((v) => !v)}
              >
                <i className={`fa-solid ${showPassword ? "fa-eye-slash" : "fa-eye"}`} />
              </button>
            </div>
            {error.password && (
              <p className="text-red-400 text-xs mt-1">{error.password}</p>
            )}
          </div>

          <div>
            <div className="flex items-center gap-1 mb-1.5">
              <span className={labelClass.replace("mb-1.5", "mb-0")}>Birthday</span>
              <HelpCircle
                className="h-4 w-4 text-pixora-muted"
                strokeWidth={1.75}
                aria-hidden
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <select
                name="birthMonth"
                value={form.birthMonth}
                onChange={handleChange}
                className={inputClass}
              >
                {MONTHS.map((o) => (
                  <option key={o.label} value={o.value} className="bg-pixora-surface">
                    {o.label}
                  </option>
                ))}
              </select>
              <select
                name="birthDay"
                value={form.birthDay}
                onChange={handleChange}
                className={inputClass}
              >
                {dayOptions.map((o) => (
                  <option key={o.label} value={o.value} className="bg-pixora-surface">
                    {o.label}
                  </option>
                ))}
              </select>
              <select
                name="birthYear"
                value={form.birthYear}
                onChange={handleChange}
                className={inputClass}
              >
                {years.map((o) => (
                  <option key={o.label} value={o.value} className="bg-pixora-surface">
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
            {error.birthday && (
              <p className="text-red-400 text-xs mt-1">{error.birthday}</p>
            )}
          </div>

          <div>
            <label htmlFor="fullName" className={labelClass}>
              Name
            </label>
            <input
              id="fullName"
              name="fullName"
              type="text"
              autoComplete="name"
              placeholder="Full name"
              className={inputClass}
              value={form.fullName}
              onChange={handleChange}
            />
            {error.fullName && (
              <p className="text-red-400 text-xs mt-1">{error.fullName}</p>
            )}
          </div>

          <div>
            <label htmlFor="userName" className={labelClass}>
              Username
            </label>
            <input
              id="userName"
              name="userName"
              type="text"
              autoComplete="nickname"
              placeholder="Username"
              className={inputClass}
              value={form.userName}
              onChange={handleChange}
            />
            {error.userName && (
              <p className="text-red-400 text-xs mt-1">{error.userName}</p>
            )}
          </div>

          <div className="space-y-3 text-xs leading-relaxed text-pixora-muted">
            <p>
              People who use our service may have uploaded your contact information to
              Pixora.{" "}
              <button
                type="button"
                className="cursor-pointer border-0 bg-transparent p-0 text-pixora-ice/90 hover:underline"
              >
                Learn more
              </button>
              .
            </p>
            <p>
              By tapping Submit, you agree to create an account and to Pixora&apos;s{" "}
              <button
                type="button"
                className="cursor-pointer border-0 bg-transparent p-0 text-pixora-ice/90 hover:underline"
              >
                Terms
              </button>
              ,{" "}
              <button
                type="button"
                className="cursor-pointer border-0 bg-transparent p-0 text-pixora-ice/90 hover:underline"
              >
                Privacy Policy
              </button>{" "}
              and{" "}
              <button
                type="button"
                className="cursor-pointer border-0 bg-transparent p-0 text-pixora-ice/90 hover:underline"
              >
                Cookies Policy
              </button>
              .
            </p>
            <p className="text-pixora-muted/90">
              The Privacy Policy describes the ways we can use the information we
              collect when you create an account. For example, we use this information
              to provide, personalize and improve our products, including ads.
            </p>
          </div>

          {error.general && (
            <p className="text-red-400 text-sm text-center">{error.general}</p>
          )}

          <button
            type="submit"
            className="w-full rounded-xl bg-gradient-to-r from-pixora-violet-deep to-cyan-600 py-3 text-base font-semibold text-white shadow-pixora-cyan transition hover:brightness-110 active:scale-[0.99]"
          >
            Submit
          </button>
        </form>

        <div className="mt-8 text-center">
          <Link
            to="/login"
            className="text-sm font-semibold text-pixora-ice/90 transition hover:text-pixora-ice hover:underline"
          >
            I already have an account
          </Link>
        </div>
      </div>
    </div>
  );
};

export default SignUp2;
