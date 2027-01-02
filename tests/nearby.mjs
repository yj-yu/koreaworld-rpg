// Two feature groups share the world's existing update and the same E key.
import assert from 'node:assert/strict';
import { followNearby } from '../public/lib/nearby.js';

const P = { x: 5e4, z: 0 }, scene = {}, service = () => ({
  prompts: [],
  register(p) { this.prompts.push(p); },
  ask() { const out = []; for (const p of this.prompts) p.near(P.x, P.z, out); return out; },
});
const warn = console.warn, saved = globalThis.__game, game = globalThis.__game = { interact: service() };
const frame = (dt = 1 / 60) => scene.userData?.nearby?.step(dt, P);
const make = (name, period) => {
  const stats = { frames: 0, scans: 0, dt: null };
  stats.detach = followNearby(scene, {
    period, scan(p) { stats.scans++; return p.x < 100; },
    near(x, z, out) { out.push(name); },
    step(dt, p) { stats.frames++; stats.dt = dt; assert.equal(p, P); },
  });
  return stats;
};
try {
  const a = make('a', .5), b = make('b', 1);
  for (let k = 0; k < 3600; k++) frame();
  assert.equal(a.frames + b.frames, 0);
  assert.ok(a.scans >= 115 && a.scans <= 121);
  assert.ok(b.scans >= 59 && b.scans <= 61);
  const first = game.interact;
  assert.equal(first.prompts.length, 0);
  // A deferred first street update can finish in a station.
  game.st = { metro: {} };
  P.x = 0; frame();
  assert.equal(a.frames + b.frames, 0);
  assert.equal(first.prompts.length, 0);
  game.st.metro = null;
  frame();
  assert.equal(a.frames, 1); assert.equal(b.frames, 1);
  assert.equal(first.prompts.length, 1); assert.deepEqual(first.ask(), ['a', 'b']);
  const next = game.interact = service();
  frame(.25);
  assert.equal(b.dt, .1); assert.deepEqual(first.ask(), []);
  assert.equal(next.prompts.length, 1); assert.deepEqual(next.ask(), ['a', 'b']);
  a.detach(); a.detach(); assert.deepEqual(next.ask(), ['b']);
  P.x = 1500; frame(); assert.deepEqual(next.ask(), []); assert.equal(b.frames, 2);
  P.x = 0; frame(); assert.equal(next.prompts.length, 1); assert.deepEqual(next.ask(), ['b']);
  b.detach(); frame();
  assert.deepEqual(next.ask(), []); assert.equal(a.frames, 2); assert.equal(b.frames, 3);
  // Static visits need no E key. A broken prompt cannot hide the next place.
  game.interact = service();
  const still = followNearby(scene, { period: 1, scan: () => true });
  frame(); assert.equal(game.interact.prompts.length, 0);
  let warnings = 0;
  console.warn = () => warnings++;
  const lost = followNearby(scene, { period: 1, scan: () => true,
    near(x, z, out) { out.push('bad'); throw Error('not ready'); } });
  const c = make('nearby', .5);
  frame(); assert.deepEqual(game.interact.ask(), ['nearby']);
  frame(); assert.deepEqual(game.interact.ask(), ['nearby']);
  assert.equal(warnings, 1); assert.equal(c.frames, 2);
  still(); lost(); c.detach();
  assert.ok(!('nearby' in scene.userData));
  const again = make('again', 1);
  c.detach(); frame(); assert.equal(again.frames, 1);
  again.detach(); assert.ok(!('nearby' in scene.userData));
  console.log('nearby: no distant frames, immediate travel, one shared prompt and independent disposal');
} finally {
  console.warn = warn;
  if (saved === undefined) delete globalThis.__game; else globalThis.__game = saved;
}

// A real street registry must not pull in the 3D kits or activities on the other side of the country.
const { registerHooks } = await import('node:module');
const root = new URL('../public/', import.meta.url).href, savedDocument = globalThis.document;
const loaded = new Set(), hooks = registerHooks({ load(url, ctx, next) {
  if (url.startsWith(root)) loaded.add(url.slice(root.length));
  return next(url, ctx);
} });
try {
  const { createVisit } = await import('../public/visit/index.js');
  const { PLACES } = await import('../public/visit/places.js');
  const away = { x: 240000, z: 270000 }, farScene = {}, interact = service();
  globalThis.__game = { st: { pos: away }, heightAt: () => 0, interact };
  const region = createVisit({}, farScene);
  for (let i = 0; i < 3600; i++) farScene.userData.nearby.step(1 / 60, away);
  assert.equal(region.live.size, 0);
  assert.equal(interact.prompts.length, 0);
  // Distant sites may load their registries only. Keep the telescope and exhibit models out of startup.
  for (const f of ['skywatch/list.js', 'waterworks/list.js', 'waterfalls/list.js', 'lighthouses/list.js', 'lighthouses/stations.js', 'exhibits/list.js']) assert.ok(loaded.delete(f), `missing registry ${f}`);
  assert.ok(PLACES.length >= 17);
  // Include nested locations whose entry points have the same basename as the registry.
  assert.deepEqual([...loaded].sort(), ['cableways/list.js', 'grounds/list.js', 'markets/list.js', 'stages/list.js', 'visit/east/list.js', 'visit/index.js', 'visit/places.js', ...['capital', 'gangwon-chungcheong', 'honam-jeju', 'index', 'yeongnam'].map(f => `visit/reserve/regions/${f}.js`), 'visit/reserve/sites.js', 'visit/west/list.js']);
  const { EAST } = await import('../public/visit/east/list.js');
  globalThis.document ??= { baseURI: root };
  for (const [id] of EAST) {
    const { x, z, r } = PLACES.find(p => p.id === id);
    const move = d => farScene.userData.nearby.step(.01, Object.assign(away, { x: x + d, z }));
    // A visible dam or lighthouse may share the valley or the shore. Yongpyong and Alpensia may share the same ski visit.
    // Verify every extra module stays inside its own exit radius as the player moves.
    const awake = () => [...region.live.keys()].filter(k => {
      const otherSki = k !== id && k.startsWith('ski') && id.startsWith('ski');
      if (!/^(?:work|light)-/.test(k) && !otherSki) return true;
      const p = PLACES.find(q => q.id === k);
      assert(p && Math.hypot(away.x - p.x, away.z - p.z) <= p.r * 1.25, k);
      return false;
    });
    move(0); assert.deepEqual(awake(), [id]);
    move(1.1 * r); assert.deepEqual(awake(), [id]);
    move(1.3 * r); assert.deepEqual(awake(), []);
  }
  // All seven imports may complete after departure. No models or prompts may attach.
  await Promise.all([...EAST.map(p => p[4]()), import('../public/visit/kit.js')]);
  assert.equal(region.live.size, 0);
  assert.deepEqual(interact.ask(), []);
  region.dispose(); assert.equal(farScene.userData.nearby, undefined);
} finally {
  hooks.deregister();
  if (savedDocument === undefined) delete globalThis.document; else globalThis.document = savedDocument;
  if (saved === undefined) delete globalThis.__game; else globalThis.__game = saved;
}
