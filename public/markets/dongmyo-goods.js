// What lies on the tables and the asphalt of the two flea markets. Every thing is a model of our own (scripts/blender/dongmyo: garments that fell on
// one another, books, brass, pottery, clocks, radios), baked with its light and shade onto one picture (dongmyo/goods.webp); clothes on rails, shoes,
// bags and hats come from the dry goods of the shared kit (public/markets/sheets, thread of 남대문). All of one site goes into ONE mesh: one draw.
// Shapes and colours were read from road view (2026-07) and the city's magazine; nothing of them is kept.
import { WIDE, HIGH, PIC } from './dongmyo/hall.js';
import { SIZE, POINTS, INDICES, SHAPE, FLAT } from './dongmyo/goods.js';
const { sin, cos, PI, min, max, abs, hypot, floor, round, ceil } = Math;
export const rng = s => () => (s = (s * 16807 + 11) % 2147483647) / 2147483647;
const lin = h => [h >> 16 & 255, h >> 8 & 255, h & 255];
export const ZONES = [['red', '빨강동', '식당가', 0xb8322e], ['orange', '주황동', '구제 의류', 0xd9772a], ['yellow', '노랑동', '생활잡화', 0xd9b02e], ['green', '초록동', '골동품, 만물', 0x3f8a4c], ['blue', '파랑동', '의류', 0x2f6fb0], ['navy', '남색동', '생활잡화', 0x27376b], ['purple', '보라동', '취미생활', 0x75488f]];
/** the place of a flat picture: left, bottom, right, top */
export const uv = n => { const [x, y, w, h] = FLAT[n], b = .8; return [(x + b) / SIZE, (y + h - b) / SIZE, (x + w - b) / SIZE, (y + b) / SIZE]; };
export const part = (n, a, b, w, h) => { const q = uv(n), u = q[2] - q[0], v = q[3] - q[1]; return [q[0] + u * a, q[1] + v * b, q[0] + u * (a + w), q[1] + v * (b + h)]; };

// ---- the files: fetched once, when the player comes near. The points are let go with the site, the picture as well
let kit = null;
export async function load(low = !!globalThis.__game?.mobile?.lowSpecActive) {
  if (kit) return kit;
  const url = n => new URL('./dongmyo/' + n, import.meta.url).href, get = n => fetch(url(n)).then(r => { if (!r.ok) throw new Error(n + ' ' + r.status); return r; });
  const [bin, bitmap] = await Promise.all([get('goods.bin').then(r => r.arrayBuffer()), picture(url('goods.webp'), low)]);
  return kit = { uv: new Uint16Array(bin, 0, POINTS * 2), pos: new Int16Array(bin, POINTS * 4, POINTS * 3), idx: new Uint16Array(bin, POINTS * 10, INDICES), nor: new Int8Array(bin, POINTS * 10 + INDICES * 2, POINTS * 3), bitmap };
}
/** the pictures of the walls and boards inside the hall */
export async function rooms(low) { return picture(new URL('./dongmyo/hall.webp', import.meta.url).href, low); }
export const pic = (n, a = 0, b = 0, w = 1, h = 1) => { const [x, y, W, H] = PIC[n], e = .7, l = x + e + (W - 2 * e) * a, t = y + H - e - (H - 2 * e) * b; return [l / WIDE, t / HIGH, (l + (W - 2 * e) * w) / WIDE, (t - (H - 2 * e) * h) / HIGH]; };
/** forgets the goods when the market is far away: the opened picture alone is 16 MB */
export function release() { kit?.bitmap.close?.(); kit = null; }
/** low: half the width and height, for phones */
export const picture = async (url, low) => { const o = { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }, b = await createImageBitmap(await fetch(url).then(r => { if (!r.ok) throw new Error(url); return r.blob(); }), o); if (!low) return b; const c = await createImageBitmap(b, { ...o, resizeWidth: b.width / 2, resizeHeight: b.height / 2, resizeQuality: 'high' }); b.close(); return c; };
export function sheet(THREE, bitmap = kit.bitmap) { const t = new THREE.Texture(bitmap); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; return t; }
const inside = (n, f = uv) => { const q = f(n); return `vMapUv.x>${q[0].toFixed(5)}&&vMapUv.x<${q[2].toFixed(5)}&&vMapUv.y>${q[3].toFixed(5)}&&vMapUv.y<${q[1].toFixed(5)}`; };
export function paint(THREE, map, night, hall = false, at = hall === 'walls' ? pic : uv) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, map, roughness: .82, metalness: 0, envMapIntensity: .7, alphaTest: .5, side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    s.uniforms.uNight = night;
    s.fragmentShader = 'uniform float uNight;\n' + s.fragmentShader
      .replace('#include <color_fragment>', 'diffuseColor.rgb*=vColor.rgb*vColor.rgb;')
      .replace('#include <emissivemap_fragment>', `if(${inside('glow', at)})totalEmissiveRadiance+=vColor.rgb*vec3(1.,.84,.62)*(.3+3.4*uNight);\n${hall && hall !== 'fronts' ? '' : `else{totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.82,.6)*uNight*.2;if(${inside('led', at)})totalEmissiveRadiance+=diffuseColor.rgb*2.2;}\n`}`);
  };
  m.customProgramCacheKey = () => 'market-dongmyo-2' + hall; return m;
}

