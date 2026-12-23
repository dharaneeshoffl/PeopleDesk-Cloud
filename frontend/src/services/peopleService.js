
import api from "./api";

// ========================================
// RESPONSE HANDLER
// ========================================

function responseData(response) {
  const data = response.data;

  if (
    data?.success === false ||
    data?.ok === false
  ) {
    const error = new Error(
      data.message || "Request failed."
    );

    error.response = response;

    throw error;
  }

  return data;
}

// ========================================
// LIST RESPONSE HANDLER
// ========================================

function listFrom(response, keys = []) {
  const data = responseData(response);

  if (Array.isArray(data)) {
    return data;
  }

  if (Array.isArray(data?.data)) {
    return data.data;
  }

  if (Array.isArray(data?.results)) {
    return data.results;
  }

  if (Array.isArray(data?.items)) {
    return data.items;
  }

  for (const key of keys) {
    if (Array.isArray(data?.[key])) {
      return data[key];
    }

    if (Array.isArray(data?.data?.[key])) {
      return data.data[key];
    }
  }

  throw new Error(
    "Invalid list response from server."
  );
}

// ========================================
// ID VALIDATION
// ========================================

function validateId(id) {
  if (
    id === undefined ||
    id === null ||
    String(id).trim() === ""
  ) {
    throw new Error("Record ID is required.");
  }

  return encodeURIComponent(String(id));
}

// ========================================
// PAYLOAD VALIDATION
// ========================================

function validatePayload(payload) {
  if (
    !payload ||
    typeof payload !== "object" ||
    Array.isArray(payload)
  ) {
    throw new Error("Invalid request data.");
  }

  return payload;
}

// ========================================
// REQUEST CONFIGURATION
// ========================================

function requestConfig(payload) {
  if (
    typeof FormData !== "undefined" &&
    payload instanceof FormData
  ) {
    return {
      headers: {
        "Content-Type": undefined,
      },
    };
  }

  return {
    headers: {
      "Content-Type": "application/json",
    },
  };
}

// ========================================
// AUTHENTICATION SERVICE
// ========================================

export const authService = {
  // LOGIN

  async login(payload) {
    validatePayload(payload);

    const response = await api.post(
      "/auth/login",
      {
        email: String(payload.email || "")
          .trim()
          .toLowerCase(),

        password: payload.password || "",
      },
      {
        timeout: 15000,
      }
    );

    return responseData(response);
  },

  // REGISTER

  async register(payload) {
    validatePayload(payload);

    const response = await api.post(
      "/auth/register",
      {
        name: String(payload.name || "").trim(),

        email: String(payload.email || "")
          .trim()
          .toLowerCase(),

        password: payload.password || "",
      },
      {
        timeout: 15000,
      }
    );

    return responseData(response);
  },
};

// ========================================
// EMPLOYEE SERVICE
// ========================================

export const employeeService = {
  // GET ALL EMPLOYEES

  async list(params = {}) {
    const response = await api.get(
      "/employees",
      { params }
    );

    return listFrom(response, [
      "employees",
      "records",
    ]);
  },

  // GET SINGLE EMPLOYEE

  async getById(id) {
    const response = await api.get(
      `/employees/${validateId(id)}`
    );

    return responseData(response);
  },

  // CREATE EMPLOYEE

  async create(payload) {
    validatePayload(payload);

    const response = await api.post(
      "/employees",
      payload,
      requestConfig(payload)
    );

    return responseData(response);
  },

  // UPDATE EMPLOYEE

  async update(id, payload) {
    validatePayload(payload);

    const response = await api.put(
      `/employees/${validateId(id)}`,
      payload,
      requestConfig(payload)
    );

    return responseData(response);
  },

  // DELETE EMPLOYEE

  async remove(id) {
    const response = await api.delete(
      `/employees/${validateId(id)}`
    );

    return responseData(response);
  },
};

// ========================================
// DEPARTMENT SERVICE
// ========================================

export const departmentService = {
  // GET ALL DEPARTMENTS

  async list(params = {}) {
    const response = await api.get(
      "/departments",
      { params }
    );

    return listFrom(response, [
      "departments",
      "records",
    ]);
  },

  // GET SINGLE DEPARTMENT

  async getById(id) {
    const response = await api.get(
      `/departments/${validateId(id)}`
    );

    return responseData(response);
  },

  // CREATE DEPARTMENT

  async create(payload) {
    validatePayload(payload);

    const response = await api.post(
      "/departments",
      payload
    );

    return responseData(response);
  },

  // UPDATE DEPARTMENT

  async update(id, payload) {
    validatePayload(payload);

    const response = await api.put(
      `/departments/${validateId(id)}`,
      payload
    );

    return responseData(response);
  },

  // DELETE DEPARTMENT

  async remove(id) {
    const response = await api.delete(
      `/departments/${validateId(id)}`
    );

    return responseData(response);
  },
};

// ========================================
// ATTENDANCE SERVICE
// ========================================

export const attendanceService = {
  // GET ATTENDANCE RECORDS

  async list(params = {}) {
    const response = await api.get(
      "/attendance",
      { params }
    );

    return listFrom(response, [
      "attendance",
      "records",
    ]);
  },

  // CREATE ATTENDANCE

  async create(payload) {
    validatePayload(payload);

    const response = await api.post(
      "/attendance",
      payload
    );

    return responseData(response);
  },
};

// ========================================
// LEAVE SERVICE
// ========================================

export const leaveService = {
  // GET ALL LEAVE REQUESTS

  async list(params = {}) {
    const response = await api.get(
      "/leaves",
      { params }
    );

    return listFrom(response, [
      "leaves",
      "requests",
      "records",
    ]);
  },

  // CREATE LEAVE REQUEST

  async create(payload) {
    validatePayload(payload);

    const response = await api.post(
      "/leaves",
      payload
    );

    return responseData(response);
  },

  // APPROVE / REJECT LEAVE REQUEST

  async updateStatus(id, status) {
    const nextStatus =
      typeof status === "object"
        ? status?.status
        : status;

    const allowedStatuses = [
      "Pending",
      "Approved",
      "Rejected",
    ];

    if (!allowedStatuses.includes(nextStatus)) {
      throw new Error("Invalid leave status.");
    }

    const response = await api.patch(
      `/leaves/${validateId(id)}/status`,
      {
        status: nextStatus,
      }
    );

    return responseData(response);
  },
};

// Compatibility with existing imports

export const leavesService = leaveService;

// ========================================
// DEFAULT EXPORT
// ========================================

export default {
  authService,
  employeeService,
  departmentService,
  attendanceService,
  leaveService,
  leavesService,
};
