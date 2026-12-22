// A GLSL ShaderMaterial cannot run on WebGPURenderer. Each one is replaced by its
// port in ports.js. One without a port is hidden and listed, never drawn wrong.
import { NodeMaterial } from 'three/webgpu';
import { findPort, missing } from './ports.js';

export class GlslMaterial extends NodeMaterial {
  constructor({ uniforms = {}, vertexShader = '', fragmentShader = '', defines, extensions, glslVersion, ...rest } = {}) {
    super();
    this.isGlslMaterial = true;
    this.uniforms = uniforms;
    this.defines = defines ?? {};
    this.vertexShader = vertexShader;
    this.fragmentShader = fragmentShader;
    this.fog = this.lights = false; // ShaderMaterial defaults
    this.setValues(rest);
    const port = findPort(this);
    if (port) port(this);
    else this.markUnported();
  }
  markUnported() {
    if (this.fragmentShader) missing(this.name || Object.keys(this.uniforms).join(',') || this.fragmentShader.slice(0, 60));
    // Material.visible is honoured by the renderer without touching the mesh.
    Object.defineProperty(this, 'visible', { get: () => false, set() {}, configurable: true });
  }
  clone() { return new this.constructor({}).copy(this); }
  copy(source) {
    super.copy(source);
    this.uniforms = Object.fromEntries(Object.entries(source.uniforms).map(([k, u]) => [k, { value: u.value?.clone && !u.value.isTexture ? u.value.clone() : u.value }]));
    this.defines = { ...source.defines };
    this.vertexShader = source.vertexShader; this.fragmentShader = source.fragmentShader;
    const port = findPort(this);
    if (port) port(this);
    return this;
  }
}
