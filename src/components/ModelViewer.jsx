'use client';

import { useRef, useState, useEffect, Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera } from '@react-three/drei';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader';
import * as THREE from 'three';

function Model({ url, color = '#facc15' }) {
  const meshRef = useRef();
  const [geometry, setGeometry] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!url) return;
    let active = true;
    const loader = new STLLoader();

    loader.load(
      url,
      (loadedGeometry) => {
        if (!active) return;
        loadedGeometry.center();
        loadedGeometry.computeBoundingBox();

        const box = loadedGeometry.boundingBox;
        const size = new THREE.Vector3();
        box.getSize(size);

        const maxDim = Math.max(size.x, size.y, size.z) || 1;
        const scale = 95 / maxDim;

        loadedGeometry.scale(scale, scale, scale);
        loadedGeometry.computeVertexNormals();
        setGeometry(loadedGeometry);
        setError(null);
      },
      undefined,
      (err) => {
        if (!active) return;
        console.error('Error loading STL from URL:', err);
        setError('Failed to load model');
      }
    );

    return () => {
      active = false;
    };
  }, [url]);

  if (error) {
    return (
      <mesh>
        <boxGeometry args={[32, 32, 32]} />
        <meshStandardMaterial color="#facc15" wireframe />
      </mesh>
    );
  }

  if (!geometry) return null;

  return (
    <mesh ref={meshRef} geometry={geometry} rotation={[-Math.PI / 5, Math.PI / 6, 0]}>
      <meshStandardMaterial
        color={color}
        roughness={0.35}
        metalness={0.45}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

function LoadingSpinner() {
  return (
    <mesh>
      <boxGeometry args={[28, 28, 28]} />
      <meshStandardMaterial color="#3b82f6" wireframe />
    </mesh>
  );
}

export default function ModelViewer({ url, height = 'h-[380px]', color = '#facc15' }) {
  return (
    <div className={`w-full ${height} bg-[#091530] blueprint-grid rounded-xl overflow-hidden relative border border-blue-400/20`}>
      <Canvas dpr={[1, 2]}>
        <PerspectiveCamera makeDefault position={[0, 0, 155]} fov={45} />
        <ambientLight intensity={0.7} />
        <directionalLight position={[90, 120, 100]} intensity={1.6} color="#ffffff" />
        <directionalLight position={[-100, -60, -80]} intensity={0.85} color="#3b82f6" />
        <pointLight position={[0, 90, 60]} intensity={0.9} color="#fef08a" />
        <Suspense fallback={<LoadingSpinner />}>
          {url && <Model url={url} color={color} />}
        </Suspense>
        <OrbitControls
          autoRotate
          autoRotateSpeed={1.8}
          enableZoom={true}
          enablePan={false}
          minDistance={70}
          maxDistance={230}
        />
      </Canvas>
    </div>
  );
}
