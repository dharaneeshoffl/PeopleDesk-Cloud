import { SearchX } from "lucide-react";

export default function EmptyState({ title = "No records found", description = "Try changing your search or add a new record." }) {
  return <div className="flex flex-col items-center justify-center px-6 py-14 text-center"><div className="rounded-2xl bg-slate-100 p-3 text-slate-500"><SearchX size={24} /></div><h3 className="mt-4 font-semibold text-slate-800">{title}</h3><p className="mt-1 max-w-sm text-sm text-slate-500">{description}</p></div>;
}
