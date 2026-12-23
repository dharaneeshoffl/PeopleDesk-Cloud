
// ========================================
// ROUTE NOT FOUND
// ========================================

export function notFound(req, res) {
  return res.status(404).json({
    success: false,
    code: "ROUTE_NOT_FOUND",
    message: `Route not found: ${req.method} ${req.path}`,
  });
}

// ========================================
// GLOBAL ERROR HANDLER
// ========================================

export function errorHandler(err, _req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  // Safe error logging
  console.error("Backend error:", {
    code: err.code,
    errno: err.errno,
    status: err.status,
    sqlState: err.sqlState,
  });

  // Duplicate database record
  if (err.code === "ER_DUP_ENTRY") {
    return res.status(409).json({
      success: false,
      code: "DUPLICATE_VALUE",
      message: "A conflicting record already exists.",
    });
  }

  // Database authentication error
  if (err.code === "ER_ACCESS_DENIED_ERROR") {
    return res.status(503).json({
      success: false,
      code: "DATABASE_AUTH_ERROR",
      message: "Database connection unavailable.",
    });
  }

  // Database connection error
  if (
    err.code === "ECONNREFUSED" ||
    err.code === "ETIMEDOUT" ||
    err.code === "PROTOCOL_CONNECTION_LOST"
  ) {
    return res.status(503).json({
      success: false,
      code: "DATABASE_CONNECTION_ERROR",
      message: "Database is temporarily unavailable.",
    });
  }

  // Foreign key constraint
  if (
    err.code === "ER_NO_REFERENCED_ROW_2" ||
    err.code === "ER_ROW_IS_REFERENCED_2"
  ) {
    return res.status(409).json({
      success: false,
      code: "FOREIGN_KEY_ERROR",
      message: "The operation conflicts with a related record.",
    });
  }

  // Invalid JWT
  if (err.name === "JsonWebTokenError") {
    return res.status(401).json({
      success: false,
      code: "INVALID_TOKEN",
      message: "Invalid authentication token.",
    });
  }

  // Expired JWT
  if (err.name === "TokenExpiredError") {
    return res.status(401).json({
      success: false,
      code: "TOKEN_EXPIRED",
      message: "Session expired. Please sign in again.",
    });
  }

  // General error
  const requestedStatus = Number(
    err.status || err.statusCode || 500
  );

  const status =
    Number.isInteger(requestedStatus) &&
    requestedStatus >= 400 &&
    requestedStatus <= 599
      ? requestedStatus
      : 500;

  return res.status(status).json({
    success: false,
    code: "REQUEST_ERROR",
    message:
      status >= 500
        ? "Internal server error."
        : err.message || "Request failed.",
  });
}
