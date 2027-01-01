// The body of a greenhouse: walls with their side curtains, the arched roof, the two ends. It runs with the ground from end to end, so a house on level land has some
// 30 triangles however long it is. Colours of film, quilts and nets by age and hour. ESTIMATED: all colours.
import { mix, tint } from '../../nature/kit.js';
import { sheet } from '../../countryside/hill/frame.js';
import { face } from '../../countryside/village/forms.js';

const FILMS = [[.77, .81, .81], [.74, .78, .78], [.65, .69, .68], [.62, .7, .68]]; // new, new, a few years old, greenish
const DUST = [.6, .59, .53];
const QUILT = [.27, .28, .29];
const NET = [.17, .19, .19];
const LIGHT = [1, .77, .42];
export const SKIRT = .35;     // metres of film that always stay at the ground
export const TOP = 1.35;      // the curtain of a high wall is rolled up to here
const STRAIGHT = .3;          // metres the ground may leave the line between two hoops
const STEEP = [.16, 1.5];     // rise along a house, and metres of fall across it, that nobody builds on

/** Where the ground has to be asked: ends and what lies between where it is not even. [{ u, y (middle), low }], or null where it is too steep */
export function stations(f, long, wide) {
  const at = u => {
    const h = [-1, 0, 1].map(e => f.ground(u, e * wide / 2));
    return { u, y: (h[0] + h[1] + h[2]) / 3, low: Math.min(...h), fall: Math.max(...h) - Math.min(...h) };
  };
  const n = Math.max(1, Math.ceil(long / 12));
  const all = Array.from({ length: n + 1 }, (_, i) => at((i / n - .5) * long));
  if (all.some((p, i) => !Number.isFinite(p.y) || p.fall > STEEP[1] + wide * .03 || i && Math.abs(p.y - all[i - 1].y) > STEEP[0] * long / n)) return null;
  const keep = [0, n];
  for (let more = true; more;) { // the point furthest off the line joins it
    more = false;
    keep.sort((a, b) => a - b);
    for (let k = 1; k < keep.length && !more; k++) {
      const [a, b] = [keep[k - 1], keep[k]];
      let [worst, off] = [0, STRAIGHT];
      for (let i = a + 1; i < b; i++) {
        const d = Math.abs(all[i].y - all[a].y - (all[b].y - all[a].y) * (i - a) / (b - a));
        if (d > off) [worst, off] = [i, d];
      }
      if (worst) {
        keep.push(worst);
        more = true;
      }
    }
  }
  return keep.map(i => all[i]);
}

/** Height of the floor at u between the stations */
export function floorAt(S, u) {
  let i = 1;
  while (i < S.length - 1 && S[i].u < u) i++;
  const [a, b] = [S[i - 1], S[i]];
  return a.y + (b.y - a.y) * (u - a.u) / (b.u - a.u || 1);
}

/** { roof, wall, glow } of a house. look: its film, now: climateOf(), quilt: whether the quilt lies outside */
export function coloursOf(look, now, quilt) {
  const film = mix(FILMS[look & 3], DUST, .06 * (look >> 2 & 3));
  let roof = film;
  if (now.covered) roof = quilt ? QUILT : mix(film, QUILT, .38); // inside it is seen through the film
  if (now.shaded) roof = mix(film, NET, .8);
  const glow = now.lit && !now.covered ? .5 : now.lit && !quilt ? .28 : 0;
  return { roof: glow ? mix(roof, LIGHT, .55) : roof, wall: glow ? mix(film, LIGHT, .55) : now.covered && !quilt ? mix(film, QUILT, .2) : film, glow };
}

/** Upright piece of wall along u at v from y0 to y1 over the floor; y0 null: from below the ground. side: 1 or -1, the way it looks */
export function wall(S, P, v, y0, y1, side, colour) {
  for (let i = 1; i < P.length; i++) {
    const [a, b] = [P[i - 1], P[i]];
    const foot = p => (y0 === null ? p.low - .3 : p.y + y0);
    face(S, [[a.u, foot(a), v], [b.u, foot(b), v], [b.u, b.y + y1, v], [a.u, a.y + y1, v]], colour, [0, 0, side]);
  }
}

/** The arch from eaves to eaves. L: [[v, y] ...] */
export const roof = (S, P, L, colour) => sheet(S, P.map(p => L.map(([v, y]) => [p.u, p.y + y, v])), colour);

/** The end of a house at a station. side: -1 or 1 along u */
export function end(S, p, L, side, colour) {
  const [a, b] = [L[0][0], L.at(-1)[0]];
  face(S, [[p.u, p.low - .3, a], ...L.map(([v, y]) => [p.u, p.y + y, v]), [p.u, p.low - .3, b]], colour, [side, 0, 0]);
}

/** Both long sides with the curtain rolled up `open` metres over the skirt */
export function sides(S, P, half, eaves, open, colour) {
  for (const e of [-1, 1]) {
    if (open < .05) wall(S, P, e * half, null, eaves, e, colour);
    else {
      wall(S, P, e * half, null, SKIRT, e, tint(colour, .9));
      const top = Math.min(SKIRT + open, eaves - .08, TOP);
      wall(S, P, e * half, top, eaves, e, colour);
    }
  }
}

/** What stops walkers and cars, from station to station */
export function blockHouse(f, out, P, wide, high) {
  for (let i = 1; i < P.length; i++) {
    const [a, b] = [P[i - 1], P[i]];
    const pts = [[a.u, -1], [b.u, -1], [b.u, 1], [a.u, 1]].map(([u, e]) => f.world(u, e * wide / 2));
    const [xs, zs] = [0, 1].map(k => pts.map(p => p[k]));
    out.coll.push({ pts: new Float32Array(pts.flat()), x0: Math.min(...xs), z0: Math.min(...zs), x1: Math.max(...xs), z1: Math.max(...zs), top: Math.max(a.y, b.y) + high });
  }
}
