#!/usr/bin/env node
// 시민 마음 모형 (public/npc/psyche.js): 결정적이고, 보정 값이 공표 수치와 맞고, 대화, 말벗, 빙의, 타임머신 연결이 돈다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { profile, today, fromNpc, mount, hashStr } from '../public/npc/psyche.js';
import { create as createSim } from '../public/npc/npc-sim.js';
import { create as createStory } from '../public/npc/npc-story.js';
import { timeline } from '../public/whatif/whatif-model.js';
import { hasAiPunct } from '../scripts/lib/ai-punct.mjs';

const rj = p => JSON.parse(fs.readFileSync(p, 'utf8'));
const P = rj('public/data/npc/psyche.json'), J = rj('public/data/npc/stories.json');

// 1. 보정 기록: 맞춘 지표 오차가 작고, 맞추지 않은 소득별 삶의 만족이 공표 격차 방향과 크기를 따른다
assert.ok(P.validation.fittedMAE <= 0.2, 'fitted MAE ' + P.validation.fittedMAE);
const li = P.validation.heldOut.filter(r => /삶의 만족, 소득/.test(r[0]));
assert.equal(li.length, 3);
for (const r of li) assert.ok(Math.abs(r[2] - r[1]) <= 0.3, 'held-out LS by income ' + r.join(' '));
assert.ok(P.validation.lonelyOldHighest, 'loneliness highest at 60+');
assert.ok(P.link.isoLonely65 > 0 && P.link.isoLonely65 < 0.6);
for (const k of ['ls', 'lonely', 'iso', 'stress']) assert.ok(P.ref[k] > 0);

// 2. 결정적이고 범위 안
const d = { id: 12345, age: 44, sx: 0, emp: true, fz: 3, inc: 520, workH: 55, commH: 1.8, ties: 3 };
const a = profile(P, d), b = profile(P, d);
assert.deepEqual(a, b);
assert.ok(a.ls >= 0 && a.ls <= 10 && a.free >= 0 && a.jeong >= 0 && a.jeong <= 100 && a.nunchi >= 0 && a.nunchi <= 100);
const t1 = today(P, a, 12345, { day: 20261211 }), t2 = today(P, a, 12345, { day: 20261211 }), t3 = today(P, a, 12345, { day: 20261212 });
{ const h = today(P, a, 12345, { day: 20261211, heat: true }), d = today(P, a, 12345, { day: 20261211, dust: true }); assert.ok(h.pa < t1.pa && h.na > t1.na, 'heat lowers positive and raises negative affect'); assert.ok(d.pa < t1.pa && d.na === t1.na, 'dust lowers positive affect'); assert.ok(P.sources.L10 && P.sources.L11); assert.ok(['hot', 'ok', 'fine', 'good', 'low', 'lonely', 'busy'].includes(h.sit) || h.sit.startsWith('st_')); const S = JSON.parse(fs.readFileSync('public/data/npc/social.json', 'utf8')).board, ST = JSON.parse(fs.readFileSync('public/data/npc/stories.json', 'utf8')).sitT; for (const k of ['hot', 'dusty']) assert.ok(S.mind.sit[k] && S.psy[k]?.length && ST[k], k); }
assert.deepEqual(t1, t2); assert.ok(t1.pa !== t3.pa || t1.na !== t3.na, 'mood changes by day');
assert.ok(P.emoji.includes(t1.emoji));

// 3. 큰 표본에서 대략 공표 수준 (보정 표본과 다른 단순 표본, 넓은 허용 범위)
let lon = 0, ls = 0, st = 0, n = 0;
for (let i = 0; i < 20000; i++) {
  const age = 19 + (i * 7) % 66, p = profile(P, { id: hashStr('t' + i), age, sx: i & 1, emp: age < 65 && i % 4 !== 0, fz: 1 + (i % 4), inc: 0, workH: 40, commH: 1.2, ties: 2 });
  n++; lon += p.lonely; ls += p.ls; st += p.stress;
}
assert.ok(lon / n > 0.12 && lon / n < 0.32, 'lonely ' + lon / n);
assert.ok(ls / n > 5.8 && ls / n < 7.0, 'ls ' + ls / n);
assert.ok(st / n > 0.15 && st / n < 0.4, 'stress ' + st / n);

