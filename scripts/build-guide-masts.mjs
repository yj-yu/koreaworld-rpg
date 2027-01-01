// Which overhead guide signs of ordinary Seoul streets hang from one post instead of a lattice portal.
//   Seoul's own guidance: advance signs mostly hang from one post on the right (편지식). Portals (문형식) are for expressways and are
//   limited on ordinary streets because they block the view. Boards are bright green with white letters.
//   (news.seoul.go.kr/traffic/archives/859)
//   In:  sign rows (kind 7) of public/chunks/bake_*.json, roads and their one-way flags of public/chunks/manifest.json (OpenStreetMap, ODbL),
//        and the drawn ground: src/chunk-worker.js run on the 500 m tiles that hold a sign (scripts/lib/near-world.mjs)
//   Out: public/data/guide-masts.json
//        m = [x, z, out1, along1, up1, out2, along2, up2, ...]: x, z in decimetres as in the rows. 1 = traffic that sees the face +z of the
//            portal, 2 = the face -z. out = decimetres from the middle of the portal to that traffic's right, 0 = no post, along = decimetres
//            towards the traffic, up = centimetres from the height of the row to the pavement drawn there.
//        p = [x, z, side, ...]: portals whose traffic comes from one side only. The other side is bare metal, as nobody drives towards it.
//   Spot: the first pavement behind the right-hand kerb with room for the footing, free of walls, props, trees, subway stairs, guide strips
//        and crossing tiles. It slides along the street where the pavement straight beside the sign has no room. An estimate, not a survey.
//   Kept as portals: road class 0 (expressways and main national roads), signs without a road in line, streets without a free spot.
//        manifest.json holds the main roads only. For a sign on another street the ways of its tile say who drives there.
//   Usage: node scripts/build-guide-masts.mjs [--check | --check-list]   --check-list: only the choice of signs, without building the ground
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { onStrip, onTiles } from '../public/app-ext/keep-clear.js';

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

/** Who drives under a sign: bits of the sides seen, whether it stays a portal, and per side how far right the outermost road centre lies. */
export function trafficOf([, x, , z, yaw, sx = 1], lines = near(x, z)) {
  const n = [Math.sin(yaw), Math.cos(yaw)], u = [Math.cos(yaw), -Math.sin(yaw)];
  let sides = 0, own = null;
  const at0 = [-Infinity, -Infinity];
  for (const s of lines) {
    const k = (s.x * n[0] + s.z * n[1]) / s.L;
    if (Math.abs(k) < .85) continue;
    // where the road passes under the beam
    const t = ((x - s.a) * n[0] + (z - s.b) * n[1]) / (s.x * n[0] + s.z * n[1]);
    if (t < 0 || t > 1) continue;
    const at = (s.a + s.x * t - x) * u[0] + (s.b + s.z * t - z) * u[1];
    if (Math.abs(at) > LEG * sx) continue;
    if (!own || Math.abs(at) < own[0]) own = [Math.abs(at), s.c];
    const bits = s.one ? (k < 0 ? 1 : 2) : 3;
    sides |= bits;
    if (bits & 1) at0[0] = Math.max(at0[0], at);
    if (bits & 2) at0[1] = Math.max(at0[1], -at);
  }
  return { sides, portal: !own || own[1] === 0, at: at0 };
}

const signs = [], bakes = new Map();
for (const f of readdirSync(DIR).filter(f => /^bake_.*\.json$/.test(f)).sort()) {
  const rows = JSON.parse(readFileSync(DIR + f));
  bakes.set(f.slice(5, -5), rows);
  for (const r of rows) if (r[0] === 7) signs.push([r, trafficOf(r)]);
}
const dm = v => Math.round(v * 10), key = r => dm(r[1]) + ',' + dm(r[3]);

