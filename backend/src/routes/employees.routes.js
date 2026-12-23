
import { Router } from "express";

import db from "../config/db.js";

import { authenticate } from "../middleware/auth.middleware.js";

import { uploadEmployeeMiddleware } from "../middleware/upload.js";

import {
  uploadEmployeeImage,
  getEmployeeImageUrl,
  deleteEmployeeImage,
} from "../config/s3.js";

import { sendNotification } from "../services/sns.service.js";

const r = Router();

// ========================================
// AUTHENTICATION
// ========================================

r.use(authenticate);

// ========================================
// VALIDATE EMPLOYEE ID
// ========================================

r.param("id", (req, res, next, id) => {
  if (!/^[1-9]\d*$/.test(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid employee ID.",
    });
  }

  next();
});

// ========================================
// ALLOWED EMPLOYEE STATUS
// ========================================

const allowedStatuses = [
  "Active",
  "Inactive",
  "On Leave",
];

// ========================================
// NORMALIZE EMPLOYEE DATA
// ========================================

function normalizeEmployee(body = {}) {
  return {
    name: String(body.name ?? "").trim(),

    email: String(body.email ?? "")
      .trim()
      .toLowerCase(),

    role: String(body.role ?? "").trim(),

    department: String(
      body.department ?? ""
    ).trim(),

    phone: String(body.phone ?? "").trim(),

    status: String(
      body.status ?? "Active"
    ).trim(),
  };
}

// ========================================
// EMPLOYEE VALIDATION
// ========================================

function validateEmployee(data) {
  if (!data.name) {
    return "Employee name is required.";
  }

  if (data.name.length > 120) {
    return "Employee name is too long.";
  }

  if (!data.email) {
    return "Email address is required.";
  }

  if (
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
      data.email
    )
  ) {
    return "Please enter a valid email address.";
  }

  if (data.email.length > 190) {
    return "Email address is too long.";
  }

  if (!data.role) {
    return "Employee role is required.";
  }

  if (data.role.length > 120) {
    return "Employee role is too long.";
  }

  if (!data.department) {
    return "Please select a department.";
  }

  if (data.department.length > 120) {
    return "Department name is too long.";
  }

  if (data.phone.length > 40) {
    return "Phone number is too long.";
  }

  if (!allowedStatuses.includes(data.status)) {
    return "Invalid employee status.";
  }

  return null;
}

// ========================================
// CHECK DEPARTMENT EXISTS
// ========================================

async function findDepartment(name) {
  const [departments] = await db.execute(
    `SELECT id, name
     FROM departments
     WHERE LOWER(TRIM(name)) =
           LOWER(TRIM(?))
     LIMIT 1`,
    [name]
  );

  return departments[0] || null;
}

// ========================================
// FORMAT EMPLOYEE IMAGE URL
// ========================================

async function formatEmployee(employee) {
  if (!employee) return null;

  let imageUrl = null;

  if (employee.image_key) {
    try {
      imageUrl = await getEmployeeImageUrl(
        employee.image_key
      );
    } catch (error) {
      console.error(
        "S3 signed URL generation failed:",
        error.message
      );
    }
  }

  return {
    ...employee,
    image_url: imageUrl,
  };
}

// ========================================
// SAFE SNS NOTIFICATION
// ========================================

async function notify(subject, message) {
  try {
    await sendNotification(subject, message);
  } catch (error) {
    console.error(
      "SNS notification failed:",
      error.message
    );
  }
}

// ========================================
// SAFE S3 IMAGE DELETE
// ========================================

async function removeImage(key) {
  if (!key) return;

  try {
    await deleteEmployeeImage(key);

    console.log("Employee S3 image removed");
  } catch (error) {
    console.error(
      "S3 image deletion failed:",
      error.message
    );
  }
}

// ========================================
// GET ALL EMPLOYEES
// GET /api/employees
// ========================================

r.get("/", async (req, res, next) => {
  try {
    const [employees] = await db.execute(`
      SELECT
        id,
        name,
        email,
        role,
        department,
        phone,
        status,
        image_key,
        created_at
      FROM employees
      ORDER BY id DESC
    `);

    const result = await Promise.all(
      employees.map(formatEmployee)
    );

    return res.status(200).json(result);
  } catch (error) {
    console.error(
      "Get employees error:",
      error.message
    );

    next(error);
  }
});

// ========================================
// GET SINGLE EMPLOYEE
// GET /api/employees/:id
// ========================================

