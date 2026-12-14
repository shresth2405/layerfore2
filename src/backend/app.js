const express = require('express');
const cookieParser = require('cookie-parser');
const multer = require('multer');
const defaultRepository = require('./services/repository');
const { createAuthMiddleware, verifyCsrfOrigin } = require('./middleware/auth');
const createCustomerRouter = require('./routes/customerRoutes');
const createProductRouter = require('./routes/productRoutes');
const createRequestRouter = require('./routes/requestRoutes');
const createOrderRouter = require('./routes/orderRoutes');
const createMailRouter = require('./routes/mailRoutes');
const createFileRouter = require('./routes/fileRoutes');

function createApiRouter(repository = defaultRepository) {
  const router = express.Router();
  const authMiddleware = createAuthMiddleware(repository);

  router.use(express.json({ limit: '2mb' }));
  router.use(express.urlencoded({ extended: true }));
  router.use(cookieParser());
  router.use(verifyCsrfOrigin);

  router.get('/health', (_req, res) => {
    res.status(200).json({ ok: true });
  });

  router.use('/customer', createCustomerRouter(repository, authMiddleware));
  router.use('/product', createProductRouter(repository, authMiddleware));
  router.use('/request', createRequestRouter(repository, authMiddleware));
  router.use('/order', createOrderRouter(repository, authMiddleware));
  router.use('/mail', createMailRouter(repository, authMiddleware));
  router.use('/files', createFileRouter(repository, authMiddleware));

  router.use((err, _req, res, _next) => {
    if (err instanceof multer.MulterError || err?.message?.includes('Unsupported')) {
      return res.status(400).json({ message: err.message });
    }
    console.error('API Error:', err);
    return res.status(500).json({ message: 'Internal server error' });
  });

  return router;
}

function createApiApp(repository = defaultRepository) {
  const app = express();
  app.set('trust proxy', 1);
  app.use('/api', createApiRouter(repository));
  return app;
}

module.exports = {
  createApiRouter,
  createApiApp,
};
