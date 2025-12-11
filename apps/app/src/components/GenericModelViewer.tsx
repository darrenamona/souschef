import React, { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { Canvas, useFrame } from '@react-three/fiber';
import { Group, Box3, Vector3, Mesh, MeshStandardMaterial, Color, DoubleSide } from 'three';
import { Asset } from 'expo-asset';

type Props = {
  obj?: any; // OBJ
  glb?: any; // GLB
  mtl?: any;
  size?: number;
  initialRotation?: [number, number, number];
  autoRotate?: boolean;
  autoRotateSpeed?: number;
  normalizeScale?: number;
  colorOverride?: string; // Hex color to override model material color
  positionOffset?: [number, number, number]; // Manual position adjustment
  lightIntensity?: number; // Ambient light intensity (default: 0.6)
  objectRotation?: [number, number, number]; // Rotation applied to the parsed object itself before centering
};

function RotatingModel({
  object,
  initialRotation = [0, 0, 0],
  autoRotate = true,
  autoRotateSpeed = 0.01,
  positionOffset = [0, 0.2, 0],
}: {
  object: Group;
  initialRotation?: [number, number, number];
  autoRotate?: boolean;
  autoRotateSpeed?: number;
  positionOffset?: [number, number, number];
}) {
  const ref = useRef<Group>(null!);

  useEffect(() => {
    if (ref.current) ref.current.rotation.set(...initialRotation);
  }, []);

  useFrame(() => {
    if (autoRotate && ref.current) ref.current.rotation.y += autoRotateSpeed;
  });

  return (
    <group ref={ref} position={positionOffset}>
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
  colorOverride,
  positionOffset,
  lightIntensity = 0.6,
  objectRotation,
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

          const res = await fetch(glbUri);
          const arrayBuffer = await res.arrayBuffer();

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

                // Only traverse if we need to modify materials
                if (colorOverride) {
                  try {
                    root.traverse((child: any) => {
                      if ((child as Mesh).isMesh) {
                        const mesh = child as Mesh;
                        const material = mesh.material as MeshStandardMaterial;
                        if (material) {
                          material.color = new Color(colorOverride);
                        }
                      }
                    });
                  } catch {}
                }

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
        const mtlAsset = mtl ? Asset.fromModule(mtl) : null;

        if (!objAsset.localUri) await objAsset.downloadAsync();
        if (mtlAsset && !mtlAsset.localUri) await mtlAsset.downloadAsync();

        const objUri = objAsset.localUri ?? objAsset.uri;
        const mtlUri = mtlAsset ? mtlAsset.localUri ?? mtlAsset.uri : null;

        const [objText, mtlText] = await Promise.all([
          fetch(objUri).then((r) => r.text()),
          mtlUri ? fetch(mtlUri).then((r) => r.text()) : Promise.resolve(null),
        ]);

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

        // Apply object rotation before centering (for models that need reorientation)
        if (objectRotation) {
          parsed.rotateX(objectRotation[0]);
          parsed.rotateY(objectRotation[1]);
          parsed.rotateZ(objectRotation[2]);
        }

        const box = new Box3().setFromObject(parsed);
        const sizeVec = new Vector3();
        const center = new Vector3();
        box.getSize(sizeVec);
        box.getCenter(center);
        parsed.position.sub(center);

        const maxDim = Math.max(sizeVec.x, sizeVec.y, sizeVec.z) || 1;
        const target = typeof normalizeScale === 'number' ? normalizeScale : 100;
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
        console.warn('Web model load failed', e);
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
          <ambientLight intensity={lightIntensity} />
          <directionalLight position={[3, 3, 3]} />
          <RotatingModel
            object={model}
            initialRotation={initialRotation}
            autoRotate={autoRotate}
            autoRotateSpeed={autoRotateSpeed}
            positionOffset={positionOffset}
          />
        </Canvas>
      )}
    </View>
  );
}
