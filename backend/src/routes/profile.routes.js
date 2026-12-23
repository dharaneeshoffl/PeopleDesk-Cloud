
import "dotenv/config";

import { Router } from "express";
import multer from "multer";
import { randomUUID } from "node:crypto";

import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";

import {
  getSignedUrl,
} from "@aws-sdk/s3-request-presigner";

import db from "../config/db.js";

import {
  authenticate,
} from "../middleware/auth.middleware.js";

const router = Router();

const bucket = process.env.AWS_S3_BUCKET;

const s3 = new S3Client({
  region: process.env.AWS_REGION || "us-east-1",
});

const allowedTypes = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

// All profile endpoints require authentication.

router.use(authenticate);

// ========================================
// GET AUTHENTICATED USER ID
// ========================================

function getUserId(req) {
  return (
    req.user?.id ??
    req.user?.userId ??
    req.user?.sub
  );
}

// ========================================
// IMAGE UPLOAD CONFIGURATION
// ========================================

const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
  },

  fileFilter: (req, file, callback) => {
    if (!allowedTypes[file.mimetype]) {
      return callback(
        new Error("Only JPG, PNG and WEBP images are allowed.")
      );
    }

    callback(null, true);
  },
});

function uploadMiddleware(req, res, next) {
  upload.single("image")(req, res, (error) => {
    if (error) {
      return res.status(
        error.code === "LIMIT_FILE_SIZE" ? 413 : 400
      ).json({
        success: false,
        message:
          error.code === "LIMIT_FILE_SIZE"
            ? "Profile picture must not exceed 5 MB."
            : error.message,
      });
    }

    next();
  });
}

// Verify basic image signatures.

function validImage(file) {
  const b = file.buffer;

  if (file.mimetype === "image/jpeg") {
    return b.length > 3 &&
      b[0] === 0xff &&
      b[1] === 0xd8 &&
      b[2] === 0xff;
  }

  if (file.mimetype === "image/png") {
    return b.length > 8 &&
      b.subarray(0, 8).equals(
        Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
      );
  }

  if (file.mimetype === "image/webp") {
    return b.length > 12 &&
      b.toString("ascii", 0, 4) === "RIFF" &&
      b.toString("ascii", 8, 12) === "WEBP";
  }

  return false;
}

// ========================================
// GET USER PROFILE FROM RDS
// ========================================

async function getProfile(userId) {
  const [rows] = await db.query(
    `SELECT id, name, email, role,
            phone, job_title, image_key, created_at
     FROM users
     WHERE id = ?
     LIMIT 1`,
    [userId]
  );

  if (!rows.length) return null;

  const { image_key, ...user } = rows[0];

  let imageUrl = null;

  if (image_key) {
    try {
      imageUrl = await getSignedUrl(
        s3,
        new GetObjectCommand({
          Bucket: bucket,
          Key: image_key,
        }),
        { expiresIn: 3600 }
      );
    } catch (error) {
      console.error(
        "Profile image signing failed:",
        error.message
      );
    }
  }

  return {
    ...user,
    image_url: imageUrl,
  };
}

// ========================================
// DELETE OLD IMAGE FROM S3
// ========================================

async function deleteImage(key) {
  if (!key || !key.startsWith("profiles/")) {
    return;
  }

  try {
    await s3.send(
      new DeleteObjectCommand({
        Bucket: bucket,
        Key: key,
      })
    );
  } catch (error) {
    console.error(
      "Profile image cleanup failed:",
      error.message
    );
  }
}

// ========================================
// GET MY PROFILE
// GET /api/profile/me
// ========================================

router.get("/me", async (req, res, next) => {
  try {
    const userId = getUserId(req);

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized.",
      });
    }

    const profile = await getProfile(userId);

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    res.json({
      success: true,
      user: profile,
    });
  } catch (error) {
    next(error);
  }
});

// ========================================
// UPDATE MY PROFILE
// PUT /api/profile/me
// ========================================

