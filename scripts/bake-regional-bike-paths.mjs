#!/usr/bin/env node
// [BLDG-B] Riverside bike paths for regional cyclists (public/traffic-ext/cyclists.js): Taehwa river (Ulsan), Geumho river (Daegu),
// Gapcheon (Daejeon). The regional road tiles carry no cycleways, so the paths are ESTIMATED from ESA WorldCover 2021 water cells
// (public/korea/lc_*.bin, 40 m, CC BY 4.0, read only): from a seed near each river the centreline is traced through water both ways,
// re-centred between the banks at each 40 m step (water and herbaceous wetland count as river; land gaps up to 80 m are bridged),
// then each bank path is the centreline moved out to half the water width (smoothed) + 26 m
// (where the riverside parks and their bike paths run), kept only where that point is land. Real riverside paths exist on these
// rivers; their exact line is not in the repo.
//   node scripts/bake-regional-bike-paths.mjs          -> public/traffic-ext/bike-paths.json
//   node scripts/bake-regional-bike-paths.mjs --check  -> bake again and compare (deterministic)
//   node scripts/bake-regional-bike-paths.mjs --raw    -> the traced paths before the water fix, on a stdout line 'RAW <json>' (for the fix script)
// Water fix: scripts/bike-paths-water-fix.json (made by scripts/fix-bike-paths-water.mjs from the cover the runtime renders, which the
// 40 m WorldCover cells miss on narrow banks: gpu-a shots-1213-c 1, Taehwa riders over the water) replaces a river's traced paths when
// its sha1 of those traced paths matches; offline and deterministic, no terrain render here.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { attachCycleAccess } from './regional-amenities/cycle-access.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'public/traffic-ext/bike-paths.json');
const O = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')).origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
// seed (a point on the river), max traced length each way (m)
const RIVERS = [
  { id: 'taehwa', name: '태화강', city: '울산', seed: [35.5495, 129.3000], reach: 4500 },
  { id: 'geumho', name: '금호강', city: '대구', seed: [35.8890, 128.6250], reach: 4500 },
  { id: 'gapcheon', name: '갑천', city: '대전', seed: [36.3700, 127.3870], reach: 4000 },
];
const WATER = 13, WETLAND = 12, STEP = 40, BANK = 26, MIN_W = 24, MIN_PATH = 400;

const tiles = new Map();
function tile(gx, gz) {
  const k = gx + '_' + gz;
  if (!tiles.has(k)) {
    const f = path.join(ROOT, `public/korea/lc_${k}.bin`); let t = null;
    if (fs.existsSync(f)) { const u8 = zlib.inflateRawSync(fs.readFileSync(f)); if (u8.readUInt32LE(0) === 0x434c4b53) t = { n: u8[4] | u8[5] << 8, cell: u8[6] | u8[7] << 8, u8 }; }
    tiles.set(k, t);
  }
  return tiles.get(k);
}
const T0 = (() => { for (const f of fs.readdirSync(path.join(ROOT, 'public/korea'))) if (f.startsWith('lc_')) { const [gx, gz] = f.slice(3, -4).split('_').map(Number); const t = tile(gx, gz); if (t) return t; } })();
const SPAN = T0.n * T0.cell;
const cls = (x, z) => { const gx = Math.floor(x / SPAN), gz = Math.floor(z / SPAN), t = tile(gx, gz); if (!t) return false; const i = Math.floor((x - gx * SPAN) / t.cell), j = Math.floor((z - gz * SPAN) / t.cell); return t.u8[8 + j * t.n + i]; };
const water = (x, z) => { const c = cls(x, z); return c === WATER || c === WETLAND; }, open = (x, z) => cls(x, z) === WATER;
// water run from (x, z) along (dx, dz), up to lim m; gaps of land up to GAP m (sandbars, single odd 40 m cells) do not end it
const GAP = 80;
const run = (x, z, dx, dz, lim, st = 8) => { let d = 0, last = 0; while (d < lim && d - last <= GAP) { d += st; if (water(x + dx * d, z + dz * d)) last = d; } return last; };
const wet = (x, z) => water(x, z) || [[20, 0], [-20, 0], [0, 20], [0, -20]].filter(([a, b]) => water(x + a, z + b)).length >= 2;

