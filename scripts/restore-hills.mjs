#!/usr/bin/env node
/**
 * restore-hills.mjs, give shaved hills of Seoul their height back (data step, runtime JS 0 B).
 *
 * Problem: a step that took buildings out of the elevation data also cut real hills of about 20 to 95 m. What was left is flat, with
 *   sheer pillars where the source passes 95 or 105 m: Haneul Park stood at 55 m instead of about 97 m.
 * Source: data/hills/<id>.json, a 10 m grid of AWS Terrain Tiles (terrarium zoom 14, mostly SRTM of February 2000, public domain) made with
 *   --fetch. top: a levelled hill top (outline inside its ring road, height). foot: the outline where the old ground is kept.
 *   Haneul Park was still being levelled in 2000 (the source has pits in it): inside the ring road the ground is an ESTIMATE, 96 m with a soft
 *   swell of a metre; the city calls it about 98 m above the sea. Slopes outside follow the source, smoothed.
 * New height = max(old, profile), and the profile where an old pillar stands more than 6 m above it. Water vertices stay. The data file keeps the
 *   shaved ground (was): only vertices that still have that height change, so a second run does nothing and later grading is left alone.
 * Roads on the slopes (not footways) get a bench: an even grade along the road, level across it, 6 m wider than the road on each side.
 * Writes: changed int16 heights in every tile file that holds the vertex (halo copies), and the same vertices of terrain_overview.bin.
 * Order: after fix-dem-seams, before the bakes. Then: node scripts/resnap-baked-ground.mjs --from=<rev before>.
 * Usage: node scripts/restore-hills.mjs [--check] | --fetch=<id>
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { decodeChunk } from '../src/chunk-decode.js';
const ROOT = path.resolve(import.meta.dirname, '..'), DIR = path.join(ROOT, 'public/chunks'), CHECK = process.argv.includes('--check'), FETCH = process.argv.find(a => a.startsWith('--fetch='))?.slice(8);
const { hypot, min, max, floor, round, sin, cos } = Math, clamp = v => max(0, min(1, v)), smooth = v => { v = clamp(v); return v * v * (3 - 2 * v); };
const HILLS = {
  haneul: {
    name: '하늘공원', box: [-8720, -680, -7600, 420], height: 96, swell: 1,
    top: [-8472, -218, -8330, -408, -8310, -414, -8285, -405, -8050, -247, -8013, -294, -7965, -195, -7912, -55, -8015, 80, -8042, 111, -8065, 108, -8245, -35, -8380, -135, -8462, -195],
    foot: [-8370, -632, -8460, -505, -8568, -365, -8640, -272, -8660, -165, -8570, -62, -8340, 112, -8160, 248, -8020, 352, -7900, 370, -7782, 200, -7640, -10, -7722, -210, -7842, -378, -7942, -464, -8050, -522, -8140, -582, -8280, -655],
  },
  // hills given by a middle and a radius: the lifted ground is the piece joined to the middle where the source stands well above the game
  // cut: houses get terraces and slopes beside roads are cut back (second batch)
  // low: from how many metres of gap on the ground is lifted, LOW when left out
  // off: circles x, z, radius round apartment towers, offices and schools at the foot, which the source lifts as if they were ground: left alone
  ujangsan: { name: '우장산', at: [-11793, 1484, 620] },
  baebongsan: { name: '배봉산', at: [7612, -1686, 360] },
  godeoksan: { name: '고덕산', at: [14976, 245, 620] },
  maebongsan: { name: '도곡 매봉산', at: [5886, 8456, 520] },
  yongwangsan: { name: '용왕산', at: [-9010, 2664, 480] },
  eungbongsan: { name: '응봉산', at: [4528, 2026, 340] },
  umyeonsan: { name: '우면산 동쪽 자락', at: [4708, 9651, 560] },
  onsu: { name: '온수동 산자락', at: [-14158, 7616, 640] },
  hangdong: { name: '항동 산자락', at: [-14157, 10352, 520] },
  // second batch. Names of the tops from Overture peaks and parks (OpenStreetMap); without a mapped name, the place
  seodal: { name: '서달산 북동 능선 (갯말산, 국립서울현충원)', at: [-150, 7750, 740], cut: 1, off: [272, 7640, 90, -45, 7990, 55, -58, 7874, 20, 237, 7309, 30, 205, 7780, 50, 90, 8080, 70, -240, 8230, 90, -270, 8110, 45] },
  segok: { name: '세곡공원 언덕 (대모산 남동 자락)', at: [10480, 10690, 480], cut: 1 },
  chihyeonsan: { name: '치현산 (행주산)', at: [-14230, -1650, 420], cut: 1, off: [-14099, -1788, 15] },
  gaehwasan: { name: '개화산 북쪽 자락', at: [-15320, -2400, 330], cut: 1 },
  ilwon: { name: '일원동 북쪽 언덕', at: [10000, 8760, 560], cut: 1 },
  sangam: { name: '상암 매봉산 (망봉산)', at: [-7430, -680, 320], cut: 1, off: [-7560, -910, 70, -7675, -790, 40, -7470, -930, 75, -7370, -900, 50, -7280, -870, 50] },
  seoripul: { name: '서리풀공원 서리골', at: [2660, 7690, 330], cut: 1, off: [2720, 7915, 40] },
  choansan: { name: '동초안산', at: [6770, -7600, 360], cut: 1 },
  iljasan: { name: '일자산 남쪽 능선', at: [15080, 4700, 600], cut: 1 },
  suseo: { name: '대모산 북동 능선 (수서동)', at: [10760, 9250, 420], cut: 1 },
  dream: { name: '오패산 북쪽 자락 (북서울꿈의숲 전망대)', at: [5370, -5990, 300], cut: 1 },
  naksan: { name: '낙산', at: [2620, -1500, 340], low: 2, off: [2235, -2450, 90], ridge: [2420, -2270, 2500, -2170, 2530, -2010, 2570, -1850, 2600, -1700, 2700, -1560, 2680, -1400, 2685, -1200, 2700, -1000, 2710, -880], cut: 1, keep: [2530, -1560, 2610, -1150, 2710, -1280, 2730, -1260, 2690, -640, 2710, -620] },
};
for (const q of Object.values(HILLS)) if (q.at) { const [x, z, m] = q.at, f = v => floor(v / 10) * 10, X = q.ridge?.filter((_, i) => !(i % 2)) ?? [x], Z = q.ridge?.filter((_, i) => i % 2) ?? [z]; q.box = [f(min(...X) - m) - 40, f(min(...Z) - m) - 40, f(max(...X) + m) + 40, f(max(...Z) + m) + 40]; }
const segD = (x, z, a, b, c, d) => { const u = c - a, v = d - b, L = u * u + v * v || 1, t = clamp(((x - a) * u + (z - b) * v) / L); return hypot(a + u * t - x, b + v * t - z); };
/** metres to the middle of a hill, or to its crest line */
const reach = ({ at, ridge: R }, x, z) => { if (!R) return hypot(x - at[0], z - at[1]); let m = 1e9; for (let i = 2; i < R.length; i += 2) m = min(m, segD(x, z, R[i - 2], R[i - 1], R[i], R[i + 1])); return m; };
/** metres to the outline P, below 0 inside */
export const outline = (x, z, P) => { let m = 1e9, c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) { m = min(m, segD(x, z, P[j], P[j + 1], P[i], P[i + 1])); if ((P[i + 1] > z) !== (P[j + 1] > z) && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c; } return c ? -m : m; };

