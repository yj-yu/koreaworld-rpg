// Lost Valley: the road of the amphibious vehicle past giraffes and zebras, and its ride through the water past the rhinos and the camels.
// ESTIMATED: heights, banks, shelters and the hut; the mapped water is up to twice as wide.
import { GLASS, WALL, bar, box, lathe, max, min } from './kit.mjs';
import { house } from './houses.mjs';
import { floorOf } from './park-buildings.mjs';
import { FENCES, RACKS, ROCKS, SHADE } from './safari-layout.mjs';
import { rock } from './safari-rocks.mjs';
import { AT, valleyRoad } from './tour-routes.mjs';
import { besides, fence, gate, platform, road, stops } from './tour-road.mjs';

const near = ([x, z]) => [x - AT[0], z - AT[1]];
const WATER = 4.4, BANK = 1.5; // half the width of the water, width of its rim
const GATES = [[12, '#4f7f5c'], [130, '#c98a35'], [206, '#4f7f5c'], [330, '#c98a35'], [404, '#4f7f5c']];
/** Building 614628757 of OpenStreetMap */
export const STATION = [[651.1, 189.5], [639.3, 184.8], [638.3, 187.2], [632.3, 184.8], [631.5, 186.7], [625.1, 184.2], [620.9, 194.6], [640.8, 202.6], [643.2, 196.4], [647.6, 198.2]].map(near);

/** Water at one level between banks of earth and stone */
function channel(b, { P, g, wet }) {
  const at = besides(P), { from, to, level } = wet, flatAt = (i, w, h) => { const p = at(i, w); return [p[0], level + h, p[2]]; }, STONE = ['#8f7d63', '#a08c6e', '#857357'];
  const S = stops(P).filter(i => i > from && i < to), marks = [from, ...S, to];
  for (let m = 0; m + 1 < marks.length; m++) {
    const i = marks[m], e = marks[m + 1];
    b.pushQuad(GLASS, flatAt(i, WATER, 0), flatAt(e, WATER, 0), flatAt(e, -WATER, 0), flatAt(i, -WATER, 0), '#5f9f98');
    for (const s of [-1, 1]) {
      const rim = m => .3 + .25 * Math.abs(Math.sin(m * 1.7 + s)), low = m => { const p = flatAt(m, s * (WATER + BANK + 1.2), 0); return [p[0], min(g(p[0], p[2]) - 1, level - .6), p[2]]; };
      const strips = [[flatAt(i, s * WATER, -.4), flatAt(e, s * WATER, -.4), flatAt(e, s * (WATER + .3), rim(e)), flatAt(i, s * (WATER + .3), rim(i))], [flatAt(i, s * (WATER + .3), rim(i)), flatAt(e, s * (WATER + .3), rim(e)), flatAt(e, s * (WATER + BANK), rim(e) - .1), flatAt(i, s * (WATER + BANK), rim(i) - .1)], [flatAt(i, s * (WATER + BANK), rim(i) - .1), flatAt(e, s * (WATER + BANK), rim(e) - .1), low(e), low(i)]];
      for (const q of strips) b.pushQuad(WALL, ...(s > 0 ? q.reverse() : q), STONE[(m * 2 + (s > 0)) % 3]);
    }
  }
  // the water ends in a sill on both sides of the ramp
  for (const [i, d] of [[from, 1], [to, -1]]) for (const s of [-1, 1]) { const p = flatAt(i, s * 2.7, .35), q = flatAt(i, s * (WATER + BANK), .35); bar(b, p, q, .5, STONE[1], { caps: true }); lathe(b, q[0], q[2], [[1.1, level - 1.5], [.9, level + .5], [0, level + 1 + .1 * d]], STONE, { sides: 6, smooth: false }); }
}
/** Hut roof on four posts */
function shade(b, [x, z], g, r, high, hex) {
  const y = max(...[[-r, -r], [r, -r], [r, r], [-r, r]].map(([u, v]) => g(x + u, z + v)));
  for (const u of [-1, 1]) for (const v of [-1, 1]) bar(b, [x + u * r, g(x + u * r, z + v * r) - 1.3, z + v * r], [x + u * r, y + high, z + v * r], .16, '#7a5a38');
  lathe(b, x, z, [[r * 1.7, y + high - .3], [r * .8, y + high + .9], [.1, y + high + 1.7]], [hex, '#a8895a'], { sides: 10 }); lathe(b, x, z, [[.1, y + high + 1.5], [r * 1.7, y + high - .4]], '#6d5436', { sides: 10 });
}
export function lostValley(b) {
  const R = valleyRoad(), { P, g, wet } = R, under = i => i > wet.from + 4 && i < wet.to - 4;
  road(b, R, under);
  channel(b, R);
  for (const [i, hex] of GATES) gate(b, R, i, hex);
  for (const r of ROCKS) if (r.part === 'valley') rock(b, r, g, AT);
  for (const line of FENCES.valley) fence(b, line.map(near), R);
  for (const p of RACKS) { const [x, z] = near(p), y = g(x, z); bar(b, [x, y - 1.3, z], [x, y + 4.4, z], .17, '#7a5a38'); box(b, x - .8, x + .8, y + 3.7, y + 4.3, z - .5, z + .5, '#c9a65c'); }
  shade(b, near(SHADE), g, 2.6, 4.4, '#b59768');
  const { y, below } = floorOf(STATION, g); house(b, STATION, y, below, 'village', 3);
  platform(b, R, P.length - 12, 10, 1, '#4f6f4a');
}
export const stationTop = () => floorOf(STATION, valleyRoad().g).y + 4.8;
