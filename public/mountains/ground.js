// The ground cover round the summits. The satellite cover of the game (40 m cells) wraps every top in tall wood; real high tops are bare rock, grass or scrub.
//   Works on the cover of a terrain tile while app-ext/korea-stream.js makes it (heights stay): no draw, no triangle, fewer trees.
// How far a top is open follows from what the sources name there (peaks.js): fields of eulalia, azalea or grass, bare rock, a wooded earthen top with a small
//   clearing round the stone. Above about 1,400 m dwarf scrub takes over from the wood. ESTIMATES: all radii, the ragged edge.
import { PEAKS, xz } from './peaks.js';
import { SHELTERS } from './places.js';
import { topOf } from './top-rule.js';
import { hash } from '../nature/kit.js';
const { floor, hypot, min, max } = Math, WOOD = 1, OPEN = 2, SCRUB = 5, ROCK = 12, FAR = 420; // classes of the cover grid
const YARDS = SHELTERS.map((a, i) => { const [x, z] = xz(a.lat, a.lon); return { x, z, i, open: 48 }; }); // round the shelters no top is looked for
/** [bare rock, open ground, scrub] out to these metres from the top */
export function radii(p) {
  if (p.open) return [0, p.open, p.open + 8];
  const { sheet = 0, tor = 0, eulalia = 0, azalea = 0, grass = 0, bare } = p.parts; if (bare) return [0, 0, 0];
  const field = eulalia + azalea + grass > 9 ? 70 : 0, rock = tor > 2 ? sheet + 6 : 0, open = max(field, sheet > 4 ? sheet + 16 : 11);
  return [rock, open, p.ele > 1400 ? max(open + 50, 95) : field ? open + 25 : open + 6];
}
export const near = (tx, tz) => [...PEAKS, ...YARDS].filter(p => p.x > tx * 1000 - FAR && p.x < tx * 1000 + 1000 + FAR && p.z > tz * 1000 - FAR && p.z < tz * 1000 + 1000 + FAR);
/** Changes the cover of one tile in place: n x n samples every `cell` m from (x0, z0). H(x, z): the elevation survey, also beyond the edge, so that neighbouring
 *  tiles find the same top. Only wood gives way; roads, water and built ground stay */
export function paint(list, x0, z0, n, cell, H, cover) {
  let changed = 0;
  for (const p of list) {
    const t = p.open ? p : topOf(H, p), [rock, open, scrub] = radii(p), r = scrub + 12, lo = v => max(0, floor(v)), hi = v => min(n - 1, floor(v) + 1);
    for (let j = lo((t.z - r - z0) / cell); j <= hi((t.z + r - z0) / cell); j++) for (let i = lo((t.x - r - x0) / cell); i <= hi((t.x + r - x0) / cell); i++) {
      const x = x0 + i * cell, z = z0 + j * cell, q = j * n + i, d = hypot(x - t.x, z - t.z) * (.86 + .28 * hash(floor(x / 10), floor(z / 10), p.i)); if (cover[q] !== WOOD || d > scrub) continue;
      cover[q] = d < rock ? ROCK : d < open ? OPEN : SCRUB; changed++;
    }
  }
  return changed;
}
