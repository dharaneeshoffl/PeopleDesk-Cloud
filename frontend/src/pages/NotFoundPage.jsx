import { Link, useLocation, useNavigate } from "react-router-dom";

import {
  ArrowLeft,
  ArrowRight,
  Home,
  FileQuestion,
  AlertCircle,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

export default function NotFoundPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const { isAuthenticated } = useAuth();

  const redirectPath = isAuthenticated ? "/" : "/login";

  // ========================================
  // GO BACK HANDLER
  // ========================================

  const handleGoBack = () => {
    if (location.key !== "default") {
      navigate(-1);
    } else {
      navigate(redirectPath, {
        replace: true,
      });
    }
  };

  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4 py-12 sm:px-6">
      <div className="mx-auto w-full max-w-lg text-center">
        {/* ERROR ICON */}
        <div className="relative mx-auto mb-6 flex h-24 w-24 items-center justify-center rounded-3xl border border-teal-100 bg-teal-50">
          <FileQuestion size={46} strokeWidth={1.5} className="text-teal-700" />

          <div className="absolute -right-2 -top-2 flex h-8 w-8 items-center justify-center rounded-full border-4 border-white bg-amber-100 text-amber-600">
            <AlertCircle size={17} />
          </div>
        </div>

        {/* ERROR BADGE */}
        <span className="inline-flex items-center gap-2 rounded-full border border-teal-100 bg-teal-50 px-3 py-1.5 text-xs font-bold tracking-widest text-teal-700">
          <span className="h-2 w-2 animate-pulse rounded-full bg-teal-600" />
          404 ERROR
        </span>

        {/* ERROR CODE */}
        <h1 className="mt-5 text-7xl font-extrabold tracking-tight text-slate-950 sm:text-8xl">
          404
        </h1>

        {/* ERROR TITLE */}
        <h2 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Page not found
        </h2>

        {/* ERROR DESCRIPTION */}
        <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-slate-500">
          The page you requested doesn't exist, may have been moved, or is no
          longer available.
        </p>

        {/* REQUESTED URL */}
        <div className="mx-auto mt-6 max-w-sm rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
          <p className="text-xs font-medium text-slate-500">Requested page</p>

          <p className="mt-1 break-all font-mono text-sm font-semibold text-slate-700">
            {location.pathname}
          </p>
        </div>

        {/* NAVIGATION BUTTONS */}
        <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
          {/* GO BACK BUTTON */}
          <button
            type="button"
            onClick={handleGoBack}
            className="btn-secondary inline-flex w-full items-center justify-center gap-2 transition hover:-translate-y-0.5 sm:w-auto"
          >
            <ArrowLeft size={17} />
            Go back
          </button>

          {/* DASHBOARD OR LOGIN BUTTON */}
          <Link
            to={redirectPath}
            replace
            className="btn-primary inline-flex w-full items-center justify-center gap-2 transition hover:-translate-y-0.5 sm:w-auto"
          >
            <Home size={17} />

            {isAuthenticated ? "Back to dashboard" : "Back to sign in"}

            <ArrowRight size={16} />
          </Link>
        </div>

        {/* FOOTER */}
        <div className="mt-10 border-t border-slate-100 pt-5">
          <p className="text-sm font-bold text-slate-800">
            People<span className="text-teal-700">Desk</span>
          </p>

          <p className="mt-1 text-xs text-slate-400">
            People operations, simplified.
          </p>

          <p className="mt-3 text-xs text-slate-400">
            © {new Date().getFullYear()} PeopleDesk. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  );
}

