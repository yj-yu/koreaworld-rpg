// The driving test: every baked course can be driven in its right lane without a mark, the rules cost and end what the enforcement rules say, and one whole test is passed
// on a real course through the real screen, another one failed on the kerb.
import assert from 'node:assert/strict';
import { createGame, rowsOf } from './lib/uses-game.mjs';
import { driver } from './lib/uses-driver.mjs';
import { unpack } from '../public/grounds/training/format.js';
import { store } from '../public/grounds/training/real.js';
import { createLife } from '../public/uses/life.js';
import { ZONE, coursesOf, lightOf, observe, world } from '../public/uses/school/course-map.js';
import { COST, LIMIT, createExam } from '../public/uses/school/exam.js';

const things = rowsOf('training').map(({ row, x, z }) => unpack(row, x, z));
const starts = things.filter(t => t.kind === 'bar' && t.size > .45);
const courses = coursesOf(things);
assert.equal(courses.length, starts.length, 'every start line has its course');

// ---- once round each of them
for (const c of courses) {
  assert.ok(c.hill, 'each has its hill');
  const seen = { off: 0, line: 0, hill: 0, fast: 0, stop: 0 };
  const [l, r, t] = [-9, c.a - 9, -c.b];
  const o = 9.5;
  const pose = (u, v, du, dv) => {
    const [x, z] = world(c.start, u, v);
    const [ax, az] = world(c.start, u + du, v + dv);
    const s = observe(c, { x, z, yaw: Math.atan2(x - ax, z - az), long: 4.7, wide: 1.82 });
    for (const k of ['off', 'line', 'fast']) seen[k] += s[k];
    seen.hill += s.hill !== null;
    seen.stop += s.stop !== null;
  };
  const line = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let k = 0; k < d; k += .5) pose(a[0] + (b[0] - a[0]) * k / d, a[1] + (b[1] - a[1]) * k / d, (b[0] - a[0]) / d, (b[1] - a[1]) / d); };
  const bend = (cu, cv, a) => { for (let k = 0; k <= 30; k++) { const q = a - k / 30 * Math.PI / 2; pose(cu + o * Math.cos(q), cv + o * Math.sin(q), Math.sin(q), -Math.cos(q)); } };
  line([l + 8, 1.5], [r - 8, 1.5]);
  bend(r - 8, -8, Math.PI / 2);
  line([r + 1.5, -8], [r + 1.5, t + 8]);
  bend(r - 8, t + 8, 0);
  line([r - 8, t - 1.5], [l + 8, t - 1.5]);
  bend(l + 8, t + 8, -Math.PI / 2);
  line([l - 1.5, t + 8], [l - 1.5, -8]);
  bend(l + 8, -8, Math.PI);
  assert.equal(seen.off + seen.line, 0, `a clean lap: ${JSON.stringify(seen)}`);
  assert.ok(seen.hill > 40 && seen.fast > 70);
  assert.equal(seen.stop > 0, c.cores.length > 0);
}

// ---- lines and kerbs
{
  const c = courses.find(q => q.bays.length);
  const at = (v, u = 6) => {
    const [x, z] = world(c.start, u, v);
    const [ax, az] = world(c.start, u + 1, v);
    return observe(c, { x, z, yaw: Math.atan2(x - ax, z - az), long: 4.7, wide: 1.82 });
  };
  assert.ok(!at(1.5).line && !at(1.5).off);
  assert.ok(at(.9).line && at(2.2).line && at(-1.5).line, 'middle line, edge line, the wrong side');
  assert.ok(at(2.9).off, 'a wheel on the kerb');
  // signals: arms that face each other go together, the others wait, and nobody has green for ever
  for (const core of c.cores) {
    const arms = c.arms.filter(a => Math.hypot(a.x - core.x, a.z - core.z) < 12);
    for (let t = 0; t < 60; t += .5) {
      const lights = arms.map(a => lightOf(core, a, t));
      const ways = arms.map(a => Math.round(a.yaw * 2 / Math.PI - core.yaw * 2 / Math.PI) & 1);
      for (let i = 0; i < arms.length; i++) for (let j = 0; j < i; j++) assert.ok(ways[i] === ways[j] ? lights[i] === lights[j] : lights[i] === 'red' || lights[j] === 'red');
    }
    for (const a of arms) assert.equal(new Set(Array.from({ length: 80 }, (_, t) => lightOf(core, a, t / 2))).size, 3);
  }
}

