// WebGPURenderer behind the calls the game makes on WebGLRenderer.
// Three falls back to its own WebGL 2 backend when the browser has no WebGPU.
import { Material, Object3D, PMREMGenerator, RenderTarget, WebGPURenderer } from 'three/webgpu';
import { weakChip } from '../../public/lib/weak-chip.js';
import './draw-lists.js';
import { installVaryings } from './varyings.js';
import { installMeasure, timed } from './measure.js';
import { begin, leave, mayStart, watch } from './guard.js';
import { leanShaders, watchShaders } from './lean-wgsl.js';
import { openShelf } from './shelf.js';
import { paintCells } from './cells.js';
import { paceBuilds } from './build-pace.js';
import { keepEnvironment } from './environment.js';
import { holdPlaces, sharePictures } from './pictures.js';
import { packPictures } from './pack.js';
import { isHandheld } from './light/tiers.js';
import { keepPipelines } from './keep-pipelines.js';
import { forgetBuilders, forgetStrays, releaseUploads, snugInstances } from './memory.js';
import { portPatch, portShadow, whole } from './ports.js';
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

const NO_HOOK = Material.prototype.onBeforeRender, { onBeforeShadow: NO_SHADE } = Object3D.prototype;
let ready = null;
// main.js draws with the renderer as soon as its module body runs.
export const rendererReady = () => ready;

