require('dotenv').config();

const express = require('express');
const next = require('next');
const { createApiRouter } = require('./src/backend/app');
const { connectDB, isMongoConfigured } = require('./src/backend/config/db');

const dev = process.env.NODE_ENV !== 'production';
const hostname = '0.0.0.0';
const port = Number(process.env.PORT || 3000);

const nextApp = next({ dev, hostname, port });
const handle = nextApp.getRequestHandler();

async function startServer() {
  await nextApp.prepare();

  if (isMongoConfigured()) {
    const conn = await connectDB();
    if (conn) {
      console.log('Connected to MongoDB Atlas');
    }
  }

  const server = express();
  server.set('trust proxy', 1);

  server.use('/api', createApiRouter());

  // Pass all non-API routes to Next.js App Router
  server.use((req, res) => handle(req, res));

  server.listen(port, hostname, () => {
    console.log(`LayerForge server listening on http://${hostname}:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
