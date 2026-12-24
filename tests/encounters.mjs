// 길에서 만나는 일 (public/street): 언제 무엇이 일어나는지, 보상, 글의 영어
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as R from '../public/street/encounter-rules.js';
import { T } from '../public/street/encounter-text.js';
const en = JSON.parse(fs.readFileSync(new URL('../public/i18n/en.json', import.meta.url)));
const flat = v => typeof v === 'string' ? [v] : Object.values(v).flatMap(flat), slots = s => (s.match(/\{\w+\}/g) || []).sort();
for (const t of flat(T)) { assert.ok(en[t], 'en ' + t); assert.ok(!/[가-힣]/.test(en[t]), t); assert.deepEqual(slots(en[t]), slots(t), t); }

// 때: 처음은 100초쯤 뒤, 그다음은 거리와 시간을 모두 채워야 하고 하루 6번까지
const all = Object.keys(R.WEIGHT), e = {};
R.today(e, 'a'); assert.ok(!R.due(e, 50, 60, 300)); assert.ok(!R.due(e, 5, 200, 300), 'standing still'); assert.ok(R.due(e, 50, 101, 300));
e.l = 'wallet'; assert.ok(!R.due(e, 500, 200, 300)); assert.ok(!R.due(e, 100, 400, 300)); assert.ok(R.due(e, 170, 301, 300));
e.n = R.DAY_MAX; assert.ok(!R.due(e, 1e4, 1e4, 300)); R.today(e, 'b'); assert.ok(R.due(e, 1e4, 1e4, 300)); assert.ok(R.gapOf(0) >= 240 && R.gapOf(1) <= 480);
// 무엇: 처음은 지갑, 같은 일이 잇달아 나오지 않고, 도둑은 하루 한 번까지
assert.equal(R.choose({}, all, .99), 'wallet'); assert.notEqual(R.choose({}, ['thief', 'fruit'], .99), 'thief'); assert.equal(R.choose({ l: 'fruit' }, ['fruit'], .5), '');
for (let r = 0; r < 1; r += .01) { assert.notEqual(R.choose({ l: 'photo' }, all, r), 'photo'); assert.notEqual(R.choose({ l: 'photo', th: 1 }, all, r), 'thief'); }
assert.ok(!R.inHours('child', 23) && R.inHours('child', 12) && !R.inHours('photo', 20) && R.inHours('wallet', 3));
// 기억: 같은 몸이, 20분 뒤에, 한 번만. 12명까지
const m = {}, H = R.AGAIN_MS; R.remember(m, 'u1', 'fruit', 'me', 0);
assert.equal(R.thankful(m, 'me', H - 1).length, 0); assert.deepEqual(R.thankful(m, 'me', H), [{ u: 'u1', k: 'fruit' }]); assert.equal(R.thankful(m, 'other', H).length, 0);
m.p.u1[3] = 1; assert.equal(R.thankful(m, 'me', H).length, 0); for (let i = 0; i < 20; i++) R.remember(m, 'x' + i, 'way', 'me', i); assert.equal(Object.keys(m.p).length, 12);
// 폐를 끼친 사람: 같은 몸에게, 5분 뒤에, 하루 안에, 한 번만. 6명까지
{ const w = {}, H = R.SORRY_MS; R.wrong(w, 'd', 'car', 'me', 0); assert.equal(R.wronged(w, 'me', H - 1).length, 0); assert.equal(R.wronged(w, 'me', H)[0].k, 'car'); assert.equal(R.wronged(w, 'other', H).length, 0); assert.equal(R.wronged(w, 'me', 9e7).length, 0);
  w.w[0].d = 1; assert.equal(R.wronged(w, 'me', H).length, 0); for (let i = 0; i < 9; i++) R.wrong(w, 'v' + i, 'hit', 'me', i); assert.equal(w.w.length, 6); assert.ok(R.WEIGHT.sorry && R.HOURS.sorry); }
