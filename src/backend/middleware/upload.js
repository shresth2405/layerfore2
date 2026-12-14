const path = require('path');
const multer = require('multer');

const ALLOWED_3D_EXTS = new Set(['.stl', '.obj', '.glb', '.gltf']);
const ALLOWED_IMAGE_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.svg']);
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

const storage = multer.memoryStorage();

const upload3dModel = multer({
  storage,
  limits: { fileSize: MAX_UPLOAD_BYTES },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(path.basename(file.originalname || '')).toLowerCase();
    if (!ALLOWED_3D_EXTS.has(ext)) {
      return cb(new Error('Unsupported 3D file format. Allowed: STL, OBJ, GLB, GLTF.'));
    }
    return cb(null, true);
  },
});

const uploadProductAssets = multer({
  storage,
  limits: { fileSize: MAX_UPLOAD_BYTES },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(path.basename(file.originalname || '')).toLowerCase();
    if (file.fieldname === 'model3d') {
      if (!ALLOWED_3D_EXTS.has(ext)) {
        return cb(new Error('Unsupported 3D file format. Allowed: STL, OBJ, GLB, GLTF.'));
      }
      return cb(null, true);
    }
    if (!ALLOWED_IMAGE_EXTS.has(ext)) {
      return cb(new Error('Unsupported image format. Allowed: PNG, JPG, JPEG, WEBP, SVG.'));
    }
    return cb(null, true);
  },
});

module.exports = {
  ALLOWED_3D_EXTS,
  ALLOWED_IMAGE_EXTS,
  MAX_UPLOAD_BYTES,
  upload3dModel,
  uploadProductAssets,
};
