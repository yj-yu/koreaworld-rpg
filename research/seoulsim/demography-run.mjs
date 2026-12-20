#!/usr/bin/env node
// SeoulSim population dynamics runner: long run projections with validation.
//
//   node research/seoulsim/demography-run.mjs                       (200k agents, seeds 1,2,3, 2025 to 2051, scenarios)
//   node research/seoulsim/demography-run.mjs --agents 50000 --seeds 1 --years 10 --out out/demo-small --no-scenarios
//   npm run sim:demography                                          (also rewrites docs/research/DEMOGRAPHY.md and
//                                                                    public/data/demography.json for the game)
//
// Outputs in --out: manifest.json (inputs SHA-256, parameters, git commit), baseline-<seed>.json, scenarios.json,
// validation.json, REPORT.md. With --publish: docs/research/DEMOGRAPHY.md and public/data/demography.json.
import { pathToFileURL } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';
import { ROOT, loadInputs, world } from './engine.mjs';
import { runDemography, loadDemographyTargets, stripState, DEMOGRAPHY_VERSION } from './demography.mjs';

export function parseArgs(argv) {
  const a = { agents: 200000, seeds: [1, 2, 3], years: 27, out: 'out/demography', scenarios: true, publish: false, quiet: false };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i], v = argv[i + 1];
    if (k === '--agents') a.agents = +v, i++;
    else if (k === '--seeds') a.seeds = v.split(',').map(Number), i++;
    else if (k === '--years') a.years = +v, i++;
    else if (k === '--out') a.out = v, i++;
    else if (k === '--no-scenarios') a.scenarios = false;
    else if (k === '--publish') a.publish = true;
    else if (k === '--quiet') a.quiet = true;
  }
  return a;
}

// Scenarios: each changes one lever and keeps every calibrated rate of the baseline.
export const SCENARIOS = {
  baseline: { label: '기준: 2024년 비율 유지', en: 'Baseline: 2024 rates held', scenario: {} },
  recovery: { label: '출산 회복: 2030년까지 결혼 출산율 40% 상승', en: 'Fertility recovery: marital fertility +40% by 2030', scenario: { fertility: y => 1 + 0.4 * Math.min(1, Math.max(0, (y - 2025) / 5)) } },
  exodus: { label: '탈서울 가속: 서울 밖 이사 25% 증가', en: 'Faster exodus: moves out of Seoul +25%', scenario: { outMigration: 1.25 } },
  closed: { label: '이동 없음: 출생과 사망만', en: 'Closed: births and deaths only', scenario: { closed: true } },
};

const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const r4 = v => Math.round(v * 1e4) / 1e4;
const mean = xs => xs.reduce((a, b) => a + b, 0) / xs.length;
const sd = xs => { const m = mean(xs); return xs.length < 2 ? 0 : Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / (xs.length - 1)); };

