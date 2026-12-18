'use client';

import axios from 'axios';
import { useState } from 'react';
import { getBackendUrl } from '@/lib/backendUrl';

const PILLARS = [
  {
    code: '01',
    title: 'Design for Additive Manufacturing',
    description:
      'Wall thickness audits, lattice lightweighting, overhang mitigation, and tolerance stack reviews.',
  },
  {
    code: '02',
    title: 'Material & Process Selection',
    description:
      'Match thermal, chemical, and tensile specs across PA12-CF, SLA photopolymers, ASA, and PETG.',
  },
  {
    code: '03',
    title: 'Batch Production Scaling',
    description:
      'Transition seamlessly from functional prototypes to repeatability-verified ISO 9001:2015 batches.',
  },
];

export default function ConsultancyPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setFeedback(null);

    try {
      const res = await axios.post(
        `${getBackendUrl()}/mail/send`,
        {
          name,
          email,
          message,
        },
        { withCredentials: true }
      );

      setFeedback({
        type: 'success',
        text: res.data?.message || 'Consultation inquiry sent successfully!',
      });

      setName('');
      setEmail('');
      setMessage('');
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error.response?.data?.message || 'Failed to send email. Please try again.',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#071126] px-4 py-10 sm:px-6 text-zinc-100">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 border-b border-blue-400/20 pb-6">
          <p className="font-mono text-xs uppercase tracking-widest text-yellow-400">
            Engineering Advisory
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Consultancy Services
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-zinc-400">
            Work with our application engineers on tolerances, enclosures, materials, and production tooling.
          </p>
        </div>

        <div className="mb-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          {PILLARS.map((item) => (
            <div
              key={item.code}
              className="rounded-xl border border-blue-400/20 bg-[#0d1c3d] p-6"
            >
              <span className="font-mono text-xs font-semibold text-yellow-400">{item.code}</span>
              <h2 className="mt-3 text-lg font-semibold text-white">{item.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-zinc-400">{item.description}</p>
            </div>
          ))}
        </div>

        <div className="rounded-2xl border border-blue-400/20 bg-[#0d1c3d] p-6 sm:p-8">
          <h2 className="text-xl font-semibold text-white mb-1">Schedule a Consultation</h2>
          <p className="text-xs text-zinc-400 mb-6">
            Send your project requirements and our engineering team will respond via email.
          </p>

          {feedback && (
            <div
              className={`mb-5 rounded-xl border p-3.5 text-sm ${
                feedback.type === 'success'
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                  : 'border-red-500/40 bg-red-500/10 text-red-300'
              }`}
            >
              {feedback.text}
            </div>
          )}

          <form className="grid grid-cols-1 gap-5 md:grid-cols-2" onSubmit={handleSubmit}>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-300">Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-[#071126] px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-yellow-400/60 focus:outline-none"
                placeholder="Your full name"
                required
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-300">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-[#071126] px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-yellow-400/60 focus:outline-none"
                placeholder="you@company.com"
                required
              />
            </div>
            <div className="md:col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-zinc-300">Project Details</label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-[#071126] px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-yellow-400/60 focus:outline-none"
                rows="4"
                placeholder="Describe tolerances, target materials, batch size, or timeline..."
                required
              />
            </div>
            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={loading}
                className="rounded-lg bg-yellow-400 px-6 py-3 text-sm font-semibold text-zinc-950 hover:bg-yellow-300 transition-colors disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? 'Sending Inquiry...' : 'Request Consultation'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
