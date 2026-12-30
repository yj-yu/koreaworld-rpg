// The wind turbines of South Korea at their real places: the coast and hills of Jeju, Gapado, Jaeundo and the other islands of Sinan, Wando, the farms in the
//   sea off Hangyeong, Buan and Yeonggwang, and the ridges of Gangwon and Yeongyang. They turn into the wind of the game and as fast as it blows.
//   Two instanced meshes: far (one draw call, about 100 triangles a machine) and, within 900 m, the five closest ones in detail (one more). No textures, no shadow pass.
//   Places: public/data/nature/wind-farms.json (scripts/bake-wind-farms.mjs). Fetched the first time a player comes within SEEN of one, so never in Seoul.
//   Facts: a rotor turns clockwise seen from the wind, starts near 3 m/s, stops over 25 m/s, and its tips stay under about 80 m/s.
//   ESTIMATED: sizes (by class), shapes, red bands on the blades, wind at the hub (1.35 times the wind at 10 m), all lamps of a farm blinking together.
import { hash } from './kit.js';
const { hypot, sin, cos, PI, max, min, abs, round } = Math;
export const SEEN = 11000, FINE = 900, MOST = 112, CLOSE = 5, SOLID = 500;
const TIP = 80, RATIO = 7.5, HUB_WIND = 1.35, CUT_IN = 3, CUT_OUT = 25;
/** Wind of the game in m/s at 10 m: the live value, else at least what the chosen weather stands for. The same rule as the trees (swayWindMs in src/tree-wind.js, compared in tests/nature-wind-farms.mjs) */
export function windMs(W) { const v = +W?.liveData?.windSpeedMs, k = Number.isFinite(v); return W?.liveOn && k ? max(0, v) : max(k ? v : 3.6, { wind: 12, rain: 6, snow: 4 }[W?.mode] || 0); }
/** Speed of the blade tips in m/s for a wind of v m/s at 10 m height; a parked rotor keeps idling very slowly */
export function tipSpeed(v) { const w = max(0, v) * HUB_WIND; return w < CUT_IN || w > CUT_OUT ? .8 : min(TIP, w * RATIO); }
/** Heading of the nacelle (its front looks along sin, cos of it in x, z) for a wind that comes from deg, clockwise from north */
export const facing = deg => PI - deg * PI / 180;

