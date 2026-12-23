
import multer from "multer";

// ========================================
// MEMORY STORAGE
// ========================================

const storage = multer.memoryStorage();

// ========================================
// ALLOWED IMAGE TYPES
// ========================================

const allowedMimeTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

// ========================================
// FILE VALIDATION
// ========================================

const fileFilter = (req, file, cb) => {
  if (allowedMimeTypes.includes(file.mimetype)) {
    return cb(null, true);
  }

  return cb(
    new Error(
      "Only JPG, PNG and WEBP images are allowed."
    ),
    false
  );
};

// ========================================
// MULTER CONFIGURATION
// ========================================

const upload = multer({
  storage,
  fileFilter,

  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
    fields: 10,
  },
});

// ========================================
// EMPLOYEE UPLOAD MIDDLEWARE
// ========================================

export const uploadEmployeeMiddleware = (
  req,
  res,
  next
) => {
  // Allow normal JSON requests without images

  if (!req.is("multipart/form-data")) {
    return next();
  }

  // Handle multipart requests with images

  upload.single("image")(req, res, (error) => {
    if (!error) {
      return next();
    }

    if (error instanceof multer.MulterError) {
      if (error.code === "LIMIT_FILE_SIZE") {
        return res.status(413).json({
          success: false,
          message: "Image size must not exceed 5 MB.",
        });
      }

      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(400).json({
      success: false,
      message:
        error.message || "Image upload failed.",
    });
  });
};

console.log("Employee upload middleware loaded");

export default upload;
