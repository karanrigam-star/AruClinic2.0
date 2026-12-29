import React, { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Float, Sphere } from '@react-three/drei';
import * as THREE from 'three';

const DnaStrand = () => {
  const groupRef = useRef();

  useFrame((state, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.6;
      groupRef.current.rotation.x = Math.sin(state.clock.getElapsedTime() * 0.5) * 0.15;
    }
  });

  const count = 24;
  const radius = 1.2;
  const height = 6;

  const basePairs = Array.from({ length: count }).map((_, i) => {
    const y = (i / count - 0.5) * height;
    const angle = (i / count) * Math.PI * 4;
    const x1 = Math.cos(angle) * radius;
    const z1 = Math.sin(angle) * radius;
    const x2 = Math.cos(angle + Math.PI) * radius;
    const z2 = Math.sin(angle + Math.PI) * radius;

    return { y, x1, z1, x2, z2 };
  });

  return (
    <group ref={groupRef}>
      {basePairs.map((pair, idx) => (
        <group key={idx} position={[0, pair.y, 0]}>
          {/* Strand Node A */}
          <mesh position={[pair.x1, 0, pair.z1]}>
            <sphereGeometry args={[0.15, 16, 16]} />
            <meshStandardMaterial color="#14b8a6" emissive="#14b8a6" emissiveIntensity={0.6} roughness={0.2} />
          </mesh>

          {/* Strand Node B */}
          <mesh position={[pair.x2, 0, pair.z2]}>
            <sphereGeometry args={[0.15, 16, 16]} />
            <meshStandardMaterial color="#6366f1" emissive="#6366f1" emissiveIntensity={0.6} roughness={0.2} />
          </mesh>

          {/* Connecting Connector Bar */}
          <line>
            <bufferGeometry
              attach="geometry"
              onUpdate={(self) => {
                self.setFromPoints([
                  new THREE.Vector3(pair.x1, 0, pair.z1),
                  new THREE.Vector3(pair.x2, 0, pair.z2),
                ]);
              }}
            />
            <lineBasicMaterial attach="material" color="#94a3b8" transparent opacity={0.4} linewidth={2} />
          </line>
        </group>
      ))}
    </group>
  );
};

const FloatingOrbs = () => {
  const particlesRef = useRef();

  useFrame((state, delta) => {
    if (particlesRef.current) {
      particlesRef.current.rotation.y -= delta * 0.1;
    }
  });

  const positions = Array.from({ length: 40 }).map(() => ({
    x: (Math.random() - 0.5) * 12,
    y: (Math.random() - 0.5) * 10,
    z: (Math.random() - 0.5) * 8,
    scale: Math.random() * 0.1 + 0.05,
    color: Math.random() > 0.5 ? '#14b8a6' : '#818cf8',
  }));

  return (
    <group ref={particlesRef}>
      {positions.map((p, idx) => (
        <mesh key={idx} position={[p.x, p.y, p.z]} scale={p.scale}>
          <sphereGeometry args={[1, 12, 12]} />
          <meshBasicMaterial color={p.color} transparent opacity={0.6} />
        </mesh>
      ))}
    </group>
  );
};

function StaticDna() {
  return (
    <svg viewBox="0 0 280 360" className="w-full h-full" aria-hidden="true">
      <g transform="rotate(22 140 180)">
        {Array.from({ length: 41 }, (_, i) => {
          const y = 20 + i * 8;
          const x = 62 * Math.cos(i * Math.PI / 10);
          return <g key={i}>
            <line x1={140-x} y1={y} x2={140+x} y2={y} stroke="#2dd4bf" strokeWidth="3" opacity=".5" />
            <circle cx={140-x} cy={y} r="6" fill="#0d9488" />
            <circle cx={140+x} cy={y} r="6" fill="#38bdf8" />
          </g>;
        })}
      </g>
    </svg>
  );
}

class CanvasBoundary extends React.Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <StaticDna /> : this.props.children; }
}

export default function MedicalCanvas() {
  const [supported] = React.useState(() => {
    try {
      const gl = document.createElement('canvas').getContext('webgl2');
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
      return Boolean(gl);
    } catch { return false; }
  });
  if (!supported) return <StaticDna />;
  return (
    <div className="w-full h-full relative cursor-grab active:cursor-grabbing">
      <CanvasBoundary><Canvas camera={{ position: [0, 0, 7], fov: 45 }}>
        <ambientLight intensity={0.7} />
        <directionalLight position={[10, 10, 5]} intensity={1.5} color="#ffffff" />
        <pointLight position={[-10, -10, -10]} intensity={0.8} color="#14b8a6" />

        <Float speed={2} rotationIntensity={0.3} floatIntensity={0.5}>
          <DnaStrand />
        </Float>

        <FloatingOrbs />

        <OrbitControls enableZoom={false} enablePan={false} autoRotate autoRotateSpeed={0.5} maxPolarAngle={Math.PI / 1.5} minPolarAngle={Math.PI / 3} />
      </Canvas></CanvasBoundary>
    </div>
  );
}
