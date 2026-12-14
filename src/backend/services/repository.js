const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { isMongoConfigured, connectDB, getDbStatus } = require('../config/db');
const { getFallbackDb, saveFallbackDb, generateId } = require('../config/fallbackStore');
const Customer = require('../models/Customer');
const Product = require('../models/Product');
const PrintRequest = require('../models/PrintRequest');
const Order = require('../models/Order');
const Consultation = require('../models/Consultation');

function serialize(doc) {
  if (!doc) return null;
  const plain = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  if (plain._id) plain._id = String(plain._id);
  if (plain.customerId) plain.customerId = String(plain.customerId);
  return plain;
}

async function canUseMongo() {
  if (!isMongoConfigured()) return false;
  const conn = await connectDB();
  return Boolean(conn);
}

function allocateId() {
  if (getDbStatus().mode === 'mongodb') {
    return new mongoose.Types.ObjectId().toString();
  }
  return generateId();
}

async function findCustomerById(customerId) {
  if (!customerId || typeof customerId !== 'string') return null;

  if (await canUseMongo()) {
    if (!mongoose.Types.ObjectId.isValid(customerId)) return null;
    const doc = await Customer.findById(customerId).lean();
    return serialize(doc);
  }

  const db = getFallbackDb();
  return db.customers.find((c) => c._id === customerId) || null;
}

async function findCustomerByEmailOrUsername({ email, username }) {
  if (await canUseMongo()) {
    const conditions = [];
    if (email) conditions.push({ email: String(email).toLowerCase() });
    if (username) conditions.push({ username: String(username) });
    if (conditions.length === 0) return [];
    const docs = await Customer.find({ $or: conditions }).lean();
    return docs.map(serialize);
  }

  const db = getFallbackDb();
  return db.customers.filter(
    (c) =>
      (email && c.email.toLowerCase() === String(email).toLowerCase()) ||
      (username && c.username.toLowerCase() === String(username).toLowerCase())
  );
}

async function createCustomer({ username, email, password, address }) {
  if (await canUseMongo()) {
    const doc = await Customer.create({
      username,
      email,
      password, // hashed via Customer pre-save bcryptjs hook
      address,
    });
    return serialize(doc);
  }

  const db = getFallbackDb();
  const passwordHash = await bcrypt.hash(password, 12);
  const newCustomer = {
    _id: generateId(),
    username,
    email,
    password: passwordHash,
    address,
    createdAt: new Date().toISOString(),
  };
  db.customers.push(newCustomer);
  saveFallbackDb(db);
  return newCustomer;
}

async function verifyCustomerPassword(customer, candidatePassword) {
  if (!customer || !candidatePassword || !customer.password) return false;
  return bcrypt.compare(candidatePassword, customer.password);
}

async function getAllProducts() {
  if (await canUseMongo()) {
    const docs = await Product.find({}).sort({ id: 1 }).lean();
    return docs.map(serialize);
  }

  const db = getFallbackDb();
  return db.products;
}

async function findProductByIdOrSlug(productId) {
  const idStr = String(productId || '').trim();
  if (!idStr) return null;

  if (await canUseMongo()) {
    let doc = null;
    if (mongoose.Types.ObjectId.isValid(idStr)) {
      doc = await Product.findById(idStr).lean();
    }
    if (!doc && /^\d+$/.test(idStr)) {
      doc = await Product.findOne({ id: Number(idStr) }).lean();
    }
    return serialize(doc);
  }

  const db = getFallbackDb();
  return db.products.find((p) => p._id === idStr || String(p.id) === idStr) || null;
}

async function createProduct(productInput) {
  if (await canUseMongo()) {
    const last = await Product.findOne({}).sort({ id: -1 }).lean();
    const nextId = (last?.id || 0) + 1;
    const doc = await Product.create({
      id: nextId,
      ...productInput,
    });
    return serialize(doc);
  }

  const db = getFallbackDb();
  const maxId = db.products.reduce((acc, p) => Math.max(acc, Number(p.id) || 0), 0);
  const product = {
    _id: String(maxId + 1),
    id: maxId + 1,
    ...productInput,
  };
  db.products.push(product);
  saveFallbackDb(db);
  return product;
}

