// The picture of the new renderer, for PC and phone alike:
//   sun shadow boxes, world (colour, motion, surface), reflections, temporal upscale, glow, camera curve, sharpen, grade,
//   then ambient occlusion and contact shade from this frame's depth for the next one.
// Light stays linear until the last step. light/tiers.js holds every number that differs between devices.
import { BlendMode, MaterialBlending, RenderPipeline, UnsignedByteType, HalfFloatType, Matrix4, RGFormat, RGBAFormat, NearestFilter, Color, Vector2, RenderObjectRefreshType } from 'three/webgpu';
import { tracePass } from '../street-surfaces.js';
import { mrt, output, pass, texture, uniform } from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { bloom as rawBloom } from './light/bloom.js';
import { TIERS, createPacer, isHandheld, pickTier, pinnedTier } from './light/tiers.js';
import { createMotion, motionBlend, watchBlend } from './light/motion.js';
import { withAirLight } from './light/air.js';
import { drawnAt } from './light/pixel.js';
import { createOcclusion, occlusionContext } from './light/ambient-occlusion.js';
import { createContact } from './light/contact.js';
import { createReflections, surfaceOutput } from './light/reflections.js';
import { Temporal } from './light/temporal.js';
import { createStreetGlass } from './light/street-glass.js';
import { createExposure } from './light/exposure.js';
import { createSunHaze } from './light/sun-haze.js';
import { createFinish } from './light/grade.js';
import { mirrors } from './ports/mirror.js';
import { pointScale } from './ports/sky-points.js';
import { skipStill } from './still.js';
import { quicken } from './quick.js';
import { SunCascades } from './light/sun-cascades.js';
import { createWeather } from './effects/weather.js';
import { cityLamps } from './light/city-lights.js';
import { cloudShade } from './light/cloud-shade.js';
import { createFarCity } from './far-city.js';
import { shelveOverview } from './cull/overview.js';

const canvasSize = new Vector2();
// The fewer pixels the world is drawn with, the more its edges are tightened. Costs nothing: the step runs anyway.
const crispAt = scale => .35 + (1 - scale) * .6;
const pixelRatioOf = tier => Math.min(globalThis.devicePixelRatio || 1, tier.pixelRatio);

// What the shaders of a chain depend on. Between tiers that agree in this the chain stays and only its numbers change.
// A new chain gives every material a new shader, which is seconds of work on a phone.
const shapeOf = tier => JSON.stringify([!!tier.ao, tier.contact, tier.reflections, !!tier.bloom]);

