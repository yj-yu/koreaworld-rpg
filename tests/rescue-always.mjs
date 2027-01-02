// 쓰러진 플레이어는 반드시 구조된다(public/traffic-ext/ambulance.js, rescue-team.js, public/life/blackout.js): 길로 갈 병원이 없으면 헬기,
// 헬기가 못 뜨면 섬 구급차나 걸어오는 구조대, 그마저 닿지 못하면 의식을 잃고 병원으로. 어느 경우에도 혼자 일어나지 않는다.
// A collapsed player is always rescued and never gets up alone: helicopter, island ambulance, a team on foot, and the blackout as the last resort.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { createService } from '../public/traffic-ext/ambulance.js';
import { witness } from '../public/life/witness.js';
import { createCasualties } from '../public/life/casualties.js';

globalThis.document ??= { baseURI: 'http://x/', body: null, head: null, getElementById: () => null };
const FAR = 200000; // 헬기 병원까지: 평소의 반경(130 km) 밖
globalThis.fetch = async u => { const craft = /craft\/[\w-]+\.bin$/.exec(String(u)); return craft ? new Response(fs.readFileSync('public/' + craft[0])) : { ok: true, json: async () => ({ heli: [['먼병원', FAR, 0, '119', 0, FAR, 0, 1]] }) }; };
console.warn = () => {}; // 응급실의 방은 화면 없이 만들 수 없다
// cars: 구급차를 부르면 몇 초 뒤 어떻게 되나 ('road' 길이 없다, 'stuck' 막혀 돌아간다, 'busy' 모두 나갔다)
async function visit({ weather = { mode: 'clear' }, night = 0, cars = 'road', reach = null, push = () => false, sec = 420, roof = () => -Infinity }) {
  const C = globalThis.__koopCasualties = createCasualties(), log = [], toasts = [], means = []; witness.calls.clear();
  const body = () => ({ size: 1, obj: new THREE.Object3D(), dispose() {}, step() {}, acts: { start: name => ({ g: { name } }) } });
  const P = { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; } }, st = { mode: 'walk', pos: P, camYaw: 0, camDist: 5, seat: null }, moved = [];
  globalThis.__game = { avatar: { makeDouble: async () => body() }, st, weather, coverAt: () => 0, async teleport(x, z) { moved.push(x); P.x = x; P.z = z; } };
  let calls = 0; const dispatch = { why: '', free: () => cars !== 'busy', bases: () => [{ kind: 'hospital', name: '뭍병원', x: 90000, z: 0, grade: 1 }], nearest: () => reach, island: () => !reach,
    call(o) { calls++; if (cars === 'road') { dispatch.why = 'road'; return null; } const run = { ag: { active: true, motion: new Float64Array(16) }, state: 'drive', left: 50, place: () => [0, 0], aim() {}, goTo() {}, release() { run.state = 'end'; o.onEnd(run, 'done'); }, cancel() { run.state = 'end'; o.onEnd(run, 'cancel'); }, die: 0 }; stuck.push([run, o]); return run; } }, stuck = [];
  const scene = new THREE.Scene(), S = createService({ THREE, scene, st, dispatch, toast: x => toasts.push(x), agents: [], coll: { push, hits: () => false, roofAt: roof, roadAt: () => 0 /* 온통 차도: 내리지는 못한다 */ }, surf: () => 0, ground: () => 0, night: () => night, asset: p => p, veil() {} });
  let up = 0, t = 0, bedded = false, rode = null; C.on((k, e) => { log.push(k); if (k === 'claimed') queueMicrotask(() => means.push(e.means)); });
  const e = C.collapse({ who: 'player', key: 'player', pos: { x: 0, y: 0, z: 0, yaw: .7 }, onUp: () => up++ });
  for (let i = 0; i < sec * 20 && !moved.length; i++) {
    t += .05; C.step(.05); witness.step(.05); S.frame(.05, t, () => {}); st.seat?.(.05); if (e.bed) bedded = true; if (st.seat) rode ||= { ...P };
    for (const q of [...stuck]) if ((q[0].die += .05) > 8) { stuck.splice(stuck.indexOf(q), 1); q[0].state = 'end'; q[1].onEnd(q[0], 'stuck'); }
    if (i % 10 === 0) await new Promise(r => setImmediate(r));
    if (S.air && log.at(-1) === 'claimed' && e.by === 'faint') { await new Promise(r => setTimeout(r, 2200)); }
  }
  const r = { t, log, toasts, means, by: e.by, hp: C.hp('player'), pending: C.of('player'), up, calls, moved, bedded, rode, stats: S.air?.stats, why: S.air?.why }; S.dispose(); r.left = scene.children.length; return r;
}
const never = (r, name) => { assert.equal(r.up, 0, `${name}: 혼자 일어나지 않는다`); assert.ok(!r.log.includes('recovered'), name); assert.ok(r.moved.length, `${name}: 병원에 닿는다 ${JSON.stringify(r)}`); assert.equal(r.left, 0, `${name}: 아무것도 남지 않는다`); console.log(name, r.t.toFixed(0) + ' s', r.means.join()); };
{ // 병원 없는 섬: 멀어도, 밤에 줄로 끌어올려야 해도 헬기가 온다. 긴 비행은 줄인다
  for (const night of [0, 1]) { const r = await visit({ night, cars: 'stuck' }); never(r, night ? '섬, 밤' : '섬, 낮'); assert.deepEqual(r.means, ['air']); assert.equal(r.calls, 0, '구급차를 거치지 않는다'); assert.equal(r.stats.hoist, 1); assert.equal(r.moved[0], FAR); }
}
{ // 길이 없다: 병원이 가까워도 헬기
  const r = await visit({ reach: { d: 500 } }); never(r, '길 없음'); assert.deepEqual(r.means, ['air']); assert.ok(r.calls >= 2);
}
{ // 길도 없고 안개: 걸어오는 구조대가 들것으로
  const r = await visit({ reach: { d: 500, kind: 'hospital', name: '가까운병원', x: 700, z: 0, grade: 3 }, weather: { mode: 'haze', foggy: true } }); never(r, '안개, 길 없음'); assert.deepEqual(r.means, ['foot']); assert.ok(r.bedded, '들것에 실린다'); assert.ok(r.rode, '들것에 누워 옮겨진다'); assert.equal(r.moved[0], 700); assert.ok(r.toasts.some(q => q.includes('날씨')));
}
{ // 구급차가 막혀 돌아갔고 눈이 온다
  const r = await visit({ reach: { d: 500, kind: 'hospital', name: '가까운병원', x: 700, z: 0, grade: 3 }, cars: 'stuck', weather: { mode: 'snow' } }); never(r, '눈, 막힌 길'); assert.deepEqual(r.means, ['road', 'foot']);
}
{ // 구급차가 모두 나가 있다
  const r = await visit({ reach: { d: 500, kind: 'hospital', name: '가까운병원', x: 700, z: 0, grade: 3 }, cars: 'busy', weather: { mode: 'snow' } }); never(r, '모두 나감'); assert.deepEqual(r.means, ['foot']); assert.ok(r.t < 260);
}
{ // 벽으로 둘러싸인 지붕 밑: 아무도 닿지 못한다. 의식을 잃고 병원에서 깨어난다
  const r = await visit({ push: p => Math.abs(Math.max(Math.abs(p.x), Math.abs(p.z)) - 5) < 1, roof: () => 4 }); never(r, '갇힌 자리');
  // 화면 없는 이 환경은 병원 앞까지 이동한 뒤 병실을 열지 못한다. 입원 성공은 casualties.mjs에서 따로 확인한다.
  assert.equal(r.by, 'faint');
  assert.deepEqual(r.log, ['down', 'claimed', 'gone']);
  assert.deepEqual(r.moved, [90000]);
  assert.equal(r.pending, null); assert.equal(r.hp, 80);
  assert.match(r.toasts.at(-1), /치료해 주었습니다/);
  assert.ok(!r.toasts.some(q => q.includes('까지 옮겼습니다')));
}
console.log('rescue ok: helicopter anywhere, island, team on foot, blackout, never up alone'); process.exit(0);
