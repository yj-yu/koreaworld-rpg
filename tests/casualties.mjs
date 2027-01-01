// 체력과 쓰러진 사람 목록(public/life/casualties.js): 다치는 정도, 저절로 낫기, 구급차가 맡고 치료하는 순서, 아무도 혼자 일어나지 않는지
import assert from 'node:assert/strict';
import { createCasualties, harmOf, TREATED, LIMIT, REST } from '../public/life/casualties.js';

// 다치는 정도: 살짝 닿으면 0, 시속 32 km에서 100, 속도의 제곱, 노인과 아이는 더 크게
assert.equal(harmOf(2), 0); assert.equal(Math.round(harmOf(9)), 100); assert.equal(Math.round(harmOf(4.5)), 25);
assert.ok(harmOf(8) < 100 && harmOf(8, 70) > 100 && harmOf(8, 8) > 100);

const C = createCasualties(), log = []; C.on((k, e) => log.push(k + ':' + e.key));
// 여러 번 다치면 쌓이고, 쉬면 낫는다
assert.equal(C.hp('a'), 100); assert.equal(C.hurt('a', 40), 60); assert.equal(C.hurt('a', 40), 20);
C.step(REST); assert.equal(C.hp('a'), 20); C.step(10); assert.equal(C.hp('a'), 35); C.step(100); assert.equal(C.hp('a'), 100);
assert.equal(C.hurt('a', 500), 0); C.step(1000); assert.equal(C.hp('a'), 0, '쓰러진 사람은 저절로 낫지 않는다');

// 구급차: 맡기, 남이 못 뺏기, 들것, 치료 끝
const body = { x: 1, y: 2, z: 3, yaw: .5 }; let up = 0, away = 0;
const e = C.collapse({ who: 'citizen', key: 'a', pos: () => body, onUp: () => up++, onAway: () => away++ });
assert.equal(C.collapse({ who: 'citizen', key: 'a', pos: body }), e, '한 사람은 한 번만');
body.x = 5; assert.equal(e.x, 5, '자리는 늘 지금 자리'); assert.deepEqual(C.down(), [e]);
assert.ok(C.claim(e.id, 'amb1') && C.claim(e.id, 'amb1')); assert.ok(!C.claim(e.id, 'amb2')); assert.equal(C.down().length, 0);
assert.ok(!C.treat(e.id, 'amb2') && !C.finish(e.id, 'amb2') && !C.place(e.id, 'amb2', body));
assert.ok(C.release(e.id, 'amb1')); assert.equal(e.state, 'down');
C.claim(e.id, 'amb2'); C.treat(e.id, 'amb2'); C.place(e.id, 'amb2', { x: 9, y: 1, z: 9, yaw: 0 }); assert.equal(e.x, 9);
C.place(e.id, 'amb2', null); assert.equal(e.x, 5);
assert.ok(C.finish(e.id, 'amb2')); assert.equal(up, 1); assert.equal(C.hp('a'), TREATED); assert.equal(C.list.length, 0); assert.ok(!C.finish(e.id, 'amb2'));
const f = C.collapse({ who: 'citizen', key: 'b', pos: body, onAway: () => away++ }); C.claim(f.id, 1); assert.ok(C.finish(f.id, 1, { away: true })); assert.equal(away, 1); assert.equal(f.state, 'gone');
assert.deepEqual(log, ['down:a', 'claimed:a', 'released:a', 'claimed:a', 'treating:a', 'recovered:a', 'down:b', 'claimed:b', 'gone:b']);

// 플레이어는 아무도 못 와도 혼자 일어나지 않는다: 맡은 쪽이 못 오면 놓아주고, 끝내 아무도 없으면 'unrescued'를 되풀이해 알린다
{
  let n = 0; const p = C.collapse({ who: 'player', key: 'player', pos: body, onUp: () => n++ }); log.length = 0;
  C.claim(p.id, 7); C.step(LIMIT.player.claimed + 1); assert.equal(p.state, 'down'); C.claim(p.id, 8); C.treat(p.id, 8); C.step(LIMIT.player.treating + 1); assert.equal(p.state, 'down'); assert.equal(p.by, null);
  assert.deepEqual(log, ['claimed:player', 'released:player', 'claimed:player', 'treating:player', 'released:player']); log.length = 0;
  for (let i = 0; i < 3; i++) C.step(LIMIT.player.down + 1); assert.deepEqual(log, Array(3).fill('unrescued:player')); assert.equal(n, 0); assert.equal(C.hp('player'), 0); assert.deepEqual(C.down(), [p]);
  C.claim(p.id, 9); C.finish(p.id, 9); assert.equal(n, 1); assert.equal(C.hp('player'), TREATED); C.setHp('player', 100);
}
// 시민도 혼자 일어나지 않는다: 플레이어가 곁에 있으면 그대로 누워 있고, 멀어지면 병원으로 실려 간 것으로 친다
{
  const P = { x: 0, z: 0 }; globalThis.__game = { st: { pos: P } }; let n = 0, gone = 0; const q = C.collapse({ who: 'citizen', key: 'q', pos: body, onUp: () => n++, onAway: () => gone++ });
  C.step(LIMIT.other.down + 1); assert.deepEqual(C.down(), [q]); P.x = 500; C.step(1); assert.equal(gone, 1); assert.equal(n, 0); delete globalThis.__game;
}
// 시민: 맡은 구급차가 못 오면 다시 부를 수 있게 돌려놓는다. 몸이 사라지면 구급차도 안다
const g = C.collapse({ who: 'citizen', key: 'c', pos: body }); C.claim(g.id, 1); C.step(LIMIT.other.claimed + 1); assert.deepEqual(C.down(), [g]);
C.claim(g.id, 2); log.length = 0; assert.ok(C.drop('c')); assert.deepEqual(log, ['gone:c']); assert.equal(C.list.length, 0);
console.log('casualties ok');
