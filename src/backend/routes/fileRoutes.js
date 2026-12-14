const express = require('express');
const fs = require('fs');
const path = require('path');
const { UPLOADS_DIR } = require('../config/fallbackStore');

const MIME_TYPES = {
  '.stl': 'model/stl',
  '.obj': 'text/plain; charset=utf-8',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
};

function createFileRouter(repository, authMiddleware) {
  const router = express.Router();

  router.get('/:filename', authMiddleware.requireAuth, async (req, res, next) => {
    try {
      const rawName = String(req.params.filename || '');
      const safeName = path.basename(rawName);
      if (!safeName || safeName !== rawName) {
        return res.status(400).json({ message: 'Invalid filename' });
      }

      const record = await repository.findFileRecordForCustomer(safeName, req.customer._id);
      if (!record) {
        return res.status(404).json({ message: 'File not found' });
      }

      const resolvedPath = path.resolve(UPLOADS_DIR, safeName);
      if (!resolvedPath.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolvedPath)) {
        return res.status(404).json({ message: 'File not found' });
      }

      const ext = path.extname(safeName).toLowerCase();
      res.setHeader('Content-Type', MIME_TYPES[ext] || 'application/octet-stream');
      res.setHeader('Content-Disposition', `inline; filename="${safeName}"`);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      return res.sendFile(resolvedPath);
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

module.exports = createFileRouter;
