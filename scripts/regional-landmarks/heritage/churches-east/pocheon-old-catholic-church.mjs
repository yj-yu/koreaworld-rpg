// Former Pocheon Catholic Church (about 1955), built of granite by army engineers and burnt out in 1990. Modelled as the
// official photographs show it: four walls and a tower without a roof, open windows, a bare floor one can look down on.
//   node scripts/regional-landmarks/heritage/churches-east/pocheon-old-catholic-church.mjs
import { addKoreanPine } from '../../../lib/heritage-park-kit.mjs';
import { finish, source } from './parts-finish.mjs';
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { box, fill, pierce, pointed, round_, rubble, surround } from './parts-walls.mjs';
import { board, flight, shrub } from './parts-yard.mjs';

const k = new Kit({ seed: 271, rough: .97 }), R = k.rng;
const OUT = ['#8f8878', '#a29a88', '#7d7768', '#96897a', '#87857a', '#ada692', '#6f6a5e'], IN = ['#8b7f70', '#a08d79', '#776b60', '#94806b', '#6d655c'], MORTAR = '#5f594d', LIGHT = '#aaa391', IRON = '#2c2826';
const X = 5, ZB = -11.4, ZG = 8.9, T = .5, wallH = 4.35, TOP = 10.1, tw = 2.15, TZ = [8.5, 12], y0 = .15;

// Broken top of a wall from a to b along straight pieces of [x, y], a loose course of stones left on it.
const ragged = (L, bite = .16) => L.flatMap(([x, y], i) => { if (i === L.length - 1) return [[x, y]]; const [p, q] = L[i + 1], n = Math.max(1, Math.round(Math.hypot(p - x, q - y) / .8)), O = [[x, y]]; for (let j = 1; j < n; j++) { const s = j / n, u = x + (p - x) * s, v = y + (q - y) * s; O.push([u, v + (R() - .5) * bite], [u + .02, v + (R() - .5) * bite]); } return O; });
/** Wall T thick: stones outside and inside, reveals right through, rough top. line runs from left to right along the top. */
function ruin(f, x0, x1, line, holes, { y = -3.2, inner = true, deep = T, size = {} } = {}) {
  const P = [[x0, y], [x1, y], ...[...line].reverse()], wide = holes.map(H => H);
  pierce(f, P, holes, MORTAR, { t: deep, reveal: '#7f7768' }); rubble(f, P, wide, { h: .36, w: .74, tones: OUT, y0: -.75, ...size });
  const g = f.at(0, -deep, Math.PI), flip = Q => Q.map(([a, b]) => [-a, b]).reverse(); pierce(g, flip(P), holes.map(flip), '#6d6255', { t: 0 }); if (inner) rubble(g, flip(P), holes.map(flip), { h: .5, w: 1.05, tones: IN, y0, d: .03 });
  for (let i = 0; i + 1 < line.length; i++) { const [a, b] = line[i], [p, q] = line[i + 1]; f.poly([[a, b, .03], [p, q, .03], [p, q, -deep - .03], [a, b, -deep - .03]], f.v(OUT[i % 7], .1)); }
}
// Iron bars left in a window opening, some of them gone.
const bars = (f, u, y, w, h, n = 5, lost = 9) => { for (let i = 1; i <= n; i++) if (i !== lost) f.box(u - w / 2 + w * i / (n + 1) - .015, u - w / 2 + w * i / (n + 1) + .015, y, y + h * (.8 + .15 * Math.sin(Math.PI * i / (n + 1))), -.27, -.24, IRON, { skip: 'nbt' }); for (const t of [.12, .48]) f.box(u - w / 2, u + w / 2, y + h * t, y + h * t + .035, -.275, -.235, IRON, { skip: 'nb' }); };
const slab = (f, u, y, w, d = -T) => f.box(u - w / 2 - .12, u + w / 2 + .12, y - .14, y, d - .1, .12, LIGHT, { skip: '' });