// ---- shapes. at(x, y, z, yaw, sx, sz): everything after stands there; sx, sz: how the ground rises along the two axes
const spot = (n, f = uv) => { const q = f(n), a = (q[0] + q[2]) / 2, b = (q[1] + q[3]) / 2; return [a, b, a, b]; }, GOODS = { plain: spot('white'), uv };
/** the builder for walls and boards of the hall */
export const WALLS = { plain: spot('white', pic), uv: pic };
export function builder(THREE, { plain: PLAIN, uv } = GOODS) {
  // buffers of numbers that double when they are full: a site has some 140,000 corners, and lists would have to be turned into buffers in one long frame
  let P = new Float32Array(24576), N = new Int8Array(32768), C = new Uint8Array(32768), U = new Uint16Array(16384), I = new Uint32Array(32768), n = 0, m = 0, X = 0, Y = 0, Z = 0, co = 1, si = 0, SX = 0, SZ = 0, low = null;
  const twice = a => { const b = new a.constructor(a.length * 2); b.set(a); return b; };
  const vert = (x, y, z, a, b, c, col, u, v) => {
    if (n * 3 === P.length) { P = twice(P); N = twice(N); C = twice(C); U = twice(U); } const px = X + co * x + si * z, pz = Z - si * x + co * z, p = n * 3, q = n * 4;
    P[p] = px; P[p + 1] = low && y < .05 ? low(px, pz, Y) + y + .012 : Y + y + x * SX + z * SZ; P[p + 2] = pz; N[q] = round((co * a + si * c) * 127); N[q + 1] = round(b * 127); N[q + 2] = round((co * c - si * a) * 127);
    C[q] = min(255, col[0]); C[q + 1] = min(255, col[1]); C[q + 2] = min(255, col[2]); C[q + 3] = 255; U[n * 2] = round(u * 65535); U[n * 2 + 1] = round(v * 65535); return n++;
  };
  const tri = (...k) => { if (m + k.length > I.length) I = twice(I); for (const v of k) I[m++] = v; };
  const T = {
    get mark() { return m; }, get triangles() { return m / 3; },
    at(x, y, z, yaw = 0, sx = 0, sz = 0) { X = x; Y = y; Z = z; co = cos(yaw); si = sin(yaw); SX = sx; SZ = sz; return T; },
    /** what lies flat follows the ground: f(x, z, y) */
    drape(f) { low = f; return T; },
    /** four corners in a row, seen from the side where they run against the clock */
    quad(p, hex = 0xffffff, q = PLAIN) { const [a, b, , d] = p, e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = hypot(...n) || 1, c = lin(hex), k = p.map((v, i) => vert(...v, n[0] / l, n[1] / l, n[2] / l, c, i === 0 || i === 3 ? q[0] : q[2], i < 2 ? q[1] : q[3])); tri(k[0], k[1], k[2], k[0], k[2], k[3]); return T; },
    /** a box standing on y, turned by ry. tex: picture of the sides, top: of the lid */
    box(hex, x, y, z, w, h, d, { ry = 0, tex, top, low = false } = {}) {
      const c = cos(ry), s = sin(ry), v = (a, b, e) => [x + c * a + s * e, y + b, z - s * a + c * e], a = w / 2, e = d / 2, q = tex ? uv(tex) : PLAIN;
      T.quad([v(-a, 0, e), v(a, 0, e), v(a, h, e), v(-a, h, e)], hex, q).quad([v(a, 0, -e), v(-a, 0, -e), v(-a, h, -e), v(a, h, -e)], hex, q).quad([v(a, 0, e), v(a, 0, -e), v(a, h, -e), v(a, h, e)], hex, q).quad([v(-a, 0, -e), v(-a, 0, e), v(-a, h, e), v(-a, h, -e)], hex, q).quad([v(-a, h, e), v(a, h, e), v(a, h, -e), v(-a, h, -e)], hex, top ? uv(top) : q);
      if (low) T.quad([v(-a, 0, -e), v(a, 0, -e), v(a, 0, e), v(-a, 0, e)], hex); return T;
    },
    /** a round thing: rings of [radius, height] from below */
    turn(hex, x, y, z, rings, sides = 8, tex) { const c = lin(hex), q = tex ? uv(tex) : PLAIN, base = n; rings.forEach(([r, h], j) => { const a = rings[max(0, j - 1)], b = rings[min(rings.length - 1, j + 1)], ny = a[0] - b[0], nr = b[1] - a[1], l = hypot(ny, nr) || 1; for (let i = 0; i <= sides; i++) { const t = i / sides * 2 * PI; vert(x + cos(t) * r, y + h, z - sin(t) * r, cos(t) * nr / l, ny / l, -sin(t) * nr / l, c, q[0] + (q[2] - q[0]) * i / sides, q[1] + (q[3] - q[1]) * j / (rings.length - 1)); } }); for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < sides; i++) { const k = base + j * (sides + 1) + i; tri(k, k + 1, k + sides + 2, k, k + sides + 2, k + sides + 1); } return T; },
    /** one of the models: standing on y, its front to +z, turned by ry. o: size s (or sx, sy, sz), colour hex, rx tilts it back */
    put(name, x, y, z, ry = 0, { s = 1, sx = s, sy = s, sz = s, hex = 0xffffff, rx = 0, rz = 0 } = {}) {
      const [v0, vn, i0, im] = SHAPE[name], k = kit, c = cos(ry), d = sin(ry), e = cos(rx), f = sin(rx), g = cos(rz), h = sin(rz), col = lin(hex), base = n;
      const turn = (a, b, q) => { const a1 = g * a - h * b, b1 = h * a + g * b, b2 = e * b1 - f * q, q2 = f * b1 + e * q; return [c * a1 + d * q2, b2, c * q2 - d * a1]; };
      for (let i = v0; i < v0 + vn; i++) { const p = turn(k.pos[i * 3] / 8000 * sx, k.pos[i * 3 + 1] / 8000 * sy, k.pos[i * 3 + 2] / 8000 * sz), q = turn(k.nor[i * 3] / 127, k.nor[i * 3 + 1] / 127, k.nor[i * 3 + 2] / 127); vert(x + p[0], y + p[1], z + p[2], q[0], q[1], q[2], col, k.uv[i * 2] / 65535, k.uv[i * 2 + 1] / 65535); }
      for (let i = i0; i < i0 + im; i++) tri(base + k.idx[i]); return T;
    },
    /** a thin bar from a to b */
    bar(hex, a, b, r = .015, sides = 3) { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = hypot(...d), u = d.map(v => v / l), p = abs(u[1]) > .9 ? [1, 0, 0] : [0, 1, 0], s = [u[1] * p[2] - u[2] * p[1], u[2] * p[0] - u[0] * p[2], u[0] * p[1] - u[1] * p[0]], sl = hypot(...s), e = s.map(v => v / sl), f = [u[1] * e[2] - u[2] * e[1], u[2] * e[0] - u[0] * e[2], u[0] * e[1] - u[1] * e[0]], c = lin(hex), base = n; for (let i = 0; i <= sides; i++) { const t = i / sides * 2 * PI, k = [0, 1, 2].map(j => e[j] * cos(t) + f[j] * sin(t)); for (const o of [a, b]) vert(o[0] + k[0] * r, o[1] + k[1] * r, o[2] + k[2] * r, ...k, c, PLAIN[0], PLAIN[1]); } for (let i = 0; i < sides; i++) { const k = base + i * 2; tri(k, k + 2, k + 3, k, k + 3, k + 1); } return T; },
    /** a soft sheet over a thing: nx x nz squares, high(u, v) with u, v from -1 to 1 */
    field(hex, x, y, z, w, d, nx, nz, high, q, { ry = 0, wobble = 0, seed = 1, tint = 0 } = {}) {
      const r = rng(seed * 7919 + 13), c = cos(ry), s = sin(ry), h = [], px = [], pz = [], base = n, col = lin(hex);
      for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const u = i / nx * 2 - 1, v = j / nz * 2 - 1, e = i % nx && j % nz ? 1 : 1.4; h.push(high(u, v, r)); px.push(u * w / 2 + (r() - .5) * wobble * e); pz.push(v * d / 2 + (r() - .5) * wobble * e); }
      const g = (i, j) => h[max(0, min(nz, j)) * (nx + 1) + max(0, min(nx, i))];
      for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const k = j * (nx + 1) + i, a = -(g(i + 1, j) - g(i - 1, j)) / (w / nx * 2), b = -(g(i, j + 1) - g(i, j - 1)) / (d / nz * 2), l = hypot(a, 1, b), t = 1 - r() * tint; vert(x + c * px[k] + s * pz[k], y + h[k], z - s * px[k] + c * pz[k], (c * a + s * b) / l, 1 / l, (c * b - s * a) / l, col.map(o => o * t), q[0] + (q[2] - q[0]) * i / nx, q[3] + (q[1] - q[3]) * j / nz); }
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = base + j * (nx + 1) + i, m = k + nx + 1; if ((i + j) % 2) tri(k, m, m + 1, k, m + 1, k + 1); else tri(k, m, k + 1, k + 1, m, m + 1); } return T;
    },
    finish(name, material) {
      const size = [], o = [0, 1, 2].map(a => { let lo = 1e9, hi = -1e9; for (let i = a; i < n * 3; i += 3) { const v = P[i]; if (v < lo) lo = v; if (v > hi) hi = v; } size.push((hi - lo) / 2); return n ? (lo + hi) / 2 : 0; }), R = max(...size) * 1.0001 || 1, f = 32767 / R, g = new THREE.BufferGeometry(), pp = new Int16Array(n * 4); // 2 mm steps over 110 m
      for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) pp[i * 4 + a] = round((P[i * 3 + a] - o[a]) * f);
      const put = (k, a, s) => g.setAttribute(k, new THREE.BufferAttribute(a, s, true)); put('position', pp, 4); put('normal', N.slice(0, n * 4), 4); put('color', C.slice(0, n * 4), 4); put('uv', U.slice(0, n * 2), 2); g.setIndex(new THREE.BufferAttribute(n > 65535 ? I.slice(0, m) : Uint16Array.from(I.subarray(0, m)), 1));
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), hypot(...size) / R);
      const mesh = new THREE.Mesh(g, material); mesh.position.set(...o); mesh.scale.setScalar(R); mesh.name = name; mesh.castShadow = mesh.receiveShadow = true; P = N = C = U = I = null; return mesh;
    },
  };
  return T;
}

