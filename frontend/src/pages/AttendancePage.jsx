import { useEffect, useState, useMemo } from "react";

import {
  CalendarCheck,
  Plus,
  Search,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Users,
  UserCheck,
  UserX,
  Clock,
} from "lucide-react";

import PageHeader from "../components/common/PageHeader";
import Modal from "../components/common/Modal";
import Field from "../components/forms/Field";
import StatusBadge from "../components/common/StatusBadge";
import EmptyState from "../components/common/EmptyState";

import { attendanceService, employeeService } from "../services/peopleService";

import { formatDate, getId } from "../utils/format";

// ========================================
// LOCAL DATE
// ========================================

const getToday = () => {
  const date = new Date();

  const year = date.getFullYear();

  const month = String(date.getMonth() + 1).padStart(2, "0");

  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

// ========================================
// INITIAL FORM
// ========================================

const getInitialForm = () => ({
  employeeId: "",
  date: getToday(),
  checkIn: "09:00",
  checkOut: "18:00",
  status: "Present",
});

const attendanceStatuses = ["Present", "Absent", "Late", "Half Day"];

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
// STAT CARD COMPONENT
// ========================================

function StatCard({ label, value, icon: Icon, color, background }) {
  return (
    <div className="card p-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-slate-500">{label}</p>

          <p className={`mt-2 text-3xl font-bold ${color}`}>{value}</p>
        </div>

        <div
          className={`flex h-11 w-11 items-center justify-center rounded-xl ${background}`}
        >
          <Icon size={21} className={color} />
        </div>
      </div>
    </div>
  );
}

// ========================================
// ATTENDANCE PAGE
// ========================================

export default function AttendancePage() {
  const [records, setRecords] = useState([]);
  const [employees, setEmployees] = useState([]);

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const [open, setOpen] = useState(false);

  const [form, setForm] = useState(getInitialForm);

  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState("");

  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  // ========================================
  // LOAD ATTENDANCE AND EMPLOYEES
  // ========================================

  const load = async () => {
    setLoading(true);
    setLoadError("");

    try {
      const result = await Promise.allSettled([
        attendanceService.list(),
        employeeService.list(),
      ]);

      const attendanceResult = result[0];
      const employeeResult = result[1];

      if (attendanceResult.status === "fulfilled") {
        setRecords(attendanceResult.value);
      }

      if (employeeResult.status === "fulfilled") {
        setEmployees(employeeResult.value);
      }

      if (
        attendanceResult.status === "rejected" ||
        employeeResult.status === "rejected"
      ) {
        setLoadError(
          "Unable to load attendance or employee data. Please check your backend connection.",
        );
      }
    } catch {
      setLoadError("Something went wrong while loading attendance.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  // ========================================
  // EMPLOYEE NAME HELPER
  // ========================================

  const getEmployeeName = (record) => {
    const employeeId =
      record.employeeId || record.employee_id || record.employee?.id;

    const employee = employees.find(
      (person) => String(getId(person)) === String(employeeId),
    );

    return (
      record.employeeName ||
      record.employee_name ||
      record.name ||
      record.employee?.name ||
      employee?.name ||
      employee?.fullName ||
      "Employee"
    );
  };

  // ========================================
  // SEARCH AND STATUS FILTER
  // ========================================

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();

    return records.filter((record) => {
      const employeeId =
        record.employeeId || record.employee_id || record.employee?.id;

      const employee = employees.find(
        (person) => String(getId(person)) === String(employeeId),
      );

      const employeeName =
        record.employeeName ||
        record.employee_name ||
        record.name ||
        record.employee?.name ||
        employee?.name ||
        employee?.fullName ||
        "";

      const text = `
        ${employeeName}
        ${record.status || ""}
        ${record.date || ""}
        ${record.checkIn || record.check_in || ""}
        ${record.checkOut || record.check_out || ""}
      `.toLowerCase();

      const matchesSearch = text.includes(search);

      const matchesStatus =
        statusFilter === "All" ||
        String(record.status || "").toLowerCase() ===
          statusFilter.toLowerCase();

      return matchesSearch && matchesStatus;
    });
  }, [records, employees, query, statusFilter]);

  // ========================================
  // ATTENDANCE STATISTICS
  // ========================================

  const count = (status) =>
    records.filter(
      (record) =>
        String(record.status || "").toLowerCase() === status.toLowerCase(),
    ).length;

  // ========================================
  // FIELD VALIDATION
  // ========================================

  const validateField = (name, value, values) => {
    switch (name) {
      case "employeeId":
        if (!value) {
          return "Please select an employee.";
        }

        if (
          !employees.some(
            (employee) => String(getId(employee)) === String(value),
          )
        ) {
          return "Please select a valid employee.";
        }

        return "";

      case "date":
        if (!value) {
          return "Attendance date is required.";
        }

        if (value > getToday()) {
          return "Attendance date cannot be in the future.";
        }

        return "";

      case "status":
        if (!value) {
          return "Please select attendance status.";
        }

        if (!attendanceStatuses.includes(value)) {
          return "Please select a valid status.";
        }

        return "";

      case "checkIn":
        if (values.status === "Absent") {
          return "";
        }

        if (!value) {
          return "Check-in time is required.";
        }

        if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) {
          return "Please enter a valid check-in time.";
        }

        return "";

      case "checkOut":
        if (values.status === "Absent") {
          return "";
        }

        if (!value) {
          return "Check-out time is required.";
        }

        if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) {
          return "Please enter a valid check-out time.";
        }

        if (values.checkIn && value <= values.checkIn) {
          return "Check-out must be later than check-in.";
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

    Object.keys(form).forEach((field) => {
      const message = validateField(field, form[field], form);

      if (message) {
        newErrors[field] = message;
      }
    });

    // Prevent duplicate attendance records
    if (form.employeeId && form.date) {
      const duplicate = records.some((record) => {
        const employeeId =
          record.employeeId || record.employee_id || record.employee?.id;

        const recordDate = String(record.date || "").slice(0, 10);

        return (
          String(employeeId) === String(form.employeeId) &&
          recordDate === form.date
        );
      });

      if (duplicate) {
        newErrors.date =
          "Attendance already exists for this employee on the selected date.";
      }
    }

    setErrors(newErrors);

    setTouched({
      employeeId: true,
      date: true,
      status: true,
      checkIn: true,
      checkOut: true,
    });

    return Object.keys(newErrors).length === 0;
  };

  // ========================================
  // INPUT CHANGE HANDLER
  // ========================================

  const change = (event) => {
    const { name, value } = event.target;

    const updatedForm = {
      ...form,
      [name]: value,
    };

    // Clear attendance times for absent employees
    if (name === "status") {
      if (value === "Absent") {
        updatedForm.checkIn = "";
        updatedForm.checkOut = "";
      } else if (form.status === "Absent") {
        updatedForm.checkIn = "09:00";
        updatedForm.checkOut = "18:00";
      }
    }

    setForm(updatedForm);
    setError("");

    setErrors((previous) => {
      const nextErrors = { ...previous };

      if (touched[name]) {
        nextErrors[name] = validateField(name, value, updatedForm);
      }

      if (name === "checkIn" || name === "checkOut" || name === "status") {
        nextErrors.checkIn = touched.checkIn
          ? validateField("checkIn", updatedForm.checkIn, updatedForm)
          : "";

        nextErrors.checkOut = touched.checkOut
          ? validateField("checkOut", updatedForm.checkOut, updatedForm)
          : "";
      }

      if (name === "employeeId" || name === "date") {
        nextErrors.date = touched.date
          ? validateField("date", updatedForm.date, updatedForm)
          : "";
      }

      return nextErrors;
    });
  };

  // ========================================
  // FIELD BLUR VALIDATION
  // ========================================

  const handleBlur = (event) => {
    const { name, value } = event.target;

    setTouched((previous) => ({
      ...previous,
      [name]: true,
    }));

    setErrors((previous) => ({
      ...previous,
      [name]: validateField(name, value, form),
    }));
  };

  // ========================================
  // OPEN MODAL
  // ========================================

  const openModal = () => {
    setForm(getInitialForm());
    setErrors({});
    setTouched({});
    setError("");
    setNotice("");
    setOpen(true);
  };

  // ========================================
  // CLOSE MODAL
  // ========================================

  const closeModal = () => {
    if (busy) return;

    setOpen(false);
    setErrors({});
    setTouched({});
    setError("");
  };

  // ========================================
  // API ERROR HANDLING
  // ========================================

  const getErrorMessage = (err) => {
    const status = err.response?.status;
    const message = err.response?.data?.message;

    if (err.code === "ECONNABORTED" || err.code === "ETIMEDOUT") {
      return "Request timed out. Please try again.";
    }

    if (status === 400) {
      return message || "Please check the attendance details.";
    }

    if (status === 401) {
      return "Your session has expired. Please sign in again.";
    }

    if (status === 403) {
      return "You do not have permission to add attendance.";
    }

    if (status === 409) {
      return message || "Attendance record already exists.";
    }

    if (status >= 500) {
      return "Server error. Please try again later.";
    }

    if (err.request && !err.response) {
      return "Unable to connect to the backend server.";
    }

    return message || "Could not save attendance.";
  };

  // ========================================
  // CREATE ATTENDANCE
  // ========================================

  const submit = async (event) => {
    event.preventDefault();

    if (busy) return;

    setError("");
    setNotice("");

    if (!validateForm()) {
      return;
    }

    const person = employees.find(
      (employee) => String(getId(employee)) === String(form.employeeId),
    );

    if (!person) {
      setErrors((previous) => ({
        ...previous,
        employeeId: "Please select a valid employee.",
      }));

      return;
    }

    setBusy(true);

    const payload = {
      employeeId: form.employeeId,

      employeeName: person.name || person.fullName || "",

      date: form.date,

      checkIn: form.status === "Absent" ? null : form.checkIn,

      checkOut: form.status === "Absent" ? null : form.checkOut,

      status: form.status,
    };

    try {
      await attendanceService.create(payload);

      setOpen(false);

      setNotice("Attendance record added successfully.");

      setForm(getInitialForm());
      setErrors({});
      setTouched({});

      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  // ========================================
  // ATTENDANCE UI
  // ========================================

  return (
    <>
      <PageHeader
        title="Attendance"
        subtitle="Track daily attendance and keep a clear record of check-in and check-out times."
        action={
          <button
            type="button"
            className="btn-primary"
            onClick={openModal}
            disabled={loading}
          >
            <Plus size={17} />
            Add record
          </button>
        }
      />

      {/* SUCCESS MESSAGE */}
      {notice && (
        <div
          role="status"
          className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
        >
          <CheckCircle2 size={18} />
          {notice}
        </div>
      )}

      {/* LOADING ERROR */}
      {loadError && (
        <div
          role="alert"
          className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          <div className="flex items-center gap-2">
            <AlertCircle size={18} />
            {loadError}
          </div>

          <button
            type="button"
            onClick={load}
            disabled={loading}
            className="shrink-0 font-semibold underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* STATISTICS CARDS */}
      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          label="Total records"
          value={records.length}
          icon={Users}
          color="text-slate-800"
          background="bg-slate-100"
        />

        <StatCard
          label="Present"
          value={count("Present")}
          icon={UserCheck}
          color="text-emerald-700"
          background="bg-emerald-50"
        />

        <StatCard
          label="Absent"
          value={count("Absent")}
          icon={UserX}
          color="text-rose-700"
          background="bg-rose-50"
        />

        <StatCard
          label="Late"
          value={count("Late")}
          icon={Clock}
          color="text-amber-700"
          background="bg-amber-50"
        />

        <StatCard
          label="Half Day"
          value={count("Half Day")}
          icon={CalendarCheck}
          color="text-blue-700"
          background="bg-blue-50"
        />
      </div>

      {/* ATTENDANCE TABLE */}
      <div className="card overflow-hidden">
        {/* SEARCH AND FILTER */}
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full max-w-sm">
            <Search
              size={17}
              className="absolute left-3.5 top-3.5 text-slate-400"
            />

            <input
              className="input pl-10"
              placeholder="Search attendance..."
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="Search attendance"
            />
          </div>

          <div className="flex items-center gap-3">
            <span className="whitespace-nowrap text-xs text-slate-500">
              {filtered.length} records
            </span>

            <select
              className="input min-w-[130px]"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              aria-label="Filter attendance status"
            >
              <option value="All">All statuses</option>

              {attendanceStatuses.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* LOADING STATE */}
        {loading ? (
          <div className="flex min-h-[260px] flex-col items-center justify-center gap-3">
            <Loader2 size={30} className="animate-spin text-teal-700" />

            <p className="text-sm text-slate-500">
              Loading attendance records...
            </p>
          </div>
        ) : filtered.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Employee</th>

                  <th className="px-4 py-3.5">Date</th>

                  <th className="px-4 py-3.5">Check in</th>

                  <th className="px-4 py-3.5">Check out</th>

                  <th className="px-5 py-3.5">Status</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filtered.map((record, index) => (
                  <tr
                    key={getId(record) || index}
                    className="transition-colors hover:bg-slate-50/70"
                  >
                    <td className="px-5 py-4 font-semibold text-slate-800">
                      {getEmployeeName(record)}
                    </td>

                    <td className="px-4 py-4 text-slate-600">
                      {formatDate(record.date)}
                    </td>

                    <td className="px-4 py-4 text-slate-600">
                      {record.checkIn || record.check_in || "—"}
                    </td>

                    <td className="px-4 py-4 text-slate-600">
                      {record.checkOut || record.check_out || "—"}
                    </td>

                    <td className="px-5 py-4">
                      <StatusBadge status={record.status || "Unknown"} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title={
              loadError
                ? "Attendance data unavailable"
                : query || statusFilter !== "All"
                  ? "No matching records"
                  : "No attendance records"
            }
            description={
              loadError
                ? "Retry loading attendance records."
                : query || statusFilter !== "All"
                  ? "Try changing your search or status filter."
                  : "Add an attendance record to start tracking daily presence."
            }
          />
        )}
      </div>

      {/* ADD ATTENDANCE MODAL */}
      <Modal
        open={open}
        onClose={closeModal}
        title="Add attendance record"
        description="Record an employee's attendance."
      >
        <form onSubmit={submit} className="space-y-4" noValidate>
          {/* EMPLOYEE */}
          <div>
            <Field
              label="Employee"
              name="employeeId"
              value={form.employeeId}
              onChange={change}
              onBlur={handleBlur}
              options={employees.map((employee) => ({
                value: String(getId(employee)),
                label: employee.name || employee.fullName || employee.email,
              }))}
              disabled={busy}
              required
            />

            <FieldError message={errors.employeeId} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {/* ATTENDANCE DATE */}
            <div>
              <Field
                label="Date"
                name="date"
                type="date"
                value={form.date}
                max={getToday()}
                onChange={change}
                onBlur={handleBlur}
                disabled={busy}
                required
              />

              <FieldError message={errors.date} />
            </div>

            {/* ATTENDANCE STATUS */}
            <div>
              <Field
                label="Status"
                name="status"
                value={form.status}
                onChange={change}
                onBlur={handleBlur}
                options={attendanceStatuses}
                disabled={busy}
                required
              />

              <FieldError message={errors.status} />
            </div>

            {/* CHECK-IN TIME */}
            <div className={form.status === "Absent" ? "opacity-50" : ""}>
              <Field
                label="Check-in time"
                name="checkIn"
                type="time"
                value={form.checkIn}
                onChange={change}
                onBlur={handleBlur}
                disabled={busy || form.status === "Absent"}
                required={form.status !== "Absent"}
              />

              <FieldError message={errors.checkIn} />
            </div>

            {/* CHECK-OUT TIME */}
            <div className={form.status === "Absent" ? "opacity-50" : ""}>
              <Field
                label="Check-out time"
                name="checkOut"
                type="time"
                value={form.checkOut}
                onChange={change}
                onBlur={handleBlur}
                disabled={busy || form.status === "Absent"}
                required={form.status !== "Absent"}
              />

              <FieldError message={errors.checkOut} />
            </div>
          </div>

          {/* ABSENT STATUS INFORMATION */}
          {form.status === "Absent" && (
            <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-700">
              <AlertCircle size={15} />
              Check-in and check-out times are not required for absent
              employees.
            </div>
          )}

          {/* API ERROR MESSAGE */}
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-3 text-sm text-rose-700"
            >
              <AlertCircle size={17} className="mt-0.5 shrink-0" />

              <span>{error}</span>
            </div>
          )}

          {/* NO EMPLOYEES WARNING */}
          {!employees.length && (
            <div className="flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2.5 text-xs text-amber-700">
              <AlertCircle size={15} />
              Add employees first, then create attendance records.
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
              disabled={busy || !employees.length}
              className="btn-primary disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <CalendarCheck size={16} />
                  Save record
                </>
              )}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}

