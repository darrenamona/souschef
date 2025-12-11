// src/components/SpinningToaster.native.tsx (native wrapper)
import React from 'react';
import GenericModelViewer from './GenericModelViewer';

const OBJ_ASSET = require('../../assets/Toaster.obj');
const MTL_ASSET = require('../../assets/Toaster.mtl');

type Props = {
  size?: number;
  initialRotation?: [number, number, number];
  autoRotate?: boolean;
  autoRotateSpeed?: number;
};

export default function SpinningToaster({
  size = 140,
  initialRotation = [0, 0, 0],
  autoRotate = true,
  autoRotateSpeed = 0.01,
}: Props) {
  return (
    <GenericModelViewer
      obj={OBJ_ASSET}
      mtl={MTL_ASSET}
      size={size}
      initialRotation={initialRotation}
      autoRotate={autoRotate}
      autoRotateSpeed={autoRotateSpeed}
      normalizeScale={2}
      positionOffset={[0, 0.7, 0]}
      objectRotation={[-Math.PI / 2, 0, Math.PI]}
    />
  );
}
