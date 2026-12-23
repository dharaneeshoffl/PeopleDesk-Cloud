
import axios from "axios";

const TOKEN_KEY = "peopledesk_token";
const USER_KEY = "peopledesk_user";

// ========================================
// API CONFIGURATION
// ========================================

export const API_URL =
  import.meta.env.VITE_API_URL ||
  (
    import.meta.env.DEV
      ? "http://localhost:5000/api"
      : "/api"
  );

const api = axios.create({
  baseURL: API_URL,
  timeout: 30000,
  headers: {
    Accept: "application/json",
  },
});

// ========================================
// AUTH ENDPOINT CHECK
// ========================================

function isAuthEndpoint(url = "") {
  return /\/auth\/(login|register)(?:[/?#]|$)/.test(
    url
  );
}

// ========================================
// REQUEST INTERCEPTOR
// ========================================

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(
      TOKEN_KEY
    );

    const authRequest = isAuthEndpoint(
      config.url
    );

    // Login requests must not contain old JWT.

    if (token && !authRequest) {
      config.headers.set(
        "Authorization",
        `Bearer ${token}`
      );
    } else {
      config.headers.delete("Authorization");
    }

    // Shorter timeout for authentication.

    if (authRequest) {
      config.timeout = 15000;
    }

    // Support employee image uploads.

    if (
      typeof FormData !== "undefined" &&
      config.data instanceof FormData
    ) {
      config.headers.delete("Content-Type");
    } else if (
      config.data &&
      typeof config.data === "object"
    ) {
      config.headers.set(
        "Content-Type",
        "application/json"
      );
    }

    return config;
  },

  (error) => Promise.reject(error)
);

// ========================================
// RESPONSE INTERCEPTOR
// ========================================

api.interceptors.response.use(
  (response) => response,

  (error) => {
    const status = error?.response?.status;

    const url = error?.config?.url || "";

    // Wrong password must return to AuthContext.
    // Do not reload or redirect the login page.

    if (isAuthEndpoint(url)) {
      return Promise.reject(error);
    }

    // Handle expired JWT on protected APIs.

    if (status === 401) {
      const currentToken =
        localStorage.getItem(TOKEN_KEY);

      const requestToken =
        error.config?.headers?.get?.(
          "Authorization"
        );

      if (
        currentToken &&
        requestToken === `Bearer ${currentToken}`
      ) {
        localStorage.removeItem(TOKEN_KEY);

        localStorage.removeItem(USER_KEY);

        window.dispatchEvent(
          new Event("peopledesk:unauthorized")
        );
      }
    }

    return Promise.reject(error);
  }
);

export { api };

export default api;
