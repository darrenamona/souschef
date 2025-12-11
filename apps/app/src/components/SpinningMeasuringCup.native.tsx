// src/components/SpinningMeasuringCup.native.tsx (native wrapper)
import React from 'react';
import GenericModelViewer from './GenericModelViewer';

const MODEL = require('../../assets/MeasuringCup.glb');

type Props = {
  size?: number;
  initialRotation?: [number, number, number];
  autoRotate?: boolean;
  autoRotateSpeed?: number;
};

export default function SpinningMeasuringCup({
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
      colorOverride="#ffffff"
      lightIntensity={1.2}
    />
  );
}
