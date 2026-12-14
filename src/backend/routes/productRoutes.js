const express = require('express');
const { uploadProductAssets } = require('../middleware/upload');
const { uploadBufferToCloudinary } = require('../config/cloudinary');

function createProductRouter(repository, authMiddleware) {
  const router = express.Router();

  router.get('/getAll', async (_req, res, next) => {
    try {
      const products = await repository.getAllProducts();
      return res.status(200).json({ data: products });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/getProduct/:productId', async (req, res, next) => {
    try {
      const product = await repository.findProductByIdOrSlug(req.params.productId);
      if (!product) {
        return res.status(404).json({ message: 'Product not found' });
      }
      return res.status(200).json({ data: product });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/load3d/:productId', async (req, res, next) => {
    try {
      const product = await repository.findProductByIdOrSlug(req.params.productId);
      if (!product) {
        return res.status(404).json({ message: 'Product not found' });
      }
      return res.status(200).json({ data: { modelUrl: product.modelUrl } });
    } catch (err) {
      return next(err);
    }
  });

  router.post(
    '/create',
    authMiddleware.requireAuth,
    uploadProductAssets.fields([
      { name: 'thumbnail', maxCount: 1 },
      { name: 'model3d', maxCount: 1 },
    ]),
    async (req, res, next) => {
      try {
        const productName =
          typeof req.body?.productName === 'string' ? req.body.productName.trim() : '';
        const description =
          typeof req.body?.description === 'string' ? req.body.description.trim() : '';
        const category =
          typeof req.body?.category === 'string' ? req.body.category.trim() : 'printing';
        const price = Number(req.body?.price);

        if (!productName || !description || Number.isNaN(price) || price <= 0) {
          return res
            .status(400)
            .json({ message: 'Product name, description, and valid price are required.' });
        }

        const thumbFile = req.files?.thumbnail?.[0];
        const modelFile = req.files?.model3d?.[0];

        if (!modelFile) {
          return res.status(400).json({ message: 'A 3D model file (model3d) is required.' });
        }

        const uploadedModel = await uploadBufferToCloudinary(modelFile.buffer, {
          folder: 'layerforge/products/models',
          resourceType: 'raw',
          originalName: modelFile.originalname,
        });

        let thumbnailUrl = '/LayerForge.png';
        const imagePublicIds = [];
        if (thumbFile) {
          const uploadedThumb = await uploadBufferToCloudinary(thumbFile.buffer, {
            folder: 'layerforge/products/images',
            resourceType: 'image',
            originalName: thumbFile.originalname,
          });
          thumbnailUrl = uploadedThumb.secure_url;
          if (uploadedThumb.public_id) imagePublicIds.push(uploadedThumb.public_id);
        }

        const product = await repository.createProduct({
          productName: productName.slice(0, 120),
          description: description.slice(0, 2000),
          price,
          category: category.slice(0, 60),
          materials: Array.isArray(req.body?.materials) ? req.body.materials : ['PLA', 'PETG'],
          thumbnail: thumbnailUrl,
          images: [thumbnailUrl],
          modelUrl: uploadedModel.secure_url,
          modelPublicId: uploadedModel.public_id,
          imagePublicIds,
        });

        return res.status(201).json({ message: 'Product created', data: product });
      } catch (err) {
        return next(err);
      }
    }
  );

  return router;
}

module.exports = createProductRouter;
