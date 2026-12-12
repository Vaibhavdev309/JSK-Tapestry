import crypto from "crypto";
import path from "path";
import multer from "multer";

const storage = multer.diskStorage({
  // Unique temp names: with the original name, two files called "photo.jpg"
  // in the same upload overwrote each other before reaching Cloudinary.
  filename: function (req, file, callback) {
    const ext = path.extname(file.originalname || "").toLowerCase().slice(0, 10);
    callback(null, `${Date.now()}-${crypto.randomBytes(8).toString("hex")}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024, files: 4 }, // 10 MB per image
  fileFilter: (req, file, callback) => {
    if (file.mimetype?.startsWith("image/")) return callback(null, true);
    const error = new Error("Only image files can be uploaded");
    error.status = 400;
    callback(error);
  },
});

export default upload;
