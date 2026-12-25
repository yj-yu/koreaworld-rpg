// Wind turbines and solar farms outside Seoul (public/nature/energy-index.js, public/data/energy, scripts/bake-energy.mjs). Two draw calls:
//   wind-turbines: one instanced machine, the vertex shader turns its rotor. Every machine faces the wind of the weather and its speed
//     follows it: still under 3 m/s and in a storm over 25 m/s. At night the red light on the nacelle blinks
//   solar-farm: one mesh of fixed size round the player. Up to 400 m every table of panels is a tilted slab, close by on posts; further away 16 rows
//     share one flat strip with the rows drawn by the shader. Built in slices of 2 ms
// From data: places and outlines (satellite detections), floating or on land. ESTIMATED: sizes of the machines, their colours and lights,
//   depth, tilt and spacing of the panel rows (due south at 20 degrees, on water 12), posts. Simplified: no shadows, fences or cabins.
// env: see public/nature/index.js
import { TURBINES } from './energy-index.js';
import { crossings, tile, tilesIn } from './energy-tiles.js';

const { PI, sin, cos, min, max, abs, floor, hypot, atan2 } = Math;
const G = () => globalThis.__game;

// ---- wind turbines
export const SEEN = 10000, MACHINES = 80;
const CUT_IN = 3, RATED = 11, CUT_OUT = 25, TIP = 75; // m/s at the hub, tip speed at rated wind
/** Wind at the hub: about 1.4 times the wind the weather reports for 10 m (power law, exponent 0.16) */
export const hubWind = ms => ms * 1.4;
/** Radians a second of a rotor of radius r in the reported wind */
export function rotorSpeed(ms, r) {
  const v = hubWind(ms);
  return v < CUT_IN || v > CUT_OUT ? 0 : TIP * (.35 + .65 * min(1, (v - CUT_IN) / (RATED - CUT_IN))) / r;
}
/** Turn about y that points the rotor (+z of the model) at the side the wind comes from (degrees clockwise from north) */
export const facing = deg => { const a = deg * PI / 180; return atan2(sin(a), -cos(a)); };

