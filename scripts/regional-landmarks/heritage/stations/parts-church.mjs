// Shared by the churches of this group: a gabled hall with pierced walls, pointed windows with lights and small arched heads,
// gabled porches with an arched entrance. Outlines and walls come from ../churches-east/parts-walls.mjs, front +z.
import { box, fill, pierce, spans, surround, turn } from '../churches-east/parts-walls.mjs';
import { sill } from '../churches-east/parts-openings.mjs';
import { range } from './parts-site.mjs';

const { PI, max, min } = Math;
/** Walls of a hall under a gable roof: half width X, from z0 to z1. holes = { s, e, n, w }. skin(f, P, holes, side) dresses a wall. Returns the frames. */
export function gabledHall(k, { X, z0, z1, base = -3, eave, ridge, hex, holes = {}, t = .3, skip = '', skin = null }) {
  const m = (z0 + z1) / 2, L = (z1 - z0) / 2, end = [[-X, base], [X, base], [X, eave], [0, ridge], [-X, eave]];
  const F = { s: k.at(0, z1), e: k.at(X, m, PI / 2), n: k.at(0, z0, PI), w: k.at(-X, m, -PI / 2) };
  for (const [s, f] of Object.entries(F)) if (!skip.includes(s)) { const P = 'sn'.includes(s) ? end : box(0, base, 2 * L, eave - base), H = holes[s] ?? []; pierce(f, P, H, hex, { t }); skin?.(f, P, H, s); }
  return F;
}
/** Pointed or round headed window: glass, mullions for n lights, a small pointed head over each light, cross bars at heights of rows (0..1 up to the springing). */
export function lights(f, P, spring, { n = 3, rows = [.33, .66], glass = '#3a4750', head = glass, frame = '#e8e6df', lit = false, d = .2, bar = .06, edge = .08, heads = true, trim = null, tw = .15, td = .05, sillHex = null } = {}) {
  const us = P.map(p => p[0]), a = min(...us), b = max(...us), y0 = min(...P.map(p => p[1])), w = (b - a) / n, z = -d + .04, c = f.v(frame, .02), bk = lit ? 2 : 1;
  const stroke = (p, q, r, e = z) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = -(q[1] - p[1]) / L * r / 2, ny = (q[0] - p[0]) / L * r / 2; f.poly([[p[0] - nx, p[1] - ny, e], [q[0] - nx, q[1] - ny, e], [q[0] + nx, q[1] + ny, e], [p[0] + nx, p[1] + ny, e]], c); };
  fill(f, box((a + b) / 2, y0, b - a, spring - y0), -d, glass, bk); fill(f, [[a, spring], [b, spring], ...P.filter(p => p[1] > spring + 1e-6)], -d, head, bk);
  if (edge) surround(f, inward(P, edge), edge, .05, frame, { closed: true, base: -d + .02, flat: true });
  range(n - 1, i => { const u = a + w * (i + 1), [s] = spans(turn(P), u); if (s) stroke([u, s[0]], [u, s[1]], bar); });
  for (const t of rows) stroke([a, y0 + (spring - y0) * t], [b, y0 + (spring - y0) * t], bar, z + .005);
  if (heads) range(n, i => { const u = a + w * i, m = u + w / 2, r = w * .62, at = q => spans(turn(P), q)[0]?.[1] ?? spring, top = min(spring + r, at(m) - .04); stroke([u, spring], [u + w * .14, spring + (top - spring) * .62], bar * .8); stroke([u + w * .14, spring + (top - spring) * .62], [m, top], bar * .8); stroke([m, top], [u + w * .86, spring + (top - spring) * .62], bar * .8); stroke([u + w * .86, spring + (top - spring) * .62], [u + w, spring], bar * .8); });
  if (trim) surround(f, P, tw, td, trim); if (sillHex) sill(f, (a + b) / 2, y0, b - a + .3, sillHex);
}
const inward = (P, w) => { const x = P.reduce((s, p) => s + p[0], 0) / P.length, ys = P.map(p => p[1]), m = (min(...ys) + max(...ys)) / 2, a = max(...P.map(p => Math.abs(p[0] - x))), h = (max(...ys) - min(...ys)) / 2; return P.map(([u, y]) => [x + (u - x) * (1 - w / a), m + (y - m) * (1 - w / h)]); };
/** Porch with a gabled front and one arched opening H (outline in the frame of its front), W wide, d deep. Returns the frame of its front. */
export function gabledPorch(k, x, z, { W, d, eave, ridge, hex, H, roof, plinth = null, t = .22, inner = hex }) {
  const f = k.at(x, z + d), X = W / 2; pierce(f, [[-X, -1.5], [X, -1.5], [X, eave], [0, ridge], [-X, eave]], [H], hex, { t });
  for (const s of [-1, 1]) {
    k.at(x + s * X, z + d / 2, s * PI / 2).poly([[-d / 2, -1.5, 0], [d / 2, -1.5, 0], [d / 2, eave, 0], [-d / 2, eave, 0]], hex); k.at(x + s * (X - t), z + d / 2, -s * PI / 2).poly([[-d / 2, 0, 0], [d / 2, 0, 0], [d / 2, eave, 0], [-d / 2, eave, 0]], k.v(inner, .02).map(v => v * .75));
    const o = .12, y = eave - o * (ridge - eave) / X, A = [x + s * (X + o), y + .05, z + d + o], B = [x + s * (X + o), y + .05, z], T = [x, ridge + .05, z + d + o], U = [x, ridge + .05, z], up = p => [p[0], p[1] + .07, p[2]], Q = [A, B, U, T].map(up); k.poly(s > 0 ? Q : Q.reverse(), roof); const e = [A, T, up(T), up(A)]; k.poly(s < 0 ? e : e.reverse(), roof); const g = [B, A, up(A), up(B)]; k.poly(s < 0 ? g : g.reverse(), roof);
  }
  if (plinth) for (const s of [-1, 1]) k.box(x + s * (X - t / 2) - t / 2 - .04, x + s * (X - t / 2) + t / 2 + .04, -1.5, .42, z, z + d + .05, plinth, { skip: 'nb' });
  return f;
}
