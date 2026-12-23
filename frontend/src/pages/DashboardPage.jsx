import { useEffect, useState, useCallback, useMemo } from "react";

import {
  ArrowUpRight,
  Building2,
  CalendarCheck,
  Clock3,
  Users,
  WalletCards,
  RefreshCw,
  AlertCircle,
  Loader2,
  UserCheck,
  UserX,
  Clock,
  CalendarDays,
} from "lucide-react";

import { Link } from "react-router-dom";

import PageHeader from "../components/common/PageHeader";
import StatCard from "../components/common/StatCard";
import StatusBadge from "../components/common/StatusBadge";
import EmptyState from "../components/common/EmptyState";

import { useAuth } from "../context/AuthContext";

import {
  employeeService,
  departmentService,
  attendanceService,
  leaveService,
} from "../services/peopleService";

import { formatDate, getId, initials } from "../utils/format";

// ========================================
// INITIAL DASHBOARD DATA
// ========================================

const initialData = {
  employees: [],
  departments: [],
  attendance: [],
  leaves: [],
};

const serviceNames = ["employees", "departments", "attendance", "leaves"];

// ========================================
// DYNAMIC GREETING
// ========================================

const getGreeting = () => {
  const hour = new Date().getHours();

  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";

  return "Good evening";
};

// ========================================
// LOCAL DATE HELPER
// ========================================