const CLOTH = [0x59606f, 0xe6e0d2, 0xa9504a, 0x5f7f69, 0x968a7e, 0xd2b683, 0x7a96bd, 0x4c4c52, 0xd9a29a, 0xc4c9ce, 0x86688c, 0xf0ebde], BRASS = ['kettle', 'bell', 'bowls', 'candle', 'ox', 'smallchest', 'celadon', 'bluevase', 'mask', 'lantern'], OLD = ['alarm', 'dialphone', 'camera', 'iron', 'helmet', 'canteen', 'scale', 'boombox', 'radio', 'lantern', 'bluevase', 'kettle', 'turntable', 'wallclock', 'mask', 'fan', 'sewing'], TRAYS = ['watches', 'rings', 'coins', 'knives', 'phones'];
const size = n => SHAPE[n].slice(4);
/** The goods. x runs along the stall, +z is where the customers stand. */
export function goods(T) {
  // a sheet laid out: in pieces, so that it follows the crown of the road
  const mat4 = (x, y, z, w, d, hex, tex, r = null) => { const nx = ceil(w / .75), nz = ceil(d / .6), q = uv(tex), small = tex === 'rug' || tex === 'plaidcloth', H = [], j = () => r ? (r() - .5) * .09 : 0; for (let b = 0; b <= nz; b++) for (let a = 0; a <= nx; a++) { const e = a % nx && b % nz ? 0 : 1; H.push([x - w / 2 + w * a / nx + j() * e, y, z + d / 2 - d * b / nz + j() * e]); } for (let b = 0; b < nz; b++) for (let a = 0; a < nx; a++) { const k = b * (nx + 1) + a, U = i => q[0] + (q[2] - q[0]) * i / nx, V = i => q[1] + (q[3] - q[1]) * i / nz; T.quad([H[k], H[k + 1], H[k + nx + 2], H[k + nx + 1]], hex, small ? q : [U(a), V(b), U(a + 1), V(b + 1)]); } };
  const G = {
    /** a sheet on the ground with a heap of clothes on it, and what slid down */
    heap(x, z, w, d, h, seed, { rug = 0x3f6fb4, y = 0, loose = 3 } = {}) {
      const r = rng(seed * 31 + 5), n = w > 2.1 ? 'A' : 'B', q = size(n), flip = seed % 2 ? PI : 0; if (rug != null) mat4(x, y + .014, z, w + .5, d + .35, rug, seed % 3 ? 'tarp' : 'silver', r);
      T.put(n, x, y + .016, z, flip + (r() - .5) * .14, { sx: w / q[0], sy: h / q[1], sz: d / q[2], hex: [0xffffff, 0xf4ece2, 0xe9eef6][seed % 3] });
      for (let i = 0; i < loose; i++) { const s = r() < .5 ? -1 : 1, g = 'g' + (r() * 6 | 0); T.put(g, x + s * w * (.3 + r() * .22), y + .02, z + d * (.3 + r() * .24), r() * 6.28, { s: .75, sy: 1.1 }); } return G;
    },
    /** clothes on hangers over the bar of a rail on wheels */
    rack(x, z, l, seed, { h = 1.6, ry = 0 } = {}) {
      const c = cos(ry), s = sin(ry), v = (a, y, b) => [x + c * a + s * b, y, z - s * a + c * b]; for (const a of [-l / 2, l / 2]) { T.bar(0xc3c6ca, v(a, .09, 0), v(a, h, 0), .015, 6).bar(0xb4b7bb, v(a, .1, -.24), v(a, .1, .24), .014, 5); for (const b of [-.22, .22]) T.turn(0x2b2b2e, ...v(a, .012, b), [[.02, 0], [.034, .03], [.02, .07], [0, .072]], 6); } T.bar(0xd0d3d6, v(-l / 2 - .03, h, 0), v(l / 2 + .03, h, 0), .014, 6).bar(0xb4b7bb, v(-l / 2, .2, 0), v(l / 2, .2, 0), .012, 5);
      // every garment is a body of its own: narrow along the bar, shoulders to both sides, cloth down to an uneven hem
      const r = rng(seed * 97 + 3), n = floor(l / .085), TEX = ['folds', 'folds', 'folds', 'folds', 'denimcloth', 'knitcloth', 'check', 'plaidcloth'];
      for (let i = 0; i < n; i++) { if (r() < .06) continue; const tex = TEX[r() * 8 | 0], hex = tex === 'folds' ? CLOTH[(seed * 5 + (r() * 12 | 0)) % 12] : 0xffffff, q = uv(tex), a = -l / 2 + .06 + (i + r() * .5) * (l - .12) / n, len = .62 + r() * .4, t = .024 + r() * .014, yaw = (r() - .5) * .22, k = .19 + r() * .03, lv = [[.02, .03, .008], [0, .07, .016], [-.05, k * .82, t * .8], [-.11, k, t], [-.3, k * .98, t * 1.05], [-len * .62, k * 1.02, t * 1.2], [-len, k * (.95 + r() * .15), t * 1.35]];
        T.bar(0x8d9094, v(a, h + .012, 0), v(a, h - .03, 0), .004, 3); const cy = cos(yaw), sy = sin(yaw), ring = ([y, e, f], j) => [[-f, e * .72], [0, e], [f, e * .72], [f, -e * .72], [0, -e], [-f, -e * .72]].map(([p, o], m) => { const b = o + (m % 3 === 1 && j > 3 ? .012 * sin(j * 2 + i) : 0); return v(a + cy * p + sy * b, h - .02 + y, cy * b - sy * p); });
        const R = lv.map(ring); for (let j = 0; j < 6; j++) for (let m = 0; m < 6; m++) { const o = (m + 1) % 6, A = R[j + 1][m], B = R[j + 1][o], C = R[j][o], D = R[j][m], wide = m === 2 || m === 5, u0 = q[0] + (q[2] - q[0]) * (wide ? 0 : m % 3 ? .5 : .25), u1 = q[0] + (q[2] - q[0]) * (wide ? 1 : m % 3 ? .75 : .5), y0 = -lv[j][0] / len, y1 = -lv[j + 1][0] / len; T.quad([A, B, C, D], hex, [u0, q[3] + (q[1] - q[3]) * max(0, y1), u1, q[3] + (q[1] - q[3]) * max(0, y0)]); } } return G;
    },
    /** single garments on hangers from a cord or the edge of a canopy */
    hang(x0, x1, y, z, seed, { ry = 0, bags = false } = {}) { const r = rng(seed * 41 + 9), n = max(1, floor((x1 - x0) / (bags ? .36 : .46))); T.bar(0x9a9da1, [x0, y, z], [x1, y, z], .006, 4); for (let i = 0; i < n; i++) { if (r() < .12) continue; const k = bags ? (r() < .5 ? 'handbag' : 'pack') : ['shirt', 'coat', 'dress', 'plaidshirt', 'shirt', 'coat'][r() * 6 | 0], h = size(k)[1]; T.put(k, x0 + (i + .5) * (x1 - x0) / n, y - h + .02, z, ry + (r() - .5) * .5, { hex: k === 'plaidshirt' ? 0xffffff : CLOTH[r() * 12 | 0] }); } return G; },
    /** shoes: on a table packed close, on the ground in pairs that people have tried on */
    shoes(x, z, w, d, seed, y = 0, rug = 0x4a5a76) {
      const r = rng(seed * 53 + 7); if (y) { const n = max(1, round(w / 1.28)); for (let i = 0; i < n; i++) T.put('shoesT', x - w / 2 + (i + .5) * w / n, y + .004, z, i % 2 ? PI : 0, { sx: w / n / 1.28, sz: d / .96, sy: .9 }); return G; }
      if (rug != null) mat4(x, .014, z, w + .3, d + .25, rug, 'tarp', r); const nx = floor(w / .29), nz = max(1, floor(d / .34)); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { if (r() < .06) continue; const k = r(), m = k < .5 ? 'sneakers' : k < .7 ? 'loafers' : k < .88 ? 'blacks' : 'boots'; T.put(m, x - w / 2 + (i + .5) * w / nx, .018, z - d / 2 + (j + .5) * d / nz, (r() - .5) * .3, { hex: k > .5 ? 0xffffff : [0xffffff, 0x55585f, 0xc8554a, 0x5c7fb4, 0x7d8288, 0xd9c49c][r() * 6 | 0] }); } return G;
    },
    /** a folding table with cloth over it that hangs down in front and at the sides */
    table(x, z, w, d, h = .62, hex = 0xffffff, cover = 'felt') {
      T.box(0xd8d4ca, x, h - .035, z, w, .03, d, { low: true }); for (const a of [-1, 1]) { for (const b of [-1, 1]) T.bar(0xa9adb1, [x + a * (w / 2 - .1), 0, z + b * (d / 2 - .06)], [x + a * (w / 2 - .22), h - .04, z + b * (d / 2 - .1)], .013, 5); T.bar(0xa9adb1, [x + a * (w / 2 - .15), h * .42, z - d / 2 + .08], [x + a * (w / 2 - .15), h * .42, z + d / 2 - .08], .009, 4); }
      if (!cover) return G; const n = max(5, round(w / .28)), W = w / 2 + .012, D = d / 2 + .012, drop = h * .72, q = uv(cover), uu = a => q[0] + (q[2] - q[0]) * a, c = max(1, round(w / .75)); for (let i = 0; i < c; i++) { const a = x - W + 2 * W * i / c, b = a + 2 * W / c; T.quad([[a, h, z + D], [b, h, z + D], [b, h, z - D], [a, h, z - D]], hex, q); }
      // folds of the hanging edge: out and in by turns, the hem uneven
      const edge = (p, u, o, l) => { const m = max(3, round(n * l / w)), K = i => .012 + .035 * (i % 2) + .01 * sin(i * 2.3 + x), B = i => h - drop + .03 * sin(i * 1.7 + z); for (let i = 0; i < m; i++) { const a = i / m, b = (i + 1) / m, g = i * w / n / .75 % 1, e = min(1, g + w / n / .75), A = [p[0] + u[0] * l * a, p[1] + u[1] * l * a], C = [p[0] + u[0] * l * b, p[1] + u[1] * l * b]; T.quad([[A[0] + o[0] * K(i), B(i), A[1] + o[1] * K(i)], [C[0] + o[0] * K(i + 1), B(i + 1), C[1] + o[1] * K(i + 1)], [C[0], h, C[1]], [A[0], h, A[1]]], hex, [uu(g), q[1] - (q[1] - q[3]) * .4, uu(e), q[3]]); } };
      edge([x - W, z + D], [1, 0], [0, 1], W * 2); edge([x + W, z + D], [0, -1], [1, 0], D * 2); edge([x - W, z - D], [0, 1], [-1, 0], D * 2); return G;
    },
    crate(x, y, z, hex, ry = 0) { T.put('crate', x, y, z, ry, { hex }); return G; },
    /** second-hand books: leaning stacks, a tumbled heap, boxes with their backs up */
    books(x, z, w, y = 0, seed = 1, high = .5) { const n = max(1, round(w / 1.08)); for (let i = 0; i < n; i++) for (let k = 0, h = 0; h < high - .2; k++) { T.put('bookstacks', x - w / 2 + (i + .5) * w / n, y + h, z, (seed + k + i) % 2 ? PI : 0, { sx: w / n / 1.12 }); h += .36; } return G; },
    /** small things of every sort set out on cloth: trays, and pieces that stand */
    junk(x, z, w, d, seed, y = 0, rug = 0xffffff, tall = 8, from = OLD, trays = TRAYS) {
      const r = rng(seed * 71 + 9), put = []; if (!y) mat4(x, .014, z, w + .1, d + .1, rug, ['rug', 'felt', 'plaidcloth', 'silver'][seed % 4], r); const Y = y ? y + .006 : .018;
      const free = (a, b, e, f) => abs(a - x) + e / 2 < w / 2 && abs(b - z) + f / 2 < d / 2 && !put.some(q => abs(q[0] - a) < (q[2] + e) / 2 && abs(q[1] - b) < (q[3] + f) / 2);
      for (let i = 0, n = round(w * d * 1.1); i < n && trays; i++) for (let k = 0; k < 8; k++) { const a = x + (r() - .5) * (w - .46), b = z + d * (.05 + r() * .4) - .16; if (!free(a, b, .45, .33)) continue; put.push([a, b, .45, .33]); T.put(trays[(seed + i) % trays.length], a, Y, b, (r() - .5) * .1); break; }
      for (let i = 0, m = 0; m < tall && i < tall * 9; i++) { const n = from[r() * from.length | 0], q = size(n), e = max(q[0], .1), f = max(q[2], .1), a = x + (r() - .5) * (w - e), b = z + (r() - .5) * (d - f); if (!free(a, b, e * .92, f * .92)) continue; put.push([a, b, e, f]); m++; T.put(n, a, Y, b, (r() - .5) * .7); } return G;
    },
    /** a row of things along the back */
    row(names, x, z, w, y, seed) { const r = rng(seed * 13 + 6); let a = x - w / 2; for (let i = 0; i < 30; i++) { const n = names[r() * names.length | 0], q = size(n); if (a + q[0] > x + w / 2) break; T.put(n, a + q[0] / 2, y, z, (r() - .5) * .3); a += q[0] + .03 + r() * .06; } return G; },
    hats(x, z, w, y, seed) { const n = max(1, round(w / 1.28)); for (let i = 0; i < n; i++) T.put('hatsT', x - w / 2 + (i + .5) * w / n, y, z, (i + seed) % 2 ? PI : 0, { sx: w / n / 1.28 }); return G; },
    bags(x, z, w, y, seed) { const r = rng(seed * 17 + 2), n = floor(w / .36); for (let i = 0; i < n; i++) { const p = r() < .4 ? 'pack' : 'handbag'; T.put(p, x - w / 2 + (i + .5) * w / n, y, z, (r() - .5) * .3, { hex: CLOTH[r() * 12 | 0], rx: -.12 }); } return G; },
    /** a card with a price, written by hand: leaning, or on a stick */
    card(n, x, y, z, w = .34, ry = 0, stick = 0) { const c = cos(ry), s = sin(ry), h = w * .66, v = (a, b, e = 0) => [x + c * a + s * e, y + stick + b, z - s * a + c * e]; if (stick) T.bar(0xc9a878, v(0, -stick, -.02), v(0, h * .7, -.02), .007, 4); T.quad([v(-w / 2, 0), v(w / 2, 0), v(w / 2, h, stick ? 0 : -.09), v(-w / 2, h, stick ? 0 : -.09)], 0xffffff, uv(n)).quad([v(w / 2, 0, -.006), v(-w / 2, 0, -.006), v(-w / 2, h, stick ? -.006 : -.096), v(w / 2, h, stick ? -.006 : -.096)], 0xb9a27c); return G; },
    /** goods packed under a tarpaulin, tied with cord */
    tarp(x, z, w, d, h, hex, seed) {
      T.field(hex, x, 0, z, w, d, max(9, round(w * 5)), 9, (u, v, r) => { const k = min(1, 4.5 * (1 - abs(u))) * min(1, 4 * (1 - abs(v))); return k <= 0 ? .01 : h * k ** .45 * (.82 + .13 * sin(u * 5 + seed) * cos(v * 3 + seed) + .06 * sin(u * 13 + seed * 2)) + (r() - .5) * .05; }, uv('tarp'), { wobble: .035, seed, tint: .05 });
      for (const a of [-.27, .02, .28]) { const X = x + a * w; T.bar(0xe0cf9a, [X, .04, z + d / 2 + .01], [X + .02, h * .72, z + d * .4], .008, 4).bar(0xe0cf9a, [X + .02, h * .72, z + d * .4], [X + .04, h * .98, z + d * .2], .008, 4); } return G;
    },
    stool(x, z, hex = 0xc0392f, h = .45) { T.put('stool', x, 0, z, 0, { sy: h / .45, hex }); return G; },
    chair(x, z, hex, ry = 0) { T.put('chair', x, 0, z, ry); return G; },
    carton(x, y, z, ry = 0, s = 1) { T.put('carton', x, y, z, ry, { s }); return G; },
    /** a round parasol: panels that sag between the ribs, a small second roof over the vent, a cut edge, ribs and stays below */
    parasol(x, z, r, hexes, h = 2.15, tilt = 0) {
      const n = 8, R = [[.02, .5], [.36, .4], [.72, .2], [1, 0]], q = uv('canvas'), P = (t, k, sag = 0) => { const a = t / n * 2 * PI, e = R[k][0] * r; return [x + cos(a) * e, h + R[k][1] * r * .62 - sag + sin(a) * R[k][0] * tilt, z + sin(a) * e]; };
      T.put('stool', x, 0, z, 0, { sx: 1.35, sz: 1.35, sy: .3, hex: 0xd8dadb }).bar(0xe2e4e6, [x, .1, z], [x, h + r * .33, z], .019, 7).bar(0xb9bcc0, [x, h - .42, z], [x, h - .3, z], .032, 7);
      for (let i = 0; i < n; i++) { const c = hexes[i % hexes.length]; for (let k = 0; k < 3; k++) for (const [a, b] of [[0, .5], [.5, 1]]) { const s = u => u === .5 ? .035 * (k + 1) / 3 : 0, S = u => u === .5 ? .035 * k / 3 : 0; T.quad([P(i + b, k + 1, s(b)), P(i + a, k + 1, s(a)), P(i + a, k, S(a)), P(i + b, k, S(b))], c, [q[0] + (q[2] - q[0]) * b, q[1] + (q[3] - q[1]) * (1 - (k + 1) / 3), q[0] + (q[2] - q[0]) * a, q[1] + (q[3] - q[1]) * (1 - k / 3)]); }
        for (const [a, b] of [[0, .5], [.5, 1]]) { const A = P(i + a, 3, a ? .035 : 0), B = P(i + b, 3, b < 1 ? .035 : 0), lo = u => u === .5 ? .17 : .1; T.quad([[B[0], B[1] - lo(b), B[2]], [A[0], A[1] - lo(a), A[2]], A, B], c, [q[0] + (q[2] - q[0]) * b, q[1], q[0] + (q[2] - q[0]) * a, q[3]]); }
        T.bar(0xd5d8da, P(i, 0, .012), P(i, 3, .012), .006, 3).bar(0xd5d8da, [x, h - .36, z], P(i, 2, .02), .005, 3); const a = i / n * 2 * PI, b = (i + 1) / n * 2 * PI, e = r * .3; T.quad([[x + cos(b) * e, h + r * .275, z + sin(b) * e], [x + cos(a) * e, h + r * .275, z + sin(a) * e], [x, h + r * .345, z], [x, h + r * .345, z]], hexes[(i + 1) % hexes.length], q); }
      return G;
    },
    /** the square parasol of the Folk Flea Market: a pole, a low roof that sags, a deep edge with the name of the market */
    square(x, z, s, hex, { h = 2.12, name = true, edge = null } = {}) {
      const a = s / 2, e = edge ?? hex, K = [[-a, a], [a, a], [a, -a], [-a, -a]], q = uv('canvas'); T.box(0x6a6d72, x, 0, z, .5, .09, .5).bar(0xe2e4e6, [x, .08, z], [x, h + .66, z], .024, 8);
      K.forEach((p, i) => { const o = K[(i + 1) % 4], at = (t, k) => { const X = p[0] + (o[0] - p[0]) * t, Z = p[1] + (o[1] - p[1]) * t, m = 4 * t * (1 - t); return [x + X * k, h + .66 * (1 - k) - .07 * m * k - .05 * sin(k * PI), z + Z * k]; };
        for (const [t0, t1] of [[0, .25], [.25, .5], [.5, .75], [.75, 1]]) { for (const [k0, k1] of [[1, .55], [.55, .06]]) T.quad([at(t0, k0), at(t1, k0), at(t1, k1), at(t0, k1)], hex, [q[0] + (q[2] - q[0]) * t0, q[1] + (q[3] - q[1]) * (1 - k0), q[0] + (q[2] - q[0]) * t1, q[1] + (q[3] - q[1]) * (1 - k1)]); const A = at(t0, 1), B = at(t1, 1); T.quad([[A[0], h - .3, A[2]], [B[0], h - .3, B[2]], B, A], e, q); }
        T.bar(0xd5d8da, at(0, 1), at(0, .06), .008, 3).bar(0xd5d8da, [x, h - .1, z], at(0, .5), .007, 3); if (name) for (const [t0, t1, k] of [[.2, .5, 0], [.5, .8, .5]]) { const A = at(t0, 1), B = at(t1, 1), f = i % 2 ? [o[0] > 0 ? .008 : -.008, 0] : [0, p[1] > 0 ? .008 : -.008]; T.quad([[A[0] + f[0], h - .255, A[2] + f[1]], [B[0] + f[0], h - .255, B[2] + f[1]], [B[0] + f[0], h - .085, B[2] + f[1]], [A[0] + f[0], h - .085, A[2] + f[1]]], hex === 0x8f86c4 ? 0xffffff : 0xdfeaff, part('name', k, 0, .5, 1)); } }); return G;
    },
    /** cloth over the pavement from a shop front (z0) outwards to z1, in stripes, sagging between its arms */
    awning(x, z0, z1, w, hexes, h0 = 2.75, h1 = 2.2, legs = true) { const n = max(4, round(w / .3)), q = uv('canvas'), zm = (z0 + z1) / 2, hm = (h0 + h1) / 2 - .06; for (let i = 0; i < n; i++) { const a = x - w / 2 + i * w / n, b = a + w / n, c = hexes[i % hexes.length], o = .05 * (i % 2); T.quad([[a, hm, zm], [b, hm, zm], [b, h0, z0], [a, h0, z0]], c, q).quad([[a, h1, z1], [b, h1, z1], [b, hm, zm], [a, hm, zm]], c, q).quad([[a, h1 - .17 - o, z1 + .01], [b, h1 - .22 + o, z1 + .01], [b, h1, z1], [a, h1, z1]], c, q); } T.bar(0xc9ccd0, [x - w / 2, h1 - .01, z1 - .02], [x + w / 2, h1 - .01, z1 - .02], .018, 5); if (legs) for (const a of [-w / 2 + .05, w / 2 - .05]) T.bar(0xc9ccd0, [x + a, 0, z1 - .06], [x + a, h1, z1 - .06], .02, 6).bar(0xc9ccd0, [x + a, h1, z1 - .06], [x + a, h0 - .05, z0], .014, 4); return G; },
    /** a bare bulb on its wire */
    lamp(x, y, z, r = .045) { T.bar(0x2a2a2c, [x, y + r * 2.2, z], [x, y + r * 2.2 + .32, z], .004, 3).turn(0x2f3032, x, y + r * 1.2, z, [[r * .42, 0], [r * .42, r * 1.1], [r * .15, r * 1.4]], 7).turn(0xffffff, x, y - r, z, [[0, 0], [r * .8, r * .45], [r, r * 1.1], [r * .7, r * 1.8], [r * .3, r * 2.4]], 8, 'glow'); return G; },
    /** a folding tent on four legs: scissor bars under the roof, a cut edge */
    tent(x, z, w, d, hex, { h = 2.05, edge = hex } = {}) {
      const a = w / 2, b = d / 2, K = [[-a, b], [a, b], [a, -b], [-a, -b]], q = uv('canvas'), top = [x, h + .78, z]; K.forEach((p, i) => { const o = K[(i + 1) % 4], at = (t, k) => { const X = p[0] + (o[0] - p[0]) * t, Z = p[1] + (o[1] - p[1]) * t; return [x + X * k, h + .78 * (1 - k) - .1 * sin(k * PI) * (4 * t * (1 - t) * .7 + .3), z + Z * k]; };
        for (const [t0, t1] of [[0, .25], [.25, .5], [.5, .75], [.75, 1]]) { for (const [k0, k1] of [[1, .5], [.5, .03]]) T.quad([at(t0, k0), at(t1, k0), at(t1, k1), at(t0, k1)], hex, q); const A = at(t0, 1), B = at(t1, 1); T.quad([[A[0], h - .27, A[2]], [B[0], h - .27, B[2]], B, A], edge, q); }
        const A = [x + p[0], h - .02, z + p[1]], B = [x + o[0], h - .02, z + o[1]], m = t => [A[0] + (B[0] - A[0]) * t, A[2] + (B[2] - A[2]) * t]; T.bar(0xd3d6d9, [A[0], 0, A[2]], [A[0], h, A[2]], .02, 6).box(0xb9bcc0, A[0], 0, A[2], .09, .012, .09); for (const [t0, t1] of [[0, .5], [.5, 1]]) { const M = m(t0), N = m(t1); T.bar(0xc3c6ca, [M[0], h - .06, M[1]], [N[0], h - .36, N[1]], .008, 3).bar(0xc3c6ca, [M[0], h - .36, M[1]], [N[0], h - .06, N[1]], .008, 3); } }); void top; return G;
    },
  };
  return G;
}
const STOOLS = [0xc0392f, 0x3a6cb0, 0xe6e2d8];
/** What one stall has on its table and before it. q: { w, what }, o: its place (dongmyo-site.js stand) */
export function stock(T, M, q, i, o) {
  const w = q.w, W = q.what, cover = ['felt', 'rug', 'plaidcloth'][i % 3];
  if (W === 'clothes') { M.table(0, -.1, w, 1, .5, 0xffffff, cover).heap(0, -.1, w - .1, 1, .42, 40 + i, { rug: null, y: .5, loose: 1 }); M.rack(0, -.85, w - .3, 20 + i); M.card(['c1', 'c2', 'c3', 'c5'][i % 4], w * .28, .86, .16, .4, 0, .16); M.heap(-w * .16, .95, 1.6, .72, .34, 60 + i, { loose: 2 }); }
  else if (W === 'shoes') { M.shoes(0, .85, w, .74, i + 3); M.table(0, -.2, w, .95, .5, 0xffffff, cover).shoes(0, -.2, w, .95, i + 9, .5, null); M.card('c4', -w * .3, .64, -.5, .4, 0, .2); M.carton(w * .3, 0, -.95, .2).carton(w * .26, .3, -.95, -.1, .9).carton(-w * .1, 0, -.98, .1); }
  else if (W === 'bags') { M.table(0, 0, w, .96, .6, 0xffffff, cover); for (let k = 0, n = max(1, round(w / 1.28)); k < n; k++) T.put('bagsT', -w / 2 + (k + .5) * w / n, .605, 0, 0, { sx: w / n / 1.28 }); M.bags(0, .74, w - .3, .02, i + 7).hang(-w / 2 + .1, w / 2 - .1, 1.95, -.35, i, { bags: true }); M.card('c7', w * .3, .7, .3, .36, 0, .14); }
  else if (W === 'hats') { M.table(0, 0, w, .96, .64, 0xffffff, cover).hats(0, 0, w, .645, i); M.rack(0, -.85, w - .5, 70 + i, { h: 1.55 }); M.card('c6', w * .24, .74, .2, .36, 0, .16); M.carton(-w * .2, 0, .78, .15).carton(w * .2, 0, .8, -.2, .85); }
  else if (W === 'books') { M.books(0, .3, w, 0, i, .9).books(0, -.05, w, 0, i + 1, 1.25).books(0, -.85, w - .4, 0, i + 3, 1.6); T.put('bookpile', -w * .2, .02, .86, .3, { s: .9 }).put('bookbox', w * .3, 0, .88, -.12).put('bookbox', w * .3 - .52, 0, .92, .08); M.card('c8', w * .06, .9, .3, .38, 0, .1); }
  else if (W === 'lp') { M.table(0, 0, w, .9, .58, 0xffffff, cover); for (let k = 0, n = floor(w / .5); k < n; k++) T.put('records', -w / 2 + (k + .5) * w / n, .585, .16, (k % 3 - 1) * .04); M.row(['turntable', 'boombox', 'radio', 'turntable'], 0, -.27, w - .1, .585, i); for (let k = 0; k < 3; k++) T.put('records', -w * .3 + k * .46, 0, .86, .05 * k); T.put('gramophone', w * .32, .02, .82, -.4); M.card('c11', w * .18, .8, .4, .34, 0, .14); }
  else if (W === 'watch') { M.table(0, 0, w, .82, .7, 0xffffff, 'felt'); for (let k = 0, n = floor(w / .46); k < n; k++) for (const z of [.22, -.12]) T.put(['watches', 'rings', 'watches', 'coins'][(k + (z > 0) + i) % 4], -w / 2 + (k + .5) * w / n, .705, z); M.row(['wallclock', 'alarm', 'pendulum', 'camera', 'alarm'], 0, -.33, w - .1, .705, i); M.card('c9', -w * .3, .74, .3, .32, .1, .16); }
  else if (W === 'radio') { M.table(0, 0, w, .95, .55, 0xffffff, cover).row(['radio', 'boombox', 'tv', 'radio'], 0, -.28, w - .05, .555, i).junk(0, .18, w - .05, .56, i, .55, 0, 6, ['camera', 'dialphone', 'alarm', 'iron', 'laptop', 'camera'], ['phones']); T.put('tv', -w * .32, .02, .84, .1).put('fan', -w * .02, .02, .8, .2).put('boombox', w * .28, .02, .84, -.1); M.card('c13', w * .32, .7, .32, .34, 0, .16).carton(w * .1, 0, -.9, .1); }
  else if (W === 'brass') { M.table(0, 0, w, .95, .58, 0xffffff, 'rug').row(['celadon', 'moonjar', 'bluevase', 'onggi', 'pendulum', 'smallchest', 'celadon'], 0, -.26, w - .05, .585, i).junk(0, .16, w - .05, .6, i, .58, 0, 9, BRASS, ['coins']); T.put('chest', -w * .26, 0, .84, .06, { s: .8 }).put('onggi', w * .1, 0, .86).put('millstone', w * .34, 0, .84); M.card('c10', w * .24, .66, .34, .36, 0, .2); if (i % 2) T.put('framed', -w * .26, .46, .8, .06, { s: .8 }); }
  else if (W === 'drink') { T.box(0xd3d7da, 0, .12, 0, w - .4, .76, .7).box(0xeef0f1, 0, .88, 0, w - .34, .03, .76); for (const x of [-w / 2 + .5, w / 2 - .5]) T.turn(0x2a2b2e, x, .0, .2, [[.02, 0], [.07, .03], [.07, .1], [.02, .13]], 8); M.card('c16', -w * .2, 0, .37, .62, 0, .3).card('c16', w * .24, 0, .37, .62, 0, .3); for (let k = 0; k < 3; k++) T.turn([0xd9c08a, 0x5a3420, 0xefe9d2][k], -w * .28 + k * .34, .91, -.1, [[.12, 0], [.125, .3], [.118, .31]], 14).turn(0xc9ccd0, -w * .28 + k * .34, 1.22, -.1, [[.13, 0], [.12, .03], [.03, .05], [.02, .08], [0, .085]], 14); for (let k = 0; k < 9; k++) T.turn(0xf6f4ee, w * .2 + k % 3 * .085, .91, -.12 + (k / 3 | 0) * .1, [[.026, 0], [.037, .1], [.034, .1], [.024, .01]], 9); }
  else if (W === 'toast') { T.box(0xd3d7da, 0, .12, 0, w - .2, .76, .75).box(0xeef0f1, 0, .88, 0, w - .14, .03, .8); M.card('c15', -w * .22, 0, .4, .62, 0, .3).card('c15', w * .24, 0, .4, .56, 0, .34); T.box(0x3a3b3e, -.3, .91, .02, .82, .045, .52).box(0x6b4a26, -.3, .956, .02, .76, .004, .46); for (let k = 0; k < 6; k++) T.box(0xe0a653, -.57 + k % 3 * .27, .96, -.1 + (k / 3 | 0) * .22, .13, .03, .13, { ry: k * .3 }).box(0xf2d071, -.57 + k % 3 * .27, .99, -.1 + (k / 3 | 0) * .22, .12, .008, .12, { ry: k * .3 + .1 }); for (let k = 0; k < 6; k++) T.turn(0xf6f4ee, .3 + k % 3 * .1, .91, -.24 + (k / 3 | 0) * .1, [[.03, 0], [.042, .11], [.038, .11], [.028, .01]], 9); T.box(0xf6f1e2, .5, .91, .16, .3, .16, .2).turn(0xc23a2c, .32, .91, .24, [[.03, 0], [.03, .14], [.008, .18], [0, .2]], 9).turn(0xd9b32e, .24, .91, .24, [[.03, 0], [.03, .14], [.008, .18], [0, .2]], 9); }
  else { M.table(0, -.42, w, .72, .55, 0xffffff, cover); if (W === 'tools') { for (let k = 0, n = floor(w / .6); k < n; k++) T.put(k % 2 ? 'tools' : 'knives', -w / 2 + (k + .5) * w / n, .555, -.4, k * .1, { s: k % 2 ? .95 : 1.25 }); for (let k = 0; k < 4; k++) T.put('tools', -w * .36 + k * w * .24, .02, .62 + (k % 2) * .1, k * 1.4, { s: 1.05 }); M.junk(-.1, .42, w - .5, .3, i + 1, 0, 0xffffff, 3, ['scale', 'iron', 'helmet', 'canteen'], null); } else M.junk(0, .55, w, 1.05, i, 0, 0xffffff, 12).junk(0, -.42, w - .05, .66, i + 2, .55, 0, 8); M.crate(w / 2 + .12, 0, .2, 0x5cb377, .1).crate(w / 2 + .1, .3, .22, 0xe9bd3e, .25); M.card(W === 'tools' ? 'c12' : 'c10', w * .3, .64, -.2, .36, 0, .18); }
}