// 4. 게임 시민에서 입력 만들기와 대화
const raw = fs.readFileSync('public/data/citizens/capacity.bin'), buf = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
const kx = 111320 * Math.cos(37.5665 * Math.PI / 180), toLL = (x, z) => [37.5665 - z / 110950, 126.978 + x / kx];
const S = createSim(buf, { dongs: rj('public/data/seoul-dongs.json'), toLL, econ: false, econBase: rj('public/data/economy/base.json') });
const tiles = []; for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) tiles.push([-2 + dx, 1 + dz]);
S.prep(tiles, 12.5, false);
const pool = rj('public/data/npc/seoul-citizens.json').citizens.slice(0, 30);
const people = Array.from({ length: 80 }, (_, s) => S.who(-2, 1, s, 12.5, false, pool)?.npc).filter(n => n && n.age >= 19);
assert.ok(people.length >= 30);
const mem = new Map(), store = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
let DAY = 20261211;
const M = mount(P, { day: () => DAY, store });
{
  const planW = [[8, 9, 'commute_transit'], [9, 20, 'work_focus'], [20, 21, 'commute_transit']];
  const planR = [[0, 8, 'home_rest', 'home', 1, 1, 'sleep'], [13, 14, 'home_rest', 'home', 1, 1, 'nap']];
  const worker = { uuid: 'long-shift', age: 40, occupation: '사무직', planW, planR };
  const off = { ...worker, plan: planR }, work = { ...worker, plan: planW };
  assert.deepEqual(M.prof(off), mount(P, { store }).prof(work), 'same profile whichever day we first meet');
  assert.equal(fromNpc(off).workH, 55);
  assert.equal(fromNpc(off).commH, 2);
  assert.deepEqual(fromNpc(off), fromNpc({ ...work, planW: undefined }));
  const sim = { ...off, sim: { role: 0 }, plan: [[8, 12, 'work_focus']] };
  assert.equal(fromNpc(sim).workH, 20, 'use the simulated shift even with a borrowed weekday plan');
}
for (const n of people) { const x = fromNpc(n); assert.ok(x.age >= 19 && x.fz >= 1 && Number.isFinite(x.workH) && Number.isFinite(x.commH)); }
const ST = createStory(J, { now: () => 12.5, game: () => ({}), psy: n => M.state(n) });
for (const q of ['요즘 기분 어때요?', '외롭지 않으세요?', '많이 힘드세요?', '스트레스 받으세요?']) assert.equal(ST.intent(q), 'mind', q);
assert.equal(ST.intent('요즘 별일 없어요?'), 'recent');
const sits = new Set();
for (const n of people) {
  for (const lv of ['L0', 'L2']) {
    const s = ST.tell(n, { todHour: 12.5 }, 'mind', lv);
    assert.ok(s && !hasAiPunct(s) && !/\{|\}|undefined|NaN/.test(s), 'mind line: ' + s);
  }
  sits.add(M.state(n).t.sit);
  assert.ok(/마음 모형 추정/.test(ST.factText(n, { todHour: 12.5 })));
}
assert.ok(sits.size >= 3, 'varied situations ' + [...sits]);

// 5. 말벗: 외로운 시민은 하루 한 번 위로, 서로 다른 3일째 단골
const lonely = people.find(n => M.prof(n).lonely);
assert.ok(lonely, 'some sim citizen is lonely');
assert.equal(M.state(lonely).t.sit === 'relief', false);
assert.equal(M.comfort(lonely), 1); assert.equal(M.comfort(lonely), 0, 'once per day');
assert.equal(M.state(lonely).r.relief, true); assert.notEqual(M.state(lonely).t.sit, 'lonely');
DAY++; assert.equal(M.comfort(lonely), 1); DAY++; assert.equal(M.comfort(lonely), 2, 'friend on 3rd day');
assert.ok(M.state(lonely).r.friend);
assert.ok(JSON.parse(mem.get('seoulworld-rpg.psy.v1'))[lonely.uuid]);
const ok = people.find(n => !M.prof(n).lonely && !M.prof(n).iso); ok && assert.equal(M.comfort(ok), 0);
const g = M.agg(people); assert.ok(g.n === people.length && g.ls > 0 && g.mood.reduce((x, y) => x + y, 0) === g.n);

// 6. 나의 생활 연결 값과 문구
const L = rj('public/data/life.json');
assert.ok(L.acts.jeong && L.moodlets.jeong);
for (const k of ['comfort', 'visit', 'friend', 'live']) assert.ok(J.ui[k] && !hasAiPunct(J.ui[k]));
for (const k of Object.keys(J.p.mind)) assert.ok(J.c.mind[k], 'casual mind ' + k);
const soc = rj('public/data/npc/social.json');
assert.ok(soc.board.mind && soc.board.psy && !hasAiPunct(JSON.stringify(soc.board.mind)) && !hasAiPunct(JSON.stringify(soc.board.psy)));
assert.ok(!hasAiPunct(fs.readFileSync('docs/research/PSYCHE.md', 'utf8')) && !hasAiPunct(JSON.stringify(P)));

// 7. 타임머신: 고립이 줄면 외로움 감소 줄이 생긴다
const row = iso => ({ commute: 30, work: 0, iso, heatUnc: 0, kidsUnc: 0, shop: 100, walk: 0, kids04: 0, rent: 500000 });
const R = { ok: true, kind: 'hall', years: [2026, 2027, 2028], base: [row(100), row(100), row(100)], alt: [row(100), row(80), row(70)], liso: P.link.isoLonely65 };
assert.ok(timeline(R).some(e => /외롭다고 느끼는 어르신/.test(e[1])));
assert.ok(!timeline({ ...R, liso: 0 }).some(e => /외롭다고/.test(e[1])));
console.log('psyche: PASS', { sits: [...sits], agg: g });
