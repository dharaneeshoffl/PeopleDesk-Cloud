import { titleCase } from "../../utils/format";

export default function StatusBadge({ status }) {
  const value = String(status || "unknown").toLowerCase();
  let classes = "bg-slate-100 text-slate-600";
  if (["active", "present", "approved", "completed"].includes(value)) classes = "bg-emerald-50 text-emerald-700 ring-emerald-600/10";
  else if (["pending", "on leave", "on_leave"].includes(value)) classes = "bg-amber-50 text-amber-700 ring-amber-600/10";
  else if (["inactive", "absent", "rejected", "declined"].includes(value)) classes = "bg-rose-50 text-rose-700 ring-rose-600/10";
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${classes}`}>{titleCase(status || "Unknown")}</span>;
}
