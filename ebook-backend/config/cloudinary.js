const cloudinary = require('cloudinary').v2;
const multer = require('multer');
const path = require('path');
const fs = require('fs');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME || '',
  api_key:    process.env.CLOUDINARY_API_KEY    || '',
  api_secret: process.env.CLOUDINARY_API_SECRET || '',
});

// ── Determine if Cloudinary is properly configured ────────────────────────────
const isCloudinaryConfigured = () =>
  !!(process.env.CLOUDINARY_CLOUD_NAME &&
     process.env.CLOUDINARY_API_KEY &&
     process.env.CLOUDINARY_API_SECRET);

// ── Multer: save uploads to local /uploads folder ────────────────────────────
const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename:    (req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${unique}${path.extname(file.originalname)}`);
  },
});

const fileFilter = (req, file, cb) => {
  if (file.fieldname === 'coverImage' && !file.mimetype.startsWith('image/')) {
    return cb(new Error('Cover image must be an image file'), false);
  }
  if (file.fieldname === 'pdfFile' && file.mimetype !== 'application/pdf') {
    return cb(new Error('Book file must be a PDF'), false);
  }
  cb(null, true);
};

const upload = multer({ storage, fileFilter, limits: { fileSize: 50 * 1024 * 1024 } });

// ── Upload: tries Cloudinary first, falls back to local file serving ──────────
const uploadToCloudinary = async (filePath, folder, resourceType = 'auto') => {
  // ── Cloudinary path ──────────────────────────────────────────────────────────
  if (isCloudinaryConfigured()) {
    try {
      const result = await cloudinary.uploader.upload(filePath, {
        folder: `ebook-store/${folder}`,
        resource_type: resourceType,
        timeout: 60000,
      });
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      return { url: result.secure_url, publicId: result.public_id };
    } catch (error) {
      // Cloudinary failed — fall through to local storage instead of crashing
      console.warn(`⚠️  Cloudinary upload failed (${error.message}), serving file locally instead.`);
    }
  }

  // ── Local fallback path ───────────────────────────────────────────────────────
  // Keep the file in /uploads and return a local URL
  const filename = path.basename(filePath);
  const localUrl = `/uploads/${filename}`;
  return { url: localUrl, publicId: '' };
};

// ── Delete from Cloudinary (no-op if not configured or no publicId) ───────────
const deleteFromCloudinary = async (publicId, resourceType = 'image') => {
  if (!publicId || !isCloudinaryConfigured()) return;
  try {
    await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
  } catch (error) {
    console.error(`Cloudinary delete failed: ${error.message}`);
  }
};

module.exports = { cloudinary, upload, uploadToCloudinary, deleteFromCloudinary };