// 서울 시내버스 승하차(public/npc/regional-crowd.js createBusRiders({ seoul: 1 }), npc.js rideS): 서울 버스(e.kr 없는 길)가
//  정류장에 서 있으면 앞문 가까이 기다리던 시민이 타고, 뒷문으로 내린다. 지방용(옵션 없음)은 서울 버스를 건드리지 않고, 서울용은
//  지방 버스를 건드리지 않는다. npc.js가 지방이 아닐 때 서울용을 만든다.
// Run: node tests/seoul-bus-riders.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createBusRiders } from '../public/npc/regional-crowd.js';

const bus = kr => ({ active: true, isBus: true, doorAt: 5, slot: 2, len: 11, _dw: 11, edge: kr ? { kr: 1, id: 7 } : { id: 7 }, lineNo: '143', motion: [0, 0, 9, 0, 0, 0, 0, 0, 1] });
const crowd = () => Array.from({ length: 8 }, (_, i) => ({ x: -3 - i * .5, y: 0, z: 4, hs0: i * 3, npc: { uuid: 's' + i }, activity: 'commute_transit', wt: 1e9 }));
const run = (opt, kr) => { const R = createBusRiders(opt), C = crowd(), B = bus(kr); R.env = { h: 12 }; R.frame(.1, 0, [B], C, { unseen: () => true, px: 0, pz: 0 }); return { R, C, B }; };
// 1. 서울용은 서울 버스에서 사람을 태운다
{ const { R, C, B } = run({ seoul: 1 }, false); assert.equal(R.stats.calls, 1, 'Seoul call'); const nb = C.filter(a => a._rd === 1).length; assert.ok(nb > 0, 'a Seoul citizen walks to the door');
  // 기사는 타는 사람이 문까지 걸어와 탈 때까지 기다린다(한 사람 2.6초, 25초까지), 문 시계(_dw)도 같이 늘어 이미 열린 만큼은 그대로
  assert.ok(B.motion[2] >= 2.6 * nb && B.motion[2] <= 25, 'held for the boarders ' + nb + ' ' + B.motion[2]); assert.ok(Math.abs(B._dw - B.motion[2] - 2) < 1e-9, 'door clock kept'); }
// 2. 지방용은 서울 버스를, 서울용은 지방 버스를 건드리지 않는다
{ const { R, C } = run({}, false); assert.equal(R.stats.calls, 0, 'regional riders leave Seoul buses alone'); assert.ok(!C.some(a => a._rd), 'nobody borrowed'); }
{ const { R } = run({ seoul: 1 }, true); assert.equal(R.stats.calls, 0, 'Seoul riders leave regional buses alone'); }
{ const { R } = run({}, true); assert.equal(R.stats.calls, 1, 'regional riders still call at regional stops'); }
// 3. npc.js 연결
const src = fs.readFileSync(new URL('../public/npc/npc.js', import.meta.url), 'utf8');
assert.match(src, /rideS = m\.createBusRiders\(\{ seoul: 1 \}\)/); assert.match(src, /rideSeoul: rideS/);
assert.match(fs.readFileSync(new URL('../src/traffic/index.js', import.meta.url), 'utf8'), /m\[2\] = RX \? \(e\.kr && TB && \(ag\.hw \|\| ag\.kind === 'coach' && TB\.on\(\) && TB\.bays\.has\(e\)\) \? TB\.dwell\(ag, e, simTime, ag\.isBus && BS\?\.at\(ag, e\)\) : RX\.busDwell\(ag, e\)\) : 3;/, 'Seoul buses stand as long as regional ones');
console.log('[PASS] seoul-bus-riders');
