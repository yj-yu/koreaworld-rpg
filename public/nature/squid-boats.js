// Squid boats of the East Sea at night: a chain of white lights along the horizon off Sokcho, Uljin, Guryongpo and Ulleungdo. squid-fleet.js knows when and where.
// One additive draw for lamps, halo and their path on the water, seen from SEEN metres. One more for the hulls, only within HULLS metres. Nothing by day.
// ESTIMATED: size of the glow in the air, the plain hull of a jigging boat.
import { GROUNDS, fleet, kilowatts, lit, within } from './squid-fleet.js';
import { fieldHour, moment } from './tidal-flats.js';

const { hypot, round, cos, sin, min } = Math;
export const SEEN = 24000;
export const HULLS = 2600;
export const MOST = 64;
const LAMPS = 6.5; // metres above the water

// aGlow: x -1 to 1, y -1 to 1, z 0 lamps with their halo, 1 their path on the water
const VERT = `
attribute vec3 aGlow; attribute vec2 aBoat; // power 0 to 1, draw
varying vec3 vGlow; varying vec2 vBoat; varying float vAway;
void main() {
  vec3 lamp = (instanceMatrix * vec4(0., 0., 0., 1.)).xyz, eye = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz, to = eye - lamp; float away = length(to); to /= max(away, 1.);
  vec3 side = normalize(cross(vec3(0., 1., 0.), to)); vGlow = aGlow; vBoat = aBoat; vAway = away; vec3 p;
  // far off the sea is drawn in coarse steps: the light is moved towards the eye and made smaller, so it looks the same and lies in front of them
  if (aGlow.z < .5) { float s = (11. + away * .032) * (.75 + .5 * aBoat.x); s *= 1. - .16 * smoothstep(3000., 6000., away); p = lamp + to * (6. + .16 * away * smoothstep(3000., 6000., away)) + side * aGlow.x * s + cross(to, side) * aGlow.y * s; }
  else { // a strip on the water from the boat towards the eye
    vec2 way = normalize(to.xz); float reach = min(away * .7, 260. + away * .22), t = aGlow.y * .5 + .5; p = vec3(lamp.x + way.x * reach * t, .35, lamp.z + way.y * reach * t) + side * aGlow.x * (5. + away * .009) * (1. + 1.4 * t); }
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
}`;
const FRAG = `
uniform float uOn; uniform float uMist; uniform float uTime;
varying vec3 vGlow; varying vec2 vBoat; varying float vAway;
float h(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + 1.), f.x), f.y); }
void main() {
  float a, clear = exp(-vAway * mix(.000025, .0004, uMist));
  if (vGlow.z < .5) {
    float d = length(vGlow.xy), row = max(abs(vGlow.x) * 3.2, abs(vGlow.y) * 13.); // the lamps hang in a row over the deck
    float far = smoothstep(400., 5000., vAway); a = 1.6 * smoothstep(.62, .28, row) * (1. - far) + .34 * pow(max(0., 1. - d), 3.) + (.5 + 1.6 * far) * exp(-d * d * mix(60., 420., far)); a *= smoothstep(1., .8, d);
  } else {
    float t = vGlow.y * .5 + .5, x = abs(vGlow.x), glint = n(vec2(vGlow.x * 3. + vBoat.y * 9., t * 46. - uTime * .9)) * n(vec2(vGlow.x * 5. - uTime * .3, t * 90. + uTime));
    a = 1.5 * (1. - x * x) * (1. - t) * (1. - t) * smoothstep(.1, .5, glint) * smoothstep(0., .03, t); a *= smoothstep(1., .7, x);
  }
  gl_FragColor = vec4(vec3(.90, 1., .97) * a * uOn * clear * (.55 + .6 * vBoat.x), 1.);
}`;

/** Hull, wheelhouse, masts and the frame of the lamps as boxes [x, y, z, length, height, width, colour, taper of the bow] */
const BOXES = [
  [0, .75, 0, 22, 2.1, 5, [.62, .64, .63], 1], [0, 1.95, 0, 21.2, .35, 5.1, [.07, .19, .33], 1], [-6.2, 3.7, 0, 5.2, 3.2, 3.8, [.68, .69, .67], 0], [-6.2, 4.3, 0, 5.3, .8, 3.9, [.03, .04, .05], 0],
  [-6.2, 7.4, 0, .22, 4.2, .22, [.5, .5, .48], 0], [7.4, 4.9, 0, .22, 5.6, .22, [.5, .5, .48], 0], [.6, 6.6, 1.5, 13.6, .3, .3, [.95, .97, .95], 0], [.6, 6.6, -1.5, 13.6, .3, .3, [.95, .97, .95], 0],
];
export function hull() {
  const P = [];
  const C = [];
  const N = [];
  for (const [x, y, z, l, h, w, colour, taper] of BOXES) {
    const at = (a, b, c) => [x + a * l / 2, y + b * h / 2, z + c * w / 2 * (taper && a > 0 ? .16 : 1) * (taper && b < 0 ? .7 : 1)];
    for (const [n, q] of [[[0, 1, 0], [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]]], [[0, 0, 1], [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]], [[0, 0, -1], [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]]], [[1, 0, 0], [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]]], [[-1, 0, 0], [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]]]]) {
      for (const k of [0, 1, 2, 0, 2, 3]) {
        P.push(...at(...q[k]));
        N.push(...n);
        C.push(...colour);
      }
    }
  }
  return { P, C, N };
}

