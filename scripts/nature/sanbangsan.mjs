// The cliffs of Sanbangsan on Jeju (395 m) -> public/data/nature/sanbangsan.json, drawn by public/nature/rock-domes.js.
//   The surface comes from public/nature/sanbang-ground.js, which also shapes the terrain. Added here: the upright joints of the lava, ledges and
//   scars. Three groups (north, east, south), so that only the side in front of the player is fine. Joints, ledges, shrubs and pines are ESTIMATED.
// Run: node scripts/nature/sanbangsan.mjs [--check]
import fs from 'node:fs';
import { skin, levels, trees, strips, vn, gridOf } from './skin.mjs';
import { hyeongje } from './hyeongjeseom.mjs';
import { SB, rock, soil, foot, whole, polar, onto, cliff, paint } from '../../public/nature/sanbang-ground.js';
const { hypot, max, min, abs, floor, round } = Math;
const GROUPS = [
  { k: 'south', from: 150, to: 262, step: 3.4, fine: 7600, far: 2000, pines: 34 },
  { k: 'east', from: 52, to: 150, step: 3.4, fine: 6400, far: 1700, pines: 28 },
  { k: 'north', from: 262, to: 412, step: 3.6, fine: 6400, far: 2000, pines: 24 },
];
const H = gridOf(paint, SB, (x, z) => [0, soil(x, z) ? whole(x, z) + 7 : foot(x, z)[1]], 800);
const surface = f => { const memo = new Map(); return (x, z) => { const k = x + ',' + z; let c = memo.get(k); if (!c) { // height, how steep, soil
  const y = f(x, z); if (y < 0) c = [0, max(.2, foot(x, z)[0]), foot(x, z)[1]]; else { const e = 1.7, q = (a, b) => { const r = f(a, b); return r < 0 ? foot(a, b)[1] : r; }; c = [y, max(.3, 1 / hypot(1, (q(x + e, z) - q(x - e, z)) / 3.4, (q(x, z + e) - q(x, z - e)) / 3.4)), soil(x, z)]; } if (memo.size > 4e5) memo.clear(); memo.set(k, c); } return c; }; };
const rough = (f, x, y, z) => { // joints 3 to 9 m apart run the whole height, ledges break them
  if (abs(f) > 14) return f; const [b] = polar(x, z), s = b * 5.6, q = vn(s / 34, y / 30, 3, 1) + .35 * vn(s / 11, y / 14, 5, 2), sh = t => max(0, min(1, (q - t) * 10));
  const joint = max(0, 1 - abs(vn(s / 11 + .5 * vn(s / 40, y / 60, 1, 8), 7, y / 160, 5) - .5) * 9), fine = max(0, 1 - abs(vn(s / 4.6, 3, y / 70, 6) - .5) * 7);
  return f + 1.9 * sh(.55) + 1.6 * sh(.86) + 2.1 * joint + .8 * fine + (vn(s / 24, y / 7, 1, 7) - .5) * 1.4 + (vn(x / 14, y / 18, z / 14, 3) - .5) * 1.8;
};
// shrubs hold on ledges, shoulders and in some gullies
const green = (x, z, y, n) => { const s = polar(x, z)[0] * 5.6, t = max(0, min(1, (n + 1.25 * (vn(s / 19, y / 15, 2, 21) - .5) + .5 * (vn(s / 6, y / 7, 2, 22) - .5) - .34) / .3)); return t * .92; };
const near = surface(rock), all = surface(whole);
const field = (x, y, z) => { const [s, c, t] = near(x, z); return rough(s ? (y - s + 3.4 * t) * c : c + max(0, y - t) * .3, x, y, z); };
const wide = (x, y, z) => { const [s, c, t] = all(x, z); return rough(s ? (y - s) * c : c + max(0, y - t) * .3, x, y, z); };

const out = [];
for (const g of GROUPS) {
  const P = [[0, 0]]; for (let b = g.from - 3; b <= g.to + 3; b += 1) P.push(onto(b, cliff(b)[2] + 8)); const span = P => [min(...P.map(p => p[0])), min(...P.map(p => p[1])), max(...P.map(p => p[0])), max(...P.map(p => p[1]))], box = span(P), mine = (x, z, more) => { const b = polar(x, z)[0], d = (b - g.from + 720) % 360; return d <= g.to - g.from + more || d >= 360 - more; };
  const mid = cliff((g.from + g.to) / 2), o = [...onto((g.from + g.to) / 2, (mid[0] + mid[2]) / 2)].map(round); o.splice(1, 0, 200);
  const side = ({ V, I }, more) => { const J = []; for (let i = 0; i < I.length; i += 3) { const v = V[I[i]]; if (mine(v[0], v[2], more)) J.push(I[i], I[i + 1], I[i + 2]); } const m = new Map(), W = []; for (const i of J) if (!m.has(i)) { m.set(i, W.length); W.push(V[i]); } return { V: W, I: J.map(i => m.get(i)) }; };
  const S = side(skin(field, [...box, 330], g.step, H, (x, z) => rock(x, z) > 0), .6), { N: M, A, lod } = levels(S, field, o, g.step, g.k, green), fine = lod(g.fine), { V } = S;
  // from afar the whole mountain with crown and screes: the ground of distant tiles does not show it at all
  const Q = P.map(([x, z]) => { const [b, r] = polar(x, z); return r ? onto(b, r + 415) : [0, 0]; });
  const far = levels(side(skin(wide, [...span(Q), 400], 8, () => 0, () => true, 25), 1.2), wide, o, 8, g.k, (x, z, y, n) => rock(x, z) < 0 ? 1 : max(soil(x, z), green(x, z, y, n))).lod(g.far, (x, z) => rock(x, z) > 0 && soil(x, z) < .6); // the walls first: near the mountain only they are drawn
  const solid = strips((x, z) => mine(x, z, 3) ? rock(x, z) : -1, box, 300, 80, SB), pines = trees(V, M, A, H, g.pines), w = ([x, y, z]) => [x + SB.x, y, z + SB.z];
  out.push({ k: g.k, o: w(o).map(v => +v.toFixed(1)), r: round(max(...V.map(v => hypot(v[0] - o[0], v[2] - o[2])))), fine, far, pines: pines.map(p => [...w(p), p[3]].map(v => +v.toFixed(1))), solid });
  console.log(g.k, 'grid faces', S.I.length / 3, 'pines', pines.length, 'solids', solid.length, 'middle', o, 'top', max(...V.map(v => v[1])).toFixed(1));
}
out.push(...hyeongje());
const text = JSON.stringify({ source: 'Summit: OpenStreetMap contributors (ODbL 1.0). Heights: Copernicus GLO-30 (European Space Agency). The shape of the cliffs is an estimate. Hyeongjeseom: coast OpenStreetMap, heights estimated from photographs', note: 'as rock-domes.json', groups: out });
const file = 'public/data/nature/sanbangsan.json';
if (process.argv.includes('--check')) { if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== text) { console.error('sanbangsan.json is stale: run node scripts/nature/sanbangsan.mjs'); process.exit(1); } } else fs.writeFileSync(file, text);
console.log('sanbangsan.json', text.length, 'B;', out.length, 'groups');
