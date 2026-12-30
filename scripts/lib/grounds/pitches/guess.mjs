// What a pitch is that the map gives without a sport. All answers are ESTIMATED, by size, shape, surface and whether a school stands beside it.
import { ballpark } from './ballpark.mjs';

const within = (v, a, b) => v >= a && v <= b;

/** rect: smallest rectangle { long, wide, fill }; school: metres to the next long school building */
export function guess({ rect, points, surface, school }) {
  const { long, wide, fill } = rect;
  const ratio = long / wide;
  if (school < 40 && wide >= 25 && long >= 40) return surface === 'turf' && fill > .93 && within(ratio, 1.2, 2.2) ? 'soccer' : 'yard';
  if (fill > .94) {
    if (within(long, 34, 39) && within(wide, 15.5, 38)) return within(wide % 18, 0, 2) || within(wide % 18, 15.5, 18) ? 'tennis' : 'plain'; // full courts with their run-off
    if (within(long, 27, 33) && within(ratio, 1.6, 2)) return 'basketball';
    if (within(long, 88, 125) && within(ratio, 1.25, 1.95) && surface !== 'sand') return 'soccer';
    if (within(long, 38, 46) && within(wide, 18, 24)) return 'futsal';
  }
  if (within(long, 60, 135) && ratio < 1.25 && fill < .9 && ballpark(points)?.like > .88) return 'baseball';
  return 'plain';
}
