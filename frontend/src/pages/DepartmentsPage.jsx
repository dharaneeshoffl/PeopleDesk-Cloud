
import {
  useEffect,
  useState,
  useMemo,
  useRef,
} from "react";

import {
  Building2,
  Plus,
  Users,
  UserCheck,
  UserMinus,
  Search,
  RefreshCw,
  Loader2,
  AlertCircle,
  CheckCircle2,
  UserRound,
  Trash2,
  Pencil,
  Save,
  X,
} from "lucide-react";

import {
  departmentService,
  employeeService,
} from "../services/peopleService";

// ========================================
// INITIAL FORM
// ========================================

const initialForm = {
  name: "",
  description: "",
  manager: "",
};

const departmentColors = [
  "bg-teal-50 text-teal-700",
  "bg-violet-50 text-violet-700",
  "bg-blue-50 text-blue-700",
  "bg-amber-50 text-amber-700",
  "bg-rose-50 text-rose-700",
  "bg-indigo-50 text-indigo-700",
];

// ========================================
// WHITE UI STYLES
// ========================================

const cardClass =
  "rounded-2xl border border-slate-200 bg-white shadow-sm";

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100 disabled:opacity-50";

const labelClass =
  "mb-2 block text-sm font-semibold text-slate-700";

const primaryButton =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:opacity-50 disabled:cursor-not-allowed";

const secondaryButton =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50";

// ========================================
// HELPERS
// ========================================

const getId = (item) =>
  item?.id ?? item?._id;

const normalize = (value) =>
  String(value ?? "").trim().toLowerCase();

const getDepartmentName = (department) =>
  department?.name ||
  department?.departmentName ||
  department?.department_name ||
  "";

const getEmployeeDepartment = (employee) =>
  employee.department?.name ||
  (
    typeof employee.department === "string"
      ? employee.department
      : ""
  ) ||
  employee.departmentName ||
  employee.department_name ||
  "";

const getManagerName = (department) =>
  department.manager?.name ||
  (
    typeof department.manager === "string"
      ? department.manager
      : ""
  ) ||
  department.managerName ||
  department.manager_name ||
  "";

const getError = (error, fallback) =>
  error?.response?.data?.message ||
  error?.message ||
  fallback;

// ========================================
// STATISTICS CARD
// ========================================

function StatCard({
  title,
  value,
  icon: Icon,
  color,
}) {
  return (
    <div className={`${cardClass} p-5`}>
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm text-slate-500">
            {title}
          </p>

          <h3 className="mt-2 text-3xl font-bold text-slate-900">
            {value}
          </h3>
        </div>

        <div
          className={`flex h-12 w-12 items-center justify-center rounded-xl ${color}`}
        >
          <Icon size={23} />
        </div>
      </div>
    </div>
  );
}

// ========================================
// LOADING SKELETON
// ========================================

function DepartmentSkeleton() {
  return (
    <div className={`${cardClass} animate-pulse p-5`}>
      <div className="flex items-center justify-between">
        <div className="h-12 w-12 rounded-xl bg-slate-100" />

        <div className="h-6 w-24 rounded-full bg-slate-100" />
      </div>

      <div className="mt-5 h-5 w-40 rounded bg-slate-200" />

      <div className="mt-3 h-3 w-full rounded bg-slate-100" />

      <div className="mt-2 h-3 w-3/4 rounded bg-slate-100" />

      <div className="mt-5 h-10 rounded-xl bg-slate-100" />

      <div className="mt-3 h-12 rounded-xl bg-slate-100" />
    </div>
  );
}

// ========================================
// ERROR MESSAGE
// ========================================

function ErrorMessage({ message }) {
  if (!message) return null;

  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"
    >
      <AlertCircle size={18} className="shrink-0" />

      <span>{message}</span>
    </div>
  );
}

// ========================================
// WHITE MODAL
// ========================================

