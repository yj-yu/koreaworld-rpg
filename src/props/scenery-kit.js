// Stable export names for the shared helper worker. Vite reuses the page's
// vendor chunk. No second copy of the engine and no renderer in the worker.
export {
  BoxGeometry, BufferAttribute, BufferGeometry, CircleGeometry, Color,
  CylinderGeometry, DoubleSide, Float32BufferAttribute, Matrix3, Matrix4,
  Mesh, MeshStandardMaterial, PlaneGeometry, Quaternion, SphereGeometry, SRGBColorSpace, Vector3,
} from '../three-ns.js';
export { default as loaderTypes } from '../gltf-three.js';
