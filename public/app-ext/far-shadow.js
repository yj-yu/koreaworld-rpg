// Building shade past the edge of the detailed sun shadow.
//
// The detailed map surrounds the player and ends about 140 m away at street
// level. Streets beyond that edge used to be fully sunlit. A second, wide map
// holds only what stands still (tower shells, instanced blocks, landmarks), so
// it is drawn again only after the viewer, the sun or the loaded city moved.
//
// It is a second directional light with no light of its own. three then sizes
// and binds the map for every material. The pair is recognised in the shader
// by the black second light, so scenes with two real suns are unaffected.
import { createStreetGlow, patchGlow } from './street-glow.js';
import { createLmShadow } from './lm-shadow.js';
import { createDeckShade } from './deck-shade.js';
import { createStillShadow, mark } from './still-shadow.js';
import { patchCloud, createCloudShade } from './cloud-shade.js';

const LAYER = 28, SIZE = 2048;

const PAIR = `
#if defined(USE_SHADOWMAP) && defined(SHADOWMAP_TYPE_PCF) && NUM_DIR_LIGHT_SHADOWS > 1
#define SUN_PAIR
float nearSun() {
  DirectionalLightShadow s = directionalLightShadows[0];
  return getShadow(directionalShadowMap[0], s.shadowMapSize, s.shadowIntensity, s.shadowBias, s.shadowRadius, vDirectionalShadowCoord[0]);
}
float sunShade(bool pair) {
  if (!pair) return nearSun();
  vec3 q = abs(vDirectionalShadowCoord[0].xyz * 2. - 1.);
  float k = 1. - smoothstep(.84, .97, max(q.x, max(q.y, q.z)));
  float shade = k > 0. ? nearSun() : 1.;
  if (k >= 1.) return shade;
  DirectionalLightShadow s = directionalLightShadows[1];
  // Fade over the last quarter of the wide map, so no line crosses the city.
  vec2 r = abs(vDirectionalShadowCoord[1].xy * 2. - 1.);
  float wide = getShadow(directionalShadowMap[1], s.shadowMapSize, s.shadowIntensity, s.shadowBias, s.shadowRadius, vDirectionalShadowCoord[1]);
  return mix(mix(wide, 1., smoothstep(.72, .99, max(r.x, r.y))), shade, k);
}
#endif
`;

