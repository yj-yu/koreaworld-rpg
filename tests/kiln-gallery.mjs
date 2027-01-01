import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { museumRows, sources } from '../public/journey/museum-directory-core.js';
import { toWorld } from '../scripts/heritage-kr/ground.mjs';
import { commissions } from '../public/journey/kiln/commissions.js';
import { names, exhibition, expose, switchAt, tile } from '../public/journey/kiln/gallery/light.js';

// Reference tracer uses velocity vectors and a fixed bound on the number
// of directed cells. The game uses direction numbers and a visited set.
function trace(room, mask, lamp) {
  let [x, y] = lamp;
  let dx = Number(x === -1) - Number(x === 7);
  let dy = Number(y === -1) - Number(y === 7);
  const at = ([a, b]) => x === a && y === b;
  for (let step = 0; step <= 196; step++) {
    x += dx;
    y += dy;
    if (x < 0 || y < 0 || x >= 7 || y >= 7) return -1;
    const id = room.pots.findIndex(at);
    if (id >= 0) return id;
    const mirror = room.glass.findIndex(at);
    if (mirror !== -1) {
      const sign = mask & (1 << mirror) ? 1 : -1;
      [dx, dy] = [dy * sign, dx * sign];
    }
  }
  assert.fail('An exterior beam cannot enter a closed loop through two-sided glass');
}

let states = 0, games = 0, steps = 0;
for (const mode of names.keys()) {
  for (let symmetry = 0; symmetry < 8; symmetry++) {
    const { room } = exhibition(symmetry, mode);
    const spots = [...room.pots, ...room.glass];
    assert.equal(new Set(spots.map(tile)).size, spots.length);
    assert.ok(room.starts.length);
    const solved = [];
    for (let mask = 0; mask < room.cost.length; mask++) {
      const result = expose(room, mask);
      const hits = room.lamps.map(point => trace(room, mask, point));
      assert.deepEqual(result.beams.map(b => b.hit), hits);
      assert.deepEqual(result.lit, hits.map((id, i) => id === i && hits.filter(n => n === i).length === 1));
      if (result.complete) solved.push(mask);
      states++;
    }
    // Commuting, involutory switches imply every shortest solution is
    // a subset. Independently try every subset from every solved mask.
    const costs = new Array(room.cost.length).fill(-1);
    for (const end of solved) {
      for (let subset = 0; subset < costs.length; subset++) {
        let count = 0, mask = end;
        room.groups.forEach((group, i) => {
          if (!(subset & (1 << i))) return;
          count++;
          for (const id of group) mask ^= 1 << id;
        });
        if (costs[mask] < 0 || costs[mask] > count) costs[mask] = count;
      }
    }
    assert.deepEqual([...room.cost], costs);
    for (const [mask, cost] of costs.entries()) {
      if (cost < 1) continue;
      const i = room.guide[mask];
      const next = switchAt(room, mask, i);
      assert.equal(costs[next], cost - 1);
      assert.equal(switchAt(room, next, i), mask);
    }
    for (const bad of [-1, .1, null, NaN, 999]) {
      assert.equal(switchAt(room, 0, bad), null);
      assert.equal(switchAt(room, bad, 0), null);
    }
  }
}
for (const [province, , url] of sources) {
  const rows = museumRows(JSON.parse(readFileSync(url)), province, { x: 0, z: 0 }, toWorld);
  for (const row of rows) for (const mode of names.keys()) {
    const { room, start, par } = exhibition(commissions(row)[0].seed, mode);
    let mask = start;
    assert.ok(par >= 3);
    assert.ok(!expose(room, start).lit.some(Boolean));
    for (let i = 0; i < par; i++) {
      mask = switchAt(room, mask, room.guide[mask]);
      steps++;
    }
    assert.ok(expose(room, mask).complete);
    games++;
  }
}
assert.ok(games > 2000);
console.log('Gallery', states, 'arrangements,', games, 'openings,', steps, 'switches');
