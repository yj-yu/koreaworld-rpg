// Ice store of old Cheorwon town: the roofless shell of a concrete box of the 1930s, 12 by 10 m, walls 15 cm thick with ribs inside,
// pierced by shells of the war. Ice cut on a nearby reservoir was kept here and sold in summer.
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { rect } from '../../../lib/modern-kit.mjs';
import { box, mixHex, pierce } from '../churches-east/parts-walls.mjs';
import { shrub } from '../modern-east/parts-yard.mjs';
import { seams, weathered } from './parts-concrete.mjs';
import { notice, spearFence } from './parts-fence.mjs';
import { finish } from './parts-site.mjs';
import { groundGrid, range, shifted } from '../works/parts-site.mjs';

const { PI, cos, sin } = Math, k = new Kit({ seed: 24, rough: .95 });
// The road runs 7.7 m west of the official point. The shell (10 m along the road, 12 m deep) is moved 5.4 m away from it to stand clear.
const ry = -1.373, { lat, lon } = shifted(38.269353, 127.198172, 0, -5.4, ry), G = groundGrid(lat, lon, ry, [-9, 9, -10, 10], 3);
const X = 5, Z = 6, T = .15, H = 4.05, OUTER = '#a89f8d', INNER = '#857d72', FRESH = '#b3aa98', floor = Math.max(0, ...[[-5, -6], [5, -6], [5, 6], [-5, 6], [0, 0]].map(p => G(...p))) + .06;
const base = k.at(0, 0, 0, floor);

/** Outline of a hole broken through concrete: an ellipse with an uneven edge, cut level at the ground when foot is given. */
const broken = (x, y, a, b, n, wild, foot = null) => range(n, i => { const t = i / n * 2 * PI, r = 1 + wild * (base.rng() - .5) * 2; return [x + a * r * cos(t), Math.max(foot ?? -9, y + b * r * sin(t))]; });
/** One wall: stained outer and inner faces, ragged top, ribs inside, openings in patches of plain concrete. half: half length. */
function wall(f, half, { holes = [], slots = [], cap = null, tint = OUTER, wear = .8 }) {
  const steps = range(14, () => (base.rng() - .5) * .1), top = x => H + steps[Math.min(13, Math.max(0, Math.floor((x + half) / half * 7)))] * (cap ? .3 : 1);
  const cut = [...slots.map(([a, b, lintel]) => [a, b, -.3, lintel ?? 9]), ...holes.map(h => h.patch)], back = f.at(0, -T, PI), flip = c => c.map(([a, b, p, q]) => [-b, -a, p, q]);
  weathered(f, -half, half, -4, 0, { hex: tint, cell: [1.6, 4], damp: 0 });
  weathered(f, -half, half, 0, top, { hex: tint, holes: cut, cell: [.62, .5], streak: wear, damp: .5 }); weathered(back, -half + T, half - T, 0, x => top(-x), { hex: INNER, holes: flip(cut), cell: [.7, .55], streak: .75, damp: .7 });
  for (const { patch: [a, b, c, d], shape } of holes) {
    pierce(f, box((a + b) / 2, c, b - a, d - c), [shape], mixHex(tint, '#3f3d39', .13), { t: T, reveal: '#8e8575' }); pierce(back, box(-(a + b) / 2, c, b - a, d - c), [shape.map(([x, y]) => [-x, y]).reverse()], mixHex(INNER, '#3f3d39', .16), { t: 0 });
    const [mx, my] = shape.reduce((s, p) => [s[0] + p[0] / shape.length, s[1] + p[1] / shape.length], [0, 0]); // spalled rim, paler than the old surface
    for (const [g, s] of [[f, 1], [back, -1]]) shape.forEach((p, i) => { const q = shape[(i + 1) % shape.length], out = (v, e) => [s * Math.max(a, Math.min(b, mx + (v[0] - mx) * e)), Math.max(c, Math.min(d, my + (v[1] - my) * e)), .008]; if (p[1] <= c + .02 && q[1] <= c + .02) return; const e = 1.1 + .22 * base.rng(), Q = [[s * p[0], p[1], .008], out(p, e), out(q, e), [s * q[0], q[1], .008]]; g.poly(s > 0 ? Q : Q.reverse(), g.v(FRESH, .1)); });
  }
  for (const [a, b, lintel] of slots) for (const [x, s] of [[a, 1], [b, -1]]) { const q = [[x, 0, -T], [x, 0, 0], [x, lintel ?? H, 0], [x, lintel ?? H, -T]]; f.poly(s < 0 ? q : q.reverse(), '#6f685e'); if (lintel && s > 0) f.poly([[a, lintel, -T], [b, lintel, -T], [b, lintel, 0], [a, lintel, 0]], '#4d4841'); }
  // Top of the wall: bare aggregate, or a cast coping that stands out.
  if (cap) f.box(-half - .07, half + .07, H - .28, H + .06, -T - .05, .09, cap, { skip: '', amt: .05 });
  else range(14, i => { const a = -half + i * half / 7, b = a + half / 7; if (slots.some(([p, q, l]) => !l && (a + b) / 2 > p && (a + b) / 2 < q)) return; f.poly([[a, H + steps[i], 0], [b, H + steps[i], 0], [b, H + steps[i], -T], [a, H + steps[i], -T]], '#6b655b'); });
  seams(f, -half, half, .1, H - .4, { h: .56, hex: '#8b8272', w: .012 });
  // Ribs of the inner lining, once the bearing of the insulation.
  const n = Math.round(half * 2 / 1.18); for (let i = 1; i < n; i++) { const x = -half + i * half * 2 / n; if (cut.some(([a, b, c]) => -x > a - .1 && -x < b + .1 && c < .2)) continue; const hit = holes.some(h => -x > h.patch[0] && -x < h.patch[1]); back.box(x - .055, x + .055, hit ? 2.9 : 0, H - .12, 0, .11, '#6a635a', { skip: 'nb', amt: .1 }); }
  seams(back, -half + T, half - T, 0, H - .5, { h: 1.3, hex: '#5e5850', w: .03 });
}
const shell = (x, y, r) => ({ patch: [x - r * 1.9, x + r * 1.9, y - r * 1.9, y + r * 1.9], shape: broken(x, y, r, r, 9, .16) });

