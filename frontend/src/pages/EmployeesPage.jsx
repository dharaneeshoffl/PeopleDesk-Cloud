
import { useState, useEffect, useMemo, useRef } from "react";

import {
  Users,
  UserCheck,
  UserMinus,
  CalendarClock,
  Plus,
  Search,
  Pencil,
  Trash2,
  RefreshCw,
  Loader2,
  AlertCircle,
  CheckCircle2,
  UserRound,
  Upload,
  X,
  Save,
} from "lucide-react";

import {
  employeeService,
  departmentService,
} from "../services/peopleService";

const initialForm = {
  name: "",
  email: "",
  role: "",
  department: "",
  phone: "",
  status: "Active",
};

const statuses = ["Active", "Inactive", "On Leave"];

const cardClass =
  "rounded-2xl border border-slate-200 bg-white shadow-sm";

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100 disabled:opacity-50";

const labelClass =
  "mb-2 block text-sm font-semibold text-slate-700";

const primaryButton =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:opacity-50 disabled:cursor-not-allowed";

const secondaryButton =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50";

const getId = (item) => item?.id ?? item?._id;

const normalize = (value) =>
  String(value ?? "").trim().toLowerCase();

const getDepartment = (employee) =>
  typeof employee.department === "string"
    ? employee.department
    : employee.department?.name ||
      employee.departmentName ||
      "";

const getInitials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join("")
    .toUpperCase();

const getError = (error, fallback) =>
  error?.response?.data?.message ||
  error?.message ||
  fallback;

// ========================================
// STATISTICS CARD
// ========================================

function StatCard({ title, value, icon: Icon, color }) {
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
// EMPLOYEE AVATAR
// ========================================

function Avatar({ employee }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [employee.image_url]);

  return (
    <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-teal-100 text-sm font-bold text-teal-700">
      {employee.image_url && !failed ? (
        <img
          src={employee.image_url}
          alt={employee.name}
          className="h-full w-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        getInitials(employee.name) || "E"
      )}
    </div>
  );
}

// ========================================
// EMPLOYEE STATUS
// ========================================

