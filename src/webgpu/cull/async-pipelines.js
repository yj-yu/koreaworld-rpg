// Pipelines built beside the frame, not inside it.
// Three r187 builds the shader and the pipeline of a new object while it draws, and waits. Here an object
// that the game scene has never drawn is left out until its pipeline is ready. Shader text is still made
// on this thread, so only a few milliseconds of it per frame, nearest and largest objects first.
import { Sphere, Vector3 } from 'three/webgpu';
import { atOnce } from '../webkit.js';

const BUILD_MS = 4;
// Behind the loading screen nobody sees a long frame, but the line that shows the progress has to move.
const COVERED_MS = 60;
const sphere = new Sphere(), eye = new Vector3();

export function asyncPipelines(renderer, scene, most = atOnce()) {
  const pipelines = renderer._pipelines, draw = renderer._renderObjectDirect;
  if (!pipelines || renderer.asyncScene !== undefined) return;
  renderer.asyncScene = scene;
  // Objects left out of this frame, with a score. The best of them start in the next one.
  // turns is how many may start in one frame. It follows the time the last ones took. In play build-pace.js ends the
  // turn of a frame, and turns follows how many got through, so that the best ones are not behind others in the list.
  let waiting = new Map(), chosen = new Set(), frame = -1, spent = 0, turns = 8, started = 0, refused = false, covered = false;
  const stats = renderer.asyncPipelines = { on: true, waiting: 0, built: 0, making: 0 };
  // Three hands over the promise of a pipeline here. making: asked for, and not there yet.
  const done = () => { stats.making--; }, noted = { push(p) { stats.making++; Promise.resolve(p).then(done, done); } };

  // Close and big first. Shadow casters after everything the camera sees directly.
  function score(object, camera, shadow) {
    const { geometry } = object;
    if (!geometry.boundingSphere && geometry.attributes.position && !object.isInstancedMesh) geometry.computeBoundingSphere();
    const bound = object.boundingSphere || geometry.boundingSphere;
    let s = 1;
    if (bound) {
      sphere.copy(bound).applyMatrix4(object.matrixWorld);
      s = sphere.radius / Math.max(1, sphere.center.distanceTo(eye.setFromMatrixPosition(camera.matrixWorld)) - sphere.radius);
    }
    return shadow ? s * .01 : s;
  }

  renderer._renderObjectDirect = function (object, material, sc, camera, lightsNode, group, clippingContext, passId) {
    // Full-screen passes and pictures taken once must be complete.
    if (sc !== renderer.asyncScene || !stats.on || object.isQuadMesh) { object.onReady?.(this._currentRenderContext); return draw.apply(this, arguments); }
    const now = renderer.info.frame;
    if (now !== frame) {
      covered = !!this.builds && !this.builds.on;
      if (covered) turns = Infinity;
      else if (!this.builds) turns = spent > BUILD_MS ? turns >> 1 : turns * 2;
      else if (refused) turns = started;
      else if (started >= turns) turns *= 2;
      if (!covered) turns = Math.max(1, Math.min(256, turns));
      frame = now; spent = started = 0; refused = false;
      chosen = new Set([...waiting].sort((a, b) => b[1] - a[1]).slice(0, turns).map(e => e[0]));
      stats.waiting = waiting.size;
      waiting = new Map();
    }
    // An object needs one pipeline per picture it appears in. Once it is visible there, a changed
    // material is built at once, because a missing frame would show as a flicker.
    // Clear things with two sides are drawn twice, back first, and each side has a pipeline of its own.
    const here = tokens(object, this._currentRenderContext), key = (group ? group.materialIndex : 0) * 2 + (passId === 'backSide' ? 1 : 0);
    let token = here.get(key);
    if (!token) here.set(key, token = { started: false });
    if (!token.started) {
      if (stats.making >= most || (covered ? spent > COVERED_MS : !chosen.has(token))) { waiting.set(token, score(object, camera, !!material.isShadowPassMaterial)); return; }
      // build-pace.js may have no time left for it. It keeps its place in the queue. Marked as started, it would
      // come back as an object that is already visible, and its pipeline would be built inside the frame after all.
      if (this.builds?.waits(object, material, sc, camera, lightsNode, group, clippingContext, passId)) { refused = true; waiting.set(token, score(object, camera, !!material.isShadowPassMaterial)); return; }
      token.started = true; stats.built++; started++;
      const t = performance.now(), update = pipelines.updateForRender;
      pipelines.updateForRender = ro => pipelines.getForRender(ro, noted);
      try { return draw.apply(this, arguments); } finally { pipelines.updateForRender = update; spent += performance.now() - t; }
    }
    const drawn = draw.apply(this, arguments);
    // Told once, when the object can really be seen in this picture (cull/cover.js).
    if (object.onReady && !token.ready && pipelines.isReady(this._objects.get(object, material, sc, camera, lightsNode, this._currentRenderContext, clippingContext, passId))) {
      token.ready = true; object.onReady(this._currentRenderContext);
    }
    return drawn;
  };
  const known = new WeakMap();
  function tokens(object, context) {
    let contexts = known.get(object), here;
    if (!contexts) known.set(object, contexts = new WeakMap());
    if (!(here = contexts.get(context))) contexts.set(context, here = new Map());
    return here;
  }
}
