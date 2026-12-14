const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cloudinary = require('cloudinary').v2;
const { UPLOADS_DIR, ensureDirectories } = require('./fallbackStore');

function isCloudinaryConfigured() {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME?.trim() &&
      process.env.CLOUDINARY_API_KEY?.trim() &&
      process.env.CLOUDINARY_API_SECRET?.trim()
  );
}

if (isCloudinaryConfigured()) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME.trim(),
    api_key: process.env.CLOUDINARY_API_KEY.trim(),
    api_secret: process.env.CLOUDINARY_API_SECRET.trim(),
    secure: true,
  });
}

function uploadBufferToCloudinary(buffer, { folder = 'layerforge', resourceType = 'raw', originalName = 'asset.stl' } = {}) {
  if (!isCloudinaryConfigured()) {
    ensureDirectories();
    const safeExt = path.extname(path.basename(originalName)).toLowerCase() || '.stl';
    const storedFileName = `${crypto.randomBytes(12).toString('hex')}${safeExt}`;
    const resolvedPath = path.resolve(UPLOADS_DIR, storedFileName);
    if (!resolvedPath.startsWith(UPLOADS_DIR + path.sep)) {
      return Promise.reject(new Error('Invalid upload path'));
    }
    fs.writeFileSync(resolvedPath, buffer);
    return Promise.resolve({
      secure_url: `/api/files/${storedFileName}`,
      public_id: null,
      storedFileName,
      provider: 'local',
    });
  }

  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME.trim(),
    api_key: process.env.CLOUDINARY_API_KEY.trim(),
    api_secret: process.env.CLOUDINARY_API_SECRET.trim(),
    secure: true,
  });

  const ext = path.extname(path.basename(originalName)).toLowerCase();
  const base = path
    .basename(originalName, ext)
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 40);
  const publicId = `${base || 'model'}_${crypto.randomBytes(6).toString('hex')}${resourceType === 'raw' ? ext : ''}`;

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: resourceType,
        public_id: publicId,
      },
      (error, result) => {
        if (error) return reject(error);
        resolve({
          secure_url: result.secure_url,
          public_id: result.public_id,
          storedFileName: null,
          provider: 'cloudinary',
        });
      }
    );
    stream.end(buffer);
  });
}

module.exports = {
  cloudinary,
  isCloudinaryConfigured,
  uploadBufferToCloudinary,
};
