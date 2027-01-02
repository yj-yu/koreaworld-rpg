// Seoul traditional market entrance gates (public/props-ext/market-gates-seoul.js): data file and the gate spot rules
import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { along, gateSpots, nameHash, SCHEMES, createMarketGatesSeoul } from '../public/props-ext/market-gates-seoul.js';

const J = JSON.parse(fs.readFileSync(new URL('../public/data/market-gates-seoul.json', import.meta.url), 'utf8'));
const hero = new Set(JSON.parse(fs.readFileSync(new URL('../public/data/seoul-markets.json', import.meta.url), 'utf8')).map(m => m.name));
assert.ok(J.m.length >= 100, 'market list ' + J.m.length);
for (const [n, la, lo] of J.m) {
  assert.ok(n.endsWith('시장') && !/도매|전시장|매매|야시장/.test(n), n);
  assert.ok(!hero.has(n), 'hero market drawn twice ' + n);
  assert.ok(la > 37.4 && la < 37.72 && lo > 126.75 && lo < 127.2, n);
}
// The markets stand in their own part of the city, not at a stray place point.
for (const [n, la, lo] of [['구로시장', 37.4886, 126.8853], ['자양골목시장', 37.5337, 127.0815]]) {
  const at = J.m.filter(m => m[0] === n);
  assert.ok(at.length === 1 && Math.hypot(at[0][1] - la, at[0][2] - lo) < .003, n);
}
assert.ok(/estimat/i.test(J.note), 'entrances marked as estimates');

// along a polyline
assert.deepEqual(along([[0, 0], [10, 0], [10, 10]], 15).map(v => +v.toFixed(3)), [10, 5, 0, 1]);
assert.equal(along([[0, 0], [3, 0]], 5), null);

// a market alley (class 5, 4 m) running north from a 20 m arterial along z = 0; the market point 30 m up the alley
const art = { c: 1, w: 20, pts: [[-200, 0], [200, 0]] };
const alley = { c: 5, w: 4, pts: [[0, 0], [0, 60], [0, 120]] };
const side = { c: 5, w: 4, pts: [[0, 60], [80, 60]] }; // same class: no gate where it joins
let s = gateSpots(0, 30, [art, alley, side]);
assert.equal(s.length, 1, JSON.stringify(s));
const [x, z, yaw, hw] = s[0];
assert.ok(Math.abs(x) < 1e-6 && Math.abs(z - 12.5) < 1e-6, 'set back by half the big road + 2.5 m: ' + z);
assert.ok(Math.abs(yaw) < 1e-6, 'faces into the alley');
assert.equal(hw, 2);
// the far end meets a wider class 4 road: second gate, 40 m or more from the first
const c4 = { c: 4, w: 7, pts: [[-100, 120], [100, 120]] };
s = gateSpots(0, 60, [art, alley, c4]);
assert.equal(s.length, 2);
assert.ok(s.some(q => Math.abs(q[1] - (120 - 3.5 - 2.5)) < 1e-6 && Math.abs(Math.abs(q[2]) - Math.PI) < 1e-6), JSON.stringify(s));
// a market far from the alley, bridges and wide roads are not alleys
assert.equal(gateSpots(300, 30, [art, alley]).length, 0);
assert.equal(gateSpots(0, 30, [art, { ...alley, bridge: 1 }]).length, 0);
assert.equal(gateSpots(0, 30, [art, { ...alley, w: 10 }]).length, 0);
// colour schemes are stable by name
assert.equal(nameHash('구로시장') % SCHEMES.length, nameHash('구로시장') % SCHEMES.length);
const src = fs.readFileSync(new URL('../public/props-ext/market-gates-seoul.js', import.meta.url), 'utf8');
assert.ok(src.includes('instanceMatrix[2]'), 'atlas cell from the plate z scale');
assert.ok(fs.readFileSync(new URL('../public/props-ext/sign-extras.js', import.meta.url), 'utf8').includes('mg?.dispose()'));
// Moving past a market on the phone must not leave the 1024 by 1152 sheet behind.
{
  const scene = new THREE.Scene(), extra = [], held = [], ink = [];
  const slots = scene.userData.boxPool = { refs: 1, set(k, m, c, n) { this.n = n; }, clear() { this.n = 0; }, release() { this.refs--; } };
  const roads = [art, alley].map(r => ({ ...r, pts: r.pts.map(([x, z]) => [x + 250, z + 220]) }));
  const pos = { x: 1700, z: 250 };
  const globals = ['__game', 'document', 'fetch', 'setInterval', 'clearInterval'];
  const before = globals.map(k => Object.getOwnPropertyDescriptor(globalThis, k));
  let tick, live = true, gates;
  const step = async (n = 1) => { for (let i = 0; i < n; i++) { tick(); await Promise.resolve(); } };
  try {
    globalThis.__game = { st: { pos }, manifest: { origin: { lon: 0, lat: 0, kx: 1, kz: 1 } },
      streamer: { collider: { extra, kindAt() {}, sidewalkAt: () => 20 }, isChunkLoaded: () => true,
        roadsOfChunk: () => roads, shopsAt: () => [[249, 237], [251, 241], [249, 244]] } };
    globalThis.document = { baseURI: 'http://localhost/', createElement() {
      const cv = { getContext: () => ({ clearRect() {}, fillText: name => ink.push(name) }) };
      held.push(cv); return cv;
    } };
    globalThis.fetch = async () => ({ json: async () => ({ m: [['시장', -250, 250]] }) });
    globalThis.setInterval = f => { tick = f; return 52; };
    globalThis.clearInterval = id => { assert.equal(id, 52); live = false; };
    gates = createMarketGatesSeoul({ THREE }, scene);
    await step(12);
    assert.equal(held.length, 0);
    assert.equal(slots.refs, 1);
    const arrive = async () => {
      pos.x = 250; await step(3);
      const signs = scene.getObjectByName('market-gates-seoul-text');
      assert.equal(gates.count, 1);
      assert.equal(slots.refs, 2);
      assert.equal(slots.n, 10);
      assert.equal(signs.count, 2);
      assert.equal(extra.length, 2);
      assert.equal(held.at(-1).width, 1024);
      assert.equal(held.at(-1).height, 1152);
      return signs;
    };
    const first = await arrive(), gone = [];
    for (const item of [first.geometry, first.material, first.material.map, first]) item.addEventListener('dispose', () => gone.push(item));
    pos.x = 1700; await step();
    assert.ok(!first.parent && !slots.n && !extra.length && !gates.count);
    assert.equal(await arrive(), first);
    assert.deepEqual(ink, ['시장']);
    pos.x = 1700; await step(5);
    assert.equal(gone.length, 4);
    assert.equal(slots.refs, 1);
    assert.equal(held[0].width * held[0].height, 1);
    assert.notEqual(await arrive(), first);
    assert.deepEqual(ink, ['시장', '시장']);
    gates.dispose(); gates.dispose();
    assert.ok(!live && !extra.length && !slots.n && !scene.children.length && slots.refs === 1);
    assert.ok(held.length === 2 && held.every(c => c.width * c.height === 1));
  } finally {
    if (live) gates?.dispose();
    globals.forEach((k, i) => { if (before[i]) Object.defineProperty(globalThis, k, before[i]); else delete globalThis[k]; });
  }
}
console.log('market-gates-seoul: PASS (' + J.m.length + ' markets)');
