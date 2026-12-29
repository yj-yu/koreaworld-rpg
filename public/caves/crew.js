// Other visitors on the trail: citizens of the game, a few near the player, who walk on, stop at the lit formations and turn back.
//   ESTIMATED: how many there are. Where a guide leads small groups they stay together.
const { floor, max, min } = Math;

export function createCrew(R, npc, zero, scene, low) {
  const walkers = [], rand = Math.random;
  const pool = (npc.pool?.(zero.x, zero.z) || npc.citizens).filter(p => p?.uuid && p.uuid !== npc.life?.n?.uuid && (+p.age || 30) > 8);
  const party = R.cave.party ? 9 : 26; // metres of trail over which they are spread
  const seen = new Set();
  for (let i = 0; i < (low ? 3 : 6) && pool.length; i++) {
    const p = pool[floor(rand() * pool.length)];
    if (seen.has(p.uuid)) continue;
    seen.add(p.uuid);
    const s = min(R.L - 3, 9 + rand() * party);
    walkers.push({ s, u: (i % 2 ? 1 : -1) * .42, v: .6 + .4 * rand(), way: 1, hold: rand() * 5, q: { npc: p, guestScene: scene, inside: true, guestLow: low, id: p.uuid, x: 0, y: 0, z: 0, yaw: 0, mode: 'stand', p: rand() } });
  }
  const put = w => { const [x, z] = R.side(w.s, w.u); w.q.x = zero.x + x; w.q.y = zero.y + R.y(w.s); w.q.z = zero.z + z; w.q.yaw = R.yaw(w.s) + (w.way < 0 ? Math.PI : 0); };
  walkers.forEach(put);
  return {
    guests: walkers.map(w => w.q),
    step(dt, me) {
      for (const w of walkers) {
        if (Math.abs(w.s - me) > 48) { w.s = max(2, min(R.L - 2, me + (rand() < .7 ? 1 : -1) * (26 + rand() * 14))); w.way = w.s > me ? (rand() < .6 ? 1 : -1) : 1; } // out of sight, taken up again round a bend
        const blocked = Math.abs(w.s + w.way * .8 - me) < .8;
        if (w.hold > 0 || blocked) { w.hold -= dt; w.q.mode = 'stand'; put(w); continue; }
        const before = w.s;
        w.s += w.way * w.v * dt;
        w.q.mode = 'walk';
        if (w.s < 2 || w.s > R.L - 2) { w.way = -w.way; w.s = max(2, min(R.L - 2, w.s)); }
        if (R.cave.sights.some(f => (f.at - before) * (f.at - w.s) <= 0)) w.hold = 3 + rand() * 6;
        put(w);
      }
    },
  };
}
