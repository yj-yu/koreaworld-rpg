// 거리 인구(public/npc/npc-sim.js)의 역할별 나이 가중치를 맞춘다.  node research/seoulsim/fit-ages.mjs
// 역할 비율(ROLE_MIX)과 역할별 나이 범위(AGE)는 그대로 두고, 5세 단위 가중치 하나를 가게 사장(SHOP_AGE) 말고 모든 역할에 곱해 전체 나이 구성이
// 서울 주민등록(행정안전부, 2026년 11월, 10세 단위)과 같아질 때까지 되풀이한다 (반복 비례 조정).
// 10세 안의 앞뒤 5세 비율은 public/data/demography.json 의 2025년 연령 피라미드(모형 추정)에서 가져온다.
import fs from 'node:fs';
import { ROLE_MIX } from '../../public/npc/citizen-sim.js';
import { AGE, roleAgeW } from '../../public/npc/npc-sim.js';
import { SEOUL_AGES } from './seoul-ages.mjs';

const [men, women] = JSON.parse(fs.readFileSync(new URL('../../public/data/demography.json', import.meta.url), 'utf8')).pyramid[0];
const five = men.map((v, i) => v + women[i]), band = a => Math.min(16, a / 5 | 0);
const target = SEOUL_AGES.slice(0, 8).flatMap((p, d) => { const a = five[2 * d], b = five[2 * d + 1]; return [p * a / (a + b), p * b / (a + b)]; }).concat(SEOUL_AGES[8]);
let f = new Array(17).fill(1), got;
for (let k = 0; k < 2000; k++) {
  got = new Array(17).fill(0);
  AGE.forEach(([a0, a1], ro) => {
    const w = a => roleAgeW(ro, a, x => f[band(x)]);
    let sum = 0; for (let a = a0; a <= a1; a++) sum += w(a);
    for (let a = a0; a <= a1; a++) got[band(a)] += 100 * ROLE_MIX[ro] * w(a) / sum;
  });
  // 0 ~ 4세는 거리 인구에 없다. 10세 미만은 한 덩어리로 맞춘다
  f = f.map((v, i) => v * (i < 2 ? (target[0] + target[1]) / (got[0] + got[1]) : target[i] / got[i]));
}
console.log('AGE_W', JSON.stringify(f.map(v => +(v / f[8]).toPrecision(3))));
console.log('target %', target.map(v => v.toFixed(1)).join(' '));
console.log('fitted %', got.map(v => v.toFixed(1)).join(' '));
