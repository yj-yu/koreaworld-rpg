// Seoul speed limits per traffic map road (manifest.mapRoads) -> public/data/speed-limits.json
// Source: raw/overture/speed-limits.json (scripts/fetch-overture-speed-limits.py, Overture Maps / OpenStreetMap maxspeed, ODbL).
// Each map road is sampled every 10 m; a sample takes the limit of the nearest parallel OSM road within 9 m (wider for wide roads).
// When at least 30 % of samples match, the road gets the most common OSM limit (source 'o').
// Otherwise it gets an estimate (source 'e'): the limit of a matched road it continues straight through a joint,
// else Seoul "safe speed 5030" defaults (30 in school zones on local roads, 50 elsewhere).
// Output: { n, sig, v, s } where v holds one char per map road: limit / 10 in base 36 ('5' = 50 km/h, 'a' = 100), '0' = not a car road,
// s holds 'o' (OSM) or 'e' (estimated). sig fingerprints mapRoads so the game ignores a stale file.
// Usage: node scripts/build-speed-limits.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const CHECK = process.argv.includes('--check');
const man = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8'));
const src = JSON.parse(fs.readFileSync(path.join(ROOT, 'raw/overture/speed-limits.json'), 'utf8'));
const O = man.origin, px = (lon, lat) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];
const roads = man.mapRoads;

export const roadSig = rs => { let h = 2166136261; for (const r of rs) for (let i = 0; i < r.length; i += 7) h = Math.imul(h ^ Math.round(r[i] * 10), 16777619); return (h >>> 0).toString(36) + ':' + rs.length; };

// OSM segments projected, split into pieces with their limit at that fraction of the segment (between ranges)
const CELL = 30, grid = new Map(), segs = [];
const key = (i, j) => i * 100003 + j;
// match radius grows with the mapped road width (divided carriageways sit up to half a width off the OSM line)
const PAD = 18, rad = w => Math.min(PAD, Math.max(9, w / 2 + 5));
for (const s of src.segments) {
  const P = s.pts.map(([lo, la]) => px(lo, la));
  let L = 0; const cum = [0];
  for (let i = 1; i < P.length; i++) cum.push(L += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const limAt = f => { let v = 0; for (const [lim, btw, when] of s.lim) { if (when) continue; if (!btw || (f >= btw[0] && f <= btw[1])) v = lim; } return v; };
  for (let i = 1; i < P.length; i++) {
    const [ax, az] = P[i - 1], [bx, bz] = P[i], l = cum[i] - cum[i - 1];
    if (l < 0.5) continue;
    const v = limAt(L ? (cum[i - 1] + l / 2) / L : 0);
    if (!v) continue;
    const k = segs.push([ax, az, bx, bz, (bx - ax) / l, (bz - az) / l, v]) - 1;
    for (let gx = Math.floor((Math.min(ax, bx) - PAD) / CELL); gx <= Math.floor((Math.max(ax, bx) + PAD) / CELL); gx++)
      for (let gz = Math.floor((Math.min(az, bz) - PAD) / CELL); gz <= Math.floor((Math.max(az, bz) + PAD) / CELL); gz++) {
        const kk = key(gx, gz); let a = grid.get(kk); if (!a) grid.set(kk, a = []); a.push(k);
      }
  }
}

// school zones (Overture land_use school polygons already used by the road shader)
const sz = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/school-zones.json'), 'utf8'));
// each zone: [cx, cz, ux, uz, half length, half width] oriented box (same test as the road shader rdSZ)
const zones = sz.filter(z => Array.isArray(z) && z.length >= 6);
const nearSchool = (x, z) => zones.some(([cx, cz, ux, uz, hx, hz]) => { const dx = x - cx, dz = z - cz; return Math.abs(dx * ux + dz * uz) <= hx && Math.abs(-dx * uz + dz * ux) <= hz; });

const res = roads.map(r => {
  if (r[0] > 4 || r.length < 6) return null;
  const votes = new Map(); let n = 0, m = 0, sch = 0;
  for (let i = 2; i + 3 < r.length; i += 2) {
    const ax = r[i], az = r[i + 1], L = Math.hypot(r[i + 2] - ax, r[i + 3] - az);
    if (L < 1) continue;
    const ux = (r[i + 2] - ax) / L, uz = (r[i + 3] - az) / L;
    for (let s = Math.min(5, L / 2); s < L; s += 10) {
      const x = ax + ux * s, z = az + uz * s; n++;
      if (nearSchool(x, z)) sch++;
      let bd = rad(r[1]), v = 0;
      for (const k of grid.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) || []) {
        const [sx, sz2, ex, ez, dx, dz, lim] = segs[k];
        if (Math.abs(dx * ux + dz * uz) < 0.85) continue;
        const l2 = (ex - sx) ** 2 + (ez - sz2) ** 2, t = Math.max(0, Math.min(1, ((x - sx) * (ex - sx) + (z - sz2) * (ez - sz2)) / l2));
        const d = Math.hypot(sx + (ex - sx) * t - x, sz2 + (ez - sz2) * t - z);
        if (d < bd) { bd = d; v = lim; }
      }
      if (v) { m++; votes.set(v, (votes.get(v) || 0) + 1); }
    }
  }
  if (n && m >= n * 0.3) return { v: [...votes].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0][0], s: 'o', c: r[0], w: r[1] };
  return { v: 0, s: 'e', c: r[0], w: r[1], sch: n && sch >= n * 0.5 };
});

