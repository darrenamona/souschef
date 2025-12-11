// src/components/SpinningButter.native.tsx (native wrapper)
import React, { useRef } from 'react';
import { View, StyleSheet } from 'react-native';
import { Canvas, useFrame } from '@react-three/fiber/native';

type Props = {
  size?: number;
  initialRotation?: [number, number, number];
  autoRotate?: boolean;
  autoRotateSpeed?: number;
};

function RotatingButter({
  initialRotation = [Math.PI / 10, 0, 0],
  autoRotate = true,
  autoRotateSpeed = 0.01,
}: {
  initialRotation?: [number, number, number];
  autoRotate?: boolean;
  autoRotateSpeed?: number;
}) {
  const meshRef = useRef<any>(null);

  React.useEffect(() => {
    if (meshRef.current) {
      meshRef.current.rotation.set(...initialRotation);
    }
  }, [initialRotation]);

  useFrame(() => {
    if (autoRotate && meshRef.current) {
      meshRef.current.rotation.y += autoRotateSpeed;
    }
  });

  return (
    <group position={[0, 0.2, 0]}>
      <mesh ref={meshRef}>
        {/* Long rectangular box: width=1, height=0.5, depth=0.5 to look like a stick of butter */}
        <boxGeometry args={[1, 0.5, 0.5]} />
        <meshStandardMaterial color="#f4e5a1" />
      </mesh>
      <ambientLight intensity={0.8} />
      <directionalLight position={[3, 3, 3]} intensity={0.6} />
    </group>
  );
}

export default function SpinningButter({
  size = 140,
  initialRotation = [Math.PI / 10, 0, 0],
  autoRotate = true,
  autoRotateSpeed = 0.01,
}: Props) {
  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Canvas camera={{ position: [0, 0, 3] }}>
        <RotatingButter
          initialRotation={initialRotation}
          autoRotate={autoRotate}
          autoRotateSpeed={autoRotateSpeed}
        />
      </Canvas>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#f8fafc',
    borderRadius: 16,
    overflow: 'hidden',
  },
});