// ---- the hall: five windows a side, rear gable without openings ------------------------------------------------------
const zm = (ZB + ZG) / 2, L = (ZG - ZB) / 2, U = [-7.6, -4, -.4, 3.2, 6.8], W5 = U.map(u => round_(u, 1.35, 1.15, 2.05));
for (const s of [1, -1]) {
  const f = k.at(s * X, zm, s * Math.PI / 2); ruin(f, -L, L, ragged([[-L, wallH], [L, wallH]]), W5);
  U.forEach((u, i) => { surround(f, W5[i], .22, .07, LIGHT); slab(f, u, 1.35, 1.15); bars(f, u, 1.35, 1.15, 2.05, 5, (i * 2 + (s > 0 ? 1 : 3)) % 7); });
}
ruin(k.at(0, ZB, Math.PI), -X, X, ragged([[-X, wallH], [0, 7.2], [X, wallH]]), []);
{
  const f = k.at(0, ZG), S = [-3.55, 3.55], A = S.map(u => round_(u, 1.45, .95, 1.85));
  for (const [s, a, b] of [[-1, -X, -tw + .1], [1, tw - .1, X]]) { const Y = x => 4.5 + (X - Math.abs(x)) * .47; ruin(f, a, b, ragged(s < 0 ? [[a, Y(a)], [-3.6, Y(3.6)], [b, Y(b)]] : [[a, Y(a)], [3.6, Y(3.6)], [b, Y(b)]], .3), [A[s < 0 ? 0 : 1]]); }
  S.forEach((u, i) => { surround(f, A[i], .24, .07, LIGHT); slab(f, u, 1.45, .95); bars(f, u, 1.45, .95, 1.85, 4, i ? 2 : 9); });
}
// Plaster that survived the fire, thin sheets on the inner side of the gable and the walls.
for (const [x, z, ry, P] of [[0, ZG - T, Math.PI, [[1.5, 3.9], [2.5, 3.7], [2.9, 4.6], [2.2, 5.2], [1.4, 4.9]]], [0, ZG - T, Math.PI, [[-1.9, 4.2], [-1.1, 3.6], [-.7, 4.7], [-1.2, 6], [-1.7, 5.2]]], [X - T, zm, -Math.PI / 2, [[1, 2.4], [2.3, 2.5], [2.4, 3.7], [1.4, 3.9]]], [-X + T, zm, Math.PI / 2, [[-2.8, 2], [-1.6, 2.2], [-1.5, 3.5], [-2.5, 3.6]]], [X - T, zm, -Math.PI / 2, [[-6.2, .6], [-4.9, .5], [-4.8, 1.6], [-6, 1.5]]]]) fill(k.at(x, z, ry), P, .06, '#b1aca3');

