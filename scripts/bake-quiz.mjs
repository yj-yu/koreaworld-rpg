// 도시 퀴즈 인구 데이터 굽기 (public/journey/quiz-data.js)
// 원본: public/data/korea-demography.json official (통계청 장래인구추계 시도편 2022~2052, 2024-05-28), 2022년 값만.
// 광역시 6곳(부산, 대구, 인천, 광주, 대전, 울산)의 2022년 인구와 순위. 퀴즈의 다른 문제(도, 역, 명소)는 city-data.js, rail-data.js 를 바로 씀
// 사용: node scripts/bake-quiz.mjs [--check]
import { readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const DM = JSON.parse(readFileSync(new URL('public/data/korea-demography.json', root), 'utf8'));
const OUT = new URL('public/journey/quiz-data.js', root);
const METRO = ['부산', '대구', '인천', '광주', '대전', '울산'];
const yi = DM.official?.years?.indexOf(2022);
if (!(yi >= 0)) throw Error('korea-demography official 2022 missing');
const src = (DM.sources || []).find(s => s.includes('장래인구추계'));
if (!src) throw Error('projection source missing');
const pop = METRO.map(n => { const i = DM.provinces.indexOf(n); if (i < 0) throw Error('no province ' + n); return [n, DM.official.pop[i][yi]]; })
  .sort((a, b) => b[1] - a[1]);
const body = `// 자동 생성: node scripts/bake-quiz.mjs (손으로 고치지 말 것)
// 원본: public/data/korea-demography.json official, ${src}, 2022년 값
// metroPop: 인구 많은 순 [광역시, 2022년 인구]
export const QUIZ_DATA = ${JSON.stringify({ version: 1, year: 2022, source: src, metroPop: pop })};
`;
if (process.argv.includes('--check')) {
  let cur = ''; try { cur = readFileSync(OUT, 'utf8').replace(/\r\n/g, '\n'); } catch {}
  if (cur !== body) { console.error('quiz-data.js 가 굽기 결과와 다름: node scripts/bake-quiz.mjs'); process.exit(1); }
  console.log('quiz-data.js OK');
} else { writeFileSync(OUT, body); console.log(pop.map(p => p.join(' ')).join(', ')); }
