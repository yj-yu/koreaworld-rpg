// What carries a track: one column where it is low, two legs that lean together where it is high or on the lift, down to a footing in the ground.
import { tint } from '../../../nature/kit.js';
import { strip } from '../../barriers/lay.js';
import { CONCRETE } from '../paint.js';
import { at } from '../sweep.js';
import { holdOf } from './styles.js';

/** Metres from the middle of the track to each foot of two legs that are `high` metres long */
export const spread = high => Math.min(3, .7 + .08 * high);

export function* supports(site, frames, style, colour, env, { far, near, solid }) {
  const r = style.post;
  for (const { at: point, legs } of site.posts) {
    const f = frames[point - 1];
    if (!f) continue;
    const top = at(f, 0, -holdOf(style));
    const [x, z] = [top[0] + site.x, top[2] + site.z];
    const high = top[1] - env.H(x, z);
    if (!(high > .15)) continue;
    const flat = Math.hypot(f.right[0], f.right[2]) || 1;
    const [cx, cz] = [f.right[0] / flat, f.right[2] / flat];
    for (const e of legs > 1 ? [-1, 1] : [0]) {
      const out = e * spread(high);
      const [u, v] = [top[0] + cx * out, top[2] + cz * out];
      const ground = env.H(u + site.x, v + site.z);
      far.bar([u, ground - .3, v], top, r, r * .85, 3, colour);
      if (r > .08) {
        near.box(u, ground - .5, v, r * 4, .65, r * 4, CONCRETE);
        near.box(u, ground + .15, v, r * 3, .05, r * 3, tint(colour, .7));
      }
      solid(u + site.x, v + site.z, Math.max(.16, r * 1.4), ground + Math.max(1, high - .5));
    }
    if (legs > 1 && high > 6) {
      for (let h = 5; h < high - 1.5; h += 6) { // ties between the legs
        const t = h / high;
        const w = spread(high) * (1 - t);
        const y = top[1] - high + h;
        strip(near, [top[0] - cx * w, y, top[2] - cz * w], [top[0] + cx * w, y, top[2] + cz * w], .09, [0, 1, 0], colour);
      }
    }
    yield;
  }
}