r.get("/:id", async (req, res, next) => {
  try {
    const { id } = req.params;

    const [employees] = await db.execute(
      "SELECT * FROM employees WHERE id = ?",
      [id]
    );

    if (!employees.length) {
      return res.status(404).json({
        success: false,
        message: "Employee not found.",
      });
    }

    const employee = await formatEmployee(
      employees[0]
    );

    return res.status(200).json(employee);
  } catch (error) {
    next(error);
  }
});

// ========================================
// CREATE EMPLOYEE
// POST /api/employees
// ========================================

r.post(
  "/",
  uploadEmployeeMiddleware,
  async (req, res, next) => {
    let imageKey = null;
    let saved = false;

    try {
      const data = normalizeEmployee(req.body);

      const validationError =
        validateEmployee(data);

      if (validationError) {
        return res.status(400).json({
          success: false,
          message: validationError,
        });
      }

      // Check department exists

      const department = await findDepartment(
        data.department
      );

      if (!department) {
        return res.status(400).json({
          success: false,
          message:
            "Selected department does not exist.",
        });
      }

      data.department = department.name;

      // Check duplicate employee email

      const [existing] = await db.execute(
        `SELECT id
         FROM employees
         WHERE email = ?
         LIMIT 1`,
        [data.email]
      );

      if (existing.length) {
        return res.status(409).json({
          success: false,
          message:
            "An employee with this email already exists.",
        });
      }

      // Upload employee image to Amazon S3

      if (req.file) {
        imageKey = await uploadEmployeeImage(
          req.file
        );
      }

      // Insert employee into Amazon RDS

      const [result] = await db.execute(
        `INSERT INTO employees
        (
          name,
          email,
          role,
          department,
          phone,
          status,
          image_key
        )
        VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          data.name,
          data.email,
          data.role,
          data.department,
          data.phone || null,
          data.status,
          imageKey,
        ]
      );

      saved = true;

      // Get newly created employee

      const [employees] = await db.execute(
        "SELECT * FROM employees WHERE id = ?",
        [result.insertId]
      );

      const employee = await formatEmployee(
        employees[0]
      );

      // Send SNS notification

      await notify(
        "PeopleDesk - New Employee",
        `Employee ID ${result.insertId} has been added to PeopleDesk.`
      );

      console.log(
        `Employee ${result.insertId} created successfully`
      );

      return res.status(201).json(employee);
    } catch (error) {
      // Remove uploaded image if insert failed

      if (imageKey && !saved) {
        await removeImage(imageKey);
      }

      if (error.code === "ER_DUP_ENTRY") {
        return res.status(409).json({
          success: false,
          message:
            "An employee with this email already exists.",
        });
      }

      console.error(
        "Create employee error:",
        error.message
      );

      next(error);
    }
  }
);

// ========================================
// UPDATE EMPLOYEE
// PUT /api/employees/:id
// ========================================

r.put(
  "/:id",
  uploadEmployeeMiddleware,
  async (req, res, next) => {
    let newImageKey = null;
    let saved = false;

    try {
      const { id } = req.params;

      // Check employee exists

      const [existing] = await db.execute(
        "SELECT * FROM employees WHERE id = ?",
        [id]
      );

      if (!existing.length) {
        return res.status(404).json({
          success: false,
          message: "Employee not found.",
        });
      }

      const oldEmployee = existing[0];

      // Merge existing and updated data

      const data = normalizeEmployee({
        ...oldEmployee,
        ...req.body,
      });

      const validationError =
        validateEmployee(data);

      if (validationError) {
        return res.status(400).json({
          success: false,
          message: validationError,
        });
      }

      // Validate department

      const department = await findDepartment(
        data.department
      );

      if (!department) {
        return res.status(400).json({
          success: false,
          message:
            "Selected department does not exist.",
        });
      }

      data.department = department.name;

      // Check duplicate email

      const [duplicate] = await db.execute(
        `SELECT id
         FROM employees
         WHERE email = ?
         AND id <> ?
         LIMIT 1`,
        [data.email, id]
      );

      if (duplicate.length) {
        return res.status(409).json({
          success: false,
          message:
            "Another employee already uses this email.",
        });
      }

      // Retain existing image

      let imageKey = oldEmployee.image_key;

      // Upload new image if provided

      if (req.file) {
        newImageKey = await uploadEmployeeImage(
          req.file
        );

        imageKey = newImageKey;
      }

      // Update employee in Amazon RDS

      const [result] = await db.execute(
        `UPDATE employees
         SET
           name = ?,
           email = ?,
           role = ?,
           department = ?,
           phone = ?,
           status = ?,
           image_key = ?
         WHERE id = ?`,
        [
          data.name,
          data.email,
          data.role,
          data.department,
          data.phone || null,
          data.status,
          imageKey,
          id,
        ]
      );

      if (!result.affectedRows) {
        if (newImageKey) {
          await removeImage(newImageKey);
        }

        return res.status(404).json({
          success: false,
          message: "Employee not found.",
        });
      }

      saved = true;

      // Remove old image after successful update

      if (
        newImageKey &&
        oldEmployee.image_key &&
        oldEmployee.image_key !== newImageKey
      ) {
        await removeImage(
          oldEmployee.image_key
        );
      }

      // Get updated employee

      const [employees] = await db.execute(
        "SELECT * FROM employees WHERE id = ?",
        [id]
      );

      const employee = await formatEmployee(
        employees[0]
      );

      // Send SNS notification

      await notify(
        "PeopleDesk - Employee Updated",
        `Employee ID ${id} has been updated.`
      );

      console.log(
        `Employee ${id} updated successfully`
      );

      return res.status(200).json(employee);
    } catch (error) {
      // Remove new image if update failed

      if (newImageKey && !saved) {
        await removeImage(newImageKey);
      }

      if (error.code === "ER_DUP_ENTRY") {
        return res.status(409).json({
          success: false,
          message:
            "Another employee already uses this email.",
        });
      }

      console.error(
        "Update employee error:",
        error.message
      );

      next(error);
    }
  }
);

// ========================================
// PERMANENT DELETE EMPLOYEE
// DELETE /api/employees/:id
// ========================================

r.delete("/:id", async (req, res, next) => {
  let connection;
  let transactionStarted = false;

  let employee;
  let deletedRecords;

  try {
    const { id } = req.params;

    // Get database connection

    connection = await db.getConnection();

    // Start transaction

    await connection.beginTransaction();

    transactionStarted = true;

    // Find employee and lock record

    const [employees] = await connection.execute(
      `SELECT *
       FROM employees
       WHERE id = ?
       FOR UPDATE`,
      [id]
    );

    if (!employees.length) {
      await connection.rollback();

      transactionStarted = false;

      return res.status(404).json({
        success: false,
        message: "Employee not found.",
      });
    }

    employee = employees[0];

    // ====================================
    // DELETE EMPLOYEE ATTENDANCE RECORDS
    // ====================================

    const [attendanceResult] =
      await connection.execute(
        `DELETE FROM attendance
         WHERE employee_id = ?`,
        [id]
      );

    // ====================================
    // DELETE EMPLOYEE LEAVE RECORDS
    // ====================================

    const [leaveResult] =
      await connection.execute(
        `DELETE FROM leaves
         WHERE employee_id = ?`,
        [id]
      );

    // ====================================
    // DELETE EMPLOYEE RECORD
    // ====================================

    const [employeeResult] =
      await connection.execute(
        `DELETE FROM employees
         WHERE id = ?`,
        [id]
      );

    if (!employeeResult.affectedRows) {
      await connection.rollback();

      transactionStarted = false;

      return res.status(404).json({
        success: false,
        message: "Employee not found.",
      });
    }

    deletedRecords = {
      employee: employeeResult.affectedRows,
      attendance: attendanceResult.affectedRows,
      leaves: leaveResult.affectedRows,
    };

    // Commit database changes

    await connection.commit();

    transactionStarted = false;

  } catch (error) {
    // Rollback if any database operation fails

    if (connection && transactionStarted) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error(
          "Transaction rollback failed:",
          rollbackError.message
        );
      }
    }

    console.error(
      "Delete employee error:",
      error.message
    );

    return next(error);
  } finally {
    // Release database connection

    if (connection) {
      connection.release();
    }
  }

  // ======================================
  // DELETE IMAGE FROM AMAZON S3
  // ======================================

  if (employee.image_key) {
    await removeImage(employee.image_key);
  }

  // ======================================
  // SEND AMAZON SNS NOTIFICATION
  // ======================================

  await notify(
    "PeopleDesk - Employee Removed",
    `Employee ID ${req.params.id} has been permanently removed from PeopleDesk.`
  );

  console.log(
    `Employee ${req.params.id} deleted successfully`
  );

  console.log(
    "Deleted records:",
    deletedRecords
  );

  // ======================================
  // SUCCESS RESPONSE
  // ======================================

  return res.status(200).json({
    success: true,
    message: "Employee deleted successfully.",
    deletedRecords,
  });
});

// ========================================
// EXPORT ROUTER
// ========================================

console.log(
  "PeopleDesk employee routes loaded successfully"
);

export default r;
