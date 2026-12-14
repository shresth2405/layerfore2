const express = require('express');
const path = require('path');
const { upload3dModel } = require('../middleware/upload');
const { uploadBufferToCloudinary } = require('../config/cloudinary');

const MATERIAL_MULTIPLIER = {
  pla: 1.0,
  petg: 1.2,
  abs: 1.25,
  tpu: 1.4,
  resin: 1.6,
  nylon: 1.8,
  'pa12-cf': 2.2,
};

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function createRequestRouter(repository, authMiddleware) {
  const router = express.Router();

  router.post(
    '/create',
    authMiddleware.requireAuth,
    upload3dModel.single('Three_D_file'),
    async (req, res, next) => {
      try {
        const material = typeof req.body?.material === 'string' ? req.body.material.trim() : '';
        const color = typeof req.body?.color === 'string' ? req.body.color.trim() : '';
        const infill = Number(req.body?.infill);
        const layerHeight = Number(req.body?.layerHeight);
        const file = req.file;

        if (!material || !color || Number.isNaN(infill) || Number.isNaN(layerHeight)) {
          return res.status(400).json({
            message: 'Material, color, infill, and layer height are required.',
          });
        }

        if (infill < 5 || infill > 100 || layerHeight < 0.05 || layerHeight > 1.0) {
          return res.status(400).json({
            message: 'Infill must be 5–100% and layer height 0.05–1.0 mm.',
          });
        }

        if (!file || !file.buffer || file.size <= 0) {
          return res.status(400).json({ message: 'A 3D model file is required.' });
        }

        const originalName = path.basename(file.originalname || 'model.stl');
        const uploaded = await uploadBufferToCloudinary(file.buffer, {
          folder: 'layerforge/requests',
          resourceType: 'raw',
          originalName,
        });

        const matMultiplier = MATERIAL_MULTIPLIER[material.toLowerCase()] || 1.3;
        const sizeFactor = Math.max(1, file.size / (250 * 1024));
        const precisionFactor = layerHeight <= 0.12 ? 1.35 : layerHeight <= 0.2 ? 1.1 : 1.0;
        const infillFactor = 0.75 + (infill / 100) * 0.6;
        const estimatedPrice = Math.round(
          (199 + sizeFactor * 45) * matMultiplier * precisionFactor * infillFactor
        );

        const newRequest = await repository.createPrintRequest({
          customerId: req.customer._id,
          customerEmail: req.customer.email,
          fileUrl: uploaded.secure_url,
          filePublicId: uploaded.public_id,
          storedFileName: uploaded.storedFileName,
          fileName: originalName,
          material: material.slice(0, 60),
          color: color.slice(0, 60),
          infill,
          layerHeight,
          estimatedPrice,
        });

        return res.status(201).json({
          message: 'Request created successfully',
          data: newRequest,
        });
      } catch (err) {
        return next(err);
      }
    }
  );

  router.get('/getByCustomer', authMiddleware.requireAuth, async (req, res, next) => {
    try {
      const requests = await repository.getRequestsByCustomer(req.customer._id);
      return res.status(200).json({ data: requests });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/quotation/:requestId', authMiddleware.requireAuth, async (req, res, next) => {
    try {
      const reqRecord = await repository.findRequestByIdForCustomer(
        req.params.requestId,
        req.customer._id
      );
      if (!reqRecord) {
        return res.status(404).json({ message: 'Quotation not found' });
      }

      const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>LayerForge Quotation #${escapeHtml(reqRecord._id.slice(-6))}</title>
  <style>
    body { font-family: Arial, sans-serif; background: #0f172a; color: #f8fafc; margin: 0; padding: 40px; }
    .card { max-width: 720px; margin: 0 auto; background: #1e293b; border: 1px solid #334155; border-radius: 12px; padding: 32px; }
    h1 { margin: 0 0 8px; font-size: 26px; }
    .muted { color: #94a3b8; font-size: 14px; }
    table { width: 100%; border-collapse: collapse; margin-top: 24px; }
    th, td { text-align: left; padding: 12px; border-bottom: 1px solid #334155; }
    .total { font-size: 22px; font-weight: bold; color: #38bdf8; margin-top: 24px; }
  </style>
</head>
<body>
  <div class="card">
    <h1>LayerForge 3D Printing Quotation</h1>
    <p class="muted">Quote ID: #${escapeHtml(reqRecord._id)} &middot; Date: ${escapeHtml(new Date(reqRecord.createdAt).toLocaleDateString())}</p>
    <p class="muted">Customer: ${escapeHtml(req.customer.username)} (${escapeHtml(req.customer.email)})</p>
    <table>
      <tr><th>Parameter</th><th>Specification</th></tr>
      <tr><td>Model File</td><td>${escapeHtml(reqRecord.product?.fileName || 'Custom Model')}</td></tr>
      <tr><td>Material</td><td>${escapeHtml(reqRecord.product?.material)}</td></tr>
      <tr><td>Color</td><td>${escapeHtml(reqRecord.product?.color)}</td></tr>
      <tr><td>Infill Density</td><td>${escapeHtml(reqRecord.product?.infill)}%</td></tr>
      <tr><td>Layer Height</td><td>${escapeHtml(reqRecord.product?.layerHeight)} mm</td></tr>
      <tr><td>Status</td><td>${escapeHtml(reqRecord.status)}</td></tr>
    </table>
    <p class="total">Estimated Total: ₹${escapeHtml(Number(reqRecord.estimatedPrice || 0).toFixed(2))}</p>
  </div>
</body>
</html>`;

      return res.status(200).type('html').send(html);
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

module.exports = createRequestRouter;