// Road side: a door slot right of the middle, open to the top but for a tie at two thirds of the height.
const front = base.at(0, Z); wall(front, X, { slots: [[.55, 1.4]] }); front.box(.5, 1.45, 3.1, 3.34, -T, 0, '#7a7367', { skip: '' });
// South side: a wide hole at the foot, a smaller one near the far end, faded red brush strokes of an old notice above.
const south = base.at(X, 0, PI / 2);
const gapShape = [[-1.5, .02], [2.35, .02], [2.45, .7], [2.3, 1.35], [1.85, 1.62], [1.1, 1.72], [.2, 1.66], [-.7, 1.74], [-1.25, 1.5], [-1.62, .9]];
wall(south, Z, { cap: '#6a645a', tint: '#b3a78c', wear: .6, holes: [{ patch: [-1.9, 2.75, 0, 2.05], shape: gapShape }, { patch: [4.2, 5.75, 1.9, 3.1], shape: broken(4.95, 2.5, .5, .33, 11, .24) }] });
for (const [x, y, w, h] of [[-2.6, 2.35, .34, .05], [-2.45, 2.25, .05, .34], [-1.9, 2.5, .4, .05], [-1.75, 2.22, .05, .3], [-1.1, 2.3, .36, .05], [-1.1, 2.55, .36, .05], [-.4, 2.24, .05, .4], [-.3, 2.42, .28, .05], [.4, 2.5, .4, .05], [.6, 2.25, .05, .28], [1.2, 2.28, .38, .05], [1.35, 2.3, .05, .32]]) south.poly([[x, y, .01], [x + w, y + .02, .01], [x + w, y + h + .02, .01], [x, y + h, .01]], '#a27a66');
// North side is whole. The rear wall shows four clean round shell holes.
wall(base.at(-X, 0, -PI / 2), Z, { cap: '#4f4b45', wear: .95 });
wall(base.at(0, -Z, PI), X, { holes: [shell(3, 2.1, .2), shell(1.4, 2, .19), shell(-1.7, 1.35, .26), { patch: [-2.1, -1.35, 2.2, 2.9], shape: broken(-1.72, 2.55, .2, .19, 9, .16) }], tint: '#a0988a' });
// Corner posts tie the thin walls together.
for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) base.box(Math.min(x * (X - .42), x * (X - T)), Math.max(x * (X - .42), x * (X - T)), 0, H - .1, Math.min(z * (Z - .42), z * (Z - T)), Math.max(z * (Z - .42), z * (Z - T)), '#6f685e', { skip: 'b' });

