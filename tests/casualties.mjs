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

// While the ER awaits terrain, the player slot can change owners. Exercise
// real body commits and rollbacks; skip the fade without waiting 30 seconds.
{
  const { switchTo, STORE } = await import('../public/god/body.js');
  const { createEr } = await import('../public/life/er-room.js');
  const { faint, FADE } = await import('../public/life/blackout.js');
  const events = new EventTarget(), store = new Map(), timers = globalThis.setTimeout;
  const pos = { x: 0, y: 0, z: 0 }, st = { mode: 'walk', pos }, moves = [], messages = [];
  const game = { st, teleport: (x, z, _, opts) => new Promise(done => moves.push(cancel => {
    if (cancel || opts?.signal?.aborted) return done(false);
    pos.x = x; pos.z = z; done(); // the real teleport returns undefined on success
  })) };
  let fail = false;
  const globals = {
    __game: game, __koopCasualties: C,
    addEventListener: events.addEventListener.bind(events), dispatchEvent: events.dispatchEvent.bind(events),
    localStorage: { getItem: k => store.get(k) ?? null, removeItem: k => store.delete(k),
      setItem(k, v) { if (fail && k === STORE) { fail = false; throw Error('disk full'); } store.set(k, String(v)); } },
    setTimeout(fn, ms) { if (ms === FADE + 900) return queueMicrotask(fn); if (ms !== 30000) return timers(fn, ms); },
  };
  const old = Object.keys(globals).map(k => [k, Object.getOwnPropertyDescriptor(globalThis, k)]);
  const er = createEr(), base = { name: '병원', x: 250, z: 150 }, tick = () => new Promise(resolve => setImmediate(resolve));
  const fall = onAway => C.collapse({ who: 'player', key: 'player', pos, onAway });
  const save = id => switchTo('nsim:41:0@' + id.repeat(32)); // same citizen number, different worlds
  const rescue = (room = er) => faint(fall(), { base, er: room, toast: m => messages.push(m) });
  try {
    Object.assign(globalThis, globals);
    save('a');
    const first = rescue(); await tick(); assert.equal(moves.length, 1);
    assert.equal(C.hp('player'), 40, '탑승한 환자는 응급치료를 기다린다');
    save('b');
    assert.equal(C.hp('player'), 100, '새 시민은 이전 환자의 이송 중 체력을 물려받지 않는다');
    C.setHp('player', 94); pos.x = 800; st.mode = 'drive';
    moves[0](true); await first;
    assert.deepEqual([C.hp('player'), pos.x, pos.z, messages.length], [94, 800, 0, 0], '이전 이송이 새 시민을 옮기거나 치료하지 않는다');
    st.mode = 'walk';
    const delayed = rescue(); await tick(); save('a');
    const second = rescue(); await tick(); assert.equal(moves.length, 3, '다음 시민은 이전 지형 로딩을 기다리지 않는다');
    moves[1](); assert.equal(await delayed, false); assert.equal(pos.x, 800);
    const duplicate = er.arrive({ base });
    assert.equal(moves.length, 3, '늦은 응답은 새 입원 잠금을 풀지 않는다'); assert.equal(await duplicate, false);
    const fresh = fall(); moves[2](true);
    assert.equal(await second, false); assert.equal(C.hp('player'), 0); assert.equal(C.of('player'), fresh);
    assert.ok(C.claim(fresh.id, 'amb2') && C.finish(fresh.id, 'amb2'));
    const self = rescue(); await tick();
    events.addEventListener('koop:body-save', e => e.preventDefault(), { once: true });
    assert.throws(() => save('b')); fail = true; assert.throws(() => save('b'), /disk full/);
    assert.ok(save('a').same);
    assert.equal(C.hp('player'), 40, '이송 중 전환이 취소되거나 같은 시민이면 환자의 체력을 유지한다');
    moves[3](true); await self;
    assert.equal(pos.x, 800); assert.equal(C.hp('player'), 80, '몸이 그대로면 이송 실패 시 응급처치한다');
    assert.match(messages.at(-1), /치료해 주었습니다/);
    let away = 0;
    fall(() => away++); const before = rescue(); save('b');
    assert.equal(await before, false); assert.equal(away, 1); assert.equal(C.of('player'), null);
    assert.ok(await rescue({ arrive: async () => true })); assert.equal(C.hp('player'), 40);
    assert.match(messages.at(-1), /의식을 잃은.*병원까지 옮겼습니다/);
    save('c');
    assert.equal(C.hurt('player', 45), 55, '이송 완료 후에도 시민의 첫 충격을 독립적으로 처리한다');
  } finally {
    for (const [k, desc] of old) if (desc) Object.defineProperty(globalThis, k, desc); else delete globalThis[k];
  }
}
console.log('casualties ok');
