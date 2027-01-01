// 눈 오거나 길이 얼면 배달 오토바이('delivery', public/carjack/street-traffic.js)도 쉼: 지방 'meal'과 같은 dlvStop(traffic-ext/freight.js)
import assert from 'node:assert/strict';
globalThis.window = globalThis; globalThis.document ??= { baseURI: 'http://localhost/' };
globalThis.fetch = async () => ({ ok: false, json: async () => ({}) });
const { createStreetTraffic } = await import('../public/carjack/street-traffic.js');
const ag = (kind, c0 = false) => ({ kind, c0, active: false, motion: new Float64Array(14), slot: 1 });
const A = [ag('delivery'), ag('delivery', true), ag('sedan')];
globalThis.__game = { traffic: { agents: A, graph: { edges: [] } }, st: { pos: { x: 0, z: 0 } }, weather: { mode: 'snow' }, manifest: {} };
const S = createStreetTraffic();
S.update(0.6);
assert.deepEqual(A.map(a => a.c0), [true, true, false], '눈: 배달 오토바이 쉼');
globalThis.__game.weather = { mode: 'clear', icy: true }; S.update(0.6);
assert.deepEqual(A.map(a => a.c0), [true, true, false], '언 길');
globalThis.__game.weather = { mode: 'rain' }; S.update(0.6);
assert.deepEqual(A.map(a => a.c0), [false, true, false], '비: 다시 달림(원래 c0 그대로)');
console.log('[PASS] delivery-snow');

// 시골 오토바이('rural' 구역 moto)도 눈, 언 길엔 쉼
{ const F = await import('../public/traffic-ext/freight.js'), src = (await import('node:fs')).readFileSync('public/traffic-ext/freight.js', 'utf8');
  assert.match(src, /z === 'rural' \? rural && h >= 7 && h < 19 && !dlvStop\(\)/);
  globalThis.__game = { weather: { mode: 'snow' } }; assert.equal(F.dlvStop(), true); console.log('[PASS] delivery-snow rural'); }
process.exit(0);
