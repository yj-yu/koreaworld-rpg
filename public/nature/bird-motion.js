// The birds of water-birds.js in motion: they rest, swim, walk, feed and look about, draw back from people and cars, take off at the flight
//   distance of their kind, settle at another place near by and come home when it is quiet. One draw call for all of them, at most 6,000 triangles.
// Every corner knows three postures (rest, awake, flying) and its bird; the vertex shader mixes them and turns head, wings and legs. A frame only writes
//   six numbers of four per bird to a small texture. Without birds near the mesh leaves the scene and nothing runs.
// Other birds of the game: the pigeons of country towns (public/journey/pigeon-core.js) stay on foot squares outside Seoul and take three draws while they
//   fly, so only their idea is shared here (bunch, flight distance, landing 25 to 40 m away).
// Flight distance: feral pigeon 4 m, the mean of 312 approaches in European towns (Morelli et al. 2022, Sci. Total Environ.). ESTIMATES: the distances of
//   the other kinds, half of it for passers-by they are used to, speeds, wing beats, heights and all times.
const { hypot, sin, cos, PI, max, min, abs, atan2, exp } = Math, TAU = PI * 2;
export const MAXB = 96, CAPT = 6000, UNIT = 8000, ROWS = 6;
// fid: flight distance (m), v: speed in the air (m/s), hz: wing beats a second, amp: half the beat (radians), h: height of a short flight, go: speed on foot or swimming,
// glide: share of the time the wings are held still
export const WAYS = {
  duck: { fid: 13, v: 13, hz: 6.5, amp: .75, h: 6, go: .45, bunch: 1 }, raft: { fid: 17, v: 12, hz: 8.5, amp: .6, h: 3.5, go: .5, bunch: 1 },
  heron: { fid: 22, v: 9, hz: 2.1, amp: .62, h: 6, go: .2, glide: .12 }, corm: { fid: 24, v: 13, hz: 4.2, amp: .55, h: 3, go: .4, glide: .1 },
  gull: { fid: 9, v: 9.5, hz: 3, amp: .6, h: 7, go: .15, glide: .3, bunch: 1 }, magpie: { fid: 8, v: 8, hz: 5, amp: .75, h: 4.5, go: .55, glide: .3 },
  pigeon: { fid: 4, v: 12, hz: 6.5, amp: .95, h: 6, go: .35, glide: .12, bunch: 1 }, sparrow: { fid: 4.5, v: 8, hz: 13, amp: .9, h: 2.6, go: .9, glide: .35, bunch: 1 },
};
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ss = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const turn = (a, b, k) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; else if (d < -PI) d += TAU; return a + clamp(d, -k, k); }, ease = (a, b, k) => a + (b - a) * k;
const bez = (a, b, c, d, t) => { const u = 1 - t; return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d; };