if (FETCH) { // the source grid; png decoding by Pillow, which the terrain scripts use already
  const q = HILLS[FETCH], O = JSON.parse(fs.readFileSync(path.join(DIR, 'manifest.json'))).origin;
  const py = `import json,math,urllib.request,io,sys
from PIL import Image
O=json.loads(sys.argv[1]);b=json.loads(sys.argv[2]);T={}
def px(x,z):
    lat=O['lat']-z/O['kz'];lon=O['lon']+x/O['kx'];n=2**14*256;return (lon+180)/360*n,(1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*n
def g(u,v):
    k=(u//256,v//256)
    if k not in T: T[k]=Image.open(io.BytesIO(urllib.request.urlopen('https://s3.amazonaws.com/elevation-tiles-prod/terrarium/14/%d/%d.png'%k).read())).convert('RGB').load()
    r,s,t=T[k][u%256,v%256];return r*256+s+t/256-32768
def h(x,z):
    u,v=px(x,z);u-=.5;v-=.5;i=math.floor(u);j=math.floor(v);a=u-i;c=v-j
    return (g(i,j)*(1-a)+g(i+1,j)*a)*(1-c)+(g(i,j+1)*(1-a)+g(i+1,j+1)*a)*c
print(json.dumps([round(h(x,z)*10) for z in range(b[1],b[3]+1,10) for x in range(b[0],b[2]+1,10)]))`;
  const h = JSON.parse(execFileSync('python3', ['-c', py, JSON.stringify(O), JSON.stringify(q.box)], { maxBuffer: 1e8 }));
  const T = new Map(), was = (x, z) => { const a = floor(x / 1000), c = floor(z / 1000), k = a + '_' + c; if (!T.has(k)) T.set(k, fs.readFileSync(path.join(DIR, `height_${k}.bin`))); const b = T.get(k), m = b.readUInt16LE(12), e = b.readUInt16LE(14); return b.readInt16LE(16 + ((((z - c * 1000) / 10 + e) * m) + (x - a * 1000) / 10 + e) * 2); }, w = []; for (let z = q.box[1]; z <= q.box[3]; z += 10) for (let x = q.box[0]; x <= q.box[2]; x += 10) w.push(was(x, z));
  fs.mkdirSync(path.join(ROOT, 'data/hills'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, `data/hills/${FETCH}.json`), JSON.stringify({ source: 'AWS Terrain Tiles, terrarium zoom 14 (SRTM, public domain), decimetres on the 10 m grid of the game', box: q.box, h, was: w }));
  console.log(FETCH, h.length, 'heights'); process.exit(0);
}
// metres: tree tops and houses lift the source by about this much, so a gap up to here is not a hill
const LOW = 4;
/** keep: boxes x0, z0, x1, z1 where houses or paths changed after the hill was laid (scripts/naksan/): the ground stays as it was merged */
const kept = ({ keep: K = [] }, x, z) => { for (let i = 0; i < K.length; i += 4) if (x >= K[i] && x <= K[i + 2] && z >= K[i + 1] && z <= K[i + 3]) return true; return false; };
const clear = ({ off = [] }, x, z) => { let k = 1; for (let i = 0; i < off.length; i += 3) k *= smooth((hypot(x - off[i], z - off[i + 1]) - off[i + 2]) / 60); return k; };
/** the profile of a hill: (x, z, old height in m) -> new height in m */
export function profile(q, d) {
  const [x0, z0, x1] = d.box, nx = (x1 - x0) / 10 + 1, nz = d.h.length / nx, at = (i, j) => d.h[max(0, min(nz - 1, j)) * nx + max(0, min(nx - 1, i))] / 10;
  const soft = (i, j) => { let s = 0, n = 0; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const w = (3 - Math.abs(a)) * (3 - Math.abs(b)); s += at(i + a, j + b) * w; n += w; } return s / n; };
  if (q.at) return (x, z, old) => { const g = soft(round((x - x0) / 10), round((z - z0) / 10)) - old; return old + max(0, g) * smooth((g - (q.low ?? LOW)) / 11) * smooth((q.at[2] - reach(q, x, z)) / 90) * clear(q, x, z); };
  return (x, z, old) => {
    const f = outline(x, z, q.foot); if (f >= 0) return old;
    const t = outline(x, z, q.top), src = soft(round((x - x0) / 10), round((z - z0) / 10)), up = q.height + (t < 0 ? q.swell * smooth(-t / 90) + .5 * sin(x * .021) * cos(z * .017) * smooth(-t / 60) : 0);
    // a flat road's width round the top, then over to the slope of the source; the fall is at most 1 in 1.4
    const slope = max(src, q.height - max(0, t - 9) * .72), side = t < 0 ? up : t < 9 ? q.height : min(q.height, up + (min(slope, q.height) - up) * smooth((t - 9) / 45));
    return old + (side - old) * smooth(-f / 45);
  };
}
/** the lifted ground joined to the middle of a hill: metres to its edge, below 0 inside; every other lift in G is taken back */
function piece(G, was, w, q, B) {
  const n = G.length, on = new Uint8Array(n), up = k => G[k] - was[k] / 10 > .3, S = []; for (let k = 0; k < n; k++) if (up(k) && reach(q, B[0] + k % w * 10, B[1] + floor(k / w) * 10) < 150) { on[k] = 1; S.push(k); }
  while (S.length) { const k = S.pop(); for (const o of [1, -1, w, -w]) { const m = k + o; if (m >= 0 && m < n && !on[m] && up(m)) { on[m] = 1; S.push(m); } } }
  const D = Float64Array.from(on, v => v ? 1e6 : 0); for (let k = 0; k < n; k++) if (!on[k]) G[k] = was[k] / 10;
  for (let t = 0; t < 2; t++) { const e = t ? -1 : 1; for (let i = 0; i < n; i++) { const k = t ? n - 1 - i : i; for (const [o, l] of [[-e, 10], [-w * e, 10], [(-w - 1) * e, 14.14], [(-w + 1) * e, 14.14]]) if (k + o >= 0 && k + o < n) D[k] = min(D[k], D[k + o] + l); } }
  return D.map(v => v ? -v : 1);
}
/** benches: (x, z, h) -> h with the roads of the hill cut into it. ground(x, z) = height before that in m */
function benches(q, ground, foot) {
  const [bx0, bz0, bx1, bz1] = q.box, N = new Map(), S = []; const node = (x, z) => { const k = round(x * 2) + ',' + round(z * 2); if (!N.has(k)) { const f = foot(x, z), h = ground(x, z); N.set(k, { x, z, h0: h, h, near: [], fix: q.at ? f > -5 : f > -25 || outline(x, z, q.top) < 7 }); } return N.get(k); };
  for (let a = floor(bx0 / 500) - 1; a <= floor(bx1 / 500) + 1; a++) for (let c = floor(bz0 / 500) - 1; c <= floor(bz1 / 500) + 1; c++) {
    const F = path.join(DIR, `c_${a}_${c}.bin`); if (!fs.existsSync(F)) continue;
    for (const { c: kind, w, pts: p, flags } of decodeChunk(new Uint8Array(fs.readFileSync(F)).buffer).roads) { if (kind === 7 || flags & 1) continue;
      for (let i = 2; i < p.length; i += 2) { const l = hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]), m = max(1, round(l / 8)); let A = node(p[i - 2], p[i - 1]);
        for (let k = 1; k <= m; k++) { const B = node(p[i - 2] + (p[i] - p[i - 2]) * k / m, p[i - 1] + (p[i + 1] - p[i - 1]) * k / m); if (A !== B && !(A.fix && B.fix)) { const d = hypot(A.x - B.x, A.z - B.z); A.near.push([B, d]); B.near.push([A, d]); S.push([A, B, w / 2]); } A = B; } } }
  }
  const L = [...N.values()].filter(n => !n.fix && n.near.length); // an elastic line: neighbours pull hard, the slope holds it lightly
  for (let t = 0; t < 3000; t++) for (const n of L) { let a = 0, b = 0; for (const [o, d] of n.near) { a += o.h / d; b += 1 / d; } const k = .005; n.h = (a + n.h0 * k * b) / (b + k * b); }
  let steep = 0; for (const [A, B] of S) steep = max(steep, Math.abs(A.h - B.h) / hypot(A.x - B.x, A.z - B.z)); console.log(`[restore-hills] ${S.length} road pieces benched, steepest ${steep.toFixed(2)}`);
  return (x, z, h) => { let s = 0, v = 0, best = 1e9; for (const [A, B, w] of S) { if (Math.abs(A.x - x) > 45 || Math.abs(A.z - z) > 45) continue; const u = B.x - A.x, y = B.z - A.z, t = clamp(((x - A.x) * u + (z - A.z) * y) / (u * u + y * y || 1)), d = max(0, hypot(A.x + u * t - x, A.z + y * t - z) - w); const k = 1 / (d + .5) ** 4; s += k; v += k * (A.h + (B.h - A.h) * t); best = min(best, d); } return best > 26 ? h : h + (v / s - h) * (1 - smooth((best - 7.5) / 18)); };
}
/** the grid points under each house: [those that may move, those that stay, as roads do]; off: 0 on a road, 1 away from it */
function terraces({ box: [x0, z0, x1, z1] }, w, h, edge, off) {
  const T = [];
  for (let a = floor(x0 / 500); a <= floor(x1 / 500); a++) for (let c = floor(z0 / 500); c <= floor(z1 / 500); c++) {
    const F = path.join(DIR, `c_${a}_${c}.bin`); if (!fs.existsSync(F)) continue;
    for (const { pts: p } of decodeChunk(new Uint8Array(fs.readFileSync(F)).buffer).buildings) {
      let ax = 1e9, az = 1e9, bx = -1e9, bz = -1e9; for (let i = 0; i < p.length; i += 2) { ax = min(ax, p[i]); bx = max(bx, p[i]); az = min(az, p[i + 1]); bz = max(bz, p[i + 1]); }
      const K = [], S = []; for (let j = max(0, floor((az - z0) / 10)); j <= min(h - 1, floor((bz - z0) / 10) + 1); j++) for (let i = max(0, floor((ax - x0) / 10)); i <= min(w - 1, floor((bx - x0) / 10) + 1); i++) if (outline(x0 + i * 10, z0 + j * 10, p) < 9) (edge[j * w + i] && off[j * w + i] > .4 ? K : S).push(j * w + i);
      if (K.length) T.push([K, S]);
    }
  }
  return T;
}
const files = fs.readdirSync(DIR).filter(f => /^height_-?\d+_-?\d+\.bin$/.test(f)); let total = 0;
const ovF = path.join(DIR, 'terrain_overview.bin'), ov = fs.readFileSync(ovF), oc = ov.readUInt16LE(6), ox = ov.readFloatLE(8), oz = ov.readFloatLE(12), on = ov.readUInt16LE(16), om = ov.readUInt16LE(18); let ovDirty = false;
for (const [id, q] of Object.entries(HILLS)) {
  const d = JSON.parse(fs.readFileSync(path.join(ROOT, `data/hills/${id}.json`))), P = profile(q, d), B = q.box, mark = new Map(), w = (B[2] - B[0]) / 10 + 1, hw = d.was.length / w;
  const base = (i, j) => { i = max(0, min(w - 1, i)); j = max(0, min(hw - 1, j)); const o = d.was[j * w + i] / 10, p = P(B[0] + i * 10, B[1] + j * 10, o); return p > o || o > p + 6 ? p : o; }, G = Float64Array.from(d.was, (_, k) => base(k % w, floor(k / w)));
  // earth slopes, not cliffs: nowhere steeper than 1 in 1.6. First the hill is cut back from the ground outside its foot, then the roads are laid, then what stands sheer beside a road is filled up
  const inside = q.at ? piece(G, d.was, w, q, B) : G.map((_, k) => outline(B[0] + k % w * 10, B[1] + floor(k / w) * 10, q.foot)), ROUND = [[1, 10], [-1, 10], [w, 10], [-w, 10], [w + 1, 14.14], [w - 1, 14.14], [-w + 1, 14.14], [-w - 1, 14.14]];
  for (let t = 0; t < 60; t++) for (let k = w + 1; k < G.length - w - 1; k++) if (inside[k] < 0) for (const [o, l] of ROUND) G[k] = max(min(G[k], G[k + o] + .62 * l), min(G[k], d.was[k] / 10));
  const ground = (x, z) => { const u = max(0, min(w - 1.001, (x - B[0]) / 10)), v = max(0, min(hw - 1.001, (z - B[1]) / 10)), i = floor(u), j = floor(v), a = u - i, c = v - j, o = j * w + i; return (G[o] * (1 - a) + G[o + 1] * a) * (1 - c) + (G[o + w] * (1 - a) + G[o + w + 1] * a) * c; }, bench = benches(q, ground, (x, z) => inside[max(0, min(hw - 1, round((z - B[1]) / 10))) * w + max(0, min(w - 1, round((x - B[0]) / 10)))]);
  const E = G.map((h, k) => inside[k] < 0 ? bench(B[0] + k % w * 10, B[1] + floor(k / w) * 10, h) : d.was[k] / 10);
  // the edge against high ground that was never shaved: cells beside the piece are filled too, up to the source
  const edge = inside.map((v, k) => v < (q.at ? 0 : -12) || !!q.at && d.h[k] > d.was[k] && [1, 2, 3].some(m => [m, -m, m * w, -m * w].some(o => inside[k + o] < 0)));
  for (let t = 0; t < 12; t++) { for (let k = w + 1; k < E.length - w - 1; k++) if (edge[k]) for (const [o, l] of ROUND) E[k] = max(E[k], q.at && inside[k] >= 0 ? min(d.h[k] / 10, E[k + o] - .62 * l) : E[k + o] - .62 * l); if (t % 4 === 3) for (let k = 0; k < E.length; k++) if (edge[k]) E[k] = bench(B[0] + k % w * 10, B[1] + floor(k / w) * 10, E[k]); }
  // second batch: houses stand on terraces, and the hill beside a bench or terrace is cut back too, never below the old ground (the first batch keeps what was merged)
  if (q.cut) for (let r = 0, off = E.map((_, k) => { const f = h => bench(B[0] + k % w * 10, B[1] + floor(k / w) * 10, h); return f(1) - f(0); }), T = terraces(q, w, hw, edge, off); r < 6; r++) {
    for (const [K, F] of T) { const M = F.length ? F : K; let v = 0; for (const k of M) v += E[k] / M.length; for (const k of K) E[k] = max(v, min(E[k], d.was[k] / 10)); }
    for (let t = 0; t < 40; t++) for (let i = w + 1; i < E.length - w - 1; i++) { const k = t % 2 ? E.length - 1 - i : i; if (edge[k]) for (const [o, l] of ROUND) E[k] = max(min(E[k], E[k + o] + .62 * l), min(E[k], d.was[k] / 10)); }
  }
  let n = 0, up = 0, down = 0;
  const put = (b, o, x, z, cover) => {
    if (kept(q, x, z)) return false;
    const k = x + ',' + z, was = d.was[(z - B[1]) / 10 * w + (x - B[0]) / 10]; if (cover === 3 || b.readInt16LE(o) !== was) return false;
    if (!mark.has(k)) { const v = round(E[(z - B[1]) / 10 * w + (x - B[0]) / 10] * 10); if (v !== was) { mark.set(k, v); n++; up = max(up, (v - was) / 10); down = max(down, (was - v) / 10); } }
    if (!mark.has(k)) return false; b.writeInt16LE(mark.get(k), o); return true;
  };
  for (const f of files) {
    const [, a, c] = /_(-?\d+)_(-?\d+)/.exec(f).map(Number); if (a * 1000 > B[2] + 30 || a * 1000 + 1030 < B[0] || c * 1000 > B[3] + 30 || c * 1000 + 1030 < B[1]) continue;
    const F = path.join(DIR, f), b = fs.readFileSync(F), m = b.readUInt16LE(12), halo = b.readUInt16LE(14); let dirty = false;
    for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const x = a * 1000 + (i - halo) * 10, z = c * 1000 + (j - halo) * 10; if (x < B[0] || x > B[2] || z < B[1] || z > B[3]) continue; if (put(b, 16 + (j * m + i) * 2, x, z, b[16 + m * m * 2 + j * m + i])) dirty = true; }
    if (dirty && !CHECK) fs.writeFileSync(F, b);
  }
  for (let j = 0; j < om; j++) for (let i = 0; i < on; i++) { const v = mark.get(ox + i * oc + ',' + (oz + j * oc)), o = 20 + (j * on + i) * 2; if (v !== undefined && ov.readInt16LE(o) !== v) { ov.writeInt16LE(v, o); ovDirty = true; } }
  total += n; console.log(`[restore-hills] ${id} ${q.name}: ${n} vertices, up to ${up.toFixed(1)} m higher, ${down.toFixed(1)} m lower`);
}
if (CHECK) { if (total) { console.error('[restore-hills] --check: run node scripts/restore-hills.mjs'); process.exit(1); } } else if (ovDirty) fs.writeFileSync(ovF, ov);
