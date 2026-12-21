import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as THREE from 'three';
import { createZeroHitch, dropCpu, warmHidden } from '../src/zero-hitch.js';
import { seoulHour, sessionTime } from '../src/session-time.js';
import { keyClaims, claimKey, releaseKey, clearKeyClaims, claimed } from '../src/key-claims.js';

let passed = 0;
async function test(name, fn) {
  await fn();
  passed++;
}

// 1. i18n.js runtime safety, fetch failure recovery, keepKo, and dispose()
await test('i18n.js guards non-string inputs, recovers from failed fetch, preserves brand names, and disposes cleanly', async () => {
  const src = fs.readFileSync('public/i18n/i18n.js', 'utf8');
  let obsDisconnected = 0;
  let fetchCount = 0;
  const docEl = {
    lang: 'ko',
    nodeType: 1,
    nodeName: 'HTML',
    hasAttribute: () => false,
    getAttribute: () => null,
    closest: () => null,
  };
  const sandbox = {
    URL,
    Promise,
    Map,
    Set,
    WeakMap,
    RegExp,
    Math,
    Object,
    Array,
    String,
    Number,
    Error,
    isFinite,
    parseFloat,
    console,
    document: {
      baseURI: 'https://example.com/koreaworld-rpg/',
      documentElement: docEl,
      createTreeWalker: () => ({ nextNode: () => null }),
    },
    MutationObserver: class {
      observe() {}
      takeRecords() { return []; }
      disconnect() { obsDisconnected++; }
    },
    fetch: async () => {
      fetchCount++;
      if (fetchCount === 1) return { ok: false, status: 503 };
      return {
        ok: true,
        json: async () => ({
          '설정': 'Settings',
          '{0}명': '{0} people',
        }),
      };
    },
  };
  sandbox.window = sandbox;
  vm.runInNewContext(src, sandbox);
  const i18n = sandbox.window.__i18n;
  assert.ok(i18n);

  // Non-string inputs never throw
  assert.equal(i18n.en(null), '');
  assert.equal(i18n.en(undefined), '');
  assert.equal(i18n.en(123), '');
  assert.equal(i18n.tr(null), null);
  assert.equal(i18n.tr(undefined), undefined);

  // First enable fails -> rolls back on=false and lang='ko' so retry works
  await assert.rejects(() => i18n.enable(), /en\.json 503/);
  assert.equal(i18n.on, false);
  assert.equal(docEl.lang, 'ko');

  // Cancel while loading. A late response cannot switch the UI back to
  // English or cache an incomplete translation for the next attempt.
  const loading = i18n.enable();
  assert.equal(i18n.on, false);
  assert.equal(i18n.tr('설정'), '설정');
  i18n.disable();
  await loading;
  assert.equal(docEl.lang, 'ko');
  assert.equal(i18n.on, false);

  await Promise.all([i18n.enable(), i18n.enable()]);
  assert.equal(fetchCount, 2);
  assert.equal(i18n.on, true);
  assert.equal(docEl.lang, 'en');
  assert.equal(i18n.tr('설정'), 'Settings');
  assert.equal(i18n.tr('3명'), '3 people');
  // Brand / apartment names: since the 10th critic round English never leaves Hangul; a brand word that would romanize into
  // gibberish is dropped and the place type stays ('래미안아파트' -> 'Apartment complex')
  assert.match(i18n.en('래미안아파트'), /^[^가-힣]*Apartment[^가-힣]*$/);
  assert.equal(i18n.en('부산역'), 'Busan Station');

  i18n.dispose();
  assert.equal(i18n.on, false);
  assert.equal(docEl.lang, 'ko');
  assert.equal(obsDisconnected, 1);
});

