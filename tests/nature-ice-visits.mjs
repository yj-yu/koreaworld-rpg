import assert from 'node:assert/strict';
import * as THREE from 'three';
import { landAt, toXZ } from '../scripts/bake-salt-pans.mjs';
import { CELL, SPOTS, candidates, cellsRound, crowdAt, partyAt, sits, week } from '../public/nature/ice-fishing-plan.js';
import { PEOPLE, SEEN, THINGS, choose, createIceFishing } from '../public/nature/ice-fishing.js';

const spots = SPOTS.map(s => {
  const [x, z] = toXZ(...s.at);
  return { ...s, x, z };
});
const wet = (x, z) => landAt(x, z)?.cover === 13;
const weekend = Date.UTC(2026, 0, 24) / 864e5;
const scene = new THREE.Scene();
let hour = 12, thickness = 20, elevation = 100, probes = 0;
const game = globalThis.__game = { weather: {}, clockH: () => hour };
Date.now = () => weekend * 864e5 + 3 * 36e5;
const env = { THREE, xz: toXZ, H: () => elevation, cover: (x, z) => wet(x, z) ? 3 : 0 };
const ice = { at(x, z) { probes++; return wet(x, z) ? thickness : 0; } };

// Compare the reduced candidate list with a full distance sort and
// nationwide crowd lookup, including a view from outside the hotspot.
function fullScan(x, z, day) {
  const share = week(new Date(day * 864e5).getUTCDay());
  const parties = [];
  for (const [i, j] of cellsRound(x, z, SEEN)) {
    const density = share * crowdAt(spots, (i + .5) * CELL, (j + .5) * CELL);
    const party = partyAt(i, j, day, density);
    if (party) parties.push(party);
  }
  return parties;
}
let visible = 0;
for (const { name, x, z } of spots) {
  for (const [px, day] of [[x, weekend], [x + SEEN, weekend + 2]]) {
    const expected = fullScan(px, z, day);
    const actual = [...candidates(spots, px, z, SEEN, day)].map(([i, j, density]) => partyAt(i, j, day, density));
    assert.deepEqual(actual, expected, name);
  }

  // Use the shipped shorelines with a controlled ice map. Re-evaluate
  // without moving the player as the clock, weather and map change.
  const model = createIceFishing(env, scene, ice);
  const tick = () => model.tick(x, z);
  const empty = () => {
    assert.deepEqual(model.stats, { people: 0, tents: 0, parties: 0 });
    assert.equal(scene.children.length, 0);
  };
  hour = 12;
  thickness = 20;
  elevation = 100;
  tick();
  const valid = fullScan(x, z, weekend).filter(p => sits(p.x, p.z, ice.at, wet));
  const selected = choose(valid, new Map(), x, z, 12, true);
  const people = [...selected.values()].reduce((sum, p) => sum + p.people.length, 0);
  assert.ok(people && people <= PEOPLE, name);
  assert.equal(model.stats.people, people);
  assert.equal(model.stats.parties, selected.size);
  assert.ok(scene.getObjectByName('ice-tents').count <= THINGS);
  visible += people;
  const anglers = scene.getObjectByName('ice-anglers');
  elevation = 103;
  tick();
  assert.ok(Math.abs(anglers.instanceMatrix.array[13] - 103.01) < .001);
  hour = 23;
  probes = 0;
  tick();
  empty();
  assert.equal(probes, 0, 'no ice probes at night');
  game.hour = 12;
  tick();
  assert.equal(model.stats.people, people, 'explicit hour takes precedence');
  delete game.hour;
  hour = 12;
  for (const weather of ['storm', 'rain']) {
    game.weather.mode = weather;
    tick();
    empty();
    game.weather.mode = 'clear';
    tick();
    assert.equal(model.stats.people, people);
  }
  for (const cm of [0, 8, NaN]) {
    thickness = cm;
    tick();
    empty();
    thickness = 20;
    tick();
    assert.equal(model.stats.people, people);
  }
  model.dispose();
  assert.equal(scene.children.length, 0);
}
console.log('[OK] Ice fishing timetable and surface changes', { sites: spots.length, visible });
