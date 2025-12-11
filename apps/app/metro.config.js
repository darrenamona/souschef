const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Allow bundling of GLB models
const addExt = (ext) => {
  if (!config.resolver.assetExts.includes(ext)) config.resolver.assetExts.push(ext);
};
addExt('glb');
addExt('obj');
addExt('mtl');

module.exports = config;