// Draws that may fail before a thing is left out for good, and how many such things a picture bears.
const TRIES = 3, MOST_BROKEN = 8;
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
    this.properties = { get: o => this.ahead.get(o) || {}, has: () => false };
    this.state = { bindTexture() {}, pixelStorei() {} };
    this.idleGL = idleGL(options.canvas);
    // Existing tools read the program list. WebGPU pipelines are not exposed.
    this.info.programs ??= [];
    if (pick === 'target') this.setOutputRenderTarget(new RenderTarget(960, 540));
    // Small extra renderers, such as portrait previews, draw directly.
    if (globalThis.__koopRenderer) { this.init().then(() => this.missed && this.render(...this.missed)); return; }
    globalThis.__koopRenderer = this;
    // The last step writes a full picture, so the page behind the canvas need not be blended in. Only the canvas is told:
    // clears of other pictures keep their alpha.
    this.backend.parameters.alpha = false;
    this.main = this.ownsPace = true; this.picture = null; this.sun = null;
    // Shadows stay on for every tier. Phone code and the low setting turn them off for the old renderer.
    Object.defineProperty(this.shadowMap, 'enabled', { get: () => this.picture?.shadows ?? true, set() {} });
    ready = mayStart().then(() => begin(() => this.init().then(() => {
      watch(this);
      this.builds = paceBuilds(this);
      // As in the normal game (main.js): ASTC on phones, BC7 and a stricter limit on computers. ?texpack=0 keeps the pictures whole.
      const handheld = isHandheld();
      if (this.shares && new URLSearchParams(location.search).get('texpack') !== '0') this.texPack = packPictures(this, this.shares, { handheld, limit: handheld ? undefined : 2e-4 });
      this.picture = createPicture(this);
      if (timed) installMeasure(this);
      if (this.sun) this.picture.setSun(this.sun);
      if (this.city) this.picture.setCity(this.city);
    })));
  }
  // Something the game draws into a target of its own while a picture is under way: one output, no shade from the picture.
  plain = this.contextNode;
  aside(draw) {
    const outputs = this.getMRT(), context = this.contextNode;
    this.setMRT(null); this.contextNode = this.plain;
    try { return draw(); } finally { this.setMRT(outputs); this.contextNode = context; }
  }
  empty = new WeakSet();
  async init() { await super.init(); if (!this.shared) { this.shared = true; installVaryings(this.backend); forgetBuilders(this._nodes); this.release = releaseUploads(this._attributes, this.backend.isWebGPUBackend ? this : null); if (this.backend.isWebGPUBackend) { if (this.main && new URLSearchParams(location.search).get('shelf') !== '0') this.shelf = openShelf(this.backend.device); leanShaders(this.backend); this.shaders = watchShaders(this.backend, name => leave('shader ' + name, true)); this.shares = sharePictures(this.backend); holdPlaces(this._textures, this.backend); this.snug = snugInstances(this); } this.keep = keepPipelines(this._pipelines); this.strays = forgetStrays(this._objects, this.backend); } return this; }
  // How many things of the last picture are left out because their shaders or pictures are not ready. 0 is a whole picture.
  get unfinished() { const a = this.asyncPipelines; return (a ? a.waiting + a.making : 0) + (this.builds?.skipped || 0); }
  // What the look of walls and the day sky needs from the game, for light/street-glass.js.
  setCity(city) { this.city = city; this.picture?.setCity(city); }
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
  weakChip() { return weakChip(this); }
  // The temporal pass covers thin alpha the way samples do, see light/coverage.js.
  getContextAttributes() { return { antialias: this.main === true || this.samples > 0 }; }
  render(scene, camera) {
    // An exhibit on a canvas of its own draws only when something moves, so its first picture must not be lost.
    if (!this.initialized) { if (!this.main) this.missed = [scene, camera]; return; }
    // A step over the whole picture, one of twenty in each frame, has no cells, sky or tier of its own.
    if (scene.isQuadMesh) return super.render(scene, camera);
    this.missed = null;
    this.release(); this.keep?.sweep(); this.strays?.sweep();
    if (this.main) paintCells(this);
    if (keepEnvironment(scene)) this.picture?.refresh();
    if (this.picture?.takes(scene, camera) && this.picture.render(scene, camera)) return;
    super.render(scene, camera);
  }
  // The game draws several scenes over each other in draw(), with its usual calls. The first scene names the picture.
  layers(scenes, camera, draw) {
    const [scene, ...others] = scenes;
    this.release(); this.keep?.sweep(); this.strays?.sweep(); paintCells(this);
    if (scenes.map(s => keepEnvironment(s)).some(Boolean)) this.picture?.refresh();
    if (!this.initialized || this.picture?.takes(scene, camera) && this.picture.render(scene, camera, draw, others)) return;
    draw();
  }
  // Shadows are drawn first. A patch that moves its points itself (people, trees in the wind) says so only once it has
  // been read, and what stands outside the picture would never be read at all.
  read = new WeakSet();
  _getShadowNodes(material) {
    if (!material.isNodeMaterial && !material.castShadowPositionNode && Object.hasOwn(material, 'onBeforeCompile') && !this.read.has(material)) this.library.fromMaterial(material);
    const nodes = super._getShadowNodes(material);
    return whole.has(material) ? { ...nodes, colorNode: null } : nodes;
  }
  // WebGLRenderer tells the material before each draw outside of shadows, Three's node renderer never does: signs that move,
  // lamps that go on at night, grass in the wind. This runs before the quick path (quick.js) compares the values.
  renderObject(object, ...rest) {
    if (!this.main || object.isQuadMesh) return this.drawObject(object, ...rest);
    if (this.broken.get(object) >= TRIES) return;
    try { this.drawObject(object, ...rest); } catch (e) { this.leaveOut(object, rest[3], e); }
  }
  drawObject(object, scene, camera, geometry, material, group, ...rest) {
    if (scene.overrideMaterial?.isShadowPassMaterial) {
      if (object.customDepthMaterial) portShadow(object, material, this);
      // Lists of draws are chosen later, by themselves (draw-lists.js).
      if (object.onBeforeShadow !== NO_SHADE && !object._multiDrawStarts) return this.drawShade(object, scene, camera, geometry, material, group, ...rest);
    }
    // The port of thin lines asks for its value by itself (ports.js).
    else if (material.onBeforeRender !== NO_HOOK && !material.userData.thinLine) material.onBeforeRender(this, scene, camera, geometry, object, group);
    super.renderObject(object, scene, camera, geometry, material, group, ...rest);
  }
  // Three runs the hooks of the picture for shadows too, after onBeforeShadow, and so undoes what that chose: a plainer shape,
  // or only what is near. WebGLRenderer does not, so they are out of the way here.
  drawShade(object, ...rest) {
    const names = ['onBeforeRender', 'onAfterRender'], had = names.map(k => Object.getOwnPropertyDescriptor(object, k));
    for (const k of names) object[k] = Object3D.prototype[k];
    try { super.renderObject(object, ...rest); } finally { names.forEach((k, i) => { if (had[i]) Object.defineProperty(object, k, had[i]); else delete object[k]; }); }
  }
  // One thing that cannot be drawn is left out. It used to end the whole picture for the visit: plain drawing at the lowest
  // look, and every shader built a second time. Many such things mean that something else is wrong, which the picture handles.
  broken = new WeakMap();
  faults = 0;
  leaveOut(object, material, e) {
    if (!this.broken.has(object) && ++this.faults > MOST_BROKEN) throw e;
    const n = (this.broken.get(object) || 0) + 1;
    this.broken.set(object, n);
    if (n === 1) console.error('[webgpu] left out of the picture:', object.name || object.parent?.name || object.type, material.name || material.type, e);
  }
  // Pools of cars and people wait with no copy in them. The first draw still builds the shader.
  _renderObjectDirect(object, ...rest) {
    const none = object.isInstancedMesh && object.count === 0, { builds } = this;
    if (none && this.empty.has(object) || builds?.waits(object, ...rest)) return;
    if (none) this.empty.add(object);
    if (!builds?.begin(rest[1])) return super._renderObjectDirect(object, ...rest);
    try { super._renderObjectDirect(object, ...rest); } finally { builds.end(rest[0]); }
  }
  // The game changes a material behind a stand-in: it compiles a copy, asks `properties` until the program of the copy is
  // ready and changes the real one then. The copy is built beside the frame here, once somebody asks for its program.
  // Whole scenes and samples nobody asks about are left to build-pace.js.
  ahead = new WeakMap();
  get compile() { return (object, camera, scene) => { this.standIn(object, camera, scene); return new Set(); }; }
  standIn(object, camera, scene) {
    const { material, geometry } = object;
    if (!this.main || !object.isMesh || object.parent || !material?.isMaterial || !this.sun || this.sun.parent !== scene || this.getRenderTarget()) return;
    const chain = this.picture?.chain(scene);
    if (chain && chain.camera !== camera) return; // it would lose the picture of the game its chain
    let asked = false, ready = false;
    const start = () => {
      const culled = object.frustumCulled, drop = () => { object.visible = false; };
      // A stand-in has no place in the world, and one out of sight would be passed over. One thrown away early must be.
      object.frustumCulled = false; material.addEventListener('dispose', drop); geometry.addEventListener('dispose', drop);
      this.compileNext(object, camera, scene);
      this.compiling.then(() => { ready = true; object.frustumCulled = culled; material.removeEventListener('dispose', drop); geometry.removeEventListener('dispose', drop); });
    };
    this.ahead.set(material, { currentProgram: { isReady: () => { if (!asked) { asked = true; start(); } return ready; } } });
  }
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
    // One object that cannot be built must not leave its target and context set for every later picture.
    this.compiling = turn.catch(() => { if (this._precompilationState) this._finishPreCompile(); });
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
  // Lists of draws cost one object on WebGPU (draw-lists.js), so props may share a page as with multi-draw. The WebGL 2 fallback keeps separate meshes.
  get drawsLists() { return this.backend.isWebGPUBackend === true; }
  // WebGLRenderer copies a picture that was never uploaded straight from memory. A part of plain numbers, as the new letters of
  // the shop signs, goes that way here too. Any other picture has to be uploaded first.
  copyTextureToTexture(from, to, ...where) {
    if (from.isDataTexture && from.version === 0 && from.image.data && where[0] && !where[2] && !where[3]) return this.copyPart(from, to, ...where);
    if (from.version === 0 && from.image) { from.generateMipmaps = false; from.colorSpace = to.colorSpace; from.needsUpdate = true; }
    super.copyTextureToTexture(from, to, ...where);
  }
  // Between two draws this is safe: the queue takes it before the picture that is still being put together.
  copyPart(from, to, { min, max }, at = min) {
    const { backend } = this, { data, width, height } = from.image;
    this._textures.updateTexture(to);
    if (!backend.isWebGPUBackend) return void backend.copyTextureToTexture(from, to, { min, max }, at);
    const texel = data.byteLength / (width * height), size = [max.x - min.x, max.y - min.y];
    backend.device.queue.writeTexture({ texture: backend.get(to).texture, origin: [at.x, at.y] }, data, { offset: (min.y * width + min.x) * texel, bytesPerRow: width * texel }, size);
    if (to.generateMipmaps && to.mipmapsAutoUpdate) { this.shares?.painted(to); backend.generateMipmaps(to); }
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
