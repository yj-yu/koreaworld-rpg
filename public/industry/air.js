// What hangs in the air over a plant: steam, flames, obstruction lights, welding arcs and the glow of hot metal. One instanced mesh of quads that face the camera (one draw call).
//   The shader moves the puffs with the wind, so a frame costs nothing here; the list is written again when the machines in sight or the state of the plants change.
//   Lamps never fall under about a pixel: the red lights of a stack are seen from kilometres away, as they should be.
import { rings, shell, TALL } from './stack.js';
import { blastScale, flame, retiredBlast } from './rules.js';
import { hash } from '../nature/kit.js';
const { sin, cos, max, min, round, PI } = Math;
export const MOST = 1400,
  FEW = 600;
export const RED = 0,
  WHITE = 1,
  STEAM = 2,
  FIRE = 3,
  ARC = 4,
  GLOW = 5,
  LIT = 6;
/** Emitters of kinds that public/powersites/kinds.js brings: kind -> (out, a, s, { d, p, lamps, lit, puffs, count }) */
export const AIR = {};
const puffs = (out, x, y, z, r, k, n, life = 26) => {
  for (let i = 0; i < n; i++) out.push([STEAM, x, y, z, r, k, i / n + (((i * 0.37) % 1) * 0.3) / n, life]);
};
/** Emitters of a piece in its own axes: [type, x, y, z, size, strength, phase, seconds]. s: stateOf() of rules.js; q: quenching now 0..1 */
export function airOf(kind, a, seed, s, d = 0, q = 0) {
  const out = [],
    few = d > 2500 ? 0.4 : d > 900 ? 0.7 : 1,
    count = n => max(3, round(n * few)),
    p = hash(seed, 4);
  const lamps = (h, r, white) => {
    const L = rings(h);
    L.forEach((y, i) => {
      for (let j = 0, n = d > 1500 ? 1 : 3; j < n; j++) {
        const w = (j / n) * 2 * PI;
        out.push([white && !i ? WHITE : RED, d > 1500 ? 0 : sin(w) * (r + 1.5), y, d > 1500 ? 0 : cos(w) * (r + 1.5), 1.1, 1, p, 0]);
      }
    });
  };
  const lit = P => {
    for (const [x, y, z] of P) out.push([LIT, x, y, z, 1.3, 1, p, 0]);
  };
  switch (kind) {
    case 'cracker':
      lit([
        [7, a[0] * 0.3, 9],
        [-7, a[0] * 0.5, -9],
        [7, a[0] * 0.7, -9],
        [-7, a[0] * 0.82, 9],
      ]);
      break;
    case 'furnace':
      lit([
        [6, a[0] * 0.4, 9],
        [0, a[0] - 3, 2],
      ]);
      break;
    case 'rack':
      if (d < 2500)
        lit([
          [4, 8, -a[0] * 0.35],
          [-4, 8, 0],
          [4, 8, a[0] * 0.35],
        ]);
      break;
    case 'sphere':
      lit([[0, a[0] + 4, 0]]);
      break;
    case 'stack': {
      const [h, flue] = a;
      if (h >= 60) lamps(h, shell(h, flue), h >= TALL);
      if (hash(seed, 6) < 0.7) puffs(out, 0, h, 0, flue * 0.5, 0.5 * s.plume, count(7), 20);
      break;
    }
    case 'flare': {
      const f = flame(seed, s.hours);
      for (let i = 0, n = d > 1500 ? 3 : 7; i < n; i++) out.push([FIRE, 0, a[0] + 0.5, 0, 1.2 + f * 5.5, f, i / n, 0.7]);
      out.push([GLOW, 0, a[0] + 2 + f * 6, 0, 8 + f * 38, 0.3 + f * 0.5, p, 1]);
      break;
    }
    case 'cooler':
      puffs(out, 0, 13, 0, 5, 0.5 * s.plume, count(4 + a[0]), 14);
      break;
    case 'quench':
      if (q > 0.02) puffs(out, 0, a[0], 0, 7, q, count(14), 30);
      break;
    case 'blast': {
      const scale = blastScale(a);
      lit([0.3, 0.45, 0.6, 0.75, 0.9].map((k, i) => [(i % 2 ? 12 : -12) * scale, a[0] * k, 12 * scale]));
      if (!retiredBlast(a)) {
        for (const e of [-1, 1]) out.push([GLOW, e * 30 * scale, 8, 0, 26 * scale, 0.5, p, 1]);
        puffs(out, 0, 20, 16 * scale, 5, 0.4 * s.plume, count(6), 16);
      }
      if (d < 6000) lamps(a[0], 12 * scale, false);
      break;
    }
    case 'coke':
      out.push([GLOW, 10, 7, (p - 0.5) * a[0] * 0.6, 16, 0.45, p, 1]);
      break;
    case 'sinter':
      puffs(out, 0, a[0], 0, 3, 0.3 * s.plume, count(6), 18);
      if (a[0] >= 60) lamps(a[0], 8, false);
      break;
    case 'goliath':
      lit([-0.42, -0.2, 0, 0.2, 0.42].map(k => [k * a[0], a[1] * 0.87, 5]));
      lamps(a[1] + 3, a[0] * 0.4, false);
      break;
    case 'jib':
      lit([
        [0, a[0], 4],
        [0, a[0] + a[1] * 0.3, a[1] * 0.4],
      ]);
      if (d < 1500) out.push([RED, 0, a[0] + 17, -4, 0.8, 1, p, 0]);
      break;
    case 'column':
      lit([0.35, 0.65, 0.95].map((k, i) => [i % 2 ? a[1] * 0.9 : -a[1] * 0.9, a[0] * k, 0]));
      if (a[0] >= 60) out.push([RED, 0, a[0] + 1, 0, 0.9, 1, p, 0]);
      break;
    case 'ship':
      if (a[4] < 4 && s.work > 0.05)
        for (let i = 0, n = round((a[4] < 2 ? 5 : 3) * min(1, s.work + 0.2)); i < n; i++)
          out.push([
            ARC,
            (hash(seed, i, 1) - 0.5) * a[2] * 0.9,
            max(1, (a[3] - a[5]) * (a[4] ? hash(seed, i, 2) : 0.2)),
            (hash(seed, i, 3) - 0.5) * a[1] * 0.5,
            0.5,
            1,
            hash(seed, i, 7),
            0,
          ]);
      break;
    case 'block':
      if (hash(seed, 8) < s.work * 0.5) out.push([ARC, a[2] * 0.3, 2.4 + a[3] * hash(seed, 9), a[1] * (hash(seed, 1) - 0.5), 0.45, 1, p, 0]);
      break;
    default:
      AIR[kind]?.(out, a, s, { d, p, lamps, lit, puffs, count });
  }
  return out;
}
const HEAD = `attribute vec4 aAt; attribute vec4 aHow; attribute float aLife; uniform float uAirT; uniform vec3 uAirWind; uniform float uAirNight; varying vec2 vQ; varying vec4 vAir; varying float vSeed;
float airRnd(float n) { return fract(sin(n) * 43758.5453); }
`;
const PLACE = `vec3 transformed = aAt.xyz, at = aAt.xyz; float ty = aHow.x, size = aHow.y, k = aHow.z, ph = aHow.w, alpha = 0., add = 1.; vec3 col = vec3(1.); vec2 stretch = vec2(1.);
float away = distance((modelMatrix * vec4(at, 1.)).xyz, cameraPosition);
if (ty < .5) { col = vec3(1., .07, .04); size = max(size, away * .0032); alpha = uAirNight > .3 && mod(uAirT + ph * .4, 2.) < .8 ? 1. : 0.; }
else if (ty < 1.5) { float on = mod(uAirT + ph * .2, 1.5) < .12 ? 1. : 0.; size = max(size * 1.4, away * mix(.0022, .0034, on)); alpha = on; if (uAirNight > .3) { col = vec3(1., .5, .4); alpha *= .8; } }
else if (ty < 2.5) { float age = fract(uAirT / aLife + ph), s = age * aLife, w = airRnd(ph * 91.7 + aAt.x);
  at.y += s * mix(2.2, .9, age) * (1. + size * .08) / (1. + uAirWind.z * .12); at.xz += uAirWind.xy * uAirWind.z * s * (.55 + age * .4) + (vec2(w, airRnd(w * 17.)) - .5) * size * (1. + age * 5.); size *= 1. + age * (4.5 + w * 2.) + s * .05;
  alpha = k * smoothstep(0., .05, age) * pow(1. - age, 1.6) * .62; add = 0.; col = mix(vec3(.93, .94, .96), vec3(.20, .17, .15), uAirNight); }
else if (ty < 3.5) { float age = fract(uAirT / aLife + ph); at.y += size * age * 2.6; at.xz += uAirWind.xy * uAirWind.z * age * size * .16 + (vec2(airRnd(floor(uAirT / aLife + ph) + ph * 7.), airRnd(ph * 13. + floor(uAirT / aLife + ph))) - .5) * size * .4; size *= 1. - age * .7; col = mix(vec3(1., .72, .22), vec3(1., .25, .04), age); alpha = .9 * (1. - age); stretch.y = 1.5; }
else if (ty < 4.5) { float burst = step(.45, airRnd(floor(uAirT / 3.) + ph * 61.)), flick = airRnd(floor(uAirT * 24.) + ph * 17.); size = max(size, away * .0011) * (.7 + flick); size *= mix(1., 3., uAirNight); alpha = burst * step(.25, flick) * mix(.5, 1., uAirNight); col = vec3(.72, .86, 1.); }
else if (ty > 5.5) { size = max(size, away * .0028); alpha = uAirNight; col = vec3(1., .84, .58); }
else { alpha = k * uAirNight * (.55 + .08 * sin(uAirT * 2.3 + ph * 9.)); col = vec3(1., .36, .08); }
if (alpha < .004) size = 0.;
vec4 mvPosition = modelViewMatrix * vec4(at, 1.); mvPosition.xy += position.xy * size * stretch; mvPosition.z += min(size, 6.) * (1. - step(1.5, ty) * step(ty, 2.5)); gl_Position = projectionMatrix * mvPosition; vQ = position.xy; vAir = vec4(col, alpha); vSeed = ph + add * 10.;`;
export function createAir(THREE, cap = MOST) {
  const U = { uAirT: { value: 0 }, uAirWind: { value: new THREE.Vector3(1, 0, 2) }, uAirNight: { value: 0 } },
    g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const A = {};
  for (const [k, w] of [
    ['aAt', 4],
    ['aHow', 4],
    ['aLife', 1],
  ]) {
    A[k] = new THREE.InstancedBufferAttribute(new Float32Array(cap * w), w);
    A[k].usage = THREE.DynamicDrawUsage;
    g.setAttribute(k, A[k]);
  }
  const m = new THREE.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
  });
  m.onBeforeCompile = q => {
    Object.assign(q.uniforms, U);
    q.vertexShader = HEAD + q.vertexShader.replace('#include <begin_vertex>', PLACE).replace('#include <project_vertex>', '');
    q.fragmentShader =
      'varying vec2 vQ; varying vec4 vAir; varying float vSeed;\n' +
      q.fragmentShader
        .replace(
          '#include <color_fragment>',
          `float r = dot(vQ, vQ); if (r > 1. || vAir.a < .004) discard; bool lit = vSeed > 5.; float soft = lit ? exp(-r * 4.5) * (1. - r) : (1. - r) * (1. - r) * (.8 + .2 * sin(vQ.x * 7. + vSeed * 40.) * sin(vQ.y * 6. + vSeed * 23.)); diffuseColor = vec4(vAir.rgb, vAir.a * soft);`,
        )
        .replace(
          '#include <premultiplied_alpha_fragment>',
          'gl_FragColor = vec4(gl_FragColor.rgb * gl_FragColor.a * (lit ? 2.2 : 1.), lit ? 0. : gl_FragColor.a);',
        );
  };
  m.customProgramCacheKey = () => 'industry-air-1';
  const mesh = new THREE.InstancedMesh(g, m, cap);
  mesh.name = 'industry-air';
  mesh.renderOrder = 6;
  mesh.count = 0;
  mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1); // its matrices are not read: the shader places the quads
  return {
    mesh,
    U,
    /** list: [type, x, y, z, size, strength, phase, seconds] relative to the origin of the mesh */
    show(list) {
      const n = min(cap, list.length);
      let far = 1;
      for (let i = 0; i < n; i++) {
        const e = list[i];
        A.aAt.setXYZW(i, e[1], e[2], e[3], 0);
        A.aHow.setXYZW(i, e[0], e[4], e[5], e[6]);
        A.aLife.setX(i, e[7] || 1);
        far = max(far, Math.hypot(e[1], e[2], e[3]));
      }
      for (const k in A) {
        A[k].clearUpdateRanges();
        A[k].addUpdateRange(0, n * A[k].itemSize);
        A[k].needsUpdate = true;
      }
      mesh.count = n;
      mesh.boundingSphere.radius = far + 200;
      mesh.visible = n > 0;
      return n;
    },
    dispose() {
      mesh.removeFromParent();
      g.dispose();
      m.dispose();
      mesh.dispose();
    },
  };
}