export function validate(runs, tg, inputs) {
  const y0 = runs.map(r => r.years[0]), last = runs.map(r => r.years[r.years.length - 1]), v = tg.validation, rows = [];
  const add = (name, sim, target, unit, kind, note) => rows.push({ name, sim: r4(sim), target, unit, kind, note });
  const hh = inputs.targets.households, base = tg.base;
  add('합계출산율 (첫 해)', mean(y0.map(y => y.tfr)), tg.fertility.seoulTfr, '', 'calibrated', 'Seoul 2024 TFR');
  add('조사망률 (첫 해)', mean(y0.map(y => y.cdr)), tg.mortality.seoulCdr, 'per 1,000', 'calibrated', 'Seoul 2024 crude death rate');
  add('혼인 건수 (첫 해)', mean(y0.map(y => y.marriages)), tg.marriage.seoulMarriages, 'per year', 'calibrated', '19.1% of 2024 marriages');
  add('조이혼율 (첫 해)', mean(y0.map(y => y.cdivr)), tg.marriage.crudeDivorce, 'per 1,000', 'calibrated', 'national 2024');
  add('인구이동률 (첫 해)', mean(y0.map(y => y.mobility)), tg.migration.mobility, 'share', 'calibrated', 'national 2024');
  add('순이동 (첫 해)', mean(y0.map(y => y.netMigration)), tg.migration.seoulNet, 'persons', 'calibrated', 'Seoul 2024');
  add('남자 평균 초혼연령', mean(y0.map(y => y.meanFirstMarriageAge[0])), tg.marriage.meanFirstMarriageAge.male, 'years', 'emergent', 'Seoul 2024, not fitted');
  add('여자 평균 초혼연령', mean(y0.map(y => y.meanFirstMarriageAge[1])), tg.marriage.meanFirstMarriageAge.female, 'years', 'emergent', 'Seoul 2024, not fitted');
  add('1인 가구 비율 (첫 해)', mean(y0.map(y => y.onePersonShare)), r4(hh.counts[0] / hh.total), 'share', 'emergent', 'census 2025 Seoul, start state drift after one year');
  add('평균 가구원수 (첫 해)', mean(y0.map(y => y.meanHhSize)), r4(hh.generalHouseholdMembers / hh.total), 'persons', 'emergent', 'census 2025 Seoul');
  add('남자 기대수명 (생명표 적합)', runs[0].lifeTable[0].fit.e0, tg.mortality.e0.male, 'years', 'fitted', '2024 life table');
  add('여자 기대수명 (생명표 적합)', runs[0].lifeTable[1].fit.e0, tg.mortality.e0.female, 'years', 'fitted', '2024 life table');
  const yrs = runs[0].years.length, annual = runs.map(r => Math.pow(r.years[yrs - 1].pop / base.residents, 1 / yrs) - 1);
  const offAnnual = Math.pow(v.officialProjection.pop2052 / v.officialProjection.pop2022, 1 / 30) - 1;
  add('연평균 인구 변화율 (장기)', mean(annual), r4(offAnnual), 'per year', 'emergent', 'official 2022 based projection, Seoul 2022 to 2052');
  const peak = runs.map(r => r.years.reduce((b, y) => y.households > b.households ? y : b, r.years[0]).year);
  add('가구 수 정점 연도', mean(peak), v.householdPeak.seoulPeakYear, 'year', 'emergent', 'official 2022 based household projection');
  add('1인 가구 비율 (마지막 해)', mean(last.map(y => y.onePersonShare)), v.onePersonShare2052.national, 'share', 'emergent', 'official projection 2052, national (Seoul similar)');
  return rows;
}

