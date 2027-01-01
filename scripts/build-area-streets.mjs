// Street lines and furniture layouts of the sign streets (Myeongdong, Hongdae) for public/props-ext/myeongdong-street.js.
//   Hongdae: lines only, the Red Road furniture is placed by red-road.js. Myeongdong: lines and furniture, as follows.
//   Sources: street lines and point objects from data/gwanghwamun/overture-myeongdong.json (Overture Maps, OpenStreetMap contributors, ODbL),
//   counts and streets of the media poles from the district notice (see the module header). Exact spots are not published: estimates,
//   spread evenly along each street, on alternate sides, clear of walls, stalls, trees and lamps.
//   Run: node scripts/build-area-streets.mjs   (--check compares with the files on disk)
import { readFileSync, writeFileSync } from 'node:fs';
import { decodeChunk } from '../src/chunk-format.js';

const read = p => readFileSync(new URL('../' + p, import.meta.url));
const src = JSON.parse(read('data/gwanghwamun/overture-myeongdong.json')), plan = JSON.parse(read('scripts/blender/myeongdong-layout.json'));
const o = JSON.parse(read('public/chunks/manifest.json')).origin, r1 = v => +v.toFixed(1), r2 = v => +v.toFixed(2);
const xz = ([lat, lon]) => [(lon - o.lon) * o.kx, (o.lat - lat) * o.kz];
const seg = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(ax + dx * t - x, az + dz * t - z); };

// buildings of the four chunks around the area
const walls = [];
for (const [tx, tz] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
  const buf = Uint8Array.from(read(`public/chunks/c_${tx}_${tz}.bin`)).buffer;
  for (const b of decodeChunk(buf).buildings) {
    const p = b.pts || b.p;
    for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length; walls.push([p[i], p[i + 1], p[j], p[j + 1]]); }
  }
}
const props = [...plan.stalls.map(([x, z]) => [x, z, 1.9]), ...plan.lights.map(([x, z]) => [x, z, .9]), ...plan.trees.map(([x, z]) => [x, z, 1.1]), ...plan.signs.map(([x, z]) => [x, z, 1.5])];
// utility poles and small obstacles seen on these streets in the running game (x, z)
const seen = [[487.2, 282.6], [459.2, 321.1], [446.7, 449], [446.8, 416.5], [528.9, 484.8], [558.1, 479.7], [547.2, 372], [553.3, 406.4], [515.7, 377.6], [525.7, 411.1], [499.3, 307.4],
  [571.9, 319.9], [588.8, 305.9], [584.1, 389.2], [602.2, 436.8], [606.8, 471.8], [520.1, 564.9], [485.5, 570], [435.5, 577.3], [619.2, 569.8], [561.6, 566.2], [582.6, 500.1], [533.1, 563.9]].map(([x, z]) => [x, z, .8]);
const used = [];
const clear = (x, z, r) => walls.every(w => seg(x, z, ...w) > r) && [...props, ...seen, ...used].every(([a, b, q]) => Math.hypot(a - x, b - z) > q + r * .5);
const wallAt = (x, z) => walls.reduce((m, w) => Math.min(m, seg(x, z, ...w)), 1e9);

const NAMES = /^명동(길|4길|6길|8길|8가길|8나길|10길)$/;
const lines = src.segments.filter(s => NAMES.test(s.name || '') && s.g.t === 'line').map(s => ({ n: s.name, p: s.g.c.map(xz) }))
  .filter(l => l.p.some(([x, z]) => x > 440 && x < 720 && z > 260 && z < 640));

