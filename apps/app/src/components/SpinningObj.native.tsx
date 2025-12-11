// src/components/SpinningObj.native.tsx
// Native-only OBJ viewer with identical size/spin/background as SpinningCube
import React, { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { Canvas, useFrame } from '@react-three/fiber/native';
import { Group, Box3, Vector3, Mesh, MeshStandardMaterial, Color } from 'three';
import { Asset } from 'expo-asset';
import * as FileSystem from 'expo-file-system';

const MODEL = require('../../assets/spoon.obj');

function RotatingObj({ object }: { object: Group }) {
  const groupRef = useRef<Group>(null!);

  // Keep top/bottom upright; no tilt
  useEffect(() => {
    if (groupRef.current) {
      // No initial tilt; object stays upright
      groupRef.current.rotation.set(0, 0, 0);
    }
  }, []);

  useFrame(() => {
    if (groupRef.current) groupRef.current.rotation.y += 0.01; // spin around vertical axis
  });

  return (
    <group ref={groupRef} position={[0, 0.2, 0]}>
      <primitive object={object} scale={[1.4, 1.4, 1.4]} />
    </group>
  );
}

export default function SpinningObj() {
  const SIZE = 140; // same container size/background
  const [object, setObject] = useState<Group | null>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const asset = Asset.fromModule(MODEL);
        if (!asset.localUri) await asset.downloadAsync();
        const uri = asset.localUri ?? asset.uri ?? null;
        if (!uri) throw new Error('No URI for OBJ asset');

        // Read OBJ file text reliably on native (file:// or content://)
        const data = await FileSystem.readAsStringAsync(uri, { encoding: 'utf8' as any });
        // Lazy import to avoid bundling surprises
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const { OBJLoader } = require('three/examples/jsm/loaders/OBJLoader');
        const loader = new OBJLoader();
        const parsed: Group = loader.parse(data);
        // Align longest dimension to Y so the spoon is upright
        try {
          let box = new Box3().setFromObject(parsed);
          const size = new Vector3();
          box.getSize(size);
          if (size.x >= size.y && size.x >= size.z) {
            // X is longest: rotate around Z to map X -> Y
            parsed.rotateZ(Math.PI / 2);
          } else if (size.z >= size.x && size.z >= size.y) {
            // Z is longest: rotate around X to map Z -> Y
            parsed.rotateX(-Math.PI / 2);
          }
          // Ensure "top" faces upward: flip around Z if model is inverted
          parsed.rotateZ(Math.PI);
          // Re-center and scale to target size
          box = new Box3().setFromObject(parsed);
          const newSize = new Vector3();
          const center = new Vector3();
          box.getSize(newSize);
          box.getCenter(center);
          parsed.position.sub(center);
          const maxDim = Math.max(newSize.x, newSize.y, newSize.z) || 1;
          const target = 1.4; // match cube visual footprint
          const scale = target / maxDim;
          parsed.scale.setScalar(scale);
        } catch {}

        // Apply a brown material to all meshes
        try {
          const brown = new Color('#C0C0C0');
          const mat = new MeshStandardMaterial({ color: brown, roughness: 0.85, metalness: 0.1 });
          parsed.traverse((child: any) => {
            if ((child as Mesh).isMesh) {
              const mesh = child as Mesh;
              mesh.material = mat;
            }
          });
        } catch {}
        if (mounted) setObject(parsed);
      } catch (e) {
        console.warn('Failed to load/parse OBJ asset', e);
      }
    })();
    return () => { mounted = false; };
  }, []);

  return (
    <View style={{ width: SIZE, height: SIZE, backgroundColor: '#f8fafc', borderRadius: 16, overflow: 'hidden' }}>
      {object && (
        <Canvas style={{ flex: 1 }} camera={{ position: [0, 0, 3] }}>
          <ambientLight intensity={0.6} />
          <directionalLight position={[3, 3, 3]} />
          <RotatingObj object={object} />
        </Canvas>
      )}
    </View>
  );
}
