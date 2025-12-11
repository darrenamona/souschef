// src/components/SpinningGroundBeef.native.tsx (native) - pink-tinted rice model as proxy for ground beef
import React from 'react';
import GenericModelViewer from './GenericModelViewer';

const MODEL = require('../../assets/Rice.glb');

type Props = {
  size?: number;
  initialRotation?: [number, number, number];
  autoRotate?: boolean;
  autoRotateSpeed?: number;
};

export default function SpinningGroundBeef({
  size = 140,
  initialRotation = [Math.PI / 10, 0, 0],
  autoRotate = true,
  autoRotateSpeed = 0.01,
}: Props) {
  return (
    <GenericModelViewer
      glb={MODEL}
      size={size}
      initialRotation={initialRotation}
      autoRotate={autoRotate}
      autoRotateSpeed={autoRotateSpeed}
      normalizeScale={2.2}
      colorOverride="#f3a3a3" // light pink/red
      lightIntensity={1.0}
    />
  );
}