// The district names two streets. Jungang-gil is read as the north south line from Myeongdong-gil to 8na-gil that the map data tags
//   Myeongdong 4-gil (and, for one block, 8-gil): the notice lists Myeongdong 8-gil separately as the next street to get poles.
const JUNGANG = [[37.56360, 126.98348], [37.56321, 126.98362], [37.56259, 126.98386], [37.56188, 126.984], [37.56145, 126.98408]].map(xz);
const NA = [[37.56150, 126.98484], [37.5614, 126.98409], [37.56128, 126.98313], [37.56118, 126.98225]].map(xz);
function along(path, n) {
  const len = path.slice(1).map((p, i) => Math.hypot(p[0] - path[i][0], p[1] - path[i][1])), total = len.reduce((a, b) => a + b, 0), out = [];
  const at = s => { let i = 0; while (i < len.length - 1 && s > len[i]) s -= len[i++]; const [ax, az] = path[i], [bx, bz] = path[i + 1], t = s / len[i]; return [ax + (bx - ax) * t, az + (bz - az) * t, (bx - ax) / len[i], (bz - az) / len[i]]; };
  for (let k = 0; k < n; k++) {
    let hit = null;
    for (const shift of [0, 1.5, -1.5, 3, -3, 4.5, -4.5, 6, -6]) {
      const [x, z, ux, uz] = at(Math.max(0, Math.min(total, (k + .5) * total / n + shift)));
      for (const side of k & 1 ? [1, -1] : [-1, 1]) {
        // 1.1 m from the wall, but never further than 3.4 m from the middle of the street
        for (let d = 3.6; d > 1.9 && !hit; d -= .2) {
          const px = x - uz * d * side, pz = z + ux * d * side;
          if (clear(px, pz, 1) && walls.every(([a, b, c, e]) => { // no wall between the street and the pole
            const s1 = (c - a) * (z - b) - (e - b) * (x - a), s2 = (c - a) * (pz - b) - (e - b) * (px - a), s3 = (px - x) * (b - z) - (pz - z) * (a - x), s4 = (px - x) * (e - z) - (pz - z) * (c - x);
            return !(s1 * s2 < 0 && s3 * s4 < 0);
          })) hit = [r2(px), r2(pz), r2(Math.atan2(ux, uz))];
        }
        if (hit) break;
      }
      if (hit) break;
    }
    if (!hit) throw Error('no room for pole ' + k);
    used.push([hit[0], hit[1], 1.2]); out.push(hit);
  }
  return out;
}
// theater plaza corner and the station end of 8-gil by exit 6
const free = (x, z, r) => { for (let q = 0; q < 12; q += .5) for (let a = 0; a < 16; a++) { const px = x + Math.cos(a * .3927) * q, pz = z + Math.sin(a * .3927) * q; if (clear(px, pz, r)) return [r2(px), r2(pz)]; } throw Error('no room'); };
const follow = [[...free(563.3, 297.6, 1.4), .16], [...free(625.6, 586, 1.4), .11]];
for (const f of follow) used.push([f[0], f[1], 1.6]);
const poles = [...along(JUNGANG, 12), ...along(NA, 10)];

// theater forecourt: tables with chairs in two loose rows, planters at the pavement edge
const tables = [], planters = [];
for (const [x, z] of [[549, 297.6], [553.4, 298.6], [558, 298.6], [545, 299.6], [541.4, 299.2], [561.4, 294.4]]) {
  if (tables.length >= 6 || !clear(x, z, 1.5)) continue;
  tables.push([x, z, r2((x * 7 + z * 3) % 1.57)]); used.push([x, z, 1.5]);
}
for (const p of [JUNGANG, NA]) {
  for (let i = 0; i + 1 < p.length; i++) {
    const [ax, az] = p[i], [bx, bz] = p[i + 1], L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L;
    for (let s = 9; s < L - 5; s += 13) for (const side of [Math.floor(s) & 1 ? 1 : -1]) {
      let best = null;
      for (let d = 4.4; d > 2.2; d -= .2) { const x = ax + ux * s - uz * d * side, z = az + uz * s + ux * d * side; if (clear(x, z, .9)) { best = [r2(x), r2(z), r2(Math.atan2(uz, -ux))]; break; } }
      if (best) { planters.push(best); used.push([best[0], best[1], 1]); }
    }
  }
}
const pt = (cls, name) => src.infra.filter(i => i.class === cls && i.g.t === 'pt' && (!name || name.test(i.name || ''))).map(i => xz(i.g.c)).filter(([x, z]) => x > 430 && x < 720 && z > 260 && z < 640);
const boards = pt('information').map(([x, z]) => { const q = free(x, z, 1); used.push([...q, 1]); return [...q, 1.7]; });

const out = {
  source: 'Overture Maps, OpenStreetMap contributors, ODbL (street lines, information points). Counts and streets of poles: Seoul Jung-gu notice 2026-03-11. Pole, table and planter spots are estimates.',
  lines: lines.map(l => [l.n, ...l.p.flat().map(r1)]), poles, follow, tables, planters, boards,
};
function save(name, data) {
  const text = JSON.stringify(data).replace(/\],\[/g, '],\n[') + '\n', path = new URL('../public/data/' + name, import.meta.url);
  if (process.argv.includes('--check')) { if (readFileSync(path, 'utf8') !== text) throw Error('run node scripts/build-area-streets.mjs'); }
  else writeFileSync(path, text);
  return text.length;
}
// Hongdae: the Red Road north of Jandari-ro and the shopping alleys beside it. Pieces under 12 m are driveways.
const HONG = JSON.parse(read('data/gwanghwamun/overture-hongdae.json')).segments.filter(s => /^(어울마당로|홍익로(2|3|5|6)길|홍익로5안길)$/.test(s.name || '') && s.g.t === 'line')
  .map(s => [s.name, ...s.g.c.map(xz).flat().map(r1)]).filter(l => { let d = 0; for (let i = 3; i < l.length; i += 2) d += Math.hypot(l[i] - l[i - 2], l[i + 1] - l[i - 1]); return d > 12; });
const hongdae = save('hongdae-street.json', { source: 'Overture Maps, OpenStreetMap contributors, ODbL (street lines).', lines: HONG });
console.log('myeongdong street', { lines: lines.length, poles: poles.length, follow: follow.length, tables: tables.length, planters: planters.length, boards: boards.length, bytes: save('myeongdong-street.json', out) }, 'hongdae street', { lines: HONG.length, bytes: hongdae });
