// node --test tests/countryside-season-refresh.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import * as field from '../public/countryside/field/index.js';
import * as hill from '../public/countryside/hill/index.js';
import { decodeVillages } from '../public/countryside/village-format.js';
import { landAt } from '../scripts/bake-salt-pans.mjs';
import { testEnv } from './lib/countryside.mjs';

test('stationary winter to harvest matches a fresh visit at rural villages', async () => {
  const read = file => readFileSync(new URL('../public/data/country/' + file, import.meta.url));
  const index = JSON.parse(read('index.json'));
  const env = await testEnv({
    day: 10, hour: 10, H: () => 60,
    cover: (x, z) => landAt(x, z)?.cover === 13 ? 3 : landAt(x, z)?.cover,
    villages: { near: () => [] },
  });
  const provinces = new Set();
  let inspected = 0, affected = 0, newlyVisible = 0;
  function survey(v, day) {
    env.day = day;
    let sites;
    for (let i = 0; i < 12; i++) sites = field.sites(null, v.x, v.z, 270, env);
    return sites.map(s => s.k);
  }
  for (const tile of index.tiles) {
    const villages = decodeVillages(...tile.split('_').map(Number), read('v_' + tile + '.bin'));
    const v = villages[0];
    if (!v) continue;
    field.reset();
    const cold = survey(v, 10);
    const warm = survey(v, 280);
    field.reset();
    assert.deepEqual(warm, survey(v, 280));
    assert.deepEqual(cold, survey(v, 10));
    inspected++;
    const harvest = warm.filter(k => /harvest|scarecrows|sheaves/.test(k));
    if (harvest.length) {
      assert(harvest.every(k => k.startsWith(field.follows) && !cold.includes(k)));
      newlyVisible += harvest.length;
      affected++;
      provinces.add(index.towns[v.town].split('|')[0]);
    }
  }
  console.log({ inspected, affected, newlyVisible, provinces: provinces.size });
  assert(affected > 20 && provinces.size >= 6);
});

test('hill renderer updates only seasonal features and drops inactive banners', () => {
  const previous = [];
  try {
    for (const { grid } of Object.values(hill.KINDS)) {
      previous.push([grid, grid.near]);
      grid.near = () => [{ x: 4, z: 3, k: '4,3' }];
    }
    const look = day => Object.fromEntries(hill.sites(() => true, 0, 0, 260, { day }).map(s => [s.kind, s]));
    const spring = look(60), summer = look(205);
    assert.equal(spring.pass.k, summer.pass.k);
    for (const name of ['banner', 'sap']) {
      assert(spring[name].k.startsWith(hill.follows));
      assert(!summer[name]);
    }
    for (const name of ['dam', 'cabin', 'hives']) assert.equal(spring[name].k, summer[name].was);
    assert.equal(spring.logs.k, summer.logs.k);
    assert.notEqual(spring.terrace.k, summer.terrace.k);
    assert.notEqual(spring.grave.k, summer.grave.k);
  } finally {
    for (const [grid, near] of previous) grid.near = near;
  }
});

test('field machinery updates across work hours without another terrain scan', async () => {
  let probes = 0;
  const env = await testEnv({
    day: 155, hour: 10, H: () => 30, cover: () => { probes++; return 11; },
    county: () => ({ name: 'Gimje', tunnels: 0, spans: 0, film: 0, ginseng: 0, orchard: 0, cattle: 0 }),
    villages: { near: () => [] },
  });
  field.reset();
  const look = () => field.sites(null, -14000, 199200, 270, env);
  for (let i = 0; i < 12; i++) look();
  const daytime = look();
  const visits = probes;
  env.hour = 23;
  const night = look();
  assert.equal(visits, probes);
  const machine = daytime.find(s => s.kind === 'planting');
  assert(machine && night.some(s => s.was === machine.k && s.k !== machine.k));
  env.hour = 11;
  assert.deepEqual(look(), daytime);
});
