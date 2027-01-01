// Zones for the elderly (silver zones, 노인보호구역) where a national or local road comes into a larger village: a yellow board with 30 in a red ring.
// Sources: such zones, usually 30 km/h, exist since a change of the Road Traffic Act in 2007 round places that many old people walk to
// (Seoul Metropolitan Government, news.seoul.go.kr/traffic/archives/505523).
// ESTIMATED: which village has one (no list is used here), the spot of the board, its size of 0.9 by 1.7 m.
import { BLACK, LAYER, RED, WHITE, YELLOW, face, letters, oblong, plate, polygon, post } from './signs.js';
import { PICTURES, picture } from './pictures.js';
import { signPlace } from './warning.js';

const HOUSES = 18;
const SHARE = .5;
const BEFORE = [15, 90]; // metres from the last houses
const FOOT = 1.5;
const TOP = 3.2;

/** Way (1 or -1) in which the road comes nearer to the village at a station */
const into = (p, v) => (p.ux * (v.x - p.x) + p.uz * (v.z - p.z) > 0 ? 1 : -1);

export function find(env, s, region, draw) {
  if (draw(30) > SHARE) return null;
  for (const road of s.roads) {
    for (const i of road.at) {
      const p = road.S[i];
      for (const v of env.villages.near(p.x, p.z, BEFORE[1])) {
        const d = Math.hypot(v.x - p.x, v.z - p.z) - v.r;
        if (v.houses < HOUSES || d < BEFORE[0] || d > BEFORE[1]) continue;
        const place = signPlace(env, road, i, into(p, v));
        if (place) return { ...place, r: .8 };
      }
    }
  }
  return null;
}

export function* build(site, env, out) {
  if (!env.free(site.x, site.z, .4)) return;
  const { far, near } = out;
  const y = env.H(site.x, site.z);
  far.at(site.x, y, site.z, site.yaw);
  near.at(site.x, y, site.z, site.yaw);
  for (const x of [-.32, .32]) post(far, TOP - .1, { x });
  const z = .045 + LAYER * 2;
  plate(far, oblong(.94, TOP - FOOT, 0, (TOP + FOOT) / 2), z, YELLOW);
  // the ring is drawn as one red disc under a white one
  face(far, polygon(12, .29, 0, 0, TOP - .36), z + LAYER, RED);
  face(far, polygon(12, .215, 0, 0, TOP - .36), z + LAYER * 2, WHITE);
  picture(near, PICTURES.elders, 0, FOOT + .72, z + LAYER, .5, .52, BLACK);
  letters(out, '30', site, { b: z + LAYER * 2, half: .16, y: y + TOP - .5, h: .28 });
  letters(out, '노인보호구역', site, { b: z, half: .42, y: y + FOOT + .2, h: .17 });
  out.solid(site.x, site.z, .3, y + TOP);
}
