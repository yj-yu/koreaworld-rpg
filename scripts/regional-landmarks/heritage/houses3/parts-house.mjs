// What every compound of this group repeats: a range on its own base, a way through a range, bays built in tiers.
import { base, C, flight, quad } from '../houses2/parts-site.mjs';
import { wing } from '../houses2/parts-wing.mjs';

export const hp = Math.PI / 2;

/**
 * A wing on its base. m: how far the base reaches past the walls [left, right, front, back], ground: level the stones start at, or one by side of the base.
 * steps: { at, w } steps before the front at at along the range, rock: look of the base stones. Everything else goes to wing().
 */
export function house(s, { m = [0.8, 0.8, 1, 0.7], ground = 0, faces = 'sew', steps, rock = {}, build = wing, y = 0.4, ...o }) {
  const w = build(s, { y, ...o }), [l, r, f, b] = m, level = typeof ground === 'number' ? { s: ground, e: ground, w: ground, n: ground } : ground;
  base(s, w.f, -w.X - l, w.X + r, -w.Z - b, w.Z + f, y, { faces, bottom: level, ...rock });
  for (const { at, w: wide = 1.4 } of [steps ?? []].flat()) flight(s, w.f.at(at, w.Z + f), wide, y, level.s ?? 0, { rise: 0.21, hex: rock.step ?? '#a59c8c' });
  return w;
}

/** A plain range of stores and rooms, one bay deep, its ends gabled. */
export const store = (s, { bx, D = 2.5, plain, ...o }) => house(s, { bx, bz: [D], ends: ['gable', 'gable'], out: [0.7, 0.7], over: 0.95, rise: 1.5, up: 0.05, H: 2.4, spare: true, faces: 's', m: [0.5, 0.5, 0.8, 0.5], n: [plain], e: [plain], w: [plain], ...o });

/** Way through bay i of a range built with solid: false and that bay open on both sides: walls beside it, two leaves folded back, collision of the rest. */
export function through(s, w, i, { fill, leaf = C.board, open = 1.35, top = 2.3 } = {}) {
  const P = w.S.s.P, a = P[i], b = P[i + 1], { f, y, Z } = w, half = (b - a) / 2 - 0.14;
  for (const [x0, x1] of [[P[0], a], [b, P.at(-1)]]) if (x1 - x0 > 0.1) s.block(f, x0, x1, -Z, Z, w.plate);
  for (const [x, q] of [[a, 1], [b, -1]]) {
    fill(f.at(x, 0, q * hp), -Z, Z, y, w.top - 0.3);
    const g = f.at(x + q * 0.13, Z - 0.35, q > 0 ? -open : Math.PI + open); g.box(0, half, y + 0.12, y + top - 0.25, -0.035, 0.035, leaf, { skip: 'b', amt: 0.1 });
  }
  f.box(a, b, y + top - 0.22, y + top - 0.04, Z - 0.42, Z - 0.26, C.timber, { skip: 'ew' });
}

/** Bay in tiers from the floor up: [share of the height, colour] plain, or [share, colour, 'bars'] a dark opening behind upright bars. Laths lie between them. */
export const tiers = (list, { wood = C.timber, split = 1 } = {}) => (f, x0, x1, y0, y1) => {
  let y = y0; const H = y1 - y0, c = f.v(wood, 0.06);
  list.forEach(([share, hex, kind], i) => {
    const t = y + H * share, n = Math.round((x1 - x0) / 0.17);
    quad(f, x0, x1, y, t, kind ? -0.02 : 0, f.v(kind ? '#2c241d' : hex, 0.04));
    if (kind) for (let j = 1; j < n; j++) { const x = x0 + (x1 - x0) * j / n; quad(f, x - 0.028, x + 0.028, y, t, 0.02, c); }
    if (i) quad(f, x0, x1, y - 0.055, y + 0.055, 0.05, c); y = t;
  });
  for (let i = 1; i < split; i++) { const x = x0 + (x1 - x0) * i / split; quad(f, x - 0.05, x + 0.05, y0 + H * list[0][0], y1, 0.045, c); }
};

/** Flat stones to step up from, along the front of a range. */
export const treads = (w, xs, { d = 0.75, h = 0.24, L = 1.1, hex = '#a39a8a' } = {}) => xs.forEach(x => w.f.box(x - L / 2, x + L / 2, w.y - 0.05, w.y + h, w.Z + d - 0.45, w.Z + d, hex, { amt: 0.14 }));
