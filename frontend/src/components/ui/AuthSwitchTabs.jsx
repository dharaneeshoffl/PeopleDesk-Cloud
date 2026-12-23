
import { LogIn, UserPlus } from "lucide-react";

export default function AuthSwitchTabs({
  isRegister,
  onSwitch,
  disabled = false,
}) {
  return (
    <div
      className="
        relative mb-7 grid grid-cols-2 gap-1
        rounded-2xl border border-slate-200
        bg-slate-100 p-1.5
      "
      aria-label="Authentication navigation"
    >
      {/* Animated sliding background */}

      <div
        aria-hidden="true"
        className={`
          pointer-events-none absolute
          bottom-1.5 left-1.5 top-1.5
          w-[calc(50%-6px)]
          rounded-xl border border-slate-200/70
          bg-white shadow-sm
          transition-transform duration-300
          ease-in-out motion-reduce:transition-none
          ${
            isRegister
              ? "translate-x-full"
              : "translate-x-0"
          }
        `}
      />

      {/* Login Tab */}

      <button
        type="button"
        disabled={disabled}
        aria-pressed={!isRegister}
        onClick={() => onSwitch(false)}
        className={`
          relative z-10 flex items-center
          justify-center gap-2 rounded-xl
          px-4 py-3 text-sm font-semibold
          transition-colors duration-200
          focus-visible:outline-none
          focus-visible:ring-2
          focus-visible:ring-teal-500
          disabled:cursor-not-allowed
          disabled:opacity-60
          ${
            !isRegister
              ? "text-teal-700"
              : "text-slate-500 hover:text-slate-800"
          }
        `}
      >
        <LogIn size={18} strokeWidth={2} />

        <span>Login</span>

        {!isRegister && (
          <span
            className="
              absolute bottom-1 left-1/2
              h-[2px] w-7 -translate-x-1/2
              rounded-full bg-teal-500
            "
          />
        )}
      </button>

      {/* Sign Up Tab */}

      <button
        type="button"
        disabled={disabled}
        aria-pressed={isRegister}
        onClick={() => onSwitch(true)}
        className={`
          relative z-10 flex items-center
          justify-center gap-2 rounded-xl
          px-4 py-3 text-sm font-semibold
          transition-colors duration-200
          focus-visible:outline-none
          focus-visible:ring-2
          focus-visible:ring-teal-500
          disabled:cursor-not-allowed
          disabled:opacity-60
          ${
            isRegister
              ? "text-teal-700"
              : "text-slate-500 hover:text-slate-800"
          }
        `}
      >
        <UserPlus size={18} strokeWidth={2} />

        <span>Sign Up</span>

        {isRegister && (
          <span
            className="
              absolute bottom-1 left-1/2
              h-[2px] w-7 -translate-x-1/2
              rounded-full bg-teal-500
            "
          />
        )}
      </button>
    </div>
  );
}
~
