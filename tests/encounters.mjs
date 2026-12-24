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
console.log('encounters ok');
