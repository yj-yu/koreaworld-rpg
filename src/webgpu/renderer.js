// WebGPURenderer behind the calls the game makes on WebGLRenderer.
// Three falls back to its own WebGL 2 backend when the browser has no WebGPU.
import { PMREMGenerator, RenderTarget, WebGPURenderer } from 'three/webgpu';
import './draw-lists.js';
import { installVaryings } from './varyings.js';
import { installMeasure, timed } from './measure.js';
import { mayStart, watch } from './guard.js';
import { paintCells } from './cells.js';
import { paceBuilds } from './build-pace.js';
import { keepEnvironment } from './environment.js';
import { sharePictures } from './pictures.js';
import { packPictures } from './pack.js';
import { isHandheld } from './light/tiers.js';
import { forgetBuilders, releaseUploads, snugInstances } from './memory.js';
import { portPatch } from './ports.js';
import { displayColour } from './light/display.js';
import { createPicture } from './pipeline.js';
import { ownBuffer } from './people/buffers.js';
import { lackingOf, packingOf, writeLayer } from './people/pictures.js';
import { useCityLights } from './light/city-lights.js';
import { lightWithSky } from './light/sky-light.js';
import { softCoverage } from './light/coverage.js';

// The few raw GL calls left outside the ported modules only pace frames or
// upload into WebGL textures. Report a live, idle context and do nothing.
const idleGL = canvas => new Proxy({ canvas, isContextLost: () => false, getParameter: () => null }, {
  get: (o, k) => k in o ? o[k] : typeof k === 'string' && k === k.toUpperCase() ? 0 : () => null,
});

let ready = null;
// main.js draws with the renderer as soon as its module body runs.
export const rendererReady = () => ready;

