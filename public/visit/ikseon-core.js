// Ikseon-dong: where the lanes run and the rules of the three things to do. No drawing here, tests/visit-ikseon.mjs runs it in node.
// Lanes: centre lines of the gaps between the houses of the game's own chunks 2_-2 (OpenStreetMap contributors, ODbL), metres
//   east and south of the map origin. The road lines of the map run up to 2 m beside them. [name, width, points]
// Prices, cooking times and what the claw holds are estimates. A 2019 blog had 14,000 won for a serving of galmaegisal here, a city
//   magazine of 2018 had 500 won a game in the arcade.
export const LANES = [
  ['grill', 2.4, [1116.6, -743.3], [1126.3, -748.5]],
  ['top', 8.4, [1010, -801], [1040, -801.5], [1087, -802.6]],
  ['a', 2.6, [1014.9, -800.5], [1015.0, -781], [1015.3, -760], [1015.7, -736], [1016.1, -706]],
  ['b', 2.4, [1037.6, -800], [1037.9, -780], [1038.2, -763], [1038.3, -743], [1038.1, -712]],
  ['c', 2.1, [1071.6, -800], [1071.8, -792], [1072.6, -768], [1073.3, -744], [1073.8, -737]],
  ['d', 2.8, [1088.2, -800], [1089.8, -787.3], [1098.9, -769.8], [1110, -745.5]],
  ['e', 2.1, [1099.4, -803.7], [1107.4, -789.9], [1111.6, -783], [1119.3, -769], [1124.7, -758.2]],
];
export const PRICE = { meat: 17000, cafe: 12000, claw: 1000 };
export const HOURS = { meat: [14, 24], cafe: [11, 22.5], claw: [10, 24] };
export const open = (what, h) => h >= HOURS[what][0] && h < HOURS[what][1];

// ---- meat on charcoal. A piece has two sides; only the lower one takes heat. 0 raw, 1 just right, past 1.45 black.
// Real slices of this size need about a minute a side. Here it goes six times as fast.
export const DONE = .72, BLACK = 1.45, BEST = [.85, 1.25];
export const newPiece = i => ({ side: 0, heat: [0, 0], rate: [.105, .125, .098, .118, .110][i % 5], turns: 0, state: 'grill' });
export function cook(p, dt) { if (p.state === 'grill') p.heat[p.side] = Math.min(2, p.heat[p.side] + p.rate * dt); return p; }
export function turn(p) { p.side ^= 1; p.turns++; return p; }
export const done = p => p.heat[0] >= DONE && p.heat[1] >= DONE, burnt = p => Math.max(...p.heat) >= BLACK;
const good = h => h >= BEST[0] && h <= BEST[1];
/** what the piece is worth to the tongue: 3 perfect, 2 fine, 1 black, 0 still raw */
export const taste = p => !done(p) ? 0 : burnt(p) ? 1 : good(p.heat[0]) && good(p.heat[1]) ? 3 : 2;
/** What a hand with tongs would do now: ['eat' | 'turn' | 'wait', piece number] */
export function next(list) {
  const on = list.map((p, i) => [p, i]).filter(q => q[0].state === 'grill'); if (!on.length) return ['end', -1];
  const eat = on.filter(q => done(q[0])).sort((a, b) => Math.max(...b[0].heat) - Math.max(...a[0].heat))[0]; if (eat) return ['eat', eat[1]];
  const q = on.sort((a, b) => b[0].heat[b[0].side] - a[0].heat[a[0].side] || a[1] - b[1])[0]; return [q[0].heat[q[0].side] > .3 ? 'turn' : 'wait', q[1]];
}
/** 0 to 3 stars for a finished plate */
export const stars = marks => { const n = marks.length; if (!n) return 0; const m = marks.reduce((a, b) => a + b, 0) / n; return m >= 2.75 ? 3 : m >= 1.9 ? 2 : 1; };

// ---- claw machine: u right, v away from the player, metres from the middle of the box
export const BOX = .27, SPEED = .20, TIME = 20;
export const steer = (c, x, z, dt) => { const n = Math.hypot(x, z) || 1; c.u = Math.max(-BOX, Math.min(BOX, c.u + x / n * SPEED * dt)); c.v = Math.max(-BOX, Math.min(BOX, c.v + z / n * SPEED * dt)); return c; };
export function toys(rnd) {
  const out = []; for (let i = 0; i < 300 && out.length < 8; i++) { const t = { u: (rnd() - .5) * 2 * BOX * .92, v: (rnd() - .5) * 2 * BOX * .92, c: out.length }; if (t.u < -.10 && t.v < -.10) continue; if (out.every(o => Math.hypot(o.u - t.u, o.v - t.v) > .135)) out.push(t); } return out;
}
/** The claw goes down: which toy it touches, and how far up the toy comes, 1: all the way and out. luck 0..1 */
export function grab(c, list, luck) {
  let best = -1, d = .075; list.forEach((t, i) => { const q = Math.hypot(t.u - c.u, t.v - c.v); if (!t.gone && q < d) { d = q; best = i; } });
  if (best < 0) return { toy: -1, lift: 0 }; const hold = Math.max(.15, 1 - d / .075 * .85); return { toy: best, lift: luck <= hold ? 1 : .25 + .5 * hold };
}
