#!/usr/bin/env node
// [BLDG-B] City hill park trail lines (public/props/hill-walks.json): npc.js walks them as promenade chains (public/npc/regional-crowd.js
//   promChains, HILL_WALKS) and public/props/promenades.js lights them (lamps only, kind 'hill': no rails or benches). ESTIMATED lines.
// Input: raw/osm/hill-walks-korea.json (scripts/fetch-osm-hill-walks.mjs, OSM ODbL foot paths and steps), the national road and
//   building tiles (scripts/lib/korea-cells.mjs cellOf). Gap why: the regional road data has few of a hill park's trails (Yudalsan:
//   none within 150 m of yd1), so its trails had no walkers and no lamps (gpu-a shots-1214-y).
// Lines: each OSM way (longest first) sampled every STEP m; a sample is dropped when it is outside the area circle, inside a building,
//   1 m or less from a carriageway (class <= 5, bridges aside), or within DUP m of a sample already taken (overlapping ways); the
//   line is cut there. Runs of MINLEN m or more are kept, simplified at SIMP m. water: +1 for every line (props on the right of the way, the lane offsets of
//   promChains are about the line). Lamp and walker spots: the rules of promenades.js and npc.js at run time.
//   node scripts/bake-hill-walks.mjs [--check] [--set village|river]   (skipped without the raw file)
// [BLDG-B] --set river: raw/osm/river-walks-korea.json -> public/props/river-walks.json, a city river walk (Soyang, Chuncheon): the
//   hill rules (cut at buildings and carriageways; carriageways of class 3 or lower only: the national tiles carry the riverside
//   cycleway itself as a class 4 road), ids river-*; npc.js walks them as promenade chains, promenades.js lights them.
// [BLDG-B] --set village: raw/osm/village-walks-korea.json -> public/props/village-walks.json, the lanes of a folk village (Hahoe).
//   The lanes are the walks there (the village has no pavements, so npc.js made no chains on them), so samples are not cut at
//   carriageways; ids village-*, plain: 1 (npc.js walks them as plain chains, with the VISIT_SITES floor; no promenade lamps).
// [BLDG-B] --set park: raw/osm/park-walks-korea.json -> public/props/park-walks.json, the walks of a city garden park (Taehwagang National
//   Garden, Ulsan; gpu-a shots-1215-h): samples inside the park's OSM outline (not the circle), cut at buildings and at through roads
//   only (class <= 2: the national tiles carry the garden's own lanes as class 3 and 4 roads, which public/traffic-ext/car-free.js
//   closes to cars inside the outline); ids park-*, promenade chains in npc.js. The file also carries areas [{ id, rings: [[x0, z0,
//   ...]], keep: 2 }]: the outline in world metres (0.1 m) for car-free.js (edges of class above keep) and props/open-lamps.js (park lamps)
import fs from 'node:fs';
import path from 'node:path';
import { xz, cellOf, inPoly, segD } from './lib/korea-cells.mjs';

const SET = process.argv.includes('--set') ? process.argv[process.argv.indexOf('--set') + 1] : '', VIL = SET === 'village', RIV = SET === 'river', PRK = SET === 'park', NAME = VIL ? 'village-walks' : RIV ? 'river-walks' : PRK ? 'park-walks' : 'hill-walks';
const ROOT = path.resolve(import.meta.dirname, '..'), RAW = path.join(ROOT, `raw/osm/${NAME}-korea.json`), OUT = path.join(ROOT, `public/props/${NAME}.json`), CHECK = process.argv.includes('--check');
if (!fs.existsSync(RAW)) { console.log(`[hill-walks] no raw/osm/${NAME}-korea.json (skipped)`); process.exit(0); }
const J = JSON.parse(fs.readFileSync(RAW, 'utf8'));
const STEP = 4, DUP = 3, MINLEN = 20, r1 = v => Math.round(v * 10) / 10;
const cells = new Map(), cellAt = (x, z) => { const tx = Math.floor(x / 500), tz = Math.floor(z / 500), k = tx + ',' + tz; if (!cells.has(k)) cells.set(k, cellOf(tx, tz)); return cells.get(k); };
const blocked = (x, z) => {
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
    const c = cellAt(x + a * 40, z + b * 40);
    if (c.b.some(P => inPoly(x, z, P))) return true;
    if (!VIL) for (const [hw, Q, rc, br] of c.r) if (rc <= (PRK ? 2 : RIV ? 3 : 5) && !br) for (let i = 0; i + 3 < Q.length; i += 2) if (segD(x, z, Q[i], Q[i + 1], Q[i + 2], Q[i + 3]) < hw + 1) return true;
  }
  return false;
};
// Douglas-Peucker at SIMP m (the samples of a straight stretch collapse to its ends)
const SIMP = 0.5, simp = P => { if (P.length < 3) return P; const keep = new Uint8Array(P.length); keep[0] = keep[P.length - 1] = 1; const st = [[0, P.length - 1]];
  while (st.length) { const [i, j] = st.pop(); let m = -1, d = SIMP; for (let k = i + 1; k < j; k++) { const v = segD(P[k][0], P[k][1], P[i][0], P[i][1], P[j][0], P[j][1]); if (v > d) { d = v; m = k; } } if (m > 0) { keep[m] = 1; st.push([i, m], [m, j]); } }
  return P.filter((p, i) => keep[i]); };