async function createPrintRequest({
  customerId,
  customerEmail,
  fileUrl,
  filePublicId,
  storedFileName,
  fileName,
  material,
  color,
  infill,
  layerHeight,
  estimatedPrice,
}) {
  if (await canUseMongo()) {
    const requestId = new mongoose.Types.ObjectId();
    const doc = await PrintRequest.create({
      _id: requestId,
      customerId: new mongoose.Types.ObjectId(customerId),
      customerEmail,
      product: {
        file: fileUrl,
        filePublicId,
        storedFileName,
        fileName,
        material,
        color,
        infill,
        layerHeight,
      },
      status: 'Quoted',
      estimatedPrice,
      quotation: `/api/request/quotation/${String(requestId)}`,
    });
    return serialize(doc);
  }

  const db = getFallbackDb();
  const requestId = generateId();
  const newRequest = {
    _id: requestId,
    customerId,
    customerEmail,
    product: {
      file: fileUrl,
      filePublicId,
      storedFileName,
      fileName,
      material,
      color,
      infill,
      layerHeight,
    },
    status: 'Quoted',
    estimatedPrice,
    quotation: `/api/request/quotation/${requestId}`,
    createdAt: new Date().toISOString(),
  };
  db.requests.push(newRequest);
  saveFallbackDb(db);
  return newRequest;
}

