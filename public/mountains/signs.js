// Signs and small works along the last stretch of a mountain trail: the guide post, the ribbons of hiking clubs, the ranger's board, the board at the
//   gate of a national park, the plain name board of a shelter. Words come from facts.js and season.js. All sizes, colours and layouts are ESTIMATES of
//   the common type (brown boards, cream letters); the ribbons carry no club name.
import { hash, tint } from '../nature/kit.js';
const { sin, cos, atan2, max, min, PI, abs } = Math;
const BROWN = [.36, .265, .19], CREAM = [.94, .91, .82], STEEL = [.52, .54, .55], WHITE = [.93, .93, .9], RED = [.74, .13, .1], GREEN = [.13, .35, .24], YELLOW = [.93, .76, .15];

/** A spot beside a way: the first of these steps from s towards its side that is free and not steep. s.dx, s.dz: the way's direction */
export function beside(s, env, dist, r = .3) {
  for (const [d, a] of [[dist, 0], [-dist, 0], [dist, 1.6], [-dist, 1.6], [dist + .7, -1.4], [-dist - .7, -1.4]]) {
    const x = s.x - s.dz * d + s.dx * a, z = s.z + s.dx * d + s.dz * a, y = env.H(x, z);
    if (abs(env.H(x + r, z) - env.H(x - r, z)) + abs(env.H(x, z + r) - env.H(x, z - r)) < r * 2.2 && env.free(x, z, r)) return { x, y, z, side: Math.sign(d) };
  }
  return null;
}
/** Pointed board from the post along local +x, words on both faces. o: far sculpt already placed by at(x, y, z, yaw) */
function arrow(o, out, x, y, z, yaw, hy, words, sub, tone) {
  const l = 1.02 + max(0, words.length - 7) * .06, h = .2, za = .06, zb = .095, col = tint(BROWN, tone), Q = [[-.16, 0], [l - .14, 0], [l, h / 2], [l - .14, h], [-.16, h]], F = (q, k) => [q[0], hy + q[1], k];
  o.at(x, y, z, yaw).quad(F(Q[0], zb), F(Q[1], zb), F(Q[3], zb), F(Q[4], zb), col).tri(F(Q[1], zb), F(Q[2], zb), F(Q[3], zb), col);
  o.quad(F(Q[1], za), F(Q[0], za), F(Q[4], za), F(Q[3], za), col).tri(F(Q[2], za), F(Q[1], za), F(Q[3], za), col);
  Q.forEach((q, j) => { const r = Q[(j + 1) % 5]; o.quad(F(q, za), F(r, za), F(r, zb), F(q, zb), tint(col, j > 1 && j < 4 ? 1.25 : .75)); });
  const ax = cos(yaw), az = -sin(yaw), nx = sin(yaw), nz = cos(yaw), w = min(l * .42, words.length * .038 + .02), u = (l - .16) / 2;
  for (const e of [1, -1]) {
    const k = e > 0 ? zb + .004 : za - .004, X = x + ax * u + nx * k, Z = z + az * u + nz * k;
    out.text(words, X, Z, nx * e, nz * e, w, y + hy + .092, .074, CREAM); out.text(sub, X, Z, nx * e, nz * e, min(.3, sub.length * .02 + .03), y + hy + .03, .046, CREAM);
  }
}
/** Post with one board for each goal in s.to [[name, distance words], ...] and a cap with the height of the summit */
export function* guidePost(s, env, out) {
  const p = beside(s, env, 1.6, .25); if (!p) return; const { x, y, z } = p, down = atan2(s.dx, s.dz) - PI / 2, { far, near } = out; yield;
  far.at(x, y, z, down).box(0, -.3, 0, .12, 2.7, .12, BROWN).box(0, 2.4, 0, .15, .06, .15, tint(BROWN, .8), { taper: .35, bottom: true });
  near.at(x, y, z).box(0, -.3, 0, .32, .33, .32, [.55, .54, .52], { taper: .85 });
  s.to.forEach(([name, km], i) => arrow(far, out, x, y, z, down + [0, .34, -.3][i], 1.98 - i * .25, name, km, .95 + .1 * i));
  yield; far.at(x, y, z, down + PI / 2).box(0, .95, .066, .3, .2, .012, GREEN, { bottom: true });
  const a = down + PI / 2; out.text(s.p.top, x + sin(a) * .075, z + cos(a) * .075, sin(a), cos(a), min(.13, s.p.top.length * .036), y + 1.05, .07, WHITE); out.text('해발 ' + Math.round(s.p.ele) + 'm', x + sin(a) * .075, z + cos(a) * .075, sin(a), cos(a), .11, y + .975, .05, WHITE);
  out.solid(x, z, .09, y + 2.4);
}
/** Ribbons of hiking clubs on the twigs of a bush beside the way: they flutter in the wind of the shared mesh */
export function* ribbons(s, env, out) {
  const p = beside(s, env, 1.7, .35); if (!p) return; const { far, near } = out, C = [YELLOW, [.9, .33, .12], WHITE, [.16, .38, .68], [.85, .2, .35], [.3, .62, .25]], bark = [.33, .27, .22];
  far.at(p.x, p.y, p.z, s.seed % 6); const tips = [];
  for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * PI, h = 1.5 + .5 * hash(s.seed, i, 1), q = [sin(a) * .55, h, cos(a) * .55]; far.bar([sin(a) * .06, -.1, cos(a) * .06], q, .022, .009, 4, bark); tips.push(q); yield; }
  for (let i = 0; i < 8; i++) {
    const q = tips[i % 5], t = .62 + .34 * hash(s.seed, i, 2), x = q[0] * t, y0 = q[1] * t, z = q[2] * t, l = .28 + .12 * hash(s.seed, i, 3), c = C[(i + s.seed) % 6], w = .02;
    near.at(p.x, p.y, p.z, s.seed % 6).mark(0, 0, v => min(1, max(0, (y0 - v[1]) / l)) * .5);
    for (const e of [1, -1]) near.quad(...[[-w, -l], [w, -l], [w, 0], [-w, 0]].map(([a, b]) => [x + a * e, y0 + b, z]), c);
  }
  near.mark();
}
/** Board on two posts. rows: [[words, height of the letters, colour], ...] from the top. w, h: size of the panel; edge: colour of its frame */
export function panel(out, x, y, z, yaw, w, h, foot, rows, { face = WHITE, edge = GREEN, post = STEEL, roof = false } = {}) {
  const { far } = out, nx = sin(yaw), nz = cos(yaw); far.at(x, y, z, yaw);
  for (const e of [-1, 1]) { far.box(e * (w / 2 + .04), -.35, 0, .07, foot + h + .42, .07, post); out.solid(x + cos(yaw) * e * w / 2, z - sin(yaw) * e * w / 2, .08, y + foot + h); }
  far.box(0, foot, 0, w, h, .04, face, { bottom: true }).box(0, foot + h - .17, .022, w, .17, .006, edge, { bottom: true });
  if (roof) far.quad([-w / 2 - .15, foot + h + .02, .34], [w / 2 + .15, foot + h + .02, .34], [w / 2 + .15, foot + h + .24, -.02], [-w / 2 - .15, foot + h + .24, -.02], tint(BROWN, .8)).quad([w / 2 + .15, foot + h + .02, -.38], [-w / 2 - .15, foot + h + .02, -.38], [-w / 2 - .15, foot + h + .24, -.02], [w / 2 + .15, foot + h + .24, -.02], tint(BROWN, .7));
  let v = foot + h - .025; rows.forEach(([t, k, col], i) => { v -= k; out.text(t, x + nx * (i ? .024 : .031), z + nz * (i ? .024 : .031), nx, nz, min(w * .46, t.length * k * .46), y + v, k, col || (i ? [.12, .12, .12] : WHITE)); v -= i ? .035 : .06; });
}
/** The ranger's board near the lower end of the built stretch: fire season, closed trails */
export function* seasonBoard(s, env, out) {
  const p = beside(s, env, 2, .6); if (!p) return; yield;
  const red = s.notice.warn; panel(out, p.x, p.y, p.z, atan2(s.dx, s.dz), 1.5, .95, .85, s.notice.rows, { edge: red ? RED : GREEN });
}