// estimate for unmatched roads: first continue a matched road through joints (same class, nearly straight, up to 6 hops),
// then the Seoul default (30 near schools on local roads, else 50: "safe speed 5030")
for (const q of res) if (q && q.s === 'o') q.v = Math.max(20, q.v);
const ek = (x, z) => Math.round(x / 4) * 100003 + Math.round(z / 4), ends = new Map();
const dirAt = (r, end) => { const n = r.length; const [ax, az, bx, bz] = end ? [r[n - 4], r[n - 3], r[n - 2], r[n - 1]] : [r[2], r[3], r[4], r[5]]; const l = Math.hypot(bx - ax, bz - az) || 1; return [(bx - ax) / l, (bz - az) / l]; };
roads.forEach((r, i) => { if (!res[i]) return; for (const e of [0, 1]) { const k = e ? ek(r[r.length - 2], r[r.length - 1]) : ek(r[2], r[3]); let a = ends.get(k); if (!a) ends.set(k, a = []); a.push([i, e]); } });
const med = a => { const t = [...a].sort((p, q) => p - q); return t.length ? t[t.length >> 1] : 0; };
for (let round = 0; round < 6; round++) {
  const next = [];
  roads.forEach((r, i) => {
    const q = res[i]; if (!q || q.s !== 'e' || q.v) return;
    const got = [];
    for (const e of [0, 1]) {
      const k = e ? ek(r[r.length - 2], r[r.length - 1]) : ek(r[2], r[3]), [ux, uz] = dirAt(r, e);
      for (const [j, ej] of ends.get(k) || []) {
        const o = res[j]; if (j === i || !o || !o.v || o.c !== q.c) continue;
        const [vx, vz] = dirAt(roads[j], ej), cs = ux * vx + uz * vz;
        if ((e === ej ? -cs : cs) > 0.9) got.push(o.v);
      }
    }
    // expressway class: ramps (lower OSM limits) join the main line at shallow angles, so take the higher value there
    if (got.length) next.push([q, q.c === 0 ? Math.max(...got) : med(got)]);
  });
  if (!next.length) break;
  for (const [q, v] of next) { q.v = v; q.via = 1; }
}
for (const q of res) if (q && q.s === 'e' && !q.v) q.v = q.sch && q.c >= 2 ? 30 : 50;
const byCls = c => res.filter(q => q && q.s === 'o' && q.c === c).map(q => q.v);
const wide0 = res.filter(q => q && q.via).length;

const enc = v => Math.round(v / 10).toString(36);
const out = { n: roads.length, sig: roadSig(roads), v: res.map(q => (q ? enc(q.v) : '0')).join(''), s: res.map(q => (q ? q.s : '-')).join('') };
const f = path.join(ROOT, 'public/data/speed-limits.json');
const stat = c => { const o = res.filter(q => q && q.c === c), h = {}; for (const q of o) h[q.v + q.s] = (h[q.v + q.s] || 0) + 1; return `c${c} ${o.length}: ` + Object.entries(h).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => k + '=' + v).join(' '); };
console.log(`[speed-limits] ${segs.length} OSM pieces with limits, ${res.filter(q => q?.s === 'o').length} of ${res.filter(Boolean).length} map roads matched; ${wide0} continued through joints`);
for (const c of [0, 1, 2]) console.log('  ' + stat(c), '| OSM median', med(byCls(c)));
if (CHECK) { const cur = fs.existsSync(f) && fs.readFileSync(f, 'utf8'); console.log(cur === JSON.stringify(out) ? '[speed-limits] up to date' : '[speed-limits] DIFFERS'); process.exit(cur === JSON.stringify(out) ? 0 : 1); }
fs.writeFileSync(f, JSON.stringify(out));
console.log('[speed-limits] wrote', f, fs.statSync(f).size, 'bytes');
