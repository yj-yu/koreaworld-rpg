// The ground of Jeju's famous rocks, where the 10 m terrain made from a 30 m elevation model is too smooth: the tuff ring of Seongsan
//   Ilchulbong, the point of Yongduam. Pure functions on world metres. app-ext/korea-stream.js calls paint() for the terrain tiles of these places only, and
//   jeju-rocks.js hangs the cliffs round the same outline, so the two always fit.
// Sources: rim, bowl and west slope from the elevation tiles the game reads (Terrarium), foot of the cliffs from the OpenStreetMap coastline
//   (ODbL). Heights of the rim are raised towards the surveyed 182 m of the peak and the published 90 m of the bowl floor (Korea Heritage
//   Service, natural monument 420). ESTIMATED: the raised heights between those two, teeth of the rim, profile and gullies of the cliffs.
import { hash } from './kit.js';
import { near as nearSanbang, paint as paintSanbang } from './sanbang-ground.js';
import { near as nearHyeongje, paint as paintHyeongje } from '../app-ext/hyeongje-ground.js';
const { hypot, atan2, sin, cos, PI, min, max, floor, abs } = Math;
export const sm = (a, b, t) => { t = max(0, min(1, (t - a) / (b - a))); return t * t * (3 - 2 * t); };
export const vn = (x, y, s = 0) => { const i = floor(x), j = floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return (hash(i, j, s) * (1 - u) + hash(i + 1, j, s) * u) * (1 - v) + (hash(i, j + 1, s) * (1 - u) + hash(i + 1, j + 1, s) * u) * v; };
/** Middle of the bowl; bearings run clockwise from north like a compass */
export const IL = { x: -3165, z: 455790, r: 520, floor: 90 };
// every 10 degrees from north: radius of the rim, its height, radius of the foot of the cliff (0: the west slope, no cliff)
const RIM = [230, 218, 210, 212, 218, 240, 256, 240, 236, 246, 240, 246, 262, 270, 258, 240, 240, 250, 236, 222, 212, 236, 234, 230, 230, 230, 230, 230, 230, 224, 230, 246, 242, 248, 250, 240];
const TOP = [154, 141, 135, 133, 131, 128, 127, 122, 118, 120, 118, 122, 132, 143, 138, 134, 126, 122, 122, 128, 134, 142, 144, 150, 158, 163, 166, 170, 173, 173, 174, 180, 179, 174, 173, 166];
const FOOT = [280, 294, 301, 299, 296, 276, 288, 292, 272, 280, 272, 292, 320, 333, 336, 340, 343, 350, 350, 345, 327, 318, 322, 338, 352, 356, 360, 372, 0, 0, 0, 0, 0, 352, 330, 312];
const at = (T, b) => { b = ((b % 360) + 360) % 360 / 10; const i = floor(b), t = b - i, q = k => T[(i + k + 36) % 36], [p0, p1, p2, p3] = [q(-1), q(0), q(1), q(2)]; return p1 + .5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0))); };
const lin = (T, b) => { b = ((b % 360) + 360) % 360 / 10; const i = floor(b), t = b - i, p = T[i], q = T[(i + 1) % 36]; return !p || !q ? max(p, q) : p + (q - p) * t; };
export const rim = b => at(RIM, b), top = b => at(TOP, b), foot = b => lin(FOOT, b);
/** 0 on the gentle side with the stairs, 1 where the wall stands in the sea */
export const wall = b => { b = ((b % 360) + 360) % 360; return 1 - sm(266, 282, b) * (1 - sm(322, 336, b)); };
export const polar = (x, z) => [hypot(x - IL.x, z - IL.z), atan2(x - IL.x, IL.z - z) * 180 / PI];
export const onto = (r, b) => { b *= PI / 180; return [IL.x + sin(b) * r, IL.z - cos(b) * r]; };
/** Terrace of the sunrise deck on the west rim (OpenStreetMap viewpoint), a flat place in the crown */
export const DECK = { x: -3371, z: 455666, b: 301.2, y: 171 };
/** 1 in the gap of the crown where the stairs come up */
export const notch = b => 1 - sm(8, 13, abs(((b - DECK.b + 540) % 360) - 180));
/** Bowl: a shallow dish of grass; its sides steepen to the crown */
export function bowl(r, b) { const R = rim(b), t = r / R, x = r * .021, a = b * .05; return IL.floor + (top(b) - 4 - IL.floor) * (.12 * sm(.35, .8, t) + .88 * sm(.7, 1.02, t) ** 1.25) + 5 * (vn(x + 3 * sin(a), x * .6 + a, 3) - .5) * sm(0, .3, t) * (1 - sm(.8, 1, t)); }
// how far the ground under the cliff mesh has fallen, metres out from the rim
function under(r, b, H) { const R = rim(b), F = foot(b), q = sm(R - 14, R + 13, r); return max(1.2, min(top(b) - 4, bowl(r, b)) * (1 - q) + q * (r < F ? 3 : min(3, H))); }
/** Height of the ground at a place, h: what the elevation model says, sea: open water by the map */
export function ilchul(x, z, h, sea = false) {
  const [r, b] = polar(x, z); if (r > IL.r) return h; const R = rim(b), w = wall(b);
  if (hypot(x - DECK.x, z - DECK.z) < 13) return DECK.y;
  if (r <= R - 14) return bowl(r, b);
  // the crown is a band of bare rock also over the west slope, but for the gap where the stairs come up
  const lo = max(h, 0), T = top(b) - 4, gap = notch(b), up = lo + (T - lo) * (1 - sm(R - 4, R + 78, r)), base = lo + max(0, T - 40 - lo) * (1 - sm(R + 10, R + 80, r));
  const west = up * gap + (1 - gap) * (base + (min(T, bowl(r, b)) - base) * (1 - sm(R - 8, R + 10, r))); if (w <= 0) return west;
  const F = foot(b), cliff = r > F ? (sea ? 0 : min(h, 3 + (r - F) * .3)) : under(r, b, h); return west + (cliff - west) * w;
}
// 2 grass, 12 bare ground (no trees), 1 wood
export function ilchulCover(x, z, c) {
  const [r, b] = polar(x, z); if (r > IL.r || c === 3) return c; const R = rim(b), w = wall(b);
  if (r < R + 6) return 2; if (w > .5) return r < foot(b) + 12 ? 12 : c;
  return r < R + 200 && x > -3665 ? 2 : c; // the lawn beside the stairs (OpenStreetMap landuse=grass)
}
/** Yongduam: the lava point under the dragon rock lies low, the 30 m elevation model holds the rock itself for a hill (OpenStreetMap natural=rock) */
export const YD = { x: -41119.5, z: 449399, r: 34 };
const yongdu = (x, z, h) => h > 2 ? h + (min(h, 2 + max(0, z - YD.z) * .1) - h) * (1 - sm(20, 33, hypot(x - YD.x, (z - YD.z) * (z > YD.z ? 1.25 : 1)))) : h;
/** The canola plot between the car park of Gwangchigi beach and the lane behind it (outline ESTIMATED between OpenStreetMap ways) */
const CAN = [-4766, 456205, -4762, 456160, -4745, 456148, -4700, 456109, -4658, 456075, -4614, 456046, -4608, 456048, -4625, 456058, -4645, 456067, -4661, 456083, -4671, 456102, -4700, 456116, -4724, 456130, -4727, 456142, -4714, 456162, -4686, 456176, -4670, 456182, -4664, 456214, -4682, 456224];
export const CANOLA = { x: -4695, z: 456140, r: 105, box: [-4766, 456046, -4608, 456224] };
export function inCanola(x, z) { let c = false; for (let i = 0, j = CAN.length - 2; i < CAN.length; j = i, i += 2) { const a = CAN[i + 1], b = CAN[j + 1]; if ((a > z) !== (b > z) && x < (CAN[j] - CAN[i]) * (z - a) / (b - a) + CAN[i]) c = !c; } return c; }
/** heights and cover of a terrain tile (n x n points, cell metres apart, first point x0, z0), changed in place */
// Three open shelters at Altteureu. The roof and floor already carry
// the change of level between buildings (gen-seogwipo-altteureu-hangars).
// Estimated earth pads on the 10 m grid, relative to the central shelter.
const airfield = (tx, tz) => tx === -62 && tz === 483;
function hangars(x0, z0, n, cell, heights, cover) {
  const centre = (483290 - z0) / cell * n + (-61690 - x0) / cell;
  const base = heights[centre];
  for (const [west, east, north, south, dy] of [[-2, 1, -1, 1, 0], [-11, -8, 1, 3, -2.1], [6, 9, 5, 8, -2.1]]) {
    for (let j = north; j <= south; j++) for (let i = west; i <= east; i++) {
      const q = centre + j * n + i;
      heights[q] = base + dy;
      cover[q] = 12;
    }
  }
}

