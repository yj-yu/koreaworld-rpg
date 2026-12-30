import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { WATER_SITES } from '../public/grounds/dams/water-sites.js';
import { PLACES } from '../public/visit/places.js';
import { makeKit } from '../public/visit/kit.js';
import { interruptVisitors } from '../public/lib/visitor.js';

let now = 1700000000000, xp = 0, panel, toast, disk, fail = false;
Date.now = () => now;
globalThis.fetch = async url => new Response(readFileSync(url));
const st = { pos: {}, mode: 'walk' };
const npc = { life: { n: { uuid: 'one' } } };
const g = globalThis.__game = {
  st, npc, map: {}, toast: s => { toast = s; },
  interact: { show(title, lines, rows) { panel = { title, lines, rows }; } },
  ensureQuests: async () => ({ addXp(n) { xp += n; } }),
};
const god = globalThis.__god = { s: {}, sv() {
  if (fail) return false;
  disk = JSON.stringify(this.s);
} };

for (const site of WATER_SITES) {
  const place = PLACES.find(p => p.id === 'work-' + site.id);
  const K = makeKit({ place });
  const visit = await (await place.load()).create(K);
  function offer() {
    const out = [];
    visit.near(st.pos.x, st.pos.z, out);
    return out.find(o => o.icon === '💧');
  }
  st.pos = { x: place.x, z: place.z };
  offer().run();
  assert.deepEqual(g.map.dest, { x: site.x, z: site.z, label: site.name });
  st.pos = { ...site, x: site.x + 36 };
  assert.equal(offer(), undefined);
  st.pos = { ...site };
  st.mode = 'car';
  assert.equal(offer(), undefined);
  st.mode = 'walk';
  const observe = () => { panel = null; offer().run(); return panel; };
  const click = i => observe().rows[i][2]();
  assert.match(observe().title, new RegExp(site.name));
  if (site.id === 'andong') {
    const stale = observe().rows[0][2];
    interruptVisitors(st);
    stale();
    fail = true;
    click(1);
    fail = false;
    assert.equal(K.kept.waterGame, undefined);
    const again = observe().rows[0][2];
    click(1);
    again();
    god.s = JSON.parse(disk);
    assert.deepEqual(K.kept.waterGame.choices, [1]);
    now += 4999;
    assert.equal(observe(), null);
    assert.match(toast, /1초/);
    now++;
    click(0);
    now += 5000;
    assert.match(observe().lines.join(' '), /모자랍니다/);
    click(0);
    assert.deepEqual(K.kept.waterGame.choices, []);
    const win = () => {
      for (const choice of [0, 0, 1, 1]) {
        click(choice);
        god.s = JSON.parse(disk);
        now += 5000;
      }
    };
    win();
    const pending = click(0);
    npc.life.n.uuid = 'two';
    await pending;
    assert.equal(xp, 0);
    npc.life.n.uuid = 'one';
    const claim = observe().rows[0][2];
    await Promise.all([claim(), claim()]);
    assert.equal(xp, 100);
    god.s = JSON.parse(disk);
    click(1);
    assert.equal(g.map.dest.x, WATER_SITES[1].x);
    click(0);
    win();
    assert.match(observe().rows[0][0], /다시/);
    assert.equal(xp, 100);
  }
  K.kept.waterGame = { v: 2 };
  assert.equal(observe(), null);
  assert.deepEqual(K.kept.waterGame, { v: 2 });
  delete K.kept.waterGame;
  const action = observe().rows[0][2];
  visit.dispose();
  K.clear();
  action();
  assert.equal(K.kept.waterGame, undefined);
}