function nearestWater(x, z) {
  for (let r = 0; r <= 1200; r += 20) for (let a = 0; a < 360; a += r ? Math.max(3, 600 / r) : 360) { const q = [x + Math.sin(a * Math.PI / 180) * r, z + Math.cos(a * Math.PI / 180) * r]; if (open(...q) && open(q[0] + 40, q[1]) + open(q[0] - 40, q[1]) + open(q[0], q[1] + 40) + open(q[0], q[1] - 40) >= 2) return q; }
  return null;
}
// centre between the banks across (dx, dz)
function recentre(x, z, dx, dz) {
  const px = -dz, pz = dx, L = run(x, z, px, pz, 700), R = run(x, z, -px, -pz, 700), s = (L - R) / 2;
  return { x: x + px * s, z: z + pz * s, w: L + R };
}
function trace(x, z, dx, dz, reach) {
  const out = []; let len = 0;
  while (len < reach) {
    // the heading (within 40 degrees of the last) with the longest water run ahead
    let best = null, bl = -1;
    for (let a = -40; a <= 40; a += 5) { const r = a * Math.PI / 180, ex = dx * Math.cos(r) - dz * Math.sin(r), ez = dx * Math.sin(r) + dz * Math.cos(r), l = run(x, z, ex, ez, 320) - Math.abs(a) * 0.5; if (l > bl) { bl = l; best = [ex, ez]; } }
    let c = bl >= STEP && recentre(x + best[0] * STEP, z + best[1] * STEP, best[0], best[1]);
    // a longer land gap (a wide bridge, a park on a filled bend): look up to 200 m ahead, within 30 degrees, for the river again
    if (!c || c.w < MIN_W || !wet(c.x, c.z)) {
      c = null;
      for (let d = 2 * STEP; d <= 200 && !c; d += STEP) for (const a of [0, -15, 15, -30, 30]) {
        const r = a * Math.PI / 180, ex = dx * Math.cos(r) - dz * Math.sin(r), ez = dx * Math.sin(r) + dz * Math.cos(r);
        if (!open(x + ex * d, z + ez * d)) continue;
        const q = recentre(x + ex * d, z + ez * d, ex, ez); if (q.w >= MIN_W && wet(q.x, q.z)) { c = q; break; }
      }
      if (!c) break;
    }
    const ndx = c.x - x, ndz = c.z - z, nl = Math.hypot(ndx, ndz) || 1;
    dx = ndx / nl; dz = ndz / nl; x = c.x; z = c.z; len += nl; out.push({ x, z, w: c.w, dx, dz });
  }
  return out;
}
const smooth = (P, k = 2) => P.map((p, i) => { let sx = 0, sz = 0, sw = 0, n = 0; for (let j = Math.max(0, i - k); j <= Math.min(P.length - 1, i + k); j++) { sx += P[j].x; sz += P[j].z; sw += P[j].w; n++; } return { x: sx / n, z: sz / n, w: sw / n }; });
const r1 = v => Math.round(v * 10) / 10;

