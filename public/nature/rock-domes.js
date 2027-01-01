// The granite domes on Seoul's skyline: Insubong (Bukhansan), Jaunbong, Manjangbong and
//   Seoninbong (Dobongsan), the bare east face of Inwangsan (Chimabawi). They stand on the smooth 10 m ground of the game and are seen from the city.
//   One mesh for all of them, one draw call, no shadow pass, at most 15,000 triangles: the group beside the player is fine, the others coarse.
//   Shapes come from public/data/nature/rock-domes.json (scripts/nature/rock-domes.mjs): places and metres from OpenStreetMap, planes, joints and
//   pines ESTIMATED. Two more sets, the gravel stone peaks of Maisan in Jinan (maisan.json) and the lava cliffs of Sanbangsan on Jeju
//   (sanbangsan.json, with the islets of Hyeongjeseom off its coast), the walls of Hallasan's summit and Ulsanbawi of Seoraksan (hallasan-rock.json, ulsanbawi-rock.json, sculpted in Blender) are loaded near them only and never drawn together with the first. The stone picture (dark water streaks, joints, edges of shells) is drawn here once, 384 x 384, and is an estimate too.
import { hash, sculpt, tint } from './kit.js';
import { aside, give } from '../lib/aside.js';
const { hypot, sin, cos, PI, max, min, floor, abs } = Math, FINE = 1300, SOLID = 420, SIZE = 384;
export const LIMIT = 15000;
/** The sets: file, middle, how far it is seen, gravel stone or granite, colour of the stone */
export const SEOUL = { file: 'rock-domes', at: [900, -8300], seen: 26000, gravel: false }, MAISAN = { file: 'maisan', at: [38365, 200464], seen: 22000, gravel: true },
  SANBANG = { file: 'sanbangsan', at: [-58643, 479892], seen: 14000, gravel: false, tone: 'mix(vec3(.15, .14, .12), vec3(.36, .34, .295), .5 * a.b + .5 * wide.b)' },
  HALLA = { file: 'hallasan-rock', at: [-39239, 466567], seen: 9000, gravel: false, tone: 'mix(vec3(.13, .122, .105), vec3(.31, .29, .255), .5 * a.b + .5 * wide.b)' },
  ULSAN = { file: 'ulsanbawi-rock', at: [131664, -69934], seen: 9000, gravel: false }; // the walls of Hallasan's summit crater and Ulsanbawi of Seoraksan: scripts/nature/rock-skin.mjs