async function build() {
  const [{ nearWorld }, { tactileEnd }, { paintedCrossings }] = await Promise.all([import('./lib/near-world.mjs'), import('../public/props-ext/road-covers.js'), import('../public/npc/crosswalk.js')]);
  const W = await nearWorld(), { coll } = W, o = man.origin, files = JSON.parse(readFileSync('public/data/rooftop-props-meta.json')).files;
  const exits = JSON.parse(readFileSync('public/data/subway-stations.json')).stations.flatMap(s => (s.exits || []).map(e => [(e[1] - o.lon) * o.kx, (o.lat - e[0]) * o.kz]));
  const road = (x, z) => coll.kindAt(x, z) === 1, tiles = new Map();
  // the crossing tiles as public/props-ext/road-covers.js lays them
  const tilesOf = (tx, tz) => {
    const k = tx + ',' + tz;
    if (tiles.has(k)) return tiles.get(k);
    const out = [], pk = coll.hasRoad(tx, tz);
    tiles.set(k, out);
    if (!pk) return out;
    const paved = (x, z) => { const y = coll.sidewalkAt(x, z); return y > -1e8 && !road(x, z) ? y : null; }, g = paintedCrossings(pk);
    let r = g.next(); while (!r.done) r = g.next();
    for (const bar of r.value || []) for (const dir of [-1, 1]) for (const [x, z, y, yaw, kind, a, b] of tactileEnd(bar, dir, paved) || []) out.push([x, y, z, yaw, kind, a, b]);
    return out;
  };
  const R = .4, ring = Array.from({ length: 8 }, (_, i) => [Math.cos(i * Math.PI / 4) * R, Math.sin(i * Math.PI / 4) * R]);
  const paved = (x, z) => coll.kindAt(x, z) === 2 && ring.every(([a, b]) => coll.kindAt(x + a, z + b) === 2);
  const free = (x, z, y, own, trunks) => {
    if (coll.hits({ x, z }, R) || exits.some(e => Math.hypot(e[0] - x, e[1] - z) < 4.5) || trunks.some(t => Math.hypot(t.x - x, t.z - z) < .9)) return false;
    if (onStrip(road, x, z, R) || onTiles(tilesOf(Math.floor(x / 500), Math.floor(z / 500)), x, z, R)) return false;
    for (let i = Math.floor((x - 4) / 1000); i <= Math.floor((x + 4) / 1000); i++) for (let j = Math.floor((z - 4) / 1000); j <= Math.floor((z + 4) / 1000); j++)
      if (bakes.get(i + '_' + j)?.some(q => q !== own && q[2] - y < 4 && y - q[2] < 4 && Math.hypot(q[1] - x, q[3] - z) < (/station|fence|canopy|stall|shade/.test(files[q[0]]) ? 2 : 1.1))) return false;
    return posts.every(p => Math.hypot(p[0] - x, p[1] - z) > 6);
  };
  const posts = [], seen = { portal: 0, plain: 0, one: 0, both: 0 }, m = [], p = [], moved = [];
  for (let [r, t] of signs) {
    if (!t.sides) t = trafficOf(r, (await W.around(r[1], r[3], 45)).flatMap(c => c.roads || []).flatMap(w => w.bridge ? [] : w.pts.slice(1).map((q, i) => {
      const [a, b] = w.pts[i], X = q[0] - a, Z = q[1] - b;
      return { c: w.c, one: !!w.o, a, b, x: X, z: Z, L: Math.hypot(X, Z) };
    }).filter(s => s.L)));
    const [, x, y0, z, yaw] = r, u = [Math.cos(yaw), -Math.sin(yaw)], n = [Math.sin(yaw), Math.cos(yaw)], out = [];
    if (!t.portal) {
      const trunks = (await W.around(x, z, 45)).flatMap(c => c.trunks);
      for (const [bit, f] of [[1, 1], [2, -1]]) if (t.sides & bit) {
        // the kerb straight beside each place along the street, then the first free spot behind it
        const from = t.at[bit >> 1];
        let best = null;
        for (const along of [0, 2, -2, 4, -4, 6, -6, 8, -8, 11, -11, 14, -14, 18, -18]) {
          const at = d => [x + (u[0] * d + n[0] * along) * f, z + (u[1] * d + n[1] * along) * f];
          let kerb = from;
          if (!road(...at(kerb))) continue;
          while (kerb < from + 16 && road(...at(kerb))) kerb += .2;
          for (let d = kerb; d < kerb + 3; d += .2) {
            const [X, Z] = at(d);
            if (!paved(X, Z)) continue;
            const y = coll.sidewalkAt(X, Z);
            if (Math.abs(y - y0) < 1.5 && free(X, Z, y, r, trunks)) { best = [d, along, y - y0, X, Z]; break; }
          }
          if (best) break;
        }
        out.push(best);
      }
    }
    if (out.length && out.every(Boolean)) {
      seen[t.sides === 3 ? 'both' : 'one']++;
      m.push(dm(x), dm(z));
      for (const bit of [1, 2]) { const b = t.sides & bit ? out.shift() : [0, 0, 0]; m.push(dm(b[0]), dm(b[1]), Math.round(b[2] * 100)); if (b[3]) { posts.push([b[3], b[4]]); moved.push(b); } }
    } else {
      seen.portal++;
      if (t.sides === 1 || t.sides === 2) { p.push(dm(x), dm(z), t.sides); seen.plain++; }
    }
  }
  if (process.argv.includes('--stats')) console.log({ slid: moved.filter(b => b[1]).length, posts: moved.length }, process.uptime());
  return [{ src: 'scripts/build-guide-masts.mjs: sign rows and road lines (OpenStreetMap contributors, ODbL). Form by Seoul guidance, spots estimated', m, p }, seen];
}

const old = process.argv.includes('--check') || process.argv.includes('--check-list') ? readFileSync(OUT, 'utf8') : '';
const stale = () => { console.error(OUT + ' is out of date: node scripts/build-guide-masts.mjs'); process.exit(1); };
if (process.argv.includes('--check-list')) {
  // Every one-post sign is a sign of an ordinary street with a post for each direction, and every portal seen from one side is listed.
  const { m, p } = JSON.parse(old), M = new Map(), P = new Map();
  for (let i = 0; i < m.length; i += 8) M.set(m[i] + ',' + m[i + 1], (m[i + 2] ? 1 : 0) | (m[i + 5] ? 2 : 0));
  for (let i = 0; i < p.length; i += 3) P.set(p[i] + ',' + p[i + 1], p[i + 2]);
  for (const [r, t] of signs) {
    const k = key(r), a = M.get(k), b = P.get(k);
    if (a && b || t.sides && (a ? t.portal || a !== t.sides : (b || 0) !== t.sides % 3)) stale();
    M.delete(k); P.delete(k);
  }
  if (M.size || P.size) stale();
} else {
  const [data, seen] = await build(), text = JSON.stringify(data) + '\n';
  if (old && old !== text) stale();
  if (!old) writeFileSync(process.env.MASTS_OUT || OUT, text);
  console.log('[guide-masts]', JSON.stringify(seen), (text.length / 1024).toFixed(1) + ' KB');
}
