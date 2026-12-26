// The bare rock of Maisan in Jinan (Ammaibong 687 m, Sutmaibong 681 m) -> public/data/nature/maisan.json, drawn by public/nature/rock-domes.js.
//   The surface comes from public/nature/maisan-ground.js, which also shapes the terrain under it. Added here: low steps of the nearly level gravel beds,
//   sheets of rock that have come off, and the round hollows (tafoni) of the south faces. Sources: see maisan-ground.js. Hollows, beds and pines are ESTIMATED.
// Run: node scripts/nature/maisan.mjs [--check]
import fs from 'node:fs';
import { skin, levels, trees, strips, vn, gridOf } from './skin.mjs';
import { hash } from '../../public/nature/kit.js';
import { MA, rock, soil, tree, foot, paint } from '../../public/nature/maisan-ground.js';
const { hypot, max, abs, floor, round } = Math;
const GROUPS = [
  { k: 'ammaibong', box: [-322, -296, 144, 196, 696], o: [-90, 560, -60], step: 3.2, fine: 7800, far: 2400, pines: 36, holes: 150 },
  { k: 'sutmaibong', box: [140, -250, 398, 10, 692], o: [265, 580, -120], step: 2.6, fine: 5400, far: 1700, pines: 22, holes: 60 },
];
// the ground of the game on its 10 m points; beside the peaks it is taken for level with their foot, which is all that counts here
const H = gridOf(paint, MA, foot);

const out = [];
for (const g of GROUPS) {
  const memo = new Map(), column = (x, z) => { const k = x + ',' + z; let c = memo.get(k); if (!c) { // height of the smooth surface and how steep it is
    const y = rock(x, z); if (y < 0) c = [0, ...foot(x, z)]; else { const e = 1.5, q = (a, b) => { const r = rock(a, b); return r < 0 ? foot(a, b)[1] : r; }; c = [y, 1 / hypot(1, (q(x + e, z) - q(x - e, z)) / 3, (q(x, z + e) - q(x, z - e)) / 3), soil(x, z)]; } if (memo.size > 4e5) memo.clear(); memo.set(k, c); } return c; };
  const smooth = (x, y, z, low = 1) => { const [s, c, t] = column(x, z); return s ? (y - s + 3.4 * t * low) * max(.3, c) : max(.2, c) + max(0, y - t) * .3; };
  const holes = []; for (let q = 0; q < 9000 && holes.length < g.holes; q++) { // on steep faces that look between south-east and west, in loose rows
    const x = g.box[0] + (g.box[2] - g.box[0]) * hash(q, 1, 61), z = g.box[1] + (g.box[3] - g.box[1]) * hash(q, 2, 61), s = rock(x, z); if (s < 0 || soil(x, z) > .05 || s < foot(x, z)[1] + 14) continue;
    const a = rock(x + 3, z) - rock(x - 3, z), b = rock(x, z + 3) - rock(x, z - 3), l = hypot(a, b); if (l < 5.5 || -b / l < .25 && !(a > 0 && -b / l > -.1) || vn(x / 45, s / 28, z / 45, 62) < .47) continue;
    const y = s + (round(s / 13) * 13 - s) * .7, r = 1.6 + 5.2 * hash(q, 3, 61) ** 1.9; if (holes.some(h => hypot(h.x - x, h.y - y, h.z - z) < (h.r + r) * 1.5)) continue;
    holes.push({ x, y, z, r, u: -b / l, v: a / l, w: 1.3 + 1.1 * hash(q, 4, 61), h: .62 + .25 * hash(q, 5, 61) }); }
  const field = (x, y, z, low = 1) => {
    let f = smooth(x, y, z, low); if (abs(f) > 14) return f;
    const q = vn(x / 31, y / 24, z / 31, 1) + .35 * vn(x / 12, y / 9, z / 12, 2), sh = t => max(0, Math.min(1, (q - t) * 11));
    f += 1.5 * sh(.55) + 1.4 * sh(.85) + (vn(x / 60, y / 5.5, z / 60, 7) - .5) * 1.5 + (vn(x / 15, y / 15, z / 15, 3) - .5) * 1.7 + (vn(x / 5.5, y / 5.5, z / 5.5, 4) - .5) * .8;
    for (const h of holes) { const dy = (y - h.y) / (h.r * h.h); if (abs(dy) > 1.6) continue; const dx = x - h.x, dz = z - h.z, t = (dx * h.u + dz * h.v) / (h.r * h.w), n = (dx * h.v - dz * h.u) / h.r, d = hypot(t, dy, n); if (d < 1.6) f = max(f, (1 - d) * h.r * .75); }
    return f;
  };
  const { V, I } = skin(field, g.box, g.step, H, (x, z) => rock(x, z) > 0), n = V.length, { N: M, A, lod } = levels({ V, I }, field, g.o, g.step, g.k), fine = lod(g.fine);
  // from afar: closed over the woods, which the picture paints green there, and deep down, because the ground of distant tiles lies up to 90 m lower
  const wide = (x, y, z) => field(x, y, z, .25), S2 = skin(wide, g.box, 5, H, (x, z) => rock(x, z) > 0, 110), far = levels(S2, wide, g.o, 5, g.k, tree).lod(g.far);
  const pines = trees(V, M, A, H, g.pines), top = max(...V.map(v => v[1])), solid = strips(rock, g.box, floor(top - 2), g.box[4] - 330, MA);
  const w = ([x, y, z]) => [x + MA.x, y, z + MA.z];
  out.push({ k: g.k, o: w(g.o), r: round(max(...V.map(v => hypot(v[0] - g.o[0], v[2] - g.o[2])))), fine, far, pines: pines.map(p => [...w(p), p[3]].map(v => +v.toFixed(1))), solid });
  console.log(g.k, 'grid faces', I.length / 3, 'pines', pines.length, 'hollows', holes.length, 'solids', solid.length, 'top', top.toFixed(1));
}
const text = JSON.stringify({ source: 'Outlines, summits and stairs: OpenStreetMap contributors (ODbL 1.0) through Overture Maps. Heights between foot and summit, hollows and pines are estimates', note: 'as rock-domes.json', groups: out });
const file = 'public/data/nature/maisan.json';
if (process.argv.includes('--check')) { if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== text) { console.error('maisan.json is stale: run node scripts/nature/maisan.mjs'); process.exit(1); } } else fs.writeFileSync(file, text);
console.log('maisan.json', text.length, 'B;', out.length, 'groups');