const len = g => g.slice(1).reduce((a, q, i) => a + Math.hypot(q[0] - g[i][0], q[1] - g[i][1]), 0);
const walks = [], st = {}, areas = [], KEEP = 2;
for (const [id, la, lo, rad] of J.areas) {
  // park: the outline rings in world metres; a sample counts inside one of them
  const rings = PRK ? (J.outlines?.[id] || []).map(g => g.map(([o, a]) => xz(o, a))) : null;
  if (PRK) areas.push({ id, rings: rings.map(g => g.flatMap(([x, z]) => [r1(x), r1(z)])), keep: KEEP });
  const flats = rings?.map(g => g.flat()), inArea = (x, z) => (flats ? flats.some(g => inPoly(x, z, g)) : Math.hypot(x - cx, z - cz) <= rad);
  const [cx, cz] = xz(lo, la), taken = new Map(), tk = (x, z) => Math.floor(x / 8) + ',' + Math.floor(z / 8);
  const near = (x, z) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const [px, pz] of taken.get((Math.floor(x / 8) + a) + ',' + (Math.floor(z / 8) + b)) || []) if (Math.hypot(px - x, pz - z) < DUP) return true; return false; };
  const ways = J.walks.map(w => ({ ...w, P: w.g.map(([o, a]) => xz(o, a)) })).sort((p, q) => len(q.P) - len(p.P) || (p.id < q.id ? -1 : 1));
  const paths = [], s0 = { ways: ways.length, cut: 0 };
  for (const w of ways) {
    let run = [];
    const flush = () => { if (run.length >= 2 && len(run) >= MINLEN) paths.push(simp(run).flatMap(([x, z]) => [r1(x), r1(z)])); run = []; };
    const smp = [];
    for (let i = 1; i < w.P.length; i++) {
      const [ax, az] = w.P[i - 1], [bx, bz] = w.P[i], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / STEP));
      for (let k = i === 1 ? 0 : 1; k <= n; k++) smp.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n]);
    }
    const ok = smp.map(([x, z]) => inArea(x, z) && !blocked(x, z) && !near(x, z));
    smp.forEach((p, i) => { if (ok[i]) run.push(p); else { s0.cut++; flush(); } });
    flush();
    for (const [x, z] of smp.filter((p, i) => ok[i])) { const k = tk(x, z); (taken.get(k) || taken.set(k, []).get(k)).push([x, z]); }
  }
  walks.push(VIL ? { id: 'village-' + id, paths, water: paths.map(() => 1), plain: 1 } : { id: (RIV ? 'river-' : PRK ? 'park-' : 'hill-') + id, paths, water: paths.map(() => 1) });
  st[id] = { ...s0, lines: paths.length, m: Math.round(paths.reduce((a, p) => { let l = 0; for (let i = 2; i + 1 < p.length; i += 2) l += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); return a + l; }, 0)) };
}
const out = JSON.stringify({ version: 1, estimated: true, source: 'OpenStreetMap contributors (ODbL), ' + (J.timestamp || ''), walks, ...(PRK ? { areas } : {}) });
console.log('[' + NAME + ']', JSON.stringify(st));
if (CHECK) { const cur = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : ''; if (cur !== out) { console.log(`[${NAME}] ${NAME}.json differs from the bake`); process.exit(1); } console.log(`[${NAME}] check ok`); }
else { fs.writeFileSync(OUT, out); console.log(`[${NAME}] ->`, path.relative(ROOT, OUT), out.length, 'bytes'); }
