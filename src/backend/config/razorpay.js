const crypto = require('crypto');
const Razorpay = require('razorpay');

function cleanEnvValue(value) {
  if (typeof value !== 'string') return '';
  let trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    trimmed = trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function getRazorpayCredentials() {
  const keyId = cleanEnvValue(process.env.RAZORPAY_KEY_ID);
  const keySecret = cleanEnvValue(process.env.RAZORPAY_KEY_SECRET);
  return { keyId, keySecret };
}

function isRazorpayConfigured() {
  const { keyId, keySecret } = getRazorpayCredentials();
  return Boolean(keyId && keySecret);
}

function createRazorpayClient() {
  const { keyId, keySecret } = getRazorpayCredentials();
  if (!keyId || !keySecret) return null;
  return new Razorpay({ key_id: keyId, key_secret: keySecret });
}

async function createPaymentOrder({ amountInPaise, receipt }) {
  if (!isRazorpayConfigured()) {
    return {
      mode: 'sandbox',
      razorpayKeyId: 'rzp_sandbox_layerforge',
      razorpayOrder: {
        id: `order_sim_${crypto.randomBytes(10).toString('hex')}`,
        amount: amountInPaise,
        currency: 'INR',
      },
    };
  }

  const { keyId } = getRazorpayCredentials();
  const instance = createRazorpayClient();
  const razorpayOrder = await instance.orders.create({
    amount: amountInPaise,
    currency: 'INR',
    receipt,
    payment_capture: 1,
  });

  return {
    mode: 'live',
    razorpayKeyId: keyId,
    razorpayOrder,
  };
}

function verifyRazorpaySignature({ orderId, paymentId, signature }) {
  const { keySecret } = getRazorpayCredentials();
  if (!keySecret) return false;
  const expected = crypto
    .createHmac('sha256', keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  const sigBuf = Buffer.from(String(signature));
  const expBuf = Buffer.from(expected);
  return sigBuf.length === expBuf.length && crypto.timingSafeEqual(sigBuf, expBuf);
}

async function capturePaymentIfAuthorized({ paymentId, amountInPaise }) {
  const instance = createRazorpayClient();
  if (!instance || !paymentId) return null;
  try {
    const payment = await instance.payments.fetch(paymentId);
    if (payment?.status === 'authorized') {
      return await instance.payments.capture(
        paymentId,
        payment.amount || amountInPaise,
        payment.currency || 'INR'
      );
    }
    return payment;
  } catch {
    return null;
  }
}

async function fetchOrderPaymentStatus(razorpayOrderId) {
  const instance = createRazorpayClient();
  if (!instance || !razorpayOrderId) {
    return { paid: false, payment: null };
  }

  const response = await instance.orders.fetchPayments(razorpayOrderId);
  const payments = Array.isArray(response?.items) ? response.items : [];

  const captured = payments.find((p) => p.status === 'captured');
  if (captured) {
    return { paid: true, payment: captured };
  }

  const authorized = payments.find((p) => p.status === 'authorized');
  if (authorized) {
    try {
      const capturedPayment = await instance.payments.capture(
        authorized.id,
        authorized.amount,
        authorized.currency || 'INR'
      );
      return { paid: true, payment: capturedPayment || authorized };
    } catch {
      return { paid: true, payment: authorized };
    }
  }

  const latest = payments[0] || null;
  return { paid: false, payment: latest };
}

module.exports = {
  isRazorpayConfigured,
  createPaymentOrder,
  verifyRazorpaySignature,
  capturePaymentIfAuthorized,
  fetchOrderPaymentStatus,
};