export function createSquidBoats(env, scene) {
  const { THREE } = env;
  const U = { uOn: { value: 0 }, uMist: { value: 0 }, uTime: { value: 0 } };
  const stats = { boats: 0, hulls: 0 };
  let glow = null;
  let hulls = null;
  let wait = 0, lastX, lastZ, lastMode, lastTime;

  function build() {
    const g = new THREE.BufferGeometry();
    const at = [];
    const I = [];
    for (const kind of [0, 1]) {
      const o = at.length / 3;
      at.push(-1, -1, kind, 1, -1, kind, 1, 1, kind, -1, 1, kind);
      I.push(o, o + 1, o + 2, o, o + 2, o + 3);
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(at.map(() => 0), 3));
    g.setAttribute('aGlow', new THREE.Float32BufferAttribute(at, 3));
    g.setAttribute('aBoat', new THREE.InstancedBufferAttribute(new Float32Array(MOST * 2), 2));
    g.setIndex(I);
    const lamps = new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
    glow = new THREE.InstancedMesh(g, lamps, MOST);
    glow.name = 'squid-lamps';
    glow.renderOrder = 6;
    glow.onBeforeRender = () => { U.uTime.value = performance.now() / 1000 % 3600; };
    const { P, C, N } = hull();
    const b = new THREE.BufferGeometry();
    b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    b.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    b.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    // the deck lies in the light of its own lamps
    hulls = new THREE.InstancedMesh(b, new THREE.MeshBasicMaterial({ vertexColors: true }), 12);
    hulls.name = 'squid-boats';
    for (const o of [glow, hulls]) {
      o.frustumCulled = false;
      o.castShadow = o.receiveShadow = false;
    }
  }

  function put(mesh, k, b, ox, oz, scale) {
    const c = cos(b.yaw) * scale;
    const s = sin(b.yaw) * scale;
    mesh.instanceMatrix.array.set([c, 0, -s, 0, 0, scale, 0, 0, s, 0, c, 0, b.x - ox, mesh === glow ? LAMPS * scale : 0, b.z - oz, 1], k * 16);
  }
  function hide() {
    glow?.removeFromParent();
    hulls?.removeFromParent();
    stats.boats = stats.hulls = 0;
    wait = 0;
  }

  return {
    stats,
    tick(px, pz) {
      const game = globalThis.__game;
      const on = lit(fieldHour(game) ?? 12);
      if (!on || !GROUNDS.some(g => within(g, env.xz, px, pz, SEEN))) return hide();
      const mode = game.weather?.mode;
      U.uOn.value = on;
      U.uMist.value = { fog: 1, rain: .5, snow: .5 }[mode] || 0;
      const ms = moment(game);
      // A short refresh interval is fine for drift, but not a warp, a
      // weather change or a jump to a different night.
      if (wait-- > 0 && mode === lastMode && Math.abs(ms - lastTime) < 60000 &&
          hypot(px - lastX, pz - lastZ) < 100) return;
      wait = 8;
      lastX = px; lastZ = pz; lastMode = mode; lastTime = ms;
      const near = [];
      GROUNDS.forEach((g, i) => {
        if (!within(g, env.xz, px, pz, SEEN)) return;
        for (const b of fleet(g, i, ms, mode, env.xz)) {
          const d = hypot(b.x - px, b.z - pz);
          if (d < SEEN) near.push([d, b]);
        }
      });
      near.sort((a, b) => a[0] - b[0]);
      near.length = min(near.length, MOST);
      if (!near.length) return hide();
      if (!glow) build();
      const [ox, oz] = [round(px), round(pz)];
      const power = glow.geometry.attributes.aBoat;
      let n = 0;
      near.forEach(([d, b], k) => {
        const scale = .62 + b.tons / 110;
        put(glow, k, b, ox, oz, scale);
        power.array.set([(kilowatts(b.tons) - 81) / 60, (b.k * .37) % 1], k * 2);
        if (d < HULLS && n < 12) put(hulls, n++, b, ox, oz, scale);
      });
      glow.count = stats.boats = near.length;
      hulls.count = stats.hulls = n;
      for (const o of [glow, hulls]) {
        o.position.set(ox, 0, oz);
        o.updateMatrixWorld();
        o.instanceMatrix.needsUpdate = true;
      }
      power.needsUpdate = true;
      if (!glow.parent) scene.add(glow);
      if (n && !hulls.parent) scene.add(hulls);
      if (!n) hulls.removeFromParent();
    },
    dispose() {
      hide();
      for (const o of [glow, hulls]) {
        if (!o) continue;
        o.geometry.dispose();
        o.material.dispose();
        o.dispose();
      }
    },
  };
}