function report(a, runs, rows, scen, tg, man) {
  const L = [], f = (x, d = 0) => typeof x === 'number' ? x.toLocaleString('en-US', { maximumFractionDigits: d }) : x;
  const Y = runs[0].years, idx = [0, 5, 10, 15, 20, Y.length - 1].filter(i => i < Y.length);
  L.push('# SeoulSim population dynamics: results', '');
  L.push(`Generated by \`npm run sim:demography\` (research/seoulsim/demography-run.mjs, model ${DEMOGRAPHY_VERSION}). ${f(a.agents)} resident agents (${f(runs[0].scale, 1)} persons each), seeds ${a.seeds.join(', ')}, ${Y[0].year} to ${Y.at(-1).year}. Git ${man.git}. Model description: docs/research/SEOULSIM-ODD.md (section 7.7), inputs and sources: research/seoulsim/data/demography-targets.json.`, '');
  L.push('Calibration rule: every rate marked calibrated is fitted in the first simulated year only and then held fixed, so the long run path (population, aging, households, districts) is an output of the model. Rows marked emergent were not fitted at all.', '');
  L.push('## Validation', '', '| Indicator | Simulated (mean over seeds) | Target | Unit | Type | Target source |', '|---|---:|---:|---|---|---|');
  for (const r of rows) L.push(`| ${r.name} | ${f(r.sim, 4)} | ${f(r.target, 4)} | ${r.unit} | ${r.kind} | ${r.note} |`);
  L.push('', '## Baseline path (seed ' + a.seeds[0] + ')', '', '| Year | Population | Births | Deaths | Marriages | Net migration | TFR | 65+ | Mean age | Households | One person |', '|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
  for (const i of idx) { const y = Y[i]; L.push(`| ${y.year} | ${f(y.pop)} | ${f(y.births)} | ${f(y.deaths)} | ${f(y.marriages)} | ${f(y.netMigration)} | ${y.tfr.toFixed(2)} | ${(y.share65 * 100).toFixed(1)}% | ${y.meanAge.toFixed(1)} | ${f(y.households)} | ${(y.onePersonShare * 100).toFixed(1)}% |`); }
  const sdPop = sd(runs.map(r => r.years.at(-1).pop)), mPop = mean(runs.map(r => r.years.at(-1).pop));
  L.push('', `Seed spread of the final population: mean ${f(mPop)}, standard deviation ${f(sdPop)} (${(sdPop / mPop * 100).toFixed(2)}%).`, '');
  if (scen) {
    L.push('## Scenarios (seed ' + a.seeds[0] + ')', '', '| Scenario | Population ' + Y.at(-1).year + ' | Change from 2025 start | TFR last year | 65+ last year | Births last year |', '|---|---:|---:|---:|---:|---:|');
    for (const [k, s] of Object.entries(scen)) { const y = s.years.at(-1); L.push(`| ${SCENARIOS[k].en} | ${f(y.pop)} | ${((y.pop / tg.base.residents - 1) * 100).toFixed(1)}% | ${y.tfr.toFixed(2)} | ${(y.share65 * 100).toFixed(1)}% | ${f(y.births)} |`); }
    L.push('');
  }
  const G = runs[0].gu, y0 = Y[0].gu, yl = Y.at(-1).gu, ord = G.map((n, g) => g).sort((p, q) => yl[q].pop / y0[q].pop - yl[p].pop / y0[p].pop);
  L.push('## Districts (seed ' + a.seeds[0] + ')', '', '| District | Population ' + Y[0].year + ' | Population ' + Y.at(-1).year + ' | Change | 65+ ' + Y.at(-1).year + ' |', '|---|---:|---:|---:|---:|');
  for (const g of ord) L.push(`| ${G[g]} | ${f(y0[g].pop)} | ${f(yl[g].pop)} | ${((yl[g].pop / y0[g].pop - 1) * 100).toFixed(1)}% | ${(yl[g].share65 * 100).toFixed(1)}% |`);
  L.push('', '## Reading the results', '');
  const one = rows.find(r => r.name.startsWith('1인 가구 비율 (마지막'));
  L.push('- Aging and decline are emergent: with 2024 rates held, deaths overtake births in the first year and the gap widens as the large 1955 to 1974 birth cohorts reach their eighties. The yearly decline is close to the official projection although no rate was fitted to it.');
  L.push('- Births fall even at a constant TFR because the cohorts born after 2002 (fewer than half the size of the early 1990s cohorts) enter their thirties. The fertility recovery scenario slows the decline but does not reverse it within 25 years.');
  L.push(`- One person households grow faster than in the official projection (${(one.sim * 100).toFixed(1)}% vs about ${(one.target * 100).toFixed(1)}% nationally in 2052). The model sends young single in migrants into Seoul and families with children out, which is the observed Seoul pattern, but has no rule for older singles moving in with relatives or into care; that is the main known gap.`);
  L.push('- Known limits: no international migration, no housing supply constraint (destinations follow residential capacity), no cause of death or health state, marriage only between residents of Seoul (in migrant couples arrive married), employment follows the age profile of the employment shape rather than an economic model.');
  return L.join('\n') + '\n';
}

// Compact data for the in-game population app (public/data/demography.json).
export function gameData(runs, scen, rows, tg) {
  const Y = runs[0].years, n = Y.length, S = runs.length, avg = k => Y.map((_, i) => r4(mean(runs.map(r => r.years[i][k]))));
  const ser = ['pop', 'births', 'deaths', 'marriages', 'divorces', 'inMigrants', 'outMigrants', 'netMigration', 'households', 'onePersonShare', 'share65', 'share0to14', 'meanAge', 'tfr', 'employment15to64', 'cbr', 'cdr', 'oldAgeDependency', 'interGuMoves', 'movesWithinSeoul', 'leftParentalHome', 'studentsAndChildren', 'meanHhSize', 'marriedShare15plus'];
  const seoul = Object.fromEntries(ser.map(k => [k, avg(k).map(v => Math.abs(v) >= 100 ? Math.round(v) : v)]));
  const guK = ['pop', 'share65', 'share0to14', 'households', 'births', 'deaths', 'netMove'];
  const gu = Object.fromEntries(guK.map(k => [k, Y.map((_, i) => runs[0].gu.map((_, g) => { const v = mean(runs.map(r => r.years[i].gu[g][k])); return Math.abs(v) >= 100 ? Math.round(v) : r4(v); }))]));
  const pyramid = Y.map((_, i) => [0, 1].map(s => Array.from({ length: 21 }, (_, b) => Math.round(mean(runs.map(r => r.years[i].pyramid[s ? 'female' : 'male'][b]))))));
  const sc = Object.fromEntries(Object.entries(scen || {}).map(([k, s]) => [k, { label: SCENARIOS[k].label, pop: s.years.map(y => y.pop), births: s.years.map(y => y.births), deaths: s.years.map(y => y.deaths), tfr: s.years.map(y => y.tfr), share65: s.years.map(y => y.share65), households: s.years.map(y => y.households) }]));
  // richest life stories first (most kinds of events), then by id so the order is stable
  const kinds = s => new Set(s.ev.map(e => e[1])).size;
  const stories = runs[0].stories.filter(s => s.ev.length >= 3).sort((a, b) => kinds(b) - kinds(a) || a.id - b.id).slice(0, 80).map(s => [s.sex, s.age0, s.gu0, s.ms0, s.ev]);
  return {
    schema: 'koop.demography.v1', version: DEMOGRAPHY_VERSION, estimated: true,
    note: '서울 인구 동태 시뮬레이션 결과 (research/seoulsim/demography.mjs). 2024년 통계로 첫 해만 보정하고 이후는 모형이 만든 추정치입니다. 실제 통계나 공식 추계가 아닙니다.',
    sources: ['통계청 2024 출생통계, 사망원인통계, 생명표', '통계청 2024 혼인이혼통계, 국내인구이동통계', '통계청 2025 인구주택총조사(등록센서스) 가구', '서울 열린데이터광장 생활인구 OA-15439 (2025)', '통계청 2022년 기준 장래인구추계, 장래가구추계 (검증용)'],
    base: tg.base.year, years: Y.map(y => y.year), seeds: S, agents: runs[0].agents, scale: runs[0].scale,
    seoul, gu: { names: runs[0].gu, ...gu }, pyramid, scenarios: sc, stories,
    validation: rows.map(r => [r.name, r.sim, r.target, r.kind]),
  };
}

export async function main(a) {
  const t0 = Date.now(), inputs = loadInputs(), tg = loadDemographyTargets(), W = world(inputs), out = path.resolve(ROOT, a.out);
  fs.mkdirSync(out, { recursive: true });
  const runs = [];
  for (const seed of a.seeds) {
    const D = stripState(runDemography({ seed, agents: a.agents, years: a.years, W }, inputs, tg)); runs.push(D);
    fs.writeFileSync(path.join(out, `baseline-${seed}.json`), JSON.stringify(D));
    if (!a.quiet) console.log(`[demography] seed ${seed}: ${D.ms} ms, ${D.years.at(-1).year} population ${D.years.at(-1).pop.toLocaleString()}`);
  }
  let scen = null;
  if (a.scenarios) {
    scen = {};
    for (const [k, s] of Object.entries(SCENARIOS)) {
      scen[k] = k === 'baseline' ? runs[0] : stripState(runDemography({ seed: a.seeds[0], agents: a.agents, years: a.years, W, scenario: s.scenario }, inputs, tg));
      if (!a.quiet && k !== 'baseline') console.log(`[demography] scenario ${k}: ${scen[k].years.at(-1).pop.toLocaleString()}`);
    }
    fs.writeFileSync(path.join(out, 'scenarios.json'), JSON.stringify(Object.fromEntries(Object.entries(scen).map(([k, v]) => [k, v.years.map(({ gu, pyramid, ...y }) => y)]))));
  }
  const rows = validate(runs, tg, inputs);
  fs.writeFileSync(path.join(out, 'validation.json'), JSON.stringify(rows, null, 1));
  let git = 'unknown'; try { git = execSync('git rev-parse --short HEAD', { cwd: ROOT }).toString().trim(); } catch {}
  const tgRaw = fs.readFileSync(path.join(ROOT, 'research/seoulsim/data/demography-targets.json'));
  const man = { model: DEMOGRAPHY_VERSION, git, args: a, inputs: { ...inputs.sha, 'research/seoulsim/data/demography-targets.json': sha(tgRaw) }, ms: Date.now() - t0 };
  const rep = report(a, runs, rows, scen, tg, man), game = gameData(runs, scen, rows, tg);
  man.reportSha256 = sha(rep); man.gameSha256 = sha(JSON.stringify(game));
  fs.writeFileSync(path.join(out, 'manifest.json'), JSON.stringify(man, null, 1));
  fs.writeFileSync(path.join(out, 'REPORT.md'), rep);
  if (a.publish) {
    fs.writeFileSync(path.join(ROOT, 'docs/research/DEMOGRAPHY.md'), rep + '\n## References\n\nLiterature and official sources for this layer: [REFERENCES.md](REFERENCES.md). Audit of 2026-12-11: [AUDIT-2026-12.md](AUDIT-2026-12.md).\n');
    fs.writeFileSync(path.join(ROOT, 'public/data/demography.json'), JSON.stringify(game));
  }
  if (!a.quiet) console.log(`[demography] done in ${((Date.now() - t0) / 1e3).toFixed(1)} s -> ${path.relative(ROOT, out)}`);
  return { runs, scen, rows, man, game, report: rep };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main(parseArgs(process.argv.slice(2)));
