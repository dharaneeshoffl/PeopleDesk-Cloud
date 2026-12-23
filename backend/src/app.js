
import "dotenv/config";

import express from "express";
import cors from "cors";
import helmet from "helmet";

import db from "./config/db.js";

// ==========================================
// IMPORT EC2 CONFIGURATION
// ==========================================

import { getEC2PublicIP } from "./config/ec2.js";

// ==========================================
// IMPORT ALL ROUTES
// ==========================================

import authRoutes from "./routes/auth.routes.js";

import employeeRoutes from "./routes/employees.routes.js";

import departmentRoutes from "./routes/departments.routes.js";

import attendanceRoutes from "./routes/attendance.routes.js";

import leaveRoutes from "./routes/leaves.routes.js";

// NEW PROFILE ROUTES

import profileRoutes from "./routes/profile.routes.js";

// ==========================================
// INITIALIZE EXPRESS
// ==========================================

const app = express();

const isProduction =
  process.env.NODE_ENV === "production";

const APP_VERSION = "peopledesk-profile-v18";

app.disable("x-powered-by");

// ==========================================
// SECURITY MIDDLEWARE
// ==========================================

app.use(
  helmet({
    crossOriginResourcePolicy: {
      policy: "cross-origin",
    },
  })
);

// ==========================================
// AUTOMATIC EC2 PUBLIC IP DETECTION
// ==========================================

let publicIP = null;

if (isProduction) {
  try {
    publicIP = await getEC2PublicIP();

    if (publicIP) {
      console.log("EC2 Public IP:", publicIP);
    }
  } catch (error) {
    console.warn(
      "EC2 IP detection failed:",
      error.message
    );
  }
}

// ==========================================
// NORMALIZE FRONTEND ORIGIN
// ==========================================

function normalizeOrigin(value) {
  try {
    const url = new URL(value.trim());

    if (
      url.protocol !== "http:" &&
      url.protocol !== "https:"
    ) {
      return null;
    }

    return url.origin;
  } catch {
    return null;
  }
}

// ==========================================
// ALLOWED FRONTEND ORIGINS
// ==========================================

const allowedOrigins = new Set();

// Local development

if (!isProduction) {
  allowedOrigins.add("http://localhost:5173");
  allowedOrigins.add("http://127.0.0.1:5173");
  allowedOrigins.add("http://localhost:3000");
  allowedOrigins.add("http://127.0.0.1:3000");
}

// Frontend URLs from .env

const configuredOrigins = (
  process.env.FRONTEND_URL || ""
)
  .split(",")
  .map(normalizeOrigin)
  .filter(Boolean);

configuredOrigins.forEach((origin) => {
  allowedOrigins.add(origin);
});

// Automatically allow current EC2 public IP

if (publicIP) {
  allowedOrigins.add(`http://${publicIP}`);
  allowedOrigins.add(`https://${publicIP}`);
}

if (isProduction && allowedOrigins.size === 0) {
  throw new Error(
    "No production frontend origin configured. Set FRONTEND_URL in .env."
  );
}

console.log("====================================");
console.log("PeopleDesk Backend");
console.log("Version:", APP_VERSION);
console.log("Environment:", process.env.NODE_ENV);
console.log("Allowed Origins:", [...allowedOrigins]);
console.log("====================================");

// ==========================================
// CORS CONFIGURATION
// ==========================================

const corsOptions = {
  origin: (origin, callback) => {
    // Allow server-to-server requests and curl

    if (!origin) {
      return callback(null, true);
    }

    const normalized = normalizeOrigin(origin);

    if (
      normalized &&
      allowedOrigins.has(normalized)
    ) {
      return callback(null, true);
    }

    console.warn("CORS blocked origin:", origin);

    const error = new Error(
      "This frontend origin is not allowed."
    );

    error.status = 403;
    error.code = "CORS_ORIGIN_DENIED";

    callback(error);
  },

  methods: [
    "GET",
    "POST",
    "PUT",
    "PATCH",
    "DELETE",
    "OPTIONS",
  ],

  allowedHeaders: [
    "Content-Type",
    "Authorization",
    "Accept",
  ],

  exposedHeaders: [
    "X-PeopleDesk-Version",
  ],

  credentials: true,

  optionsSuccessStatus: 204,

  maxAge: 600,
};

app.use(cors(corsOptions));

// ==========================================
// REQUEST BODY MIDDLEWARE
// ==========================================

app.use(
  express.json({
    limit: "1mb",
  })
);

