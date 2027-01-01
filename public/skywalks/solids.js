// What carries and stops people: the deck, the landings and the steps as walked strips of the registry of moving solids (traffic-ext/moving-solids.js),
// because the deck moves. Only the pieces near the player are moved each frame. Barriers stand while the bridge is closed, but never in the way of
// somebody who is still on it.
import { strip } from '../nature/index.js';
import { along } from './cable.js';
import { onLine } from './fit.js';

const { abs, max, sin, cos } = Math;
const RAIL = 1.15, NEAR = 24;

export function createSolids(registry, plan) {
  const { b, line, half, deck, stairs, swing } = plan, fx = sin(line.yaw), fz = cos(line.yaw), hw = b.w / 2, all = [], live = [];
  const place = (s, up = 0, off = 0) => { const [x, z] = onLine(line, s.t, s.side + off); registry.move(s.solid, x, up, z, fx, fz); };
  function lay(P, side, w, rail, into = []) {
    P.sort((p, q) => p[0] - q[0]);
    for (const { t, parts } of strip(P, w, rail)) { const s = { solid: registry.add(parts), t, side }; place(s); all.push(s); into.push(s); }
  }
  lay(along(deck, -half, half, max(1.5, b.len / 160)), 0, hw, RAIL, live);
  const wide = max(.9, hw + .15) + .25;
  for (const { y, land, flights } of stairs) {
    lay(land.map(t => [t, y]), 0, wide, flights.length ? RAIL : 0);
    for (const f of flights) {
      lay(f.p.map(p => [...p]), f.side, f.w / 2, RAIL);
      if (f.wall != null) lay([[f.wall - .05, f.p[0][1] + RAIL], [f.wall + .05, f.p[0][1] + RAIL]], f.side, f.w / 2, 0);
    }
  }
  const bars = [-1, 1].map(e => {
    const t = e * (half + .4), y = deck(e * half);
    return { t, side: 0, on: false, solid: registry.add([{ low: y - .5, top: y + RAIL, in: true, see: true, guard: 1, pts: [[-hw - .4, -.06], [hw + .4, -.06], [hw + .4, .06], [-hw - .4, .06]] }]) };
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
      for (const s of live) {
        const near = abs(s.t - t) < NEAR;
        if (near || s.moved) place(s, near ? motion.lift(s.t, swing(s.t)) : 0, near ? motion.drift(swing(s.t)) : 0);
        s.moved = near;
      }
    },
    dispose() { for (const s of all) registry.remove(s.solid); all.length = live.length = 0; },
  };
}
