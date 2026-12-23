
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useRef,
} from "react";

import { authService } from "../services/peopleService";

const AuthContext = createContext(null);

const TOKEN_KEY = "peopledesk_token";
const USER_KEY = "peopledesk_user";

const INVALID_CREDENTIALS =
  "Invalid email or password. Please check your credentials and try again.";

// ========================================
// CLEAR SESSION
// ========================================

function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

// ========================================
// EMAIL VALIDATION
// ========================================

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// ========================================
// DECODE JWT
// ========================================

function decodeToken(token) {
  try {
    if (
      typeof token !== "string" ||
      token.split(".").length !== 3
    ) {
      return null;
    }

    const base64Url = token.split(".")[1];

    const base64 = base64Url
      .replace(/-/g, "+")
      .replace(/_/g, "/");

    const padded = base64.padEnd(
      Math.ceil(base64.length / 4) * 4,
      "="
    );

    const bytes = Uint8Array.from(
      atob(padded),
      (character) => character.charCodeAt(0)
    );

    return JSON.parse(
      new TextDecoder().decode(bytes)
    );

  } catch {
    return null;
  }
}

// ========================================
// VALIDATE JWT EXPIRATION
// ========================================

function isTokenValid(token) {
  const payload = decodeToken(token);

  if (!payload) return false;

  const now = Math.floor(Date.now() / 1000);

  if (
    !Number.isFinite(payload.exp) ||
    payload.exp <= now
  ) {
    return false;
  }

  if (
    Number.isFinite(payload.nbf) &&
    payload.nbf > now
  ) {
    return false;
  }

  return true;
}

// ========================================
// VALIDATE USER
// ========================================

function isValidUser(user) {
  return Boolean(
    user &&
    typeof user === "object" &&
    typeof user.email === "string" &&
    isValidEmail(user.email) &&
    !user.isDemo
  );
}

// ========================================
// RESTORE STORED SESSION
// ========================================

function getStoredSession() {
  try {
    const token = localStorage.getItem(TOKEN_KEY);

    const storedUser = localStorage.getItem(USER_KEY);

    if (!token || !storedUser) {
      return null;
    }

    const user = JSON.parse(storedUser);

    if (
      !isTokenValid(token) ||
      !isValidUser(user)
    ) {
      return null;
    }

    return {
      token,
      user,
    };

  } catch {
    return null;
  }
}

// ========================================
// API ERROR HANDLING
// ========================================

function getErrorMessage(
  error,
  fallback = "Something went wrong."
) {
  const status = error?.response?.status;

  const message =
    error?.response?.data?.message;

  if (
    error?.code === "ECONNABORTED" ||
    error?.code === "ETIMEDOUT"
  ) {
    return "Request timed out. Please try again.";
  }

  if (status === 401) {
    return INVALID_CREDENTIALS;
  }

  if (status === 400 || status === 422) {
    return (
      message ||
      "Please check your entered details."
    );
  }

  if (status === 403) {
    return "Access denied.";
  }

  if (status === 409) {
    return (
      message ||
      "An account with this email already exists."
    );
  }

  if (status === 429) {
    return "Too many attempts. Please try again later.";
  }

  if (status === 404) {
    return "Authentication API not found.";
  }

  if (status >= 500) {
    return "Server error. Please try again later.";
  }

  if (
    error?.code === "ERR_NETWORK" ||
    (error?.request && !error?.response)
  ) {
    return "Unable to connect to the server. Please check your connection.";
  }

  return message || error?.message || fallback;
}

// ========================================
// AUTH PROVIDER
// ========================================

