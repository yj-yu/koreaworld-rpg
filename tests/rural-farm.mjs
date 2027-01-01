import assert from 'node:assert/strict';
import { blank, execute, valid, inspectFarm, workFarm } from '../public/journey/rural/ledger.js';
import { regions, route } from '../public/journey/rural/places.js';
import { clock } from '../public/journey/rural/daily.js';
import { showFarm } from '../public/journey/rural/farm/panel.js';

const env = { ...clock(new Date(2026, 10, 11, 10)), actor: 'driver', mode: 'drive', position: regions.hoengseong };
const base = { region: 'hoengseong', crop: 'beef', centre: 0, channel: 'wholesale', quantity: 1 };
const send = (s, type, args = {}, at = env) => execute(s, {
  ...base, actor: at.actor, rev: s.rev, day: at.day, type, ...args,
}, at);
const apply = (s, type, args, at) => {
  const snapshot = JSON.stringify(s);
  const result = send(s, type, args, at);
  assert.equal(result.error, undefined);
  assert.equal(JSON.stringify(s), snapshot);
  assert.equal(valid(JSON.parse(JSON.stringify(result.state))), true);
  return result.state;
};
let s = blank();
assert.equal(valid(s), true);
assert.equal(send(s, 'farm', { work: 'clean', rev: 1 }).error, 'stale');
assert.equal(send(s, 'farm', { work: 'clean' }, { ...env, position: regions.gimje }).error, 'away');
assert.equal(send(s, 'farm', { work: 'process' }).error, 'invalid');
assert.equal(send(s, 'take', { fromFarm: true }).error, 'capacity');
s = apply(s, 'farm', { work: 'clean' });
assert.equal(send(s, 'farm', { work: 'feed' }).error, 'invalid');
for (const work of ['rent', 'tractor', 'sow', 'water', 'weed', 'combine']) {
  s = apply(s, 'farm', { crop: 'corn', work });
}
assert.equal(s.farm.fuel, 2);
assert.equal(s.farm.plots['hoengseong/corn'].crates, 4);
for (const work of ['feed', 'water', 'check', 'process']) s = apply(s, 'farm', { work });
assert.equal(s.farm.plots['hoengseong/corn'].crates, 3);
const key = 'hoengseong/beef';
assert.equal(s.farm.plots[key].crates, 2);
assert.equal(s.points, 0);
assert.equal(send(s, 'take', { fromFarm: true, quantity: 3 }).error, 'capacity');
const ordinary = apply(s, 'take');
assert.equal(ordinary.farm.cargo, null);
assert.equal(ordinary.farm.plots[key].crates, 2);
const loaded = apply(s, 'take', { fromFarm: true });
assert.equal(loaded.farm.plots[key].crates, 1);
assert.equal(send(loaded, 'farm', { work: 'clean' }).error, 'busy');
assert.equal(send(loaded, 'take', { fromFarm: true }).error, 'busy');
assert.equal(valid({ ...loaded, lot: null }), false);
const returned = apply(loaded, 'return');
assert.equal(returned.farm.plots[key].crates, 2);
assert.equal(returned.claimed[key], 1);
assert.equal(send(returned, 'return').error, 'empty');
const buyer = { ...env, position: route('hoengseong', 'wholesale').at(-1) };
const chilled = apply(s, 'take', { fromFarm: true, pack: 'chill' });
assert.equal(chilled.lot.pack, 'chill');
assert.equal(chilled.packing.chill, 1);
assert.equal(send(chilled, 'handoff').error, 'away');
const chilledSale = apply(chilled, 'handoff', {}, buyer);
assert.equal(chilledSale.farm.plots[key].delivered, 1);
assert.equal(chilledSale.points, apply(apply(s, 'take', { pack: 'chill' }), 'handoff', {}, buyer).points);
assert.equal(apply(chilled, 'return').packing.chill, 1);
assert.equal(valid({ ...chilled, farm: { ...chilled.farm, cargo: 'hoengseong/corn' } }), false);
const sold = apply(loaded, 'handoff', {}, buyer);
assert.equal(sold.farm.plots[key].delivered, 1);
assert.equal(sold.farm.plots[key].crates, 1);
assert.equal(sold.points, apply(ordinary, 'handoff', {}, buyer).points);
assert.equal(send(sold, 'handoff', {}, buyer).error, 'empty');
assert.equal(valid({ ...sold, farm: { ...sold.farm, energy: -1 } }), false);
assert.equal(valid({ ...sold, farm: { ...sold.farm, plots: { 'toString/rice': {} } } }), false);
const tomorrow = inspectFarm(sold.farm, env.day + 1, 'hoengseong', 'corn');
assert.equal(tomorrow.energy, 20);
assert.equal(tomorrow.fuel, 0);
assert.equal(tomorrow.crates, 3);
assert.equal(workFarm(sold.farm, env.day, 'gimje', 'rice', 'tractor'), null);
let tested = 0;
for (const [region, site] of Object.entries(regions)) {
  for (const crop of site.crops) {
    if (crop === 'beef' || !inspectFarm(undefined, env.day, region, crop)) continue;
    tested++;
    let farm;
    for (let i = 0; i < 4; i++) {
      for (const work of ['till', 'sow', 'water', 'weed', 'pick']) {
        farm = workFarm(farm, env.day + i, region, crop, work);
        assert.equal(Boolean(farm), true);
      }
    }
    assert.equal(inspectFarm(farm, env.day + 4, region, crop).crates, 12);
    for (const work of ['till', 'sow', 'water', 'weed']) farm = workFarm(farm, env.day + 4, region, crop, work);
    assert.equal(workFarm(farm, env.day + 4, region, crop, 'pick'), null);
  }
}
assert.equal(tested, 10);
const buttons = [];
let issued;
const ui = { box() {}, line() {}, row() {}, button(_, label, click, primary, disabled) {
  buttons.push({ label, click, disabled });
} };
showFarm(ui, {}, x => x, s, env, base, true, base, (type, args) => { issued = { type, ...args }; });
const dispatch = buttons.find(b => b.label.startsWith('내 창고에서 출하'));
assert.equal(dispatch.disabled, false);
dispatch.click();
assert.equal(issued.type, 'take');
assert.equal(issued.fromFarm, true);
console.log('Farm cycles, livestock, dispatch and settlement passed.');
