// Which overhead guide signs of ordinary Seoul streets hang from one post instead of a lattice portal.
//   Seoul's own guidance: advance signs mostly hang from one post on the right (편지식). Portals (문형식) are for expressways and are
//   limited on ordinary streets because they block the view. Boards are bright green with white letters.
//   (news.seoul.go.kr/traffic/archives/859)
//   In:  sign rows (kind 7) of public/chunks/bake_*.json, roads and their one-way flags of public/chunks/manifest.json (OpenStreetMap, ODbL)
//   Out: public/data/guide-masts.json, m = [x, z, sides, ...] in decimetres as in the rows. sides: bit 1 = traffic that sees the face +z
//        of the portal, bit 2 = the face -z. The post stands where the portal's leg on that traffic's right stood, so it is on the pavement.
//   Kept as portals: road class 0 (expressways and main national roads), signs without a road in line, posts that would stand in a road.
//   Usage: node scripts/build-guide-masts.mjs [--check]
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

const DIR = 'public/chunks/', OUT = 'public/data/guide-masts.json', LEG = 10.5;
const man = JSON.parse(readFileSync(DIR + 'manifest.json')), grid = new Map(), CELL = 100;
man.mapRoads.forEach((r, id) => {
  for (let i = 2; i + 3 < r.length; i += 2) {
    const s = { id, c: r[0], w: man.mapW?.[id] ?? r[1], one: man.mapOW?.[id] === '1', a: r[i], b: r[i + 1], x: r[i + 2] - r[i], z: r[i + 3] - r[i + 1] };
    s.L = Math.hypot(s.x, s.z);
    if (!s.L) continue;
    for (let u = Math.floor((Math.min(s.a, s.a + s.x) - 30) / CELL); u <= Math.floor((Math.max(s.a, s.a + s.x) + 30) / CELL); u++)
      for (let v = Math.floor((Math.min(s.b, s.b + s.z) - 30) / CELL); v <= Math.floor((Math.max(s.b, s.b + s.z) + 30) / CELL); v++) { const k = u + ',' + v; (grid.get(k) || grid.set(k, []).get(k)).push(s); }
  }
});
const near = (x, z) => grid.get(Math.floor(x / CELL) + ',' + Math.floor(z / CELL)) || [];
const inRoad = (x, z) => near(x, z).some(s => {
  const t = Math.max(0, Math.min(1, ((x - s.a) * s.x + (z - s.b) * s.z) / s.L / s.L));
  return Math.hypot(s.a + s.x * t - x, s.b + s.z * t - z) < s.w / 2;
});

/** Sides of a sign that get a post: 0 = keep the portal. */
export function sidesOf([, x, , z, yaw, sx = 1]) {
  const n = [Math.sin(yaw), Math.cos(yaw)], u = [Math.cos(yaw), -Math.sin(yaw)];
  let sides = 0, own = null;
  for (const s of near(x, z)) {
    const k = (s.x * n[0] + s.z * n[1]) / s.L;
    if (Math.abs(k) < .85) continue;
    // where the road passes under the beam
    const t = ((x - s.a) * n[0] + (z - s.b) * n[1]) / (s.x * n[0] + s.z * n[1]);
    if (t < 0 || t > 1) continue;
    const at = (s.a + s.x * t - x) * u[0] + (s.b + s.z * t - z) * u[1];
    if (Math.abs(at) > LEG * sx) continue;
    if (!own || Math.abs(at) < own[0]) own = [Math.abs(at), s.c];
    sides |= s.one ? (k < 0 ? 1 : 2) : 3;
  }
  if (!own || own[1] === 0) return 0;
  for (const [bit, f] of [[1, 1], [2, -1]]) if (sides & bit && inRoad(x + u[0] * LEG * sx * f, z + u[1] * LEG * sx * f)) return 0;
  return sides;
}

const m = [], seen = { portal: 0, one: 0, both: 0 };
for (const f of readdirSync(DIR).filter(f => /^bake_.*\.json$/.test(f)).sort()) for (const r of JSON.parse(readFileSync(DIR + f))) {
  if (r[0] !== 7) continue;
  const s = sidesOf(r);
  seen[s === 3 ? 'both' : s ? 'one' : 'portal']++;
  if (s) m.push(Math.round(r[1] * 10), Math.round(r[3] * 10), s);
}
const text = JSON.stringify({ src: 'scripts/build-guide-masts.mjs: sign rows and road lines (OpenStreetMap contributors, ODbL). Form by Seoul guidance, spots estimated', m }) + '\n';
if (process.argv.includes('--check')) {
  if (readFileSync(OUT, 'utf8') !== text) { console.error(OUT + ' is out of date: node scripts/build-guide-masts.mjs'); process.exit(1); }
} else writeFileSync(OUT, text);
console.log('[guide-masts]', JSON.stringify(seen), (text.length / 1024).toFixed(1) + ' KB');
