// The static queue is part of each ride's existing mesh. Test finished centimetre-rounded vertices.
import assert from 'node:assert/strict';
import { boarding } from '../public/rides/regional/boarding.js';
import { pieces } from '../public/rides/regional/parts.js';
import { topSpin } from '../public/rides/regional/top-spin.js';
import { tornado, klake } from '../public/rides/regional/pendulum.js';
import { add, spin } from '../public/rides/everland/turns.js';

for (const ride of [topSpin, tornado, klake]) {
  const top = ride === topSpin, [w,d] = ride.deck, [a,b] = ride.gate;
  const deck = pieces();
  deck.part(ride.kind);
  boarding(deck, ride);
  const { pos, head, lamps } = deck.pack().value;
  assert.equal(head.parts.length, 1);
  assert.ok(lamps.glow.some(v => v === 170));
  let approach = Infinity, lane = Infinity, stair = Infinity;
  for (let i = 0; i < pos.length; i += 3) {
    const x = pos[i], y = pos[i+1], z = pos[i+2];
    assert.ok(Math.abs(x) <= w/2+.011 && Math.abs(z) <= d/2+.011);
    approach = Math.min(approach, Math.hypot(x-a,z-b));
    // Leave the circular E-key landing clear. The lane dividers flank the steps.
    if (top ? z > 0 && y > .35 : x < 0 && y > 1.5) {
      lane = Math.min(lane, top ? Math.abs(x-a) : Math.abs(z-b));
    }
    if (!top && y > .1 && Math.abs(z) < 1.2) stair = Math.min(stair, Math.abs(x));
  }
  assert.ok(approach > (ride.reach ?? 2.1));
  assert.ok(lane > .85 && lane < 1.4);
  const model = pieces(); ride.build(model);
  const data = model.pack().value;
  if (!top) {
    // The lifting floor can rise past the upper riser without entering the stairs.
    const { verts: [start,end] } = data.head.parts.find(p => p.name.endsWith('-floor'));
    let radius = 0;
    for (let j = start; j < end; j++) radius = Math.max(radius, Math.hypot(data.pos[3*j], data.pos[3*j+2]));
    assert.ok(stair > radius && stair - radius < .06);
    continue;
  }
  // Both axles turn around x. Test every distinct section of the moving geometry
  // at 20 Hz against the apron and the fence closest to the ride.
  const sections = data.head.parts.slice(1).map(({ name, verts: [start,end] }) => {
    const pts = new Map();
    for (let j = start; j < end; j++) {
      const y = data.pos[3*j+1], z = data.pos[3*j+2];
      pts.set(y + '/' + z, [0,y,z]);
    }
    return { name, pts: [...pts.values()] };
  });
  for (let k = 0; k <= ride.T * 20; k++) {
    const f = ride.pose({ on: true, t: k / 20 });
    for (const { name, pts } of sections) {
      const { p, q } = f[name];
      for (const v of pts) {
        const [,y,z] = add(p, spin(q,v));
        assert.ok(y > .34 || z < 2.18);
        assert.ok(y > 1.46 || Math.abs(z) < 4.36);
      }
    }
  }
}
console.log('All three boarding lanes fit the decks. E-key landings and lifts clear.');