// 2. zero-hitch.js error isolation, finite cap/maxD guards, and dispose()
await test('zero-hitch.js isolates warmObj errors, guards maxVis/maxD, and restores Object3D.prototype.add on dispose', () => {
  assert.equal(dropCpu(null), null);
  assert.deepEqual(dropCpu({}), {});

  const addBefore = THREE.Object3D.prototype.add;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 1000);
  camera.position.set(0, 10, 0);
  camera.updateMatrixWorld();
  const renderer = {
    shadowMap: { enabled: true },
    properties: { get: () => ({ currentProgram: null }) },
    extensions: { has: () => true },
    compile: () => [],
    compileAsync: () => { throw new Error('boom'); },
  };
  const zh = createZeroHitch({ renderer, scene, camera });
  assert.notEqual(THREE.Object3D.prototype.add, addBefore);

  // Hidden mesh queued for warmHidden must remain hidden even if compileAsync throws
  const hiddenMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
  hiddenMesh.visible = false;
  scene.add(hiddenMesh);
  warmHidden(hiddenMesh);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial());
  sprite.position.set(0, 10, -50);
  sprite.visible = true;
  for (let i = 0; i < 95; i++) zh.updateLabels([sprite], camera, false, 8);
  assert.equal(hiddenMesh.visible, false, 'hidden mesh visibility must be restored after warmObj error');

  // maxVis <= 0 hides labels cleanly; NaN falls back to default cap
  sprite.visible = true;
  assert.equal(zh.updateLabels([sprite], camera, false, 0), 0);
  assert.equal(sprite.visible, false);
  assert.equal(zh.updateLabels([sprite], camera, false, -5), 0);
  assert.equal(zh.updateLabels([sprite], camera, false, NaN), 1);

  // cullChunkDetails with NaN maxD uses fallback safely
  const signMesh = { visible: false };
  const loaded = new Map([['0,0', { tx: 0, tz: 0, signMesh, group: { userData: {} } }]]);
  zh.cullChunkDetails(loaded, camera, NaN, false);
  assert.equal(signMesh.visible, true);

  zh.dispose();
  assert.equal(THREE.Object3D.prototype.add, addBefore, 'dispose must restore Object3D.prototype.add');
  hiddenMesh.geometry.dispose();
  hiddenMesh.material.dispose();
  sprite.material.dispose();
});

// 3. session-time.js negative/NaN timestamp & hour guards
await test('session-time.js handles negative/NaN timestamps and non-finite online or debug hours', () => {
  const neg = seoulHour(-3600e3);
  assert.ok(neg >= 0 && neg < 24, `expected [0,24), got ${neg}`);
  const nanH = seoulHour(NaN);
  assert.ok(Number.isFinite(nanH) && nanH >= 0 && nanH < 24);

  let onlineHour = undefined;
  const draws = [];
  const game = {
    online: { get hour() { return onlineHour; } },
    env: {
      tod: 'noon',
      pinnedTod: '',
      pinTod(v) { this.pinnedTod = v; },
      syncTime(id) { draws.push(id); this.tod = id; },
    },
  };
  const sync = sessionTime(game);
  game.hour = NaN;
  assert.equal(game.hour, undefined);
  game.hour = -2;
  assert.equal(game.hour, 22);
  game.hour = 26.5;
  assert.equal(game.hour, 2.5);

  // Non-finite online hour must not spuriously switch to sunset
  onlineHour = NaN;
  sync();
  assert.equal(game.env.tod, 'noon');
  assert.equal(draws.length, 0);

  onlineHour = 25; // wraps to 1 AM -> night
  sync();
  assert.equal(game.env.tod, 'night');
});

// 4. key-claims.js lifecycle and error isolation
await test('key-claims.js supports claimKey release, non-function entries, throwing handlers, and clearKeyClaims', () => {
  clearKeyClaims();
  const rel1 = claimKey(e => e.code === 'KeyK' && e.shiftKey);
  const relBad = claimKey('not-a-fn');
  keyClaims().add(null);
  keyClaims().add(() => { throw new Error('bad claim'); });

  assert.equal(claimed(null), false);
  assert.equal(claimed({ code: 'KeyK', shiftKey: true }), true);
  assert.equal(claimed({ code: 'KeyM', shiftKey: false }), false);

  rel1();
  rel1(); // idempotent
  relBad();
  assert.equal(claimed({ code: 'KeyK', shiftKey: true }), false);

  const fn = e => e.code === 'KeyP';
  claimKey(fn);
  assert.equal(claimed({ code: 'KeyP' }), true);
  releaseKey(fn);
  assert.equal(claimed({ code: 'KeyP' }), false);

  clearKeyClaims();
  assert.equal(keyClaims().size, 0);
});

// 5. Banned punctuation check
await test('modified runtime hygiene files contain no banned punctuation', () => {
  for (const file of [
    'public/i18n/i18n.js',
    'src/zero-hitch.js',
    'src/session-time.js',
    'src/key-claims.js',
    'tests/kr-core-runtime-hygiene.mjs',
  ]) {
    const txt = fs.readFileSync(file, 'utf8');
    assert.ok(!/[\u2014\u2013\u00b7]/.test(txt), `${file} contains banned punctuation`);
  }
});

console.log(`kr-core-runtime-hygiene: ${passed} tests passed`);