// 돈: 사례는 법이 정한 5~20 % 근처, 숨기면 결국 손해
for (let r = 0; r <= 1; r += .1) { const c = R.cashOf(r), f = R.finder(c); assert.ok(c >= 20000 && c <= 150000 && f >= c * .05 && f <= c * .2, `${c} ${f}`); }
assert.ok(R.FINE * .6 > R.cashOf(0) * .4, 'hiding a thin wallet loses money on average');
// 방향: 카메라 yaw 0은 -z를 본다
assert.ok(R.points(0, 0, -10) && !R.points(0, 0, 10) && !R.points(0, 10, 0) && R.points(Math.PI / 2, -10, 1) && R.points(0, 6, -10));
// 사진
const p = (x, top = .5, foot = -.5, z = .9) => ({ x, top, foot, z });
assert.equal(R.framing([p(-.1), p(.1)]), 2); assert.equal(R.framing([p(.6), p(.8)]), 1); assert.equal(R.framing([p(-.1, 1.2), p(.1)]), 0); assert.equal(R.framing([p(.9), p(1.1)]), 0); assert.equal(R.framing([p(0, .1, -.05)]), 1); assert.equal(R.framing([p(0, .5, -.5, 1.2)]), 0); assert.equal(R.framing([]), 0);
// 추격: 달리기 5 m/s로 8 m 뒤에서 시작하면 60초 안에 잡지만 금방은 아니다
{ let gap = 8, t = 0; while (gap > 1.4 && t < 200) { gap -= (5 - R.thiefSpeed(t)) * .1; t += .1; } assert.ok(t > 8 && t < 45, 'chase ' + t); }
// 귤: 평지에서는 멈추고, 내리막에서는 더 간다
const run = s => { const f = { x: 0, z: 0, vx: 2, vz: 0 }; let n = 0; while (R.roll(f, .05, [s, 0]) && n++ < 200); return f.x; };
const flat0 = run(0); assert.ok(flat0 > 2 && flat0 < 6, String(flat0)); assert.ok(run(.05) > flat0 * 1.3);
assert.ok(R.room(100, true) && !R.room(113, true) && R.room(113) && !R.room(213) && R.room());
// 이야기 속에서 직접 하는 일 (deeds.js): 이야기에 적힌 일은 모두 있고, 걷기와 대화보다 많다
{ const { default: D, pass } = await import('../public/street/deeds.js'), J = JSON.parse(fs.readFileSync(new URL('../public/data/god/stories.json', import.meta.url))), steps = Object.values(J.k).flatMap(k => k.s), used = steps.map(c => c.w).filter(Boolean);
  const base = ['walk', 'talk', 'stay', 'friend', 'run', 'find', 'carry', 'bring']; for (const w of used) assert.ok(base.includes(w) || D[w], 'step ' + w); for (const w in D) assert.ok(used.includes(w), 'unused ' + w);
  const dull = used.filter(w => /^(walk|talk|stay)$/.test(w)).length; assert.ok(used.length - dull > dull, `things to do ${used.length - dull}, walks and talks ${dull}`);
  for (const c of steps) if (c.w) assert.ok(c.k !== 'act' && c.to && c.s1 && c.s2, c.t);
  for (const d of [2, 4, 6, 10]) { let x = 0, v = pass(d); while (v > .1) { x += v * .02; v -= .55 * .02; } assert.ok(x > d - .5 && x < d + 7, `pass ${d} rolls ${x}`); }
  assert.ok(!R.room(110, true, R.MORE.feed) && R.room(106, true, R.MORE.feed) && R.room(112, true)); }
// 이야기의 고양이: 앉고, 네 발로 걷고, 먹는다. 발은 땅에 있고 디딘 동안 뒤로만 밀린다
{ const T = await import('three'), { createCat, foot, WALK } = await import('../public/street/cat.js'), { COATS } = await import('../public/journey/cat-core.js');
  let was = 9; for (let u = 0; u < .59; u += .05) { const [a, up] = foot(u, .5); assert.ok(a < was && up === 0); was = a; } assert.ok(foot(.8, .5)[1] > .9 && Math.abs(foot(.999, .5)[0] - .5) < .02);
  const scene = new T.Scene(), c = createCat(T, scene, COATS[1], { x: 0, y: 2, z: 0 }, () => 2), low = m => { m.geometry.computeBoundingBox(); return m.geometry.boundingBox; };
  assert.equal(c.pose, 'sit'); assert.ok(!c.legs.visible); c.go(3, 0); let t = 0; while ((c.to || c.v) && t < 20) { c.step(.05); t += .05; if (c.v > .3) assert.ok(c.legs.visible && c.pose === 'stand'); }
  assert.ok(Math.abs(c.x - 3) < .1 && t > 3 / WALK && t < 9, `walk ${t}`); for (let i = 0; i < 20; i++) c.step(.05); assert.equal(c.pose, 'sit');
  c.eat = 1; for (let i = 0; i < 30; i++) c.step(.05); assert.equal(c.pose, 'eat'); assert.ok(low(c.body).min.y > -.01, 'head above the ground');
  const M = new T.Matrix4(), foot0 = low(c.legs).min.y; c.eat = 0; for (let i = 0; i < 4; i++) c.step(.05); assert.equal(c.pose, 'stand'); for (let i = 0; i < 4; i++) { c.legs.getMatrixAt(i, M); const y = new T.Vector3(0, foot0, 0).applyMatrix4(M).y; assert.ok(Math.abs(y - 2) < .012, 'paw ' + y); }
  c.free(); assert.equal(scene.children.length, 0); }
console.log('encounters ok');