router.put("/me", async (req, res, next) => {
  try {
    const userId = getUserId(req);

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized.",
      });
    }

    const name = String(
      req.body?.name ?? ""
    ).trim();

    const phone = String(
      req.body?.phone ?? ""
    ).trim();

    const jobTitle = String(
      req.body?.job_title ?? ""
    ).trim();

    if (name.length < 3 || name.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Name must contain 3 to 100 characters.",
      });
    }

    if (phone.length > 40 || jobTitle.length > 120) {
      return res.status(400).json({
        success: false,
        message: "Phone number or job title is too long.",
      });
    }

    const [result] = await db.query(
      `UPDATE users
       SET name = ?, phone = ?, job_title = ?
       WHERE id = ?`,
      [name, phone, jobTitle, userId]
    );

    const profile = await getProfile(userId);

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    res.json({
      success: true,
      message: "Profile updated successfully.",
      user: profile,
    });
  } catch (error) {
    next(error);
  }
});

// ========================================
// UPLOAD PROFILE PICTURE
// POST /api/profile/me/image
// ========================================

router.post(
  "/me/image",
  uploadMiddleware,
  async (req, res, next) => {
    let newKey = null;
    let saved = false;
    let connection;

    try {
      const userId = getUserId(req);

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: "Unauthorized.",
        });
      }

      if (!req.file || !validImage(req.file)) {
        return res.status(400).json({
          success: false,
          message: "Please select a valid profile image.",
        });
      }

      const extension =
        allowedTypes[req.file.mimetype];

      newKey =
        `profiles/${userId}/${randomUUID()}.${extension}`;

      await s3.send(
        new PutObjectCommand({
          Bucket: bucket,
          Key: newKey,
          Body: req.file.buffer,
          ContentType: req.file.mimetype,
          CacheControl: "private, max-age=300",
        })
      );

      connection = await db.getConnection();

      await connection.beginTransaction();

      const [rows] = await connection.query(
        "SELECT image_key FROM users WHERE id = ? FOR UPDATE",
        [userId]
      );

      if (!rows.length) {
        await connection.rollback();
        await deleteImage(newKey);

        return res.status(404).json({
          success: false,
          message: "User not found.",
        });
      }

      const oldKey = rows[0].image_key;

      await connection.query(
        "UPDATE users SET image_key = ? WHERE id = ?",
        [newKey, userId]
      );

      await connection.commit();

      saved = true;

      connection.release();
      connection = null;

      await deleteImage(oldKey);

      res.json({
        success: true,
        message: "Profile picture updated successfully.",
        user: await getProfile(userId),
      });
    } catch (error) {
      if (connection && !saved) {
        await connection.rollback().catch(() => {});
      }

      if (newKey && !saved) {
        await deleteImage(newKey);
      }

      next(error);
    } finally {
      connection?.release();
    }
  }
);

// ========================================
// REMOVE PROFILE PICTURE
// DELETE /api/profile/me/image
// ========================================

router.delete("/me/image", async (req, res, next) => {
  let connection;

  try {
    const userId = getUserId(req);

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized.",
      });
    }

    connection = await db.getConnection();

    await connection.beginTransaction();

    const [rows] = await connection.query(
      "SELECT image_key FROM users WHERE id = ? FOR UPDATE",
      [userId]
    );

    if (!rows.length) {
      await connection.rollback();

      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    const oldKey = rows[0].image_key;

    await connection.query(
      "UPDATE users SET image_key = NULL WHERE id = ?",
      [userId]
    );

    await connection.commit();

    connection.release();
    connection = null;

    await deleteImage(oldKey);

    res.json({
      success: true,
      message: "Profile picture removed successfully.",
      user: await getProfile(userId),
    });
  } catch (error) {
    if (connection) {
      await connection.rollback().catch(() => {});
    }

    next(error);
  } finally {
    connection?.release();
  }
});

export default router;