// One chain for one scene and camera. Other scenes (metro halls, space) get their own when first drawn.
function createChain(renderer, scene, camera, tier) {
  const world = pass(scene, camera, { samples: 0 });
  world.name = 'world';
  const motion = createMotion(), outputs = { output, motion: motion.node };
  if (tier.reflections) outputs.surface = surfaceOutput;
  const targets = mrt(outputs);
  targets.setClearColor('motion', new Color(0, 0, 0), 0);
  targets.setBlendMode('motion', motionBlend);
  Object.assign(world.getTexture('motion'), { format: RGFormat, type: HalfFloatType, minFilter: NearestFilter, magFilter: NearestFilter });
  if (tier.reflections) {
    targets.setBlendMode('surface', new BlendMode(MaterialBlending));
    targets.setClearColor('surface', new Color(.5, .5, 1), 0);
    Object.assign(world.getTexture('surface'), { format: RGBAFormat, type: UnsignedByteType, minFilter: NearestFilter, magFilter: NearestFilter });
  }
  world.setMRT(targets);
  // A room in front of the city, a train in front of the tracks: the game draws several scenes over each other.
  // All of them go into the world picture, and everything after it runs once.
  let layers = null;
  const drawWorld = world.updateBefore;
  world.updateBefore = function (frame) {
    if (!layers) return drawWorld.call(this, frame);
    const was = [renderer.getRenderTarget(), renderer.getMRT(), renderer.contextNode, renderer.autoClear], { width, height } = renderer.getDrawingBufferSize(canvasSize);
    world._cameraNear.value = camera.near; world._cameraFar.value = camera.far;
    world.setSize(width, height);
    renderer.setRenderTarget(world.renderTarget); renderer.setMRT(targets); renderer.autoClear = true;
    if (world.contextNode) renderer.contextNode = world._getContextNode(renderer);
    try { layers(); } finally { renderer.setRenderTarget(was[0]); renderer.setMRT(was[1]); renderer.contextNode = was[2]; renderer.autoClear = was[3]; }
  };

  const contact = tier.ao && tier.contact ? createContact(world, camera, tier.contact) : null;
  const occlusion = tier.ao ? createOcclusion(renderer, world, camera, motion, contact) : null;
  if (occlusion) world.contextNode = occlusionContext(occlusion.lookup(texture(occlusion.target.texture)), contact);
  const reflections = tier.reflections ? createReflections(world, camera, tier.reflections) : null;
  const upscale = new Temporal(reflections ? reflections.texture : world.getTextureNode(), world.getTextureNode('depth'), world.getTextureNode('motion'), camera);
  const image = upscale.getTextureNode();
  // Only what is brighter than white paper on the final picture glows: lamps, signs, the sun on glass.
  const threshold = uniform(1.6), strength = uniform(.1);
  const glow = tier.bloom ? (renderer.backend.isWebGPUBackend ? rawBloom : bloom)(image, strength, .55, threshold) : null;
  if (glow) { glow.setResolutionScale(tier.bloom); glow.smoothWidth.value = 1.2; }
  const exposure = createExposure(renderer, upscale.latest);
  const haze = createSunHaze(renderer, world, camera);
  const finish = createFinish(renderer, image, glow?.getTextureNode(), exposure.gain, haze.light);
  // The upscale node has to be built, not only its texture, because it owns the camera jitter.
  const pipeline = new RenderPipeline(renderer, finish.node);
  pipeline.outputColorTransform = false;
  // The river mirrors this picture in the next one. src/hanriver.js asks for it here, as it does with street-ao.js.
  // resolved: its picture is never the one that is being drawn into.
  const mirror = { ready: false, resolved: true, camera, target: world.renderTarget, get texture() { return upscale.latest.value; }, depth: upscale.lastDepth.depthTexture, linear: true, vp: new Matrix4() };
  scene.userData.mirror = mirror;

  // For a view of the street beside the picture, see light/street-glass.js.
  const aside = { world, targets, context: () => world.contextNode ? world._getContextNode(renderer) : null };
  return {
    aside, world, occlusion, contact, reflections, upscale, glow, motion, exposure, haze,
    retune(next) {
      if (shapeOf(next) !== shapeOf(tier)) return false;
      tier = next;
      glow?.setResolutionScale(tier.bloom);
      return true;
    },
    render(scale, sun, draw = null, spare = true) {
      layers = draw;
      exposure.use(!!sun && !draw);
      const { width, height } = renderer.domElement;
      world.setResolutionScale(scale);
      pointScale.value = scale; drawnAt(scale);
      finish.sharpen.value = Math.max(tier.sharpen, crispAt(scale));
      finish.texel.value.set(1 / width, 1 / height);
      threshold.value = 1.25 / Math.max(.05, renderer.toneMappingExposure);
      // Two pictures in one browser frame, as in photo mode, both need fresh passes.
      renderer._nodes.nodeFrame.update();
      motion.begin(camera);
      // Fades over half a second. At 0 the rays are not sent at all.
      if (reflections) { const { room } = reflections; room.value = Math.min(1, Math.max(0, room.value + (spare ? .03 : -.03))); reflections.next(); }
      haze.aim(draw ? null : scene); // a room or a train in front has no open air
      try { pipeline.render(); } finally { layers = null; }
      mirror.vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); mirror.near = camera.near; mirror.ready = true;
      exposure.measure();
      contact?.aim(sun);
      occlusion?.render(tier, scale);
    },
    // Runs fn with the renderer set up like the world pass, so pipelines compiled ahead match the ones that draw.
    asWorld(fn) {
      const was = [renderer.getRenderTarget(), renderer.getMRT(), renderer.contextNode];
      renderer.setRenderTarget(world.renderTarget);
      renderer.setMRT(targets);
      if (world.contextNode) renderer.contextNode = world._getContextNode(renderer);
      try { return fn(); } finally { renderer.setRenderTarget(was[0]); renderer.setMRT(was[1]); renderer.contextNode = was[2]; }
    },
    dispose() {
      if (scene.userData.mirror === mirror) delete scene.userData.mirror;
      occlusion?.dispose(); exposure.dispose(); haze.dispose(); reflections?.dispose(); glow?.dispose(); upscale.dispose(); pipeline.dispose(); world.dispose();
    },
  };
}

const isUncovered = () => globalThis.document?.getElementById('loading')?.style.display === 'none';

