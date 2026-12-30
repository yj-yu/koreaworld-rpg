// 함께하는 레이스: 토큰, 자리, 출발 시각, 등수, 그리고 모두의 화면에서 같은 상대 차. Run: node tests/race-meet.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as M from '../public/racing/meet-rules.js';
import { readLine } from '../public/racing/line-math.js';
import { createField, skills, SKILL } from '../public/racing/rivals.js';
import { CLASSES } from '../public/racing/prize-rules.js';
import { EXTRA, RACE } from '../public/online/look-extra.js';
import { TOKEN as CREW } from '../public/online/officers.js';
import { setFleetSpecs } from '../src/fleet/specs.js';

const json = p => JSON.parse(fs.readFileSync(p, 'utf8')), src = p => fs.readFileSync(p, 'utf8');
const { circuits } = json('public/data/racing-circuits.json'), specs = setFleetSpecs(json('public/data/world-static.json').fleetSpecs), lines = json('public/data/racing-lines.json');
const T0 = Date.parse('2026-12-28T09:00:00Z');

// 1. 토큰: 서버가 받는 16자 안이고, 다른 토큰과 섞이지 않으며, 담은 값이 그대로 나온다
{
  const m = { course: 9, group: 'sport', id: M.freshId(() => .5), end: T0 + 45e3, go: T0 + 51234, time: 187.654, out: 21 };
  for (const phase of 'gjrfx') {
    const t = M.pack({ ...m, phase }); assert.equal(t.length, 16); assert.match(t, RACE); assert.ok(!EXTRA.test(t) && !CREW.test(t));
    const r = M.unpack(t, T0 + 20e3); assert.equal(r.phase, phase); assert.deepEqual([r.course, r.group, r.id, r.out], [9, 'sport', m.id, 21]);
    if (phase === 'g' || phase === 'j') assert.ok(Math.abs(r.end - m.end) <= 25); if (phase === 'r') assert.ok(Math.abs(r.go - m.go) <= 25); if (phase === 'f') assert.ok(Math.abs(r.time - m.time) < .002);
  }
  assert.equal(M.unpack(M.pack({ ...m, phase: 'r', go: 0 }), T0).go, 0, 'no start yet'); assert.equal(M.unpack('vabc', T0), null); assert.equal(M.unpack(undefined, T0), null);
  for (let k = 0; k < 200; k++) { const t = T0 + k * 7919e3; assert.ok(Math.abs(M.near(M.stamp(t), t - 60e3) - t) <= 25, 'the clock turns over without a jump'); }
  assert.ok(circuits.length <= 36 && M.GROUPS.length === 5);
}

// 2. 자리: 누가 보아도 겹치지 않는다. 사람이 적으면 상대 차가 여섯까지 채운다
for (let n = 1; n <= M.MOST; n++) {
  const list = Array.from({ length: n }, (_, i) => ({ tag: 'p' + (i * 7 % 10) })), id = '0ab3' + n, rivals = M.rivalsFor(n), at = list.map(p => M.gridOf([...list].reverse(), p.tag, id));
  assert.equal(new Set(at).size, n); assert.equal(Math.min(...at), rivals); assert.equal(Math.max(...at), rivals + n - 1); assert.equal(rivals + n, Math.max(M.FIELD, n));
}

// 3. 출발 시각은 한 사람만 정하고, 늦는 사람을 끝없이 기다리지 않는다
{
  const end = T0, a = { tag: 'a', phase: 'r', go: 0 }, b = { tag: 'b', phase: 'j', go: 0 };
  assert.equal(M.goTime([a, b], 'a', end, T0 + 9e3), 0, 'waits for a player who is still loading');
  assert.equal(M.goTime([a, { ...b, phase: 'r' }], 'b', end, T0 + 9e3), 0, 'only one player decides'); assert.equal(M.goTime([a, { ...b, phase: 'r' }], 'a', end, T0 + 9e3), T0 + 9e3 + M.LEAD * 1e3);
  assert.ok(M.goTime([{ ...a, phase: 'j' }, { ...b, phase: 'r' }], 'b', end, T0 + M.LOAD * 1e3 + 1) > 0, 'the slow one is not the one who must decide');
  assert.equal(M.goTime([{ ...a, go: 5 }, b], 'b', end, T0), 5, 'everybody takes the time that stands');
}

// 4. 등수: 저마다 셈해도 서로 맞는다
{
  const P = [['a', 61.2], ['b', 60.1], ['c', 61.2], ['d', null]].map(([tag, time]) => ({ tag, time })), rivals = [60.5, 70, null];
  const places = P.slice(0, 3).map(p => M.placeOf(p.time, p.tag, P.filter(q => q !== p), rivals)); assert.deepEqual(places, [3, 1, 4]);
}

// 5. 차: 같은 급의 내 차가 없으면 같은 급의 빌린 차로 나간다
{
  assert.equal(M.seat('mid', ['kcar_box', 'suv_c'], 'roadster').car, 'suv_c'); const lent = M.seat('mid', ['kcar_box'], 'roadster'); assert.ok(lent.lent && lent.car === CLASSES.mid.rival && lent.first === 0);
  assert.equal(M.seat('lent', ['suv_c'], 'roadster').car, 'roadster'); const f = M.free(lent); assert.ok(f.fee === 0 && f.prize.every(v => v === 0) && f.free);
}

// 6. 상대 차: 한쪽은 사람을 피하고 다른 쪽은 혼자라도 계획은 같고, 어긋난 차는 계획으로 돌아온다. 부서진 차는 양쪽에서 선다
{
  assert.deepEqual(skills(5), SKILL); for (let n = 0; n < 6; n++) assert.equal(skills(n).length, n);
  const T = readLine(lines['teheran-sprint']), rules = { seed: M.seedOf('0ab37'), skill: skills(4), w: 14 }, STEP = 1 / 60;
  const side = (dt, me) => { const plan = createField(T, specs.sedan_c, rules), field = createField(T, specs.sedan_c, { ...rules, plan }); let t = 0, n = 0, worst = 0; return { plan, field, run(to) { while (t < to) { t += dt; while (n + STEP <= t) plan.step(STEP, n += STEP); field.step(dt, t, me?.(t)); worst = field.cars.reduce((w, c) => Math.max(w, c.time == null ? Math.abs(c.s - plan.cars[c.i].s) : 0), 0); } return worst; } }; };
  const alone = side(1 / 60), slow = { s: 0, lo: 0, v: 6 }, met = side(1 / 24, t => (slow.s = 40 + t * 6, t < 12 ? [slow] : []));
  alone.run(30); const gap = met.run(30); assert.ok(gap < 12, 'back near the plan ' + gap.toFixed(1)); met.run(400); alone.run(400);
  assert.deepEqual(met.plan.cars.map(c => c.time), alone.plan.cars.map(c => c.time), 'the same times on both screens'); assert.ok(alone.plan.cars.every(c => c.time > 20));
  const w = side(1 / 60); w.run(10); w.plan.cars[1].out = w.field.cars[1].out = true; w.run(200); assert.ok(w.field.cars[1].time == null && w.plan.cars[1].time == null && w.field.cars[1].v < .1, 'a wrecked rival stops for everybody');
}

// 7. 연결
assert.match(src('public/online/univ-online.js'), /import\('\.\.\/racing\/meet\.js'\)/); assert.match(src('public/racing/racing.js'), /race\.meet\.left\(\)/);
console.log('Race together: token, grid, one start time, places and the same rivals on every screen passed');
