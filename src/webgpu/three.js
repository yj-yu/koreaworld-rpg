// The 'three' the opt-in WebGPU build sees. Game code keeps using the WebGLRenderer names.
export * from 'three/webgpu';
export { ShaderChunk } from 'three/src/renderers/shaders/ShaderChunk.js';
export { RenderTarget as WebGLRenderTarget } from 'three/webgpu';
export { GameRenderer as WebGLRenderer } from './renderer.js';
export { GlslMaterial as ShaderMaterial } from './glsl-material.js';
export { ReadyPMREM as PMREMGenerator } from './renderer.js';
// WebGPU has no point size. Same interface, one quad per point.
export { Points } from './ports/sky-points.js';
export { UniformsUtils } from 'three/src/renderers/shaders/UniformsUtils.js';
