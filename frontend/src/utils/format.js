export function initials(name = "") {
  return name.split(/\\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "U";
}
export function titleCase(value = "") {
  return String(value).replace(/[_-]/g, " ").replace(/\\b\\w/g, (letter) => letter.toUpperCase());
}
export function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString(undefined, { day: "2-digit", month: "short", year: "numeric" });
}
export function getId(item) {
  return item?.id ?? item?._id ?? item?.employeeId ?? item?.leaveId;
}
