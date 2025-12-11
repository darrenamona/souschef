// src/components/SpinningPot.native.tsx
import React from 'react';
import GenericModelViewer from './GenericModelViewer';

const OBJ_ASSET = require('../../assets/Pot.obj');
const MTL_ASSET = require('../../assets/Pot.mtl');

export default function SpinningPot() {
  return (
    <GenericModelViewer
      obj={OBJ_ASSET}
      mtl={MTL_ASSET}
      size={140}
      initialRotation={[Math.PI / 6, 0, 0]}
      autoRotate={true}
      autoRotateSpeed={0.01}
    />
  );
}