/** Machine with the hub at y = 1 and a rotor of radius 1 round (0, 1, 0.045). aPart: 0 tower and nacelle, 1 rotor, 2 lamp */
export function machine() {
  const p = [], v = [], c = [], part = [], idx = [];
  const WHITE = [.8, .82, .82], RED = [.55, .03, .02], GREY = [.36, .37, .36];
  const put = (P, N, C, k) => { p.push(...P); v.push(...N); c.push(...C); part.push(k); return part.length - 1; };
  const quad = (a, b, d, e) => idx.push(a, b, d, a, d, e);
  // Tower: a tapered tube, its foot well under the ground for slopes
  const ring = (y, r, C) => Array.from({ length: 12 }, (_, i) => { const a = i / 12 * 2 * PI; return put([sin(a) * r, y, cos(a) * r], [sin(a), .02, cos(a)], C, 0); });
  const R = [ring(-.14, .03, GREY), ring(.004, .03, GREY), ring(.004, .026, WHITE), ring(.985, .015, WHITE)];
  for (const j of [0, 2]) for (let i = 0; i < 12; i++) { const n = (i + 1) % 12; quad(R[j][i], R[j][n], R[j + 1][n], R[j + 1][i]); }
  const box = (x0, x1, y0, y1, z0, z1, C, k) => {
    for (const [ax, s] of [[0, -1], [0, 1], [1, -1], [1, 1], [2, -1], [2, 1]]) {
      const lo = [x0, y0, z0], hi = [x1, y1, z1], u = (ax + 1) % 3, w = (ax + 2) % 3, N = [0, 0, 0]; N[ax] = s;
      const q = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([a, b]) => { const P = [0, 0, 0]; P[ax] = s > 0 ? hi[ax] : lo[ax]; P[u] = a ? hi[u] : lo[u]; P[w] = b ? hi[w] : lo[w]; return put(P, N, C, k); });
      if (s > 0) quad(...q); else quad(q[3], q[2], q[1], q[0]);
    }
  };
  box(-.022, .022, .982, 1.026, -.085, .034, WHITE, 0);
  box(-.005, .005, 1.026, 1.036, -.07, -.06, RED, 2);
  // Rotor round the origin of its own plane; the shader scales it, turns it and lifts it to the hub
  const tip = put([0, 0, .035], [0, 0, 1], WHITE, 1), nose = Array.from({ length: 8 }, (_, i) => { const a = i / 8 * 2 * PI; return put([sin(a) * .035, cos(a) * .035, -.01], [sin(a) * .8, cos(a) * .8, .6], WHITE, 1); });
  for (let i = 0; i < 8; i++) idx.push(tip, nose[(i + 1) % 8], nose[i]);
  // Blade sections: [distance, chord, thickness, twist]; red bands near the tip
  const S = [[.02, .045, .04, .3], [.2, .085, .022, .22], [.78, .038, .009, .04], [.78, .038, .009, .04], [.88, .029, .007, .02], [.88, .029, .007, .02], [1, .008, .003, 0]];
  for (let b = 0; b < 3; b++) {
    const a = b * 2 * PI / 3, ca = cos(a), sa = sin(a);
    const rows = S.map(([r, chord, th, tw], j) => [[-.3, 0, -1, 0], [0, .5, 0, 1], [.7, 0, 1, 0], [0, -.5, 0, -1]].map(([u, w, nu, nw]) => {
      const x = u * chord * cos(tw) - w * th * sin(tw), z = u * chord * sin(tw) + w * th * cos(tw), nx = nu * cos(tw) - nw * sin(tw), nz = nu * sin(tw) + nw * cos(tw);
      return put([x * ca + r * sa, r * ca - x * sa, z], [nx * ca, -nx * sa, nz], j === 3 || j === 4 ? RED : WHITE, 1);
    }));
    for (const j of [0, 1, 3, 5]) for (let i = 0; i < 4; i++) { const n = (i + 1) % 4; quad(rows[j][i], rows[j][n], rows[j + 1][n], rows[j + 1][i]); }
  }
  return { p, v, c, part, idx };
}