app.use(
  express.urlencoded({
    extended: true,
    limit: "1mb",
  })
);

// ==========================================
// API RESPONSE HEADERS
// ==========================================

app.use("/api", (req, res, next) => {
  res.setHeader(
    "X-PeopleDesk-Version",
    APP_VERSION
  );

  res.setHeader(
    "Cache-Control",
    "no-store"
  );

  next();
});

// ==========================================
// ROOT ENDPOINT
// ==========================================

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "PeopleDesk Backend API is running",
    version: APP_VERSION,
  });
});

// ==========================================
// API INFORMATION
// ==========================================

app.get("/api", (req, res) => {
  res.json({
    success: true,
    message: "Welcome to PeopleDesk API",
    version: APP_VERSION,
  });
});

// ==========================================
// SERVER HEALTH CHECK
// ==========================================

app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    status: "ok",
    message: "PeopleDesk backend is healthy",
    version: APP_VERSION,
    timestamp: new Date().toISOString(),
  });
});

// ==========================================
// AMAZON RDS HEALTH CHECK
// ==========================================

app.get("/api/health/db", async (req, res) => {
  try {
    await db.query("SELECT 1");

    res.status(200).json({
      success: true,
      status: "connected",
      message: "Amazon RDS MariaDB connected successfully",
    });
  } catch (error) {
    console.error(
      "Database health check failed:",
      error.message
    );

    res.status(503).json({
      success: false,
      status: "unavailable",
      message: "Database connection failed",
    });
  }
});

// ==========================================
// AUTHENTICATION ROUTES
// ==========================================

app.use("/api/auth", authRoutes);

// ==========================================
// EMPLOYEE ROUTES
// ==========================================

app.use("/api/employees", employeeRoutes);

// ==========================================
// DEPARTMENT ROUTES
// ==========================================

app.use("/api/departments", departmentRoutes);

// ==========================================
// ATTENDANCE ROUTES
// ==========================================

app.use("/api/attendance", attendanceRoutes);

// ==========================================
// LEAVE REQUEST ROUTES
// ==========================================

app.use("/api/leaves", leaveRoutes);

// ==========================================
// NEW USER PROFILE ROUTES
// ==========================================

// GET    /api/profile/me
// PUT    /api/profile/me
// POST   /api/profile/me/image
// DELETE /api/profile/me/image

app.use("/api/profile", profileRoutes);

// ==========================================
// 404 NOT FOUND HANDLER
// ==========================================

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.path}`,
  });
});

// ==========================================
// GLOBAL ERROR HANDLER
// ==========================================

app.use((error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  // CORS error

  if (error.code === "CORS_ORIGIN_DENIED") {
    return res.status(403).json({
      success: false,
      message: "Frontend origin is not allowed.",
      code: "CORS_ORIGIN_DENIED",
    });
  }

  // Invalid JSON

  if (error.type === "entity.parse.failed") {
    return res.status(400).json({
      success: false,
      message: "Invalid JSON request body.",
    });
  }

  // Request body too large

  if (
    error.type === "entity.too.large" ||
    error.code === "LIMIT_FILE_SIZE"
  ) {
    return res.status(413).json({
      success: false,
      message: "Request or uploaded file is too large.",
    });
  }

  // Duplicate database entry

  if (error.code === "ER_DUP_ENTRY") {
    return res.status(409).json({
      success: false,
      message: "This record already exists.",
    });
  }

  // JWT errors

  if (error.name === "TokenExpiredError") {
    return res.status(401).json({
      success: false,
      message: "Session expired. Please sign in again.",
    });
  }

  if (error.name === "JsonWebTokenError") {
    return res.status(401).json({
      success: false,
      message: "Invalid authentication token.",
    });
  }

  // General errors

  const requestedStatus = Number(
    error.statusCode || error.status || 500
  );

  const status =
    Number.isInteger(requestedStatus) &&
    requestedStatus >= 400 &&
    requestedStatus <= 599
      ? requestedStatus
      : 500;

  console.error("PeopleDesk API Error:", {
    method: req.method,
    path: req.path,
    status,
    message: error.message,
  });

  res.status(status).json({
    success: false,

    message:
      status >= 500 && isProduction
        ? "Internal server error. Please try again."
        : error.message || "Something went wrong.",

    ...(!isProduction && {
      stack: error.stack,
    }),
  });
});

// ==========================================
// EXPORT EXPRESS APPLICATION
// ==========================================

export default app;
