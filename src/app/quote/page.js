'use client';

import { useEffect, useState, useCallback } from 'react';
import axios from 'axios';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { getBackendUrl } from '@/lib/backendUrl';

const ModelViewer = dynamic(() => import('../../components/ModelViewer'), {
  ssr: false,
});

export default function QuotationPage() {
  const [quotations, setQuotations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modelUrl, setModelUrl] = useState(null);

  const getQuote = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await axios.get(`${getBackendUrl()}/request/getByCustomer`, {
        withCredentials: true,
      });
      setQuotations(response.data.data || []);
    } catch (err) {
      if (err.response?.status === 401) {
        setError('Please sign in using the profile menu in the top-right to view your quotations.');
      } else {
        console.error('Error fetching quotations:', err);
        setError('Failed to fetch quotations');
      }
      setQuotations([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    getQuote();
    const handleAuthChange = () => getQuote();
    window.addEventListener('layerforge-auth-change', handleAuthChange);
    return () => window.removeEventListener('layerforge-auth-change', handleAuthChange);
  }, [getQuote]);

  return (
    <div className="min-h-screen bg-[#071126] px-4 py-10 sm:px-6 text-zinc-100">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-blue-400/20 pb-6">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-yellow-400">
              Print Requests
            </p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Quotations
            </h1>
          </div>
          <Link
            href="/3d-printing"
            className="rounded-lg bg-yellow-400 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-yellow-300 transition-colors"
          >
            New 3D Print Quote
          </Link>
        </div>

        {loading && (
          <div className="h-56 rounded-2xl border border-blue-400/20 bg-[#0d1c3d] animate-pulse" />
        )}

        {error && (
          <div className="rounded-2xl border border-yellow-400/30 bg-yellow-400/10 p-6 text-sm text-yellow-200">
            {error}
          </div>
        )}

        {!loading && !error && quotations.length === 0 && (
          <div className="rounded-2xl border border-blue-400/20 bg-[#0d1c3d] p-12 text-center text-sm text-zinc-400">
            No print quotations found yet. Upload a CAD mesh to receive an estimate.
          </div>
        )}

        {!loading && quotations.length > 0 && (
          <div className="overflow-x-auto rounded-2xl border border-blue-400/20 bg-[#0d1c3d]">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b border-blue-400/20 bg-[#091530] font-mono text-xs uppercase tracking-wider text-blue-200">
                <tr>
                  <th className="px-4 py-3.5">Model</th>
                  <th className="px-4 py-3.5">Material</th>
                  <th className="px-4 py-3.5">Color</th>
                  <th className="px-4 py-3.5">Infill</th>
                  <th className="px-4 py-3.5">Layer</th>
                  <th className="px-4 py-3.5">Estimate</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Date</th>
                  <th className="px-4 py-3.5">Quotation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {quotations.map((q) => (
                  <tr key={q._id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3">
                      {q.product?.file ? (
                        <button
                          type="button"
                          onClick={() => setModelUrl(q.product.file)}
                          className="font-medium text-sky-400 hover:underline"
                        >
                          Inspect 3D
                        </button>
                      ) : (
                        'N/A'
                      )}
                    </td>
                    <td className="px-4 py-3 text-zinc-200">{q.product?.material || 'N/A'}</td>
                    <td className="px-4 py-3 text-zinc-300">{q.product?.color || 'N/A'}</td>
                    <td className="px-4 py-3 font-mono text-zinc-300 tabular-nums">
                      {q.product?.infill ? `${q.product.infill}%` : 'N/A'}
                    </td>
                    <td className="px-4 py-3 font-mono text-zinc-300 tabular-nums">
                      {q.product?.layerHeight ? `${q.product.layerHeight} mm` : 'N/A'}
                    </td>
                    <td className="px-4 py-3 font-mono font-medium text-yellow-300 tabular-nums">
                      {q.estimatedPrice ? `₹${q.estimatedPrice}` : 'Pending'}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs uppercase text-zinc-300">
                      {q.status || 'N/A'}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-zinc-400 tabular-nums">
                      {q.createdAt ? new Date(q.createdAt).toLocaleDateString() : 'N/A'}
                    </td>
                    <td className="px-4 py-3">
                      {q.quotation ? (
                        <a
                          href={q.quotation}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sky-400 hover:underline"
                        >
                          View Quote
                        </a>
                      ) : (
                        <span className="text-zinc-500">Pending</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {modelUrl && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4">
            <div className="relative w-full max-w-4xl rounded-2xl border border-white/10 bg-[#0d1c3d] p-4 shadow-2xl">
              <div className="mb-3 flex items-center justify-between border-b border-blue-400/20 pb-3">
                <p className="font-mono text-xs uppercase tracking-wider text-zinc-300">
                  Uploaded CAD Model
                </p>
                <button
                  type="button"
                  className="rounded-lg border border-white/10 px-3 py-1 text-xs font-medium text-zinc-300 hover:text-white"
                  onClick={() => setModelUrl(null)}
                >
                  Close
                </button>
              </div>
              <ModelViewer url={modelUrl} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
