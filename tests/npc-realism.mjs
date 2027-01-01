// 시민 사실감 크리틱: 키, 몸 비율, 걷는 속도를 공개 통계 범위와 비교해 벗어나면 실패한다.
// 기준(반올림): 사이즈코리아 8차(2020~21) 성인 키, 2017 소아청소년 성장도표 50백분위, Bohannon and Andrews 2011 걸음 속도.
// 게임 값은 모두 추정이며, 이 시험은 "실제와 얼마나 다른가"를 매번 다시 재는 용도다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { setNpcTemplates, pickCitizenArchetype, hashString, realHs, realSpd } from '../public/npc/core.js';

const J = p => JSON.parse(fs.readFileSync(p, 'utf8'));
const T = J('public/data/npc/templates.json'), MF = J('public/models/citizens/manifest.json');
setNpcTemplates(T);
const [M, F] = T.ch.sx, mh = Object.fromEntries((MF.archetypes || Object.values(MF)).map(a => [a.id, a.heightM]));
const people = []; for (const sex of [M, F]) for (let age = 4; age <= 85; age++) for (let k = 0; k < 120; k++) people.push({ uuid: `t:${sex}:${age}:${k}`, sex, age, occupation: '' });
const rows = people.map(n => { const ar = pickCitizenArchetype(n), h = mh[ar], s = realHs(n, hashString(n.uuid), h); return { n, ar, s, h: s * h, v: realSpd(n) }; });
const mean = xs => xs.reduce((a, b) => a + b, 0) / xs.length, sd = xs => { const m = mean(xs); return Math.sqrt(mean(xs.map(x => (x - m) ** 2))); };
const sel = (sex, a0, a1) => rows.filter(r => r.n.sex === sex && r.n.age >= a0 && r.n.age <= a1);
const report = [], bad = [];
const check = (name, got, lo, hi) => { const ok = got >= lo && got <= hi; report.push(`${ok ? 'ok ' : 'BAD'} ${name}: ${got.toFixed(3)} (ref ${lo} to ${hi})`); if (!ok) bad.push(name); };

// 1. 키 평균 (m): 성인 남녀, 나이대
check('male 20-39 height', mean(sel(M, 20, 39).map(r => r.h)), 1.72, 1.76);
check('female 20-39 height', mean(sel(F, 20, 39).map(r => r.h)), 1.59, 1.63);
check('male 70+ height', mean(sel(M, 70, 85).map(r => r.h)), 1.61, 1.67);
check('female 70+ height', mean(sel(F, 70, 85).map(r => r.h)), 1.48, 1.54);
check('boys 8 height', mean(sel(M, 8, 8).map(r => r.h)), 1.25, 1.31);
check('girls 12 height', mean(sel(F, 12, 12).map(r => r.h)), 1.48, 1.55);
// 2. 개인차: 성인 키 표준편차 약 5 to 6.5 cm
check('male 20-39 height sd', sd(sel(M, 20, 39).map(r => r.h)), .045, .068);
// 3. 몸 비율: 모델을 너무 늘리거나 줄이면 어른 몸의 아이, 아이 몸의 어른이 된다 (배율 0.8 to 1.25 밖이 1% 넘으면 실패)
check('scale outside .8-1.25 share', rows.filter(r => r.s < .8 || r.s > 1.25).length / rows.length, 0, .01);
// 4. 걷는 속도 (m/s, 도시 보도): 성인 1.2 to 1.4, 70대 1.0 to 1.2, 아이 0.85 to 1.15
check('adult 20-59 walk speed', mean(rows.filter(r => r.n.age >= 20 && r.n.age < 60).map(r => r.v)), 1.2, 1.4);
check('70s walk speed', mean(rows.filter(r => r.n.age >= 70 && r.n.age < 80).map(r => r.v)), 1.0, 1.2);
check('child 6-12 walk speed', mean(rows.filter(r => r.n.age >= 6 && r.n.age <= 12).map(r => r.v)), .85, 1.15);
// 5. 순서: 같은 나이대에서 남자가 더 크고, 성인은 나이 들수록 작아진다
for (const [a0, a1] of [[20, 29], [40, 49], [60, 69]]) assert.ok(mean(sel(M, a0, a1).map(r => r.h)) > mean(sel(F, a0, a1).map(r => r.h)), `men taller ${a0}`);
assert.ok(mean(sel(M, 20, 29).map(r => r.h)) > mean(sel(M, 70, 85).map(r => r.h)), 'older shorter');

// 6. 걸으며 휴대폰 (walk-style.js): 서울 횡단보도 관찰 16.4% (건너는 중) ~ 20.5% (기다리는 중), 걸을 때는 그보다 조금 낮게 본다
{
  const { pickStyle, STY } = await import('../public/npc/walk-style.js');
  let n = 0, k = 0;
  for (const [i, r] of rows.entries()) if (r.n.age >= 13) for (let t = 0; t < 400; t += 40) { const s = pickStyle({ seed: i * 7919 + 1, age: r.n.age, male: r.n.sex === '남자' }, { t, tempC: 15, hour: 14 }); n++; k += s === STY.call || s === STY.screen; }
  check('walking phone share', k / n, .12, .22);
}

console.log(report.join('\n'));
assert.equal(bad.length, 0, 'realism critic failed: ' + bad.join(', '));
console.log('npc-realism ok');
