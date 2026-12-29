// Real grounds meshes, the renderer's publication boundary and both users of openings().
import assert from 'node:assert/strict';
import { sculpt } from '../public/nature/kit.js';
import { publishSite, unpublishSite } from '../public/nature/index.js';
import { build } from '../public/grounds/points/theme.js';
import { openings } from '../public/interact/bins.js';
import { createLoose } from '../public/interact/loose.js';
import { createHands } from '../public/interact/hands.js';
import { createStreetScenes } from '../public/npc/street-scenes.js';

const flat = () => 0;
const find = () => null;
const game = { scene: { userData: { nature: {} } }, surfaceAt: flat, npc: { active: [] } };
globalThis.__game = game;
const env = { H: flat, free: () => true, shown: new Set(), nature: game.scene.userData.nature };
const scan = (x = 0, z = 0, r = 14) => openings(find, x, z, r);
const id = 'points:sample';
function shape(look, options = {}, context = env) {
  const site = { kind: 'bin', x: 0, z: 4, deep: .5, wide: .6, look, yaw: Math.PI, ...options };
  const out = { coll: [], near: sculpt(), far: sculpt() };
  for (const _ of build(site, context, out)) {}
  const near = out.near.done();
  const display = (drawn = near) => {
    for (const show of env.shown) show(new Map([[id, { near }]]), new Map([[id + '+', drawn]]));
  };
  publishSite(env, id, out);
  return { near, display };
}
const drop = () => unpublishSite(env, id);
assert.deepEqual(scan(), []);
shape(2, {}, { ...env, free: () => false }).display();
assert.equal(env.shown.size, 0, 'blocked model has no target');
for (const look of [0, 1, 2, 3]) {
  const { display, near } = shape(look, { x: 2, yaw: .85 }, { ...env, H: (x, z) => .01 * x + .02 * z });
  assert.equal(scan().length, 0, 'built, waiting for visibility');
  display();
  const slots = scan();
  assert.equal(slots.length, look % 2 ? 2 : 1);
  assert.equal(scan(40, 0).length, 0);
  // Match the vertices of the actual aperture, including the sloping footing.
  const close = (a, b) => Math.abs(a - b) < 1e-5;
  for (const slot of slots) {
    const points = [];
    for (let i = 0; i < near.p.length; i += 3) {
      const dx = near.p[i] - slot.x, dy = near.p[i + 1] - slot.y, dz = near.p[i + 2] - slot.z;
      const across = dx * slot.fz - dz * slot.fx;
      if (slot.round) {
        if (close(dy, 0) && close(Math.hypot(dx, dz), .17)) points.push(i);
      } else if (close(dx * slot.fx + dz * slot.fz, 0) && close(Math.abs(across), look === 2 ? .12 : .09)
        && close(Math.abs(dy), look === 2 ? .05 : .06)) points.push(i);
    }
    assert.ok(points.length >= 6, 'slot centred on near geometry');
  }
  display({});
  assert.equal(scan().length, 0, 'old mesh under same key');
  assert.ok(slots.every(b => b.hidden));
  display();
  assert.equal(scan().length, slots.length);
  drop();
  assert.ok(slots.every(b => b.hidden));
  assert.equal(env.shown.size, 0);
  assert.equal(env.nature.bins, null);
}

function walker() {
  const vec = () => ({ x: 0, y: 0, z: 0, set(x, y, z) { Object.assign(this, { x, y, z }); } });
  const st = { mode: 'walk', pos: vec(), yaw: 0, camYaw: Math.PI, camPitch: 0, onGround: true, walkPhase: 0 };
  const velVec = vec(), G = () => game;
  const hands = createHands({ st, keys: new Set(), velVec, G });
  const loose = createLoose({ st, g: { velVec }, hands, find, T: { toss: 'throw', bin: 'dispose' }, G });
  function step(n) {
    for (let i = 0; i < n; i++) {
      st.seat?.(1 / 60); hands.step(1 / 60); loose.step(1 / 60);
    }
  }
  function label() {
    const list = [];
    loose.near(st.pos.x, st.pos.z, list);
    return list[0]?.label;
  }
  return { loose, step, label };
}

for (const [look, z, yaw, cancel] of [[1, 4, Math.PI, false], [0, 1.4, 0, false], [2, 1.5, Math.PI, false],
  [3, 4, Math.PI, true], [2, 1.5, Math.PI, true], [2, 4, 0, false]]) {
  shape(look, { z, yaw }).display();
  const { loose, step, label } = walker();
  const can = loose.add('can', 0, 0, .65);
  step(30);
  const pick = loose.pick(can);
  step(180); await pick;
  assert.equal(loose.held, can);
  if (look === 2 && yaw === 0) {
    assert.equal(label(), 'throw', 'closed back of the bin');
    drop(); continue;
  }
  assert.equal(label(), 'dispose');
  const random = Math.random;
  try {
    Math.random = () => .5;
    const pending = loose.toss();
    if (cancel) drop();
    step(180); await pending;
  } finally { Math.random = random; }
  assert.equal(loose.all.includes(can), cancel, JSON.stringify({ look, z, cancel }));
  drop();
}

for (const cancel of [false, true]) {
  shape(0, { z: 2 }).display();
  const scenes = createStreetScenes({ ok: () => true, wall: () => false, bins: scan, rand: () => .2 });
  const a = { npc: { uuid: 'resident', age: 40 }, _cid: 'cr:1', x: 0, y: 0, z: 1.28, yaw: 0, spd: 1.25, wt: 0, sbg: 5, isCrowd: true, gm: 0 };
  let reached = false;
  for (let i = 0; i < 240; i++) {
    scenes.step(i / 30, 1 / 30, [a], 0, 0, 14);
    if (a.act?.need && !reached) {
      reached = true;
      assert.equal(a.act.need, 'cup');
      assert.equal(a.sbg, 0);
      if (cancel) drop();
    }
  }
  assert.ok(reached);
  assert.equal(scenes.stats.binned, cancel ? 0 : 1);
  assert.equal(a.sbg, cancel ? 5 : 0);
  drop();
}
delete globalThis.__game;
console.log('Regional bin geometry, visibility, player throws, direct placement and citizen cleanup passed.');
