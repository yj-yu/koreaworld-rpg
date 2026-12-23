// The main altar on the summit of Taebaeksan: an oval ring of dry laid stones, open to the south, with a square altar
// inside. Evidence and estimates: contributions/assets/taebaek-cheonjedan.json. Model +Z is south, y 0 is the ground.
import { mix, range, Site } from './gen-taebaek-kit.mjs';

const s = new Site('taebaek-cheonjedan', { seed: 228, emissive: [.8, .5, .25] });
const C = { a: '#8f897b', b: '#77736a', c: '#a59e8c', moss: '#6d7155', dark: '#3f3c36', earth: '#7b705c', grass: '#6b7446' };
const tone = () => mix(mix(C.a, C.b, s.rng()), s.rng() < .22 ? C.moss : C.c, s.rng() * .6);
const A = 4.35, B = 4.05, floor = 1.05, gap = .3;
const at = (a, k, y) => [Math.sin(a) * (A + k), y, Math.cos(a) * (B + k)];
// Angle 0 is south, where the steps climb through the ring.
const n = 50;
for (let r = 0; r < 8; r++) {
  const y = -1.7 + r * .52, k = -r * .045, count = n - (r % 2);
  for (let i = 0; i < count; i++) {
    const a = (i + (r % 2) * .5) / count * Math.PI * 2, d = Math.atan2(Math.sin(a), Math.cos(a));
    if (Math.abs(d) < gap && y > -1.9) continue;
    const p = at(a, k - .22, y); s.stone(p[0], y, p[2], .6 + s.rng() * .16, .6 + s.rng() * .06, .66, tone(), { turn: s.rng() * .5 - a, vary: .1 });
  }
}
// Rubble core, inner face and coping.
for (let i = 0; i < 40; i++) {
  const a0 = gap + (Math.PI * 2 - gap * 2) * i / 40, a1 = gap + (Math.PI * 2 - gap * 2) * (i + 1) / 40, P = (a, k, y) => at(a, k, y);
  s.face([P(a0, -.3, -1.9), P(a1, -.3, -1.9), P(a1, -.55, 2.25), P(a0, -.55, 2.25)], C.dark, { shade: [.7, .7, 1, 1] });
  s.face([P(a1, -1.25, floor - .1), P(a0, -1.25, floor - .1), P(a0, -1.2, 2.25), P(a1, -1.2, 2.25)], C.dark);
  s.face([P(a0, -.4, 2.3), P(a1, -.4, 2.3), P(a1, -1.25, 2.3), P(a0, -1.25, 2.3)], C.b);
}
for (let r = 0; r < 3; r++) range(30, i => { const a = gap + (Math.PI * 2 - gap * 2) * (i + .25 + r % 2 * .5) / 30, p = at(a, -1.18, 0); s.stone(p[0], floor - .1 + r * .42, p[2], .84, .5, .46, tone(), { turn: -a }); });
range(38, i => { const a = gap + .06 + (Math.PI * 2 - gap * 2 - .12) * (i + .5) / 38, p = at(a, -.78, 0); s.stone(p[0], 2.2, p[2], .74, .22 + s.rng() * .14, .95, tone(), { turn: -a }); });
// Paved floor.
const ring = range(28, i => { const a = -i / 28 * Math.PI * 2, p = at(a, -1.1, floor); return p; }); s.face([...ring].reverse(), C.earth);
for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) if (Math.hypot(x, z) < 2.7) s.stone(x * 1.02 + s.rng() * .1, floor - .1, z * .98, 1.06, .15, 1, tone(), { turn: s.rng() });
// Nine steps between stone cheeks.
range(9, i => { const y = floor - i * .25, z = B - 1.1 + i * .33; range(3, j => s.box(-.58 + j * .58 + (s.rng() - .5) * .04, y - 1.1, z + .17, .57, y - s.rng() * .02, .36, tone(), { lo: .7 })); });
for (const k of [-1, 1]) range(6, i => { const z = B - 1 + i * .55, y = Math.max(-1.4, 2 - i * .62); range(3, j => { const v = y - j * .5; if (v > -2) s.stone(k * 1.16, v - .3, z, .62, .56, .66, tone(), { turn: i }); }); });
// Square altar of nine courses with the inscribed tablet on it.
range(3, r => { const w = 2.05 - r * .1; for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) { const q = -w / 2 + w * (i + .3 + r % 2 * .4) / 4, e = w / 2 - .2, [x, z] = [[q, e], [q, -e], [e, q], [-e, q]][k]; s.stone(x, floor + r * .3, z - 1, .7, .36, .52, tone(), { turn: i + r }); } });
s.box(0, floor, -1, 1.7, floor + .9, 1.7, C.dark); s.box(0, floor + .9, -1, 1.95, floor + 1.04, 1.95, C.c, { vary: .05, bottom: true });
s.box(0, floor + 1.04, -1.25, .74, floor + 1.18, .42, C.b); 
const stele = [[-.25, 0], [.25, 0], [.26, .78], [.14, .92], [-.13, .93], [-.26, .8]], Y = floor + 1.16;
s.face(stele.map(([x, y]) => [x, Y + y, -1.15]), '#8a887f'); s.face([...stele].reverse().map(([x, y]) => [x, Y + y, -1.34]), '#77756d');
stele.forEach((p, i) => { const q = stele[(i + 1) % 6]; s.face([[p[0], Y + p[1], -1.15], [p[0], Y + p[1], -1.34], [q[0], Y + q[1], -1.34], [q[0], Y + q[1], -1.15]], '#807e75'); });
// Red strokes of the three syllables on the tablet, drawn as plain bars.
const ink = (x, y, u, v) => { const d = Math.hypot(u - x, v - y), nx = -(v - y) / d * .012, ny = (u - x) / d * .012; s.face([[x - nx, Y + y - ny, -1.146], [u - nx, Y + v - ny, -1.146], [u + nx, Y + v + ny, -1.146], [x + nx, Y + y + ny, -1.146]].map(p => p), '#8c2d22'); };
const glyph = (cy, strokes) => strokes.forEach(([x, y, u, v]) => ink(-.1 + x * .02, cy + .1 - y * .02, -.1 + u * .02, cy + .1 - v * .02));
glyph(.68, [[2, 0, 4, 0], [0, 1.6, 6, 1.6], [1.5, 3, 4.5, 3], [4.5, 3, 4.5, 5], [4.5, 5, 1.5, 5], [1.5, 5, 1.5, 3], [8, 0, 8, 6], [8, 3, 10, 3], [2, 7, 2, 10], [2, 10, 9, 10]]);
glyph(.44, [[1, 0, 1, 5], [5, 0, 5, 5], [1, 2.5, 5, 2.5], [1, 5, 5, 5], [7, 0, 7, 6], [9.5, 0, 9.5, 6], [7, 3, 9.5, 3]]);
glyph(.2, [[1, 0, 6, 0], [6, 0, 2, 5], [8.5, 0, 8.5, 5], [6.3, 2.5, 8.5, 2.5], [2, 6.5, 8, 6.5], [8, 6.5, 8, 10], [8, 10, 2, 10], [2, 10, 2, 6.5]]);
// Offering candles in a windproof case.
for (const x of [-.7, .7]) { s.box(x, floor + 1.04, -.4, .22, floor + 1.3, .2, '#4a4640'); s.box(x, floor + 1.1, -.29, .1, floor + 1.22, .03, '#ffc46a', { glow: true }); }
// Loose stones and wind clipped azalea scrub at the foot.
range(18, i => { const a = .5 + i / 18 * 5.3, d = .5 + s.rng() * 1.6, p = at(a, d, 0); s.stone(p[0], -.5 - Math.cos(a) * .6 - s.rng() * .2, p[2], .5 + s.rng() * .5, .5, .5, tone(), { turn: i }); });
await s.save();