const bytes = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
// value noise that repeats after nx by ny cells
const vn = (x, y, nx, ny, s) => { const i = floor(x), j = floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), h = (p, q) => hash((i + p) % nx, (j + q) % ny, s); return (h(0, 0) * (1 - u) + h(1, 0) * u) * (1 - v) + (h(0, 1) * (1 - u) + h(1, 1) * u) * v; };
/** The stone wall, 44 m wide and 88 m high, repeating: r water streaks, g joints and edges, b patches; and its slopes (8 bit, 1 = 60 degrees) in the same order of points, made from the relief before rounding so that no step shows close by */
export function* picture(gravel = false) {
  const n = SIZE, px = 512, o = new Uint8Array(n * n * 4), G = new Uint8Array(n * n * 4), F = new Float32Array(n * n), sm = (a, b, t) => { t = max(0, min(1, (t - a) / (b - a))); return t * t * (3 - 2 * t); };
  const GX = 46, GY = 92, stones = (u, v) => { const x = u * GX, y = v * GY, i = floor(x), j = floor(y); let a = 9, b = 9, id = 0; for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) { const s = (i + p + GX) % GX, t = (j + q + GY) % GY, d = hypot(x - i - p - .15 - .7 * hash(s, t, 31), y - j - q - .15 - .7 * hash(s, t, 32)) / (.55 + .6 * hash(s, t, 33)); if (d < a) { b = a; a = d; id = hash(s, t, 34); } else if (d < b) b = d; } return [sm(.05, .4, b - a), id]; }; // round stones in their cement
  const J = Array.from({ length: 7 }, (_, i) => [(i + .15 + .7 * hash(i, 1)) / 7, hash(i, 2), .35 + .5 * hash(i, 3), .5 + .5 * hash(i, 4)]), E = Array.from({ length: 5 }, (_, i) => [(i + hash(i, 5) * .7) / 5, hash(i, 6), .25 + .4 * hash(i, 7), .03 + .05 * hash(i, 8)]), wrap = d => d - Math.round(d);
  for (let y = 0; y < n; y++) {
    const v = y / n;
    for (let x = 0; x < n; x++) {
      const u = x / n, w = vn(u * 6, v * 9, 6, 9, 11) - .5, patch = .6 * vn(u * 7, v * 11, 7, 11, 12) + .4 * vn(u * 19, v * 27, 19, 27, 13), grain = vn(u * 128, v * 192, 128, 192, 14);
      // streaks: fine threads gathered in bands, long upright, starting under an edge
      const su = u + w * .012 + 1, band = sm(.42, .72, vn(su * 13, v * 3, 13, 3, 15)), thread = .55 * vn(su * 90, v * 5, 90, 5, 16) + .45 * vn(su * 38, v * 4, 38, 4, 17); let streak = band * sm(.35, .75, thread) + .35 * sm(.66, .9, thread);
      let joint = 0, h = .5 + .22 * (patch - .5) + .1 * (grain - .5);
      for (const [a, b, l, k] of J) { const d = abs(wrap(u - a - w * .035 - .012 * sin(v * 2 * PI + b * 6))) * px, dv = abs(wrap(v - b)); if (d < 4 && dv < l / 2) joint = max(joint, k * sm(3, .4, d) * sm(l / 2, l / 2 - .05, dv)); }
      for (const [a, b, l, c] of E) { const du = wrap(u - b), t = du / (l / 2); if (abs(t) < 1) { const d = wrap(v - a - c * (1 - t * t) - w * .03) * px, f = sm(1, .8, abs(t)); if (d > -3 && d < 26) { joint = max(joint, .8 * f * sm(3, .5, abs(d))); h -= .16 * f * sm(-1, 1.5, d) * (1 - d / 26); } } } // the shell above ends here: a step and its shade
      if (gravel) { const [s, id] = stones(u + w * .02 + 1, v + 1), bed = vn(u * 4, v * 34, 4, 34, 18), pit = sm(.72, .86, vn(u * 26, v * 52, 26, 52, 19)) * sm(.5, .7, vn(u * 5, v * 10, 5, 10, 20)), out = vn(u * 30, v * 60, 30, 60, 21); joint = max(joint * .35, .8 * pit); streak *= .55; h = .5 + .3 * (bed - .5) + (.1 + .24 * out) * s - .5 * pit + .06 * (grain - .5); const t = .4 * patch + .3 * bed + .3 * (s * id + (1 - s) * .35), q = (y * n + x) * 4; o[q] = 255 * min(1, streak); o[q + 1] = 255 * joint; o[q + 2] = 255 * t; o[q + 3] = 255; F[y * n + x] = h * 1.3; continue; }
      h -= joint * .3; const q = (y * n + x) * 4; o[q] = 255 * min(1, streak); o[q + 1] = 255 * joint; o[q + 2] = 255 * (.75 * patch + .25 * grain); o[q + 3] = 255; F[y * n + x] = h * 1.5;
    }
    if (y % 2) yield;
  }
  const m = n - 1, w = (i, j) => F[((j + n) % n) * n + (i + n) % n], by = d => Math.round(127.5 + 127.5 * max(-1, min(1, d / 1.7)));
  for (let y = 0; y <= m; y++) { for (let x = 0; x <= m; x++) { const q = (y * n + x) * 4; G[q] = by((w(x + 1, y) - w(x - 1, y)) / (88 / n)); G[q + 1] = by((w(x, y + 1) - w(x, y - 1)) / (176 / n)); G[q + 3] = 255; } if (y % 16 === 15) yield; }
  return { stone: o, slope: G };
}
/** All levels as one set of arrays. far, fine: [first index, count] of each group */
export function* assemble(D) { // walls: indices of the far level without crown and screes, which the ground shows by itself near by
  const P = [], A = [], K = [], I = [], groups = []; let base = 0;
  const pine = (o, [x, y, z, h], i, fine, ledge) => {
    const a = hash(i, 1, 9) * 6.3, l = h * .2, c = [.25 + .06 * hash(i, 2), .34 + .07 * hash(i, 3), .19]; o.at(x, y, z, a);
    if (ledge) {
      // Carry each crown on wood. The far tree has a short buried stem too.
      const fork = [l * .6, h * .44, 0], bark = [.32, .21, .15];
      o.bar([0, -.3, 0], fork, h * .036, h * .024, 3, bark);
      if (fine) for (const [u, v, w] of [[.8, .52, .4], [-.5, .7, -.3], [.45, .93, .3]]) {
        o.bar(fork, [u * l, v * h, w * l * 1.6], h * .023, h * .009, 3, bark);
      }
    }
    if (!fine) return o.rock(l * .6, h * .62, 0, h * .42, h * .3, h * .36, c, { seed: i, sides: 4, rows: 1, sunk: .5, rough: .3 });
    if (!ledge) o.bar([0, -.3, 0], [l * .8, h * .55, 0], h * .035, h * .02, 3, [.36, .23, .16]);
    [[.8, .52, .4, .34], [-.5, .7, -.3, .28], [.45, .93, .3, .25]].forEach(([u, v, w, r], k) => o.rock(l * u, h * v, l * w * 1.6, h * r, h * r * .42, h * r * .85, tint(c, .85 + .15 * k), { seed: i * 5 + k, sides: 7, rows: 2, sunk: .5, rough: .4, top: tint(c, 1.15 + .15 * k) }));
  };
  for (const g of D.groups) {
    const r = { k: g.k, x: g.o[0], z: g.o[2], r: g.r, solid: g.solid };
    for (const lv of ['fine', 'far']) {
      const m = g[lv], p = new Int16Array(bytes(m.p)), a = new Int8Array(bytes(m.a)), t = new Uint16Array(bytes(m.i)), w = m.w && new Uint8Array(bytes(m.w)), dy = m.d && new Uint8Array(bytes(m.d)), from = I.length;
      for (let i = 0; i < m.n; i++) { for (let j = 0; j < 3; j++) { P.push(p[i * 3 + j] / 50 + g.o[j]); A.push(a[i * 4 + j]); } A.push(0); K.push(a[i * 4 + 3] * 2, w ? w[i] : 0, dy ? dy[i] : 0, 0); if (i % 200 === 199) yield; } const wall = m.wall ?? t.length; for (let i = 0; i < wall; i++) I.push(base + t[i]); const b0 = base; base += m.n; yield;
      for (let e = 0; e < g.pines.length; e += 2) { const o = sculpt(); g.pines.slice(e, e + 2).forEach((q, i) => pine(o, q, e + i, lv === 'fine', g.k === 'insubong')); const d = o.done();
      for (let i = 0; i < d.n; i++) { for (let j = 0; j < 3; j++) { P.push(d.p[i * 3 + j]); A.push(d.v[i * 4 + j]); K.push(d.c[i * 4 + j]); } A.push(0); K.push(255); I.push(base++); } yield; } if (lv === 'far') r.walls = I.length - from; for (let i = wall; i < t.length; i++) I.push(b0 + t[i]); r[lv] = [from, I.length - from]; yield;
    }
    groups.push(r);
  }
  // Both detail levels (including the pines) use world coordinates.
  // A fixed elevation of 500 m left the entire Hallasan rim outside the
  // culling sphere. Measure the uploaded vertices once, off the main thread.
  const p = new Float32Array(P), lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < p.length; i++) {
    const j = i % 3;
    lo[j] = min(lo[j], p[i]);
    hi[j] = max(hi[j], p[i]);
    if ((i & 16383) === 16383) yield;
  }
  const centre = lo.map((a, i) => (a + hi[i]) / 2);
  const radius = hypot(...lo.map((a, i) => hi[i] - a)) / 2;
  return { p, centre, radius, a: new Int8Array(A), k: new Uint8Array(K), i: base < 65536 ? new Uint16Array(I) : new Uint32Array(I), groups };
}
/** The whole job for the helper worker: the bytes of rock-domes.json in, shape and picture out. Where it has to run on the page it stops every 2 ms until the next frame */
export async function make(bytes, gravel = false, needPicture = true) {
  const page = typeof document !== 'undefined', run = async steps => {
    for (let t0 = performance.now(), r; ;) { r = steps.next(); if (r.done) return r.value; if (page && performance.now() - t0 > 2) { await new Promise(requestAnimationFrame); t0 = performance.now(); } }
  };
  const M = await run(assemble(JSON.parse(new TextDecoder().decode(bytes))));
  const px = needPicture ? await run(picture(gravel)) : null;
  const arrays = [M.p, M.a, M.k, M.i];
  if (px) arrays.push(px.stone, px.slope);
  return give({ M, px }, arrays.map(a => a.buffer));
}
// The two immutable pictures depend only on gravel, not the mountain's
// geometry, tint or snow. Share them even when two requests overlap.
// The pending promise resolves to pixels only, never another peak's mesh.
const pictures = new WeakMap();
// Allow a quick return over the visibility boundary without downloading or
// painting again. Only the last hidden peak per scene can stay warm.
const spare = new WeakMap();
const RETURN_MS = 30000;
function acquire(scene, bytes, gravel) {
  let pool = pictures.get(scene);
  if (!pool) pictures.set(scene, pool = new Map());
  let entry = pool.get(gravel);
  const job = aside(import.meta.url, 'make', [bytes, gravel, !entry], [bytes]);
  if (!entry) {
    entry = { users: 0, pixels: job.then(out => out.px), textures: null };
    pool.set(gravel, entry);
  }
  entry.users++;
  return {
    ready: Promise.all([job, entry.pixels]),
    entry,
    release() {
      if (--entry.users) return;
      pool.delete(gravel);
      if (entry.textures) for (const t of entry.textures) t.dispose();
    },
  };
}