const vertexHead = wide => `uniform highp sampler2D uBird;
attribute vec4 aPB; attribute vec4 aPC; attribute vec4 aNB; attribute vec3 aNC; // aPB.w: weight or share of the span, aPC.w: bird, aNB.w: part
varying vec3 vBlob; varying float vShade;
vec3 birdP; vec3 birdN;
void turnAt(inout float a, inout float b, float s, float c) { float t = a * c - b * s; b = a * s + b * c; a = t; }
void bird(vec3 pa, vec3 na) {
  int id = int(aPC.w + .5), part = int(aNB.w * 127. + .5); float w = aPB.w / 255.;
#define ROW(i) texelFetch(uBird, ${wide ? `ivec2(id * ${ROWS} + i, 0)` : 'ivec2(i, id)'}, 0)
  vec4 r0 = ROW(0), r1 = ROW(1), r2 = ROW(2), r3 = ROW(3), r4 = ROW(4), r5 = ROW(5); const float U = 1. / ${UNIT}.;
  vShade = r3.w; vBlob = vec3(0.);
  if (part == 4) { vBlob = vec3(sign(pa.xz), r5.w); birdP = vec3(r0.x, r5.y, r0.z) + vec3(pa.x, 0., pa.z) * U * r5.z * step(.01, r5.w); birdN = vec3(0., 1., 0.); return; }
  float f = r1.w; vec3 p = mix(mix(pa, aPB.xyz, r1.z), aPC.xyz, f) * U, n = mix(mix(na, aNB.xyz, r1.z), aNC, f);
  if (part == 1) { // head and neck
    float k = w * (1. - f), a = r2.w * k, b = r2.z * k; p.yz -= r4.xy; turnAt(p.z, p.y, -sin(a), cos(a)); turnAt(n.z, n.y, -sin(a), cos(a));
    turnAt(p.x, p.z, -sin(b), cos(b)); turnAt(n.x, n.z, -sin(b), cos(b)); p.yz += r4.xy; p.z += r3.x * k;
  } else if (part == 2) { // wings beat round the shoulder, the hand follows the arm
    float s = sign(aPC.x), d = max(0., abs(p.x) - r4.z), a = f * (r2.x + r2.y * smoothstep(.25, 1., w)), h = p.y - r4.w; if (f > .01) { p.x = s * (min(abs(p.x), r4.z) + d * cos(a) - h * sin(a) * step(.001, d)); p.y = r4.w + d * sin(a) + h * cos(a); turnAt(n.x, n.y, s * sin(a), cos(a)); }
  } else if (part == 3) { float s = sign(aPC.x), k = (1. - f) * r3.z * clamp(1. - p.y / max(r5.x, .001), 0., 1.); p.z += k * s * sin(r3.y); p.y += k * .5 * max(0., s * cos(r3.y)); }
  if (part != 3 || f > .3) { float s = sin(r1.x), c = cos(r1.x); p.y -= r5.x; turnAt(p.z, p.y, s, c); turnAt(n.z, n.y, s, c); s = sin(r1.y); c = cos(r1.y); turnAt(p.x, p.y, s, c); turnAt(n.x, n.y, s, c); p.y += r5.x; }
  float s = sin(r0.w), c = cos(r0.w); birdP = r0.xyz + vec3(c * p.x + s * p.z, p.y, c * p.z - s * p.x); birdN = normalize(vec3(c * n.x + s * n.z, n.y, c * n.z - s * n.x) + vec3(0., 1e-4, 0.));
}
`;