export class GameRenderer extends WebGPURenderer {
  constructor(options = {}) {
    // ?gpu=gl forces the WebGL 2 backend. ?gpu=target draws into a texture for tests:
    // headless Chromium loses its software WebGPU device when it presents a canvas.
    const pick = globalThis.location && new URLSearchParams(location.search).get('gpu');
    // The temporal pass in pipeline.js smooths edges, so the main canvas needs no samples of its own. Small extra ones do.
    super({ ...options, antialias: !!globalThis.__koopRenderer && options.antialias === true, trackTimestamp: timed, forceWebGL: pick === 'gl' });
    useCityLights();
    const library = this.library, convert = library.fromMaterial.bind(library);
    library.fromMaterial = material => {
      const node = convert(material);
      this.read.add(material);
      if (node && node !== material) {
        lightWithSky(node, material);
        portPatch(node, material, this);
        if (this.main && material.toneMapped === false) node.outputNode = displayColour(node.outputNode, material);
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
    if (globalThis.__koopRenderer) { this.init().then(() => this.missed && this.render(...this.missed)); return; }
    globalThis.__koopRenderer = this;
    this.main = this.ownsPace = true; this.picture = null; this.sun = null;
    // Shadows stay on for every tier. Phone code and the low setting turn them off for the old renderer.
    Object.defineProperty(this.shadowMap, 'enabled', { get: () => this.picture?.shadows ?? true, set() {} });
    ready = mayStart().then(() => this.init()).then(() => {
      watch(this);
      this.builds = paceBuilds(this);
      // Phones only, as in the normal game. ?texpack=0 keeps the pictures whole.
      if (isHandheld() && this.shares && new URLSearchParams(location.search).get('texpack') !== '0') this.texPack = packPictures(this, this.shares);
      this.picture = createPicture(this);
      if (timed) installMeasure(this);
      if (this.sun) this.picture.setSun(this.sun);
    });
  }
  empty = new WeakSet();
  async init() { await super.init(); if (!this.shared) { this.shared = true; installVaryings(this.backend); forgetBuilders(this._nodes); this.release = releaseUploads(this._attributes, this.backend.isWebGPUBackend ? this : null); if (this.backend.isWebGPUBackend) { this.shares = sharePictures(this.backend); this.snug = snugInstances(this); } } return this; }
  setSun(light) { this.sun = light; this.picture?.setSun(light); }
  // The tier owns the resolution. Requests from the game are answered with the current value.
  setPixelRatio(ratio) { super.setPixelRatio(this.main ? this.picture?.pixelRatio ?? ratio : ratio); }
  applyPixelRatio(ratio) { super.setPixelRatio(ratio); }
  // The last picture as RGBA rows, bottom row last.
  async readOutput() {
    const t = this.getOutputRenderTarget();
    return { width: t.width, height: t.height, data: await this.readRenderTargetPixelsAsync(t, 0, 0, t.width, t.height) };
  }
  // For stills drawn aside (portraits, ID photo, garage), bottom row first like WebGL.
  async readStill(target, width, height, out) {
    const rows = await this.readRenderTargetPixelsAsync(target, 0, 0, width, height), wide = width * 4;
    if (!this.backend.isWebGPUBackend) out.set(rows);
    else for (let y = 0; y < height; y++) out.set(rows.subarray(y * wide, (y + 1) * wide), (height - 1 - y) * wide);
    return out;
  }
  getContext() { return this.idleGL; }
  // The temporal pass covers thin alpha the way samples do, see light/coverage.js.
  getContextAttributes() { return { antialias: this.main === true || this.samples > 0 }; }
  render(scene, camera) {
    // An exhibit on a canvas of its own draws only when something moves, so its first picture must not be lost.
    if (!this.initialized) { if (!this.main) this.missed = [scene, camera]; return; }
    // A step over the whole picture, one of twenty in each frame, has no cells, sky or tier of its own.
    if (scene.isQuadMesh) return super.render(scene, camera);
    this.missed = null;
    this.release();
    if (this.main) paintCells(this);
    if (keepEnvironment(scene)) this.picture?.refresh();
    if (this.picture?.takes(scene, camera) && this.picture.render(scene, camera)) return;
    super.render(scene, camera);
  }
  // The game draws several scenes over each other in draw(), with its usual calls. The first scene names the picture.
  layers(scenes, camera, draw) {
    const [scene, ...others] = scenes;
    this.release(); paintCells(this);
    if (scenes.map(s => keepEnvironment(s)).some(Boolean)) this.picture?.refresh();
    if (!this.initialized || this.picture?.takes(scene, camera) && this.picture.render(scene, camera, draw, others)) return;
    draw();
  }
  // Shadows are drawn first. A patch that moves its points itself (people, trees in the wind) says so only once it has
  // been read, and what stands outside the picture would never be read at all.
  read = new WeakSet();
  _getShadowNodes(material) {
    if (!material.isNodeMaterial && !material.castShadowPositionNode && Object.hasOwn(material, 'onBeforeCompile') && !this.read.has(material)) this.library.fromMaterial(material);
    return super._getShadowNodes(material);
  }
  // Pools of cars and people wait with no copy in them. The first draw still builds the shader.
  _renderObjectDirect(object, ...rest) {
    if (object.isInstancedMesh && object.count === 0) { if (this.empty.has(object)) return; this.empty.add(object); }
    if (this.builds?.waits(object, ...rest)) return;
    super._renderObjectDirect(object, ...rest);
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
    const place = object.isScene ? object : scene?.isScene ? scene : null;
    // Three tells the scene when it begins and not when it is done. Modules that shorten their lists for a picture, as the
    // metro entrances do, never got them back and ran out of entrances.
    const run = () => { try { return super.compileAsync(object, camera, scene); } finally { place?.onAfterRender(this, place, camera, null); } };
    const turn = (this.compiling || Promise.resolve()).then(() => ready).then(() => {
      this.outside = this.targetState; this.outsideContext = this.contextNode;
      keepEnvironment(scene || object);
      try { return this.picture ? this.picture.compile(object, camera, scene, run) : run(); }
      finally { this.outside = this.outsideContext = null; }
    });
    this.compiling = turn.catch(() => {});
    // Arriving somewhere waits for this. A slow driver must not hold the player: the rest is built while drawing.
    return Promise.race([turn, new Promise(done => setTimeout(done, 2500))]);
  }
  // Three starts the first object while the world texture is still set for the compile, and finishes it later.
  // Putting that texture back then would send every later frame into it, and the canvas would freeze.
  _beginPreCompile(state) {
    state.before = state.item && this.outside || this.targetState;
    // Three keeps the target for later objects but not the context, which is part of the name of a shader. Every shader
    // compiled ahead was then built with the wrong name, never used, and built again by the first picture.
    state.contextBefore = state.item && this.outsideContext || this.contextNode;
    if (state.item) this.contextNode = state.context; else state.context = this.contextNode;
    super._beginPreCompile(state);
  }
  _finishPreCompile() {
    const { before: [target, face, level, outputs], contextBefore } = this._precompilationState;
    super._finishPreCompile();
    this.contextNode = contextBefore;
    this.setRenderTarget(target, face, level);
    this.setMRT(outputs);
  }
  // WebGLRenderer copies a picture that was never uploaded straight from memory. Here it has to be uploaded first.
  // Lists of draws cost one object on WebGPU (draw-lists.js), so props may share a page as with multi-draw. The WebGL 2 fallback keeps separate meshes.
  get drawsLists() { return this.backend.isWebGPUBackend === true; }
  copyTextureToTexture(from, to, ...where) {
    if (from.version === 0 && from.image) { from.generateMipmaps = false; from.colorSpace = to.colorSpace; from.needsUpdate = true; }
    super.copyTextureToTexture(from, to, ...where);
  }
  // Asked by the realistic people, whose pictures lie in stacks that change layer by layer.
  get packing() { return packingOf(this.backend); }
  lacking() { return lackingOf(this.backend); }
  ownBuffer(attribute, index) { return ownBuffer(this, attribute, index); }
  writeLayer(texture, layer, levels) { writeLayer(this, texture, layer, levels); }
  initTexture(texture) { if (this.initialized) super.initTexture(texture); }
}

// The sky probe asks for a 128 texel cube, half of what Three defaults to.
export class ReadyPMREM extends PMREMGenerator {}
