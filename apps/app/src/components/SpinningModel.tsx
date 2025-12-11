// src/components/SpinningModel.tsx
import React, { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { Canvas, useFrame } from '@react-three/fiber/native';
import { Group, Box3, Vector3, Mesh, MeshStandardMaterial, Color } from 'three';
import { Asset } from 'expo-asset';
import * as FileSystem from 'expo-file-system';

const MODEL = require('../../assets/Pot.glb');

function RotatingModel({ object }: { object: Group }) {
  const groupRef = useRef<Group>(null!);
  // Give the pot a slight downward tilt (~30°)
  useEffect(() => {
    if (groupRef.current) {
      groupRef.current.rotation.x = Math.PI / 6; // +30 degrees (opposite tilt)
    }
  }, []);
  useFrame(() => {
    if (groupRef.current) groupRef.current.rotation.y += 0.01;
  });
  return (
    // Keep pivot at origin; we'll center the object itself
    <group ref={groupRef} position={[0, 0.25, 0]}>
      <primitive object={object} />
    </group>
  );
}

export default function SpinningModel() {
  const SIZE = 140;
  const [sceneObj, setSceneObj] = useState<Group | null>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const asset = Asset.fromModule(MODEL);
        if (!asset.localUri) await asset.downloadAsync();
        const uri = asset.localUri ?? asset.uri;
        if (!uri) throw new Error('No URI for GLB asset');

        // Load binary GLB data
        let arrayBuffer: ArrayBuffer;
        try {
          // fetch works on web and often on native for file://
          const res = await fetch(uri as any);
          arrayBuffer = await res.arrayBuffer();
        } catch {
          // Fallback: read as base64 via FileSystem, then decode without relying on atob
          const b64 = await FileSystem.readAsStringAsync(uri!, { encoding: 'base64' as any });
          const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=';
          const output: number[] = [];
          let i = 0;
          while (i < b64.length) {
            const enc1 = chars.indexOf(b64.charAt(i++));
            const enc2 = chars.indexOf(b64.charAt(i++));
            const enc3 = chars.indexOf(b64.charAt(i++));
            const enc4 = chars.indexOf(b64.charAt(i++));
            const chr1 = (enc1 << 2) | (enc2 >> 4);
            const chr2 = ((enc2 & 15) << 4) | (enc3 >> 2);
            const chr3 = ((enc3 & 3) << 6) | enc4;
            output.push(chr1);
            if (enc3 !== 64) output.push(chr2);
            if (enc4 !== 64) output.push(chr3);
          }
          arrayBuffer = new Uint8Array(output).buffer;
        }

        // Parse GLB via GLTFLoader
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const { GLTFLoader } = require('three/examples/jsm/loaders/GLTFLoader');
        const loader = new GLTFLoader();
        await new Promise<void>((resolve, reject) => {
          loader.parse(arrayBuffer, '', (gltf: any) => {
            try {
              const root: Group = gltf.scene;
              // Normalize: center around pivot, scale, re-center
              const size = new Vector3();
              const center = new Vector3();

              // Initial center
              root.updateMatrixWorld(true);
              let box = new Box3().setFromObject(root);
              box.getSize(size);
              box.getCenter(center);
              root.position.sub(center);

              // Scale to target footprint
              root.updateMatrixWorld(true);
              box = new Box3().setFromObject(root);
              box.getSize(size);
              const maxDim = Math.max(size.x, size.y, size.z) || 1;
              const target = 2.4;
              const scale = target / maxDim;
              root.scale.setScalar(scale);

              // Re-center after scaling (avoid orbiting when rotating parent)
              root.updateMatrixWorld(true);
              box = new Box3().setFromObject(root);
              box.getCenter(center);
              root.position.sub(center);

              // Preserve original GLB materials; only lightly sanitize if missing
              try {
                root.traverse((child: any) => {
                  if ((child as Mesh).isMesh) {
                    const mesh = child as Mesh;
                    if (!mesh.material) {
                      mesh.material = new MeshStandardMaterial({ color: new Color('#9ca3af') });
                    }
                  }
                });
              } catch {}

              if (mounted) setSceneObj(root);
              resolve();
            } catch (e) {
              reject(e);
            }
          }, reject);
        });
      } catch (e) {
        console.warn('Failed to load/parse GLB asset', e);
      }
    })();
    return () => { mounted = false; };
  }, []);

  return (
    <View style={{ width: SIZE, height: SIZE, backgroundColor: '#f8fafc', borderRadius: 16, overflow: 'hidden' }}>
      {sceneObj && (
        <Canvas style={{ flex: 1 }} camera={{ position: [0, 0, 3] }}>
          <ambientLight intensity={0.6} />
          <directionalLight position={[3, 3, 3]} />
          <RotatingModel object={sceneObj} />
        </Canvas>
      )}
    </View>
  );
}
