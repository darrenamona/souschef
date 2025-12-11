// src/components/SpinningCube.tsx
import React, { useRef, useEffect } from 'react';
import { View, Platform } from 'react-native';
import { Canvas, useFrame } from '@react-three/fiber/native';
import { Mesh } from 'three';

function RotatingCube() {
  const meshRef = useRef<Mesh>(null!);

  // rotate only horizontally (Y-axis)
  useFrame(() => {
    if (meshRef.current) {
      meshRef.current.rotation.y += 0.01;
    }
  });

  return (
    <mesh ref={meshRef} position={[0, 0.2, 0]}>
        <boxGeometry args={[1.4, 1.4, 1.4]} />  {/* slightly larger cube */}
        <meshStandardMaterial color="#2563eb" />
    </mesh>
  );
}

export default function SpinningCube() {
  // fixed container dimensions are critical!
  const SIZE = 140;

  return (
    <View
      style={{
        width: SIZE,
        height: SIZE,
        backgroundColor: '#f8fafc',
        borderRadius: 16,
        overflow: 'hidden',
      }}
    >
      <Canvas
        style={{ flex: 1 }}
        camera={{ position: [0, 0, 3] }}
      >
        <ambientLight intensity={0.6} />
        <directionalLight position={[3, 3, 3]} />
        <RotatingCube />
      </Canvas>
    </View>
  );
}
