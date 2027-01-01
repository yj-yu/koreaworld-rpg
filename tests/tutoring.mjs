// 자녀의 사교육비 (lib/tutoring.js): 조사 표가 서로 맞는지, 뽑은 값이 조사와 같은지, 가구 생활비에 어떻게 드는지
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { LEVEL, ALL, INCOME, INCOME_CAP, TUTOR_IN_SPEND, levelOf, joinRate, meanOf, tutoring } from '../public/lib/tutoring.js';
import { monthOf, familyOf, childAgeOf, settleWallet } from '../public/god/body.js';
const near = (a, b, d, why) => assert.ok(Math.abs(a - b) <= d, `${why}: ${a}, expected ${b}`);
const mean = (a, f) => a.reduce((s, x) => s + f(x), 0) / a.length;

// 표: 참여율 x 참여 학생 평균 = 전체 학생 평균 (발표 값 43.3, 46.1, 49.9, 전체 45.8만 원)
[43.3, 46.1, 49.9].forEach((v, i) => near(LEVEL[i].join * LEVEL[i].man, v, .2, 'level ' + i));
near(ALL.join * ALL.man, ALL.each, .2, 'all');
// 소득 구간의 참여 학생 평균도 발표 값과 같다 (300만 원 미만 36.3만, 800만 원 이상 77.9만 원)
near(INCOME[0][2] / INCOME[0][1], 36.3, .2, 'low income');
near(INCOME[6][2] / INCOME[6][1], 77.9, .2, 'high income');

// 학교급의 경계: 7살부터 18살까지
assert.deepEqual([-1, 6, 7, 12, 13, 15, 16, 18, 19].map(a => LEVEL.indexOf(levelOf(a))), [-1, -1, 0, 0, 1, 1, 2, 2, -1]);
assert.equal(tutoring(5, 6e6, 'seoul', 'a'), 0);
assert.equal(tutoring(10, 0, 'seoul', 'a'), 0);

// 학교급과 소득을 전국 비율(소득 구간의 몫은 전체 평균과 맞물리게 고른 어림)로 섞은 학생: 평균, 참여율, 많이 쓰는 학생의 몫
const upTo = [.1, .2, .32, .46, .6, .72, 1], man = [250, 350, 450, 550, 650, 750, 1100], N = 60000;
const pupils = [...Array(N)].map((_, i) => {
  const age = i % 50 < 23 ? 9 : i % 50 < 37 ? 14 : 17, u = i * 7919 % N / N;
  return tutoring(age, man[upTo.findIndex(c => u < c)] * 1e4, 'national', 'pupil' + i);
});
near(mean(pupils, v => v) / 1e4, ALL.each, 2, 'mean of all pupils');
near(mean(pupils, v => +(v > 0)), ALL.join, .02, 'join');
near(mean(pupils, v => +(v >= 1e6)), .116, .02, 'one million won or more');
near(mean(pupils, v => +(v > 0 && v < 2e5)), .13, .03, 'less than 200,000 won');

// 방향과 한도: 소득이 많으면 더, 서울은 전남보다 더, 세전 소득의 40 %까지. 같은 집은 늘 같다
assert.ok(joinRate(LEVEL[0], 900) > joinRate(LEVEL[0], 250) && joinRate(LEVEL[0], 900) <= .97);
assert.ok(meanOf(LEVEL[1], 550, 'seoul') > meanOf(LEVEL[1], 550, 'gangwon') && meanOf(LEVEL[1], 550, 'gangwon') > meanOf(LEVEL[1], 550, 'jeonnam'));
for (let i = 0; i < 3000; i++) assert.ok(tutoring(17, 1e6, 'seoul', 'cap' + i) <= 1e6 * INCOME_CAP);
assert.equal(tutoring(14, 6e6, 'seoul', 'same'), tutoring(14, 6e6, 'seoul', 'same'));

// 서울 거리 시민(같은 사람을 여러 씨앗으로): 평균 가구의 지출에서 덜어 낸 몫과 더한 몫이 같다
const now = Date.UTC(2026, 10, 10, 3), read = p => JSON.parse(fs.readFileSync(new URL('../public/' + p, import.meta.url), 'utf8'));
const homes = read('data/npc/seoul-citizens.json').citizens.flatMap(n => [...Array(60)].map((_, i) => ({ ...n, uuid: n.uuid + ':' + i })))
  .map(n => ({ n, m: monthOf(n, now), fam: familyOf(n) })).filter(h => h.m.head && h.m.stock);
const parents = homes.filter(h => h.fam.some(f => f.k === 'ch')), pupil = h => !!levelOf(childAgeOf(h.n, h.fam));
near(mean(parents, h => h.m.tu) / mean(parents, h => h.m.C), TUTOR_IN_SPEND, .006, 'share of spending');
const paying = parents.filter(h => h.m.tu > 0);
assert.ok(paying.length > 100 && paying.every(pupil));
assert.ok(homes.every(h => parents.includes(h) || h.m.tu === 0));
assert.ok(homes.every(h => Number.isFinite(h.m.C) && h.m.C >= 0 && h.m.housingShare >= 0 && h.m.housingShare <= 1));

// 지갑: 학원비도 생활비로 남겨 두므로, 저축 계획은 받은 돈에서 생활비를 뺀 값 그대로다
const { n, m } = paying[0], s = settleWallet(n, 3e6, 24, now);
assert.equal(m.save, m.net + m.pen - m.C);
assert.ok(s.out > 0 && s.out < m.C);
console.log('[PASS] tutoring', homes.length, parents.length, paying.length, Math.round(mean(paying, h => h.m.tu)));
