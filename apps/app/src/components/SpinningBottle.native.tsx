// src/components/SpinningBottle.native.tsx (native wrapper)
import React from 'react';
import GenericModelViewer from './GenericModelViewer';

const BOTTLE_OBJ = require('../../assets/Bottle.obj');

type Props = {
  size?: number;
  initialRotation?: [number, number, number];
  autoRotate?: boolean;
  autoRotateSpeed?: number;
};

export default function SpinningBottle({
  size = 140,
  initialRotation = [-Math.PI / 6, 0, 0],
  autoRotate = true,
  autoRotateSpeed = 0.01,
}: Props) {
  return (
    <GenericModelViewer
      obj={BOTTLE_OBJ}
      size={size}
      initialRotation={initialRotation}
      autoRotate={autoRotate}
      autoRotateSpeed={autoRotateSpeed}
      normalizeScale={40}
      positionOffset={[0, -0.1, 0]}
      colorOverride="#3f8c3f"
    />
  );
}
