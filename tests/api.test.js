const fs = require('fs');
const path = require('path');
const request = require('supertest');
const bcrypt = require('bcryptjs');
const { createApiApp } = require('../src/backend/app');
const repository = require('../src/backend/services/repository');

describe('LayerForge Express REST API', () => {
  let app;
  let agent;
  const dataDir = path.resolve(process.cwd(), '.data');

  beforeAll(() => {
    delete process.env.MONGODB_URI;
    delete process.env.CLOUDINARY_CLOUD_NAME;
    delete process.env.RAZORPAY_KEY_ID;
    delete process.env.SMTP_HOST;
    fs.rmSync(dataDir, { recursive: true, force: true });
    globalThis.__layerforgeFallbackDb = null;
    app = createApiApp(repository);
    agent = request.agent(app);
  });

  afterAll(() => {
    fs.rmSync(dataDir, { recursive: true, force: true });
    globalThis.__layerforgeFallbackDb = null;
  });

  it('GET /api/health returns ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
  });

  it('registers a customer with bcryptjs hash, issues JWT cookie, and authenticates /me', async () => {
    const res = await agent.post('/api/customer/register').send({
      username: 'alexmaker',
      email: 'alex@layerforge.test',
      password: 'Password123!',
      address: '42 Maker Way',
    });

    expect(res.status).toBe(201);
    expect(res.body.data.username).toBe('alexmaker');
    expect(res.body.data.password).toBeUndefined();

    const stored = await repository.findCustomerById(res.body.data._id);
    expect(stored.password).not.toBe('Password123!');
    expect(await bcrypt.compare('Password123!', stored.password)).toBe(true);

    const meRes = await agent.get('/api/customer/me');
    expect(meRes.status).toBe(200);
    expect(meRes.body.email).toBe('alex@layerforge.test');
  });

  it('fetches catalog products and loads 3D model URL', async () => {
    const listRes = await request(app).get('/api/product/getAll');
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.length).toBeGreaterThanOrEqual(3);

    const prodRes = await request(app).get('/api/product/getProduct/1');
    expect(prodRes.status).toBe(200);
    expect(prodRes.body.data.productName).toBe('Professional 3D Printing');

    const modelRes = await request(app).get('/api/product/load3d/1');
    expect(modelRes.status).toBe(200);
    expect(modelRes.body.data.modelUrl).toBe('/models/bracket.stl');
  });

  it('creates a product with 3D model and thumbnail via Multer', async () => {
    const stlBuffer = Buffer.from('solid test\nendsolid test\n');
    const pngBuffer = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

    const res = await agent
      .post('/api/product/create')
      .field('productName', 'Custom Servo Mount')
      .field('description', 'Precision 3D-printed servo bracket')
      .field('price', '175')
      .field('category', 'printing')
      .attach('model3d', stlBuffer, 'servo-mount.stl')
      .attach('thumbnail', pngBuffer, 'servo.png');

    expect(res.status).toBe(201);
    expect(res.body.data.productName).toBe('Custom Servo Mount');
    expect(res.body.data.modelUrl).toBeTruthy();
  });

  it('handles 3D printing quote upload, retrieval, and invalid file rejection', async () => {
    const badRes = await agent
      .post('/api/request/create')
      .field('material', 'PLA')
      .field('color', 'Blue')
      .field('infill', '20')
      .field('layerHeight', '0.2')
      .attach('Three_D_file', Buffer.from('not a model'), 'malware.exe');

    expect(badRes.status).toBe(400);

    const stlPath = path.resolve(process.cwd(), 'public/models/gear.stl');
    const res = await agent
      .post('/api/request/create')
      .field('material', 'PETG')
      .field('color', 'Orange')
      .field('infill', '30')
      .field('layerHeight', '0.15')
      .attach('Three_D_file', stlPath);

    expect(res.status).toBe(201);
    expect(res.body.data.estimatedPrice).toBeGreaterThan(0);

    const quotesRes = await agent.get('/api/request/getByCustomer');
    expect(quotesRes.status).toBe(200);
    expect(quotesRes.body.data.length).toBe(1);
  });

  it('places an order using server-side pricing, verifies payment, and returns orderHistory', async () => {
    const placeRes = await agent.post('/api/order/placeOrder').send({
      items: [{ product: '1', quantity: 2 }],
      address: '42 Maker Way',
      totalAmount: 1, // tampered client amount must be ignored
    });

    expect(placeRes.status).toBe(201);
    expect(placeRes.body.data.order.totalAmount).toBe(599.98);

    const verifyRes = await agent.post('/api/order/verify').send({
      razorpay_payment_id: 'pay_jest_123',
      razorpay_order_id: placeRes.body.data.razorpayOrder.id,
      razorpay_signature: 'sandbox_verified',
    });

    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.data.paymentStatus).toBe('Paid');

    const historyRes = await agent.get('/api/customer/orderHistory');
    expect(historyRes.status).toBe(200);
    expect(historyRes.body.data.orderHistory.length).toBe(1);
    expect(historyRes.body.data.orderHistory[0].invoice).toContain('/api/order/invoice/');
  });

  it('submits consultancy inquiry through Nodemailer', async () => {
    const res = await agent.post('/api/mail/send').send({
      name: 'Alex',
      email: 'alex@layerforge.test',
      message: 'Need batch production quote for 200 parts.',
    });

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe('Received');
  });

  it('blocks unauthenticated access to protected routes', async () => {
    const unauthOrder = await request(app).get('/api/customer/orderHistory');
    expect(unauthOrder.status).toBe(401);

    const unauthQuote = await request(app).get('/api/request/getByCustomer');
    expect(unauthQuote.status).toBe(401);
  });

  it('normalizes quoted URIs, encodes special characters in credentials, and falls back cleanly on MongoDB auth errors', async () => {
    const {
      normalizeMongoUri,
      encodeMongoUriCredentials,
      connectDB,
      getDbStatus,
    } = require('../src/backend/config/db');
    const mongoose = require('mongoose');

    expect(normalizeMongoUri('  "mongodb+srv://u:p@cluster.mongodb.net/db"  ')).toBe(
      'mongodb+srv://u:p@cluster.mongodb.net/db'
    );
    expect(
      encodeMongoUriCredentials('mongodb+srv://user:p@ss#1%@cluster0.abc.mongodb.net/layerforge')
    ).toBe('mongodb+srv://user:p%40ss%231%25@cluster0.abc.mongodb.net/layerforge');
    expect(
      encodeMongoUriCredentials('mongodb+srv://user:p%40ss%231@cluster0.abc.mongodb.net/layerforge')
    ).toBe('mongodb+srv://user:p%40ss%231@cluster0.abc.mongodb.net/layerforge');

    const origConnect = mongoose.connect;
    const logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
    mongoose.connect = jest
      .fn()
      .mockRejectedValue(new Error('bad auth : authentication failed'));
    process.env.MONGODB_URI = 'mongodb+srv://baduser:badpass@cluster0.abc.mongodb.net/layerforge';
    globalThis.__mongooseCache = null;

    try {
      const conn = await connectDB();
      expect(conn).toBeNull();
      expect(getDbStatus().mode).toBe('fallback');

      const prodRes = await request(app).get('/api/product/getAll');
      expect(prodRes.status).toBe(200);
      expect(prodRes.body.data.length).toBeGreaterThanOrEqual(3);
    } finally {
      mongoose.connect = origConnect;
      delete process.env.MONGODB_URI;
      globalThis.__mongooseCache = null;
      logSpy.mockRestore();
    }
  });

  it('sends contact email via Nodemailer /api/mail/contact with escaped HTML and SMTP detection', async () => {
    const { isSmtpConfigured, sendConsultationNotification } = require('../src/backend/config/mailer');

    expect(isSmtpConfigured()).toBe(false);

    const res = await request(app).post('/api/mail/contact').send({
      name: 'Taylor <Maker>',
      email: 'taylor@layerforge.test',
      message: 'Need a quote for <script>alert(1)</script> custom parts.',
    });

    expect(res.status).toBe(201);
    expect(res.body.deliveryMode).toBe('local');
    expect(res.body.data.status).toBe('Received');

    const result = await sendConsultationNotification({
      name: 'Taylor <Maker>',
      email: 'taylor@layerforge.test',
      message: 'Test <tag>',
      consultationId: 'abc123456',
    });
    const parsed = JSON.parse(result.info.message);
    expect(parsed.html).toContain('&lt;tag&gt;');
    expect(parsed.html).not.toContain('<tag>');
    const replyAddr = Array.isArray(parsed.replyTo)
      ? parsed.replyTo[0]?.address
      : parsed.replyTo?.address;
    expect(replyAddr).toBe('taylor@layerforge.test');
  });

  it('verifies live Razorpay HMAC signatures and fulfills payments via /api/order/sync/:orderId', async () => {
    const crypto = require('crypto');
    const { verifyRazorpaySignature } = require('../src/backend/config/razorpay');

    process.env.RAZORPAY_KEY_ID = '  "rzp_test_jestkey"  ';
    process.env.RAZORPAY_KEY_SECRET = 'jest_razorpay_secret_123';

    try {
      const orderId = 'order_live_test_1';
      const paymentId = 'pay_live_test_1';
      const validSig = crypto
        .createHmac('sha256', 'jest_razorpay_secret_123')
        .update(`${orderId}|${paymentId}`)
        .digest('hex');

      expect(verifyRazorpaySignature({ orderId, paymentId, signature: validSig })).toBe(true);
      expect(verifyRazorpaySignature({ orderId, paymentId, signature: 'tampered' })).toBe(false);

      const meRes = await agent.get('/api/customer/me');
      expect(meRes.status).toBe(200);

      const newOrderId = repository.allocateId();
      await repository.createOrderRecord({
        orderId: newOrderId,
        customerId: meRes.body._id,
        items: [
          {
            product: '1',
            productName: 'Professional 3D Printing',
            thumbnail: '/window.svg',
            price: 299.99,
            quantity: 1,
            subtotal: 299.99,
          },
        ],
        totalItems: 1,
        totalAmount: 299.99,
        address: '42 Maker Way',
        mode: 'live',
        razorpayOrderId: orderId,
      });

      const badVerify = await agent.post('/api/order/verify').send({
        razorpay_payment_id: paymentId,
        razorpay_order_id: orderId,
        razorpay_signature: 'invalid_sig',
      });
      expect(badVerify.status).toBe(400);

      const goodVerify = await agent.post('/api/order/verify').send({
        razorpay_payment_id: paymentId,
        razorpay_order_id: orderId,
        razorpay_signature: validSig,
      });
      expect(goodVerify.status).toBe(200);
      expect(goodVerify.body.data.paymentStatus).toBe('Paid');
      expect(goodVerify.body.data.status).toBe('Delivered');

      const syncPaidRes = await agent.post(`/api/order/sync/${newOrderId}`);
      expect(syncPaidRes.status).toBe(200);
      expect(syncPaidRes.body.status).toBe('paid');

      const missingRes = await agent.post(`/api/order/sync/${repository.allocateId()}`);
      expect(missingRes.status).toBe(404);
    } finally {
      delete process.env.RAZORPAY_KEY_ID;
      delete process.env.RAZORPAY_KEY_SECRET;
    }
  });
});
