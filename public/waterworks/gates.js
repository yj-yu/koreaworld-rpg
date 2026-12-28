// The leaf of a gate as one moving piece. Its origin is the middle of the sill, +x along the crest, +z downstream, y up. raise() says how it moves.
//   tainter, radial  a skin bent round a pivot, held by arms: it swings up         lift   a straight box on rollers: it is pulled up between the piers
//   sector           a drum that turns up out of the bed and hides in it          flap   a plate hinged at its foot: it lies down
//   Kinds and sizes are documented (public/data/waterworks). ESTIMATED: thickness, ribs and the radius of the skin (1.15 times the height).
import { maker } from '../industry/kit.js';
import { tint } from '../nature/kit.js';
import { GATE, STEEL, face } from './palette.js';

const { sin, cos, min, max, round } = Math;

function curved(S, w, h, col, low) {
  const R = h * 1.15;
  const py = h * .55; // the pivot over the sill
  const at = t => { const y = -.05 + t * h; const u = (y - py) / R; return [y, R - R * Math.sqrt(max(0, 1 - u * u))]; };
  const N = low ? 3 : 5;
  for (let i = 0; i < N; i++) {
    const [y0, z0] = at(i / N);
    const [y1, z1] = at((i + 1) / N);
    const q = z => [[-w / 2, y0, z0 + z], [w / 2, y0, z0 + z], [w / 2, y1, z1 + z], [-w / 2, y1, z1 + z]];
    face(S, q(0), [0, 0, -1], col);
    face(S, q(.35), [0, 0, 1], tint(col, .86));
    S.box(0, y0 + .1, z0 + .55, w, .18, .5, tint(col, 1.12), { bottom: true });
  }
  const [, zt] = at(1);
  S.box(0, h - .06, zt + .17, w, .14, .5, tint(col, 1.2));
  for (const e of [-1, 1]) for (const t of [.2, .8]) {
    const [y, z] = at(t);
    S.bar([e * w * .36, y, z + .3], [e * w * .44, py, R * .92], .2, .28, 4, tint(col, .8));
  }
}
function straight(S, w, h, col, low) {
  const deep = max(.5, min(3.2, w * .05));
  S.box(0, 0, 0, w, h, deep * .4, col, { bottom: true, top: tint(col, 1.15) });
  const rows = max(2, round(h / 2));
  for (let i = 0; i < rows; i++) S.box(0, (i + .35) * h / rows, deep * .45, w, .28, deep * .6, tint(col, 1.1), { bottom: true });
  if (low) return;
  const n = round(w / 5);
  for (let i = 0; i <= n; i++) S.box((i / n - .5) * (w - .4), .1, deep * .45, .24, h - .2, deep * .5, tint(col, .86));
}
function flap(S, w, h, col) {
  const lean = h * .35; // it leans into the water below
  const q = z => [[-w / 2, 0, z], [w / 2, 0, z], [w / 2, h, z + lean], [-w / 2, h, z + lean]];
  face(S, q(0), [0, .3, -1], col).box(0, h - .1, lean + .1, w, .2, .35, tint(col, 1.2));
  face(S, q(.3), [0, -.3, 1], tint(col, .82));
  const n = max(2, round(w / 8));
  for (let i = 0; i <= n; i++) S.bar([(i / n - .5) * (w - .8), h * .6, lean * .6 + .3], [(i / n - .5) * (w - .8), .1, h * .9], .09, .13, 5, STEEL);
}
function drum(S, w, h, col, low) {
  const N = low ? 4 : 7;
  const at = i => { const a = i / N * 1.5; return [h * sin(a), h * 1.1 * (1 - cos(a))]; };
  for (let i = 0; i < N; i++) {
    const [y0, z0] = at(i);
    const [y1, z1] = at(i + 1);
    face(S, [[-w / 2, y0, z0], [w / 2, y0, z0], [w / 2, y1, z1], [-w / 2, y1, z1]], [0, .4, -1], tint(col, .92 + .05 * i));
  }
  face(S, [[-w / 2, h, h * 1.02], [w / 2, h, h * 1.02], [w / 2, 0, h * .5], [-w / 2, 0, h * .5]], [0, -.2, 1], tint(col, .75));
  for (const e of [-1, 1]) S.box(e * (w / 2 - .15), 0, h * .5, .3, h * .96, h * .8, STEEL, { taper: .7 });
}
const DRAW = { tainter: curved, radial: curved, lift: straight, flap, sector: drum };

export function leaf(kind, w, h, low) {
  const S = maker();
  S.move(1);
  DRAW[kind](S, w, h, GATE[kind], low);
  return S.end();
}

/** Offset [x, y, z, turn, pivot x, pivot z] of a leaf that stands open by a share of 0 to 1. The buffer is filled again and again */
export function raise(kind, h, open, out) {
  out.fill(0);
  if (kind === 'flap' || kind === 'sector') out[1] = -h * open;
  else {
    out[1] = h * 1.05 * open;
    if (kind !== 'lift') out[2] = h * .32 * open * open; // the skin swings round its pivot, away from the lake
  }
  return out;
}
