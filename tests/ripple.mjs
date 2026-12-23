// 마음의 파문 (public/god/ripple.js) 시험: 번지는 비율이 연구 값(Fowler와 Christakis 2008)과 맞는지, 같은 날 같은 답인지, 오래된 빛이 빠지는지
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ties, spread, lights, hopPick, litGu, guCentres, P1, DEG2, NEAR_F, NEXT_DOOR, skyLit } from '../public/god/ripple.js';

const at = (lat, lon) => ({ anchors: { home: { lat, lon } } });
const mk = (uuid, lat, lon, rel = [], age = 40) => ({ uuid, displayName: '김' + uuid.slice(-2), age, rel, ...at(lat, lon) });
const lat0 = 37.5, lon0 = 127.0, m = 1 / 110540; // 북쪽 1 m

// 관계 분류: 가까운 친구 f, 먼 친구 ff, 같은 건물 nd, 동네 이웃 n, 동료 c, 식구
const near = mk('near01', lat0 + 500 * m, lon0), far = mk('far001', lat0 + 3000 * m, lon0), nd = mk('nd0001', lat0 + 10 * m, lon0), nb = mk('nb0001', lat0 + 300 * m, lon0), cw = mk('cw0001', lat0 + 100 * m, lon0);
const all = [near, far, nd, nb, cw];
const who = u => all.find(c => c.uuid === u) || null;
const me = mk('me0001', lat0, lon0, [['near01', 'f'], ['far001', 'f'], ['nb0001', 'n'], ['cw0001', 'c']]);
const T = ties(me, { cs: all, who, fam: [{ k: 'sp', uuid: 'me0001:fam:sp0', name: '이영희' }, { k: 'ch', uuid: 'me0001:fam:ch1', name: '김민준' }] });
const kind = Object.fromEntries(T.map(t => [t.u, t.k]));
assert.deepEqual(kind, { near01: 'f', far001: 'ff', nb0001: 'n', cw0001: 'c', nd0001: 'nd', 'me0001:fam:sp0': 'sp', 'me0001:fam:ch1': 'hh' });
assert.ok(NEAR_F > 1600 && NEAR_F < 1620 && NEXT_DOOR === 40);

// 같은 사람, 같은 날이면 같은 답
const o = { cs: all, who, day: '2026-12-18' };
assert.deepEqual(spread(me, o).touched.map(t => t.u), spread(me, o).touched.map(t => t.u));

// 날마다 번지는 비율: 관계마다 연구 값과 2%p 안
const N = 20000, hit = {};
for (let i = 0; i < N; i++) {
  const d = new Date(Date.UTC(2020, 0, 1) + i * 864e5).toISOString().slice(0, 10) + i;
  for (const t of spread(me, { ...o, day: d, fam: [{ k: 'sp', uuid: 'me0001:fam:sp0', name: '이영희' }] }).touched) hit[t.k] = (hit[t.k] || 0) + 1;
}
for (const k of ['f', 'nd', 'sp']) assert.ok(Math.abs(hit[k] / N - P1[k]) < 0.02, `${k}: ${hit[k] / N} vs ${P1[k]}`);
for (const k of ['ff', 'n', 'c']) assert.equal(hit[k] || 0, 0, `${k} must never spread (no effect in the study)`);

// 두 다리: 친구의 가까운 친구는 0.25 x 9.8/15.3 = 16%
const fof = mk('fof001', lat0 + 600 * m, lon0); near.rel = [['fof001', 'f']]; all.push(fof);
let h2 = 0; for (let i = 0; i < N; i++) h2 += spread(me, { ...o, day: 'x' + i }).touched.some(t => t.u === 'fof001' && t.deg === 2 && t.via === near.displayName);
assert.ok(Math.abs(h2 / N - P1.f * DEG2) < 0.02, `2nd degree ${h2 / N}`);