export function AuthProvider({ children }) {
  const [session, setSession] = useState(
    getStoredSession
  );

  // Initial session is read synchronously.
  // Request loading is kept separate.

  const [loading, setLoading] = useState(false);

  const requestInProgress = useRef(false);

  const requestVersion = useRef(0);

  const user = session?.user || null;

  const token = session?.token || null;

  const isAuthenticated = Boolean(
    user && token && isTokenValid(token)
  );

  // ======================================
  // LOGOUT
  // ======================================

  const logout = useCallback(() => {
    requestVersion.current += 1;

    clearSession();

    setSession(null);

    setLoading(false);
  }, []);

  // ======================================
  // CHECK EXISTING SESSION
  // ======================================

  const checkSession = useCallback(() => {
    const storedSession = getStoredSession();

    if (!storedSession) {
      clearSession();

      setSession(null);

      return;
    }

    setSession(storedSession);
  }, []);

  // ======================================
  // SESSION EVENTS
  // ======================================

  useEffect(() => {
    checkSession();

    const handleStorage = (event) => {
      if (
        event.key === TOKEN_KEY ||
        event.key === USER_KEY ||
        event.key === null
      ) {
        checkSession();
      }
    };

    const handleUnauthorized = () => {
      logout();
    };

    window.addEventListener(
      "focus",
      checkSession
    );

    window.addEventListener(
      "storage",
      handleStorage
    );

    window.addEventListener(
      "peopledesk:unauthorized",
      handleUnauthorized
    );

    const interval = setInterval(
      checkSession,
      30000
    );

    return () => {
      window.removeEventListener(
        "focus",
        checkSession
      );

      window.removeEventListener(
        "storage",
        handleStorage
      );

      window.removeEventListener(
        "peopledesk:unauthorized",
        handleUnauthorized
      );

      clearInterval(interval);
    };

  }, [checkSession, logout]);

  // ======================================
  // AUTOMATIC TOKEN EXPIRATION
  // ======================================

  useEffect(() => {
    if (!token) return;

    const payload = decodeToken(token);

    if (!payload || !isTokenValid(token)) {
      logout();

      return;
    }

    const remainingTime =
      payload.exp * 1000 - Date.now();

    const timeout = setTimeout(
      checkSession,
      Math.min(
        Math.max(remainingTime, 0),
        2147483647
      )
    );

    return () => clearTimeout(timeout);

  }, [token, logout, checkSession]);

  // ======================================
  // LOGIN FUNCTION
  // ======================================

  const login = async (credentials) => {
    if (requestInProgress.current) {
      return {
        ok: false,
        message:
          "Please wait. A request is already in progress.",
      };
    }

    const email = String(
      credentials?.email || ""
    )
      .trim()
      .toLowerCase();

    const password =
      credentials?.password || "";

    if (!email || !password) {
      return {
        ok: false,
        message:
          "Email and password are required.",
      };
    }

    if (!isValidEmail(email)) {
      return {
        ok: false,
        message:
          "Please enter a valid email address.",
      };
    }

    requestInProgress.current = true;

    const currentVersion =
      ++requestVersion.current;

    setLoading(true);

    try {
      // Send login API request

      const result = await authService.login({
        email,
        password,
      });

      if (
        currentVersion !== requestVersion.current
      ) {
        return {
          ok: false,
          message: "Login request was cancelled.",
        };
      }

      // Handle unsuccessful login

      if (
        result?.success === false ||
        result?.ok === false
      ) {
        clearSession();

        setSession(null);

        return {
          ok: false,
          message: INVALID_CREDENTIALS,
        };
      }

      // Read JWT token

      const accessToken =
        result?.token ||
        result?.accessToken ||
        result?.access_token ||
        result?.data?.token ||
        result?.data?.accessToken ||
        result?.data?.access_token;

      const loggedUser =
        result?.user ||
        result?.data?.user;

      if (!isTokenValid(accessToken)) {
        clearSession();

        setSession(null);

        return {
          ok: false,
          message:
            "Invalid authentication response from server.",
        };
      }

      if (!isValidUser(loggedUser)) {
        clearSession();

        setSession(null);

        return {
          ok: false,
          message:
            "Invalid user response from server.",
        };
      }

      // Save valid session

      localStorage.setItem(
        USER_KEY,
        JSON.stringify(loggedUser)
      );

      localStorage.setItem(
        TOKEN_KEY,
        accessToken
      );

      setSession({
        user: loggedUser,
        token: accessToken,
      });

      return {
        ok: true,
        user: loggedUser,
        message: "Login successful.",
      };

    } catch (error) {
      // Handle wrong password and API errors

      if (
        currentVersion === requestVersion.current
      ) {
        clearSession();

        setSession(null);
      }

      return {
        ok: false,
        message: getErrorMessage(
          error,
          "Login failed. Please try again."
        ),
      };

    } finally {
      // ALWAYS stop loading

      requestInProgress.current = false;

      setLoading(false);
    }
  };

  // ======================================
  // REGISTER FUNCTION
  // ======================================

  const register = async (payload) => {
    if (requestInProgress.current) {
      return {
        ok: false,
        message:
          "Please wait. A request is already in progress.",
      };
    }

    const name = String(
      payload?.name || ""
    ).trim();

    const email = String(
      payload?.email || ""
    )
      .trim()
      .toLowerCase();

    const password = payload?.password || "";

    if (!name || !email || !password) {
      return {
        ok: false,
        message: "All fields are required.",
      };
    }

    if (
      name.length < 3 ||
      name.length > 100
    ) {
      return {
        ok: false,
        message:
          "Full name must contain between 3 and 100 characters.",
      };
    }

    if (!isValidEmail(email)) {
      return {
        ok: false,
        message:
          "Please enter a valid email address.",
      };
    }

    if (password.length < 8) {
      return {
        ok: false,
        message:
          "Password must contain at least 8 characters.",
      };
    }

    if (
      !/[A-Z]/.test(password) ||
      !/[a-z]/.test(password) ||
      !/[0-9]/.test(password) ||
      !/[^A-Za-z0-9\s]/.test(password)
    ) {
      return {
        ok: false,
        message:
          "Password must contain uppercase, lowercase, number and special characters.",
      };
    }

    if (
      new TextEncoder().encode(password).length > 72
    ) {
      return {
        ok: false,
        message:
          "Password cannot exceed 72 bytes.",
      };
    }

    if (
      payload.confirmPassword !== undefined &&
      payload.confirmPassword !== password
    ) {
      return {
        ok: false,
        message: "Passwords do not match.",
      };
    }

    requestInProgress.current = true;

    const currentVersion =
      ++requestVersion.current;

    setLoading(true);

    try {
      const result = await authService.register({
        name,
        email,
        password,
      });

      if (
        currentVersion !== requestVersion.current
      ) {
        return {
          ok: false,
          message:
            "Registration request was cancelled.",
        };
      }

      if (
        result?.success === false ||
        result?.ok === false
      ) {
        return {
          ok: false,
          message:
            result.message ||
            "Registration failed.",
        };
      }

      const accountCreated = Boolean(
        result?.success === true ||
        result?.ok === true ||
        result?.userId ||
        result?.id ||
        result?.user?.id ||
        result?.data?.userId ||
        result?.data?.id ||
        result?.data?.user?.id
      );

      if (!accountCreated) {
        return {
          ok: false,
          message:
            "Unable to confirm account creation. Try signing in before registering again.",
        };
      }

      // Do not automatically log in

      clearSession();

      setSession(null);

      return {
        ok: true,
        data: result,
        email,
        message:
          "Account created successfully. Please sign in.",
      };

    } catch (error) {
      return {
        ok: false,
        message: getErrorMessage(
          error,
          "Registration failed. Please try again."
        ),
      };

    } finally {
      requestInProgress.current = false;

      setLoading(false);
    }
  };

  // ======================================
  // CONTEXT VALUES
  // ======================================

  const value = {
    user,
    token,
    loading,
    isAuthenticated,
    login,
    register,
    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

// ========================================
// CUSTOM AUTH HOOK
// ========================================

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside AuthProvider."
    );
  }

  return context;
}

export default AuthProvider;