const WHITE = [.88, .89, .89], GREY = [.72, .74, .75], RED = [.72, .13, .10], YELLOW = [.88, .68, .10], CONC = [.62, .61, .58], DARK = [.30, .33, .35];
// Parts: 0 tower (y 0..1 up to the hub, below 0 metres), 1 nacelle and 2 rotor (their own axes), 3 lamp, 4 the foundation of machines in the sea, 5 ring, door and steps of those on land
export function shape(fine) {
  const P = [], N = [], C = [], K = [], I = [];
  const v = (p, n, c, k) => { P.push(...p); const l = hypot(...n) || 1; N.push(...n.map(q => q / l)); C.push(...c.map(q => q ** 2.2)); K.push(k); return P.length / 3 - 1; };
  const quad = (a, b, c, d) => I.push(a, b, c, a, c, d);
  // rings of points round the y axis, [y, radius, colour] from the foot up
  const lathe = (R, sides, k) => { for (let j = 0; j < R.length; j++) for (let i = 0; i <= sides; i++) { const a = i / sides * 2 * PI; v([sin(a) * R[j][1], R[j][0], cos(a) * R[j][1]], [sin(a), 0, cos(a)], R[j][2], k); if (j && i) { const e = P.length / 3 - 1, f = e - sides - 1; quad(f - 1, f, e, e - 1); } } };
  const box = (x, y, z, w, h, l, c, k) => { for (const [n, u, t] of [[[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]]]) { const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, m]) => v([x + (n[0] + u[0] * s + t[0] * m) * w / 2, y + (n[1] + u[1] * s + t[1] * m) * h / 2, z + (n[2] + u[2] * s + t[2] * m) * l / 2], n, c, k)); quad(...q); } };

  if (fine) {
    lathe([[-4, 3.6, CONC], [.35, 3.6, CONC]], 20, 5); lathe([[.35, 3.6, CONC], [.36, 1.9, CONC]], 20, 5);
    const T = [[0, 2.15, WHITE]]; for (const s of [.32, .66]) T.push([s, 2.15 - .85 * s, WHITE], [s + .001, 2.2 - .85 * s, GREY], [s + .006, 2.2 - .85 * s, GREY], [s + .007, 2.15 - .85 * s, WHITE]); T.push([.985, 1.3, WHITE]); lathe(T, 18, 0);
    box(0, 1.9 - .001, 2.12, 1, 2.1, .14, DARK, 5); for (let i = 0; i < 4; i++) box(0, .32 + i * .16, 3.3 - i * .28, 1.2, .08, .3, GREY, 5);
    // nacelle: a rounded box, then the hub with its nose
    const S = [[-7.2, .75, .8], [-6.6, 1.5, 1.6], [-1, 1.75, 1.8], [1.9, 1.7, 1.75], [2.5, 1.35, 1.35]], n = 16, at = ([z, w, h], i) => { const a = i / n * 2 * PI, c = cos(a), s = sin(a), r = 1 / (abs(c) ** 4 + abs(s) ** 4) ** .25; return [[c * r * w, s * r * h, z], [c, s, 0]]; };
    S.forEach((q, j) => { for (let i = 0; i <= n; i++) { const [p, m] = at(q, i); v(p, j ? j < S.length - 1 ? m : [m[0], m[1], .8] : [m[0], m[1], -1.2], WHITE, 1); if (j && i) { const e = P.length / 3 - 1, f = e - n - 1; quad(f - 1, f, e, e - 1); } } });
    const o = v([0, 0, -7.35], [0, 0, -1], GREY, 1), f0 = o - S.length * (n + 1); for (let i = 0; i < n; i++) I.push(o, f0 + i + 1, f0 + i);
    box(0, 2.05, -5.4, 2.1, .7, 1.3, GREY, 1); for (const s of [-.7, .7]) box(s, 2.6, -6.6, .07, 1.7, .07, DARK, 1);
  } else {
    lathe([[-4, 2.3, WHITE], [0, 2.1, WHITE], [1, 1.35, WHITE]], 4, 0); box(0, 0, -2.4, 3.2, 3.4, 9, WHITE, 1);
  }
  { // hub, in metres of a rotor of 42 m; blades: x chord, y span, z thickness, all as shares of the rotor radius
    const R = fine ? [[2.5, 1.5], [3.9, 1.7], [5.2, 1.25], [6, .5], [6.15, 0]] : [[2.1, 1.5], [6, .3]], s = fine ? 12 : 3, k = 1 / 42;
    R.forEach(([z, r], j) => { for (let i = 0; i <= s; i++) { const a = i / s * 2 * PI; v([cos(a) * r * k, sin(a) * r * k, (z - 3.9) * k], [cos(a), sin(a), j / R.length], WHITE, 2); if (j && i) { const e = P.length / 3 - 1, f = e - s - 1; quad(f - 1, f, e, e - 1); } } });
    //            span, chord, thickness, twist
    const B = fine ? [[.03, .05, .05, 0], [.07, .052, .048, 0], [.13, .072, .036, .3], [.21, .084, .024, .22], [.34, .067, .016, .14], [.52, .048, .011, .07], [.72, .034, .0075, .03], [.86, .025, .005, 0], [.8601, .025, .005, 0], [.93, .019, .004, 0], [.985, .010, .002, 0], [1, .002, .001, 0]] : [[.03, .05, .045, 0], [.2, .08, .022, .2], [.86, .026, .006, 0], [.8601, .026, .006, 0], [1, .008, .002, 0]], m = fine ? 8 : 3;
    for (let b = 0; b < 3; b++) { const q = b * 2 * PI / 3, cq = cos(q), sq = sin(q); B.forEach(([y, c, t, w], j) => { for (let i = 0; i <= m; i++) {
      const a = i / m * 2 * PI, u = cos(a) * c / 2 - (j > 1 ? c * .18 : 0), z = sin(a) * t / 2 * (j > 1 ? 1 + .4 * cos(a) : 1), x = u * cos(w) - z * sin(w), d = u * sin(w) + z * cos(w), nx = cos(a) * t, nz = sin(a) * c, X = nx * cos(w) - nz * sin(w), Z = nx * sin(w) + nz * cos(w);
      v([x * cq - y * sq, x * sq + y * cq, d], [X * cq, X * sq, Z], y > .86 && y < .95 ? RED : WHITE, 2); if (j && i && y !== .8601) { const e = P.length / 3 - 1, f = e - m - 1; quad(f, f - 1, e - 1, e); } } }); }
  }
  { const o = [[0, 1, 0], [1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 0, -1], [0, -1, 0]].map(p => v(p, p, RED, 3)); for (let i = 1; i < 5; i++) { const j = i % 4 + 1; I.push(o[0], o[j], o[i], o[5], o[i], o[j]); } }
  lathe([[-14, 2.7, YELLOW], [9, 2.7, YELLOW]], fine ? 16 : 4, 4); if (fine) { lathe([[9, 2.7, YELLOW], [9.01, 5, YELLOW], [9.4, 5, YELLOW]], 16, 4); lathe([[9.41, 5, GREY], [9.42, 0, GREY]], 16, 4); lathe([[10.4, 4.95, YELLOW], [10.5, 4.95, YELLOW]], 16, 4); for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI; box(sin(a) * 4.95, 9.95, cos(a) * 4.95, .08, 1.1, .08, YELLOW, 4); } }
  return { P, N, C, K, I };
}