// ---- tower -----------------------------------------------------------------------------------------------------------
{
  const [za, zb] = TZ, d = (zb - za) / 2, f = k.at(0, zb), D = pointed(0, y0, 2.05, 4.35, { k: .95, n: 7 }), V = round_(0, 7.75, 1.05, 1.75), crown = (a, b) => ragged([[a, TOP], [b, TOP]], .2);
  ruin(f, -tw, tw, crown(-tw, tw), [D, V], { deep: .55, inner: false }); surround(f, D, .34, .05, LIGHT); surround(f, V, .22, .06, LIGHT); slab(f, 0, 7.75, 1.05, -.55);
  for (const s of [1, -1]) { const g = k.at(s * tw, (za + zb) / 2, s * Math.PI / 2); ruin(g, -d, d, crown(-d, d), [V], { inner: false, deep: .5 }); surround(g, V, .22, .06, LIGHT); }
  const b = k.at(0, za, Math.PI), E = [box(0, y0, 1.9, 2.75), box(0, 4.35, .85, 1.35)]; ruin(b, -tw, tw, crown(-tw, tw), E, { inner: false, deep: .5, size: { tones: IN } }); // the lintel of the inner door is one long stone
  b.box(-1.35, 1.35, y0 + 2.75, y0 + 3.1, 0, .09, LIGHT, { skip: 'n' }); for (const s of [-1, 1]) b.beam([s * 2.25, 5.75, .06], [0, 6.95, .06], .1, .16, '#3b2f28', { ends: 'both' }); // line of the lost roof
  // Weathered crown slabs.
  for (const [g, h] of [[f, tw], [k.at(tw, (za + zb) / 2, Math.PI / 2), d], [k.at(-tw, (za + zb) / 2, -Math.PI / 2), d], [b, tw]]) {
    for (let u = -h - .1; u < h;) { const e = Math.min(h + .1, u + .7 + .5 * R()), y = TOP - .3 + (R() - .5) * .05; g.box(u, e - .03, y, y + .2, 0, .13 + .05 * R(), OUT[Math.floor(R() * 7)], { skip: 'n' }); u = e; }
  }
  // Two stub buttresses beside the door, faced with stones, with a big cap stone.
  for (const s of [-1, 1]) {
    const u = s * 1.78, w = .42, g = f.at(u, 0), P = box(0, -3.2, w * 2, 7.25); g.box(-w, w, -3.2, 4.05, 0, .72, MORTAR, { skip: 'nbt' }); rubble(g.at(0, .72), P, [], { h: .36, w: .5, tones: OUT, y0: -.75 });
    for (const e of [-1, 1]) rubble(g.at(e * w, .36, e * Math.PI / 2), box(0, -3.2, .72, 7.25), [], { h: .36, w: .55, tones: OUT, y0: -.75, d: .035 });
    g.box(-w - .07, w + .07, 4.05, 4.4, 0, .82, LIGHT, { skip: 'n' }); g.poly([[-w - .07, 4.4, .82], [w + .07, 4.4, .82], [w + .07, 4.95, 0], [-w - .07, 4.95, 0]], g.v('#b8b1a0', .05)); for (const e of [-1, 1]) { const q = [[e * (w + .07), 4.4, .82], [e * (w + .07), 4.4, 0], [e * (w + .07), 4.95, 0]]; g.poly(e > 0 ? q : q.reverse(), LIGHT); }
  }
  // Iron frame of the bell in the open top, as seen from the floor of the tower.
  const zc = (za + zb) / 2; for (const x of [-.35, .35]) k.box(x - .04, x + .04, 9.35, 9.45, za + .4, zb - .5, IRON, { skip: '' }); for (const z of [zc - .4, zc + .4]) k.box(-tw + .4, tw - .4, 9.45, 9.53, z - .04, z + .04, IRON, { skip: '' }); k.cyl(0, zc, 8.75, 9.3, .34, .2, 8, IRON, { cap: true });
}
// ---- floor, threshold, grounds ---------------------------------------------------------------------------------------
k.poly([[-X + .4, y0, TZ[1] - .3], [X - .4, y0, TZ[1] - .3], [X - .4, y0, ZB + .4], [-X + .4, y0, ZB + .4]], '#a29d92'); k.box(-X + T, X - T, y0, y0 + .22, ZB + T, ZB + 3.6, '#959085', { skip: 'nb' });
for (let i = 0; i < 9; i++) { const x = (R() - .5) * 7, z = ZB + 4.5 + R() * 13, r = .3 + R() * .5; k.poly([[x - r, y0 + .008, z + r * .5], [x + r * .7, y0 + .008, z + r * .7], [x + r, y0 + .008, z - r * .4], [x - r * .5, y0 + .008, z - r * .6]], i % 2 ? '#8b867b' : '#b0aba0'); }
flight(k, -1.3, 1.3, TZ[1], y0, -.45, { hex: '#9b9587', tread: .42, deep: 2 }); for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const z = ZB + .6 + i * 2.4 + R(), x = s * (X + .25 + R() * .3), r = .2 + R() * .22; k.box(x - r, x + r, -.6, .02 + R() * .22, z - r, z + r * .7, OUT[i % 7]); }
board(k, 3.6, 14.6, -.1, -.3); k.box(1.95, 2.65, -.4, .55, 13.2, 13.26, '#e6e6e0', { skip: 'b' }); for (let i = 0; i < 3; i++) k.box(2.05, 2.55, .1 + i * .14, .15 + i * .14, 13.26, 13.27, '#55534e', { skip: 'nb' });
for (const [x, z, s, q] of [[-8.6, 3.5, 1.15, 3], [8.8, -2.5, 1.3, 11], [-8.2, -7.5, 1, 6]]) addKoreanPine(k.b, { x, y: -1, z, scale: s, seed: q, detail: 'low' }); shrub(k, 6.6, 7.4, -.7, .8, { seed: 5 });

await finish(k, {
  id: 'pocheon-old-catholic-church', name: '구 포천성당', en: 'Former Pocheon Catholic Church', gu: '포천', enGu: 'Pocheon', lat: 37.898843, lon: 127.197739, ry: 1.742, near: 1300, town: false, clear: 5,
  footprint: [[-5.6, -12], [5.6, -12], [5.6, 9.6], [2.8, 12.9], [-2.8, 12.9], [-5.6, 9.6]],
  coll: [[-X, -X + T, ZB, ZG, wallH], [X - T, X, ZB, ZG, wallH], [-X, X, ZB, ZB + T, 6], [-X, -tw, ZG - T, ZG, 5.2], [tw, X, ZG - T, ZG, 5.2], [-2.25, -1.05, TZ[0], TZ[1] + .75, TOP], [1.05, 2.25, TZ[0], TZ[1] + .75, TOP]],
  notes: source(271, '79/0002710000000/31') + ': stone church built by an army corps soon after the war, about 1955, one hall of 190 m2 with a bell tower and pointed openings, wooden floor and roof lost in the fire of 1990. Plan 10 x 23 m from the regional map. Modelled as a ruin without a roof, as the official photographs show it: tower, pointed door, stub buttresses, five round headed windows a side, plaster remains and the bell frame. Heights are read off the photographs. The rear wall, the altar step and the direction of the front (east, down the slope towards the town) are estimated.',
});
