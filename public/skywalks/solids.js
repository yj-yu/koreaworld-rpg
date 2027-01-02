// What carries and stops people: the deck, the landings and the steps as walked strips of the registry of moving solids (traffic-ext/moving-solids.js),
// because the deck moves. Only the pieces near the player are moved each frame. Barriers stand while the bridge is closed, but never in the way of
// somebody who is still on it.
import { strip } from '../nature/index.js';
import { deckBays, EDGE, RAIL } from './deck.js';
import { STAIR_RAIL } from './stairs.js';
import { onLine } from './fit.js';

const { abs, floor, min, max, sin, cos } = Math;
const GATE = 1.15, NEAR = 24;

export function createSolids(registry, plan) {
  const { b, line, half, deck, stairs, swing } = plan, fx = sin(line.yaw), fz = cos(line.yaw), hw = b.w / 2, all = [], live = [];
  const place = (s, up = 0, off = 0) => { const [x, z] = onLine(line, s.t, s.side + off); registry.move(s.solid, x, up, z, fx, fz); };
  function lay(P, side, w, rail, moving = false) {
    P.sort((p, q) => p[0] - q[0]);
    for (const { t, parts } of strip(P, w, rail)) {
      const s = { solid: registry.add(parts), t, side };
      place(s); all.push(s);
      if (moving) {
        // The rise runs from one post to the next, before the overlap at each end.
        s.half = parts.at(-1).rise[2];
        s.weight = swing(t);
        live.push(s);
      }
    }
  }
  // One straight face between each pair of posts in buildDeck. The 8 cm
  // contact strip straddles the centre of the 7 cm bar, 5 mm either side.
  const n = deckBays(b.len), pts = Array.from({ length: n + 1 }, (_, i) => {
    const t = -half + b.len * i / n;
    return [t, deck(t)];
  });
  const weights = pts.map(([t]) => swing(t));
  lay(pts, 0, hw + EDGE / 2, RAIL, true);
  const wide = max(.9, hw + .15) + .25;
  for (const { y, land, flights } of stairs) {
    lay(land.map(t => [t, y]), 0, wide, STAIR_RAIL);
    for (const f of flights) {
      lay(f.p.map(p => [...p]), f.side, f.w / 2, STAIR_RAIL);
      if (f.wall != null) lay([[f.wall - .05, f.p[0][1] + STAIR_RAIL], [f.wall + .05, f.p[0][1] + STAIR_RAIL]], f.side, f.w / 2, 0);
    }
  }
  const bars = [-1, 1].map(e => {
    const t = e * (half + .4), y = deck(e * half);
    return { t, side: 0, on: false, solid: registry.add([{ low: y - .5, top: y + GATE, in: true, see: true, guard: 1, pts: [[-hw - .4, -.06], [hw + .4, -.06], [hw + .4, .06], [-hw - .4, .06]] }]) };
  });
  all.push(...bars);
  return {
    /** closes or opens the way. inside: the player is on the deck */
    bar(closed, inside) {
      for (const s of bars) {
        const want = closed && !inside;
        if (want && !s.on) place(s); else if (!want) s.solid.on = false;
        s.on = want;
      }
    },
    /** t: where the player is along the bridge */
    sway(t, motion) {
      // Match the shader at the player by interpolating the two moving posts.
      const u = max(0, min(n, (t + half) * n / b.len));
      const i = min(n - 1, floor(u)), f = u - i;
      const lift = motion.lift(pts[i][0], weights[i]) * (1 - f) + motion.lift(pts[i + 1][0], weights[i + 1]) * f;
      const drift = motion.drift(weights[i] * (1 - f) + weights[i + 1] * f);
      let carried = false;
      for (const s of live) {
        const distance = abs(s.t - t), near = distance < NEAR;
        if (near || s.moved) {
          // Strips overlap by 3 cm at either end. Only one carries the walker.
          // Re-place the others as new solids so move() cannot carry them twice.
          if (carried || distance > s.half + 1e-6) s.solid.on = false;
          else carried = true;
          if (!near) place(s);
          // Match a neighbour one stride before crossing a joint. A rigid shift
          // measured at its middle could pull a foot off the narrow cap.
          else if (distance <= s.half + 1) place(s, lift, drift);
          else place(s, motion.lift(s.t, s.weight), motion.drift(s.weight));
        }
        s.moved = near;
      }
    },
    dispose() { for (const s of all) registry.remove(s.solid); all.length = live.length = 0; },
  };
}
