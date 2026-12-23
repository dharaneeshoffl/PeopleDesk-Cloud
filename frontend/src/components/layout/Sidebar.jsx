
import { useEffect, useState } from "react";

import { NavLink } from "react-router-dom";

import {
  Activity,
  Building2,
  CalendarCheck,
  LayoutDashboard,
  LogOut,
  Users,
  WalletCards,
  X,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";

import { initials } from "../../utils/format";

import AnimatedBackground from "../ui/AnimatedBackground";

// ========================================
// SIDEBAR NAVIGATION LINKS
// ========================================

const links = [
  {
    to: "/",
    label: "Overview",
    icon: LayoutDashboard,
    end: true,
  },
  {
    to: "/employees",
    label: "Employees",
    icon: Users,
  },
  {
    to: "/departments",
    label: "Departments",
    icon: Building2,
  },
  {
    to: "/attendance",
    label: "Attendance",
    icon: CalendarCheck,
  },
  {
    to: "/leaves",
    label: "Leave requests",
    icon: WalletCards,
  },
];

// ========================================
// SIDEBAR COMPONENT
// ========================================

export default function Sidebar({ open, onClose }) {
  const { user, logout } = useAuth();

  const [imageError, setImageError] = useState(false);

  // Support existing profile picture fields.

  const profileImage =
    user?.image_url ||
    user?.profile_image_url ||
    user?.avatar_url ||
    "";

  // Reset image error when profile image changes.

  useEffect(() => {
    setImageError(false);
  }, [profileImage]);

  // ========================================
  // CLOSE MOBILE SIDEBAR WITH ESCAPE KEY
  // ========================================

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onClose?.();
      }
    };

    document.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {
      document.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, [open, onClose]);

  // ========================================
  // LOGOUT
  // ========================================

  const handleLogout = () => {
    onClose?.();

    logout();
  };

  return (
    <>
      {/* ==================================
          ORIGINAL MOBILE OVERLAY
      ================================== */}

      {open && (
        <button
          type="button"
          aria-label="Close menu overlay"
          className="fixed inset-0 z-30 bg-slate-950/40 backdrop-blur-[2px] lg:hidden"
          onClick={onClose}
        />
      )}

      {/* ==================================
          ORIGINAL SIDEBAR CONTAINER
      ================================== */}

      <aside
        aria-label="Main sidebar"
        className={`
          fixed inset-y-0 left-0 z-40
          isolate flex w-[260px] flex-col
          overflow-hidden
          bg-slate-950 text-white
          transition-transform duration-300
          ease-in-out
          motion-reduce:transition-none
          lg:translate-x-0
          ${
            open
              ? "translate-x-0"
              : "-translate-x-full"
          }
        `}
      >

        {/* ==================================
            NEW ANIMATED BACKGROUND
        ================================== */}

        <AnimatedBackground
          particleCount={35}
          connectionDistance={110}
          speed={0.55}
          opacity={0.65}
          color="45, 212, 191"
        />

        {/* SOFT BACKGROUND GLOW */}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-16 z-0 h-52 w-52 rounded-full bg-teal-500/10 blur-3xl"
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-20 -left-20 z-0 h-56 w-56 rounded-full bg-blue-500/10 blur-3xl"
        />

        {/* ==================================
            ORIGINAL LOGO SECTION
        ================================== */}

        <div className="relative z-10 flex h-[76px] shrink-0 items-center justify-between border-b border-white/10 px-6">

          <div className="flex items-center gap-3">

            <img
              src="/peopledesk.png"
              alt="PeopleDesk Logo"
              width={60}
              height={60}
              className="shrink-0 object-contain"
            />

            <div>

              <p className="text-lg font-bold tracking-tight">
                PeopleDesk
              </p>

              <p className="text-[10px] font-semibold tracking-[0.2em] text-slate-400">
                PEOPLE OPERATIONS
              </p>

            </div>

          </div>

          {/* MOBILE CLOSE BUTTON */}

          <button
            type="button"
            onClick={onClose}
            aria-label="Close sidebar"
            className="
              rounded-lg p-2 text-slate-400
              transition-colors duration-200
              hover:bg-white/10 hover:text-white
              focus-visible:outline-none
              focus-visible:ring-2
              focus-visible:ring-teal-400
              lg:hidden
            "
          >

            <X size={18} />

          </button>

        </div>

        {/* ==================================
            ORIGINAL NAVIGATION SECTION
        ================================== */}

        <div className="relative z-10 min-h-0 flex-1 overflow-y-auto px-4 pt-7">

          <p className="px-3 pb-3 text-[10px] font-bold tracking-[0.18em] text-slate-500">
            WORKSPACE
          </p>

          <nav
            aria-label="Workspace navigation"
            className="space-y-1"
          >

            {links.map(
              ({ to, label, icon: Icon, end }) => (

                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `
                      group relative flex items-center
                      gap-3 rounded-xl px-3 py-3
                      text-sm font-medium
                      transition-all duration-200
                      motion-reduce:transition-none
                      focus-visible:outline-none
                      focus-visible:ring-2
                      focus-visible:ring-teal-300
                      ${
                        isActive
                          ? "bg-teal-400 text-slate-950 shadow-lg shadow-teal-950/20"
                          : "text-slate-300 hover:bg-white/5 hover:text-white"
                      }
                    `
                  }
                >

                  {({ isActive }) => (
                    <>

                      {/* NAVIGATION ICON */}

                      <Icon
                        size={18}
                        className={`
                          shrink-0
                          transition-transform duration-200
                          motion-reduce:transform-none
                          ${
                            isActive
                              ? "scale-105"
                              : "group-hover:scale-110"
                          }
                        `}
                      />

                      {/* ORIGINAL NAVIGATION LABEL */}

                      <span className="flex-1">
                        {label}
                      </span>

                      {/* NEW ACTIVE MENU INDICATOR */}

                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="h-1.5 w-1.5 shrink-0 rounded-full bg-slate-950/70 motion-safe:animate-pulse"
                        />
                      )}

                    </>
                  )}

                </NavLink>

              )
            )}

          </nav>

        </div>

        {/* ==================================
            ORIGINAL USER PROFILE SECTION
        ================================== */}

        <div className="relative z-10 mt-auto shrink-0 p-4">

          <div className="
            rounded-2xl
            border border-white/10
            bg-white/5 p-3
            backdrop-blur-sm
            transition-colors duration-300
            hover:border-teal-400/20
          ">

            <div className="flex items-center gap-3">

              {/* PROFILE PICTURE */}

              <div className="relative shrink-0">

                <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl bg-slate-700 text-sm font-bold">

                  {profileImage && !imageError ? (

                    <img
                      src={profileImage}
                      alt={user?.name || "User profile"}
                      className="h-full w-full object-cover"
                      onError={() => setImageError(true)}
                      referrerPolicy="no-referrer"
                    />

                  ) : (

                    initials(
                      user?.name ||
                      user?.email ||
                      "Admin"
                    )

                  )}

                </div>

                {/* NEW SESSION STATUS INDICATOR */}

                {user && (
                  <span
                    title="Signed in"
                    aria-label="Signed in"
                    className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-slate-950 bg-emerald-400"
                  />
                )}

              </div>

              {/* ORIGINAL USER INFORMATION */}

              <div className="min-w-0 flex-1">

                <p
                  title={user?.name || "Administrator"}
                  className="truncate text-sm font-semibold"
                >

                  {user?.name || "Administrator"}

                </p>

                <p
                  title={user?.role || "People Admin"}
                  className="truncate text-xs text-slate-400"
                >

                  {user?.role || "People Admin"}

                </p>

              </div>

            </div>

            {/* ==================================
                ORIGINAL SIGN OUT BUTTON
            ================================== */}

            <button
              type="button"
              onClick={handleLogout}
              className="
                group mt-3 flex w-full
                items-center gap-2 rounded-xl
                px-2 py-2 text-xs font-semibold
                text-slate-300
                transition-all duration-200
                hover:bg-white/10 hover:text-white
                focus-visible:outline-none
                focus-visible:ring-2
                focus-visible:ring-teal-400
              "
            >

              <LogOut
                size={15}
                className="transition-transform duration-200 motion-safe:group-hover:translate-x-0.5"
              />

              Sign out

            </button>

          </div>

          {/* ==================================
              ORIGINAL SIDEBAR FOOTER
          ================================== */}

          <p className="mt-4 text-center text-[10px] text-slate-600">

            PeopleDesk UI · v1.0

          </p>

        </div>

      </aside>
    </>
  );
}
