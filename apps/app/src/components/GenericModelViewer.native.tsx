import React, { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { Canvas, useFrame } from '@react-three/fiber/native';
import { Group, Box3, Vector3, Mesh, MeshStandardMaterial, Color, DoubleSide } from 'three';
import { Asset } from 'expo-asset';
import * as FileSystem from 'expo-file-system';

type Props = {
  obj?: any; 
  glb?: any; 
  mtl?: any;
  size?: number;
  initialRotation?: [number, number, number];
  autoRotate?: boolean;
  autoRotateSpeed?: number;
  normalizeScale?: number;
};

function RotatingModel({
  object,
  initialRotation = [0, 0, 0],
  autoRotate = true,
  autoRotateSpeed = 0.01,
}: {
  object: Group;
  initialRotation?: [number, number, number];
  autoRotate?: boolean;
  autoRotateSpeed?: number;
}) {
  const ref = useRef<Group>(null!);

  useEffect(() => {
    if (ref.current) {
      ref.current.rotation.set(...initialRotation);
    }
  }, []);

  useFrame(() => {
    if (autoRotate && ref.current) ref.current.rotation.y += autoRotateSpeed;
  });

  return (
    <group ref={ref} position={[0, 0.2, 0]}>
      <primitive object={object} />
    </group>
  );
}

export default function GenericModelViewer({
  obj,
  glb,
  mtl,
  size = 140,
  initialRotation,
  autoRotate = true,
  autoRotateSpeed = 0.01,
  normalizeScale,
}: Props) {
  const [model, setModel] = useState<Group | null>(null);

  useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        if (!obj && !glb) throw new Error('No model provided');

        // GLB path (GLTFLoader)
        if (glb) {
          const glbAsset = Asset.fromModule(glb);
          if (!glbAsset.localUri) await glbAsset.downloadAsync();
          const glbUri = glbAsset.localUri ?? glbAsset.uri;
          if (!glbUri) throw new Error('No URI for GLB asset');

          let arrayBuffer: ArrayBuffer;
          try {
            const res = await fetch(glbUri as any);
            arrayBuffer = await res.arrayBuffer();
          } catch {
            const b64 = await FileSystem.readAsStringAsync(glbUri, { encoding: 'base64' as any });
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

          const { GLTFLoader } = require('three/examples/jsm/loaders/GLTFLoader');
          const loader = new GLTFLoader();

          await new Promise<void>((resolve, reject) => {
            loader.parse(arrayBuffer, '', (gltf: any) => {
              try {
                const root: Group = gltf.scene;
                const sizeVec = new Vector3();
                const center = new Vector3();

                root.updateMatrixWorld(true);
                let box = new Box3().setFromObject(root);
                box.getSize(sizeVec);
                box.getCenter(center);
                root.position.sub(center);

                root.updateMatrixWorld(true);
                box = new Box3().setFromObject(root);
                box.getSize(sizeVec);
                const maxDim = Math.max(sizeVec.x, sizeVec.y, sizeVec.z) || 1;
                const target = typeof normalizeScale === 'number' ? normalizeScale : 2.2;
                const scale = target / maxDim;
                root.scale.setScalar(scale);

                root.updateMatrixWorld(true);
                box = new Box3().setFromObject(root);
                box.getCenter(center);
                root.position.sub(center);

                try {
                  root.traverse((child: any) => {
                    if ((child as Mesh).isMesh) {
                      const mesh = child as Mesh;
                      if (!mesh.material) {
                        mesh.material = new MeshStandardMaterial({
                          color: new Color('#9ca3af'),
                          metalness: 0.2,
                          roughness: 0.45,
                        });
                      }
                    }
                  });
                } catch {}

                if (mounted) setModel(root);
                resolve();
              } catch (err) {
                reject(err);
              }
            }, reject);
          });
          return;
        }

        const objAsset = Asset.fromModule(obj as any);
        if (!objAsset.localUri) await objAsset.downloadAsync();

        const objUri = objAsset.localUri ?? objAsset.uri;

        let mtlText: string | null = null;
        if (mtl) {
          const mtlAsset = Asset.fromModule(mtl);
          if (!mtlAsset.localUri) await mtlAsset.downloadAsync();
          mtlText = await FileSystem.readAsStringAsync(mtlAsset.localUri!, {
            encoding: 'utf8' as any,
          });
        }

        const objText = await FileSystem.readAsStringAsync(objUri!, {
          encoding: 'utf8' as any,
        });

        const { MTLLoader } = require('three/examples/jsm/loaders/MTLLoader');
        const { OBJLoader } = require('three/examples/jsm/loaders/OBJLoader');

        let materials = null;
        if (mtlText) {
          const mtlLoader = new MTLLoader();
          materials = mtlLoader.parse(mtlText, '');
          materials.preload();
        }

        const objLoader = new OBJLoader();
        if (materials) objLoader.setMaterials(materials);

        const parsed: Group = objLoader.parse(objText);

        const box = new Box3().setFromObject(parsed);
        const sizeVec = new Vector3();
        const center = new Vector3();
        box.getSize(sizeVec);
        box.getCenter(center);
        parsed.position.sub(center);

        const maxDim = Math.max(sizeVec.x, sizeVec.y, sizeVec.z) || 1;
        const target = typeof normalizeScale === 'number' ? normalizeScale : 1.8;
        parsed.scale.setScalar(target / maxDim);

        parsed.traverse((child: any) => {
          if (child.isMesh) {
            const mats = Array.isArray(child.material)
              ? child.material
              : [child.material];
            mats.forEach((m: any) => {
              m.side = DoubleSide;
              m.opacity = 1;
              m.transparent = false;
              m.needsUpdate = true;
            });
          }
        });

        if (mounted) setModel(parsed);
      } catch (e) {
        console.warn('Native model load failed', e);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [obj, glb, mtl, normalizeScale]);

  return (
    <View
      style={{
        width: size,
        height: size,
        backgroundColor: '#f8fafc',
        borderRadius: 16,
        overflow: 'hidden',
      }}
    >
      {model && (
        <Canvas style={{ flex: 1 }} camera={{ position: [0, 0, 3] }}>
          <ambientLight intensity={0.6} />
          <directionalLight position={[3, 3, 3]} />
          <RotatingModel
            object={model}
            initialRotation={initialRotation}
            autoRotate={autoRotate}
            autoRotateSpeed={autoRotateSpeed}
          />
        </Canvas>
      )}
    </View>
  );
}
