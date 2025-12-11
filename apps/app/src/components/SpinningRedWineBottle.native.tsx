// src/components/SpinningRedWineBottle.native.tsx (native) - reusable bottle tinted for red wine
import React from 'react';
import GenericModelViewer from './GenericModelViewer';

const MODEL = require('../../assets/ReusableBottle.glb');

type Props = {
  size?: number;
  initialRotation?: [number, number, number];
  autoRotate?: boolean;
  autoRotateSpeed?: number;
};

export default function SpinningRedWineBottle({
  size = 140,
  initialRotation = [-Math.PI / 8, 0, 0],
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
      positionOffset={[0, -0.05, 0]}
      colorOverride="#7c1f1f"
    />
  );
}