function Modal({
  title,
  description,
  busy,
  onClose,
  children,
}) {
  const ref = useRef(null);

  useEffect(() => {
    const previous = document.activeElement;
    const overflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";
    ref.current?.focus();

    return () => {
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, []);

  function handleKeyDown(event) {
    if (event.key === "Escape" && !busy) {
      onClose();
    }

    if (event.key !== "Tab") return;

    const items = Array.from(
      ref.current?.querySelectorAll(
        "button:not([disabled]), input:not([disabled]), textarea:not([disabled])"
      ) || []
    ).filter((item) => item.offsetParent !== null);

    if (!items.length) {
      event.preventDefault();
      return;
    }

    const first = items[0];
    const last = items[items.length - 1];

    if (
      event.shiftKey &&
      (document.activeElement === first ||
        document.activeElement === ref.current)
    ) {
      event.preventDefault();
      last.focus();
    } else if (
      !event.shiftKey &&
      document.activeElement === last
    ) {
      event.preventDefault();
      first.focus();
    }
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm"
      onClick={() => !busy && onClose()}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="department-modal-title"
        tabIndex={-1}
        onKeyDown={handleKeyDown}
        onClick={(event) => event.stopPropagation()}
        style={{ colorScheme: "light" }}
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl outline-none"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-slate-100 bg-white px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              <Building2 size={22} />
            </div>

            <div>
              <h2
                id="department-modal-title"
                className="text-lg font-bold text-slate-900"
              >
                {title}
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                {description}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Close modal"
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
          >
            <X size={20} />
          </button>
        </div>

        {children}
      </div>
    </div>
  );
}

// ========================================
// MAIN DEPARTMENTS PAGE
// ========================================

export default function DepartmentsPage() {
  const [departments, setDepartments] = useState([]);
  const [employees, setEmployees] = useState([]);

  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [failedServices, setFailedServices] = useState([]);
  const [notice, setNotice] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ ...initialForm });
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState("");
  const [deleting, setDeleting] = useState(false);

  const mutationLock = useRef(false);
  const requestId = useRef(0);

  // ========================================
  // LOAD DEPARTMENTS AND EMPLOYEES
  // ========================================

  async function load() {
    const currentRequest = ++requestId.current;

    setLoading(true);
    setLoadError("");

    try {
      const [teams, people] = await Promise.allSettled([
        departmentService.list(),
        employeeService.list(),
      ]);

      if (currentRequest !== requestId.current) return;

      const failed = [];

      if (teams.status === "fulfilled") {
        setDepartments(teams.value);
      } else {
        failed.push("departments");
      }

      if (people.status === "fulfilled") {
        setEmployees(people.value);
      } else {
        failed.push("employees");
      }

      setFailedServices(failed);

      if (failed.length) {
        setLoadError(
          `Unable to load ${failed.join(" and ")}. Please refresh.`
        );
      }
    } catch (error) {
      if (currentRequest !== requestId.current) return;

      setFailedServices(["departments", "employees"]);

      setLoadError(
        getError(error, "Unable to load department data.")
      );
    } finally {
      if (currentRequest === requestId.current) {
        setLoading(false);
      }
    }
  }

  useEffect(() => {
    load();

    return () => {
      requestId.current++;
    };
  }, []);

  useEffect(() => {
    if (!notice) return;

    const timer = setTimeout(() => {
      setNotice("");
    }, 4000);

    return () => clearTimeout(timer);
  }, [notice]);

  // ========================================
  // DEPARTMENT EMPLOYEE COUNTS
  // ========================================

  const employeeCounts = useMemo(() => {
    const counts = new Map();

    employees.forEach((employee) => {
      const department = normalize(
        getEmployeeDepartment(employee)
      );

      if (department) {
        counts.set(
          department,
          (counts.get(department) || 0) + 1
        );
      }
    });

    return counts;
  }, [employees]);

  const getMemberCount = (department) =>
    employeeCounts.get(
      normalize(getDepartmentName(department))
    ) || 0;

  // ========================================
  // STATISTICS
  // ========================================

  const statistics = useMemo(() => {
    const names = new Set(
      departments.map((department) =>
        normalize(getDepartmentName(department))
      )
    );

    const assigned = employees.filter((employee) =>
      names.has(normalize(getEmployeeDepartment(employee)))
    ).length;

    return {
      total: departments.length,
      assigned,
      unassigned: employees.length - assigned,
    };
  }, [departments, employees]);

  // ========================================
  // SEARCH
  // ========================================

  const filtered = useMemo(() => {
    const search = normalize(query);

    return departments.filter((department) =>
      normalize(
        `${getDepartmentName(department)}
         ${getManagerName(department)}
         ${department.description || ""}`
      ).includes(search)
    );
  }, [departments, query]);

  // ========================================
  // CREATE DEPARTMENT
  // ========================================

  function openCreate() {
    if (mutationLock.current) return;

    setEditing(null);
    setForm({ ...initialForm });
    setFormError("");
    setModalOpen(true);
  }

  // ========================================
  // EDIT DEPARTMENT
  // ========================================

  function openEdit(department) {
    if (mutationLock.current) return;

    setEditing(department);

    setForm({
      name: getDepartmentName(department),
      description: department.description || "",
      manager: getManagerName(department),
    });

    setFormError("");
    setModalOpen(true);
  }

  function closeModal() {
    if (mutationLock.current) return;

    setModalOpen(false);
    setEditing(null);
    setForm({ ...initialForm });
    setFormError("");
  }

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setFormError("");
  }

  // ========================================
  // SAVE DEPARTMENT
  // ========================================

  async function handleSubmit(event) {
    event.preventDefault();

    if (mutationLock.current) return;

    setFormError("");

    if (failedServices.includes("departments")) {
      setFormError("Refresh department data before saving.");
      return;
    }

    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      manager: form.manager.trim(),
    };

    if (
      payload.name.length < 2 ||
      payload.name.length > 100
    ) {
      setFormError(
        "Department name must contain 2 to 100 characters."
      );

      return;
    }

    if (payload.description.length > 500) {
      setFormError(
        "Description cannot exceed 500 characters."
      );

      return;
    }

    if (payload.manager.length > 100) {
      setFormError(
        "Manager name cannot exceed 100 characters."
      );

      return;
    }

    const id = getId(editing);

    if (editing && id == null) {
      setFormError("Invalid department ID.");
      return;
    }

    const duplicate = departments.some(
      (department) =>
        normalize(getDepartmentName(department)) ===
          normalize(payload.name) &&
        String(getId(department)) !== String(id)
    );

    if (duplicate) {
      setFormError(
        "A department with this name already exists."
      );

      return;
    }

    mutationLock.current = true;
    setBusy(true);

    try {
      if (editing) {
        await departmentService.update(id, payload);

        setNotice(
          "Department updated successfully."
        );
      } else {
        await departmentService.create(payload);

        setNotice(
          "Department created successfully."
        );
      }

      setModalOpen(false);
      setEditing(null);
      setForm({ ...initialForm });

      await load();
    } catch (error) {
      setFormError(
        getError(error, "Unable to save department.")
      );
    } finally {
      mutationLock.current = false;
      setBusy(false);
    }
  }

  // ========================================
  // DELETE DEPARTMENT
  // ========================================

  async function handleDelete() {
    if (mutationLock.current || !deleteTarget) return;

    setDeleteError("");

    if (failedServices.length) {
      setDeleteError(
        "Refresh department and employee data first."
      );

      return;
    }

    if (getMemberCount(deleteTarget) > 0) {
      setDeleteError(
        "Reassign employees before deleting this department."
      );

      return;
    }

    const id = getId(deleteTarget);

    if (id == null) {
      setDeleteError("Invalid department ID.");
      return;
    }

    mutationLock.current = true;
    setDeleting(true);

    try {
      await departmentService.remove(id);

      setDeleteTarget(null);

      setNotice(
        "Department deleted successfully."
      );

      await load();
    } catch (error) {
      setDeleteError(
        getError(error, "Unable to delete department.")
      );
    } finally {
      mutationLock.current = false;
      setDeleting(false);
    }
  }

  const actionsDisabled =
    loading ||
    busy ||
    deleting ||
    failedServices.includes("departments");

  const countUnavailable =
    failedServices.length > 0;

  // ========================================
  // WHITE PAGE UI
  // ========================================

  return (
    <div
      style={{ colorScheme: "light" }}
      className="min-h-screen rounded-2xl bg-slate-50 p-1 text-slate-900 sm:p-4"
    >
      {/* PAGE HEADER */}

      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Departments
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Organize your departments and manage your teams.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={load}
            disabled={loading || busy || deleting}
            aria-label="Refresh departments"
            className={secondaryButton}
          >
            <RefreshCw
              size={17}
              className={loading ? "animate-spin" : ""}
            />
          </button>

          <button
            type="button"
            onClick={openCreate}
            disabled={actionsDisabled}
            className={primaryButton}
          >
            <Plus size={18} />

            Add department
          </button>
        </div>
      </div>

      {/* SUCCESS MESSAGE */}

      {notice && (
        <div
          role="status"
          className="mb-5 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700"
        >
          <CheckCircle2 size={18} />

          {notice}
        </div>
      )}

      {/* LOAD ERROR */}

      {loadError && (
        <div className="mb-5">
          <ErrorMessage message={loadError} />
        </div>
      )}

      {/* STATISTICS CARDS */}

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          title="Total departments"
          value={
            loading
              ? "..."
              : failedServices.includes("departments")
                ? "—"
                : statistics.total
          }
          icon={Building2}
          color="bg-teal-50 text-teal-600"
        />

        <StatCard
          title="Assigned employees"
          value={
            loading
              ? "..."
              : countUnavailable
                ? "—"
                : statistics.assigned
          }
          icon={UserCheck}
          color="bg-blue-50 text-blue-600"
        />

        <StatCard
          title="Unassigned employees"
          value={
            loading
              ? "..."
              : countUnavailable
                ? "—"
                : statistics.unassigned
          }
          icon={UserMinus}
          color="bg-amber-50 text-amber-600"
        />
      </div>

      {/* SEARCH BAR */}

      <div className={`${cardClass} mb-6 p-4`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full sm:max-w-md">
            <Search
              size={18}
              className="absolute left-3.5 top-3.5 text-slate-400"
            />

            <input
              type="search"
              value={query}
              onChange={(event) =>
                setQuery(event.target.value)
              }
              placeholder="Search departments or managers..."
              aria-label="Search departments"
              className={`${inputClass} !pl-10`}
            />
          </div>

          <div className="flex items-center gap-3">
            <span className="text-sm text-slate-500">
              {loading
                ? "Loading..."
                : `${filtered.length} departments`}
            </span>

            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className={secondaryButton}
              >
                <X size={15} />

                Clear
              </button>
            )}
          </div>
        </div>
      </div>

      {/* DEPARTMENT CARDS */}

      {loading ? (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <DepartmentSkeleton key={index} />
          ))}
        </div>
      ) : filtered.length ? (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((department, index) => {
            const name = getDepartmentName(department);
            const manager = getManagerName(department);
            const count = getMemberCount(department);

            const color =
              departmentColors[
                index % departmentColors.length
              ];

            return (
              <article
                key={getId(department)}
                className={`${cardClass} flex flex-col p-5 transition hover:-translate-y-0.5 hover:shadow-md`}
              >
                {/* CARD HEADER */}

                <div className="flex items-center justify-between gap-3">
                  <div
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${color}`}
                  >
                    <Building2 size={24} />
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(department)}
                      disabled={actionsDisabled}
                      title="Edit department"
                      aria-label={`Edit ${name}`}
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-teal-200 bg-teal-50 text-teal-700 transition hover:bg-teal-100 disabled:opacity-50"
                    >
                      <Pencil size={16} />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setDeleteError("");
                        setDeleteTarget(department);
                      }}
                      disabled={
                        actionsDisabled ||
                        countUnavailable ||
                        count > 0
                      }
                      title={
                        count > 0
                          ? "Reassign employees before deleting"
                          : "Delete department"
                      }
                      aria-label={`Delete ${name}`}
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-600 transition hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>

                {/* DEPARTMENT NAME */}

                <h3 className="mt-5 break-words text-lg font-bold text-slate-900">
                  {name}
                </h3>

                {/* DESCRIPTION */}

                <p className="mt-2 min-h-10 flex-1 break-words text-sm leading-relaxed text-slate-500">
                  {department.description ||
                    "No department description has been added."}
                </p>

                {/* TEAM MEMBER COUNT */}

                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                  <div className="flex items-center gap-2 text-sm text-slate-500">
                    <Users size={17} />

                    Team members
                  </div>

                  <span className="text-lg font-bold text-slate-900">
                    {countUnavailable ? "—" : count}
                  </span>
                </div>

                {/* DEPARTMENT MANAGER */}

                <div className="mt-3 flex items-center gap-3 rounded-xl bg-slate-50 p-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-slate-500 shadow-sm">
                    <UserRound size={17} />
                  </div>

                  <div className="min-w-0">
                    <p className="text-xs text-slate-500">
                      Department manager
                    </p>

                    <p className="mt-1 truncate text-sm font-semibold text-slate-700">
                      {manager || "Not assigned"}
                    </p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className={`${cardClass} flex min-h-[300px] flex-col items-center justify-center p-6 text-center`}>
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-teal-50 text-teal-600">
            <Building2 size={30} />
          </div>

          <h3 className="mt-4 text-lg font-bold text-slate-900">
            {failedServices.includes("departments")
              ? "Department data unavailable"
              : query
                ? "No matching departments"
                : "No departments yet"}
          </h3>

          <p className="mt-2 text-sm text-slate-500">
            {failedServices.includes("departments")
              ? "Refresh to load department records."
              : query
                ? "Try searching with a different name."
                : "Create your first department to get started."}
          </p>

          <button
            type="button"
            onClick={
              failedServices.includes("departments")
                ? load
                : query
                  ? () => setQuery("")
                  : openCreate
            }
            disabled={busy || deleting}
            className={`${primaryButton} mt-5`}
          >
            {failedServices.includes("departments")
              ? "Retry"
              : query
                ? "Clear search"
                : "Add department"}
          </button>
        </div>
      )}

      {/* ADD / EDIT DEPARTMENT MODAL */}

      {modalOpen && (
        <Modal
          title={
            editing
              ? "Edit department"
              : "Create department"
          }
          description={
            editing
              ? "Update department information."
              : "Set up a new team in your organization."
          }
          busy={busy}
          onClose={closeModal}
        >
          <form onSubmit={handleSubmit}>
            <div className="space-y-5 bg-white p-6">

              {/* DEPARTMENT NAME */}

              <div>
                <label
                  htmlFor="department-name"
                  className={labelClass}
                >
                  Department name *
                </label>

                <input
                  id="department-name"
                  type="text"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="e.g. Engineering"
                  required
                  minLength={2}
                  maxLength={100}
                  disabled={busy}
                  className={inputClass}
                />
              </div>

              {/* DESCRIPTION */}

              <div>
                <label
                  htmlFor="department-description"
                  className={labelClass}
                >
                  Description
                </label>

                <textarea
                  id="department-description"
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  placeholder="What does this team do?"
                  maxLength={500}
                  rows={4}
                  disabled={busy}
                  className={`${inputClass} resize-none`}
                />

                <p className="mt-1 text-right text-xs text-slate-400">
                  {form.description.length}/500
                </p>
              </div>

              {/* DEPARTMENT MANAGER */}

              <div>
                <label
                  htmlFor="department-manager"
                  className={labelClass}
                >
                  Department manager
                </label>

                <input
                  id="department-manager"
                  type="text"
                  name="manager"
                  value={form.manager}
                  onChange={handleChange}
                  placeholder="Enter manager name"
                  maxLength={100}
                  disabled={busy}
                  className={inputClass}
                />

                <p className="mt-2 text-xs text-slate-400">
                  Optional. You can assign a manager later.
                </p>
              </div>

              {editing && (
                <div className="rounded-xl border border-blue-100 bg-blue-50 p-3 text-xs leading-relaxed text-blue-700">
                  You can update the department name, description
                  and manager without creating a new department.
                </div>
              )}

              <ErrorMessage message={formError} />
            </div>

            {/* MODAL FOOTER */}

            <div className="sticky bottom-0 flex justify-end gap-3 border-t border-slate-100 bg-white px-6 py-4">
              <button
                type="button"
                onClick={closeModal}
                disabled={busy}
                className={secondaryButton}
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={busy}
                className={primaryButton}
              >
                {busy ? (
                  <Loader2
                    size={16}
                    className="animate-spin"
                  />
                ) : editing ? (
                  <Save size={16} />
                ) : (
                  <Building2 size={16} />
                )}

                {busy
                  ? "Saving..."
                  : editing
                    ? "Save changes"
                    : "Create department"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* DELETE DEPARTMENT MODAL */}

      {deleteTarget && (
        <Modal
          title="Delete department"
          description="This action cannot be undone."
          busy={deleting}
          onClose={() => {
            if (!mutationLock.current) {
              setDeleteTarget(null);
            }
          }}
        >
          <div className="space-y-4 bg-white p-6">
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm leading-relaxed text-rose-700">
              Are you sure you want to delete{" "}

              <strong>
                {getDepartmentName(deleteTarget)}
              </strong>
              ?

              <p className="mt-2">
                Departments with assigned employees cannot
                be deleted.
              </p>
            </div>

            <ErrorMessage message={deleteError} />
          </div>

          <div className="flex justify-end gap-3 border-t border-slate-100 bg-white px-6 py-4">
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              disabled={deleting}
              className={secondaryButton}
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={handleDelete}
              disabled={
                deleting ||
                countUnavailable ||
                getMemberCount(deleteTarget) > 0
              }
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
            >
              {deleting ? (
                <Loader2
                  size={16}
                  className="animate-spin"
                />
              ) : (
                <Trash2 size={16} />
              )}

              {deleting
                ? "Deleting..."
                : "Delete department"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