const rivers = [], RAW = {};
const FIXF = path.join(ROOT, 'scripts/bike-paths-water-fix.json'), FIX = fs.existsSync(FIXF) ? JSON.parse(fs.readFileSync(FIXF, 'utf8')) : null;
for (const R of RIVERS) {
  const [sx, sz] = toXZ(...R.seed), s0 = nearestWater(sx, sz);
  if (!s0) { console.log(`[bike-paths] ${R.name}: no water within 1.2 km of the seed`); continue; }
  // river axis at the seed: the heading with the longest water run both ways
  let ax = null, al = -1;
  for (let a = 0; a < 180; a += 5) { const r = a * Math.PI / 180, dx = Math.sin(r), dz = Math.cos(r), l = run(s0[0], s0[1], dx, dz, 600) + run(s0[0], s0[1], -dx, -dz, 600); if (l > al) { al = l; ax = [dx, dz]; } }
  const c0 = recentre(s0[0], s0[1], ax[0], ax[1]);
  const back = trace(c0.x, c0.z, -ax[0], -ax[1], R.reach).reverse(), fwd = trace(c0.x, c0.z, ax[0], ax[1], R.reach);
  const C = smooth([...back, { x: c0.x, z: c0.z, w: c0.w }, ...fwd]), Ws = smooth(C, 5).map(p => p.w);
  const paths = [];
  for (const side of [1, -1]) {
    let cur = [], bad = 0;
    // a lone wet point is skipped; three in a row end the path. Kept paths are smoothed (2 points either side)
    const flush = () => {
      // after smoothing, a point on a wet cell moves out from the river (its bank normal) until dry, up to 48 m
      const P = [], N = []; for (let i = 0; i < cur.length; i += 4) { P.push({ x: cur[i], z: cur[i + 1], w: 0 }); N.push([cur[i + 2], cur[i + 3]]); }
      const Q = smooth(P, 2).map((p, i) => { let d = 0; while (d < 48 && water(p.x + N[i][0] * d, p.z + N[i][1] * d)) d += 8; return { x: p.x + N[i][0] * d, z: p.z + N[i][1] * d }; });
      const out = Q.flatMap(p => [r1(p.x), r1(p.z)]);
      let L = 0; for (let i = 2; i < out.length; i += 2) L += Math.hypot(out[i] - out[i - 2], out[i + 1] - out[i - 1]);
      if (L >= MIN_PATH && Q.filter(p => water(p.x, p.z)).length <= Q.length * 0.1) paths.push(out);
      cur = []; bad = 0;
    };
    for (let i = 0; i < C.length; i++) {
      const a = C[Math.max(0, i - 1)], b = C[Math.min(C.length - 1, i + 1)], dl = Math.hypot(b.x - a.x, b.z - a.z) || 1, px = -(b.z - a.z) / dl * side, pz = (b.x - a.x) / dl * side;
      const o = Ws[i] / 2 + BANK, x = C[i].x + px * o, z = C[i].z + pz * o;
      if (!water(x, z) && !water(x - px * 8, z - pz * 8)) { cur.push(x, z, px, pz); bad = 0; } else if (++bad >= 3) flush();
    }
    flush();
  }
  let cl = 0; for (let i = 1; i < C.length; i++) cl += Math.hypot(C[i].x - C[i - 1].x, C[i].z - C[i - 1].z);
  const pl = paths.reduce((s, p) => { for (let i = 2; i < p.length; i += 2) s += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); return s; }, 0);
  console.log(`[bike-paths] ${R.name} (${R.city}): seed ${Math.round(Math.hypot(s0[0] - sx, s0[1] - sz))} m from water, centreline ${(cl / 1000).toFixed(1)} km, mean width ${Math.round(C.reduce((s, p) => s + p.w, 0) / C.length)} m, ${paths.length} bank paths ${(pl / 1000).toFixed(1)} km`);
  if (process.argv.includes('--raw')) { RAW[R.id] = paths; continue; }
  const fx = FIX?.rivers?.[R.id], key = crypto.createHash('sha1').update(JSON.stringify(paths)).digest('hex');
  if (fx && fx.in === key) { console.log(`[bike-paths] ${R.name}: water fix applied (${fx.moved} points moved onto the bank)`); paths.length = 0; paths.push(...fx.paths); }
  else if (fx) console.log(`[bike-paths] ${R.name}: water fix is for other traced paths (sha1 ${fx.in.slice(0, 8)} != ${key.slice(0, 8)}), not applied: run scripts/fix-bike-paths-water.mjs`);
  rivers.push({ id: R.id, name: R.name, city: R.city, paths });
}
if (process.argv.includes('--raw')) { process.stdout.write('\nRAW ' + JSON.stringify(RAW) + '\n'); process.exit(0); }
attachCycleAccess(rivers, O);
const out = JSON.stringify({ version: 1, estimated: true, source: 'scripts/bake-regional-bike-paths.mjs: river centrelines traced through ESA WorldCover 2021 water cells (public/korea/lc_*.bin, CC BY 4.0), bank paths at half width + 18 m on land; estimated line, not surveyed', rivers }) + '\n';
if (process.argv.includes('--check')) {
  const same = fs.existsSync(OUT) && fs.readFileSync(OUT, 'utf8') === out;
  console.log(same ? '[bike-paths] check: same' : '[bike-paths] check: DIFFERENT'); process.exit(same ? 0 : 1);
}
fs.writeFileSync(OUT, out);
console.log(`[bike-paths] wrote ${OUT} (${out.length} B)`);