// 표본에 같은 건물 이웃이 없으면 추정 옆집 한 명 (같은 사람이면 같은 이름), 고시원 같은 주택 이외의 거처는 없음, 두 다리에는 추정 이웃 없음
const alone = mk('alone1', 36.0, 128.0), pool = [mk('p00001', 37, 127), mk('p00002', 37, 127)].map((c, i) => ({ ...c, displayName: ['박서연', '최도윤'][i], sex: ['여자', '남자'][i] }));
const a1 = ties(alone, { cs: pool }), a2 = ties(alone, { cs: pool });
assert.equal(a1.length, 1); assert.equal(a1[0].k, 'nd'); assert.equal(a1[0].u, 'alone1:nd:0'); assert.equal(a1[0].name, a2[0].name); assert.equal(a1[0].name.length, 3);
assert.equal(ties({ ...alone, housing_type: '주택 이외의 거처' }, { cs: pool }).length, 0);
assert.equal(ties(alone, { cs: pool, implied: false }).length, 0);

// 빛: 30일 지난 것은 빠지고, 도운 사람과 번진 사람이 선으로 이어진다
const s = { lx: { a: [37.5, 127, '2026-12-17'], old: [37.6, 127, '2026-10-01'] }, rp: { b: ['2026-12-18', 'a', 'f', 1, 37.51, 127, '김', ''], c: ['2026-10-02', 'old', 'f', 1, 37.6, 127.01, '이', ''] } };
const L = lights(s, '2026-12-18');
assert.equal(L.big.length, 1); assert.equal(L.small.length, 1); assert.deepEqual(L.links, [[37.5, 127, 37.51, 127]]);

// 건너 깃들기: 실제 시민만 (추정 옆집, 식구, 아이, 지금 몸 제외), 친구가 먼저, 두 다리는 나중
const pl = (u, age = 40) => ({ uuid: u, displayName: '정' + u, age, plan: [[8, 9, 'work']], anchors: { home: { lat: 37.5, lon: 127 } } });
const cF = pl('ff1'), cN = pl('nn1'), cK = pl('kk1', 9), cur = pl('cur');
const HT = [
  { u: 'me:nd:0', k: 'nd', deg: 1, c: { uuid: 'me:nd:0', age: 50, plan: [1], anchors: { home: {} } } },
  { u: 'me:fam:sp0', k: 'sp', deg: 1, c: { uuid: 'me:fam:sp0', age: 50, anchors: { home: {} } } },
  { u: 'kk1', k: 'f', deg: 1, c: cK }, { u: 'cur', k: 'f', deg: 1, c: cur },
  { u: 'nn1', k: 'nd', deg: 1, c: cN }, { u: 'ff1', k: 'f', deg: 2, c: cF }];
assert.equal(hopPick(HT, cur).u, 'nn1');
assert.equal(hopPick([...HT, { u: 'ff2', k: 'f', deg: 1, c: pl('ff2') }], cur).u, 'ff2');
assert.equal(hopPick(HT.slice(0, 4), cur), null);
// 25구 빛: 도운 사람, 번진 사람(추정 옆집은 그 사람 구), 이미 밝힌 구는 다시 세지 않음
const gs = { lx: { u1: [] }, rp: { u2: [], 'u1:nd:0': [] }, gl: { 마포구: 'x' } }, gc = [{ uuid: 'u1', districtShort: '강남구' }, { uuid: 'u2', districtShort: '마포구' }];
assert.deepEqual(litGu(gs, gc, 'd'), ['강남구']); assert.deepEqual(litGu(gs, gc, 'd'), []); assert.equal(Object.keys(gs.gl).length, 2);
const en2 = JSON.parse(fs.readFileSync('public/i18n/en.json', 'utf8')); for (const k of ['빛이 닿은 구', '{0}에 처음 빛이 닿았어요 ({1}/25)']) assert.ok(en2[k], k);
const gcs = guCentres([{ districtShort: 'A', anchors: { home: { lat: 1, lon: 2 } } }, { districtShort: 'A', anchors: { home: { lat: 3, lon: 4 } } }, { districtShort: 'B' }]);
assert.deepEqual(gcs, [{ g: 'A', lat: 2, lon: 3 }]);
// The lights over the city must not look like a second sun by day.
assert.deepEqual([{ tod: 'noon', dark: 0 }, { tod: 'morning', dark: 0 }, { tod: 'sunset', dark: .2 }, { tod: 'sunset', dark: .9 }, { tod: 'night', dark: 1 }, undefined].map(skyLit), [false, false, false, true, true, false]);
console.log('ripple ok', Object.fromEntries(Object.entries(hit).map(([k, v]) => [k, +(v / N).toFixed(3)])), '2nd', +(h2 / N).toFixed(3));