async function getRequestsByCustomer(customerId) {
  if (await canUseMongo()) {
    if (!mongoose.Types.ObjectId.isValid(customerId)) return [];
    const docs = await PrintRequest.find({
      customerId: new mongoose.Types.ObjectId(customerId),
    })
      .sort({ createdAt: -1 })
      .lean();
    return docs.map(serialize);
  }

  const db = getFallbackDb();
  return db.requests
    .filter((r) => r.customerId === customerId)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

async function findRequestByIdForCustomer(requestId, customerId) {
  if (await canUseMongo()) {
    if (
      !mongoose.Types.ObjectId.isValid(requestId) ||
      !mongoose.Types.ObjectId.isValid(customerId)
    ) {
      return null;
    }
    const doc = await PrintRequest.findOne({
      _id: new mongoose.Types.ObjectId(requestId),
      customerId: new mongoose.Types.ObjectId(customerId),
    }).lean();
    return serialize(doc);
  }

  const db = getFallbackDb();
  return db.requests.find((r) => r._id === requestId && r.customerId === customerId) || null;
}

async function findFileRecordForCustomer(storedFileName, customerId) {
  if (await canUseMongo()) {
    if (!mongoose.Types.ObjectId.isValid(customerId)) return null;
    const doc = await PrintRequest.findOne({
      customerId: new mongoose.Types.ObjectId(customerId),
      'product.storedFileName': String(storedFileName),
    }).lean();
    return serialize(doc);
  }

  const db = getFallbackDb();
  return (
    db.requests.find(
      (r) => r.customerId === customerId && r.product?.storedFileName === String(storedFileName)
    ) || null
  );
}

async function createOrderRecord({
  orderId,
  customerId,
  items,
  totalItems,
  totalAmount,
  address,
  mode,
  razorpayOrderId,
}) {
  if (await canUseMongo()) {
    const doc = await Order.create({
      _id: new mongoose.Types.ObjectId(orderId),
      customerId: new mongoose.Types.ObjectId(customerId),
      items,
      totalItems,
      totalAmount,
      address,
      status: 'Pending',
      paymentStatus: 'Pending',
      mode,
      razorpayOrderId,
      razorpayPaymentId: null,
      invoice: null,
      orderDate: new Date(),
    });
    return serialize(doc);
  }

  const db = getFallbackDb();
  const order = {
    _id: orderId,
    customerId,
    items,
    totalItems,
    totalAmount,
    address,
    status: 'Pending',
    paymentStatus: 'Pending',
    mode,
    razorpayOrderId,
    razorpayPaymentId: null,
    invoice: null,
    orderDate: new Date().toISOString(),
  };
  db.orders.push(order);
  saveFallbackDb(db);
  return order;
}

async function getOrdersByCustomer(customerId) {
  if (await canUseMongo()) {
    if (!mongoose.Types.ObjectId.isValid(customerId)) return [];
    const docs = await Order.find({
      customerId: new mongoose.Types.ObjectId(customerId),
    })
      .sort({ orderDate: -1 })
      .lean();
    return docs.map(serialize);
  }

  const db = getFallbackDb();
  return db.orders
    .filter((o) => o.customerId === customerId)
    .sort((a, b) => new Date(b.orderDate) - new Date(a.orderDate));
}

async function findOrderByRazorpayIdForCustomer(razorpayOrderId, customerId) {
  if (await canUseMongo()) {
    if (!mongoose.Types.ObjectId.isValid(customerId)) return null;
    const doc = await Order.findOne({
      razorpayOrderId: String(razorpayOrderId),
      customerId: new mongoose.Types.ObjectId(customerId),
    }).lean();
    return serialize(doc);
  }

  const db = getFallbackDb();
  return (
    db.orders.find((o) => o.razorpayOrderId === razorpayOrderId && o.customerId === customerId) ||
    null
  );
}

async function markOrderPaid(orderId, customerId, paymentId) {
  if (await canUseMongo()) {
    const doc = await Order.findOneAndUpdate(
      {
        _id: new mongoose.Types.ObjectId(orderId),
        customerId: new mongoose.Types.ObjectId(customerId),
      },
      {
        $set: {
          paymentStatus: 'Paid',
          status: 'Delivered',
          razorpayPaymentId: paymentId,
          invoice: `/api/order/invoice/${orderId}`,
        },
      },
      { new: true }
    ).lean();
    return serialize(doc);
  }

  const db = getFallbackDb();
  const order = db.orders.find((o) => o._id === orderId && o.customerId === customerId);
  if (!order) return null;
  order.paymentStatus = 'Paid';
  order.status = 'Delivered';
  order.razorpayPaymentId = paymentId;
  order.invoice = `/api/order/invoice/${order._id}`;
  saveFallbackDb(db);
  return order;
}

async function findOrderByIdForCustomer(orderId, customerId) {
  if (await canUseMongo()) {
    if (
      !mongoose.Types.ObjectId.isValid(orderId) ||
      !mongoose.Types.ObjectId.isValid(customerId)
    ) {
      return null;
    }
    const doc = await Order.findOne({
      _id: new mongoose.Types.ObjectId(orderId),
      customerId: new mongoose.Types.ObjectId(customerId),
    }).lean();
    return serialize(doc);
  }

  const db = getFallbackDb();
  return db.orders.find((o) => o._id === orderId && o.customerId === customerId) || null;
}

async function createConsultationRecord({ customerId, name, email, message }) {
  if (await canUseMongo()) {
    const doc = await Consultation.create({
      customerId:
        customerId && mongoose.Types.ObjectId.isValid(customerId)
          ? new mongoose.Types.ObjectId(customerId)
          : null,
      name,
      email,
      message,
      status: 'Received',
    });
    return serialize(doc);
  }

  const db = getFallbackDb();
  const consultation = {
    _id: generateId(),
    customerId: customerId || null,
    name,
    email,
    message,
    status: 'Received',
    createdAt: new Date().toISOString(),
  };
  db.consultations.push(consultation);
  saveFallbackDb(db);
  return consultation;
}

module.exports = {
  allocateId,
  findCustomerById,
  findCustomerByEmailOrUsername,
  createCustomer,
  verifyCustomerPassword,
  getAllProducts,
  findProductByIdOrSlug,
  createProduct,
  createPrintRequest,
  getRequestsByCustomer,
  findRequestByIdForCustomer,
  findFileRecordForCustomer,
  createOrderRecord,
  getOrdersByCustomer,
  findOrderByRazorpayIdForCustomer,
  markOrderPaid,
  findOrderByIdForCustomer,
  createConsultationRecord,
};
