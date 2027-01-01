// The low fence round a playground, open at the entrance and wherever a path, a wall or a tree is in the way. ESTIMATED: which one has a fence, its form, .7 m high.
import { tint } from '../../nature/kit.js';

const SPAN = 2;    // metres from post to post
const HIGH = .7;
const OPEN = 1.3;  // half the width of the way in
const BACK = .16;  // metres from the outline inwards, on the edging
const RUN = 9;     // spans of a site

/** Spans [[u, v], [u, v]] of a fence inside a ring that runs counter clockwise, without those at the entrance */
export function spansOf(ring, [eu, ev]) {
  const out = [];
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l < .5) return;
    const [du, dv] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    const at = t => [a[0] + du * t - dv * BACK, a[1] + dv * t + du * BACK];
    const n = Math.max(1, Math.round(l / SPAN));
    for (let k = 0; k < n; k++) {
      const [p, q] = [at(l * k / n), at(l * (k + 1) / n)];
      const t = Math.max(0, Math.min(1, ((eu - p[0]) * du + (ev - p[1]) * dv) / (l / n)));
      if (Math.hypot(p[0] + (q[0] - p[0]) * t - eu, p[1] + (q[1] - p[1]) * t - ev) > OPEN) out.push([p, q]);
    }
  });
  return out;
}

/** The spans site by site */
export const runsOf = spans => Array.from({ length: Math.ceil(spans.length / RUN) }, (_, i) => spans.slice(i * RUN, (i + 1) * RUN));

export function* buildFence({ spans, colours }, f, out) {
  const colour = tint(colours.post, 1.05);
  for (const [p, q] of spans) {
    const at = t => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    if (![.3, .5, .7].every(t => f.free(...at(t), .1))) continue;
    const place = (t, h) => {
      const [u, v] = at(t);
      return [u, f.ground(u, v) + h, v];
    };
    f.zero(out.far);
    f.zero(out.near);
    for (const t of [0, 1]) out.far.bar(place(t, -.1), place(t, HIGH + .05), .035, .035, 4, colour, 1);
    for (const h of [.18, HIGH - .04]) out.far.bar(place(0, h), place(1, h), .02, .02, 3, colour);
    for (let i = 1; i < 8; i++) out.near.bar(place(i / 8, .18), place(i / 8, HIGH - .04), .011, .011, 3, colour);
    for (const t of [.17, .5, .83]) f.solid(out, ...at(t), .3, HIGH);
    yield;
  }
}