// Gravel floor, weeds and rubble under the great hole.
const cell = [5, 6]; range(cell[0], i => range(cell[1], j => { const [w, d] = [(2 * X - 2 * T) / cell[0], (2 * Z - 2 * T) / cell[1]], x = -X + T + i * w, z = -Z + T + j * d; base.poly([[x, .03, z + d], [x + w, .03, z + d], [x + w, .03, z], [x, .03, z]], base.v('#8f8f8c', .06)); }));
range(150, () => { const x = (base.rng() - .5) * 9, z = (base.rng() - .5) * 11, r = .05 + .06 * base.rng(), t = base.rng() * 3; base.poly(range(4, i => [x + r * cos(-i * PI / 2 + t), .05, z + r * sin(-i * PI / 2 + t)]), base.rng() < .5 ? '#a5a5a2' : '#6e6e6c'); });
for (const [x, z, r] of [[-.6, -.4, 1], [.7, .3, .7], [-1.6, .5, .55], [2.8, -3.6, .35], [-3.4, 3.8, .3], [3.6, 2.2, .3], [-3.9, -4.6, .5]]) shrub(base, x, z, r, { y: floor - .03, h: .2 + r * .15, hex: '#6d8f42', seed: x * 7 + 40 | 0, sub: r > .6 ? 1 : 0 });
for (const [x, z, s, t] of [[5.5, .6, .28, .4], [5.7, -.9, .2, 1.2], [4.5, -.3, .22, .8], [4.2, -1.4, .17, 2], [5.4, 1.6, .16, 0]]) base.at(x, z, t).box(-s, s * .8, -.3, s * .8, -s * .6, s * .7, '#968d7d', { amt: .1 });

// Railings round the monument, notice board at the road, tall grass outside.
const g = (x, z) => G(x, z); spearFence(k, [[-6.6, 7.7], [6.6, 7.7], [6.6, -7.7], [-6.6, -7.7], [-6.6, 7.7]], { ground: g }); notice(k, 7.6, 7.1, G(7.6, 7.1));
range(26, i => { const t = i / 26 * 4, s = Math.floor(t), u = (t - s) * 2 - 1, [x, z] = [[u * 6.6, 7.2], [7.4, -u * 7.6], [-u * 6.6, -8.4], [-7.4, u * 7.6]][s]; shrub(k, x, z, .28 + .22 * k.rng(), { y: G(x, z) - .1, h: .16 + .16 * k.rng(), hex: ['#7f8a4a', '#a29259', '#6b8042'][i % 3], seed: i + 5, sub: 0 }); });

const top = H + floor;
await finish(k, { id: 'cheorwon-ice-store', name: '철원 얼음창고', en: 'Cheorwon Ice Store', gu: '철원', lat, lon, ry, code: '79-24, Cheorwon', town: false, near: 1200,
  footprint: rect(-7.6, 8.2, -8.6, 7.9), coll: [[-X, -X + T, -Z, Z, top], [X - T, X, -Z, -2.4, top], [X - T, X, 1.5, Z, top], [-X, X, -Z, -Z + T, top], [-X, .5, Z - T, Z, top], [1.45, X, Z - T, Z, top]],
  known: 'concrete box of 12 by 10 m with walls 15 cm thick, built by a restaurant owner in the 1930s for ice from Sanmyeongho lake, roof lost in the Korean War. Stains, ribs inside, door slot, round shell holes, the wide hole at the foot, red traces of writing, gravel floor and spear railings follow the photographs.',
  guess: 'there is no mapped outline. The shell stands 5.4 m east of the official point so that it clears the road on the map. Its height of 4 m, which wall carries which hole, and the red strokes, which cannot be read, are estimates.' });