// ---- the marks, told one by one
const plain = { off: false, line: false, start: null, hill: null, fast: false, bay: null, stop: null, core: null, free: false };
const all = { hill: true, fast: true, signal: true, bay: true };
const begun = (has = all) => {
  const e = createExam({ has, time: 300, alarmAt: 1e9 });
  assert.equal(e.step(.1, { ...plain, start: .1 }, 1), 'start');
  return e;
};
const run = (e, seconds, o, v, more) => { let last = ''; for (let t = 0; t < seconds - 1e-9; t += .1) last = e.step(.1, { ...plain, ...o }, v, more) || last; return last; };
{
  const late = createExam({ has: all, time: 300 });
  run(late, 31, { start: -2 }, 0);
  assert.equal(late.failed, 'start');
  let e = begun();
  run(e, 1, { line: true }, 2);
  assert.equal(e.score, 100 - COST.line, 'one touch counts once');
  run(e, .3, {}, 2);
  run(e, .3, { line: true }, 2);
  assert.equal(e.score, 100 - 2 * COST.line);
  e = begun();
  run(e, 3, {}, LIMIT + .5);
  assert.equal(e.score, 97);
  run(e, 1, {}, LIMIT - .1);
  run(e, 1, {}, LIMIT + .5);
  assert.equal(e.score, 97, 'it has to slow down before it counts again');
  e = begun();
  run(e, 1, { off: true }, 2);
  assert.equal(e.failed, 'kerb');
  // hill: a stop between the lines, back a little, back a lot, no stop, too long
  const stop = (ZONE[0] + ZONE[1]) / 2;
  const hill = then => { const q = begun(); run(q, 1, { hill: stop }, 0); then(q); return q; };
  assert.ok(hill(q => run(q, 2, { hill: 12 }, 2)).done.hill);
  assert.equal(hill(q => run(q, 1, { hill: stop - .6 }, -.5)).score, 100 - COST.hill);
  assert.equal(hill(q => run(q, 1, { hill: stop - 1.1 }, -.5)).failed, 'back');
  assert.equal(hill(q => run(q, 31, { hill: stop }, 0)).failed, 'hill time');
  e = begun();
  run(e, 1, { hill: ZONE[1] + 1 }, 2);
  assert.equal(e.failed, 'hill');
  // the speed section
  e = begun();
  run(e, 3, { fast: true }, 7);
  run(e, .5, {}, 4);
  assert.ok(e.done.fast && e.score === 100, 'faster than 20 is asked for there');
  e = begun();
  run(e, 3, { fast: true }, 5);
  run(e, .5, {}, 4);
  assert.equal(e.score, 100 - COST.slow);
  // signals
  const arm = {};
  const over = light => { const q = begun(); run(q, .2, { stop: { arm, past: -.2 } }, 1, { light }); run(q, .2, { stop: { arm, past: .1 } }, 1, { light }); return q; };
  assert.equal(over('red').failed, 'signal');
  assert.equal(over('green').failed, '');
  e = begun();
  run(e, 21, { core: arm }, 0);
  run(e, .2, {}, 2);
  assert.ok(e.done.signal && e.score === 100 - COST.junction);
  // parking
  const bay = { t: {}, in: 2, check: true, line: false };
  e = begun();
  run(e, 1, { bay }, 0, { hand: true });
  run(e, 1, {}, 1);
  assert.ok(e.done.bay && e.score === 100);
  e = begun();
  run(e, 125, { bay }, 0);
  run(e, 1, {}, 1);
  assert.equal(e.score, 100 - COST.late - COST.brake);
  // sudden stop
  const alarm = brakes => {
    const q = createExam({ has: all, time: 300, alarmAt: 1 });
    q.step(.1, { ...plain, start: .1 }, 3);
    run(q, 1.2, { free: true }, 3);
    assert.equal(q.alarm, 1);
    run(q, brakes ? 1 : 3, { free: true }, 3);
    run(q, 3, { free: true }, 0);
    return q;
  };
  assert.equal(alarm(true).score, 100);
  assert.equal(alarm(false).score, 100 - COST.alarm);
  // the end
  e = begun({ hill: false, fast: false, signal: false, bay: false });
  run(e, 40, {}, 3);
  run(e, .2, { start: -1 }, 3);
  assert.equal(run(e, .2, { start: .1 }, 3), 'over');
  assert.ok(e.passed);
  e = begun();
  run(e, 40, {}, 3);
  run(e, .2, { start: -1 }, 3);
  run(e, .2, { start: .1 }, 3);
  assert.equal(e.failed, 'missing');
}