// Works on the original three text and on the minified text of the build.
const CALL = /directLight\s*\.\s*color\s*\*=\s*\(\s*directLight\s*\.\s*visible\s*&&\s*receiveShadow\s*\)\s*\?\s*getShadow\s*\(\s*directionalShadowMap[^;]*;/;
const LOOP = /(getDirectionalLightInfo\s*\([^;]*;)([\s\S]*?)(RE_Direct\s*\([^;]*;)/;

// The black light must not touch directLight: materials read the sun and its shade from there after the loop (car lacquer).
export function patchChunks(chunk) {
  const light = chunk.lights_fragment_begin, pars = chunk.shadowmap_pars_fragment;
  if (pars.includes('SUN_PAIR')) return true;
  if (!CALL.test(light) || !LOOP.test(light)) return false;
  chunk.shadowmap_pars_fragment = pars + PAIR;
  chunk.lights_fragment_begin = light.replace(LOOP, (_, info, shadow, direct) => `
#if UNROLLED_LOOP_INDEX > 0
if (any(greaterThan(directionalLight.color, vec3(0.)))) {
#else
{
#endif
${info}
${shadow.replace(CALL, call => `
#if UNROLLED_LOOP_INDEX == 0 && defined(SUN_PAIR)
directLight.color *= directLight.visible && receiveShadow ? sunShade(all(equal(directionalLights[1].color, vec3(0.)))) : 1.;
#else
${call}
#endif
`)}
${direct}
}
`);
  return true;
}

// Half width of the wide map. A wider one would only be blurrier.
export const reach = (altitude, last) => altitude < (last === 768 ? 104 : last === 1400 ? 96 : 100) ? 768 : 1400;

export function createFarShadow({ THREE, scene, sun, renderer, version }) {
  let glow;
  // Lamps fall back to their decals. A missing map must never stop the start.
  try { glow = patchGlow(THREE.ShaderChunk) && createStreetGlow({ THREE, scene, sun, renderer }); } catch (e) { console.warn('Street glow', e); }
  if (!patchChunks(THREE.ShaderChunk)) { console.warn('Far shadow: shader text changed'); return null; }
  // By day the glow's light is free and carries the shade of the clouds (cloud-shade.js).
  // On WebGPU a light whose map is new in every picture had every object written again. There the map gets a carrier that is no
  // light, and src/webgpu/light/cloud-shade.js reads it from the scene.
  let clouds;
  const gpu = renderer.isWebGPURenderer, carrier = gpu ? { light: { visible: true, decay: -1, distance: 0, map: null, shadow: { matrix: new THREE.Matrix4() } } } : glow;
  try { clouds = carrier?.light && (gpu || patchCloud(THREE.ShaderChunk)) && createCloudShade({ THREE, scene, carrier, shadows: () => sun.castShadow && renderer.shadowMap.enabled }); } catch (e) { console.warn('Cloud shade', e); }
  if (gpu && clouds) scene.userData.cloudShade = clouds;
  const light = new THREE.DirectionalLight(0, 0), shadow = light.shadow, cam = shadow.camera;
  light.name = 'far-shadow';
  // Quality changes and touch devices switch the sun's shadow. Follow it, so
  // devices without shadows never pay for a second light.
  const on = { get: () => sun.castShadow && renderer.shadowMap.enabled, set() {}, configurable: true };
  Object.defineProperty(light, 'castShadow', on);
  Object.defineProperty(light, 'visible', on);
  shadow.mapSize.set(SIZE, SIZE);
  shadow.radius = 1.1;
  shadow.autoUpdate = false;
  cam.layers.set(LAYER);
  cam.near = 10;
  scene.add(light, light.target);
  // Landmark parts cast through one batch per side (lm-shadow.js).
  const lms = createLmShadow({ THREE, scene, renderer });
  // What stands still is kept from frame to frame in the detailed map as well.
  const decks = createDeckShade(THREE, scene, sun);
  const still = createStillShadow({ THREE, scene, sun, far: shadow, renderer });

  const from = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3(), at = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  let half = 0, cx = 1e9, cz = 1e9, seen = -1, last = -1e9, count = 0;

  // A tile can finish uploading in place, without changing the number
  // of commits. Check the actual casters at the old 15 s interval. A
  // quiet street should not pay for the wide map just because time passed.
  let polled = -1e9, pass = 0, total = 0, n, dirty, map, deferred = 0;
  const records = new WeakMap();
  function tag(o) {
    if (!o.isMesh || !o.visible) return;
    if (!o.castShadow) { o.layers.disable(LAYER); return; }
    o.layers.enable(LAYER);
    // For more than 192 visible casters keep the old periodic refresh.
    // This bounds both work on a redraw and the number of matrices stored.
    if (n >= 192) { dirty = true; return; }
    let r = records.get(o);
    const state = mark(o, r?.state);
    if (!state) return;
    n++;
    if (!r) records.set(o, r = {});
    const g = o.geometry, pos = g.attributes.position?.version;
    const tile = o.userData.farVersion, range = g.drawRange;
    if (r.pass !== pass || r.state !== state || r.pos !== pos || r.tile !== tile ||
        r.start !== range.start || r.count !== range.count || r.visible !== o.material.visible) {
      dirty = true;
      r.state = state; r.pos = pos; r.tile = tile;
      r.start = range.start; r.count = range.count; r.visible = o.material.visible;
    }
    r.pass = pass + 1;
  }
  function changed(now) {
    n = 0; dirty = false;
    for (const root of scene.children) {
      if (!root.visible) continue;
      if (root.userData.farShadow) root.traverseVisible(tag);
      else for (const o of root.children) if (o.isBatchedMesh && o.castShadow) tag(o);
    }
    polled = now; pass++;
    dirty ||= n !== total; total = n;
    return dirty;
  }
  renderer.domElement.addEventListener?.('webglcontextrestored', () => { last = -1e9; half = 0; });

  return {
    light, lms, get clouds() { return clouds || null; },
    get count() { return count; },
    update(x, y, z, altitude, dir, now = performance.now()) {
      clouds?.update(x, z, altitude, dir, now);
      glow?.update?.(x, y, z, now, undefined, dir);
      lms.update();
      const v = version();
      if (decks(light.castShadow && globalThis.__game?.streamer, x, z, v, now)) seen = -1;
      still?.update(v, now);
      shadow.intensity = sun.shadow.intensity;
      if (!light.castShadow) { half = deferred = 0; map = null; return false; }
      const S = reach(altitude, half), age = now - last;
      // Changing depth precision can replace a target at the same size.
      const fresh = S !== half || map && map !== shadow.map;
      map = shadow.map;
      if (!fresh) {
        if (age < 400) return false;
        const step = Math.hypot(x - cx, z - cz), dot = from.dot(dir);
        const due = step > S * .1 || dot < .99999 || v !== seen && age > 1500;
        if (!due && now - polled < 15000) { deferred = 0; return false; }
        // Let the detailed map go first when both are due. Never wait on
        // a jump, a new sky, an empty map, or more than three frames.
        // The first two close passes are live, the third fills the copy.
        if (still?.anew && step < S * .15 && dot > .9999 && deferred++ < 3) return false;
        if (!changed(now) && !due) { deferred = 0; return false; }
      } else changed(now);
      deferred = 0;
      half = S; cx = x; cz = z; seen = v; last = now; from.copy(dir); count++;
      const texel = 2 * S / SIZE, depth = 800 + 1.5 * S;
      // Snap in the plane of the map, or edges would crawl at every redraw.
      right.crossVectors(Y, dir).normalize(); up.crossVectors(dir, right);
      at.set(x, y, z);
      const a = at.dot(right), b = at.dot(up);
      at.addScaledVector(right, Math.round(a / texel) * texel - a).addScaledVector(up, Math.round(b / texel) * texel - b);
      light.target.position.copy(at); light.position.copy(at).addScaledVector(dir, depth);
      cam.left = cam.bottom = -S; cam.right = cam.top = S; cam.far = 2 * depth; cam.updateProjectionMatrix();
      shadow.bias = -.0002; shadow.normalBias = 1.2 * texel;
      return shadow.needsUpdate = true;
    },
  };
}
