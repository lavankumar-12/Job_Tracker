import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Briefcase,
  CalendarClock,
  Eye,
  EyeOff,
  FileCheck2,
  Layers,
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";

export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || "/";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    return <Navigate to={from} replace />;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError("");
    const clientErrors = {};
    if (!email.trim()) clientErrors.email = "Email is required";
    if (!password) clientErrors.password = "Password is required";
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      await login({ email: email.trim(), password });
      navigate(from, { replace: true });
    } catch (err) {
      if (err?.errors && Object.keys(err.errors).length > 0) {
        setErrors(err.errors);
      }
      setFormError(err?.message || "Sign in failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen bg-[#F5F6FB]">
      {/* Midnight-indigo hero panel with refreshed copy & live-style preview */}
      <div className="relative hidden w-5/12 flex-col justify-between overflow-hidden bg-gradient-to-br from-[#141132] via-[#1E194C] to-[#0F0C24] p-10 text-indigo-50 lg:flex">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-indigo-500/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-violet-500/20 blur-3xl"
        />

        <div className="relative">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-950/60">
              <Briefcase className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <span className="font-display text-lg font-bold tracking-tight text-white">
                CareerTrack
              </span>
              <p className="text-xs text-indigo-300/80">Placement Workspace</p>
            </div>
          </div>

          <div className="mt-12">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-400/30 bg-indigo-500/15 px-3 py-1 text-xs font-semibold text-indigo-200">
              Campus &amp; Off-Campus Job Companion
            </span>
            <h2 className="font-display mt-4 text-3xl leading-tight font-bold text-white">
              Stay prepared from your first application to your final offer.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-indigo-200/80">
              Keep job descriptions saved before links expire, track online
              assessments and interviews in one place, and check your resume ATS
              match before every submission.
            </p>
          </div>

          {/* Interactive-style summary preview cards */}
          <div className="mt-9 space-y-3">
            <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-4 backdrop-blur-xs">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-xs font-semibold text-indigo-200">
                  <Layers className="h-4 w-4 text-indigo-300" />
                  Stage Progress Snapshot
                </span>
                <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                  On Track
                </span>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
                {["Saved", "Applied", "Assessment", "Interview", "Offer"].map(
                  (stage, idx) => (
                    <span
                      key={stage}
                      className={`rounded-md px-2 py-1 ${
                        idx === 3
                          ? "bg-indigo-500 text-white"
                          : "bg-white/10 text-indigo-200"
                      }`}
                    >
                      {stage}
                    </span>
                  )
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-indigo-200">
                  <FileCheck2 className="h-4 w-4 text-emerald-300" />
                  <span>ATS Score Check</span>
                </div>
                <p className="font-display mt-2 text-2xl font-bold text-white">
                  0–100%
                </p>
                <p className="mt-0.5 text-[11px] text-indigo-200/70">
                  Instant PDF &amp; DOCX audit
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-indigo-200">
                  <CalendarClock className="h-4 w-4 text-amber-300" />
                  <span>Round Reminders</span>
                </div>
                <p className="font-display mt-2 text-2xl font-bold text-white">
                  Timeline
                </p>
                <p className="mt-0.5 text-[11px] text-indigo-200/70">
                  OA, interviews &amp; follow-ups
                </p>
              </div>
            </div>
          </div>
        </div>

        <p className="relative text-xs text-indigo-300/60">
          CareerTrack · Organized job tracking for students and fresh graduates.
        </p>
      </div>

      {/* Form side */}
      <div className="flex flex-1 items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-md rounded-2xl border border-slate-200/80 bg-white p-8 shadow-sm">
          <div className="mb-7 flex items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white">
              <Briefcase className="h-5 w-5" aria-hidden="true" />
            </div>
            <span className="font-display text-lg font-bold text-slate-900">
              CareerTrack
            </span>
          </div>

          <p className="text-xs font-semibold tracking-wider text-indigo-600 uppercase">
            Account Sign In
          </p>
          <h1 className="font-display mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Continue your job search
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Access your saved roles, upcoming rounds, and ATS resume reports.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            {formError && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
              >
                {formError}
              </div>
            )}

            <div>
              <label
                htmlFor="login-email"
                className="block text-sm font-medium text-slate-700"
              >
                Email address
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
              />
              {errors.email && (
                <p className="mt-1 text-xs font-medium text-rose-600">
                  {errors.email}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-sm font-medium text-slate-700"
              >
                Password
              </label>
              <div className="relative mt-1.5">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="block w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-10 pl-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute top-2.5 right-3 rounded-md p-0.5 text-slate-400 hover:text-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1 text-xs font-medium text-rose-600">
                  {errors.password}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50"
            >
              <span>{submitting ? "Signing in..." : "Sign in to workspace"}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600">
            Don&apos;t have an account yet?{" "}
            <Link
              to="/register"
              className="font-semibold text-indigo-600 hover:text-indigo-700 focus:underline focus:outline-none"
            >
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
