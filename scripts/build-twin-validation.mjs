// Twin vs reality table for the digital twin panel (public/twin): collects every model number that the repository
// already compares with an official statistic, plus data coverage counts, into public/data/twin/validation.json.
// Inputs (all in the repo, nothing fetched): docs/research/RESULTS.md, DEMOGRAPHY.md, ECONOMY.md,
// research/kit/baselines/rule/results.json, public/chunks/manifest.json and the Seoul chunk files.
// Usage: node scripts/build-twin-validation.mjs [--check]   (--check fails when the committed file is stale)
import fs from 'node:fs';
import { decodeChunk } from '../src/chunk-decode.js';

const OUT = 'public/data/twin/validation.json';
const read = p => fs.readFileSync(p, 'utf8');

// Markdown table rows under the first heading that contains `head` (stops at the next heading).
function table(md, head) {
  const lines = md.split('\n'), i = lines.findIndex(l => /^#+ /.test(l) && l.includes(head));
  if (i < 0) throw new Error('heading not found: ' + head);
  const rows = [];
  for (let j = i + 1; j < lines.length && !/^#+ /.test(lines[j]); j++) {
    const l = lines[j].trim();
    if (!l.startsWith('|') || /^\|\s*-/.test(l)) continue;
    rows.push(l.slice(1, -1).split('|').map(s => s.trim()));
  }
  return rows.slice(1); // drop header
}
const numCI = s => { const m = String(s).replace(/(\d),(?=\d{3}\b)/g, '$1').match(/(-?[\d.]+)(?:\s*\[(-?[\d.]+),\s*(-?[\d.]+)\])?/); if (!m) throw new Error('no number in ' + s); return { v: +m[1], lo: m[2] != null ? +m[2] : null, hi: m[3] != null ? +m[3] : null }; };
const r4 = v => v == null ? null : Math.round(v * 1e4) / 1e4;
const row = (o) => ({ name: o.name, en: o.en || o.name, sim: r4(o.sim), lo: r4(o.lo ?? null), hi: r4(o.hi ?? null), target: r4(o.target), unit: o.unit || '', type: o.type, metric: o.metric || 'value', src: o.src || '' });

const groups = [];

// 1. Living population (held out cells), Seoul citizen simulation
{
  const md = read('docs/research/RESULTS.md'), T = table(md, '1. Validation against the Seoul living population');
  const pick = (label, name, en) => { const r = T.find(x => x[0].startsWith(label)); if (!r) throw new Error('RESULTS row ' + label); const c = numCI(r[1]); return row({ name, en, sim: c.v, lo: c.lo, hi: c.hi, target: 1, metric: 'r', type: 'held-out', src: 'OA-15439 2025' }); };
  // 숨긴 칸 수는 RESULTS.md의 행 이름에서 읽는다 (보정 칸이 바뀌면 함께 바뀐다)
  const held = (T.find(x => x[0].startsWith('Held out cells ('))?.[0].match(/\(([\d,]+)\)/) || [])[1];
  if (!held) throw new Error('RESULTS row Held out cells');
  const rows = [
    pick('Held out cells (', `구별 시간대 인구 (보정 안 한 칸 ${held}개), 상관`, `District by hour population, ${held} held out cells, Pearson r`),
    pick('Held out change from 03:00', '새벽 3시 대비 변화량, 상관', 'Change from 03:00, held out, Pearson r'),
    pick('24 hour curve per district, median r, weekdays', '구별 24시간 곡선 (평일), 상관 중앙값', 'Per district 24 h curve, weekdays, median r'),
    pick('24 hour curve per district, median r, weekends', '구별 24시간 곡선 (주말), 상관 중앙값', 'Per district 24 h curve, weekends, median r'),
  ];
  const w = md.match(/held out odd index districts[^:]*:\s*weekend curve median r ([\d.]+)/);
  if (w) rows.push(row({ name: '주말 곡선, 맞추지 않은 12개 구, 상관 중앙값', en: 'Weekend curve, 12 districts not used in fitting, median r', sim: +w[1], target: 1, metric: 'r', type: 'held-out', src: 'OA-15439 2025' }));
  groups.push({ id: 'living-pop', title: '생활인구: 시민 시뮬레이션 vs 서울 생활인구', en: 'Living population: citizen simulation vs Seoul living population', source: 'living-pop', doc: 'docs/research/RESULTS.md', noteKo: '보정에는 평일 오후 2시만 썼고, 여기 모든 행은 맞추지 않은 칸입니다. 20만 명, 시드 3개, 95% 구간.', note: 'Only weekday 14:00 was used for calibration; every row here is held out. 200,000 agents, 3 seeds, 95% intervals.', rows });
}

// 2. Household sizes (population synthesis)
{
  const T = table(read('docs/research/RESULTS.md'), '2. Population synthesis');
  const head = ['1', '2', '3', '4', '5', '6+'], sim = T.find(r => r[0].startsWith('Simulated')), cen = T.find(r => r[0].startsWith('Census'));
  groups.push({ id: 'households', title: '가구원수 분포: 합성 인구 vs 2025 인구총조사', en: 'Household size: synthetic population vs 2025 census', source: 'census', doc: 'docs/research/RESULTS.md', noteKo: '가구원수는 합성 인구의 입력이라 잘 맞는 것이 당연합니다.', note: 'Household sizes are an input of the synthesis, so a close match is expected.',
    rows: head.map((h, i) => { const c = numCI(sim[i + 1]); return row({ name: h + '인 가구 비율', en: h + ' person households, share', sim: c.v, lo: c.lo, hi: c.hi, target: numCI(cen[i + 1]).v, unit: 'share', type: 'fitted', src: 'census 2025' }); }) });
}

// 3. Demography
const DEMO_EN = {
  '합계출산율 (첫 해)': 'Total fertility rate (first year)', '조사망률 (첫 해)': 'Crude death rate (first year)', '혼인 건수 (첫 해)': 'Marriages (first year)',
  '조이혼율 (첫 해)': 'Crude divorce rate (first year)', '인구이동률 (첫 해)': 'Residential move rate (first year)', '순이동 (첫 해)': 'Net migration (first year)',
  '남자 평균 초혼연령': 'Mean age at first marriage, men', '여자 평균 초혼연령': 'Mean age at first marriage, women', '1인 가구 비율 (첫 해)': 'One person household share (first year)',
  '평균 가구원수 (첫 해)': 'Mean household size (first year)', '남자 기대수명 (생명표 적합)': 'Life expectancy, men (life table fit)', '여자 기대수명 (생명표 적합)': 'Life expectancy, women (life table fit)',
  '연평균 인구 변화율 (장기)': 'Yearly population change (long run)', '가구 수 정점 연도': 'Peak year of household count', '1인 가구 비율 (마지막 해)': 'One person household share (last year)',
};
{
  const T = table(read('docs/research/DEMOGRAPHY.md'), 'Validation');
  groups.push({ id: 'demography', title: '인구 동태: 모형 vs 공식 통계, 장래추계', en: 'Population dynamics: model vs official statistics and projections', source: 'census', doc: 'docs/research/DEMOGRAPHY.md', noteKo: '보정 행은 첫 해에만 맞추고 고정했고, 창발 행은 한 번도 맞추지 않았습니다.', note: 'Calibrated rows are fitted in the first year only; emergent rows were never fitted.',
    rows: T.map(r => row({ name: r[0], en: DEMO_EN[r[0]] || r[0], sim: numCI(r[1]).v, target: numCI(r[2]).v, unit: r[3], type: r[4], src: r[5] })) });
}

// 4. Economy
{
  const T = table(read('docs/research/ECONOMY.md'), 'Validation (200k agents');
  const rows = [];
  const two = s => String(s).replace(/,/g, '').match(/[\d.]+/g).map(Number);
  for (const r of T) {
    if (/^Mean household income/.test(r[0])) rows.push(row({ name: '가구 월평균 소득', en: 'Mean household income a month', sim: two(r[1])[0], target: two(r[2])[0], unit: 'million won', type: 'calibrated', src: 'Seoul, derived from national survey' }));
    else if (/^Mean consumption/.test(r[0])) rows.push(row({ name: '가구 월평균 소비', en: 'Mean consumption a month', sim: two(r[1])[0], target: two(r[2])[0], unit: 'million won', type: 'calibrated', src: 'Seoul, derived from national survey' }));
    else if (/^(\d) person households income \/ consumption/.test(r[0])) {
      const n = r[0][0], s = two(r[1]), t = two(r[2]);
      rows.push(row({ name: n + '인 가구 월소득', en: n + ' person households, income a month', sim: s[0], target: t[0], unit: 'million won', type: 'emergent', src: 'national household survey' }));
      rows.push(row({ name: n + '인 가구 월소비', en: n + ' person households, consumption a month', sim: s[1], target: t[1], unit: 'million won', type: 'emergent', src: 'national household survey' }));
    }
  }
  if (rows.length < 4) throw new Error('economy table changed');
  groups.push({ id: 'economy', title: '가계 경제: 모형 vs 가계동향조사', en: 'Household economy: model vs household survey', source: 'household-survey', doc: 'docs/research/ECONOMY.md', noteKo: '서울 평균은 임금 배율 하나로 맞췄고, 가구원수별 행은 맞추지 않은 값이며 전국 조사값과 비교합니다.', note: 'Seoul means are fitted with one wage scalar; household size rows are not fitted and compare with national survey values.', rows });
}

// 5. Time use (research kit rule baseline)
{
  const R = JSON.parse(read('research/kit/baselines/rule/results.json')), s = (R.tracks || R).daily?.summary || {};
  const m = s['timeUse.sleepHours10plus'], t = s['timeUse.sleepTarget'];
  if (m && t) groups.push({ id: 'time-use', title: '하루 생활: 시민 일과 vs 생활시간조사', en: 'Daily life: citizen routines vs Time Use Survey', source: 'census', doc: 'research/kit/baselines/rule/REPORT.md', noteKo: '시민 100명, 평일 하루, 시드 3개, 규칙 기반 두뇌.', note: '100 citizens, one weekday, 3 seeds, rule brain.',
    rows: [row({ name: '수면 시간 (10세 이상)', en: 'Sleep hours (age 10+)', sim: m.mean, lo: m.ci95?.[0], hi: m.ci95?.[1], target: t.mean, unit: 'hours', type: 'emergent', src: '2024 Time Use Survey' })] });
}

// 6. Data coverage of the 3D world (Seoul chunks)
const M = JSON.parse(read('public/chunks/manifest.json'));
let nb = 0, est = 0, kind3 = 0, nr = 0;
for (const c of Object.values(M.chunks)) {
  const b = fs.readFileSync('public/chunks/' + c.file), d = decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
  nb += d.buildings.length; nr += d.roads.length;
  for (const x of d.buildings) { if (x.hEst) est++; if (x.k === 3) kind3++; }
}
const S = M.stats || {}, H = M.heightMeta || {};
const coverage = {
  buildings: nb, roads: nr, heightEstimated: est, heightSurveyedShare: r4(1 - est / nb), kindDefaultOrCommercial: kind3,
  sourceBuildings: { vworld: S.vworldBuildings ?? null, overtureGapFill: S.overtureGapFillBuildings ?? null, droppedConflicts: S.droppedConflicts ?? null },
  heightSources: H.counts || null, chunksGenerated: M.generated || '', heightUpdated: H.updatedAt || '',
};

const limits = [
  ['건물 하나하나의 원천 ID는 청크에 없습니다. 바닥 모양은 V-World 또는 Overture 둘 중 하나라는 것까지만 압니다.', 'Chunks keep no per building source id; a footprint is known to be V-World or Overture gap fill, not which.'],
  ['도로 폭은 도로 등급별 기본값이며 실측 차로 수가 아닙니다.', 'Road widths are class defaults, not surveyed lane counts.'],
  ['실시간 교통, 지하철 도착 정보는 인증키가 필요한 API라 아직 연결하지 않았습니다.', 'Live traffic and subway arrivals need keyed APIs and are not connected yet.'],
  ['날씨와 대기질은 Open-Meteo 모형값이며 기상청, 에어코리아 측정소 값이 아닙니다.', 'Weather and air quality are Open-Meteo model values, not KMA or AirKorea station readings.'],
  ['경제, 시정, 사회문제 실험실의 정책 결과는 비교용 모형 추정치이며 검증된 예측이 아닙니다.', 'Policy outcomes in the economy, governance and social labs are model estimates for comparison, not validated forecasts.'],
];

const out = JSON.stringify({ version: 1, generator: 'scripts/build-twin-validation.mjs', groups, coverage, limits }, null, 1) + '\n';
if (process.argv.includes('--check')) {
  const cur = fs.existsSync(OUT) ? read(OUT) : '';
  if (cur !== out) { console.error(OUT + ' is stale: run node scripts/build-twin-validation.mjs'); process.exit(1); }
  console.log('twin validation up to date');
} else {
  fs.mkdirSync('public/data/twin', { recursive: true });
  fs.writeFileSync(OUT, out);
  console.log('wrote', OUT, groups.map(g => g.id + ':' + g.rows.length).join(' '), 'buildings', nb, 'estimated', est);
}