/** Joins the models of the shown birds in one buffer. A model: { n corners, a, b, c Int16 x 4, na, nb, nc Int8 x 4, col Uint8 x 4, pivot, wing, hip, up, blob } */
export function createBirdMesh(THREE, renderer) {
  // Six RGBA texels per bird, packed in draw order. One WebGL row
  // allows a partial upload without a separate call for every bird.
  const wide = !!renderer?.isWebGLRenderer;
  const N = CAPT * 3, BA = THREE.BufferAttribute, geo = new THREE.BufferGeometry(), at = {
    position: new BA(new Int16Array(N * 4), 4), aPB: new BA(new Int16Array(N * 4), 4), aPC: new BA(new Int16Array(N * 4), 4),
    normal: new BA(new Int8Array(N * 4), 4, true), aNB: new BA(new Int8Array(N * 4), 4, true), aNC: new BA(new Int8Array(N * 4), 4, true), color: new BA(new Uint8Array(N * 4), 4, true) };
  for (const k in at) { at[k].usage = THREE.DynamicDrawUsage; geo.setAttribute(k, at[k]); }
  geo.setDrawRange(0, 0); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1);
  const D = new Float32Array(ROWS * MAXB * 4), tex = new THREE.DataTexture(D, wide ? ROWS * MAXB : ROWS, wide ? 1 : MAXB, THREE.RGBAFormat, 1015); // 1015: 32 bit floats
  tex.minFilter = tex.magFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.needsUpdate = true;
  const U = { uBird: { value: tex }, uBirdFill: { value: new THREE.Color(0) } }, mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + vertexHead(wide)).replace('#include <beginnormal_vertex>', 'bird(position, normal);\nvec3 objectNormal = birdN;').replace('#include <begin_vertex>', 'vec3 transformed = birdP;');
    s.fragmentShader = 'varying vec3 vBlob; varying float vShade; uniform vec3 uBirdFill;\n' + s.fragmentShader
      .replace('#include <alphatest_fragment>', `if (vBlob.z > 0.) { // soft dark patch below a bird on the ground
  diffuseColor = vec4(0., 0., 0., vBlob.z * (1. - smoothstep(.15, 1., length(vBlob.xy))));
#ifdef ALPHA_TO_COVERAGE
  if (diffuseColor.a < .02) discard;
#else
  if (fract(dot(floor(mod(gl_FragCoord.xy, 4.)), vec2(.5, .3125)) + .1) >= diffuseColor.a) discard;
#endif
} else diffuseColor.rgb *= vShade;`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += uBirdFill * min(diffuseColor.rgb / .17, vec3(1.)) * .6;');
  };
  mat.customProgramCacheKey = () => wide ? 'nature-birds-wide' : 'nature-birds-1';
  const mesh = new THREE.Mesh(geo, mat); mesh.name = 'nature-birds'; mesh.receiveShadow = true; mesh.castShadow = false; mesh.visible = false;
  // the patch below a bird thins out by samples of a pixel; the page behind must not shine through, so the picture keeps its own alpha (factors 200: zero, 201: one)
  let first = true; mesh.userData.first = r => { if (first) { first = false; if (r.getContextAttributes?.()?.antialias) { mat.alphaToCoverage = true; mat.blending = THREE.CustomBlending; mat.blendSrc = 201; mat.blendDst = 200; mat.blendSrcAlpha = 200; mat.blendDstAlpha = 201; mat.needsUpdate = true; } } };
  return {
    mesh, D, U, tex, geo,
    upload(count) {
      if (!count) return;
      if (wide) {
        tex.clearUpdateRanges();
        if (count < MAXB) tex.addUpdateRange(0, count * ROWS * 4);
      }
      tex.needsUpdate = true;
    },
    fill(list) {
      let o = 0; const P = at.position.array, B = at.aPB.array, C = at.aPC.array, NA = at.normal.array, NB = at.aNB.array, NC = at.aNC.array, K = at.color.array;
      list.forEach((b, id) => { const m = b.m; P.set(m.a, o); B.set(m.b, o); C.set(m.c, o); NA.set(m.na, o); NB.set(m.nb, o); NC.set(m.nc, o); K.set(m.col, o); for (let i = 0; i < m.n * 4; i += 4) C[o + i + 3] = id; o += m.n * 4; });
      for (const k in at) { at[k].clearUpdateRanges(); at[k].addUpdateRange(0, o); at[k].needsUpdate = true; }
      geo.setDrawRange(0, o / 4); return o / 12;
    },
    dispose() { mesh.removeFromParent(); geo.dispose(); mat.dispose(); tex.dispose(); },
  };
}

