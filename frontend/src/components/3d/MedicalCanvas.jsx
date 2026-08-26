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

export default function MedicalCanvas() {
  return (
    <div className="w-full h-full relative cursor-grab active:cursor-grabbing">
      <Canvas camera={{ position: [0, 0, 7], fov: 45 }}>
        <ambientLight intensity={0.7} />
        <directionalLight position={[10, 10, 5]} intensity={1.5} color="#ffffff" />
        <pointLight position={[-10, -10, -10]} intensity={0.8} color="#14b8a6" />

        <Float speed={2} rotationIntensity={0.3} floatIntensity={0.5}>
          <DnaStrand />
        </Float>

        <FloatingOrbs />

        <OrbitControls enableZoom={false} enablePan={false} autoRotate autoRotateSpeed={0.5} maxPolarAngle={Math.PI / 1.5} minPolarAngle={Math.PI / 3} />
      </Canvas>
    </div>
  );
}
