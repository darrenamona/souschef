// Simple spinning celery block (web)
import React, { useRef } from 'react';
import { View, StyleSheet } from 'react-native';
import { Canvas, useFrame } from '@react-three/fiber';

type Props = {
  size?: number;
  initialRotation?: [number, number, number];
  autoRotate?: boolean;
  autoRotateSpeed?: number;
};

function RotatingCelery({
  initialRotation = [Math.PI / 12, 0, 0],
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
        {/* Tall slender block to represent a celery stalk */}
        <boxGeometry args={[0.4, 1.2, 0.4]} />
        <meshStandardMaterial color="#4caf50" />
      </mesh>
      <ambientLight intensity={0.8} />
      <directionalLight position={[3, 3, 3]} intensity={0.6} />
    </group>
  );
}

export default function SpinningCelery({
  size = 140,
  initialRotation = [Math.PI / 12, 0, 0],
  autoRotate = true,
  autoRotateSpeed = 0.01,
}: Props) {
  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Canvas camera={{ position: [0, 0, 3] }}>
        <RotatingCelery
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
