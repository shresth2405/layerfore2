'use client';

import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import axios from 'axios';
import { getBackendUrl } from '@/lib/backendUrl';

const ModelViewer = dynamic(() => import('@/components/ModelViewer'), {
  ssr: false,
});

export default function ThreeDPrintingPage() {
  const [file, setFile] = useState(null);
  const [fileUrl, setFileUrl] = useState(null);
  const [material, setMaterial] = useState('');
  const [color, setColor] = useState('');
  const [infill, setInfill] = useState('');
  const [layerHeight, setLayerHeight] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [feedback, setFeedback] = useState(null);

  const onDrop = useCallback((acceptedFiles) => {
    const droppedFile = acceptedFiles[0];
    if (droppedFile) {
      setFile(droppedFile);
      setFileUrl(URL.createObjectURL(droppedFile));
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'model/stl': ['.stl'],
      'model/obj': ['.obj'],
      'model/gltf-binary': ['.glb'],
      'model/gltf+json': ['.gltf'],
    },
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback(null);

    if (!file || !material || !color || !infill || !layerHeight) {
      setFeedback({ type: 'error', text: 'Please fill all fields and upload a 3D model file.' });
      return;
    }

    const formData = new FormData();
    formData.append('material', material);
    formData.append('color', color);
    formData.append('infill', infill);
    formData.append('layerHeight', layerHeight);
    formData.append('Three_D_file', file);

    try {
      setUploading(true);
      setUploadProgress(0);
      const res = await axios.post(`${getBackendUrl()}/request/create`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        withCredentials: true,
        onUploadProgress: (evt) => {
          if (evt.total) {
            setUploadProgress(Math.round((evt.loaded * 100) / evt.total));
          }
        },
      });

      const estimate = res.data?.data?.estimatedPrice;
      setFeedback({
        type: 'success',
        text: `Request submitted successfully! Estimated quote: ₹${estimate}.`,
      });

      setFile(null);
      setFileUrl(null);
      setMaterial('');
      setColor('');
      setInfill('');
      setLayerHeight('');
    } catch (err) {
      console.error('Upload failed:', err);
      const msg =
        err.response?.status === 401
          ? 'Please sign in using the profile menu in the top-right before submitting a request.'
          : err.response?.data?.message || 'Upload failed. Please try again.';
      setFeedback({ type: 'error', text: msg });
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  return (
    <div className="min-h-screen bg-[#071126] px-4 py-10 sm:px-6 text-zinc-100">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 border-b border-blue-400/20 pb-6">
          <p className="font-mono text-xs uppercase tracking-widest text-yellow-400">
            Custom Fabrication
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            3D Printing Services
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-zinc-400">
            Upload your CAD mesh for live 3D inspection and receive an instant print quotation.
          </p>
        </div>

        {feedback && (
          <div
            className={`mb-6 rounded-xl border p-4 text-sm ${
              feedback.type === 'success'
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                : 'border-red-500/40 bg-red-500/10 text-red-300'
            }`}
          >
            <p>{feedback.text}</p>
            {feedback.type === 'success' && (
              <Link href="/quote" className="mt-2 inline-block text-xs font-semibold text-white underline">
                View Quotations &rarr;
              </Link>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div
              {...getRootProps({ className: 'dropzone' })}
              className={`cursor-pointer rounded-2xl border-2 border-dashed p-10 text-center transition-colors ${
                isDragActive
                  ? 'border-yellow-400 bg-yellow-400/10'
                  : 'border-white/15 bg-[#0d1c3d] hover:border-white/30'
              }`}
            >
              <input {...getInputProps()} />
              <div className="pointer-events-none flex flex-col items-center">
                <svg className="mb-3 h-9 w-9 text-yellow-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M12 16V4m0 0l-4 4m4-4l4 4" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <p className="text-sm font-medium text-zinc-100">
                  {isDragActive
                    ? 'Drop your 3D model file here'
                    : 'Drag & drop your 3D model, or click to browse'}
                </p>
                <p className="mt-1 font-mono text-xs text-zinc-400">
                  Supported formats: STL, OBJ, GLTF, GLB
                </p>
              </div>
            </div>

            {file && fileUrl && (
              <div className="mt-6 overflow-hidden rounded-2xl border border-blue-400/20 bg-[#0d1c3d] p-4">
                <div className="mb-3 flex items-center justify-between text-xs">
                  <span className="font-mono text-emerald-300">Loaded: {file.name}</span>
                  <span className="font-mono text-zinc-400 tabular-nums">
                    {(file.size / 1024).toFixed(1)} KB
                  </span>
                </div>
                <ModelViewer url={fileUrl} />
              </div>
            )}
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-blue-400/20 bg-[#0d1c3d] p-6">
              <h2 className="text-lg font-semibold text-white mb-1">Print Parameters</h2>
              <p className="text-xs text-zinc-400 mb-5">Configure material, finish, and density.</p>

              <form className="space-y-4" onSubmit={handleSubmit}>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-300">Material</label>
                  <input
                    type="text"
                    value={material}
                    onChange={(e) => setMaterial(e.target.value)}
                    className="w-full rounded-lg border border-white/10 bg-[#071126] px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-yellow-400/60 focus:outline-none"
                    placeholder="e.g. PA12-CF, PLA, ABS, PETG"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-300">Color</label>
                  <input
                    type="text"
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    className="w-full rounded-lg border border-white/10 bg-[#071126] px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-yellow-400/60 focus:outline-none"
                    placeholder="e.g. Matte Black, Amber"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-zinc-300">Infill (%)</label>
                    <input
                      type="number"
                      value={infill}
                      onChange={(e) => setInfill(e.target.value)}
                      className="w-full rounded-lg border border-white/10 bg-[#071126] px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-yellow-400/60 focus:outline-none tabular-nums"
                      placeholder="e.g. 20"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-zinc-300">Layer Height (mm)</label>
                    <input
                      type="number"
                      step="0.05"
                      value={layerHeight}
                      onChange={(e) => setLayerHeight(e.target.value)}
                      className="w-full rounded-lg border border-white/10 bg-[#071126] px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-yellow-400/60 focus:outline-none tabular-nums"
                      placeholder="e.g. 0.2"
                    />
                  </div>
                </div>

                {uploading && (
                  <div className="space-y-1.5 pt-1">
                    <div className="flex justify-between font-mono text-xs text-zinc-400 tabular-nums">
                      <span>Uploading geometry...</span>
                      <span>{uploadProgress}%</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full bg-yellow-400 transition-[width] duration-150"
                        style={{ width: `${Math.max(uploadProgress, 8)}%` }}
                      />
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={uploading}
                  className="w-full rounded-lg bg-yellow-400 py-3 text-sm font-semibold text-zinc-950 hover:bg-yellow-300 transition-colors disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {uploading ? 'Submitting Request...' : 'Submit Print Request'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