function createTurbines(env, scene) {
  const { THREE } = env, U = { uSpin: { value: 0 }, uNight: { value: 0 }, uBlink: { value: 0 }, uFill: { value: new THREE.Color(0) } };
  const d = new THREE.Object3D(), solids = [];
  let mesh = null, speed = 0, last = 0, turn = null;
  function make() {
    const m = machine(), g = new THREE.BufferGeometry(), F = (a, n) => new THREE.Float32BufferAttribute(a, n);
    g.setAttribute('position', F(m.p, 3)); g.setAttribute('normal', F(m.v, 3)); g.setAttribute('color', F(m.c, 3)); g.setAttribute('aPart', F(m.part, 1)); g.setIndex(m.idx);
    g.setAttribute('aRotor', new THREE.InstancedBufferAttribute(new Float32Array(MACHINES * 3), 3)); // rotor radius by hub height, start angle, share of the common speed
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: 0, side: THREE.DoubleSide });
    mat.onBeforeCompile = s => {
      Object.assign(s.uniforms, U);
      s.vertexShader = 'attribute float aPart;\nattribute vec3 aRotor;\nuniform float uSpin;\nvarying float vPart;\n' + s.vertexShader
        .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
vPart = aPart;
float eA = uSpin * aRotor.z + aRotor.y, eC = cos(eA), eS = sin(eA);
if (abs(aPart - 1.) < .5) objectNormal.xy = vec2(objectNormal.x * eC + objectNormal.y * eS, objectNormal.y * eC - objectNormal.x * eS);`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
if (abs(aPart - 1.) < .5) { transformed *= aRotor.x; transformed.xy = vec2(transformed.x * eC + transformed.y * eS, transformed.y * eC - transformed.x * eS); transformed += vec3(0., 1.004, .045); }
if (aPart > 1.5) { float eD = length((modelViewMatrix * instanceMatrix * vec4(0., 1., 0., 1.)).xyz) / length(instanceMatrix[1].xyz); transformed = vec3(0., 1.031, -.065) + (transformed - vec3(0., 1.031, -.065)) * max(1., eD * .36); }`);
      s.fragmentShader = 'uniform float uNight;\nuniform float uBlink;\nuniform vec3 uFill;\nvarying float vPart;\n' + s.fragmentShader
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
totalEmissiveRadiance += diffuseColor.rgb * uFill;
if (vPart > 1.5) totalEmissiveRadiance += vec3(3., .06, .03) * uNight * uBlink;`);
    };
    mat.customProgramCacheKey = () => 'wind-turbines-1';
    mesh = new THREE.InstancedMesh(g, mat, MACHINES); mesh.name = 'wind-turbines'; mesh.frustumCulled = false; mesh.count = 0;
    mesh.onBeforeRender = () => {
      const now = performance.now() / 1000; U.uSpin.value = (U.uSpin.value + speed * min(.1, now - last)) % (200 * PI); last = now;
      const t = now % 1.5; U.uBlink.value = max(0, sin(t / 1.5 * 2 * PI)); // about 40 flashes a minute
    };
    scene.add(mesh);
  }
  const unblock = () => { if (solids.length) G()?.streamer?.collider?.removeExtra?.(solids); solids.length = 0; };
  return {
    get mesh() { return mesh; }, U,
    place(x, z, low) {
      const reach = low ? SEEN * .8 : SEEN;
      const near = TURBINES.map(t => [hypot(t[0] - x, t[1] - z), t]).filter(t => t[0] < reach).sort((a, b) => a[0] - b[0]).slice(0, MACHINES);
      if (!near.length) { if (mesh) mesh.visible = false; unblock(); return 0; }
      if (!mesh) make();
      const w = G()?.weather?.liveData, ms = Number.isFinite(+w?.windSpeedMs) ? +w.windSpeedMs : 3.6, want = facing(Number.isFinite(+w?.windDirDeg) ? +w.windDirDeg : 285);
      // The nacelles follow the wind slowly
      if (turn === null) turn = want; else { const e = atan2(sin(want - turn), cos(want - turn)); turn += max(-.02, min(.02, e)); }
      speed = rotorSpeed(ms, 43);
      const A = mesh.geometry.attributes.aRotor, ax = floor(x), az = floor(z), blocks = [];
      near.forEach(([dist, [tx, tz, hub, r]], i) => {
        const y = env.H(tx, tz), h = floor(abs(sin(tx * 12.9898 + tz * 78.233) * 43758.5453) * 1000) / 1000 % 1;
        d.position.set(tx - ax, Number.isFinite(y) ? y : 0, tz - az); d.rotation.y = turn + (h - .5) * .12; d.scale.setScalar(hub); d.updateMatrix(); mesh.setMatrixAt(i, d.matrix);
        A.setXYZ(i, r / hub, h * 2 * PI, Math.round(4300 / r) / 100); // large rotors turn slower; whole hundredths, so the wrap of uSpin after 100 turns does not show
        if (dist < 400 && Number.isFinite(y)) { const q = hub * .03, P = []; for (let k = 0; k < 8; k++) P.push(tx + sin(k * PI / 4) * q, tz + cos(k * PI / 4) * q); blocks.push({ pts: new Float32Array(P), x0: tx - q, x1: tx + q, z0: tz - q, z1: tz + q, top: y + hub }); }
      });
      mesh.position.set(ax, 0, az); mesh.count = near.length; mesh.visible = true; mesh.instanceMatrix.needsUpdate = A.needsUpdate = true;
      const same = blocks.length === solids.length && blocks.every((b, i) => b.x0 === solids[i].x0 && b.z0 === solids[i].z0 && abs(b.top - solids[i].top) < .3);
      if (!same) { unblock(); solids.push(...blocks); if (blocks.length) G()?.streamer?.collider?.addExtra?.(blocks); }
      return near.length;
    },
    dispose() { unblock(); if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.dispose(); mesh.dispose(); mesh = null; } },
  };
}

// ---- solar farms
export const ROW = 6.5, FAR = 3500, QUADS = 5400, QUADS_LOW = 3600;
const BLOCK_Z = ROW * 16, BLOCK_X = 120, SOLID = 40;
// metres: tables in short pieces, tables in long pieces, strips of rows from there on; posts. The second set is for weak phones
const REACH = [160, 400, 60], REACH_LOW = [100, 250, 40];
const DEPTH = 4; // metres of panel up the slope: two modules of 2 m
/** [rows in a strip, metres of a piece] at a distance */
export const step = (d, low = false) => { const [a, b] = low ? REACH_LOW : REACH; return d < a ? [1, 20] : d < b ? [1, 60] : d < 1000 ? [16, 60] : [16, BLOCK_X]; };
/** Where a table stands: [half its depth on the ground, height of the low edge, of the high edge] */
export const table = water => { const a = (water ? 12 : 20) * PI / 180, low = water ? .35 : .8; return [DEPTH * cos(a) / 2, low, low + DEPTH * sin(a), a]; };

/**
 * Pieces of the farms round (x, z), nearest block first. H: ground height, wet: water there, ways: [ax, az, bx, bz, half width] near a farm.
 * put(corners [x, y, z] * 4 anticlockwise from above, normal, u0, u1, v0, v1, kind) returns false when full. kind: 0 table, 1 strip, 2 post
 */
export function* lay(farms, x, z, env, put, solid = null, low = false) {
  const blocks = [], [, near, posts] = low ? REACH_LOW : REACH;
  for (const f of farms) {
    const bx0 = floor((f.x + f.x0) / BLOCK_X), bx1 = floor((f.x + f.x1) / BLOCK_X), bz0 = floor((f.z + f.z0) / BLOCK_Z), bz1 = floor((f.z + f.z1) / BLOCK_Z);
    for (let i = bx0; i <= bx1; i++) for (let j = bz0; j <= bz1; j++) {
      const d = hypot(max(0, i * BLOCK_X - x, x - (i + 1) * BLOCK_X), max(0, j * BLOCK_Z - z, z - (j + 1) * BLOCK_Z));
      if (d < FAR) blocks.push([d, i, j, f]);
    }
  }
  blocks.sort((a, b) => a[0] - b[0]); yield;
  const seen = new Map(); // per farm: water level, roads and crossings of its rows
  for (const [d, i, j, f] of blocks) {
    let m = seen.get(f);
    if (!m) {
      let level = null;
      if (f.water) for (let a = 1; a < 6; a++) for (let b = 1; b < 6; b++) { const wx = f.x + f.x0 + (f.x1 - f.x0) * a / 6, wz = f.z + f.z0 + (f.z1 - f.z0) * b / 6; if (env.wet(wx, wz)) level = max(level ?? -1e9, env.H(wx, wz) + 1.4); }
      seen.set(f, m = { level, ways: d < near ? env.ways(f) : [], rows: new Map() }); yield;
    } else if (d < near && !m.near) m.ways = env.ways(f);
    m.near ||= d < near;
    const [k, len] = step(d, low), [half, foot, high, tilt] = table(m.level !== null), float = m.level !== null;
    for (let r = 0; r < 16; r += k) {
      const zm = j * BLOCK_Z + (r + k / 2) * ROW, key = zm * 2;
      let X = m.rows.get(key); if (!X) m.rows.set(key, X = crossings(zm - f.z, f.rings));
      for (let q = 0; q + 1 < X.length; q += 2) for (let s = 0; s < BLOCK_X; s += len) {
        const a = max(f.x + X[q], i * BLOCK_X + s) + (k > 1 ? 0 : .25), b = min(f.x + X[q + 1], i * BLOCK_X + s + len) - (k > 1 ? 0 : .25);
        if (b - a < (k > 1 ? 6 : 3)) continue;
        const mx = (a + b) / 2;
        if (float && !env.wet(mx, zm)) continue;
        if (f.blocks.length && f.blocks.some(([bx, bz, br]) => { const dx = max(0, abs(mx - f.x - bx) - (b - a) / 2), dz = max(0, abs(zm - f.z - bz) - k * ROW / 2 + (k > 1 ? 6 : 0)); return dx * dx + dz * dz < br * br; })) continue;
        if (k === 1 && m.ways.some(w => apart(a, b, zm, w) < w[4] + 3)) continue;
        const u0 = a - i * BLOCK_X, u1 = b - i * BLOCK_X;
        if (k > 1) {
          const z0 = zm - k * ROW / 2, z1 = zm + k * ROW / 2, up = 1.3 + d * .002, y = (px, pz) => float ? m.level + .6 : env.H(px, pz) + up;
          const P = [[a, y(a, z1), z1], [b, y(b, z1), z1], [b, y(b, z0), z0], [a, y(a, z0), z0]];
          if (!put(P, [0, 1, 0], u0, u1, k * ROW, 0, 1)) return;
          continue;
        }
        const ya = float ? m.level : env.H(a, zm), yb = float ? m.level : env.H(b, zm);
        if (!put([[a, ya + foot, zm + half], [b, yb + foot, zm + half], [b, yb + high, zm - half], [a, ya + high, zm - half]], [0, cos(tilt), sin(tilt)], u0, u1, 0, DEPTH, 0)) return;
        if (solid && hypot(mx - x, zm - z) < SOLID) solid(a, b, zm - half, zm + half, max(ya, yb) + high);
        if (d < posts && !float) for (const t of [.2, .8]) for (const [dz, top] of [[-half * .6, high - .35], [half * .6, foot + .25]]) {
          const px = a + (b - a) * t, y = ya + (yb - ya) * t;
          if (!put([[px - .06, y - .4, zm + dz], [px + .06, y - .4, zm + dz], [px + .06, y + top, zm + dz], [px - .06, y + top, zm + dz]], [0, 0, 1], 0, 0, 0, 0, 2)) return;
        }
      }
      if (k === 1) yield;
    }
    yield;
  }
}
/** Distance between a piece of a row (a to b along x at z) and a road segment, near enough for keeping clear: sampled every 3 m */
function apart(a, b, z, [ax, az, bx, bz]) {
  const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1; let o = 1e9;
  for (let x = a; ; x = min(b, x + 3)) { const t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / L)); o = min(o, hypot(ax + dx * t - x, az + dz * t - z)); if (x >= b) return o; }
}

function createSolar(env, scene) {
  const { THREE } = env, U = { uFill: { value: new THREE.Color(0) }, uGround: { value: new THREE.Color() } };
  let mesh = null, job = null, raf = 0, at = null, sum = 0, solids = [], farms = [], asked = '', worst = 0;
  const wet = (x, z) => env.cover(x, z) === 3;
  const world = {
    H: env.H, wet,
    ways(f) {
      const out = []; for (const w of G()?.streamer?.roadWaysAround?.(f.x, f.z, hypot(f.x1 - f.x0, f.z1 - f.z0) / 2 + 10) || []) for (let i = 0; i + 1 < w.pts.length; i++) out.push([...w.pts[i], ...w.pts[i + 1], w.w / 2]);
      return out;
    },
  };
  function make() {
    const n = QUADS * 4, g = new THREE.BufferGeometry(), I = new Uint16Array(QUADS * 6);
    for (let i = 0; i < QUADS; i++) I.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6);
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(n * 4), 4, true)); g.setAttribute('aPv', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setIndex(new THREE.BufferAttribute(I, 1)); g.setDrawRange(0, 0); g.boundingSphere = new THREE.Sphere();
    const mat = new THREE.MeshStandardMaterial({ roughness: .6, metalness: 0, side: THREE.DoubleSide });
    mat.onBeforeCompile = s => {
      Object.assign(s.uniforms, U);
      s.vertexShader = 'attribute vec3 aPv;\nvarying vec3 vPv;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPv = aPv;');
      s.fragmentShader = 'uniform vec3 uFill;\nuniform vec3 uGround;\nvarying vec3 vPv;\nfloat ePanel = 0.;\n' + s.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>
{
  vec2 eW = max(fwidth(vPv.xy), vec2(1e-4));
  vec3 eGlass = vec3(.012, .022, .05), eSteel = vec3(.32, .33, .34);
  if (vPv.z > 1.5) diffuseColor.rgb = eSteel;
  else if (vPv.z > .5) {
    // a strip of rows: ${(DEPTH * .94 / ROW).toFixed(3)} of its depth is panels, blended once a row is finer than a pixel
    float eR = fract(vPv.y / ${ROW.toFixed(1)}), eF = eW.y / ${ROW.toFixed(1)}, eS = ${(DEPTH * .94 / ROW).toFixed(3)}, eO = (1. - eS) * .5;
    ePanel = mix(smoothstep(eO - eF, eO + eF, eR) * (1. - smoothstep(1. - eO - eF, 1. - eO + eF, eR)), eS, smoothstep(.25, .6, eF));
    diffuseColor.rgb = mix(uGround, eGlass, ePanel);
  } else if (gl_FrontFacing) {
    // aluminium frames of modules 1.13 m by 2 m
    vec2 eC = vPv.xy / vec2(1.13, 2.), eD = abs(fract(eC + .5) - .5) * vec2(1.13, 2.);
    vec2 eL = (1. - smoothstep(vec2(.01), vec2(.01) + eW, eD)) * min(vec2(1.), vec2(.03) / eW + .12);
    ePanel = 1. - max(eL.x, eL.y);
    diffuseColor.rgb = mix(eSteel, eGlass, ePanel);
  } else diffuseColor.rgb = vec3(.3, .31, .32);
}`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .16, ePanel);')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uFill;');
    };
    mat.customProgramCacheKey = () => 'solar-farm-1';
    mesh = new THREE.Mesh(g, mat); mesh.name = 'solar-farm'; mesh.visible = false; scene.add(mesh);
  }
  const unblock = () => { if (solids.length) G()?.streamer?.collider?.removeExtra?.(solids); solids = []; };
  function start(x, z, low) {
    if (!mesh) make();
    const g = mesh.geometry, P = g.attributes.position.array, N = g.attributes.normal.array, V = g.attributes.aPv.array, ax = floor(x), az = floor(z), cap = low ? QUADS_LOW : QUADS;
    let n = 0, r = 0; const blocks = [], box = [1e9, 1e9, -1e9, -1e9];
    // A picture may be drawn between two slices: the arrays only reach the graphics chip at the end
    const put = (C, v, u0, u1, v0, v1, kind) => {
      if (n >= cap) return false;
      for (let i = 0; i < 4; i++) {
        const o = n * 4 + i, [cx, cy, cz] = C[i]; P[o * 3] = cx - ax; P[o * 3 + 1] = cy; P[o * 3 + 2] = cz - az;
        N[o * 4] = v[0] * 127; N[o * 4 + 1] = v[1] * 127; N[o * 4 + 2] = v[2] * 127;
        V[o * 3] = i === 0 || i === 3 ? u0 : u1; V[o * 3 + 1] = i < 2 ? v0 : v1; V[o * 3 + 2] = kind;
        box[0] = min(box[0], cy); box[2] = max(box[2], cy); r = max(r, hypot(cx - ax, cz - az));
      }
      n++; return true;
    };
    const solid = (a, b, z0, z1, top) => blocks.push({ pts: new Float32Array([a, z0, b, z0, b, z1, a, z1]), x0: a, x1: b, z0, z1, top });
    job = { gen: lay(farms, x, z, world, put, solid, low), end() {
      for (const k of ['position', 'normal', 'aPv']) { const A = g.attributes[k]; A.clearUpdateRanges(); A.addUpdateRange(0, n * 4 * A.itemSize); A.needsUpdate = true; }
      g.setDrawRange(0, n * 6); mesh.position.set(ax, 0, az); mesh.visible = n > 0; stats.quads = n;
      const y = n ? (box[0] + box[2]) / 2 : 0; g.boundingSphere.center.set(0, y, 0); g.boundingSphere.radius = hypot(r, n ? box[2] - y : 0) + 5;
      unblock(); solids = blocks; if (blocks.length) G()?.streamer?.collider?.addExtra?.(blocks);
    } };
    raf ||= requestAnimationFrame(run);
  }
  function run() {
    raf = 0; if (!job) return;
    const t = performance.now(); let r;
    do r = job.gen.next(); while (!r.done && performance.now() - t < 2);
    worst = max(worst, performance.now() - t); stats.maxMs = worst;
    if (r.done) { job.end(); job = null; } else raf = requestAnimationFrame(run);
  }
  const stats = { quads: 0, farms: 0, maxMs: 0 };
  // Heights at a few farms: terrain that arrives or gets finer moves the panels with it
  const ground = () => farms.slice(0, 6).reduce((s, f) => s + env.H(f.x, f.z) + env.H(f.x + f.x0 / 2, f.z + f.z0 / 2) + (wet(f.x, f.z) ? 7 : 0), farms.length * 1e4);
  return {
    get mesh() { return mesh; }, stats, get busy() { return !!job; },
    tick(x, z, low, fill, winter) {
      const names = tilesIn(x - FAR, z - FAR, x + FAR, z + FAR), key = names.join();
      if (key !== asked) { asked = key; farms = []; at = null; }
      Promise.all(names.map(tile)).then(list => {
        if (key !== asked) return;
        const near = new Map(); // a farm across a tile edge is in both files
        for (const t of list) for (const f of t || []) if (hypot(max(0, f.x + f.x0 - x, x - f.x - f.x1), max(0, f.z + f.z0 - z, z - f.z - f.z1)) < FAR) near.set(f.x + ',' + f.z, f);
        farms = [...near.values()].sort((a, b) => hypot(a.x - x, a.z - z) - hypot(b.x - x, b.z - z)); stats.farms = farms.length;
      });
      if (!farms.length) { if (mesh) mesh.visible = false; job = null; unblock(); at = null; return; }
      if (mesh) { if (fill) U.uFill.value.copy(fill); U.uGround.value.setRGB(...(winter ? [.17, .15, .08] : [.1, .14, .045])); }
      if (job) return;
      const s = ground(); if (at && hypot(at[0] - x, at[1] - z) < 25 && abs(s - sum) < .4) return;
      at = [x, z]; sum = s; start(x, z, low);
    },
    dispose() { cancelAnimationFrame(raf); job = null; asked = null; farms = []; unblock(); if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.dispose(); mesh = null; } },
  };
}

export function createEnergy(env, scene) {
  const wind = createTurbines(env, scene), solar = createSolar(env, scene), stats = { get turbines() { return n; }, solar: solar.stats };
  let n = 0, k = 0;
  return {
    stats, wind, solar,
    /** twice a second with the player's place, the light that fills the night and how much the street lamps glow */
    tick(x, z, fill, glow) {
      if (!(k++ & 3)) n = wind.place(x, z, env.low);
      if (fill) wind.U.uFill.value.copy(fill); wind.U.uNight.value = glow || 0;
      solar.tick(x, z, env.low, fill, env.bare);
    },
    dispose() { wind.dispose(); solar.dispose(); },
  };
}
