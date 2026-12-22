// WebGPURenderer behind the calls the game makes on WebGLRenderer.
// Three falls back to its own WebGL 2 backend when the browser has no WebGPU.
import { Mesh, PMREMGenerator, RenderTarget, WebGPURenderer } from 'three/webgpu';
import { portPatch } from './ports.js';

// The few raw GL calls left outside the ported modules only pace frames or
// upload into WebGL textures. Report a live, idle context and do nothing.
const idleGL = canvas => new Proxy({ canvas, isContextLost: () => false, getParameter: () => null }, {
  get: (o, k) => k in o ? o[k] : typeof k === 'string' && k === k.toUpperCase() ? 0 : () => null,
});

// Rooftops, archetypes and far landmarks fill a mesh's multi-draw list themselves
// instead of using BatchedMesh. WebGPU has no multi-draw, so it reads merged lists.
Mesh.prototype._updateDrawParameters = function (camera, geometry, material, format) {
  this._multiDrawBytesPerElement = geometry.index ? geometry.index.array.BYTES_PER_ELEMENT : 1;
  if (format !== 'merged') return;
  const S = this._multiDrawStarts, C = this._multiDrawCounts;
  const s = this._mergedDrawStarts ||= [], c = this._mergedDrawCounts ||= [], n = this._mergedDrawInstanceCounts ||= [];
  let k = 0;
  for (let i = 0; i < this._multiDrawCount; i++) {
    if (k && s[k - 1] === S[i] && c[k - 1] === C[i]) n[k - 1]++;
    else { s[k] = S[i]; c[k] = C[i]; n[k++] = 1; }
  }
  this._mergedDrawCount = k;
};

let ready = null;
// main.js draws with the renderer as soon as its module body runs.
export const rendererReady = () => ready;

export class GameRenderer extends WebGPURenderer {
  constructor(options = {}) {
    // ?gpu=gl forces the WebGL 2 backend. ?gpu=target draws into a texture for tests:
    // headless Chromium loses its software WebGPU device when it presents a canvas.
    const pick = globalThis.location && new URLSearchParams(location.search).get('gpu');
    super({ ...options, forceWebGL: pick === 'gl' });
    const library = this.library, convert = library.fromMaterial.bind(library);
    library.fromMaterial = material => {
      const node = convert(material);
      if (node && node !== material) portPatch(node, material, this);
      return node;
    };
    this.extensions = { has: () => false, get: () => null };
    this.properties = { get: () => ({}), has: () => false };
    this.state = { bindTexture() {}, pixelStorei() {} };
    this.idleGL = idleGL(options.canvas);
    // Existing tools read the program list. WebGPU pipelines are not exposed.
    this.info.programs ??= [];
    if (pick === 'target') this.setOutputRenderTarget(new RenderTarget(960, 540));
    globalThis.__koopRenderer = this;
    ready = this.init();
  }
  // The last picture as RGBA rows, bottom row last.
  async readOutput() {
    const t = this.getOutputRenderTarget();
    return { width: t.width, height: t.height, data: await this.readRenderTargetPixelsAsync(t, 0, 0, t.width, t.height) };
  }
  getContext() { return this.idleGL; }
  getContextAttributes() { return { antialias: this.samples > 0 }; }
  render(scene, camera) { if (this.initialized) super.render(scene, camera); }
  get compile() { return () => new Set(); }
  async compileAsync(...a) { await ready; return super.compileAsync(...a); }
  initTexture(texture) { if (this.initialized) super.initTexture(texture); }
}

// The sky probe asks for a 128 texel cube, half of what Three defaults to.
export class ReadyPMREM extends PMREMGenerator {}
