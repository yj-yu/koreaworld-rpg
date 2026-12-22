// WebGPURenderer behind the calls the game makes on WebGLRenderer.
// Three falls back to its own WebGL 2 backend when the browser has no WebGPU.
import { Mesh, PMREMGenerator, RenderTarget, WebGPURenderer } from 'three/webgpu';
import { portPatch } from './ports.js';
import { createPicture } from './pipeline.js';
import { useCityLights } from './light/city-lights.js';
import { softCoverage } from './light/coverage.js';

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
    // The temporal pass in pipeline.js smooths edges, so the canvas needs no samples of its own.
    super({ ...options, antialias: false, forceWebGL: pick === 'gl' });
    useCityLights();
    const library = this.library, convert = library.fromMaterial.bind(library);
    library.fromMaterial = material => {
      const node = convert(material);
      if (node && node !== material) {
        portPatch(node, material, this);
        if (this.main && material.alphaToCoverage) softCoverage(node);
      }
      return node;
    };
    this.extensions = { has: () => false, get: () => null };
    this.properties = { get: () => ({}), has: () => false };
    this.state = { bindTexture() {}, pixelStorei() {} };
    this.idleGL = idleGL(options.canvas);
    // Existing tools read the program list. WebGPU pipelines are not exposed.
    this.info.programs ??= [];
    if (pick === 'target') this.setOutputRenderTarget(new RenderTarget(960, 540));
    // Small extra renderers, such as portrait previews, draw directly.
    if (globalThis.__koopRenderer) { this.init(); return; }
    globalThis.__koopRenderer = this;
    this.main = true; this.picture = null; this.sun = null;
    // Shadows stay on for every tier. Phone code and the low setting turn them off for the old renderer.
    Object.defineProperty(this.shadowMap, 'enabled', { get: () => this.picture?.shadows ?? true, set() {} });
    ready = this.init().then(() => {
      this.picture = createPicture(this);
      if (this.sun) this.picture.setSun(this.sun);
    });
  }
  setSun(light) { this.sun = light; this.picture?.setSun(light); }
  // The tier owns the resolution. Requests from the game are answered with the current value.
  setPixelRatio(ratio) { super.setPixelRatio(this.main ? this.picture?.pixelRatio ?? ratio : ratio); }
  applyPixelRatio(ratio) { super.setPixelRatio(ratio); }
  // The last picture as RGBA rows, bottom row last.
  async readOutput() {
    const t = this.getOutputRenderTarget();
    return { width: t.width, height: t.height, data: await this.readRenderTargetPixelsAsync(t, 0, 0, t.width, t.height) };
  }
  getContext() { return this.idleGL; }
  // The temporal pass covers thin alpha the way samples do, see light/coverage.js.
  getContextAttributes() { return { antialias: this.main === true || this.samples > 0 }; }
  render(scene, camera) {
    if (!this.initialized) return;
    if (this.picture?.takes(scene, camera) && this.picture.render(scene, camera)) return;
    super.render(scene, camera);
  }
  get compile() { return () => new Set(); }
  get targetState() { return [this.getRenderTarget(), this.getActiveCubeFace(), this.getActiveMipmapLevel(), this.getMRT()]; }
  // One compile at a time. Three keeps the state of only one, and two together restore each other's render target.
  compileAsync(object, camera, scene = null) {
    // The game asks twice, with shadows on and off. Here both are the same work.
    if (this.waiting?.object === object) return this.waiting.turn;
    const turn = this.compileNext(object, camera, scene);
    this.waiting = { object, turn };
    queueMicrotask(() => { this.waiting = null; });
    return turn;
  }
  compileNext(object, camera, scene) {
    const run = () => super.compileAsync(object, camera, scene);
    const turn = (this.compiling || Promise.resolve()).then(() => ready).then(() => {
      this.outside = this.targetState;
      try { return this.picture ? this.picture.compile(object, camera, scene, run) : run(); }
      finally { this.outside = null; }
    });
    this.compiling = turn.catch(() => {});
    // Arriving somewhere waits for this. A slow driver must not hold the player: the rest is built while drawing.
    return Promise.race([turn, new Promise(done => setTimeout(done, 2500))]);
  }
  // Three starts the first object while the world texture is still set for the compile, and finishes it later.
  // Putting that texture back then would send every later frame into it, and the canvas would freeze.
  _beginPreCompile(state) {
    state.before = state.item && this.outside || this.targetState;
    super._beginPreCompile(state);
  }
  _finishPreCompile() {
    const [target, face, level, outputs] = this._precompilationState.before;
    super._finishPreCompile();
    this.setRenderTarget(target, face, level);
    this.setMRT(outputs);
  }
  initTexture(texture) { if (this.initialized) super.initTexture(texture); }
}

// The sky probe asks for a 128 texel cube, half of what Three defaults to.
export class ReadyPMREM extends PMREMGenerator {}
