import {
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";

import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { randomUUID } from "node:crypto";
import { s3Client } from "../config/aws.js";

const bucket = process.env.AWS_S3_BUCKET;

const extensions = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

export const uploadEmployeeImage = async (file) => {
  if (!file) {
    throw new Error("Image file is required");
  }

  const extension = extensions[file.mimetype];

  if (!extension) {
    throw new Error("Unsupported image type");
  }

  const key = `employees/${randomUUID()}${extension}`;

  await s3Client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: file.buffer,
      ContentType: file.mimetype,
    }),
  );

  return key;
};

export const getEmployeeImageUrl = async (key) => {
  if (!key) return null;

  const command = new GetObjectCommand({
    Bucket: bucket,
    Key: key,
  });

  return getSignedUrl(s3Client, command, {
    expiresIn: 3600,
  });
};

export const deleteEmployeeImage = async (key) => {
  if (!key) return;

  await s3Client.send(
    new DeleteObjectCommand({
      Bucket: bucket,
      Key: key,
    }),
  );
};