function StatusBadge({ status }) {
  const colors = {
    Active: "bg-emerald-50 text-emerald-700",
    Inactive: "bg-slate-100 text-slate-600",
    "On Leave": "bg-amber-50 text-amber-700",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${
        colors[status] || colors.Inactive
      }`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {status || "Unknown"}
    </span>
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

function Modal({ title, description, busy, onClose, children }) {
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
        "button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])"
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
        aria-labelledby="employee-modal-title"
        tabIndex={-1}
        onKeyDown={handleKeyDown}
        onClick={(event) => event.stopPropagation()}
        style={{ colorScheme: "light" }}
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl outline-none"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-slate-100 bg-white px-6 py-5">
          <div>
            <h2
              id="employee-modal-title"
              className="text-lg font-bold text-slate-900"
            >
              {title}
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              {description}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Close modal"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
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
// EMPLOYEES PAGE
// ========================================

export default function EmployeesPage() {
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [departmentFilter, setDepartmentFilter] = useState("All");

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [failedServices, setFailedServices] = useState([]);
  const [notice, setNotice] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ ...initialForm });
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [imageError, setImageError] = useState("");

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState("");
  const [deleting, setDeleting] = useState(false);

  const fileInputRef = useRef(null);
  const mutationLock = useRef(false);
  const requestId = useRef(0);

  // ========================================
  // LOAD DATA
  // ========================================

  async function load() {
    const currentRequest = ++requestId.current;

    setLoading(true);
    setLoadError("");

    try {
      const [people, teams] = await Promise.allSettled([
        employeeService.list(),
        departmentService.list(),
      ]);

      if (currentRequest !== requestId.current) return;

      const failed = [];

      if (people.status === "fulfilled") {
        setEmployees(people.value);
      } else {
        failed.push("employees");
      }

      if (teams.status === "fulfilled") {
        setDepartments(teams.value);
      } else {
        failed.push("departments");
      }

      setFailedServices(failed);

      if (failed.length) {
        setLoadError(
          `Unable to load ${failed.join(" and ")}. Please refresh.`
        );
      }
    } catch (error) {
      if (currentRequest !== requestId.current) return;

      setFailedServices(["employees", "departments"]);

      setLoadError(
        getError(error, "Unable to load employee records.")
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
  // IMAGE PREVIEW
  // ========================================

  useEffect(() => {
    if (!selectedImage) {
      setImagePreview("");
      return;
    }

    const url = URL.createObjectURL(selectedImage);

    setImagePreview(url);

    return () => URL.revokeObjectURL(url);
  }, [selectedImage]);

  // ========================================
  // DEPARTMENT OPTIONS
  // ========================================

  const departmentNames = useMemo(
    () =>
      [...new Set(
        departments
          .map((item) => item.name)
          .filter(Boolean)
      )].sort((a, b) => a.localeCompare(b)),
    [departments]
  );

  // ========================================
  // STATISTICS
  // ========================================

  const statistics = useMemo(
    () => ({
      total: employees.length,

      active: employees.filter(
        (item) => item.status === "Active"
      ).length,

      inactive: employees.filter(
        (item) => item.status === "Inactive"
      ).length,

      onLeave: employees.filter(
        (item) => item.status === "On Leave"
      ).length,
    }),
    [employees]
  );

  // ========================================
  // SEARCH AND FILTERS
  // ========================================

  const filtered = useMemo(() => {
    return employees.filter((employee) => {
      const department = getDepartment(employee);

      const text = normalize(
        `${employee.name || ""}
         ${employee.email || ""}
         ${employee.role || ""}
         ${department}
         ${employee.phone || ""}`
      );

      return (
        text.includes(normalize(query)) &&
        (
          statusFilter === "All" ||
          employee.status === statusFilter
        ) &&
        (
          departmentFilter === "All" ||
          normalize(department) ===
            normalize(departmentFilter)
        )
      );
    });
  }, [employees, query, statusFilter, departmentFilter]);

  // ========================================
  // ADD AND EDIT MODAL
  // ========================================

  function resetImage() {
    setSelectedImage(null);
    setImagePreview("");
    setImageError("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  function openCreate() {
    if (mutationLock.current) return;

    setEditing(null);
    setForm({ ...initialForm });
    setFormError("");
    resetImage();
    setModalOpen(true);
  }

  function openEdit(employee) {
    if (mutationLock.current) return;

    setEditing(employee);

    setForm({
      name: employee.name || "",
      email: employee.email || "",
      role: employee.role || "",
      department: getDepartment(employee),
      phone: employee.phone || "",
      status: employee.status || "Active",
    });

    setFormError("");
    resetImage();
    setModalOpen(true);
  }

  function closeModal() {
    if (mutationLock.current) return;

    setModalOpen(false);
    setEditing(null);
    setForm({ ...initialForm });
    setFormError("");
    resetImage();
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
  // IMAGE UPLOAD
  // ========================================

  function handleImage(event) {
    const file = event.target.files?.[0];

    if (!file) return;

    setImageError("");

    if (
      !["image/jpeg", "image/png", "image/webp"]
        .includes(file.type)
    ) {
      setImageError("Only JPG, PNG and WEBP images are allowed.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setImageError("Image size must not exceed 5 MB.");
      event.target.value = "";
      return;
    }

    setSelectedImage(file);
  }

  // ========================================
  // CREATE OR UPDATE EMPLOYEE
  // ========================================

  async function handleSubmit(event) {
    event.preventDefault();

    if (mutationLock.current) return;

    setFormError("");

    if (imageError) {
      setFormError("Please correct the image error.");
      return;
    }

    if (failedServices.length) {
      setFormError("Refresh employee and department data first.");
      return;
    }

    const payload = {
      name: form.name.trim(),
      email: form.email.trim().toLowerCase(),
      role: form.role.trim(),
      department: form.department.trim(),
      phone: form.phone.trim(),
      status: form.status,
    };

    if (
      payload.name.length < 2 ||
      payload.name.length > 120
    ) {
      setFormError("Enter a valid employee name.");
      return;
    }

    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email) ||
      payload.email.length > 190
    ) {
      setFormError("Enter a valid email address.");
      return;
    }

    if (!payload.role || payload.role.length > 120) {
      setFormError("Enter a valid job role.");
      return;
    }

    if (
      !departmentNames.some(
        (name) =>
          normalize(name) === normalize(payload.department)
      )
    ) {
      setFormError("Please select an existing department.");
      return;
    }

    if (
      payload.phone.length > 40 ||
      !statuses.includes(payload.status)
    ) {
      setFormError("Check the phone number and status.");
      return;
    }

    const id = getId(editing);

    if (editing && id == null) {
      setFormError("Invalid employee ID.");
      return;
    }

    const duplicate = employees.some(
      (employee) =>
        normalize(employee.email) === payload.email &&
        String(getId(employee)) !== String(id)
    );

    if (duplicate) {
      setFormError("This email address already exists.");
      return;
    }

    mutationLock.current = true;
    setBusy(true);

    try {
      let data = payload;

      if (selectedImage) {
        const formData = new FormData();

        Object.entries(payload).forEach(([key, value]) => {
          formData.append(key, value);
        });

        formData.append("image", selectedImage);

        data = formData;
      }

      if (editing) {
        await employeeService.update(id, data);
        setNotice("Employee updated successfully.");
      } else {
        await employeeService.create(data);
        setNotice("Employee added successfully.");
      }

      setModalOpen(false);
      setEditing(null);
      setForm({ ...initialForm });
      resetImage();

      await load();
    } catch (error) {
      setFormError(
        getError(error, "Unable to save employee.")
      );
    } finally {
      mutationLock.current = false;
      setBusy(false);
    }
  }

  // ========================================
  // DELETE EMPLOYEE
  // ========================================

  async function handleDelete() {
    if (mutationLock.current || !deleteTarget) return;

    const id = getId(deleteTarget);

    if (id == null) {
      setDeleteError("Invalid employee ID.");
      return;
    }

    mutationLock.current = true;
    setDeleting(true);
    setDeleteError("");

    try {
      await employeeService.remove(id);

      setDeleteTarget(null);
      setNotice("Employee deleted successfully.");

      await load();
    } catch (error) {
      setDeleteError(
        getError(error, "Unable to delete employee.")
      );
    } finally {
      mutationLock.current = false;
      setDeleting(false);
    }
  }

  const actionsDisabled =
    loading || busy || deleting ||
    failedServices.includes("employees");

  const saveDisabled =
    actionsDisabled ||
    failedServices.includes("departments") ||
    departmentNames.length === 0;

  const currentImage =
    imagePreview || editing?.image_url || "";

  const statValue = (value) =>
    loading
      ? "..."
      : failedServices.includes("employees")
        ? "—"
        : value;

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
            Employees
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Manage your employee directory, roles and team details.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={load}
            disabled={loading || busy || deleting}
            className={secondaryButton}
            aria-label="Refresh employees"
          >
            <RefreshCw
              size={17}
              className={loading ? "animate-spin" : ""}
            />
          </button>

          <button
            type="button"
            onClick={openCreate}
            disabled={saveDisabled}
            className={primaryButton}
          >
            <Plus size={18} />
            Add employee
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

      {loadError && (
        <div className="mb-5">
          <ErrorMessage message={loadError} />
        </div>
      )}

      {!loading &&
        !failedServices.includes("departments") &&
        !departmentNames.length && (
          <div className="mb-5">
            <ErrorMessage message="Create a department before adding employees." />
          </div>
        )}

      {/* STATISTICS */}

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total employees"
          value={statValue(statistics.total)}
          icon={Users}
          color="bg-blue-50 text-blue-600"
        />

        <StatCard
          title="Active employees"
          value={statValue(statistics.active)}
          icon={UserCheck}
          color="bg-emerald-50 text-emerald-600"
        />

        <StatCard
          title="Inactive employees"
          value={statValue(statistics.inactive)}
          icon={UserMinus}
          color="bg-rose-50 text-rose-600"
        />

        <StatCard
          title="On leave"
          value={statValue(statistics.onLeave)}
          icon={CalendarClock}
          color="bg-amber-50 text-amber-600"
        />
      </div>

      {/* EMPLOYEE TABLE */}

      <div className={cardClass}>

        {/* SEARCH AND FILTER */}

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4">
          <div className="relative w-full sm:max-w-sm">
            <Search
              size={18}
              className="absolute left-3.5 top-3.5 text-slate-400"
            />

            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search employees..."
              aria-label="Search employees"
              className={`${inputClass} !pl-10`}
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <select
              value={departmentFilter}
              onChange={(event) =>
                setDepartmentFilter(event.target.value)
              }
              aria-label="Filter department"
              className={`${inputClass} !w-auto`}
            >
              <option value="All">All departments</option>

              {departmentNames.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value)
              }
              aria-label="Filter status"
              className={`${inputClass} !w-auto`}
            >
              <option value="All">All statuses</option>

              {statuses.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>

            {(query ||
              departmentFilter !== "All" ||
              statusFilter !== "All") && (
              <button
                type="button"
                className={secondaryButton}
                onClick={() => {
                  setQuery("");
                  setDepartmentFilter("All");
                  setStatusFilter("All");
                }}
              >
                <X size={15} />
                Clear
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <div className="flex min-h-[300px] flex-col items-center justify-center gap-3 bg-white">
            <Loader2
              size={30}
              className="animate-spin text-teal-600"
            />

            <p className="text-sm text-slate-500">
              Loading employees...
            </p>
          </div>
        ) : filtered.length ? (
          <div className="overflow-x-auto bg-white">
            <table className="w-full min-w-[950px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  {[
                    "Employee",
                    "Job role",
                    "Department",
                    "Phone",
                    "Status",
                    "Actions",
                  ].map((heading) => (
                    <th
                      key={heading}
                      className={`px-5 py-4 font-semibold ${
                        heading === "Actions" ? "text-right" : ""
                      }`}
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filtered.map((employee) => (
                  <tr
                    key={getId(employee)}
                    className="bg-white transition hover:bg-slate-50"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <Avatar employee={employee} />

                        <div>
                          <p className="font-semibold text-slate-900">
                            {employee.name}
                          </p>

                          <p className="mt-1 text-xs text-slate-500">
                            {employee.email}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {employee.role || "—"}
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {getDepartment(employee) || "Unassigned"}
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {employee.phone || "—"}
                    </td>

                    <td className="px-5 py-4">
                      <StatusBadge status={employee.status} />
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openEdit(employee)}
                          disabled={saveDisabled}
                          title="Edit employee"
                          aria-label={`Edit ${employee.name}`}
                          className="flex h-9 w-9 items-center justify-center rounded-lg border border-teal-200 bg-teal-50 text-teal-700 hover:bg-teal-100 disabled:opacity-50"
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          type="button"
                          disabled={actionsDisabled}
                          onClick={() => {
                            setDeleteError("");
                            setDeleteTarget(employee);
                          }}
                          title="Delete employee"
                          aria-label={`Delete ${employee.name}`}
                          className="flex h-9 w-9 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 disabled:opacity-50"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="flex min-h-[300px] flex-col items-center justify-center bg-white p-6 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-teal-50 text-teal-600">
              <Users size={30} />
            </div>

            <h3 className="mt-4 text-lg font-bold text-slate-900">
              {failedServices.includes("employees")
                ? "Employee data unavailable"
                : employees.length
                  ? "No matching employees"
                  : "No employees yet"}
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              {failedServices.includes("employees")
                ? "Refresh to load your records."
                : employees.length
                  ? "Try changing your search or filters."
                  : "Add your first employee to get started."}
            </p>
          </div>
        )}

        <div className="rounded-b-2xl border-t border-slate-100 bg-white px-5 py-4 text-xs text-slate-500">
          {loading
            ? "Loading records..."
            : failedServices.includes("employees")
              ? "Employee records may be outdated."
              : `Showing ${filtered.length} of ${employees.length} employees`}
        </div>
      </div>

      {/* ADD / EDIT EMPLOYEE MODAL */}

      {modalOpen && (
        <Modal
          title={editing ? "Edit employee" : "Add employee"}
          description="Manage employee information and profile photo."
          busy={busy}
          onClose={closeModal}
        >
          <form onSubmit={handleSubmit}>
            <div className="space-y-5 bg-white p-6">
              <ErrorMessage message={formError} />

              {/* IMAGE UPLOAD */}

              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4">
                <div className="flex flex-wrap items-center gap-4">
                  <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-teal-100 text-teal-700">
                    {currentImage ? (
                      <img
                        src={currentImage}
                        alt="Profile preview"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <UserRound size={34} />
                    )}
                  </div>

                  <div className="flex-1">
                    <p className="text-sm font-semibold text-slate-900">
                      Profile photo
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      JPG, PNG or WEBP. Maximum 5 MB.
                    </p>

                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleImage}
                      disabled={busy}
                      className="hidden"
                    />

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={busy}
                        className={secondaryButton}
                      >
                        <Upload size={15} />

                        {currentImage
                          ? "Change image"
                          : "Upload image"}
                      </button>

                      {(selectedImage || imageError) && (
                        <button
                          type="button"
                          onClick={resetImage}
                          disabled={busy}
                          className="text-xs font-semibold text-rose-600"
                        >
                          Clear selection
                        </button>
                      )}
                    </div>

                    {selectedImage && (
                      <p className="mt-2 break-all text-xs text-teal-700">
                        {selectedImage.name}
                      </p>
                    )}
                  </div>
                </div>

                {imageError && (
                  <div className="mt-3">
                    <ErrorMessage message={imageError} />
                  </div>
                )}
              </div>

              {/* FORM FIELDS */}

              <div className="grid gap-5 sm:grid-cols-2">
                {[
                  {
                    name: "name",
                    label: "Full name",
                    type: "text",
                    placeholder: "Enter employee name",
                    maxLength: 120,
                    required: true,
                  },
                  {
                    name: "email",
                    label: "Email address",
                    type: "email",
                    placeholder: "employee@example.com",
                    maxLength: 190,
                    required: true,
                  },
                  {
                    name: "role",
                    label: "Job role",
                    type: "text",
                    placeholder: "Software Engineer",
                    maxLength: 120,
                    required: true,
                  },
                ].map((field) => (
                  <div key={field.name}>
                    <label
                      htmlFor={`employee-${field.name}`}
                      className={labelClass}
                    >
                      {field.label} *
                    </label>

                    <input
                      id={`employee-${field.name}`}
                      name={field.name}
                      type={field.type}
                      value={form[field.name]}
                      onChange={handleChange}
                      placeholder={field.placeholder}
                      maxLength={field.maxLength}
                      required={field.required}
                      disabled={busy}
                      className={inputClass}
                    />
                  </div>
                ))}

                <div>
                  <label
                    htmlFor="employee-department"
                    className={labelClass}
                  >
                    Department *
                  </label>

                  <select
                    id="employee-department"
                    name="department"
                    value={form.department}
                    onChange={handleChange}
                    required
                    disabled={busy}
                    className={inputClass}
                  >
                    <option value="">Select department</option>

                    {form.department &&
                      !departmentNames.includes(form.department) && (
                        <option value={form.department} disabled>
                          {form.department} (previous)
                        </option>
                      )}

                    {departmentNames.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="employee-phone"
                    className={labelClass}
                  >
                    Phone number
                  </label>

                  <input
                    id="employee-phone"
                    name="phone"
                    type="tel"
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="+91 98765 43210"
                    maxLength={40}
                    disabled={busy}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label
                    htmlFor="employee-status"
                    className={labelClass}
                  >
                    Employment status *
                  </label>

                  <select
                    id="employee-status"
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                    required
                    disabled={busy}
                    className={inputClass}
                  >
                    {statuses.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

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
                disabled={busy || Boolean(imageError)}
                className={primaryButton}
              >
                {busy ? (
                  <Loader2 size={17} className="animate-spin" />
                ) : (
                  <Save size={17} />
                )}

                {busy
                  ? "Saving..."
                  : editing
                    ? "Save changes"
                    : "Add employee"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* DELETE CONFIRMATION */}

      {deleteTarget && (
        <Modal
          title="Delete employee"
          description="Confirm employee removal."
          busy={deleting}
          onClose={() => {
            if (!mutationLock.current) setDeleteTarget(null);
          }}
        >
          <div className="space-y-4 bg-white p-6">
            <p className="text-sm leading-relaxed text-slate-600">
              Are you sure you want to delete{" "}
              <strong className="text-slate-900">
                {deleteTarget.name}
              </strong>
              ? This action cannot be undone.
            </p>

            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-700">
              Employees with attendance or leave records may need
              to be marked Inactive instead.
            </div>

            <ErrorMessage message={deleteError} />
          </div>

          <div className="flex justify-end gap-3 border-t border-slate-100 bg-white px-6 py-4">
            <button
              type="button"
              disabled={deleting}
              onClick={() => setDeleteTarget(null)}
              className={secondaryButton}
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={handleDelete}
              disabled={deleting}
              className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
            >
              {deleting ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Trash2 size={16} />
              )}

              {deleting ? "Deleting..." : "Delete employee"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
