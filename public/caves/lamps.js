// The lamps of a cave and the light they throw: low floodlights beside the trail that shine up the walls, two at every known formation. The mine of Gwangmyeong is lit in
// colours. Baengnyong has no lamps but in its last hall: there the visitor sees by the lamp on the helmet (mesh.js). ESTIMATED: number, places and colours.
import { DECK, bed } from './rock.js';
import { dice } from './builder.js';

const GOLD = [1, .66, .18], WARM = [1, .82, .58], WHITE = [.92, .95, 1];
const HUES = [[.25, .45, 1], [.8, .25, .95], [.2, .85, .75], [1, .62, .25]];
const GAP = 9;

export function lampsOf(R) {
  const { cave, L } = R, out = [];
  const add = (s, u, y, power, colour, ground = true) => {
    const [x, z] = R.side(s, u);
    out.push({ s, u, x, y: R.y(s) + y + (ground ? bed(R, s, u) : 0), z, power, colour });
  };
  const lit = s => !cave.dark || R.parts[R.P[Math.floor(s)]].k === 'hall';
  for (let s = 4, i = 0; s < L; s += GAP, i++) {
    if (!lit(s)) continue;
    const big = Math.min(2.6, Math.max(.8, R.w(s) / 8)), left = i % 2 ? 1 : -1, narrow = R.w(s) / 2 < DECK + .55;
    const colour = cave.colour && R.parts[R.P[Math.floor(s)]].k !== 'stair' ? HUES[Math.floor(s / 45) % HUES.length] : dice(i, 3) > .8 ? WHITE : WARM;
    if (narrow) add(s, left * (R.w(s) / 2 - .16), R.h(s) * .62, .7, WARM, false);
    else add(s, left * Math.min(R.w(s) / 2 - .5, DECK + .5 + big * .4), .22, big, colour);
    if (R.w(s) > 11) add(s + GAP / 2 < L ? s + GAP / 2 : s, -left * R.w(s) * .3, .3, Math.min(5, R.w(s) / 7), colour); // a floodlight out in the hall for its walls and roof
  }
  for (const f of cave.sights) if (lit(f.at)) for (const e of [-1, 1]) {
    const s = Math.max(1, Math.min(L - 1, f.at + e * 2.2)), side = sideOf(f);
    add(s, side * Math.min(R.w(s) / 2 - .4, DECK + .45), .25, Math.max(1, Math.min(2.6, (f.h || 1) * .4)), f.gold ? GOLD : WHITE);
  }
  return out.sort((a, b) => a.s - b.s);
}
/** The side of the trail on which a known formation stands */
export const sideOf = f => (Math.round(f.at) % 2 ? 1 : -1);

/** Light on a corner from the lamps near metre s: [r, g, b] */
export function lightFrom(lamps, from, to) {
  const near = lamps.filter(l => l.s > from - 26 && l.s < to + 26), out = [0, 0, 0];
  return (p, n) => {
    out[0] = .012; out[1] = .013; out[2] = .016;
    for (const l of near) {
      const dx = l.x - p[0], dy = l.y - p[1], dz = l.z - p[2], d2 = dx * dx + dy * dy + dz * dz, r = 2.6 * l.power;
      if (d2 > r * r * 60) continue;
      const d = Math.sqrt(d2) || .01, face = (dx * n[0] + dy * n[1] + dz * n[2]) / d;
      const k = l.power * (.16 + .84 * Math.max(0, face)) * .62 / (.55 + d2 / (r * r) * 3.4);
      out[0] += l.colour[0] * k; out[1] += l.colour[1] * k; out[2] += l.colour[2] * k;
    }
    return out;
  };
}

/** Housings of the lamps that stand between two metres */
export function buildLamps(B, R, lamps, from, to) {
  for (const l of lamps) if (l.s >= from && l.s < to) {
    const yaw = R.yaw(l.s), g = l.colour.map(v => v * 3.4);
    B.as(2).box(l.x, l.y - .2, l.z, .2, .16, .2, yaw, [.08, .08, .085]);
    B.as(5, g).box(l.x, l.y - .04, l.z, .14, .03, .14, yaw, [1, 1, 1]);
    B.as(0);
  }
}
