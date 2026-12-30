// 직업이 열리는 길(public/jobs/career.js, exam.js): 배달과 택시만 처음부터 열려 있고, 경력과 시험으로 나머지에 모두 닿으며, 예전 저장과 깃든 시민의 직업은 잃지 않는다.
// Jobs open one after another: every job is reachable from taxi and delivery, old saves keep what they did, and a citizen can do their own job.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { RULES, ORDER, read, look, near } from '../public/jobs/career.js';
import { POOL, ASK, PASS, paper } from '../public/jobs/exam.js';
import { ROLES } from '../public/jobs/roles.js';
import { DUTY, KINDS } from '../public/quests/shift.js';
import { checkPlayer } from '../tools/pc/world/progress.mjs';

assert.deepEqual(Object.keys(RULES).sort(), [...DUTY].sort()); assert.deepEqual([...ORDER].sort(), KINDS.filter(k => k !== 'street').sort());
const me = (done = {}, career = {}, job = '') => ({ career, job, kinds: KINDS, count: k => done[k] || 0 });

// 첫날: 배달과 택시만
for (const k of ORDER) assert.equal(look(k, me()).open, k === 'taxi' || k === 'delivery', k);
// 열린 일만 하면서 끝까지 갈 수 있다
{
  const done = {}, career = {}; let jobs = 0;
  for (let guard = 0; Object.keys(career).length < DUTY.length && guard < 1000; guard++) {
    const m = me(done, career), ready = DUTY.find(k => !career[k] && look(k, m).ready); if (ready) { career[ready] = 1; continue; }
    const next = DUTY.filter(k => !career[k] && !look(k, m).wait).sort((a, b) => look(a, m).left - look(b, m).left)[0], go = RULES[next].go;
    assert.ok(look(go, m).open, `${next}: ${go}`); assert.ok(!RULES[next].of || RULES[next].of.includes(go)); done[go] = (done[go] || 0) + 1; jobs++;
  }
  assert.equal(Object.keys(career).length, DUTY.length); assert.ok(jobs >= 40 && jobs <= 130, `${jobs}`);
}
// 구급차를 몰래 몰아 채운 횟수만으로는 의사가 되지 못한다
assert.equal(look('doctor', me({ amb: 99 })).ready, false); assert.equal(look('doctor', me({ amb: 99 })).wait, 'amb'); assert.equal(look('doctor', me({ amb: 99 }, { amb: 1 })).ready, true);
assert.equal(look('bus', me({ taxi: 4, street: 6 })).ready, true); assert.equal(look('bus', me({ delivery: 50 })).have, 0);

// 예전 저장: 한 번이라도 마친 직업은 열어 둔다. 새 저장은 적힌 것만 본다
assert.deepEqual(read(undefined, { taxi: 9, bus: 0, police: 3, ktx: 1 }), { police: 1, ktx: 1 }); assert.deepEqual(read(undefined, {}), {});
assert.deepEqual(read({ bus: 5, nope: 1, fire: 'x' }, { amb: 7 }), { bus: 5 }, '규칙이 생긴 뒤에 훔친 구급차로 채운 횟수는 직업을 열지 않는다');
checkPlayer({ quest: { xp: 1, jobsDone: { bus: 1 }, career: { bus: 1800000000000, police: 1 } } });
// 깃든 시민의 직업은 그 몸으로 바로 한다
assert.equal(look('police', me({}, {}, '경찰관')).open, true); assert.equal(look('fire', me({}, {}, '경찰관')).open, false); assert.equal(look('ktx', me({}, {}, 'KTX 기관사')).open, true);

// 가장 가까운 다음 직업 하나
assert.equal(near('taxi', me({ taxi: 1 })).k, 'fish'); assert.equal(near('bus', me({ taxi: 60, bus: 4 }, { bus: 1, fish: 1, tow: 1, amb: 1, police: 1, fire: 1, air: 1 })).k, 'metro');
assert.equal(near('taxi', me({}, Object.fromEntries(DUTY.map(k => [k, 1])))), null);

// 시험지: 직업마다 다섯 문제, 보기 셋이 모두 다르고 맞는 보기를 가리킨다
for (const k of DUTY) {
  assert.equal(POOL[k].length, 5, k); for (const q of POOL[k]) { assert.equal(q.length, 4); assert.equal(new Set(q.slice(1)).size, 3, q[0]); }
  for (let i = 0; i < 20; i++) { const p = paper(k); assert.equal(p.length, ASK); assert.equal(new Set(p.map(x => x.q)).size, ASK); for (const x of p) assert.equal(x.a[x.right], POOL[k].find(q => q[0] === x.q)[1]); }
}
assert.ok(PASS < ASK && PASS > ASK / 2);
// 눈에 띄는 규칙: 답의 자리는 고르게 나온다
{ const n = [0, 0, 0]; for (let i = 0; i < 1500; i++) for (const x of paper('bus')) n[x.right]++; for (const v of n) assert.ok(v > 1700 && v < 2300, `${n}`); }
const en = JSON.parse(fs.readFileSync(new URL('../public/i18n/en.json', import.meta.url), 'utf8')); for (const k of DUTY) for (const w of [RULES[k].lic, RULES[k].real, RULES[k].what, ROLES[k].name]) assert.ok(en[w], w);
console.log('job-career OK');
