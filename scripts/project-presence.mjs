// Rebuild the figure with node scripts/project-presence.mjs --write.
// Use the same baseline, week and three seeds as research/seoulsim/experiments.mjs.
// Leave the weekly network, social and individual records out of the web page.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { loadInputs, run } from '../research/seoulsim/engine.mjs';

const file = new URL('../public/project/seoul-2025.csv', import.meta.url);
const inputs = loadInputs();
const seeds = [1, 2, 3];
const names = {
  강남구: 'Gangnam-gu', 강동구: 'Gangdong-gu', 강북구: 'Gangbuk-gu', 강서구: 'Gangseo-gu',
  관악구: 'Gwanak-gu', 광진구: 'Gwangjin-gu', 구로구: 'Guro-gu', 금천구: 'Geumcheon-gu',
  노원구: 'Nowon-gu', 도봉구: 'Dobong-gu', 동대문구: 'Dongdaemun-gu', 동작구: 'Dongjak-gu',
  마포구: 'Mapo-gu', 서대문구: 'Seodaemun-gu', 서초구: 'Seocho-gu', 성동구: 'Seongdong-gu',
  성북구: 'Seongbuk-gu', 송파구: 'Songpa-gu', 양천구: 'Yangcheon-gu', 영등포구: 'Yeongdeungpo-gu',
  용산구: 'Yongsan-gu', 은평구: 'Eunpyeong-gu', 종로구: 'Jongno-gu', 중구: 'Jung-gu', 중랑구: 'Jungnang-gu',
};
const rows = new Map();
for (const seed of seeds) {
  const { W, S } = run({ agents: 200000, days: 7, startDow: 0, seed, calibrate: true, decay: 16, wfh: 0 }, inputs);
  for (const [i, code] of inputs.living.gus.entries()) {
    const district = W.guName[i];
    assert.ok(names[district], district);
    for (const day of ['wd', 'we']) {
      for (let h = 0; h < 24; h++) {
        const observed = inputs.living.tot[code][day][h];
        const key = [code, district, names[district], day, h, observed].join(',');
        const estimate = S.presence[day][i][h] / S.dayCount[day];
        assert.ok(Number.isFinite(estimate) && estimate >= 0, key);
        rows.set(key, (rows.get(key) || 0) + estimate);
      }
    }
  }
}
assert.equal(rows.size, 25 * 2 * 24);
const csv = [
  'district_code,district_ko,district_en,day_type,hour_kst,seoul_2025,model_mean',
  ...Array.from(rows, ([key, sum]) => key + ',' + Math.round(sum / seeds.length)),
  '',
].join('\n');
if (process.argv.includes('--write')) writeFileSync(file, csv);
else assert.ok(readFileSync(file, 'utf8').replaceAll('\r\n', '\n') === csv, 'Rebuild with --write');
console.log('Seoul hourly presence', rows.size, 'district, day and hour combinations');
