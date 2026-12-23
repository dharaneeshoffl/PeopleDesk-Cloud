import { motion } from "framer-motion";

import { Bell, Menu, Search } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

export default function Header({ onMenu }) {
  const { user } = useAuth();

  const avatarInitials = (user?.name || "Administrator")
    .split(" ")
    .map((x) => x[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <motion.header
      initial={{ opacity: 0, y: -15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.4,
        ease: "easeOut",
      }}
      className="sticky top-0 z-20 flex h-[76px] items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-xl sm:px-7 lg:px-9"
    >
      {/* Left Section */}
      <div className="flex items-center gap-3">
        {/* Mobile Menu */}
        <motion.button
          onClick={onMenu}
          aria-label="Open navigation"
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.9 }}
          className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
        >
          <Menu size={21} />
        </motion.button>

        {/* Search Workspace */}
        <motion.div
          whileHover={{
            scale: 1.02,
            borderColor: "#99f6e4",
          }}
          transition={{ duration: 0.2 }}
          className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-400 sm:flex"
        >
          <Search size={16} />

          <span>People operations workspace</span>
        </motion.div>

        {/* Mobile Logo */}
        <motion.span
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-sm font-semibold text-slate-700 sm:hidden"
        >
          PeopleDesk
        </motion.span>
      </div>

      {/* Right Section */}
      <div className="flex items-center gap-3">
        {/* Notifications */}
        <motion.button
          aria-label="Notifications"
          whileHover={{
            scale: 1.08,
            backgroundColor: "#f8fafc",
          }}
          whileTap={{ scale: 0.9 }}
          className="relative rounded-xl border border-slate-200 p-2.5 text-slate-500"
        >
          <motion.div
            animate={{ rotate: [0, -10, 10, -5, 0] }}
            transition={{
              duration: 0.6,
              repeat: 0,
            }}
          >
            <Bell size={18} />
          </motion.div>

          {/* Notification Indicator */}
          <motion.span
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{
              type: "spring",
              stiffness: 400,
              damping: 15,
            }}
            className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-rose-500 ring-2 ring-white"
          />
        </motion.button>

        {/* User Information */}
        <motion.div
          initial={{ opacity: 0, x: 10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.35 }}
          className="hidden text-right sm:block"
        >
          <p className="text-sm font-semibold text-slate-800">
            {user?.name || "Administrator"}
          </p>

          <p className="text-xs text-slate-500">
            {user?.email || "admin@peopledesk.com"}
          </p>
        </motion.div>

        {/* User Avatar */}
        <motion.div
          initial={{ opacity: 0, scale: 0.7 }}
          animate={{ opacity: 1, scale: 1 }}
          whileHover={{
            scale: 1.1,
            rotate: 3,
          }}
          whileTap={{ scale: 0.95 }}
          transition={{
            type: "spring",
            stiffness: 300,
            damping: 20,
          }}
          className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-100 text-sm font-bold text-teal-800"
        >
          {avatarInitials}
        </motion.div>
      </div>
    </motion.header>
  );
}
