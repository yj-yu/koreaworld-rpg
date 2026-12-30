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
import { createStillShadow } from './still-shadow.js';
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
  const still = createStillShadow({ THREE, scene, sun, far: shadow, renderer });

  const from = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3(), at = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  let half = 0, cx = 1e9, cz = 1e9, seen = -1, last = -1e9, count = 0;

  // Vehicles, people and swaying trees must not leave a frozen shadow.
  function tag() {
    for (const root of scene.children) {
      const all = root.userData.farShadow;
      if (all) root.traverse(o => { if (o.isMesh) o.layers[o.castShadow ? 'enable' : 'disable'](LAYER); });
      else for (const o of root.children) if (o.isBatchedMesh && o.castShadow) o.layers.enable(LAYER);
    }
  }
  renderer.domElement.addEventListener?.('webglcontextrestored', () => { last = -1e9; half = 0; });

  return {
    light, lms, get clouds() { return clouds || null; },
    get count() { return count; },
    update(x, y, z, altitude, dir, now = performance.now()) {
      clouds?.update(x, z, altitude, dir, now);
      glow?.update?.(x, y, z, now, undefined, dir);
      lms.update();
      still?.update(version(), now);
      shadow.intensity = sun.shadow.intensity;
      if (!light.castShadow) { half = 0; return false; }
      const S = reach(altitude, half), v = version(), age = now - last;
      const moved = S !== half || Math.hypot(x - cx, z - cz) > S * .1 || from.dot(dir) < .99999;
      // New tiles arrive in bursts. Landmarks have no counter, so look again
      // now and then even when nothing is known to have changed.
      if (!moved && !(v !== seen && age > 1500) && age < 15000 || age < 400 && S === half) return false;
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
      tag();
      return shadow.needsUpdate = true;
    },
  };
}