export function createPicture(renderer) {
  let uncovered = false;
  const handheld = isHandheld(), webgpu = renderer.backend.isWebGPUBackend === true;
  const pacer = handheld ? createPacer(1000 / 60, 1000 / 30) : createPacer(1000 / 60);
  // The refresh of the screen has to be seen on every animation frame. The game draws only some of them under a battery cap.
  let ticked = 0;
  const tick = now => { if (failed) return; pacer.tick(now - ticked); ticked = now; requestAnimationFrame(tick); };
  if (pacer.tick && !pinnedTier) requestAnimationFrame(tick);
  let glass = null, far = null, ground = null;
  let name = '', tier = null, scale = 1, last = 0, frames = 0, busy = false, sun = null, cascades = null, failed = false, renew = 0, spare = true, limit = Infinity, building = 0;
  // Storage buffers in the vertex stage need WebGPU. The WebGL 2 backend keeps the rain and snow of the game.
  if (webgpu) watchBlend(renderer.backend);
  const weather = webgpu ? createWeather(renderer) : null;
  const chains = new Map();
  mirrors.on = Object.values(TIERS).some(t => t.reflections);
  const drop = () => { for (const c of chains.values()) c.dispose(); chains.clear(); };
  // Canvas pixels per CSS pixel. limit is what the frame guard asks for on a graphics chip far too weak for the tier.
  const ratio = () => Math.min(pixelRatioOf(tier), limit, !handheld && !pinnedTier && tier.deskRatio || Infinity);
  function use(next) {
    if (next === name) return;
    renew = 3;
    name = next; tier = TIERS[name]; scale = tier.scale; tracePass.value = tier.detail;
    for (const [scene, c] of chains) if (!c.retune(tier)) { c.dispose(); chains.delete(scene); }
    renderer.applyPixelRatio(ratio());
    glass?.follow(name);
  }
  // A phone starts with the look it will have (public/mobile/mobile.js, which comes a little later). It used to start with High, and
  // the shaders made for that went on being built for a picture that was already gone.
  const quality = () => {
    const game = globalThis.__game;
    if (!handheld || game?.mobile) return game?.env?.quality;
    try { const { q } = JSON.parse(localStorage.getItem('seoulworld.ui.v1')) || {}; return q === 'high' || q === 'med' ? q : 'low'; } catch { return 'low'; }
  };
  const choose = () => use(pickTier({ quality: quality(), handheld, webgpu }));
  choose();
  // Three keeps the values of an object that did not change. Some of them have to be written all the same.
  const nodes = renderer._nodes;
  renderer.startOver?.();
  const asked = Object.getOwnPropertyDescriptor(nodes, 'needsRefresh'), still = skipStill(renderer), needs = nodes.needsRefresh, { FULL } = RenderObjectRefreshType;
  // Textures that the game or a new resolution swapped belong to no shared group. Every object looks again now and then.
  const again = {
    all: o => renew > 0 || (o.id + frames) % 32 === 0,
    one(o) { for (const c of chains.values()) if (c.motion.wants(o.object)) return true; return false; },
  };
  nodes.needsRefresh = o => { const type = needs.call(nodes, o); return type !== FULL && (again.all(o) || again.one(o)) ? FULL : type; };
  const quick = quicken(renderer, still, again);
  renderer.startOver = () => { quick.undo(); if (asked) Object.defineProperty(nodes, 'needsRefresh', asked); else delete nodes.needsRefresh; };
  function chainFor(scene, camera) {
    let c = chains.get(scene);
    if (c && c.camera !== camera) { c.dispose(); chains.delete(scene); c = null; }
    if (!c) {
      c = createChain(renderer, scene, camera, tier);
      c.camera = camera;
      chains.set(scene, c);
      // The street and one other place at a time.
      if (chains.size > 2) { const [old, chain] = [...chains].find(([s]) => s !== scene && s !== sun?.parent) || []; if (old) { chain.dispose(); chains.delete(old); } }
    }
    return c;
  }
  return {
    get tier() { return name; }, still, quick, lamps: cityLamps, clouds: cloudShade, get scale() { return scale; }, get target() { return pacer.target; }, get cascades() { return cascades; }, get failed() { return failed; },
    get pixelRatio() { return ratio(); },
    get limit() { return limit; },
    set limit(value) { limit = value; renew = 3; renderer.applyPixelRatio(ratio()); },
    // True when the world is already drawn as small as the tier allows, so only the frame guard can help further.
    get spent() { return scale <= tier.minScale; },
    // True while the picture is drawn with fewer pixels than the tier asks for (ui/menu.js tells the player).
    get eased() { return scale < tier.scale - .01 || limit < Infinity; },
    weather,
    // Every object writes its values again in the next pictures.
    refresh() { renew = 4; },
    // For tests: the chain that draws a scene.
    chain: scene => chains.get(scene),
    get shadows() { return tier.cascades.length > 0; },
    setCity(city) {
      glass = createStreetGlass(city, handheld, () => chains.get(city.scene)?.aside);
      glass.follow(name);
      far = createFarCity(city.streamer, { handheld });
      const wide = globalThis.__koopCull && city.streamer?.overview;
      ground = wide ? shelveOverview(globalThis.__koopCull, wide.ground, wide) : null;
    },
    setSun(light) {
      sun = light;
      light.shadow.shadowNode = cascades = new SunCascades(light);
    },
    takes: (scene, camera) => !failed && !busy && scene.isScene === true && camera.isPerspectiveCamera === true && renderer.autoClear && !renderer.getRenderTarget(),
    // draw, if given, draws the scenes of others over this one. See GameRenderer.layers.
    render(scene, camera, draw = null, others = []) {
      frames++; choose();
      // Behind the loading screen everything is built at once.
      const { builds } = renderer;
      if (builds) { builds.next([scene, ...others]); builds.on = uncovered ||= isUncovered(); }
      // The time of the refresh, the same for the whole animation frame. How late the scripts draw in it is not a slow frame.
      const now = document.timeline?.currentTime ?? performance.now();
      const before = scale;
      // While shaders of new things are being made frames are slow for a reason that fewer pixels do not cure. A phone lowered its
      // picture to the coarsest in the first seconds and needed minutes to come back. Not for ever: a long drive always has some.
      building = renderer.unfinished ? building + Math.min(250, now - last) : 0;
      if (!pinnedTier && uncovered && !(building > 0 && building < 2e4) && !globalThis.__game?.st?.away) scale = pacer.step(now - last, scale, tier, globalThis.__game?.workMs, globalThis.__game?.st?.fpsCap);
      // Mirror images go when not even the lowest resolution holds the rhythm, and return with the full one.
      if (scale >= tier.scale) spare = true; else if (scale <= tier.minScale) spare = false;
      renew = scale !== before || frames < 4 ? 3 : renew - 1;
      last = now;
      if (sun?.parent === scene) ground?.();
      if (uncovered && sun?.parent === scene) far?.(camera, now, scale >= tier.scale && limit === Infinity && !(pacer.target > pacer.goal * 1.05));
      // The phone code and the low setting switch shadows off. Here the tier decides how much they cost.
      if (sun) sun.castShadow = this.shadows;
      const auto = scene.matrixWorldAutoUpdate;
      busy = true;
      try {
        // Shadows and world share one update of all positions.
        if (auto) scene.updateMatrixWorld();
        scene.matrixWorldAutoUpdate = false;
        camera.updateMatrixWorld();
        // Only the street has weather. A hall or a room is a scene of its own.
        if (!sun || sun.parent === scene) weather?.step(scene, camera, name);
        const lit = [scene, ...others].find(s => s === sun?.parent);
        if (lit) { if (lit !== scene) lit.updateMatrixWorld(); cascades.follow(camera, tier); cascades.draw(renderer, lit); }
        if (sun?.parent === scene) { cityLamps.follow(renderer, camera, tier); cloudShade.follow(renderer, scene.userData.cloudShade); }
        if (draw) scene.matrixWorldAutoUpdate = auto;
        const chain = chainFor(scene, camera), street = sun?.parent === scene;
        withAirLight(scene, renderer.toneMappingExposure, () => {
          // The shade around the last picture belongs to its own view only.
          if (glass && street && !draw) { chain.occlusion?.rest(true); try { glass.update(); } finally { chain.occlusion?.rest(false); } }
          chain.render(scale, street ? sun : null, draw, spare);
        });
      }
      catch (e) {
        // Never leave the player with a frozen picture. Draw plainly from now on.
        failed = true; console.error('[webgpu] picture pipeline off', e);
        renderer.setRenderTarget(null); renderer.setMRT(null);
        camera.clearViewOffset();
      } finally { busy = false; if (builds) builds.on = false; scene.matrixWorldAutoUpdate = auto; }
      if (failed) { drop(); return false; }
      return true;
    },
    compile(object, camera, scene, run) {
      const place = scene?.isScene ? scene : object;
      if (failed || !place.isScene || !camera.isPerspectiveCamera || renderer.getRenderTarget()) return run();
      return chainFor(place, camera).asWorld(run);
    },
  };
}
