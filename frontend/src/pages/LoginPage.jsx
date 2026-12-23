
import { useState, useEffect, useRef } from "react";

import {
  Activity,
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  Users,
  ShieldCheck,
  Zap,
  AlertCircle,
  CheckCircle2,
  Loader2,
} from "lucide-react";

import {
  Navigate,
  useNavigate,
  useLocation,
} from "react-router-dom";

import { useAuth } from "../context/AuthContext";

// NEW ANIMATED BACKGROUND IMPORT

import AnimatedBackground from "../components/ui/AnimatedBackground";

const initialForm = {
  name: "",
  email: "",
  password: "",
};

const INVALID_CREDENTIALS =
  "Invalid email address or password. Please enter the correct credentials.";

export default function LoginPage() {
  const {
    user,
    isAuthenticated,
    login,
    register,
  } = useAuth();

  const navigate = useNavigate();

  const location = useLocation();

  const isRegister =
    location.pathname.replace(/\/+$/, "") ===
    "/signup";

  const [showPassword, setShowPassword] =
    useState(false);

  const [form, setForm] = useState(initialForm);

  const [errors, setErrors] = useState({});

  const [touched, setTouched] = useState({});

  const [error, setError] = useState("");

  const [success, setSuccess] = useState("");

  const [busy, setBusy] = useState(false);

  const submitLock = useRef(false);

  const passwordRef = useRef(null);

  // ========================================
  // RESET FORM ON ROUTE CHANGE
  // ========================================

  useEffect(() => {
    setForm({
      ...initialForm,
      email: location.state?.email || "",
    });

    setErrors({});
    setTouched({});
    setError("");

    setSuccess(
      location.state?.message || ""
    );

    setShowPassword(false);

    document.title = isRegister
      ? "Sign Up | PeopleDesk"
      : "Login | PeopleDesk";

  }, [
    location.key,
    location.state,
    isRegister,
  ]);

  // ========================================
  // FOCUS PASSWORD AFTER FAILED LOGIN
  // ========================================

  useEffect(() => {
    if (
      !busy &&
      errors.password === INVALID_CREDENTIALS
    ) {
      passwordRef.current?.focus();
    }
  }, [busy, errors.password]);

  // ========================================
  // INDIVIDUAL FIELD VALIDATION
  // ========================================

  const validateField = (name, value) => {
    switch (name) {
      case "name":
        if (!isRegister) return "";

        if (!value.trim()) {
          return "Full name is required.";
        }

        if (value.trim().length < 3) {
          return "Full name must contain at least 3 characters.";
        }

        if (value.trim().length > 100) {
          return "Full name must not exceed 100 characters.";
        }

        return "";

      case "email":
        if (!value.trim()) {
          return "Email address is required.";
        }

        if (
          !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
            value.trim()
          )
        ) {
          return "Please enter a valid email address.";
        }

        if (value.trim().length > 190) {
          return "Email address is too long.";
        }

        return "";

      case "password":
        if (!value) {
          return "Password is required.";
        }

        if (!isRegister) return "";

        if (value.length < 8) {
          return "Password must contain at least 8 characters.";
        }

        if (!/[A-Z]/.test(value)) {
          return "Password must contain an uppercase letter.";
        }

        if (!/[a-z]/.test(value)) {
          return "Password must contain a lowercase letter.";
        }

        if (!/[0-9]/.test(value)) {
          return "Password must contain a number.";
        }

        if (!/[^A-Za-z0-9\s]/.test(value)) {
          return "Password must contain a special character.";
        }

        if (
          new TextEncoder().encode(value).length > 72
        ) {
          return "Password must not exceed 72 bytes.";
        }

        return "";

      default:
        return "";
    }
  };

  // ========================================
  // VALIDATE COMPLETE FORM
  // ========================================

  const validateForm = () => {
    const newErrors = {};

    const fields = isRegister
      ? ["name", "email", "password"]
      : ["email", "password"];

    fields.forEach((field) => {
      const message = validateField(
        field,
        form[field]
      );

      if (message) {
        newErrors[field] = message;
      }
    });

    setErrors(newErrors);

    setTouched({
      name: true,
      email: true,
      password: true,
    });

    return Object.keys(newErrors).length === 0;
  };

  // ========================================
  // INPUT CHANGE HANDLER
  // ========================================

  const change = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
    setSuccess("");

    setErrors((previous) => {
      const updated = { ...previous };

      if (
        updated.password === INVALID_CREDENTIALS
      ) {
        updated.password = "";
      }

      if (touched[name]) {
        updated[name] = validateField(
          name,
          value
        );
      }

      return updated;
    });
  };

  // ========================================
  // INPUT BLUR HANDLER
  // ========================================

  const handleBlur = (e) => {
    const { name, value } = e.target;

    setTouched((previous) => ({
      ...previous,
      [name]: true,
    }));

    setErrors((previous) => ({
      ...previous,
      [name]: validateField(name, value),
    }));
  };

  // ========================================
  // ORIGINAL INPUT STYLING
  // ========================================

  const inputClass = (
    field,
    extraClass = ""
  ) => {
    return `input ${extraClass} ${
      errors[field]
        ? "!border-rose-500 !bg-rose-50/30 focus:!border-rose-500 focus:!ring-rose-200"
        : touched[field] && form[field]
          ? "!border-emerald-500 focus:!ring-emerald-100"
          : ""
    }`;
  };

  // ========================================
  // LOGIN / REGISTER TOGGLE
  // ========================================

  const toggleMode = () => {
    if (busy || submitLock.current) return;

    navigate(
      isRegister ? "/login" : "/signup",
      {
        state: {
          email: form.email.trim(),
        },
      }
    );
  };

  // ========================================
  // API ERROR HANDLING
  // ========================================

  const getErrorMessage = (err) => {
    const status = err?.response?.status;

    const message =
      err?.response?.data?.message;

    if (
      err?.code === "ECONNABORTED" ||
      err?.code === "ETIMEDOUT"
    ) {
      return "Request timed out. Please try again.";
    }

    if (status === 401) {
      return INVALID_CREDENTIALS;
    }

    if (status === 409) {
      return (
        message ||
        "An account with this email already exists."
      );
    }

    if (status === 400 || status === 422) {
      return (
        message ||
        "Please check your entered details."
      );
    }

    if (status === 403) {
      return "Access denied.";
    }

    if (status === 404) {
      return "Authentication API not found.";
    }

    if (status === 429) {
      return "Too many attempts. Please try again later.";
    }

    if (status >= 500) {
      return "Server error. Please try again later.";
    }

    if (
      err?.code === "ERR_NETWORK" ||
      (err?.request && !err?.response)
    ) {
      return "Unable to connect to the server. Please check your connection.";
    }

    return (
      message ||
      err?.message ||
      "Something went wrong. Please try again."
    );
  };

  // ========================================
  // INCORRECT PASSWORD HANDLER
  // ========================================

  const handleInvalidCredentials = () => {
    setError(INVALID_CREDENTIALS);

    setForm((previous) => ({
      ...previous,
      password: "",
    }));

    setErrors((previous) => ({
      ...previous,
      password: INVALID_CREDENTIALS,
    }));

    setShowPassword(false);
  };

  // ========================================
  // FORM SUBMISSION
  // ========================================

  const submit = async (e) => {
    e.preventDefault();

    if (busy || submitLock.current) return;

    setError("");
    setSuccess("");

    if (!validateForm()) {
      return;
    }

    submitLock.current = true;

    setBusy(true);

    try {
      // ====================================
      // SIGNUP REQUEST
      // ====================================

      if (isRegister) {
        const payload = {
          name: form.name.trim(),

          email: form.email
            .trim()
            .toLowerCase(),

          password: form.password,
        };

        const result = await register(payload);

        if (result?.ok) {
          navigate("/login", {
            replace: true,

            state: {
              email: payload.email,

              message:
                "Account created successfully. Please sign in.",
            },
          });
        } else {
          setError(
            result?.message ||
              "Registration failed. Please try again."
          );
        }

        return;
      }

      // ====================================
      // LOGIN REQUEST
      // ====================================

      const payload = {
        email: form.email
          .trim()
          .toLowerCase(),

        password: form.password,
      };

      const result = await login(payload);

      // ====================================
      // SUCCESSFUL LOGIN
      // ====================================

      if (result?.ok) {
        navigate("/", {
          replace: true,
        });

        return;
      }

      // ====================================
      // INCORRECT PASSWORD
      // ====================================

      if (
        result?.status === 401 ||
        /invalid.*(email|password|credentials)|incorrect password|wrong password/i.test(
          result?.message || ""
        )
      ) {
        handleInvalidCredentials();

        return;
      }

      setError(
        result?.message ||
          "Sign in failed. Please try again."
      );

    } catch (err) {
      if (
        !isRegister &&
        err?.response?.status === 401
      ) {
        handleInvalidCredentials();
      } else {
        setError(getErrorMessage(err));
      }

    } finally {
      submitLock.current = false;

      setBusy(false);
    }
  };

  // ========================================
  // AUTHENTICATED USER REDIRECT
  // ========================================

  if (isAuthenticated ?? Boolean(user)) {
    return <Navigate to="/" replace />;
  }

  // ========================================
  // ORIGINAL LOGIN PAGE UI
  // ========================================

  return (
    <div
      style={{ colorScheme: "light" }}
      className="min-h-screen bg-white lg:grid lg:grid-cols-[1.05fr_0.95fr]"
    >

      {/* ==================================
          LEFT ANIMATED SECTION
      ================================== */}

      <section className="relative isolate hidden min-h-screen overflow-hidden bg-slate-950 p-12 text-white lg:flex lg:flex-col lg:justify-between xl:p-16">

        {/* ORIGINAL GRADIENT EFFECTS */}

        <div className="pointer-events-none absolute -right-28 -top-24 h-96 w-96 rounded-full bg-teal-400/20 blur-3xl" />

        <div className="pointer-events-none absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-blue-500/20 blur-3xl" />

        {/* NEW ANIMATED BACKGROUND */}

        <AnimatedBackground />

        {/* ORIGINAL LOGO */}

        <div className="relative z-10 flex items-center gap-3">

          <img
            src="/peopledesk.png"
            alt="PeopleDesk Logo"
            width={60}
            height={60}
          />

          <span className="text-xl font-bold">
            PeopleDesk
          </span>

        </div>

        {/* ORIGINAL MAIN CONTENT */}

        <div className="relative z-10 max-w-xl">

          <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-teal-200">

            <Zap size={14} />

            PEOPLE OPERATIONS, SIMPLIFIED

          </p>

          <h1 className="text-5xl font-bold leading-[1.12] tracking-tight xl:text-6xl">

            Your people.

            <br />

            <span className="text-teal-300">
              One clear view.
            </span>

          </h1>

          <p className="mt-6 max-w-md text-base leading-7 text-slate-300">

            Bring employee records, attendance, departments,
            and leave workflows together in one thoughtful
            workspace.

          </p>

          {/* ORIGINAL FEATURE CARDS */}

          <div className="mt-10 grid grid-cols-3 gap-3">

            {[
              ["01", "Employee data"],
              ["02", "Team insights"],
              ["03", "Simple workflows"],
            ].map(([n, label]) => (
              <div
                key={n}
                className="rounded-2xl border border-white/10 bg-white/5 p-4"
              >

                <p className="text-xs font-bold text-teal-300">
                  {n}
                </p>

                <p className="mt-2 text-xs font-medium text-slate-200">
                  {label}
                </p>

              </div>
            ))}

          </div>

        </div>

        {/* ORIGINAL LEFT FOOTER */}

        <div className="relative z-10 flex items-center gap-2 text-xs text-slate-400">

          <ShieldCheck size={16} />

          Designed for your team's daily work.

        </div>

      </section>

      {/* ==================================
          RIGHT WHITE LOGIN SECTION
      ================================== */}

      <section className="flex min-h-screen items-center justify-center bg-white px-5 py-10 sm:px-10">

        <div className="w-full max-w-md">

          {/* MOBILE LOGO */}

          <div className="mb-10 flex items-center gap-3 lg:hidden">

            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-700 text-white">

              <Activity size={23} />

            </div>

            <span className="text-xl font-bold text-slate-950">
              PeopleDesk
            </span>

          </div>

          {/* ORIGINAL HEADING */}

          <div className="mb-8">

            <p className="text-sm font-semibold text-teal-700">

              WELCOME {isRegister ? "ABOARD" : "BACK"}

            </p>

            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">

              {isRegister
                ? "Create your account"
                : "Sign in to your workspace"}

            </h2>

            <p className="mt-3 text-sm leading-6 text-slate-500">

              {isRegister
                ? "Set up your PeopleDesk account."
                : "Enter your details to access your people dashboard."}

            </p>

          </div>

          {/* AUTHENTICATION FORM */}

          <form
            onSubmit={submit}
            className="space-y-5"
            noValidate
          >

            {/* FULL NAME */}

            {isRegister && (
              <div>

                <label
                  className="label"
                  htmlFor="name"
                >

                  Full name

                  <span className="ml-1 text-rose-500">
                    *
                  </span>

                </label>

                <div className="relative">

                  <Users
                    size={17}
                    className={`absolute left-3.5 top-3.5 ${
                      errors.name
                        ? "text-rose-500"
                        : "text-slate-400"
                    }`}
                  />

                  <input
                    className={inputClass(
                      "name",
                      "pl-10"
                    )}
                    id="name"
                    name="name"
                    value={form.name}
                    onChange={change}
                    onBlur={handleBlur}
                    placeholder="Your full name"
                    autoComplete="name"
                    disabled={busy}
                    maxLength={100}
                    aria-invalid={Boolean(errors.name)}
                    aria-describedby={
                      errors.name
                        ? "name-error"
                        : undefined
                    }
                    required
                  />

                </div>

                {errors.name && (
                  <p
                    id="name-error"
                    role="alert"
                    className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-rose-600"
                  >

                    <AlertCircle
                      size={13}
                      className="shrink-0"
                    />

                    {errors.name}

                  </p>
                )}

              </div>
            )}

            {/* EMAIL ADDRESS */}

            <div>

              <label
                className="label"
                htmlFor="email"
              >

                Email address

                <span className="ml-1 text-rose-500">
                  *
                </span>

              </label>

              <div className="relative">

                <Mail
                  size={17}
                  className={`absolute left-3.5 top-3.5 ${
                    errors.email
                      ? "text-rose-500"
                      : "text-slate-400"
                  }`}
                />

                <input
                  className={inputClass(
                    "email",
                    "pl-10"
                  )}
                  id="email"
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={change}
                  onBlur={handleBlur}
                  placeholder="you@company.com"
                  autoComplete="email"
                  disabled={busy}
                  maxLength={190}
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={
                    errors.email
                      ? "email-error"
                      : undefined
                  }
                  required
                />

              </div>

              {errors.email && (
                <p
                  id="email-error"
                  role="alert"
                  className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-rose-600"
                >

                  <AlertCircle
                    size={13}
                    className="shrink-0"
                  />

                  {errors.email}

                </p>
              )}

            </div>

            {/* PASSWORD */}

            <div>

              <div className="mb-1.5 flex items-center justify-between">

                <label
                  className="label mb-0"
                  htmlFor="password"
                >

                  Password

                  <span className="ml-1 text-rose-500">
                    *
                  </span>

                </label>

                <span className="text-xs font-semibold text-teal-700">

                  Secure access

                </span>

              </div>

              <div className="relative">

                <LockKeyhole
                  size={17}
                  className={`absolute left-3.5 top-3.5 ${
                    errors.password
                      ? "text-rose-500"
                      : "text-slate-400"
                  }`}
                />

                <input
                  ref={passwordRef}
                  className={inputClass(
                    "password",
                    "pl-10 pr-11"
                  )}
                  id="password"
                  type={
                    showPassword
                      ? "text"
                      : "password"
                  }
                  name="password"
                  value={form.password}
                  onChange={change}
                  onBlur={handleBlur}
                  placeholder="Enter your password"
                  autoComplete={
                    isRegister
                      ? "new-password"
                      : "current-password"
                  }
                  disabled={busy}
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={
                    errors.password === INVALID_CREDENTIALS
                      ? "auth-error"
                      : errors.password
                        ? "password-error"
                        : isRegister
                          ? "password-requirements"
                          : undefined
                  }
                  required
                />

                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    setShowPassword(
                      (previous) => !previous
                    )
                  }
                  aria-label={
                    showPassword
                      ? "Hide password"
                      : "Show password"
                  }
                  className="absolute right-3 top-3 rounded-lg p-1 text-slate-400 hover:text-slate-700"
                >

                  {showPassword ? (
                    <EyeOff size={17} />
                  ) : (
                    <Eye size={17} />
                  )}

                </button>

              </div>

              {errors.password &&
                errors.password !== INVALID_CREDENTIALS && (
                  <p
                    id="password-error"
                    role="alert"
                    className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-rose-600"
                  >

                    <AlertCircle
                      size={13}
                      className="shrink-0"
                    />

                    {errors.password}

                  </p>
                )}

              {/* PASSWORD REQUIREMENTS */}

              {isRegister && (
                <div
                  id="password-requirements"
                  className="mt-3 rounded-xl border border-slate-100 bg-slate-50 p-3"
                >

                  <p className="mb-2 text-xs font-semibold text-slate-700">

                    Password requirements

                  </p>

                  <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">

                    {[
                      {
                        label: "At least 8 characters",

                        valid: form.password.length >= 8,
                      },
                      {
                        label: "Uppercase letter",

                        valid: /[A-Z]/.test(
                          form.password
                        ),
                      },
                      {
                        label: "Lowercase letter",

                        valid: /[a-z]/.test(
                          form.password
                        ),
                      },
                      {
                        label: "One number",

                        valid: /[0-9]/.test(
                          form.password
                        ),
                      },
                      {
                        label: "Special character",

                        valid: /[^A-Za-z0-9\s]/.test(
                          form.password
                        ),
                      },
                    ].map((item) => (
                      <div
                        key={item.label}
                        className={`flex items-center gap-1.5 text-xs ${
                          item.valid
                            ? "text-emerald-600"
                            : "text-slate-400"
                        }`}
                      >

                        <CheckCircle2
                          size={13}
                          className="shrink-0"
                        />

                        {item.label}

                      </div>
                    ))}

                  </div>

                </div>
              )}

            </div>

            {/* ERROR MESSAGE */}

            {error && (
              <div
                id="auth-error"
                role="alert"
                aria-live="assertive"
                className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-3 text-sm text-rose-700"
              >

                <AlertCircle
                  size={17}
                  className="mt-0.5 shrink-0"
                />

                <span>{error}</span>

              </div>
            )}

            {/* SUCCESS MESSAGE */}

            {success && (
              <div
                role="status"
                className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-3 text-sm text-emerald-700"
              >

                <CheckCircle2
                  size={17}
                  className="mt-0.5 shrink-0"
                />

                <span>{success}</span>

              </div>
            )}

            {/* ORIGINAL SUBMIT BUTTON */}

            <button
              type="submit"
              disabled={busy}
              aria-busy={busy}
              className="btn-primary w-full py-3 disabled:cursor-not-allowed disabled:opacity-60"
            >

              {busy ? (
                <>

                  <Loader2
                    size={17}
                    className="animate-spin"
                  />

                  {isRegister
                    ? "Creating account..."
                    : "Signing in..."}

                </>
              ) : (
                <>

                  {isRegister
                    ? "Create account"
                    : "Sign in"}

                  <ArrowRight size={17} />

                </>
              )}

            </button>

          </form>

          {/* LOGIN / REGISTER SWITCH */}

          <p className="mt-7 text-center text-sm text-slate-500">

            {isRegister
              ? "Already have an account?"
              : "New to PeopleDesk?"}{" "}

            <button
              type="button"
              onClick={toggleMode}
              disabled={busy}
              className="font-semibold text-teal-700 hover:text-teal-900 disabled:opacity-50"
            >

              {isRegister
                ? "Sign in"
                : "Create account"}

            </button>

          </p>

          {/* ORIGINAL FOOTER */}

          <p className="mt-10 text-center text-xs leading-5 text-slate-400">

            By continuing, you agree to your organization's
            access and data policies.

          </p>

        </div>

      </section>

    </div>
  );
}
