// What people on foot make of a siren: whoever is about to step off the kerb waits until the ambulance, fire engine or patrol car is
// past, whoever is on the road already hurries over, and heads follow it as it goes by. npc.js asks near() for its own walkers and
// for the far crowd, and step() once a frame for each near citizen. No THREE and no DOM.
// Distances, shares and times are estimates: most people in a city only look, and few stop for it.
const { hypot, min, max, imul } = Math;
export const LOOK = 38, AHEAD = 6, CLOSE = 9;          // m within which heads turn, s ahead that a crossing is kept free, m beside it in any direction
const roll = (seed, k) => { let h = imul(seed ^ imul(k + 1, 2654435761), 1597334677); h = imul(h ^ h >>> 15, 2246822507); return ((h ^ h >>> 13) >>> 0) / 4294967296; };
/** the same rule by which public/sfx sounds a siren */
export const wails = ag => !!ag.active && !!(ag.sr && !ag.quiet || ag.pursuit);

/** agents(): the vehicles of the traffic. own(): the player's vehicle with its siren on as { x, z, fx, fz, v }, or null. crowd(s): the far crowd hears it (ambient-events.js siren) */
export function createSirens({ agents = () => [], own = () => null, crowd = () => {} }) {
  const list = []; let now = 0, t = 0, serial = 0;
  const add = (ref, x, z, fx, fz, v) => { const old = list.find(s => s.ref === ref); if (old) { Object.assign(old, { x, z, fx, fz, v, seen: now }); return; } const s = { ref, n: ++serial,  x, z, fx, fz, v, seen: now }; list.push(s); };
  function frame(simT, dt, px, pz) {
    now = simT;
    if ((t -= dt) <= 0) {
      t = .25;
      for (const ag of agents() || []) if (wails(ag)) { const m = ag.motion; if (hypot(m[4] - px, m[6] - pz) < 160) add(ag, m[4], m[6], m[7], m[8], m[1]); }
      const p = own(); if (p) add('player', p.x, p.z, p.fx, p.fz, p.v);
      for (let i = list.length; i--;) if (now - list[i].seen > .1) list.splice(i, 1);
      for (const s of list) if (s.v >= 2) crowd(s);
    } else for (const s of list) { const m = s.ref.motion; if (m) { s.x = m[4]; s.z = m[6]; s.fx = m[7]; s.fz = m[8]; s.v = m[1]; } }
  }
  /** is one about to go through this place? */
  function near(x, z) {
    for (const s of list) {
      if (s.v < 2) continue; const dx = x - s.x, dz = z - s.z, a = dx * s.fx + dz * s.fz, side = Math.abs(dx * s.fz - dz * s.fx);
      if (side < CLOSE + a * .25 && a > -4 && a < max(14, s.v * AHEAD)) return true;
    }
    return false;
  }
  // a: snR the vehicle looked at, snT until when, snN which one was the last. canStop: free to stand for a moment
  function step(a, canStop) {
    if (a.snT > now && a.snR) { if (hypot(a.snR.x - a.x, a.snR.z - a.z) > LOOK + 12) a.snT = 0; return; }
    for (const s of list) {
      if (s.n === a.snN || s.v < 2) continue; const dx = a.x - s.x, dz = a.z - s.z; if (hypot(dx, dz) > LOOK * (.6 + .4 * roll(a.hs0, s.n))) continue;
      a.snN = s.n; const age = +a.npc?.age || 35, q = roll(a.hs0, s.n + 40); if (q > (age < 13 ? .95 : a.wsPh ? .4 : .7)) return;
      a.snR = s; a.snT = now + 1.6 + 2.2 * roll(a.hs0, s.n + 80);
      if (canStop && (age < 13 ? q < .5 : q < .12)) a.wt = max(a.wt || 0, min(3, a.snT - now));
      return;
    }
  }
  return { frame, near, step, get on() { return list.length > 0; }, list };
}
