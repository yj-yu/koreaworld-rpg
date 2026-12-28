// Which lane a car going straight on takes: the one with the shorter queue at the next light, as real drivers do.
// Before, a car kept the lane number it entered with. Lanes a road gains on the way to a junction stayed empty while the
// others queued twice as far back (Jamsil Station: the two outer lanes of five were never used).
//
// Queues are listed twice a second, and every driver looks about once a second. Lengths are metres of queue, estimates.
const LIST = .5, LOOK = 1, STAY = 6, GAIN = 9, REACH = 160;

export function createLaneChoice({ agents, laneCount, laneOffset }) {
  const queues = new Map(), pool = [], next = [], pick = [], on = [], cost = [0, 0, 0, 0, 0, 0];
  let listed = -9;
  const list = now => {
    for (const q of queues.values()) q.length = 0, pool.push(q);
    queues.clear(); listed = now;
    for (const a of agents) if (a.active && a.edge) { let q = queues.get(a.edge); if (!q) queues.set(a.edge, q = pool.pop() || []); q.push(a); }
  };
  // metres of queue per lane between s and the end of e. A lane beyond the last one of a narrower road joins its last lane
  const add = (e, s, n) => {
    const q = queues.get(e), last = laneCount(e) - 1;
    if (q) for (const a of q) {
      const m = a.motion; if (m[0] <= s) continue;
      const l = Math.round(a.lane), c = (a.len + 2) * (m[1] < 3 ? 1 : .4) + (m[2] > 0 || a.isBus && l === last ? 12 : 0) + (a.turn === 1 && l === 0 ? 14 : a.turn === 2 ? 4 : 0);
      if (l === last) for (let k = l; k < n; k++) cost[k] += c; else if (l < n) cost[l] += c;
    }
    return last;
  };
  // Moving over takes two or three seconds: the car behind in that lane must not have to brake hard, nor the one ahead be run into.
  const room = (ag, e, lane) => {
    const m = ag.motion, to = laneOffset(e, lane, ag.wid, m[0]);
    for (const a of queues.get(e) || []) {
      if (a === ag || a.edge !== e || a.lane !== lane && Math.abs(a.lo - to) > (a.wid + ag.wid) * .5 + .3) continue;
      const q = a.motion, d = q[0] - m[0], gap = Math.abs(d) - (a.len + ag.len) * .5;
      if (gap < 3 + Math.max(0, d > 0 ? m[1] - q[1] : q[1] - m[1]) * 2.5 + (d < 0 ? q[1] * .4 : 0)) return false;
    }
    return true;
  };
  // the lane this car would rather be in: its own, or a neighbour
  const want = (ag, e, n, rem, now) => {
    const i = ag.order;
    if (now - listed > LIST || now < listed) list(now);
    if (on[i] !== e) { on[i] = e; pick[i] = ag.lane; }
    if (now < next[i] && next[i] - now < STAY + 1) return pick[i];
    next[i] = now + LOOK; pick[i] = ag.lane;
    if (ag.motion[1] < 5) return ag.lane; // out of a queue that is only moving off nobody pulls sideways
    cost.fill(0);
    let r = rem, last = add(e, ag.motion[0] + ag.len * .5, n), lit = e.el >= 0;
    for (let k = 0, x = ag.nx; x && k < 2 && r < REACH && !lit; k++, r += x.L, lit = x.el >= 0, x = ag.n2e === x ? ag.n2 : null) last = Math.min(last, add(x, -1, n));
    let best = ag.lane;
    for (const l of [ag.lane - 1, ag.lane + 1]) if (l >= 0 && l < n && l <= Math.max(last, ag.lane) && cost[l] < cost[best]) best = l;
    if (best !== ag.lane && cost[ag.lane] - cost[best] > GAIN) { pick[i] = best; next[i] = now + STAY; }
    return pick[i];
  };
  return { want, room };
}
