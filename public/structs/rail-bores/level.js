// Heights of a tunnel. The map gives none: the floor runs straight between the drawn tracks at the two mouths, no steeper
// than a railway is built, and a mouth is only opened where the hill of the game really covers the tube (all estimates).
import { chain, place, tubeAxis } from './axis.js';
import { MOUTH, SURVEYED } from './codec.js';
const { max, min } = Math;
export const STEEPEST = .035, SINGLE = 7.2, DOUBLE = 8.4; // crown over the track bed: contact wire and its carrier fit below
const ROOF = .8, LOOK = 70, HOOD = 110, SAMPLE = 3;

// Metres of tube in front of the hill, or -1 where the ground does not climb over the crown within reach.
export function coverAt(at, length, crown, ground, reach) {
  for (let s = 0; s <= min(reach, length); s += SAMPLE) {
    const p = at(s), g = ground(p.x, p.z);
    if (g == null) return -1;
    if (g - p.y > crown + ROOF) return max(2, s);
  }
  return -1;
}

// Does the ground climb over a tube that goes in level at mouth e? Asked before anything is dug.
export function hillBehind(t, e, level, ground) {
  const P = tubeAxis(t.tracks), D = chain(P), L = D.at(-1);
  return coverAt(s => ({ ...place(P, D, e ? L - s : s), y: level }), L, t.tracks.length > 1 ? DOUBLE : SINGLE, ground, LOOK) >= 0;
}

// t: a record of the table. bed(x, z): height of the drawn track that ends here, or null. ground(x, z): the terrain without
// openings, null while none is loaded. known(e): what memory.js has of mouth e, for one that is not drawn. Returns null where no tunnel should be drawn, otherwise
// { t, P, D, L, crown, y(s), cover: [m, m] (-1: that mouth is not open), lines: [[x, z, y], ...] per track, its .runs the part between the drawn pieces }.
export function layBore(t, bed, ground, known = () => null) {
  const P = tubeAxis(t.tracks), D = chain(P), L = D.at(-1), crown = t.tracks.length > 1 ? DOUBLE : SINGLE;
  if (!(L > 20)) return null;
  // where the drawn piece of a track ends, and how deep in the tube that is
  const lead = (i, e) => t.leads?.[i]?.[e] || 0, tip = (T, i, e) => e ? T[T.length - 1 - lead(i, 1)] : T[lead(i, 0)];
  const deep = e => max(0, ...t.tracks.map((T, i) => { const d = chain(T); return e ? d.at(-1) - d[T.length - 1 - lead(i, 1)] : d[lead(i, 0)]; }));
  const mouth = e => {
    const drawn = t.tracks.map((T, i) => bed(...tip(T, i, e))).filter(v => v != null);
    return drawn.length ? drawn.reduce((a, b) => a + b, 0) / drawn.length : known(e)?.y ?? null;
  };
  let ya = mouth(0), yb = t.kind === MOUTH ? null : mouth(1);
  if (ya == null && yb == null) return null;
  ya ??= yb; yb ??= ya;
  // A step that no railway could climb is an error of the terrain at the mouths: it is taken up close to them.
  // The leads were drawn level with the mouth (approach.js), so the floor is level that far.
  const fa = min(L / 3, deep(0)), fb = min(L / 3, deep(1)), M = L - fa - fb;
  const rise = max(-STEEPEST * M, min(STEEPEST * M, yb - ya)), rest = (yb - ya - rise) / 2, ramp = min(80, M / 2);
  const y = q => { const s = max(0, min(M, q - fa)); return ya + rise * s / M + rest * min(1, s / ramp) + rest * max(0, 1 - (M - s) / ramp); };
  const from = s => ({ ...place(P, D, s), y: y(s) }), back = s => from(L - s);
  // a mouth out of sight keeps the look it had; one never seen counts as a hill, or nothing would be drawn inside
  const out = [0, 1].map(e => t.kind === MOUTH && e ? false : ground(...P.at(e ? -1 : 0)) == null), cover = [from, back].map((at, e) => t.kind === MOUTH && e ? -1 : out[e] ? known(e)?.cover ?? -1 : coverAt(at, L, crown, ground, LOOK));
  if (cover[0] < 0 && cover[1] < 0 && !(out[0] && out[1] && (known(0)?.y ?? known(1)?.y) != null)) return null;
  // one side is a hill: the tube has another end, even where the ground is too low for it
  if (t.kind !== MOUTH) for (const e of [0, 1]) if (cover[e] < 0) {
    const p = P.at(e ? -1 : 0);
    if (ground(...p) != null) cover[e] = coverAt(e ? back : from, L / 2, crown, ground, t.kind === SURVEYED ? HOOD : LOOK + 20);
  }
  // the grade changes at the two ramps, so the lines get a point there
  const lines = t.tracks.map((T, i) => {
    const d = chain(T), l = d.at(-1) || 1, stops = [...new Set([...d, ...[fa, fa + ramp, L - fb - ramp, L - fb].map(s => l * s / L)])].sort((p, q) => p - q);
    const out = stops.map(s => { const k = d.indexOf(s), p = k >= 0 ? T[k] : (q => [q.x, q.z])(place(T, d, s)); return [p[0], p[1], y(L * s / l)]; });
    out.runs = out.slice(stops.indexOf(d[lead(i, 0)]), stops.indexOf(d[T.length - 1 - lead(i, 1)]) + 1); // the part no piece of the map covers
    return out;
  });
  return { t, P, D, L, crown, y, cover, lines };
}