const HEAD = `attribute float aPart; attribute vec4 aAt; attribute vec4 aDim; // x, y, z of the foot, 1 in the sea; hub height, rotor radius, phase, size class
uniform float uWndYaw; uniform float uWndSpin[8]; uniform vec3 uWndEye; varying float vWndLamp;
// The beacon is bolted to the nacelle. It follows the yaw but never
// participates in rotor spin, even when the blade tips are moving fast.
vec3 wndYaw(vec3 p) {
  float c = cos(uWndYaw), s = sin(uWndYaw);
  return vec3(c * p.x + s * p.z, p.y, c * p.z - s * p.x);
}
vec3 wndTurn(vec3 p, vec4 d) {
  if (aPart > 1.5 && aPart < 2.5) {
    float a = d.z - uWndSpin[int(d.w + .5)], c = cos(a), s = sin(a);
    p.xy = mat2(c, s, -s, c) * p.xy;
  }
  return wndYaw(p);
}
`;
const NORMAL = 'vec3 objectNormal = vec3(normal); if (aPart > .5 && aPart < 2.5) objectNormal = wndTurn(objectNormal, aDim);';
const PLACE = `vec3 transformed = position; vWndLamp = 0.; {
  float k = aDim.x / 80., away = distance(uWndEye, aAt.xyz + vec3(0., aDim.x, 0.)), wide = away * 3.2e-4; // thin parts never fall far under half a pixel
  if (aPart < .5) { transformed.xz *= max(k, wide / max(length(position.xz), .1)); if (position.y > 0.) transformed.y = position.y * aDim.x; }
  else if (aPart < 1.5) transformed = wndTurn(position * k, aDim) + vec3(0., aDim.x, 0.);
  else if (aPart < 2.5) { vec3 p = position * aDim.y; p.z *= max(1., wide * .4 / max(aDim.y * .01, .1)); p.z += 3.9 * k; transformed = wndTurn(p, aDim) + vec3(0., aDim.x, 0.); }
  else if (aPart < 3.5) { vWndLamp = 1.; transformed = position * max(.22, away * 2.4e-3) + wndYaw(vec3(0., 2.6 * k, -5.2 * k)) + vec3(0., aDim.x, 0.); }
  else if (aPart < 4.5) transformed *= aAt.w; // folded away on land
  else { transformed.xz *= k; transformed *= 1. - aAt.w; }
  transformed += aAt.xyz; }`;

// bake-wind-farms sorts the packed [x,z,class,sea] records north to south.
// Keep the original offsets for rotor phase and collision identity, even
// when several towers share a latitude or are equidistant from the player.
export function sightings(at, px, pz) {
  let lo = 0, hi = at.length / 4;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (at[mid * 4 + 1] - pz <= -SEEN) lo = mid + 1;
    else hi = mid;
  }
  const found = [];
  for (let i = lo * 4; i < at.length; i += 4) {
    const z = at[i + 1], dz = z - pz;
    if (dz >= SEEN) break;
    const x = at[i], dx = x - px;
    if (abs(dx) >= SEEN) continue;
    const d = hypot(dx, dz);
    if (d < SEEN) found.push([d, x, z, at[i + 2], at[i + 3], 0, i / 4]);
  }
  return found;
}

