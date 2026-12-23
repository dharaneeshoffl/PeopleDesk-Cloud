import { useEffect, useState, useCallback, useMemo, useRef } from "react";

import {
  Check,
  Clock3,
  Plus,
  Search,
  X,
  RefreshCw,
  Loader2,
  AlertCircle,
  CheckCircle2,
  CalendarDays,
  CalendarCheck,
  CalendarX,
  FileText,
} from "lucide-react";

import PageHeader from "../components/common/PageHeader";
import Modal from "../components/common/Modal";
import Field from "../components/forms/Field";
import StatusBadge from "../components/common/StatusBadge";
import EmptyState from "../components/common/EmptyState";

import { employeeService, leaveService } from "../services/peopleService";

import { formatDate, getId } from "../utils/format";

// ========================================
// INITIAL FORM
// ========================================

const blank = {
  employeeId: "",
  type: "Casual Leave",
  startDate: "",
  endDate: "",
  reason: "",
};

// ========================================
// LEAVE TYPES
// ========================================

const leaveTypes = [
  "Casual Leave",
  "Sick Leave",
  "Annual Leave",
  "Unpaid Leave",
];

const leaveStatuses = ["All", "Pending", "Approved", "Rejected"];

// ========================================
// HELPER FUNCTIONS
// ========================================

const normalize = (value) =>
  String(value ?? "")
    .trim()
    .toLowerCase();

const getEmployeeName = (leave) =>
  leave.employeeName ||
  leave.employee_name ||
  leave.name ||
  leave.employee?.name ||
  "Employee";

const getLeaveType = (leave) =>
  leave.type || leave.leaveType || leave.leave_type || "—";

const getStartDate = (leave) => leave.startDate || leave.start_date || "";

const getEndDate = (leave) => leave.endDate || leave.end_date || "";

const getStatus = (leave) => leave.status || "Pending";

// ========================================
// LEAVE DURATION CALCULATION
// ========================================

const calculateDays = (startDate, endDate) => {
  if (!startDate || !endDate) return 0;

  const start = Date.parse(String(startDate).slice(0, 10) + "T00:00:00Z");

  const end = Date.parse(String(endDate).slice(0, 10) + "T00:00:00Z");

  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) {
    return 0;
  }

  return Math.floor((end - start) / (1000 * 60 * 60 * 24)) + 1;
};

// ========================================
// API ERROR HANDLER
// ========================================

const getErrorMessage = (error, fallback) => {
  const status = error.response?.status;
  const message = error.response?.data?.message;

  if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
    return "Request timed out. Please refresh before trying again.";
  }

  if (status === 400) {
    return message || "Please check the leave request details.";
  }

  if (status === 401) {
    return "Your session has expired. Please sign in again.";
  }

  if (status === 403) {
    return "You do not have permission to perform this action.";
  }

  if (status === 404) {
    return "The requested record could not be found.";
  }

  if (status === 409) {
    return message || "This leave request conflicts with an existing record.";
  }

  if (status >= 500) {
    return "Server error. Please try again later.";
  }

  if (error.request && !error.response) {
    return "Unable to connect to the PeopleDesk backend.";
  }

  return message || fallback;
};

// ========================================
// FIELD ERROR COMPONENT
// ========================================

function FieldError({ message }) {
  if (!message) return null;

  return (
    <p
      role="alert"
      className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-rose-600"
    >
      <AlertCircle size={13} className="shrink-0" />
      {message}
    </p>
  );
}

// ========================================
// STATISTICS CARD
// ========================================

