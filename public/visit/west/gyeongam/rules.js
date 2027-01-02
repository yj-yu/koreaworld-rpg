// Gyeongam-dong railway village in Gunsan: the old line of the paper mill between the houses, dalgona over a coal briquette, walking on a rail. Pure.
//   Laid in 1944 to carry newsprint material, 2.5 km from the mill to the old Gunsan station; the stretch people visit is a few hundred metres. Trains went at
//   about 10 km/h between the houses until 2008 (jjan.kr 20160903590825; reportera.co.kr gunsan-gyeongam-dong-railway). Open all day; shops 10 to 18, one
//   dalgona 3,000 won (mom-mom.net place 68909662372c73dabc965bd8, a shop in the village, read in December 2026).
//   Sugar melts near 185 degrees and turns dark above 200; baking soda sets free carbon dioxide and makes the foam (sgsg.hankyung.com 2022052092851).
//   Estimates: how fast the ladle heats, the time to press, the way of the rails between the walls of the map, sleepers, goods, boards, plants.
const { hypot, max, min, abs } = Math;
export const SHOPS = [10, 18], PRICE = 3000, GAUGE = 1.435;
export const shopsOpen = h => h >= SHOPS[0] && h < SHOPS[1];

/** the middle of the track, map metres: halfway between the house fronts north of it and the sheds south of it (footprints: OpenStreetMap, Overture, ODbL) */
export const TRACK = [[-21598, 175875.9], [-21582, 175875.9], [-21556, 175874.85], [-21530, 175875.1], [-21506, 175875.2], [-21499, 175875.2], [-21480, 175874.7], [-21456, 175874.1], [-21432, 175874.6], [-21414, 175875.25], [-21398, 175874.7], [-21375, 175874.2], [-21347, 175873.2]];
const S = [0]; for (let i = 1; i < TRACK.length; i++) S.push(S[i - 1] + hypot(TRACK[i][0] - TRACK[i - 1][0], TRACK[i][1] - TRACK[i - 1][1]));
export const LENGTH = S.at(-1);
/** s metres along: { x, z, yaw } with the local x along the track */
export function at(s, off = 0) { let i = 1; while (i < S.length - 1 && S[i] < s) i++; const [a, b] = TRACK[i - 1], [c, d] = TRACK[i], L = S[i] - S[i - 1], t = (s - S[i - 1]) / L, ux = (c - a) / L, uz = (d - b) / L; return { x: a + (c - a) * t - uz * off, z: b + (d - b) * t + ux * off, yaw: Math.atan2(-uz, ux) }; }
/** where a point is: s along the track, off to the south (+) or north (-) */
export function find(x, z) { let best = { s: 0, off: 1e9 }; for (let i = 1; i < TRACK.length; i++) { const [a, b] = TRACK[i - 1], [c, d] = TRACK[i], L = S[i] - S[i - 1], ux = (c - a) / L, uz = (d - b) / L, t = max(0, min(L, (x - a) * ux + (z - b) * uz)), e = hypot(x - a - ux * t, z - b - uz * t); if (e < abs(best.off)) best = { s: S[i - 1] + t, off: e * (((z - b) * ux - (x - a) * uz) < 0 ? -1 : 1) }; } return best; }

// ---- walking on one rail with arms out
export function createRailWalk() {
  let last = null, run = 0, miss = 0;
  return {
    get metres() { return run; },
    /** 'on', 'off' when a walk of more than two metres ends, null. dt seconds, p: find() */
    step(dt, p) {
      const on = abs(abs(p.off) - GAUGE / 2) < .17; if (on) { if (last != null && abs(p.s - last) < 1.5) run += abs(p.s - last); last = p.s; miss = 0; return 'on'; }
      if (last == null) return null; if ((miss += dt) < .35) return 'on'; last = null; miss = 0; const far = run; run = 0; return far > 2 ? 'off' : null;
    },
  };
}
export const MARKS = [10, 30, 80];

// ---- dalgona: heat, stir, soda, press, stamp
export const MELT = 185, DARK = 200, BURNT = 222;
export function createDalgona() {
  const d = {
    part: 'melt', heat: 60, melted: 0, foam: 0, cool: 0, colour: 0, stars: 0, why: null,
    /** Which action is available and how it will turn out if pressed now. */
    get timing() {
      if (d.part === 'melt') {
        if (d.melted < .5) return 'unmelted';
        if (d.melted < .97) return 'gritty';
        if (d.heat > DARK + 6) return 'bitter';
      }
      if (d.part === 'cool') {
        if (d.cool < 1.6) return 'sticky';
        if (d.cool >= 5) return 'cracked';
      }
      if (d.part === 'flat' && d.cool >= 4) return 'hard';
      return d.part;
    },
    /** what E does now: soda while it melts, press while it cools, stamp right after. Returns the new part or null */
    next() {
      const when = d.timing;
      if (d.part === 'melt') {
        if (when === 'unmelted') return null;
        d.why = when === 'melt' ? null : when;
        return d.part = 'foam';
      }
      if (d.part === 'cool') {
        d.press = when === 'cool' ? null : when;
        d.why ||= d.press;
        d.cool = 0;
        return d.part = 'flat';
      }
      if (d.part === 'flat') {
        if (when === 'hard') d.why ||= 'hard';
        d.stars = d.why === 'bitter' ? 1 : d.why ? 2 : 3;
        return d.part = 'done';
      }
      return null;
    },
    step(dt) {
      if (d.part === 'melt') { d.heat += dt * 16; d.melted = min(1, max(0, (d.heat - 150) / (MELT - 150))); d.colour = max(0, min(1, (d.heat - DARK) / (BURNT - DARK))); if (d.heat > BURNT + 12) { d.part = 'lost'; return 'lost'; } }
      else if (d.part === 'foam') { d.foam = min(1, d.foam + dt / 1.6); if (d.foam === 1) { d.part = 'cool'; return 'cool'; } } else if (d.part === 'cool' || d.part === 'flat') d.cool += dt; return null;
    },
  };
  return d;
}
