
import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import db from "../config/db.js";

const router = Router();

// ========================================
// REGISTER / SIGNUP
// ========================================

router.post("/register", async (req, res, next) => {
  try {
    const { name, email, password } = req.body || {};

    // Required fields
    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      !name.trim() ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: "Name, email and password are required.",
      });
    }

    // Normalize input
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    // Name validation
    if (cleanName.length < 3 || cleanName.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Name must contain 3 to 100 characters.",
      });
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (
      !emailRegex.test(cleanEmail) ||
      cleanEmail.length > 190
    ) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address.",
      });
    }

    // Password validation
    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters.",
      });
    }

    if (
      !/[A-Z]/.test(password) ||
      !/[a-z]/.test(password) ||
      !/[0-9]/.test(password) ||
      !/[^A-Za-z0-9\s]/.test(password)
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Password must contain uppercase, lowercase, number and special characters.",
      });
    }

    if (Buffer.byteLength(password, "utf8") > 72) {
      return res.status(400).json({
        success: false,
        message: "Password cannot exceed 72 bytes.",
      });
    }

    // ========================================
    // CHECK EXISTING EMAIL
    // ========================================

    const [existingUsers] = await db.execute(
      "SELECT id FROM users WHERE email = ? LIMIT 1",
      [cleanEmail]
    );

    if (existingUsers.length > 0) {
      return res.status(409).json({
        success: false,
        code: "EMAIL_ALREADY_EXISTS",
        message: "This email is already registered. Please sign in.",
      });
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 12);

    // Public registration must not grant admin access
    const role = "user";

    // Insert into Amazon RDS MariaDB
    const [result] = await db.execute(
      `INSERT INTO users
       (name, email, password_hash, role)
       VALUES (?, ?, ?, ?)`,
      [cleanName, cleanEmail, passwordHash, role]
    );

    console.log("New account created:", result.insertId);

    // Correct response for AuthContext.jsx
    return res.status(201).json({
      success: true,
      message: "Account created successfully. Please sign in.",
      userId: result.insertId,
      user: {
        id: result.insertId,
        name: cleanName,
        email: cleanEmail,
        role,
      },
    });

  } catch (error) {
    // Handle simultaneous duplicate registrations
    if (error.code === "ER_DUP_ENTRY") {
      const constraint = error.sqlMessage?.match(
        /for key ['"`]([^'"`]+)['"`]/i
      )?.[1];

      console.error("Registration duplicate:", {
        code: error.code,
        constraint,
      });

      if (
        constraint === "email" ||
        constraint?.endsWith(".email")
      ) {
        return res.status(409).json({
          success: false,
          code: "EMAIL_ALREADY_EXISTS",
          message: "This email is already registered. Please sign in.",
        });
      }

      return res.status(409).json({
        success: false,
        code: "DUPLICATE_VALUE",
        message: "A conflicting database record already exists.",
      });
    }

    next(error);
  }
});

// ========================================
// LOGIN / SIGN IN
// ========================================

router.post("/login", async (req, res, next) => {
  try {
    const { email, password } = req.body || {};

    // Required fields
    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
    }

    const cleanEmail = email.trim().toLowerCase();

    // Find registered user
    const [rows] = await db.execute(
      `SELECT id, name, email, password_hash, role
       FROM users
       WHERE email = ?
       LIMIT 1`,
      [cleanEmail]
    );

    const user = rows[0];

    // Check account
    if (!user) {
      return res.status(401).json({
        success: false,
        code: "INVALID_CREDENTIALS",
        message: "Invalid email or password.",
      });
    }

    // Verify password
    const passwordMatches = await bcrypt.compare(
      password,
      user.password_hash
    );

    if (!passwordMatches) {
      return res.status(401).json({
        success: false,
        code: "INVALID_CREDENTIALS",
        message: "Invalid email or password.",
      });
    }

    // Validate JWT configuration
    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is not configured");
    }

    // Generate authentication token
    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        role: user.role,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: process.env.JWT_EXPIRES_IN || "1d",
      }
    );

    return res.status(200).json({
      success: true,
      message: "Login successful.",
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });

  } catch (error) {
    next(error);
  }
});

export default router;