/** What a flock does. env: { ok(b, x, z) -> height to stand or float at, or null; foot(b) -> the same below a bird that walks over checked ground; threats() -> [[x, y, z, speed, weight], ...] }, rnd: 0..1 */
export function createBirds(env, rnd = Math.random) {
  let now = 0, judged = 0, T = [];
  const between = (a, b) => a + (b - a) * rnd();
  /** g: { x, z, birds: [{ m, way, x, y, z, yaw, act }], zones: [{ x, z, y, slots: [[x, y, z, yaw] per bird or null] }], paths: Map 'i>j' -> [c1x, c1z, c2x, c2z] } */
  function init(g) {
    g.quiet = 0; g.home = between(50, 110);
    g.birds.forEach((b, i) => Object.assign(b, { i, W: WAYS[b.way], zone: 0, bx: b.x, bz: b.z, tx: b.x, tz: b.z, st: 'calm', until: between(0, 6), pitch: 0, roll: 0, w1: b.act === 'rest' ? 0 : 1, f: 0, hy: 0, hp: 0, hyT: 0, hpT: 0, shift: 0, ph: rnd() * TAU, leg: 0, legA: 0, flap: 0, bend: 0, sink: 0, tilt: 0, v: 0, y0: b.y, start: 0, dur: 0, peck: 0, water: b.water, y: b.y, by: b.y })); return g;
  }
  // nearest threat as a share of the flight distance (below 1: off it goes)
  const level = (b, x = b.x, z = b.z) => { let k = 9; for (const t of T) { const d = hypot(t[0] - x, t[2] - z, max(0, abs(t[1] - b.y) - 2)); k = min(k, d / (b.W.fid * t[4] * (t[3] > 3.5 ? 1.4 : 1))); } return k; };
  const away = b => { let x = 0, z = 0; for (const t of T) { const dx = b.x - t[0], dz = b.z - t[2], d = hypot(dx, dz) + .1; if (d < b.W.fid * 3) { x += dx / d ** 2; z += dz / d ** 2; } } return x || z ? atan2(x, z) : b.yaw; };
  // the zone that ends far from everybody and does not lead past them
  function where(g, i, list, home = false) {
    let best = -1, top = 1.25; g.zones.forEach((Z, j) => {
      const p = g.paths.get(i + '>' + j); if (j === i || !p || !list.every(b => Z.slots[b.i])) return; if (home && j) return; const o = g.zones[i]; let k = 9;
      for (const b of list.slice(0, 3)) { k = min(k, level(b, Z.x, Z.z)); for (const t of [.25, .5, .75]) { const x = bez(o.x, p[0], p[2], Z.x, t), z = bez(o.z, p[1], p[3], Z.z, t); k = min(k, level(b, x, z) + .7); } }
      k += rnd() * .3; if (k > top) { top = k; best = j; }
    }); return best;
  }
  function fly(g, b, j, delay) {
    const Z = g.zones[j], o = g.zones[b.zone], p = g.paths.get(b.zone + '>' + j), s = Z.slots[b.i], jx = between(-2, 2), jz = between(-2, 2), ox = b.x - o.x, oz = b.z - o.z, ex = s[0] - Z.x, ez = s[2] - Z.z;
    b.P = [b.x, p[0] + ox * .6 + ex * .4 + jx, p[2] + ox * .3 + ex * .7 + jx, s[0], b.z, p[1] + oz * .6 + ez * .4 + jz, p[3] + oz * .3 + ez * .7 + jz, s[2]]; b.y1 = s[1]; b.yawT = s[3]; b.toWater = Z.water ?? b.water;
    let L = 0, x = b.x, z = b.z; for (let i = 1; i <= 8; i++) { const X = bez(b.P[0], b.P[1], b.P[2], b.P[3], i / 8), Y = bez(b.P[4], b.P[5], b.P[6], b.P[7], i / 8); L += hypot(X - x, Y - z); x = X; z = Y; }
    b.dur = L / b.W.v + .8; b.L = L; b.h = b.W.h * between(.85, 1.2) * min(1, L / 28); b.start = now + delay; b.st = 'wait'; b.zone = j; b.flapHz = b.W.hz * between(.92, 1.08);
  }
  function judge(g) {
    let alarm = null, tense = false, airborne = false;
    for (const b of g.birds) {
      if (b.st === 'fly' || b.st === 'wait') { airborne = true; continue; } const k = b.k = level(b); if (k < 3) tense = true;
      if (k < 1 && now > (b.deaf || 0)) (alarm ||= []).push(b);
      else if (k < 1.7 && !b.perch) { b.st = 'away'; b.until = now + 1; }
    }
    if (alarm) { // a bunch leaves together, the nearest first; others one by one
      const L = alarm[0].W.bunch ? g.birds.filter(b => b.st !== 'fly' && b.st !== 'wait' && b.zone === alarm[0].zone) : alarm;
      for (const M of alarm[0].W.bunch ? [L] : L.map(b => [b])) { const j = where(g, M[0].zone, M); for (const b of M) if (j >= 0) fly(g, b, j, min(1.2, max(0, b.k - 1) * .35) + rnd() * .3); else { b.deaf = now + 1.5; if (!b.perch) { b.st = 'away'; b.until = now + 1; } } }
      g.quiet = 0;
    } else if (tense || airborne) g.quiet = 0;
    else if ((g.quiet += .2) > g.home) { // it is quiet: back to the first place, or a round for no reason
      g.quiet = 0; g.home = between(60, 160); const L = g.birds.filter(b => b.zone), M = L.length ? L.filter(b => b.zone === L[0].zone) : [];
      if (M.length && M.every(b => level(b, g.x, g.z) > 2)) { const j = where(g, M[0].zone, M, true); if (j === 0) for (const b of M) fly(g, b, 0, rnd() * .8); }
    }
  }
  const alone = (g, b, x, z) => { for (const o of g.birds) if (o !== b && o.st !== 'fly' && hypot(o.x - x, o.z - z) < b.m.room && hypot(o.x - x, o.z - z) < hypot(o.x - b.x, o.z - b.z)) return false; return true; };
  // a new small thing to do
  function choose(g, b) {
    const r = rnd(), w = b.way, stroll = q => { const a = rnd() * TAU, d = q * (.4 + .6 * rnd()), x = b.bx + sin(a) * d, z = b.bz + cos(a) * d; if (alone(g, b, x, z) && env.ok(b, x, z) != null) { b.tx = x; b.tz = z; } };
    b.hpT = 0; b.hyT = r < .5 ? between(-.9, .9) : 0; b.tilt = 0; b.peck = 0;
    if (b.water && (w === 'duck' || w === 'raft')) {
      const q = rnd(), up = b.m.stand;
      b.act = up ? 'look' : w === 'raft' ? (q < .45 ? 'rest' : q < .85 ? 'swim' : q < .94 ? 'preen' : 'dive') : q < .2 ? 'rest' : q < .66 ? 'swim' : q < .82 ? 'dabble' : q < .92 ? 'preen' : 'look';
      if (b.act === 'dive' && !b.m.dives) b.act = 'swim'; if (b.act === 'dabble' && b.m.neat) b.act = 'swim';
      b.until = now + (b.act === 'rest' ? between(12, 40) : b.act === 'dabble' ? between(3, 7) : b.act === 'dive' ? between(7, 14) : between(3, 9));
      if (b.act === 'swim') stroll(w === 'raft' ? .8 : 1.6); if (b.act === 'preen') { b.hyT = (rnd() < .5 ? -1 : 1) * between(2.3, 2.7); b.hpT = .25; }
    } else if (w === 'heron') { b.act = r < .62 ? 'still' : 'stalk'; b.until = now + between(6, 20); b.hunch = rnd() < .5 ? 0 : 1; b.hyT = between(-.7, .7); if (b.act === 'stalk') stroll(1.5); }
    else if (b.water || b.perch) { b.act = b.m.nap && rnd() < .6 ? 'rest' : 'look'; b.until = now + between(2, 7); b.hyT = between(-1.2, 1.2); if (!b.perch) stroll(1); }
    else { b.act = r < .55 ? 'peck' : r < .85 ? 'walk' : 'look'; b.until = now + (b.act === 'look' ? between(.8, 2.5) : between(1.5, 5)); if (b.act !== 'look') { b.hyT = 0; stroll(b.m.roam); } }
  }
  function move(b, x, z, v, dt) { // towards a place on foot or swimming, true when there
    const dx = x - b.x, dz = z - b.z, d = hypot(dx, dz); if (d < .03) { b.v = 0; return true; }
    const a = atan2(dx, dz); b.yaw = turn(b.yaw, a, dt * (b.water ? 1.6 : 5)); const on = max(0, cos(a - b.yaw)); b.v = v * on * on; const s = min(d, b.v * dt); b.x += dx / d * s; b.z += dz / d * s; return false;
  }
  function calm(g, b, dt) {
    const W = b.W, land = !b.water && !b.perch, swift = b.st === 'away';
    if (swift) { // draws back from whoever comes, head up
      if (now > (b.look || 0)) { b.look = now + .3; const a = away(b) + (b.i % 3 - 1) * .25; let y = null, x, z; for (const t of [0, .7, -.7, 1.3, -1.3]) { x = b.x + sin(a + t) * .9; z = b.z + cos(a + t) * .9; if (hypot(x - b.bx, z - b.bz) < 9 && (y = env.ok(b, x, z)) != null && alone(g, b, x, z)) break; y = null; } if (y != null) { b.tx = x; b.tz = z; } else { b.tx = b.x; b.tz = b.z; } }
      b.hyT = b.hpT = b.tilt = 0; b.act = 'away'; if (move(b, b.tx, b.tz, W.go * (land ? 1.6 : 1.3), dt)) b.yaw = turn(b.yaw, away(b) + .8, dt * .8);
      if (now > b.until) { b.st = 'calm'; b.bx = b.tx = b.x; b.bz = b.tz = b.z; b.until = now + between(1, 4); b.act = 'look'; b.hyT = between(-1, 1); }
    } else {
      if (now > b.until) choose(g, b);
      if (b.act === 'swim' || b.act === 'walk' || b.act === 'stalk' || b.act === 'peck' || b.act === 'look' && b.water) { if (move(b, b.tx, b.tz, W.go * (b.act === 'peck' ? .4 : b.act === 'look' ? .3 : .6), dt)) { if (b.act === 'walk' || b.act === 'swim') b.until = min(b.until, now + 1); } } else b.v = 0;
    }
    const want = b.act === 'rest' ? 0 : b.way === 'heron' ? (swift ? 1 : b.act === 'stalk' ? 1 : b.hunch ?? b.m.wake) : b.perch && b.way === 'corm' ? 0 : 1; b.w1 = ease(b.w1, want, min(1, dt * 2));
    // the ground follows slowly: looked up a few times a second
    if (!b.perch && b.v > .01 && now > (b.foot || 0)) { b.foot = now + .2; b.by = env.foot ? env.foot(b) : b.by; } b.y = ease(b.y, b.by, min(1, dt * 6));
    let hp = b.hpT, tilt = 0, sink = 0; b.shift = 0; b.legA = 0;
    if (b.act === 'dabble') { tilt = -1.75; sink = b.m.size * .015; b.v = 0; } else if (b.act === 'dive') { tilt = -.9; sink = now > b.until - .6 ? 0 : .45; }
    if (land || b.way === 'heron') {
      const k = b.v / (b.m.hip * 1.7); b.leg += dt * k * PI; b.legA = b.m.hip * .42 * clamp(b.v * 8, 0, 1);
      if (b.way === 'sparrow' || b.way === 'magpie' && swift) { b.legA = 0; if (b.v > .05) sink = -abs(sin(b.leg * .6)) * b.m.hip * .9; } // hops
      else if (b.way === 'pigeon' && b.v > .05) { const u = (b.leg / PI) % 1; b.shift = b.m.size * .09 * (u < .3 ? u / .3 : 1 - (u - .3) / .7) - b.m.size * .04; }
      if (b.act === 'peck') { const u = (now * 1.1 + b.ph) % 1.7; b.peck = u < .55 ? sin(u / .55 * PI) : 0; hp = b.peck * 1.5; tilt = -b.peck * .55; }
    }
    b.tilt = ease(b.tilt, tilt, min(1, dt * (b.act === 'peck' ? 18 : 3))); b.sink = ease(b.sink, sink, min(1, dt * (sink < 0 || b.sink < 0 ? 30 : 2.5))); b.pitch = b.tilt + (b.water ? .015 * sin(now * 1.3 + b.ph) : 0); b.roll = b.water ? .03 * sin(now * 1.05 + b.ph * 2) : 0;
    b.hy = ease(b.hy, b.hyT, min(1, dt * (b.way === 'heron' || b.act === 'preen' ? 1.8 : 7))); b.hp = ease(b.hp, hp + (b.act === 'preen' ? .12 * sin(now * 7 + b.ph) : 0), min(1, dt * (b.act === 'peck' ? 25 : 5)));
    b.f = max(0, b.f - dt * 4); b.flap *= max(0, 1 - dt * 6); b.bend *= max(0, 1 - dt * 6);
  }
  function wing(b, dt) {
    const t = now - b.start, u = clamp(t / b.dur, 0, 1), P = b.P, W = b.W, s = u - .55 * sin(TAU * u) / TAU, ox = b.x, oz = b.z, oy = b.y;
    b.x = bez(P[0], P[1], P[2], P[3], s); b.z = bez(P[4], P[5], P[6], P[7], s); const low = b.way === 'raft' || b.way === 'corm' ? .1 : 0; // these patter along the water first
    b.y = b.y0 + (b.y1 - b.y0) * ss(.1, .97, u) + b.h * ss(low, .42, u) * (1 - ss(.5, .985, u));
    const d = hypot(b.x - ox, b.z - oz), a = d > 1e-4 ? atan2(b.x - ox, b.z - oz) : b.yaw, yaw = turn(b.yaw, a, dt * 6), rate = dt > 0 ? turn(0, yaw - b.yaw, 9) / dt : 0; b.yaw = yaw;
    const flare = ss(.86, .95, u), up = d > 1e-4 ? atan2(b.y - oy, d) : 0; b.pitch = ease(b.pitch, clamp(up, -.35, .8) * .7 + flare * .75 + (u < .08 ? .3 : 0), min(1, dt * 9)); b.roll = ease(b.roll, clamp(-rate * .7, -.7, .7), min(1, dt * 5));
    b.f = min(min(1, t / .22), max(0, (b.dur - t) / .16)); b.w1 = min(1, b.w1 + dt * 5); b.hy *= 1 - min(1, dt * 8); b.hp *= 1 - min(1, dt * 8); b.shift = b.legA = 0; b.sink *= 1 - min(1, dt * 8);
    b.ph = (b.ph + dt * b.flapHz * TAU) % (TAU * 512); const still = W.glide && u > .3 && u < .84 && (now * .55 + b.i * .37) % 1 < W.glide * 1.6, k = still ? .06 : W.amp * (1 + .35 * (1 - ss(.1, .3, u)) + .3 * flare); b.flap = ease(b.flap, k * sin(b.ph) + (still ? .1 : .08), min(1, dt * (still ? 6 : 60))); b.bend = ease(b.bend, still ? -.05 : k * .75 * sin(b.ph - 1), min(1, dt * (still ? 6 : 60)));
    if (u >= 1) { b.st = 'calm'; b.perch = b.zone === 0 && b.perch0; b.water = b.toWater; b.y = b.by = b.y1; b.bx = b.tx = b.x; b.bz = b.tz = b.z; b.until = now + between(1.5, 5); b.act = 'look'; b.deaf = now + 2; b.hyT = between(-.8, .8); }
  }
  function one(g, b, dt) {
    if (b.st === 'wait') { if (now < b.start) { b.hy *= .8; b.hyT = 0; b.w1 = min(1, b.w1 + dt * 4); return; } b.st = 'fly'; b.start = now; b.y0 = b.y - b.sink; b.sink = 0; b.act = 'fly'; }
    if (b.st === 'fly') wing(b, dt); else calm(g, b, dt);
  }
  return {
    get now() { return now; }, init, level, set threats(v) { T = v; },
    step(groups, dt, eye) {
      now += dt; const look = now >= judged; if (look) { judged = now + .2; T = env.threats?.() || T; }
      for (const g of groups) {
        if (look) judge(g);
        // far and quiet: every third frame is enough
        const D = eye ? hypot(g.x - eye.x, g.z - eye.z) : 0; g.late = (g.late || 0) + dt; if (D > 70 && g.late < .05 && !g.birds.some(b => b.st === 'fly')) continue; const s = min(.1, g.late); g.late = 0;
        for (const b of g.birds) one(g, b, s);
      }
    },
  };
}