function LeaveStatCard({ label, value, icon: Icon, color, background }) {
  return (
    <div className="card p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm text-slate-500">{label}</p>

          <p className={`mt-2 text-3xl font-bold ${color}`}>{value}</p>
        </div>

        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${background}`}
        >
          <Icon size={21} className={color} />
        </div>
      </div>
    </div>
  );
}

// ========================================
// TABLE LOADING SKELETON
// ========================================

function LeaveTableSkeleton() {
  return (
    <div className="space-y-4 p-5">
      {[1, 2, 3, 4, 5].map((item) => (
        <div key={item} className="flex animate-pulse items-center gap-4">
          <div className="h-9 w-9 rounded-xl bg-slate-100" />

          <div className="flex-1 space-y-2">
            <div className="h-3 w-32 max-w-full rounded bg-slate-200" />
            <div className="h-3 w-24 max-w-full rounded bg-slate-100" />
          </div>

          <div className="hidden h-4 w-28 rounded bg-slate-100 sm:block" />

          <div className="hidden h-4 w-32 rounded bg-slate-100 md:block" />

          <div className="h-6 w-20 rounded-full bg-slate-100" />
        </div>
      ))}
    </div>
  );
}

// ========================================
// LEAVES PAGE
// ========================================

export default function LeavesPage() {
  const [leaves, setLeaves] = useState([]);
  const [employees, setEmployees] = useState([]);

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ ...blank });

  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  const [error, setError] = useState("");
  const [pageError, setPageError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState("");

  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  const [updatingId, setUpdatingId] = useState(null);

  const [failedServices, setFailedServices] = useState([]);

  const requestId = useRef(0);
  const actionLock = useRef(false);

  // ========================================
  // LOAD LEAVES AND EMPLOYEES
  // ========================================

  const load = useCallback(async () => {
    const currentRequest = ++requestId.current;

    setLoading(true);
    setLoadError("");
    setFailedServices([]);

    try {
      const results = await Promise.allSettled([
        leaveService.list(),
        employeeService.list(),
      ]);

      if (currentRequest !== requestId.current) {
        return;
      }

      const failures = [];

      if (results[0].status === "fulfilled") {
        setLeaves(Array.isArray(results[0].value) ? results[0].value : []);
      } else {
        failures.push("leave requests");
      }

      if (results[1].status === "fulfilled") {
        setEmployees(Array.isArray(results[1].value) ? results[1].value : []);
      } else {
        failures.push("employees");
      }

      setFailedServices(failures);

      if (failures.length) {
        setLoadError(
          `Unable to load ${failures.join(
            " and ",
          )}. Please check your backend connection.`,
        );
      }
    } catch {
      if (currentRequest !== requestId.current) {
        return;
      }

      setFailedServices(["leave requests", "employees"]);

      setLoadError("Something went wrong while loading leave data.");
    } finally {
      if (currentRequest === requestId.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    load();

    return () => {
      requestId.current += 1;
    };
  }, [load]);

  // ========================================
  // AUTO DISMISS SUCCESS MESSAGE
  // ========================================

  useEffect(() => {
    if (!notice) return;

    const timer = setTimeout(() => {
      setNotice("");
    }, 5000);

    return () => clearTimeout(timer);
  }, [notice]);

  // ========================================
  // SEARCH AND FILTER LEAVE REQUESTS
  // ========================================

  const filtered = useMemo(() => {
    const search = normalize(query);

    return leaves.filter((leave) => {
      const searchText = normalize(
        `${getEmployeeName(leave)}
         ${getLeaveType(leave)}
         ${getStatus(leave)}
         ${leave.reason || ""}
         ${getStartDate(leave)}
         ${getEndDate(leave)}`,
      );

      const matchesSearch = searchText.includes(search);

      const matchesStatus =
        statusFilter === "All" ||
        normalize(getStatus(leave)) === normalize(statusFilter);

      return matchesSearch && matchesStatus;
    });
  }, [leaves, query, statusFilter]);

  // ========================================
  // LEAVE STATISTICS
  // ========================================

  const count = (status) =>
    leaves.filter((leave) => normalize(getStatus(leave)) === normalize(status))
      .length;

  const pendingCount = count("Pending");
  const approvedCount = count("Approved");
  const rejectedCount = count("Rejected");

  const statValue = (value) => {
    if (loading) return "…";

    if (failedServices.includes("leave requests")) {
      return "—";
    }

    return value;
  };

  // ========================================
  // SELECTED LEAVE DURATION
  // ========================================

  const totalDays = calculateDays(form.startDate, form.endDate);

  // ========================================
  // FIELD VALIDATION
  // ========================================

  const validateField = (name, values) => {
    const value = String(values[name] ?? "").trim();

    switch (name) {
      case "employeeId":
        if (!value) {
          return "Please select an employee.";
        }

        if (!employees.some((employee) => String(getId(employee)) === value)) {
          return "Please select a valid employee.";
        }

        return "";

      case "type":
        if (!value) {
          return "Please select a leave type.";
        }

        if (!leaveTypes.includes(value)) {
          return "Invalid leave type.";
        }

        return "";

      case "startDate":
        if (!value) {
          return "Start date is required.";
        }

        if (
          !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
          !Number.isFinite(Date.parse(value))
        ) {
          return "Please select a valid start date.";
        }

        return "";

      case "endDate":
        if (!value) {
          return "End date is required.";
        }

        if (
          !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
          !Number.isFinite(Date.parse(value))
        ) {
          return "Please select a valid end date.";
        }

        if (values.startDate && value < values.startDate) {
          return "End date cannot be before the start date.";
        }

        return "";

      case "reason":
        if (value.length > 500) {
          return "Reason cannot exceed 500 characters.";
        }

        return "";

      default:
        return "";
    }
  };

  // ========================================
  // COMPLETE FORM VALIDATION
  // ========================================

  const validateForm = () => {
    const newErrors = {};

    Object.keys(form).forEach((name) => {
      const message = validateField(name, form);

      if (message) {
        newErrors[name] = message;
      }
    });

    setErrors(newErrors);

    setTouched({
      employeeId: true,
      type: true,
      startDate: true,
      endDate: true,
      reason: true,
    });

    return Object.keys(newErrors).length === 0;
  };

  // ========================================
  // FORM CHANGE HANDLER
  // ========================================

  const change = (event) => {
    const { name, value } = event.target;

    const updatedForm = {
      ...form,
      [name]: value,
    };

    setForm(updatedForm);
    setError("");

    setErrors((previous) => {
      const updatedErrors = { ...previous };

      if (touched[name]) {
        updatedErrors[name] = validateField(name, updatedForm);
      }

      // Revalidate end date when start date changes
      if (name === "startDate" && (touched.endDate || updatedForm.endDate)) {
        updatedErrors.endDate = validateField("endDate", updatedForm);
      }

      return updatedErrors;
    });
  };

  // ========================================
  // FIELD BLUR HANDLER
  // ========================================

  const handleBlur = (event) => {
    const { name } = event.target;

    setTouched((previous) => ({
      ...previous,
      [name]: true,
    }));

    setErrors((previous) => ({
      ...previous,
      [name]: validateField(name, form),
    }));
  };

  // ========================================
  // OPEN MODAL
  // ========================================

  const openModal = () => {
    setForm({ ...blank });
    setErrors({});
    setTouched({});
    setError("");
    setPageError("");
    setNotice("");
    setOpen(true);
  };

  // ========================================
  // CLOSE MODAL
  // ========================================

  const closeModal = () => {
    if (busy) return;

    setOpen(false);
    setForm({ ...blank });
    setErrors({});
    setTouched({});
    setError("");
  };

  // ========================================
  // CREATE LEAVE REQUEST
  // ========================================

  const submit = async (event) => {
    event.preventDefault();

    if (actionLock.current || loading) return;

    setError("");
    setPageError("");
    setNotice("");

    if (!validateForm()) return;

    if (failedServices.includes("employees")) {
      setError("Employee data is unavailable. Please refresh the page.");
      return;
    }

    const employee = employees.find(
      (item) => String(getId(item)) === String(form.employeeId),
    );

    if (!employee) {
      setError("Please select a valid employee.");
      return;
    }

    actionLock.current = true;
    setBusy(true);

    // Existing backend API payload
    const payload = {
      employeeId: form.employeeId,
      employeeName: employee.name || employee.fullName || employee.email || "",
      type: form.type,
      startDate: form.startDate,
      endDate: form.endDate,
      reason: form.reason.trim(),
    };

    try {
      await leaveService.create(payload);

      setOpen(false);
      setForm({ ...blank });
      setErrors({});
      setTouched({});

      setNotice("Leave request submitted successfully.");

      await load();
    } catch (err) {
      setError(getErrorMessage(err, "Could not submit leave request."));
    } finally {
      actionLock.current = false;
      setBusy(false);
    }
  };

  // ========================================
  // APPROVE OR REJECT LEAVE REQUEST
  // ========================================

  const updateStatus = async (leave, status) => {
    if (actionLock.current || loading) return;

    if (normalize(getStatus(leave)) !== "pending") {
      return;
    }

    if (!["Approved", "Rejected"].includes(status)) {
      return;
    }

    const id = getId(leave);

    if (id == null || id === "") {
      setPageError("Invalid leave request ID.");
      return;
    }

    const action = status === "Approved" ? "approve" : "reject";

    const confirmed = window.confirm(
      `Are you sure you want to ${action} the leave request for ${getEmployeeName(leave)}?`,
    );

    if (!confirmed) return;

    actionLock.current = true;

    setUpdatingId(String(id));
    setPageError("");
    setNotice("");

    try {
      await leaveService.updateStatus(id, status);

      // Update the current row after API success
      setLeaves((previous) =>
        previous.map((item) =>
          String(getId(item)) === String(id) ? { ...item, status } : item,
        ),
      );

      setNotice(`Leave request ${status.toLowerCase()} successfully.`);

      await load();
    } catch (err) {
      setPageError(getErrorMessage(err, "Could not update leave status."));
    } finally {
      actionLock.current = false;
      setUpdatingId(null);
    }
  };

  const isActionBusy = busy || updatingId !== null;

  // ========================================
  // LEAVES PAGE UI
  // ========================================

  return (
    <>
      {/* PAGE HEADER */}
      <PageHeader
        title="Leave requests"
        subtitle="Review time-off requests and keep leave decisions organized."
        action={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={load}
              disabled={loading || isActionBusy}
              title="Refresh leave requests"
              aria-label="Refresh leave requests"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-teal-200 hover:bg-teal-50 hover:text-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
            </button>

            <button
              type="button"
              className="btn-primary"
              onClick={openModal}
              disabled={
                loading || isActionBusy || failedServices.includes("employees")
              }
            >
              <Plus size={17} />
              New request
            </button>
          </div>
        }
      />

      {/* SUCCESS MESSAGE */}
      {notice && (
        <div
          role="status"
          className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
        >
          <CheckCircle2 size={18} className="shrink-0" />

          {notice}
        </div>
      )}

      {/* PAGE ERROR MESSAGE */}
      {pageError && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          <AlertCircle size={18} className="mt-0.5 shrink-0" />

          <span className="flex-1">{pageError}</span>

          <button
            type="button"
            onClick={() => setPageError("")}
            aria-label="Dismiss error"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* API LOADING ERROR */}
      {loadError && (
        <div
          role="alert"
          className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          <div className="flex items-start gap-2">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />

            <span>{loadError}</span>
          </div>

          <button
            type="button"
            onClick={load}
            disabled={loading || isActionBusy}
            className="shrink-0 font-semibold underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* STATISTICS CARDS */}
      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <LeaveStatCard
          label="All requests"
          value={statValue(leaves.length)}
          icon={FileText}
          color="text-slate-950"
          background="bg-teal-50"
        />

        <LeaveStatCard
          label="Pending review"
          value={statValue(pendingCount)}
          icon={Clock3}
          color="text-amber-600"
          background="bg-amber-50"
        />

        <LeaveStatCard
          label="Approved"
          value={statValue(approvedCount)}
          icon={CalendarCheck}
          color="text-emerald-700"
          background="bg-emerald-50"
        />

        <LeaveStatCard
          label="Rejected"
          value={statValue(rejectedCount)}
          icon={CalendarX}
          color="text-rose-700"
          background="bg-rose-50"
        />
      </div>

      {/* LEAVE REQUEST TABLE */}
      <div className="card overflow-hidden">
        {/* SEARCH AND STATUS FILTER */}
        <div className="border-b border-slate-100 p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full max-w-sm">
              <Search
                size={17}
                className="absolute left-3.5 top-3.5 text-slate-400"
              />

              <input
                type="search"
                className="input pl-10"
                placeholder="Search leave requests..."
                value={query}
                aria-label="Search leave requests"
                onChange={(event) => setQuery(event.target.value)}
              />
            </div>

            <select
              value={statusFilter}
              aria-label="Filter leave status"
              onChange={(event) => setStatusFilter(event.target.value)}
              className="input w-full sm:w-44"
            >
              {leaveStatuses.map((status) => (
                <option key={status} value={status}>
                  {status === "All" ? "All statuses" : status}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* LOADING STATE */}
        {loading ? (
          <LeaveTableSkeleton />
        ) : filtered.length ? (
          <>
            {failedServices.includes("leave requests") && (
              <div className="border-b border-amber-100 bg-amber-50 px-5 py-3 text-xs text-amber-700">
                Showing previously loaded leave requests. Refresh before making
                changes.
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left text-sm">
                {/* TABLE HEADER */}
                <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Employee</th>

                    <th className="px-4 py-3.5">Leave type</th>

                    <th className="px-4 py-3.5">Duration</th>

                    <th className="px-4 py-3.5">Reason</th>

                    <th className="px-4 py-3.5">Status</th>

                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>

                {/* TABLE BODY */}
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((leave, index) => {
                    const id = getId(leave);

                    const startDate = getStartDate(leave);

                    const endDate = getEndDate(leave);

                    const days = calculateDays(startDate, endDate);

                    const isPending = normalize(getStatus(leave)) === "pending";

                    const isUpdating =
                      updatingId !== null && updatingId === String(id);

                    return (
                      <tr
                        key={id ?? index}
                        className="transition-colors hover:bg-slate-50/70"
                      >
                        {/* EMPLOYEE NAME */}
                        <td className="px-5 py-4">
                          <p className="font-semibold text-slate-800">
                            {getEmployeeName(leave)}
                          </p>

                          {(leave.employeeEmail ||
                            leave.employee_email ||
                            leave.employee?.email) && (
                            <p className="mt-1 text-xs text-slate-500">
                              {leave.employeeEmail ||
                                leave.employee_email ||
                                leave.employee?.email}
                            </p>
                          )}
                        </td>

                        {/* LEAVE TYPE */}
                        <td className="px-4 py-4 text-slate-600">
                          {getLeaveType(leave)}
                        </td>

                        {/* LEAVE DURATION */}
                        <td className="px-4 py-4">
                          <p className="whitespace-nowrap text-slate-600">
                            {startDate ? formatDate(startDate) : "—"}

                            {" – "}

                            {endDate ? formatDate(endDate) : "—"}
                          </p>

                          {days > 0 && (
                            <span className="mt-1 inline-flex items-center gap-1 rounded-md bg-teal-50 px-2 py-1 text-xs font-medium text-teal-700">
                              <CalendarDays size={12} />
                              {days} {days === 1 ? "day" : "days"}
                            </span>
                          )}
                        </td>

                        {/* REASON */}
                        <td
                          className="max-w-[180px] truncate px-4 py-4 text-slate-500"
                          title={leave.reason || ""}
                        >
                          {leave.reason || "—"}
                        </td>

                        {/* STATUS */}
                        <td className="px-4 py-4">
                          <StatusBadge status={getStatus(leave)} />
                        </td>

                        {/* ACTION BUTTONS */}
                        <td className="px-5 py-4">
                          <div className="flex justify-end gap-1">
                            {isUpdating ? (
                              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                                <Loader2
                                  size={16}
                                  className="animate-spin text-teal-700"
                                />
                                Updating...
                              </div>
                            ) : isPending ? (
                              <>
                                {/* APPROVE */}
                                <button
                                  type="button"
                                  title="Approve leave"
                                  aria-label={`Approve leave for ${getEmployeeName(leave)}`}
                                  disabled={
                                    isActionBusy ||
                                    failedServices.includes("leave requests")
                                  }
                                  onClick={() =>
                                    updateStatus(leave, "Approved")
                                  }
                                  className="rounded-lg p-2 text-emerald-600 transition hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  <Check size={17} />
                                </button>

                                {/* REJECT */}
                                <button
                                  type="button"
                                  title="Reject leave"
                                  aria-label={`Reject leave for ${getEmployeeName(leave)}`}
                                  disabled={
                                    isActionBusy ||
                                    failedServices.includes("leave requests")
                                  }
                                  onClick={() =>
                                    updateStatus(leave, "Rejected")
                                  }
                                  className="rounded-lg p-2 text-rose-600 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  <X size={17} />
                                </button>
                              </>
                            ) : (
                              <span className="text-xs text-slate-400">
                                Completed
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* TABLE FOOTER */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-5 py-4">
              <p className="text-xs text-slate-500">
                Showing {filtered.length} of {leaves.length} leave requests
              </p>

              {(query || statusFilter !== "All") && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setStatusFilter("All");
                  }}
                  className="text-xs font-semibold text-teal-700 hover:underline"
                >
                  Clear filters
                </button>
              )}
            </div>
          </>
        ) : (
          <EmptyState
            title={
              failedServices.includes("leave requests")
                ? "Leave data unavailable"
                : query || statusFilter !== "All"
                  ? "No matching leave requests"
                  : "No leave requests"
            }
            description={
              failedServices.includes("leave requests")
                ? "Unable to load leave requests. Please try again."
                : query || statusFilter !== "All"
                  ? "Try changing your search or status filter."
                  : "Leave requests submitted by your team will appear here."
            }
          />
        )}
      </div>

      {/* CREATE LEAVE REQUEST MODAL */}
      <Modal
        open={open}
        onClose={closeModal}
        title="New leave request"
        description="Submit a time-off request for an employee."
      >
        <form onSubmit={submit} className="space-y-4" noValidate>
          {/* EMPLOYEE SELECTION */}
          <div>
            <Field
              label="Employee"
              name="employeeId"
              value={form.employeeId}
              onChange={change}
              onBlur={handleBlur}
              disabled={busy}
              options={employees.map((employee) => ({
                value: String(getId(employee)),
                label: employee.name || employee.fullName || employee.email,
              }))}
              required
            />

            <FieldError message={errors.employeeId} />
          </div>

          {/* LEAVE TYPE */}
          <div>
            <Field
              label="Leave type"
              name="type"
              value={form.type}
              onChange={change}
              onBlur={handleBlur}
              options={leaveTypes}
              disabled={busy}
              required
            />

            <FieldError message={errors.type} />
          </div>

          {/* START AND END DATE */}
          <div className="grid gap-4 sm:grid-cols-2">
            {/* START DATE */}
            <div>
              <Field
                label="Start date"
                name="startDate"
                type="date"
                value={form.startDate}
                onChange={change}
                onBlur={handleBlur}
                disabled={busy}
                required
              />

              <FieldError message={errors.startDate} />
            </div>

            {/* END DATE */}
            <div>
              <Field
                label="End date"
                name="endDate"
                type="date"
                value={form.endDate}
                min={form.startDate || undefined}
                onChange={change}
                onBlur={handleBlur}
                disabled={busy}
                required
              />

              <FieldError message={errors.endDate} />
            </div>
          </div>

          {/* AUTOMATIC LEAVE DURATION */}
          {totalDays > 0 && (
            <div className="flex items-center justify-between rounded-xl border border-teal-100 bg-teal-50 px-4 py-3">
              <div className="flex items-center gap-2 text-sm font-medium text-teal-700">
                <CalendarDays size={18} />
                Total leave duration
              </div>

              <span className="text-sm font-bold text-teal-800">
                {totalDays} {totalDays === 1 ? "day" : "days"}
              </span>
            </div>
          )}

          {/* LEAVE REASON */}
          <div>
            <label className="label" htmlFor="reason">
              Reason
            </label>

            <textarea
              id="reason"
              className={`input min-h-24 resize-y ${
                errors.reason
                  ? "border-rose-400 focus:border-rose-500 focus:ring-rose-100"
                  : ""
              }`}
              name="reason"
              value={form.reason}
              onChange={change}
              onBlur={handleBlur}
              placeholder="Add a short reason..."
              disabled={busy}
              maxLength={500}
              aria-invalid={Boolean(errors.reason)}
            />

            <div className="mt-1 flex items-start justify-between gap-2">
              <FieldError message={errors.reason} />

              <span className="ml-auto text-[11px] text-slate-400">
                {form.reason.length}/500
              </span>
            </div>
          </div>

          {/* NO EMPLOYEES WARNING */}
          {!employees.length && (
            <div className="flex items-start gap-2 rounded-xl bg-amber-50 px-3 py-3 text-xs text-amber-700">
              <AlertCircle size={16} className="shrink-0" />
              Add employees first, then create leave requests.
            </div>
          )}

          {/* FORM API ERROR */}
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-3 text-sm text-rose-700"
            >
              <AlertCircle size={17} className="mt-0.5 shrink-0" />

              <span>{error}</span>
            </div>
          )}

          {/* MODAL FOOTER */}
          <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              className="btn-secondary"
              onClick={closeModal}
              disabled={busy}
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={
                busy ||
                loading ||
                updatingId !== null ||
                !employees.length ||
                failedServices.includes("employees")
              }
              className="btn-primary disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <CalendarCheck size={16} />
                  Submit request
                </>
              )}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