export function createDomes(env, scene, set = SEOUL) {
  let lease, retry = 0;
  let pending, frame, expires = 0;
  const { THREE } = env, BA = THREE.BufferAttribute, U = { uRock: { value: null }, uRockG: { value: null }, uRockSnow: { value: new THREE.Vector3(9999, 0, 0) }, uRockFill: { value: new THREE.Color(0) } }, solids = new Map(); let state = 0, M = null, mesh = null, sig = '', dead = 0, coll = null;
  function drop(k) { const s = new Set(solids.get(k)), ex = coll?.extra; solids.delete(k); if (ex) { let n = 0; for (let i = 0; i < ex.length; i++) if (!s.has(ex[i])) ex[n++] = ex[i]; ex.length = n; } }
  function build(px) {
    const pic = d => {
      const t = new THREE.DataTexture(d, SIZE, SIZE, THREE.RGBAFormat);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.generateMipmaps = true;
      t.minFilter = THREE.LinearMipmapLinearFilter;
      t.magFilter = THREE.LinearFilter;
      t.anisotropy = 4;
      t.needsUpdate = true;
      return t;
    };
    lease.entry.textures ||= [pic(px.stone), pic(px.slope)];
    [U.uRock.value, U.uRockG.value] = lease.entry.textures;
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new BA(M.p, 3)); geo.setAttribute('normal', new BA(M.a, 4, true)); geo.setAttribute('aRock', new BA(M.k, 4, true)); geo.setIndex(new BA(new M.i.constructor(LIMIT * 3), 1)); geo.index.usage = THREE.DynamicDrawUsage; geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(...M.centre), M.radius);
    const mat = new THREE.MeshLambertMaterial();
    mat.onBeforeCompile = s => {
      Object.assign(s.uniforms, U);
      s.vertexShader = 'attribute vec4 aRock;\nvarying vec4 vRock;\nvarying vec3 vRockP, vRockN;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRock = aRock; vRockP = position; vRockN = normal;');
      s.fragmentShader = `uniform sampler2D uRock, uRockG;
uniform vec3 uRockSnow, uRockFill;
varying vec4 vRock;
varying vec3 vRockP, vRockN;
vec3 rockG = vec3(0.);
vec4 rockAt(vec3 p, vec3 w, float k) { // upright faces from two sides, flat tops from above (patches and relief only)
  vec4 s = texture2D(uRock, vec2(p.x, p.y * .5) / 44. * k) * w.z + texture2D(uRock, vec2(p.z + 17., p.y * .5) / 44. * k) * w.x;
  vec4 t = texture2D(uRock, p.xz / 60. * k); t.r *= .25; return s + t * w.y; }
vec3 rockSlope(vec3 p, vec3 w, float k) { // the same three looks at the slopes, as a direction in the world
  vec2 a = texture2D(uRockG, vec2(p.x, p.y * .5) / 44. * k).xy - .5, b = texture2D(uRockG, vec2(p.z + 17., p.y * .5) / 44. * k).xy - .5, c = (texture2D(uRockG, p.xz / 60. * k).xy - .5) * .7;
  return 3.4 * (vec3(a, 0.) * w.z + vec3(0., b.y, b.x) * w.x + vec3(c.x, 0., c.y) * w.y); }
` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
if (vRock.w < .5) {
  vec3 n = normalize(vRockN), w = pow(abs(n), vec3(5., 3., 5.)); w /= w.x + w.y + w.z;
  vec4 a = rockAt(vRockP, w, 1.); float near = 1. - smoothstep(30., 170., length(vViewPosition)), steep = 1. - smoothstep(.45, .85, n.y);
  vec4 b = near > .01 ? rockAt(vRockP.zyx + 5., w.zyx, 5.7) : vec4(.3, .1, .5, .5);
  vec4 wide = rockAt(vRockP, w, .23);
  vec3 c = ${set.gravel ? 'mix(vec3(.2, .178, .152), vec3(.4, .36, .305), .5 * a.b + .5 * wide.b)' : set.tone || 'mix(vec3(.34, .335, .315), vec3(.52, .505, .475), .5 * a.b + .5 * wide.b)'};
${set.tone ? `  float dye = vRock.z, up = .5 * a.b + .5 * wide.b; // the islets of Hyeongjeseom: dark lava, white below the roosts, and red scoria
  if (dye > .1) { c = mix(mix(vec3(.05, .047, .045), vec3(.2, .185, .17), up), mix(vec3(.036, .024, .02), vec3(.15, .078, .057), up), smoothstep(.6, .95, dye));
    c = mix(c, vec3(.5, .49, .455), .8 * (1. - smoothstep(.55, .75, dye)) * steep * clamp(.62 - .5 * n.x, 0., 1.) * smoothstep(8., 16., vRockP.y) * smoothstep(.42, .62, .55 * wide.b + .3 * a.b + .2 * a.r)); }
` : ''}  c *= .92 + ${set.gravel ? '.8' : '.28'} * near * (b.b - .5);
  float wet = steep * clamp(a.r * (.6 + 1.3 * wide.b) + .85 * wide.r * wide.r, 0., 1.);
  c = mix(c, vec3(.09, .089, .085), .68 * wet);
  c *= 1. - .72 * a.g - .4 * b.g * near * (1. - a.g);
${set === SEOUL ? `  // Insubong is the only dome with an exposed slab mask. Let runoff
  // break up over the ledges instead of repeating vertical bands.
  float slab = vRock.z;
  vec3 granite = mix(vec3(.16,.149,.142),vec3(.47,.441,.39),clamp(.52 * a.b + .72 * wide.b + .52 * near * (b.b - .5),0.,1.));
  float channels = smoothstep(.14,.79,a.r * (.6 + .78 * wide.r) + .32 * wide.r);
  granite *= 1. - .58 * channels - .25 * a.g;
  granite *= .78 + .22 * smoothstep(.46,.96,vRock.x);
  c = mix(c, granite, slab);
` : ''}  // soil, dry grass and shrubs hold on shoulders and in hollows
  float soil = smoothstep(.62, .86, n.y + .5 * (a.b - .5) + .35 * (wide.b - .5)) * .85;
  c = mix(c, mix(vec3(.07, .068, .04), vec3(.13, .11, .07), b.b), soil);
${set === SEOUL ? '' : '  c = mix(c, mix(vec3(.03, .05, .018), vec3(.075, .105, .04), b.b * .5 + a.b * .5), smoothstep(.3, .62, vRock.y + min(vRock.y, 1. - vRock.y) * ((a.b - .5) * 1.2 + near * (b.b - .5) * 1.4)));\n'}  c *= mix(.34, 1., vRock.x);
  float cover = max(uRockSnow.z, uRockSnow.y * smoothstep(uRockSnow.x, uRockSnow.x + 150., vRockP.y));
  c = mix(c, vec3(.72, .76, .82), cover * smoothstep(.5, .8, n.y + .35 * (a.b - .5) + .12 * a.g));
  diffuseColor.rgb = c; rockG = rockSlope(vRockP, w, 1.) * .8; if (near > .01) rockG += rockSlope(vRockP.zyx + 5., w.zyx, 5.7).zyx * .35 * near;
} else { diffuseColor.rgb = vRock.rgb; float cover = max(uRockSnow.z, uRockSnow.y * smoothstep(uRockSnow.x, uRockSnow.x + 150., vRockP.y)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.66, .7, .75), cover * .6 * smoothstep(.1, .6, vRockN.y)); }`)
        .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
{ vec3 n = normalize(vRockN); normal = normalize(normal - mat3(viewMatrix) * (rockG - n * dot(rockG, n))); } // relief of the picture`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uRockFill;');
    };
    mat.customProgramCacheKey = () => 'rock-domes-6' + set.file;
    mesh = new THREE.Mesh(geo, mat); mesh.name = set.file; mesh.castShadow = false; mesh.receiveShadow = true; mesh.visible = false; scene.add(mesh);
  }
  function show(x, z) {
    const g = M.groups.map(q => ({ q, d: hypot(q.x - x, q.z - z) - q.r })).sort((a, b) => a.d - b.d), use = g.map(({ q, d }, i) => ({ q, lv: i === 0 && d < (q.near ? FINE + 150 : FINE) ? 'fine' : 'far' })); for (const { q, lv } of use) q.near = lv === 'fine';
    const s = use.filter(u => u.lv === 'fine').map(u => u.q.k).join(); if (s === sig && mesh.visible) return; sig = s;
    const geo = mesh.geometry, I = geo.index.array; let n = 0; const own = use[0].lv === 'fine' && use[0].q.walls < use[0].q.far[1]; // beside the mountain itself; from an islet it is far off and whole
    for (const { q, lv } of use) { const [a, far] = q[lv], c = lv === 'far' && own ? q.walls : far; if (n + c > I.length) continue; I.set(M.i.subarray(a, a + c), n); n += c; }
    geo.index.clearUpdateRanges(); geo.index.addUpdateRange(0, n); geo.index.needsUpdate = true; geo.setDrawRange(0, n); mesh.visible = true;
  }
  function resume() {
    if (!expires) return;
    spare.delete(scene);
    expires = 0;
  }
  function release() {
    resume();
    pending?.abort();
    pending = null;
    if (frame != null) globalThis.cancelAnimationFrame?.(frame);
    frame = null;
    for (const k of solids.keys()) drop(k);
    coll = null;
    if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.dispose(); }
    lease?.release();
    lease = M = mesh = U.uRock.value = U.uRockG.value = null;
    state = 0;
    sig = '';
  }
  function leave() {
    if (!state) return;
    if (!mesh) return release();
    if (expires) {
      if (performance.now() >= expires) release();
      return;
    }
    mesh.visible = false;
    for (const k of solids.keys()) drop(k);
    coll = null;
    spare.get(scene)?.();
    spare.set(scene, release);
    expires = performance.now() + RETURN_MS;
  }
  async function load(signal) {
    const response = await fetch(new URL('data/nature/' + set.file + '.json', document.baseURI), { signal });
    if (signal.aborted) return;
    if (!response.ok) throw Error('rock data unavailable');
    const bytes = await response.arrayBuffer();
    if (signal.aborted) return;
    lease = acquire(scene, bytes, set.gravel);
    const [out, px] = await lease.ready;
    // A worker already assembling the old geometry may finish after a
    // second visit. Only the current visit can publish into the scene.
    if (signal.aborted) return;
    M = out.M;
    frame = requestAnimationFrame(() => {
      if (signal.aborted) return;
      frame = pending = null;
      build(px);
      state = 2;
    });
  }
  return {
    get mesh() { return mesh; }, solids,
    /** called twice a second with the player's place */
    tick(px, pz, lamp) {
      if (dead) return;
      if (hypot(px - set.at[0], pz - set.at[1]) > set.seen) return leave();
      resume();
      if (!state && performance.now() >= retry) {
        state = 1;
        pending = new AbortController();
        const { signal } = pending;
        load(signal).catch(() => {
          if (signal.aborted) return;
          release();
          retry = performance.now() + 15000;
        });
      }
      if (state !== 2) return; show(px, pz);
      const g = globalThis.__game, line = g.weather?.snowLine?.(); U.uRockSnow.value.set(Number.isFinite(line) ? line : 9999, Number.isFinite(line) && line < 3000 ? .85 : 0, min(1, max(0, g.weather?.snow || 0, g.weather?.snowCover || 0))); if (lamp) U.uRockFill.value.copy(lamp).multiplyScalar(.12);
      coll = g.streamer.collider;
      for (const q of M.groups) { // outlines, one on the other, that stop a walker and carry whoever lands on them
        const d = hypot(q.x - px, q.z - pz) - q.r; if (d > SOLID + 100 && solids.has(q.k)) drop(q.k); if (d > SOLID || solids.has(q.k)) continue;
        const B = q.solid.map(([top, L]) => { const xs = L.filter((_, i) => !(i & 1)), zs = L.filter((_, i) => i & 1); return { pts: new Float32Array(L), x0: min(...xs), x1: max(...xs), z0: min(...zs), z1: max(...zs), top, walkableRoof: true }; }); solids.set(q.k, B); coll.extra.push(...B);
      }
    },
    dispose() {
      dead = 1;
      release();
    },
  };
}