export function paint(x0, z0, n, cell, heights, cover) {
  const tx = Math.round((x0 + 20) / 1000), tz = Math.round((z0 + 20) / 1000);
  if (airfield(tx, tz)) return hangars(x0, z0, n, cell, heights, cover);
  if (nearSanbang(tx, tz)) return paintSanbang(x0, z0, n, cell, heights, cover);
  if (nearHyeongje(tx, tz)) return paintHyeongje(x0, z0, n, cell, heights, cover);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = x0 + i * cell, z = z0 + j * cell, q = j * n + i, c = cover[q];
    if (abs(x - IL.x) < IL.r && abs(z - IL.z) < IL.r) { const [r, b] = polar(x, z); cover[q] = hypot(x - DECK.x, z - DECK.z) < 14 ? 0 : r < rim(b) ? 2 : ilchulCover(x, z, c); /* 0: no tufts through the deck */ heights[q] = ilchul(x, z, heights[q], c === 3); }
    else if (abs(x - YD.x) < YD.r && abs(z - YD.z) < YD.r && c !== 3) { heights[q] = yongdu(x, z, heights[q]); if (hypot(x - YD.x, z - YD.z) < 24) cover[q] = 12; }
    else if (c !== 3 && inCanola(x, z)) cover[q] = 5;
  }
}
/** Tiles (1 km) that paint() changes */
export const near = (tx, tz) => (tz === 455 || tz === 456) && (tx === -4 || tx === -3) || tz === 449 && tx === -42 || tz === 456 && tx === -5 || airfield(tx, tz) || nearSanbang(tx, tz) || nearHyeongje(tx, tz);
