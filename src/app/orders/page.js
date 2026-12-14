'use client';

import { useEffect, useState, useCallback } from 'react';
import axios from 'axios';
import { getBackendUrl } from '@/lib/backendUrl';

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [authRequired, setAuthRequired] = useState(false);
  const [syncingId, setSyncingId] = useState(null);
  const [syncNotice, setSyncNotice] = useState('');

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${getBackendUrl()}/customer/orderHistory`, {
        withCredentials: true,
      });
      const history = res.data?.data?.orderHistory;
      setOrders(Array.isArray(history) ? history : []);
      setAuthRequired(false);
    } catch (err) {
      if (err.response?.status === 401) {
        setAuthRequired(true);
      } else {
        console.error('Error fetching orders:', err);
      }
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
    const handleAuthChange = () => fetchOrders();
    window.addEventListener('layerforge-auth-change', handleAuthChange);
    return () => window.removeEventListener('layerforge-auth-change', handleAuthChange);
  }, [fetchOrders]);

  const handleSyncPayment = async (orderId) => {
    setSyncingId(orderId);
    setSyncNotice('');
    try {
      const res = await axios.post(
        `${getBackendUrl()}/order/sync/${orderId}`,
        {},
        { withCredentials: true }
      );
      if (res.data?.data) {
        setOrders((prev) => prev.map((o) => (o._id === orderId ? res.data.data : o)));
      }
      setSyncNotice(res.data?.message || 'Checked Razorpay payment status.');
    } catch (err) {
      setSyncNotice(err.response?.data?.message || 'Unable to verify payment status right now.');
    } finally {
      setSyncingId(null);
    }
  };

  const getStatusClass = (status) => {
    switch (status?.toLowerCase()) {
      case 'delivered':
      case 'paid':
        return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300';
      case 'cancelled':
        return 'border-red-500/30 bg-red-500/10 text-red-300';
      default:
        return 'border-amber-400/30 bg-amber-400/10 text-amber-300';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#080a0f] px-4 py-10 sm:px-6">
        <div className="mx-auto max-w-5xl space-y-4 animate-pulse">
          <div className="h-9 w-48 rounded bg-white/10" />
          {[1, 2].map((i) => (
            <div key={i} className="h-44 rounded-xl border border-white/[0.08] bg-[#11151d]" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#080a0f] px-4 py-10 sm:px-6 text-zinc-100">
      <div className="mx-auto max-w-5xl">
        <div className="mb-8 border-b border-white/[0.08] pb-6">
          <p className="font-mono text-xs uppercase tracking-widest text-amber-400">
            Fulfillment &amp; Invoices
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Your Orders
          </h1>
        </div>

        {syncNotice && (
          <div className="mb-6 rounded-xl border border-sky-500/40 bg-sky-500/10 p-4 text-sm text-sky-200">
            {syncNotice}
          </div>
        )}

        {authRequired ? (
          <div className="rounded-2xl border border-white/[0.08] bg-[#11151d] p-12 text-center text-sm text-zinc-300">
            Please sign in using the profile menu in the top-right to view your order history.
          </div>
        ) : orders.length === 0 ? (
          <div className="rounded-2xl border border-white/[0.08] bg-[#11151d] p-12 text-center text-sm text-zinc-400">
            You haven&apos;t placed any orders yet.
          </div>
        ) : (
          <div className="space-y-6">
            {orders.map((order) => (
              <div
                key={order._id}
                className="rounded-2xl border border-white/[0.08] bg-[#11151d] p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
                  <div>
                    <h2 className="font-mono text-base font-semibold text-white">
                      Order #{order._id.slice(-6)}
                    </h2>
                    <p className="mt-1 text-xs text-zinc-400">
                      Placed {new Date(order.orderDate).toLocaleDateString()} &middot; {order.address}
                    </p>
                    <p className="mt-1 font-mono text-xs text-zinc-400">
                      Payment: <span className="text-zinc-200">{order.paymentStatus || 'Pending'}</span>
                    </p>
                  </div>
                  <span
                    className={`rounded-md border px-2.5 py-1 font-mono text-xs uppercase tracking-wider ${getStatusClass(
                      order.status
                    )}`}
                  >
                    {order.status}
                  </span>
                </div>

                <div className="divide-y divide-white/[0.06] py-3">
                  {order.items.map((item, idx) => (
                    <div
                      key={`item-${order._id}-${idx}`}
                      className="flex items-center justify-between py-3"
                    >
                      <div className="flex items-center gap-3.5">
                        <img
                          src={item.thumbnail || '/images/product-printing.jpg'}
                          alt={item.productName}
                          referrerPolicy="no-referrer"
                          className="h-12 w-12 rounded-lg border border-white/10 object-cover bg-[#080a0f]"
                        />
                        <div>
                          <p className="text-sm font-medium text-white">{item.productName}</p>
                          <p className="font-mono text-xs text-zinc-400 tabular-nums">
                            Qty: {item.quantity}
                          </p>
                        </div>
                      </div>
                      <p className="font-mono text-sm font-medium text-zinc-200 tabular-nums">
                        ₹{item.subtotal}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="border-t border-white/[0.08] pt-4 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-6 text-sm">
                    <span className="text-zinc-400">
                      Items: <strong className="font-mono text-white tabular-nums">{order.totalItems}</strong>
                    </span>
                    <span className="text-zinc-400">
                      Total:{' '}
                      <strong className="font-mono text-white tabular-nums">₹{order.totalAmount}</strong>
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    {order.invoice && (
                      <a
                        href={order.invoice}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20"
                      >
                        Download Invoice
                      </a>
                    )}
                    {order.paymentStatus !== 'Paid' && order.mode === 'live' && (
                      <button
                        type="button"
                        onClick={() => handleSyncPayment(order._id)}
                        disabled={syncingId === order._id}
                        className="rounded-lg bg-amber-400 px-3.5 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-amber-300 transition-colors disabled:opacity-50"
                      >
                        {syncingId === order._id ? 'Checking Razorpay...' : 'Verify Payment Status'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
