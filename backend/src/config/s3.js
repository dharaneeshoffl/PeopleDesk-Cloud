
import "dotenv/config";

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

// ========================================
// AWS S3 CONFIGURATION
// ========================================

const REGION = process.env.AWS_REGION || "us-east-1";

const BUCKET = process.env.AWS_S3_BUCKET;

const s3 = new S3Client({
  region: REGION,
});

// ========================================
// ALLOWED IMAGE TYPES
// ========================================

const allowedTypes = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const validateBucket = () => {
  if (!BUCKET) {
    throw new Error(
      "AWS_S3_BUCKET is not configured."
    );
  }
};

// ========================================
// UPLOAD EMPLOYEE IMAGE
// ========================================

export const uploadEmployeeImage = async (file) => {
  validateBucket();

  if (!file || !file.buffer) {
    throw new Error("Image file is required.");
  }

  const extension = allowedTypes[file.mimetype];

  if (!extension) {
    throw new Error(
      "Only JPG, PNG and WEBP images are allowed."
    );
  }

  if (file.buffer.length > MAX_FILE_SIZE) {
    throw new Error(
      "Image size must not exceed 5 MB."
    );
  }

  const key =
    `employees/${randomUUID()}.${extension}`;

  const command = new PutObjectCommand({
    Bucket: BUCKET,
    Key: key,
    Body: file.buffer,
    ContentType: file.mimetype,
  });

  await s3.send(command);

  console.log("Employee image uploaded to S3:", key);

  return key;
};

// ========================================
// GENERATE SIGNED IMAGE URL
// ========================================

export const getEmployeeImageUrl = async (key) => {
  if (!key) return null;

  validateBucket();

  const command = new GetObjectCommand({
    Bucket: BUCKET,
    Key: key,
  });

  const signedUrl = await getSignedUrl(
    s3,
    command,
    {
      expiresIn: 3600,
    }
  );

  return signedUrl;
};

// ========================================
// DELETE EMPLOYEE IMAGE
// ========================================

export const deleteEmployeeImage = async (key) => {
  if (!key) return;

  validateBucket();

  const command = new DeleteObjectCommand({
    Bucket: BUCKET,
    Key: key,
  });

  await s3.send(command);

  console.log("Employee image deleted from S3:", key);
};

console.log("Amazon S3 configuration loaded");

export default s3;
