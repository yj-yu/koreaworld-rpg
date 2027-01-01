import assert from 'node:assert/strict';
import test from 'node:test';
import { siteReadiness } from '../public/nature/index.js';
import { animatedTheme } from '../public/countryside/animated.js';
import { THEMES, loadCountry } from '../public/countryside/index.js';
import * as paddy from '../public/countryside/paddy/theme.js';

test('passing through many rural locations retains only two scans of waiting sites', () => {
  const pending = siteReadiness();
  for (let i = 0; i < 4000; i++) {
    pending.begin();
    for (let j = 0; j < 5; j++) {
      const key = 'field:' + i + ',' + j;
      assert.equal(pending.observed(key), false);
      assert.equal(pending.observed(key), false);
    }
    assert.ok(pending.size <= 10);
  }
  pending.begin();
  pending.begin();
  assert.equal(pending.size, 0);
});

test('repeatedly skipped builds remain eligible once per scan until departure', () => {
  const pending = siteReadiness();
  for (let scan = 1; scan <= 12; scan++) {
    pending.begin();
    assert.equal(pending.observed('yard:1'), scan >= 3);
    assert.equal(pending.observed('yard:1'), false);
  }
  pending.begin();
  pending.begin();
  assert.equal(pending.observed('yard:1'), false);
});

test('a brief visit cannot skip the next warmup, including duplicate observations', () => {
  const pending = siteReadiness();
  for (const expected of [false, false, null, false, false, true]) {
    pending.begin();
    if (expected === null) continue;
    assert.equal(pending.observed('gate:1'), expected);
    assert.equal(pending.observed('gate:1'), false);
  }
});

function scene(t) {
  const before = globalThis.__game;
  t.after(() => {
    if (before === undefined) delete globalThis.__game;
    else globalThis.__game = before;
  });
  return value => {
    const lamp = { value };
    globalThis.__game = { scene: { getObjectByName: () => ({ material: { uniforms: { uGlow: lamp } } }) } };
    return lamp;
  };
}

test('a late scene disposal cannot remove the active farm or reuse the former lamp', async t => {
  const light = scene(t);
  const saved = THEMES.slice();
  t.after(() => THEMES.splice(0, THEMES.length, ...saved));
  const instances = [];
  const theme = animatedTheme(() => {
    const state = { disposed: 0, glows: [] };
    instances.push(state);
    return {
      tick(x, z, glow) { state.glows.push(glow); },
      dispose() { state.disposed++; }
    };
  });
  THEMES.splice(0, THEMES.length, async () => theme);

  async function visit() {
    const controller = new AbortController(), mods = [], failures = [];
    await loadCountry({ json: async () => [] }, m => mods.push(m), e => failures.push(e), controller.signal);
    assert.deepEqual(failures, []);
    const [{ m, data }] = mods;
    return { tick: (x = 20000) => m.sites(data, x, 0, 0), close: () => controller.abort() };
  }

  light(.2);
  const a = await visit();
  a.tick();
  const lamp = light(.8);
  const b = await visit();
  b.tick();
  a.close();
  a.tick();
  lamp.value = .7;
  b.tick();
  assert.deepEqual(instances, [
    { disposed: 1, glows: [.2] },
    { disposed: 0, glows: [.8, .7] }
  ]);
  b.tick(0);
  b.tick(0);
  assert.equal(instances[1].disposed, 1);
  light(.9);
  b.tick();
  b.close();
  b.close();
  assert.deepEqual(instances[2], { disposed: 1, glows: [.9] });
});

test('changing scenes within a visit replaces the old renderer before ticking the new one', t => {
  const light = scene(t);
  const events = [];
  const paddies = animatedTheme((env, scene) => ({
    scene, dispose() { events.push('dispose'); }
  }), (renderer, x, z, game) => {
    assert.equal(game.scene, renderer.scene);
    events.push([x, z]);
  });
  const session = paddies.load();
  light(0);
  paddies.sites(session, 1, 2);
  light(1);
  paddies.sites(session, 3, 4);
  paddies.away(session);
  assert.deepEqual(events, [[1, 2], 'dispose', [3, 4], 'dispose']);
  assert.deepEqual(session, { renderer: null, scene: null, lamps: null });
});

test('late paddy disposal leaves the new scene terrain enabled until its own departure', t => {
  const light = scene(t);
  const saved = globalThis.__koopPaddy;
  t.after(() => {
    if (saved === undefined) delete globalThis.__koopPaddy;
    else globalThis.__koopPaddy = saved;
  });
  const terrain = globalThis.__koopPaddy = {
    uPad: { value: new Float32Array(8) },
    uPadMap: { value: new Uint32Array(72) },
    uPadLook: { value: new Uint32Array(56) }
  };
  const visit = (x, day) => {
    light(.8);
    globalThis.__game.st = { pos: { y: 100 } }; // airborne, terrain only
    const owner = paddy.load();
    paddy.sites(owner, x, 1000, 0, { H: () => 0, county: () => null, day });
    assert.equal(terrain.uPad.value[2], 1);
    return owner;
  };
  const first = visit(20000, 80);
  const second = visit(40000, 240);
  const active = terrain.uPad.value.slice();
  paddy.away(first);
  paddy.away(first);
  assert.deepEqual(terrain.uPad.value, active);
  paddy.away(second);
  assert.ok(terrain.uPad.value.every(v => v === 0));
});