const getToday = () => {
  const date = new Date();

  const year = date.getFullYear();

  const month = String(date.getMonth() + 1).padStart(2, "0");

  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

// ========================================
// EMPLOYEE AVATAR
// ========================================

function EmployeeAvatar({ employee, index }) {
  const [imageFailed, setImageFailed] = useState(false);

  const name = employee.name || employee.fullName || "Employee";

  const imageUrl = employee.image_url || employee.imageUrl || "";

  const colors = [
    "bg-teal-100 text-teal-700",
    "bg-blue-100 text-blue-700",
    "bg-violet-100 text-violet-700",
    "bg-amber-100 text-amber-700",
  ];

  useEffect(() => {
    setImageFailed(false);
  }, [imageUrl]);

  return (
    <div
      className={`flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl text-sm font-bold ${
        colors[index % colors.length]
      }`}
    >
      {imageUrl && !imageFailed ? (
        <img
          src={imageUrl}
          alt={name}
          loading="lazy"
          className="h-full w-full object-cover"
          onError={() => setImageFailed(true)}
        />
      ) : (
        initials(name)
      )}
    </div>
  );
}

// ========================================
// ATTENDANCE SUMMARY CARD
// ========================================

function AttendanceCard({ label, value, icon: Icon, color, background }) {
  return (
    <div className="rounded-2xl border border-slate-100 p-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-xs font-medium text-slate-500">{label}</p>

          <p className={`mt-2 text-2xl font-bold ${color}`}>{value}</p>
        </div>

        <div
          className={`flex h-10 w-10 items-center justify-center rounded-xl ${background}`}
        >
          <Icon size={19} className={color} />
        </div>
      </div>
    </div>
  );
}

// ========================================
// TABLE LOADING SKELETON
// ========================================

function TableSkeleton() {
  return (
    <div className="space-y-4 p-6">
      {[1, 2, 3, 4, 5].map((item) => (
        <div key={item} className="flex animate-pulse items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-slate-100" />

          <div className="flex-1 space-y-2">
            <div className="h-3 w-32 rounded bg-slate-200" />
            <div className="h-3 w-44 max-w-full rounded bg-slate-100" />
          </div>

          <div className="hidden h-4 w-20 rounded bg-slate-100 sm:block" />

          <div className="h-6 w-16 rounded-full bg-slate-100" />
        </div>
      ))}
    </div>
  );
}

// ========================================
// DASHBOARD PAGE
// ========================================

export default function DashboardPage() {
  const { user } = useAuth();

  const [data, setData] = useState(initialData);

  const [loading, setLoading] = useState(true);

  const [failedServices, setFailedServices] = useState([]);

  const [lastUpdated, setLastUpdated] = useState(null);

  const [refreshKey, setRefreshKey] = useState(0);

  // ========================================
  // LOAD DASHBOARD API DATA
  // ========================================

  const loadDashboard = useCallback(async () => {
    return Promise.allSettled([
      employeeService.list(),
      departmentService.list(),
      attendanceService.list(),
      leaveService.list(),
    ]);
  }, []);

  useEffect(() => {
    let alive = true;

    const fetchDashboard = async () => {
      setLoading(true);
      setFailedServices([]);

      try {
        const results = await loadDashboard();

        if (!alive) return;

        const updatedData = {};
        const failures = [];

        results.forEach((result, index) => {
          const key = serviceNames[index];

          if (result.status === "fulfilled") {
            updatedData[key] = Array.isArray(result.value) ? result.value : [];
          } else {
            failures.push(key);
          }
        });

        // Preserve previous successful data
        // if a service temporarily fails.
        setData((previous) => ({
          ...previous,
          ...updatedData,
        }));

        setFailedServices(failures);

        if (failures.length === 0) {
          setLastUpdated(new Date());
        }
      } catch {
        if (!alive) return;

        setFailedServices(serviceNames);
      } finally {
        if (alive) {
          setLoading(false);
        }
      }
    };

    fetchDashboard();

    return () => {
      alive = false;
    };
  }, [loadDashboard, refreshKey]);

  // ========================================
  // REFRESH DASHBOARD
  // ========================================

  const refreshDashboard = () => {
    if (loading) return;

    setRefreshKey((previous) => previous + 1);
  };

  // ========================================
  // DASHBOARD STATISTICS
  // ========================================

  const active = useMemo(() => {
    return data.employees.filter(
      (employee) => String(employee.status || "").toLowerCase() === "active",
    ).length;
  }, [data.employees]);

  const pending = useMemo(() => {
    return data.leaves.filter(
      (leave) => String(leave.status || "").toLowerCase() === "pending",
    ).length;
  }, [data.leaves]);

  // ========================================
  // RECENT EMPLOYEES
  // ========================================

  const recent = useMemo(() => {
    return [...data.employees]
      .sort((a, b) => {
        const dateA = Date.parse(a.created_at || a.createdAt || "") || 0;

        const dateB = Date.parse(b.created_at || b.createdAt || "") || 0;

        if (dateA !== dateB) {
          return dateB - dateA;
        }

        return (Number(getId(b)) || 0) - (Number(getId(a)) || 0);
      })
      .slice(0, 5);
  }, [data.employees]);

  // ========================================
  // TODAY'S ATTENDANCE
  // ========================================

  const today = getToday();

  const todayAttendance = useMemo(() => {
    return data.attendance.filter((record) => {
      const recordDate = String(
        record.date || record.attendance_date || "",
      ).slice(0, 10);

      return recordDate === today;
    });
  }, [data.attendance, today]);

  const attendanceCount = (status) => {
    return todayAttendance.filter(
      (record) =>
        String(record.status || "").toLowerCase() === status.toLowerCase(),
    ).length;
  };

  const present = attendanceCount("Present");

  const absent = attendanceCount("Absent");

  const late = attendanceCount("Late");

  const halfDay = attendanceCount("Half Day");

  // ========================================
  // API STATUS HELPERS
  // ========================================

  const isUnavailable = (service) => failedServices.includes(service);

  const statValue = (service, value) => {
    if (loading) return "…";

    if (isUnavailable(service)) return "—";

    return value;
  };

  // ========================================
  // USER GREETING
  // ========================================

  const firstName =
    user?.name?.trim().split(/\s+/)[0] ||
    user?.fullName?.trim().split(/\s+/)[0] ||
    "Administrator";

  // ========================================
  // QUICK ACTIONS
  // ========================================

  const quickActions = [
    {
      to: "/employees",
      title: "Manage employees",
      desc: "Add or update team profiles",
      icon: Users,
    },
    {
      to: "/departments",
      title: "Organize departments",
      desc: "Create teams and departments",
      icon: Building2,
    },
    {
      to: "/attendance",
      title: "Record attendance",
      desc: "Keep attendance up to date",
      icon: CalendarCheck,
    },
    {
      to: "/leaves",
      title: "Review leave requests",
      desc: loading
        ? "Loading leave requests..."
        : isUnavailable("leaves")
          ? "Leave data unavailable"
          : `${pending} pending for approval`,
      icon: Clock3,
    },
  ];

  // ========================================
  // DASHBOARD UI
  // ========================================

  return (
    <>
      {/* PAGE HEADER */}
      <PageHeader
        title={`${getGreeting()}, ${firstName} 👋`}
        subtitle="Here's what's happening across your organization today."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-teal-100 bg-teal-50 px-3 py-2 text-xs font-semibold text-teal-800">
              Workspace overview
            </span>

            <button
              type="button"
              onClick={refreshDashboard}
              disabled={loading}
              title="Refresh dashboard"
              aria-label="Refresh dashboard"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-teal-200 hover:bg-teal-50 hover:text-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            </button>
          </div>
        }
      />

      {/* API ERROR MESSAGE */}
      {failedServices.length > 0 && (
        <div
          role="alert"
          className="mb-5 flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />

            <div>
              <p className="font-semibold">
                Some dashboard data could not be loaded.
              </p>

              <p className="mt-1 text-xs">
                Unable to load: {failedServices.join(", ")}. Please check your
                backend connection.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={refreshDashboard}
            disabled={loading}
            className="shrink-0 font-semibold underline"
          >
            Try again
          </button>
        </div>
      )}

      {/* LAST UPDATED */}
      {lastUpdated && (
        <div className="mb-4 flex items-center justify-end gap-1.5 text-xs text-slate-400">
          <Clock3 size={13} />
          Last updated:{" "}
          {lastUpdated.toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          })}
        </div>
      )}

      {/* MAIN STAT CARDS */}
      <div className="mb-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total employees"
          value={statValue("employees", data.employees.length)}
          hint="People in your directory"
          icon={Users}
          tone="teal"
        />

        <StatCard
          label="Active employees"
          value={statValue("employees", active)}
          hint="Currently active records"
          icon={CalendarCheck}
          tone="blue"
        />

        <StatCard
          label="Departments"
          value={statValue("departments", data.departments.length)}
          hint="Teams across the company"
          icon={Building2}
          tone="violet"
        />

        <StatCard
          label="Pending leave"
          value={statValue("leaves", pending)}
          hint="Requests awaiting review"
          icon={Clock3}
          tone="amber"
        />
      </div>

      {/* TODAY'S ATTENDANCE SUMMARY */}
      <section className="card mb-7 p-5 sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <CalendarDays size={19} className="text-teal-700" />

              <h2 className="font-bold text-slate-900">Today's attendance</h2>
            </div>

            <p className="mt-1 text-xs text-slate-500">
              Daily employee attendance overview
            </p>
          </div>

          <Link
            to="/attendance"
            className="inline-flex items-center gap-1 text-sm font-semibold text-teal-700 hover:text-teal-900"
          >
            View attendance
            <ArrowUpRight size={16} />
          </Link>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <AttendanceCard
            label="Present"
            value={statValue("attendance", present)}
            icon={UserCheck}
            color="text-emerald-700"
            background="bg-emerald-50"
          />

          <AttendanceCard
            label="Absent"
            value={statValue("attendance", absent)}
            icon={UserX}
            color="text-rose-700"
            background="bg-rose-50"
          />

          <AttendanceCard
            label="Late"
            value={statValue("attendance", late)}
            icon={Clock}
            color="text-amber-700"
            background="bg-amber-50"
          />

          <AttendanceCard
            label="Half Day"
            value={statValue("attendance", halfDay)}
            icon={CalendarCheck}
            color="text-blue-700"
            background="bg-blue-50"
          />
        </div>

        {/* ATTENDANCE RECORD COUNT */}
        <div className="mt-4 flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
          <p className="text-xs font-medium text-slate-500">
            Total attendance records today
          </p>

          <span className="text-sm font-bold text-slate-800">
            {statValue("attendance", todayAttendance.length)}
          </span>
        </div>
      </section>

      {/* RECENT EMPLOYEES AND QUICK ACTIONS */}
      <div className="grid gap-6 xl:grid-cols-[1.4fr_0.8fr]">
        {/* RECENTLY ADDED EMPLOYEES */}
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-5 sm:px-6">
            <div>
              <h2 className="font-bold text-slate-900">
                Recently added employees
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                Latest people in your directory
              </p>
            </div>

            <Link
              to="/employees"
              className="inline-flex items-center gap-1 text-sm font-semibold text-teal-700 hover:text-teal-900"
            >
              View all
              <ArrowUpRight size={16} />
            </Link>
          </div>

          {loading ? (
            <TableSkeleton />
          ) : recent.length ? (
            <>
              {isUnavailable("employees") && (
                <div className="border-b border-amber-100 bg-amber-50 px-5 py-2 text-xs text-amber-700">
                  Showing previously loaded employee data.
                </div>
              )}

              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-6 py-3 font-semibold">Employee</th>

                      <th className="px-4 py-3 font-semibold">Department</th>

                      <th className="px-4 py-3 font-semibold">Status</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {recent.map((employee, index) => (
                      <tr
                        key={getId(employee) || employee.email || index}
                        className="transition-colors hover:bg-slate-50/80"
                      >
                        {/* EMPLOYEE PROFILE */}
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <EmployeeAvatar employee={employee} index={index} />

                            <div className="min-w-0">
                              <p className="font-semibold text-slate-800">
                                {employee.name ||
                                  employee.fullName ||
                                  "Unnamed employee"}
                              </p>

                              <p className="mt-1 text-xs text-slate-500">
                                {employee.email || "—"}
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* DEPARTMENT */}
                        <td className="px-4 py-4 text-slate-600">
                          {employee.department?.name ||
                            (typeof employee.department === "string"
                              ? employee.department
                              : "") ||
                            employee.departmentName ||
                            employee.department_name ||
                            "Unassigned"}
                        </td>

                        {/* STATUS */}
                        <td className="px-4 py-4">
                          <StatusBadge status={employee.status || "Unknown"} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* TABLE FOOTER */}
              <div className="border-t border-slate-100 px-6 py-4">
                <p className="text-xs text-slate-500">
                  Showing {recent.length} of {data.employees.length} employees
                </p>
              </div>
            </>
          ) : (
            <EmptyState
              title={
                isUnavailable("employees")
                  ? "Employee data unavailable"
                  : "Your directory is ready"
              }
              description={
                isUnavailable("employees")
                  ? "Unable to load employees. Please refresh the dashboard."
                  : "Add your first employee to see your team activity here."
              }
            />
          )}
        </section>

        {/* QUICK ACTIONS */}
        <section className="card p-5 sm:p-6">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="font-bold text-slate-900">Quick actions</h2>

              <p className="mt-1 text-xs text-slate-500">
                Jump into common tasks
              </p>
            </div>

            <div className="rounded-xl bg-teal-50 p-2 text-teal-700">
              <WalletCards size={20} />
            </div>
          </div>

          <div className="space-y-3">
            {quickActions.map(({ to, title, desc, icon: Icon }) => (
              <Link
                to={to}
                key={to}
                className="group flex items-center gap-3 rounded-2xl border border-slate-100 p-3.5 transition hover:border-teal-200 hover:bg-teal-50/50"
              >
                <div className="rounded-xl bg-slate-100 p-2.5 text-slate-600 transition group-hover:bg-teal-100 group-hover:text-teal-800">
                  <Icon size={18} />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-800">
                    {title}
                  </p>

                  <p className="mt-1 text-xs text-slate-500">{desc}</p>
                </div>

                <ArrowUpRight
                  size={16}
                  className="text-slate-300 transition group-hover:text-teal-700"
                />
              </Link>
            ))}
          </div>

          {/* TODAY DATE CARD */}
          <div className="relative mt-5 overflow-hidden rounded-2xl bg-slate-950 p-4 text-white">
            <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-teal-500/20 blur-3xl" />

            <div className="relative">
              <div className="flex items-center gap-2 text-teal-300">
                <CalendarCheck size={17} />

                <span className="text-xs font-bold uppercase tracking-wider">
                  Today
                </span>
              </div>

              <p className="mt-2 text-lg font-bold">
                {new Date().toLocaleDateString(undefined, {
                  weekday: "long",
                })}
              </p>

              <p className="mt-1 text-sm text-slate-400">
                {formatDate(new Date())}
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* DASHBOARD LOADING INDICATOR */}
      {loading && (
        <div
          role="status"
          className="mt-5 flex items-center justify-center gap-2 text-xs text-slate-500"
        >
          <Loader2 size={15} className="animate-spin text-teal-700" />
          Updating dashboard data...
        </div>
      )}
    </>
  );
}
