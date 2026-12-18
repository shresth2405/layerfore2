'use client';

import { useCart } from '@/context/CartContext';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import axios from 'axios';
import { getBackendUrl } from '@/lib/backendUrl';

function loadRazorpayScript() {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);

  return new Promise((resolve) => {
    const existing = document.getElementById('razorpay-checkout-js');
    if (existing) {
      if (window.Razorpay) {
        resolve(true);
        return;
      }
      const timer = setTimeout(() => resolve(Boolean(window.Razorpay)), 8000);
      existing.addEventListener(
        'load',
        () => {
          clearTimeout(timer);
          resolve(Boolean(window.Razorpay));
        },
        { once: true }
      );
      existing.addEventListener(
        'error',
        () => {
          clearTimeout(timer);
          resolve(false);
        },
        { once: true }
      );
      return;
    }

    const script = document.createElement('script');
    script.id = 'razorpay-checkout-js';
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    const timer = setTimeout(() => resolve(Boolean(window.Razorpay)), 8000);
    script.onload = () => {
      clearTimeout(timer);
      resolve(Boolean(window.Razorpay));
    };
    script.onerror = () => {
      clearTimeout(timer);
      resolve(false);
    };
    document.body.appendChild(script);
  });
}

export default function CartPage() {
  const { cart, removeFromCart, updateQuantity, clearCart } = useCart();
  const [address, setAddress] = useState('Sarai Khalsa');
  const [customer, setCustomer] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null);
  const [sandboxOrder, setSandboxOrder] = useState(null);

  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  useEffect(() => {
    loadRazorpayScript();

    const loadProfile = async () => {
      try {
        const res = await axios.get(`${getBackendUrl()}/customer/me`, {
          withCredentials: true,
        });
        setCustomer(res.data || null);
        if (res.data?.address) {
          setAddress(res.data.address);
        }
      } catch {
        setCustomer(null);
      }
    };

    loadProfile();
    window.addEventListener('layerforge-auth-change', loadProfile);
    return () => window.removeEventListener('layerforge-auth-change', loadProfile);
  }, []);

  const verifyOrderPayment = async ({ paymentId, orderId, signature }) => {
    setVerifying(true);
    try {
      await axios.post(
        `${getBackendUrl()}/order/verify`,
        {
          razorpay_payment_id: paymentId,
          razorpay_order_id: orderId,
          razorpay_signature: signature,
        },
        { withCredentials: true }
      );
      setSandboxOrder(null);
      clearCart();
      setStatusMessage({
        type: 'success',
        text: 'Payment successful and verified! Your order is now confirmed.',
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err.response?.data?.message || 'Payment succeeded but verification failed.',
      });
    } finally {
      setVerifying(false);
    }
  };

  const syncOrderWithRazorpay = async (orderId) => {
    setVerifying(true);
    try {
      const res = await axios.post(
        `${getBackendUrl()}/order/sync/${orderId}`,
        {},
        { withCredentials: true }
      );
      if (res.data?.status === 'paid') {
        clearCart();
        setStatusMessage({
          type: 'success',
          text: 'Payment confirmed with Razorpay! Your order is now fulfilled.',
        });
        return true;
      }
      setStatusMessage({
        type: 'error',
        text:
          res.data?.message ||
          'Razorpay checkout closed before payment completed. You can retry or verify on the Orders page.',
      });
      return false;
    } catch {
      setStatusMessage({
        type: 'error',
        text: 'Checkout window closed before payment verification completed.',
      });
      return false;
    } finally {
      setVerifying(false);
    }
  };

  const handleCheckout = async () => {
    setStatusMessage(null);
    setProcessing(true);
    try {
      const orderItems = cart.map((item) => ({
        product: item._id,
        quantity: item.quantity,
      }));

      const response = await axios.post(
        `${getBackendUrl()}/order/placeOrder`,
        {
          items: orderItems,
          address,
          totalAmount: total,
        },
        { withCredentials: true }
      );

      const { mode, razorpayKeyId, razorpayOrder, order } = response.data.data;

      if (mode === 'sandbox') {
        setSandboxOrder({ razorpayOrder, order });
        return;
      }

      const scriptReady = await loadRazorpayScript();
      if (!scriptReady || !window.Razorpay) {
        setStatusMessage({
          type: 'error',
          text: 'Razorpay Checkout could not be loaded (it may be blocked in this browser or preview frame). Please disable script blockers or check your Orders page after completing payment.',
        });
        return;
      }

      let paymentHandled = false;

      const options = {
        key: razorpayKeyId,
        amount: razorpayOrder.amount,
        currency: razorpayOrder.currency || 'INR',
        name: 'LayerForge',
        description: `Order #${order._id.slice(-6)}`,
        order_id: razorpayOrder.id,
        prefill: {
          name: customer?.username || '',
          email: customer?.email || '',
        },
        notes: {
          layerforge_order_id: order._id,
        },
        handler: async function (rzpResponse) {
          paymentHandled = true;
          await verifyOrderPayment({
            paymentId: rzpResponse.razorpay_payment_id,
            orderId: rzpResponse.razorpay_order_id || razorpayOrder.id,
            signature: rzpResponse.razorpay_signature,
          });
        },
        modal: {
          ondismiss: async function () {
            if (!paymentHandled) {
              await syncOrderWithRazorpay(order._id);
            }
          },
        },
        theme: {
          color: '#2563EB',
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', function (failureResponse) {
        paymentHandled = true;
        const reason =
          failureResponse?.error?.description ||
          failureResponse?.error?.reason ||
          'Payment failed in Razorpay.';
        setStatusMessage({ type: 'error', text: reason });
      });
      rzp.open();
    } catch (error) {
      const msg =
        error.response?.status === 401
          ? 'Please sign in using the profile menu in the top-right before checking out.'
          : error.response?.data?.message || 'Something went wrong while placing your order.';
      setStatusMessage({ type: 'error', text: msg });
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#071126] px-4 py-10 sm:px-6 text-zinc-100">
      <div className="mx-auto max-w-5xl">
        <div className="mb-8 border-b border-blue-400/20 pb-6">
          <p className="font-mono text-xs uppercase tracking-widest text-yellow-400">Checkout</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Shopping Cart
          </h1>
        </div>

        {statusMessage && (
          <div
            className={`mb-6 rounded-xl border p-4 text-sm ${
              statusMessage.type === 'success'
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                : 'border-red-500/40 bg-red-500/10 text-red-300'
            }`}
          >
            <p>{statusMessage.text}</p>
            {statusMessage.type === 'success' && (
              <Link href="/orders" className="mt-2 inline-block text-xs font-semibold text-white underline">
                View Your Orders &rarr;
              </Link>
            )}
          </div>
        )}

        {cart.length === 0 ? (
          <div className="rounded-2xl border border-blue-400/20 bg-[#0d1c3d] p-12 text-center">
            <p className="text-base text-zinc-300">Your cart is currently empty.</p>
            <Link
              href="/products"
              className="mt-5 inline-block rounded-lg bg-yellow-400 px-5 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-yellow-300 transition-colors"
            >
              Browse Catalog
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-3">
              {cart.map((item) => (
                <div
                  key={item._id}
                  className="flex items-center justify-between gap-4 rounded-xl border border-blue-400/20 bg-[#0d1c3d] p-4 sm:p-5"
                >
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-semibold text-white sm:text-base">
                      {item.title}
                    </h3>
                    <p className="mt-1 font-mono text-sm text-zinc-400 tabular-nums">
                      ₹{Number(item.price).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex items-center rounded-lg border border-white/10 bg-[#071126]">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item._id, item.quantity - 1)}
                        className="px-3 py-1.5 text-sm text-zinc-300 hover:text-white"
                      >
                        -
                      </button>
                      <span className="px-2 font-mono text-sm font-medium text-white tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item._id, item.quantity + 1)}
                        className="px-3 py-1.5 text-sm text-zinc-300 hover:text-white"
                      >
                        +
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item._id)}
                      className="text-xs font-medium text-red-400 hover:text-red-300"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-blue-400/20 bg-[#0d1c3d] p-6 space-y-5">
                <h2 className="text-base font-semibold text-white">Order Summary</h2>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                    Shipping Address
                  </label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full rounded-lg border border-white/10 bg-[#071126] px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-yellow-400/60 focus:outline-none"
                    placeholder="Enter your delivery address"
                  />
                </div>

                <div className="border-t border-blue-400/20 pt-4 flex items-center justify-between">
                  <span className="text-sm text-zinc-400">Total Payable</span>
                  <span className="font-mono text-2xl font-bold text-white tabular-nums">
                    ₹{total.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleCheckout}
                  className="w-full rounded-lg bg-yellow-400 py-3 text-sm font-semibold text-zinc-950 hover:bg-yellow-300 transition-colors disabled:opacity-50"
                  disabled={cart.length === 0 || processing || verifying}
                >
                  {verifying
                    ? 'Verifying Payment...'
                    : processing
                      ? 'Preparing Checkout...'
                      : 'Proceed to Razorpay Checkout'}
                </button>
              </div>
            </div>
          </div>
        )}

        {sandboxOrder && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
            <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#0d1c3d] p-6 text-white space-y-4 shadow-2xl">
              <h2 className="text-xl font-bold">LayerForge Checkout</h2>
              <p className="font-mono text-sm text-zinc-300 tabular-nums">
                Order #{sandboxOrder.order._id.slice(-6)} &middot; Total ₹{sandboxOrder.order.totalAmount.toFixed(2)}
              </p>
              <p className="text-xs text-zinc-400">
                Confirm payment to complete order verification and generate your invoice.
              </p>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() =>
                    verifyOrderPayment({
                      paymentId: `pay_sim_${Date.now()}`,
                      orderId: sandboxOrder.razorpayOrder.id,
                      signature: 'sandbox_verified',
                    })
                  }
                  className="flex-1 rounded-lg bg-yellow-400 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-yellow-300 transition-colors"
                >
                  Complete Payment
                </button>
                <button
                  type="button"
                  onClick={() => setSandboxOrder(null)}
                  className="rounded-lg border border-white/10 px-4 py-2.5 text-sm text-zinc-300 hover:bg-white/[0.05] transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