// ---- the whole test, on the screen
async function apply(course) {
  const game = createGame({ high: () => 30 });
  const [x, z] = world(course.start, 0, 1.5);
  game.walk(x, z);
  const life = createLife(game.scene, game.env);
  await game.settle(() => game.prompts().find(p => p.icon === '🚗'));
  store.near(x, z, 300);
  await game.press(game.prompts().find(p => p.icon === '🚗'));
  assert.equal(game.purse.won, 1e6 - 25000);
  assert.equal(game.meshes(), course.signals.length ? 1 : 0, 'one draw call for the lamps');
  game.run(.5);
  assert.match(game.line(), /R 키/);
  game.st.mode = 'drive';
  return { game, life, K: life.K };
}
const real = performance.now.bind(performance);
let clock = 0;
performance.now = () => clock * 1000;
Math.random = () => .4; // when the alarm comes
{
  const course = courses.find(c => c.bays.length && c.cores.length === 2);
  const { game, life, K } = await apply(course);
  const { car } = game.st;
  const D = driver(course, car);
  let last = 0;
  game.run(700, () => {
    clock += 1 / 30;
    const text = game.line();
    if (/출발!/.test(text)) last ||= clock;
    const seen = observe(course, { x: car.pos.x, z: car.pos.z, yaw: car.yaw, long: 4.7, wide: 1.82 });
    const light = seen.stop && lightOf(seen.stop.core, seen.stop.arm, clock);
    D.advance(1 / 30, { hill: seen.hill, line: seen.stop && seen.stop.past < 0 && light !== 'green' ? -seen.stop.past : null, alarm: /돌발! /.test(text), inFast: seen.fast && seen.start === null, go: last > 0 });
    if (D.hand) game.keys.add('Space');
    else game.keys.delete('Space');
    return !D.done && !!K.act;
  }, 1 / 30);
  assert.ok(D.done, 'the driver came to the end of the way: ' + (game.card()?.textContent || game.line()));
  assert.ok(['hill', 'fast', 'signal', 'bay'].every(k => new RegExp({ hill: '✅ 경사로', fast: '✅ 가속구간', signal: '✅ 신호교차로', bay: '✅ 직각주차' }[k]).test(game.line())), game.line());
  assert.match(game.line(), /(100|9\d|8\d)점/);
  // set down before the last bend, round it and over the line
  for (let k = 0; K.act && k < 400; k++) {
    const q = Math.PI - k * .05 / 9.5;
    const [u, v, du, dv] = q > Math.PI / 2 ? [-1 + 9.5 * Math.cos(q), -8 + 9.5 * Math.sin(q), Math.sin(q), -Math.cos(q)] : [-1 + k * .05 - 9.5 * Math.PI / 2, 1.5, 1, 0];
    const [x, z] = world(course.start, u, v);
    const [ax, az] = world(course.start, u + du, v + dv);
    car.pos.set(x, 30, z);
    car.yaw = Math.atan2(x - ax, z - az);
    car.speed = 1.5;
    game.keys.clear();
    clock += 1 / 30;
    game.frame(1 / 30);
  }
  assert.match(game.card().textContent, /^기능시험 합격/, game.card().textContent);
  assert.ok(K.kept.school >= 80);
  assert.equal(game.meshes(), 0);
  game.card().children.at(-1).onclick();
  assert.ok(!game.card());
  life.dispose();
}
{
  const course = courses[1];
  const { game, life, K } = await apply(course);
  const { car } = game.st;
  const put = (u, v) => { const [x, z] = world(course.start, u, v); const [ax, az] = world(course.start, u + 1, v); car.pos.set(x, 30, z); car.yaw = Math.atan2(x - ax, z - az); };
  put(1, 1.5);
  game.run(1);
  assert.match(game.line(), /출발선을 넘었습니다/);
  put(-3.5, 1.5);
  game.run(3, () => { clock += 1 / 60; });
  assert.match(game.line(), /출발!/);
  put(4, 1.5);
  car.speed = 2;
  game.run(.5);
  put(6, 3);
  game.run(.2);
  assert.match(game.card().textContent, /불합격.*실격.*연석/);
  assert.ok(!K.act);
  life.dispose();
}
performance.now = real;
console.log(`uses-school ok: ${courses.length} courses, marks, a test passed and one failed`);