export function createWindFarms(env, scene) {
  const { THREE } = env, U = { uWndYaw: { value: 0 }, uWndSpin: { value: new Float32Array(8) }, uWndEye: { value: new THREE.Vector3() }, uWndFill: { value: new THREE.Color(0) }, uWndLamp: { value: 0 } };
  let D = null, asked = false, dead = false, far = null, near = null, lx = 1e9, lz = 1e9, ver = 0, last = 0, goal = 0, speed = 0, on = 0, set = false;
  const solids = new Map(), stats = { seen: 0, close: 0 };
  function mesh(fine) {
    const s = shape(fine), n = fine ? CLOSE : MOST, g = new THREE.BufferGeometry();
    for (const [k, a, w] of [['position', s.P, 3], ['normal', s.N, 3], ['color', s.C, 3], ['aPart', s.K, 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, w)); g.setIndex(s.I);
    for (const k of ['aAt', 'aDim']) { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.usage = THREE.DynamicDrawUsage; g.setAttribute(k, a); }
    const m = new THREE.MeshLambertMaterial({ vertexColors: true });
    m.onBeforeCompile = q => {
      Object.assign(q.uniforms, U); q.vertexShader = HEAD + q.vertexShader.replace('#include <beginnormal_vertex>', NORMAL).replace('#include <begin_vertex>', PLACE);
      q.fragmentShader = 'uniform vec3 uWndFill; uniform float uWndLamp; varying float vWndLamp;\n' + q.fragmentShader
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif (vWndLamp > .5 && uWndLamp < .02) discard;\ntotalEmissiveRadiance += diffuseColor.rgb * uWndFill;')
        .replace('#include <fog_fragment>', '#include <fog_fragment>\nif (vWndLamp > .5) gl_FragColor = vec4(mix(gl_FragColor.rgb, vec3(1., .10, .05), uWndLamp), 1.);');
    };
    m.customProgramCacheKey = () => 'wind-farms-2';
    const o = new THREE.InstancedMesh(g, m, n); o.instanceMatrix.array.forEach((_, i, a) => { a[i] = +(i % 16 % 5 === 0); }); o.count = 0; o.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1); // matrices stay 1: the shader places the parts
    o.name = fine ? 'wind-turbines-near' : 'wind-turbines'; o.castShadow = o.receiveShadow = false; o.matrixAutoUpdate = false;
    o.onBeforeRender = (_, __, cam) => {
      const t = performance.now(), dt = min(.1, (t - last) / 1000); if (dt > .001) { last = t; D.size.forEach(([, , r], i) => { U.uWndSpin.value[i] = (U.uWndSpin.value[i] + speed / r * dt) % (2 * PI); }); let d = (goal - U.uWndYaw.value) % (2 * PI); d = d > PI ? d - 2 * PI : d < -PI ? d + 2 * PI : d; U.uWndYaw.value += max(-.02 * dt, min(.02 * dt, d)); }
      U.uWndEye.value.setFromMatrixPosition(cam.matrixWorld).sub(o.position); U.uWndLamp.value = on > .4 && t % 3000 < 1100 ? 1 : 0; // 20 flashes a minute
    };
    return o;
  }
  function wind() { const W = globalThis.__game?.weather; speed = tipSpeed(windMs(W)); goal = facing(+W?.liveData?.windDirDeg || 0); if (!set) { set = true; U.uWndYaw.value = goal; } }
  function put(o, L, start, count, ox, oz) {
    const g = o.geometry, a = g.attributes.aAt, d = g.attributes.aDim; let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    o.count = count;
    if (!count) { o.removeFromParent(); return; }
    for (let n = 0; n < count; n++) {
      const row = L[start + n], c = row[3], y = row[5], dims = D.size[c];
      const h = dims[1], r = dims[2], u = row[1] - ox, v = row[2] - oz, width = r + 8;
      a.setXYZW(n, u, y, v, row[4]);
      d.setXYZW(n, h, r, hash(row[6], 7) * 2 * PI, c);
      lo[0] = min(lo[0], u - width); hi[0] = max(hi[0], u + width);
      lo[1] = min(lo[1], y - 14); hi[1] = max(hi[1], y + (h + r));
      lo[2] = min(lo[2], v - width); hi[2] = max(hi[2], v + width);
    }
    for (const b of [a, d]) { b.clearUpdateRanges(); b.addUpdateRange(0, count * 4); b.needsUpdate = true; }
    o.boundingSphere.center.set((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2); o.boundingSphere.radius = hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2;
    o.position.set(ox, 0, oz); o.updateMatrix(); o.matrixWorldNeedsUpdate = true; if (!o.parent) scene.add(o);
  }
  // Source positions and mesh origins are integer metres. At this range
  // the existing float attributes retain both horizontal offsets exactly.
  // Compare heights in the same precision that the renderer receives.
  function height(x, z, sea) {
    const y = env.H(x, z);
    return !Number.isFinite(y) ? 0 : sea ? max(0, min(y, 1)) : y;
  }
  function settled(o) {
    if (!o?.count) return true;
    const a = o.geometry.attributes.aAt.array;
    for (let i = 0; i < o.count * 4; i += 4) {
      const y = height(a[i] + o.position.x, a[i + 2] + o.position.z, a[i + 3]);
      if (Math.fround(y) !== a[i + 1]) return false;
    }
    return true;
  }

  // Keep geometry across short trips over the sight boundary. Release it
  // after 30 s out of range, even if the player stands still inland.
  let retire = 0, owner; // Remember the actual collision list, which can be replaced in place.
  function release() {
    for (const o of [far, near]) if (o) {
      o.removeFromParent();
      o.geometry.dispose();
      o.material.dispose();
      o.dispose();
    }
    far = near = null;
    retire = 0;
  }
  function removeSolids(old) {
    if (!old.size || !owner) return;
    let n = 0;
    for (const e of owner) if (!old.has(e)) owner[n++] = e;
    owner.length = n;
  }
  function block(L) { // towers near the player stop walkers, cars and flight
    const C = globalThis.__game?.streamer?.collider;
    if (owner !== C?.extra) {
      if (solids.size) removeSolids(new Set(solids.values()));
      solids.clear();
      owner = C?.extra;
    }
    if (!C?.extra) return;
    const want = new Map(), old = new Set();
    for (let i = 0; i < L.length && L[i][0] < SOLID; i++) want.set(L[i][6], L[i]);
    for (const [i, b] of solids) if (!want.has(i) || abs(b.y - want.get(i)[5]) > .3) { old.add(b); solids.delete(i); }
    removeSolids(old);
    for (const [i, [, x, z, c, , y]] of want) if (!solids.has(i)) { const r = 2.1 * D.size[c][1] / 80, b = { pts: new Float32Array([x - r, z - r, x + r, z - r, x + r, z + r, x - r, z + r]), x0: x - r, z0: z - r, x1: x + r, z1: z + r, top: y + D.size[c][1], y }; solids.set(i, b); C.extra.push(b); }
  }
  return {
    stats, get far() { return far; }, get near() { return near; },
    tick(px, pz, lamp, glow) {
      if (dead) return;
      if (retire && --retire === 0) release();
      if (!D) { if (!asked && hypot(px, pz) > 32500 - SEEN) { asked = true; env.json('nature/wind-farms.json').then(d => { if (!dead) D = d; }, () => { asked = false; }); } return; }
      if (lamp) U.uWndFill.value.copy(lamp).multiplyScalar(.35); on = glow || 0; wind();
      if (hypot(px - lx, pz - lz) < 60 && ++ver % 6) return; // the ground of the towers arrives later: look again every 3 s
      // A late terrain tile or a new collider must still reach the full
      // placement path. Weather and rotor uniforms update independently.
      if (px === lx && pz === lz && (!stats.seen ||
        (owner && owner === globalThis.__game?.streamer?.collider?.extra && settled(near) && settled(far)))) return;
      lx = px; lz = pz;
      const L = sightings(D.at, px, pz);
      if (!L.length && !stats.seen) return;
      retire = L.length ? 0 : 60;
      L.sort((a, b) => a[0] - b[0]);
      L.length = min(L.length, MOST);
      for (const l of L) l[5] = height(l[1], l[2], l[4]);
      // After sorting, the detailed towers form a prefix. Both mesh
      // writers consume one list, including ties at the capacity limit.
      let close = 0;
      while (close < L.length && close < CLOSE && L[close][0] < FINE) close++;
      const ox = round(px), oz = round(pz);
      far ||= mesh(false);
      if (close) near ||= mesh(true);
      if (near) put(near, L, 0, close, ox, oz);
      put(far, L, close, L.length - close, ox, oz);
      block(L);
      if (!L.length) owner = null;
      stats.seen = L.length;
      stats.close = close;
    },
    dispose() {
      dead = true;
      removeSolids(new Set(solids.values()));
      solids.clear();
      owner = D = null;
      release();
    },
  };
}
