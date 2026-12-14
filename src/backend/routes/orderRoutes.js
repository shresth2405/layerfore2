const express = require('express');
const {
  createPaymentOrder,
  verifyRazorpaySignature,
  capturePaymentIfAuthorized,
  fetchOrderPaymentStatus,
} = require('../config/razorpay');

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function createOrderRouter(repository, authMiddleware) {
  const router = express.Router();

  router.post('/placeOrder', authMiddleware.requireAuth, async (req, res, next) => {
    try {
      const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];
      const address =
        typeof req.body?.address === 'string' && req.body.address.trim()
          ? req.body.address.trim().slice(0, 300)
          : req.customer.address || 'Default Shipping Address';

      if (rawItems.length === 0) {
        return res.status(400).json({ message: 'Cart cannot be empty.' });
      }

      const resolvedItems = [];
      let totalAmount = 0;
      let totalItems = 0;

      for (const item of rawItems) {
        const productId = String(item?.product || '');
        const quantity = Number.parseInt(item?.quantity, 10);
        if (!productId || Number.isNaN(quantity) || quantity < 1 || quantity > 99) {
          return res.status(400).json({ message: 'Invalid order item or quantity.' });
        }

        const product = await repository.findProductByIdOrSlug(productId);
        if (!product) {
          return res.status(404).json({ message: `Product ${productId} was not found.` });
        }

        const subtotal = Math.round(product.price * quantity * 100) / 100;
        totalAmount += subtotal;
        totalItems += quantity;

        resolvedItems.push({
          product: String(product._id),
          productName: product.productName,
          thumbnail: product.thumbnail,
          price: product.price,
          quantity,
          subtotal,
        });
      }

      totalAmount = Math.round(totalAmount * 100) / 100;
      const amountInPaise = Math.max(100, Math.round(totalAmount * 100));
      const orderId = repository.allocateId();

      const { mode, razorpayKeyId, razorpayOrder } = await createPaymentOrder({
        amountInPaise,
        receipt: `lf_${orderId.slice(-10)}`,
      });

      const order = await repository.createOrderRecord({
        orderId,
        customerId: req.customer._id,
        items: resolvedItems,
        totalItems,
        totalAmount,
        address,
        mode,
        razorpayOrderId: razorpayOrder.id,
      });

      return res.status(201).json({
        message: 'Order initialized',
        data: { mode, razorpayKeyId, razorpayOrder, order },
      });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/verify', authMiddleware.requireAuth, async (req, res, next) => {
    try {
      const paymentId =
        typeof req.body?.razorpay_payment_id === 'string'
          ? req.body.razorpay_payment_id.trim()
          : '';
      const orderId =
        typeof req.body?.razorpay_order_id === 'string'
          ? req.body.razorpay_order_id.trim()
          : '';
      const signature =
        typeof req.body?.razorpay_signature === 'string'
          ? req.body.razorpay_signature.trim()
          : '';

      if (!paymentId || !orderId || !signature) {
        return res.status(400).json({ message: 'Missing payment verification fields.' });
      }

      const order = await repository.findOrderByRazorpayIdForCustomer(
        orderId,
        req.customer._id
      );
      if (!order) {
        return res.status(404).json({ message: 'Order not found' });
      }

      if (order.mode === 'live') {
        const valid = verifyRazorpaySignature({ orderId, paymentId, signature });
        if (!valid) {
          return res.status(400).json({ message: 'Invalid payment signature' });
        }
        await capturePaymentIfAuthorized({
          paymentId,
          amountInPaise: Math.max(100, Math.round(order.totalAmount * 100)),
        });
      }

      const updatedOrder = await repository.markOrderPaid(
        order._id,
        req.customer._id,
        paymentId
      );
      return res.status(200).json({
        message: 'Payment verified successfully',
        data: updatedOrder,
      });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/sync/:orderId', authMiddleware.requireAuth, async (req, res, next) => {
    try {
      const order = await repository.findOrderByIdForCustomer(
        req.params.orderId,
        req.customer._id
      );
      if (!order) {
        return res.status(404).json({ message: 'Order not found' });
      }

      if (order.paymentStatus === 'Paid') {
        return res.status(200).json({
          status: 'paid',
          message: 'Order payment already verified',
          data: order,
        });
      }

      if (order.mode !== 'live') {
        return res.status(200).json({
          status: 'pending',
          message: 'Sandbox order awaiting confirmation',
          data: order,
        });
      }

      const { paid, payment } = await fetchOrderPaymentStatus(order.razorpayOrderId);
      if (paid && payment?.id) {
        const updatedOrder = await repository.markOrderPaid(
          order._id,
          req.customer._id,
          payment.id
        );
        return res.status(200).json({
          status: 'paid',
          message: 'Payment verified with Razorpay',
          data: updatedOrder,
        });
      }

      return res.status(200).json({
        status: 'pending',
        message:
          payment?.error_description ||
          'Payment has not been completed in Razorpay yet.',
        data: order,
      });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/invoice/:orderId', authMiddleware.requireAuth, async (req, res, next) => {
    try {
      const order = await repository.findOrderByIdForCustomer(
        req.params.orderId,
        req.customer._id
      );
      if (!order) {
        return res.status(404).json({ message: 'Invoice not found' });
      }

      const rows = order.items
        .map(
          (item) => `<tr>
        <td>${escapeHtml(item.productName)}</td>
        <td>${escapeHtml(item.quantity)}</td>
        <td>₹${escapeHtml(Number(item.price).toFixed(2))}</td>
        <td>₹${escapeHtml(Number(item.subtotal).toFixed(2))}</td>
      </tr>`
        )
        .join('');

      const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>LayerForge Invoice #${escapeHtml(order._id.slice(-6))}</title>
  <style>
    body { font-family: Arial, sans-serif; background: #0f172a; color: #f8fafc; margin: 0; padding: 40px; }
    .card { max-width: 760px; margin: 0 auto; background: #1e293b; border: 1px solid #334155; border-radius: 12px; padding: 32px; }
    h1 { margin: 0 0 8px; }
    .muted { color: #94a3b8; font-size: 14px; }
    table { width: 100%; border-collapse: collapse; margin-top: 24px; }
    th, td { text-align: left; padding: 12px; border-bottom: 1px solid #334155; }
    .total { font-size: 22px; font-weight: bold; color: #4ade80; margin-top: 24px; }
  </style>
</head>
<body>
  <div class="card">
    <h1>LayerForge Invoice</h1>
    <p class="muted">Order #${escapeHtml(order._id)} &middot; Placed ${escapeHtml(new Date(order.orderDate).toLocaleDateString())}</p>
    <p class="muted">Customer: ${escapeHtml(req.customer.username)} (${escapeHtml(req.customer.email)})</p>
    <p class="muted">Shipping Address: ${escapeHtml(order.address)}</p>
    <p class="muted">Payment Status: ${escapeHtml(order.paymentStatus)} (${escapeHtml(order.razorpayPaymentId || 'N/A')})</p>
    <table>
      <thead><tr><th>Item</th><th>Qty</th><th>Unit Price</th><th>Subtotal</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <p class="total">Total Paid: ₹${escapeHtml(Number(order.totalAmount).toFixed(2))}</p>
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

module.exports = createOrderRouter;
