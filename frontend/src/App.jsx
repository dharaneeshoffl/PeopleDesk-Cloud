
import {
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import { useAuth } from "./context/AuthContext";

import AppLayout from "./components/layout/AppLayout";

import LoginPage from "./pages/LoginPage";
import DashboardPage from "./pages/DashboardPage";
import EmployeesPage from "./pages/EmployeesPage";
import DepartmentsPage from "./pages/DepartmentsPage";
import AttendancePage from "./pages/AttendancePage";
import LeavesPage from "./pages/LeavesPage";

// ========================================
// PROTECTED ROUTE
// ========================================

function ProtectedRoute({ children }) {
  const { isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

// ========================================
// PUBLIC ROUTE
// ========================================

function PublicRoute({ children }) {
  const { isAuthenticated } = useAuth();

  // Do not unmount LoginPage during login requests.

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return children;
}

// ========================================
// APPLICATION ROUTES
// ========================================

export default function App() {
  return (
    <Routes>

      <Route
        path="/login"
        element={
          <PublicRoute>
            <LoginPage />
          </PublicRoute>
        }
      />

      <Route
        path="/signup"
        element={
          <PublicRoute>
            <LoginPage />
          </PublicRoute>
        }
      />

      <Route
        path="/register"
        element={
          <Navigate to="/signup" replace />
        }
      />

      <Route
        path="/"
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >

        <Route
          index
          element={<DashboardPage />}
        />

        <Route
          path="dashboard"
          element={<Navigate to="/" replace />}
        />

        <Route
          path="employees"
          element={<EmployeesPage />}
        />

        <Route
          path="departments"
          element={<DepartmentsPage />}
        />

        <Route
          path="attendance"
          element={<AttendancePage />}
        />

        <Route
          path="leaves"
          element={<LeavesPage />}
        />

      </Route>

      <Route
        path="*"
        element={<Navigate to="/" replace />}
      />

    </Routes>
  );
}
