// Entry for public/contribute/vendor/three-tools.js (built by scripts/build-contribute-vendor.mjs).
// Only the upload page loads it; the game never does.
export * as THREE from 'three';
export { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
export { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
export { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
export { MTLLoader } from 'three/addons/loaders/MTLLoader.js';
export { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
export { OrbitControls } from 'three/addons/controls/OrbitControls.js';
export { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
