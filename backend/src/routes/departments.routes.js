
import { Router } from "express";

import db from "../config/db.js";

import { authenticate } from "../middleware/auth.middleware.js";

const r = Router();

// ========================================
// AUTHENTICATION
// ========================================

r.use(authenticate);

// ========================================
// VALIDATE DEPARTMENT ID
// ========================================

r.param("id", (req, res, next, id) => {
  if (!/^[1-9]\d*$/.test(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid department ID.",
    });
  }

  next();
});

// ========================================
// NORMALIZE DEPARTMENT DATA
// ========================================

function normalizeDepartment(body = {}) {
  return {
    name: String(body.name ?? "").trim(),
    description: String(body.description ?? "").trim(),
    manager: String(body.manager ?? "").trim(),
  };
}

// ========================================
// VALIDATE DEPARTMENT DATA
// ========================================

function validateDepartment(data) {
  if (data.name.length < 2 || data.name.length > 100) {
    return "Department name must contain 2 to 100 characters.";
  }

  if (data.description.length > 500) {
    return "Description cannot exceed 500 characters.";
  }

  if (data.manager.length > 100) {
    return "Manager name cannot exceed 100 characters.";
  }

  return null;
}

// ========================================
// GET ALL DEPARTMENTS
// GET /api/departments
// ========================================

r.get("/", async (req, res, next) => {
  try {
    const [departments] = await db.execute(`
      SELECT
        id,
        name,
        description,
        manager,
        created_at
      FROM departments
      ORDER BY id DESC
    `);

    return res.status(200).json(departments);
  } catch (error) {
    next(error);
  }
});

// ========================================
// GET SINGLE DEPARTMENT
// GET /api/departments/:id
// ========================================

r.get("/:id", async (req, res, next) => {
  try {
    const { id } = req.params;

    const [departments] = await db.execute(
      "SELECT * FROM departments WHERE id = ?",
      [id]
    );

    if (!departments.length) {
      return res.status(404).json({
        success: false,
        message: "Department not found.",
      });
    }

    return res.status(200).json(departments[0]);
  } catch (error) {
    next(error);
  }
});

// ========================================
// CREATE DEPARTMENT
// POST /api/departments
// ========================================

r.post("/", async (req, res, next) => {
  try {
    const data = normalizeDepartment(req.body);

    const validationError = validateDepartment(data);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    // Check duplicate department name

    const [existing] = await db.execute(
      `SELECT id FROM departments
       WHERE LOWER(TRIM(name)) = LOWER(TRIM(?))
       LIMIT 1`,
      [data.name]
    );

    if (existing.length) {
      return res.status(409).json({
        success: false,
        message: "Department name already exists.",
      });
    }

    // Insert department

    const [result] = await db.execute(
      `INSERT INTO departments
       (name, description, manager)
       VALUES (?, ?, ?)`,
      [
        data.name,
        data.description,
        data.manager,
      ]
    );

    const [departments] = await db.execute(
      "SELECT * FROM departments WHERE id = ?",
      [result.insertId]
    );

    return res.status(201).json({
      success: true,
      message: "Department created successfully.",
      data: departments[0],
    });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        success: false,
        message: "Department name already exists.",
      });
    }

    next(error);
  }
});

// ========================================
// UPDATE DEPARTMENT
// PUT /api/departments/:id
// ========================================

r.put("/:id", async (req, res, next) => {
  let connection;

  try {
    const { id } = req.params;

    const data = normalizeDepartment(req.body);

    const validationError = validateDepartment(data);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    // Start database transaction

    connection = await db.getConnection();

    await connection.beginTransaction();

    // Find existing department

    const [existing] = await connection.execute(
      `SELECT *
       FROM departments
       WHERE id = ?
       FOR UPDATE`,
      [id]
    );

    if (!existing.length) {
      await connection.rollback();

      return res.status(404).json({
        success: false,
        message: "Department not found.",
      });
    }

    const oldDepartmentName = existing[0].name;

    // Check duplicate name excluding current department

    const [duplicate] = await connection.execute(
      `SELECT id
       FROM departments
       WHERE LOWER(TRIM(name)) = LOWER(TRIM(?))
       AND id <> ?
       LIMIT 1`,
      [data.name, id]
    );

    if (duplicate.length) {
      await connection.rollback();

      return res.status(409).json({
        success: false,
        message: "Another department already uses this name.",
      });
    }

    // Update department information

    await connection.execute(
      `UPDATE departments
       SET name = ?,
           description = ?,
           manager = ?
       WHERE id = ?`,
      [
        data.name,
        data.description,
        data.manager,
        id,
      ]
    );

    // Update employee department names
    // when the department name changes

    let updatedEmployees = 0;

    if (oldDepartmentName !== data.name) {
      const [employeeResult] = await connection.execute(
        `UPDATE employees
         SET department = ?
         WHERE LOWER(TRIM(department)) = LOWER(TRIM(?))`,
        [
          data.name,
          oldDepartmentName,
        ]
      );

      updatedEmployees = employeeResult.affectedRows;
    }

    // Get updated department

    const [updated] = await connection.execute(
      "SELECT * FROM departments WHERE id = ?",
      [id]
    );

    await connection.commit();

    console.log(`Department ${id} updated successfully`);

    return res.status(200).json({
      success: true,
      message: "Department updated successfully.",
      data: updated[0],
      updatedEmployees,
    });
  } catch (error) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error(
          "Rollback failed:",
          rollbackError.message
        );
      }
    }

    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        success: false,
        message: "Department name already exists.",
      });
    }

    console.error(
      "Department update error:",
      error.message
    );

    next(error);
  } finally {
    if (connection) {
      connection.release();
    }
  }
});

// ========================================
// DELETE DEPARTMENT
// DELETE /api/departments/:id
// ========================================

r.delete("/:id", async (req, res, next) => {
  try {
    const { id } = req.params;

    // Find department

    const [departments] = await db.execute(
      "SELECT * FROM departments WHERE id = ?",
      [id]
    );

    if (!departments.length) {
      return res.status(404).json({
        success: false,
        message: "Department not found.",
      });
    }

    const department = departments[0];

    // Check assigned employees

    const [employees] = await db.execute(
      `SELECT COUNT(*) AS total
       FROM employees
       WHERE LOWER(TRIM(department)) = LOWER(TRIM(?))`,
      [department.name]
    );

    const employeeCount = Number(employees[0].total);

    if (employeeCount > 0) {
      return res.status(409).json({
        success: false,
        message:
          "Cannot delete department with assigned employees. Reassign employees first.",
        employeeCount,
      });
    }

    // Delete only when no employees are assigned

    const [result] = await db.execute(
      `DELETE FROM departments
       WHERE id = ?
       AND NOT EXISTS (
         SELECT 1 FROM employees
         WHERE LOWER(TRIM(department)) =
               LOWER(TRIM(departments.name))
       )`,
      [id]
    );

    if (!result.affectedRows) {
      return res.status(409).json({
        success: false,
        message: "Department changed. Refresh and try again.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Department deleted successfully.",
    });
  } catch (error) {
    next(error);
  }
});

// ========================================
// EXPORT ROUTER
// ========================================

console.log("PeopleDesk department routes loaded");

export default r;