/** Writes bird b as entry id of the texture; x0, y0, z0: origin of the mesh */
export function write(D, id, b, x0, y0, z0) {
  const o = id * ROWS * 4, m = b.m, fly = b.st === 'fly', air = fly ? b.y - (b.y0 + (b.y1 - b.y0) * .5) : 0;
  D[o] = b.x - x0; D[o + 1] = b.y - b.sink - y0; D[o + 2] = b.z - z0; D[o + 3] = b.yaw; D[o + 4] = b.pitch; D[o + 5] = b.roll; D[o + 6] = b.w1; D[o + 7] = b.f;
  D[o + 8] = b.flap; D[o + 9] = b.bend; D[o + 10] = b.hy * b.w1; D[o + 11] = b.hp * b.w1; D[o + 12] = b.shift; D[o + 13] = b.leg; D[o + 14] = b.legA; D[o + 15] = b.shade;
  D[o + 16] = m.pivot[0]; D[o + 17] = m.pivot[1]; D[o + 18] = m.wing[0]; D[o + 19] = m.wing[1]; D[o + 20] = m.hip; D[o + 21] = (fly ? b.y - air : b.y) + .012 - y0; D[o + 22] = m.blob; D[o + 23] = m.blob && !b.water && !b.perch ? .42 * max(0, 1 - max(0, air) / 1.2) : 0;
}
