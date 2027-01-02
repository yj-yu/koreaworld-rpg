// Main gates (문주) of the new estates of data/new-estate-walls.json -> public/data/estate-gates.json.
//   Where: a drive of the map (service road, class 5) that crosses the outline of the estate. Estates without one take residential
//   roads (class 4) that end inside. A street that runs through the estate is public and gets no gate. The gate stands up to 7 m
//   inside the outline, clear of the pavement of the bigger road. At most three per estate, 70 m apart, those near a main road first.
//   Size: lengths of single gates come from data/estate-gate-looks.json (press reports). All others are 추정, and every gate is
//   cut to the ground that is free of buildings and other roads.
//   Estates with "site": true are still being built and get none.
//   node scripts/add-estate-gates.mjs [--check] [--list]
import { readFileSync, writeFileSync } from 'node:fs';
import { decodeChunk, CHUNK_SIZE } from '../src/chunk-format.js';

const read = path => readFileSync(new URL('../' + path, import.meta.url));
const json = path => JSON.parse(read(path));
const TARGET = 'public/data/estate-gates.json', { hypot, max, min, floor, round } = Math;
const chunks = json('public/chunks/manifest.json').chunks, regional = json('scripts/lib/regional-new-estates.json').add;
const { estates } = json('data/new-estate-walls.json'), looks = json('data/estate-gate-looks.json').gates;
const tiles = new Map();
const tile = key => {
  if (!tiles.has(key)) {
    const c = chunks[key] ? decodeChunk(read('public/chunks/' + chunks[key].file)) : { roads: [], buildings: [] };
    tiles.set(key, { roads: c.roads, buildings: [...c.buildings.map(b => b.pts), ...(regional[key] || []).map(b => b[3])] });
  }
  return tiles.get(key);
};
const around = (x, z, r, what) => {
  const out = new Set(), t = v => floor(v / CHUNK_SIZE);
  for (let tx = t(x - r); tx <= t(x + r); tx++) for (let tz = t(z - r); tz <= t(z + r); tz++) for (const it of tile(tx + ',' + tz)[what]) out.add(it);
  return [...out];
};
const inside = (x, z, P) => {
  let hit = false;
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2)
    if (P[i + 1] > z !== P[j + 1] > z && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) hit = !hit;
  return hit;
};
const toSegment = (x, z, ax, az, bx, bz) => {
  const dx = bx - ax, dz = bz - az, t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return hypot(ax + dx * t - x, az + dz * t - z);
};
const toRoad = (x, z, r) => {
  let d = Infinity;
  for (let i = 0; i + 3 < r.pts.length; i += 2) d = min(d, toSegment(x, z, r.pts[i], r.pts[i + 1], r.pts[i + 2], r.pts[i + 3]));
  return d - r.w / 2;
};
// Every place where a road of class 4 or 5 crosses the outline: [road, x, z, direction into the estate]
function crossings(P) {
  const out = [];
  for (let i = 0; i < P.length; i += 2) {
    const j = (i + 2) % P.length, ax = P[i], az = P[i + 1], ex = P[j] - ax, ez = P[j + 1] - az, L = hypot(ex, ez);
    if (L < 1) continue;
    for (const r of around(ax + ex / 2, az + ez / 2, L / 2 + 20, 'roads')) {
      if (r.c < 4 || r.c > 5 || r.flags & 1) continue;
      for (let q = 0; q + 3 < r.pts.length; q += 2) {
        const cx = r.pts[q], cz = r.pts[q + 1], dx = r.pts[q + 2] - cx, dz = r.pts[q + 3] - cz, D = ex * dz - ez * dx, l = hypot(dx, dz);
        if (Math.abs(D) < L * l * .5) continue;
        const t = ((cx - ax) * dz - (cz - az) * dx) / D, u = ((cx - ax) * ez - (cz - az) * ex) / D;
        if (t < 0 || t > 1 || u < 0 || u > 1) continue;
        const x = ax + ex * t, z = az + ez * t, s = inside(x + dx / l * 2, z + dz / l * 2, P) ? 1 : -1;
        if ([8, 20, 35].every(d => inside(x + dx / l * s * d, z + dz / l * s * d, P))) out.push({ r, x, z, ux: dx / l * s, uz: dz / l * s });
      }
    }
  }
  return out;
}
// Does the street of a crossing leave the estate again somewhere else, over roads of its own class?
function runsThrough(c, all, P) {
  const seen = new Set([c.r]), todo = [c.r];
  while (todo.length) {
    const a = todo.pop();
    if (all.some(o => o.r === a && hypot(o.x - c.x, o.z - c.z) > 25)) return true;
    for (const [x, z] of [a.pts.slice(0, 2), a.pts.slice(-2)]) {
      if (!inside(x, z, P)) continue;
      for (const b of around(x, z, 5, 'roads')) if (b.c <= 4 && !seen.has(b) && toRoad(x, z, b) + b.w / 2 < 2) { seen.add(b); todo.push(b); }
    }
  }
  return false;
}
// Free ground beside the drive, in metres from its middle
function room(g, side, want) {
  const half = g.w / 2 + 1.2, vx = g.uz * side, vz = -g.ux * side, roads = around(g.x, g.z, want + 10, 'roads').filter(r => r.c <= 6 && r !== g.r);
  const lots = around(g.x, g.z, want + 60, 'buildings');
  let free = 0;
  for (let d = half - 1; d <= want; d += .5) {
    for (const e of [-2.2, 0, 2.2]) {
      const x = g.x + vx * d + g.ux * e, z = g.z + vz * d + g.uz * e;
      if (roads.some(r => toRoad(x, z, r) < .6) || d > half && toRoad(x, z, g.r) < .6) return free;
      if (lots.some(P => { for (let i = 0; i < P.length; i += 2) { const j = (i + 2) % P.length; if (toSegment(x, z, P[i], P[i + 1], P[j], P[j + 1]) < 1) return true; } return inside(x, z, P); })) return free;
    }
    free = d;
  }
  return free;
}
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const taken = [], rows = [], put = v => round(v * 10) / 10;
for (const { n, wall, dark, areas, site } of estates) {
  if (site) continue; // still being built: no gate yet
  let found = [];
  for (const P of areas) {
    const all = crossings(P), drives = all.filter(c => c.r.c === 5), list = drives.length ? drives : all.filter(c => c.r.w >= 5 && !runsThrough(c, all, P));
    for (const c of list) {
      const others = around(c.x, c.z, 90, 'roads').filter(r => r !== c.r && !(r.flags & 1));
      const edge = min(99, ...others.filter(r => r.c <= 4).map(r => toRoad(c.x, c.z, r))), main = min(90, ...others.filter(r => r.c <= 3).map(r => toRoad(c.x, c.z, r)));
      const back = max(3, min(7, 7 - edge));
      found.push({ r: c.r, x: c.x + c.ux * back, z: c.z + c.uz * back, ux: c.ux, uz: c.uz, w: min(9, max(5.2, c.r.w)), main });
    }
  }
  found.sort((a, b) => a.main - b.main || a.x - b.x);
  const name = n.replace(/\s*아파트$/, '').replace(/아파트 (?=\d단지)/, ' ').trim(), look = looks[name] || {}, h = hash(name), at = [];
  if (look.ground) continue; // its gates were read from the air and stand in the ground plan, public/nature/imun-shapes.js
  for (const g of found) {
    if (at.length === 3 || taken.some(([x, z]) => hypot(x - g.x, z - g.z) < 70)) continue;
    // the first gate is the main one, the others are plainer
    const full = at.length ? 15 : look.length || 22 + h % 5 * 3, half = full / 2;
    let l = room(g, -1, full), r = room(g, 1, full);
    const least = g.w / 2 + 1.7;
    if (l < least || r < least) continue;
    // both sides alike where the ground allows it, what one side lacks goes to the other
    const L = min(l, max(half, full - r)), R = min(r, full - L);
    if (L < least || R < least) continue;
    taken.push([g.x, g.z]); at.push([put(g.x), put(g.z), round(Math.atan2(g.ux, g.uz) * 1000) / 1000, put(g.w), put(L), put(R), +(g.r.c === 4)]);
  }
  if (at.length) rows.push({ n: name, wall, dark, look: look.look || ['roof', 'frame', 'roof'][h % 3], at });
}
const text = '{"source":"Outlines and drives: © OpenStreetMap contributors (ODbL). Lengths of single gates: data/estate-gate-looks.json. Shape, height and all other lengths are 추정 (estimated).",\n"at":"x, z, direction into the estate, width of the drive, reach to the left and right of its middle (m), 1 = a street with traffic: arms stay up",\n"gates":[\n'
  + rows.map(r => JSON.stringify(r)).join(',\n') + '\n]}\n';
if (process.argv.includes('--check')) {
  if (read(TARGET).toString() !== text) { console.error('Run node scripts/add-estate-gates.mjs'); process.exit(1); }
} else writeFileSync(new URL('../' + TARGET, import.meta.url), text);
console.log(rows.length, 'estates,', rows.reduce((s, r) => s + r.at.length, 0), 'gates,', text.length, 'bytes');
if (process.argv.includes('--list')) for (const r of rows) console.log(r.n, r.look, r.at.map(a => a.slice(0, 2).map(round) + ' w' + a[3] + ' ' + a[4] + '+' + a[5]).join(' | '));
