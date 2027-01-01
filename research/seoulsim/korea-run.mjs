#!/usr/bin/env node
// SeoulSim national population runner: 17 provinces, 2025 to 2052, scenarios, validation against the official
// 2022 based provincial projection.
//
//   node research/seoulsim/korea-run.mjs                               (400k agents, seeds 1,2, all scenarios)
//   node research/seoulsim/korea-run.mjs --agents 100000 --seeds 1 --years 10 --out out/korea-small
//   npm run sim:korea                                                  (also rewrites docs/research/KOREA-DEMOGRAPHY.md
//                                                                       and public/data/korea-demography.json)
import { pathToFileURL } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';
import { ROOT } from './engine.mjs';
import { runKorea, loadKoreaTargets, KOREA_VERSION } from './korea.mjs';
import { loadDemographyTargets } from './demography.mjs';

export function parseArgs(argv) {
  const a = { agents: 400000, seeds: [1, 2], years: 28, out: 'out/korea', publish: false, quiet: false, only: null };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i], v = argv[i + 1];
    if (k === '--agents') a.agents = +v, i++;
    else if (k === '--seeds') a.seeds = v.split(',').map(Number), i++;
    else if (k === '--years') a.years = +v, i++;
    else if (k === '--out') a.out = v, i++;
    else if (k === '--only') a.only = v.split(','), i++;
    else if (k === '--publish') a.publish = true;
    else if (k === '--quiet') a.quiet = true;
  }
  return a;
}

export const KOREA_SCENARIOS = {
  baseline: { label: '기준: 2024년 비율 유지, 국제 이동 없음', en: 'Baseline: 2024 rates held, no international migration', scenario: {} },
  official: { label: '공식 가정: 출산율 2052 추계값으로, 사망률 해마다 1% 개선, 외국인 순유입 연 9.6만', en: 'Official assumptions: TFR to the projection, mortality -1%/yr, net immigration 96k/yr', scenario: { official: true, international: 96000 } },
  officialNoImm: { label: '공식 가정, 국제 이동 없음', en: 'Official assumptions without international migration', scenario: { official: true } },
  closed: { label: '시도간 이동 없음 (공식 가정)', en: 'No moves between provinces (official assumptions)', scenario: { official: true, international: 96000, noMigration: true } },
};

const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const r4 = v => Math.round(v * 1e4) / 1e4;
const mean = xs => xs.reduce((a, b) => a + b, 0) / xs.length;
// average a list of equally shaped objects (numbers averaged, integers kept integer when all inputs are integers)
function avg(list) {
  const x = list[0];
  if (typeof x === 'number') { const m = mean(list); return list.every(Number.isInteger) ? Math.round(m) : r4(m); }
  if (Array.isArray(x)) return x.map((_, i) => avg(list.map(l => l[i])));
  if (x && typeof x === 'object') return Object.fromEntries(Object.keys(x).map(k => [k, avg(list.map(l => l[k]))]));
  return x;
}

export function validate(base, off, kt) {
  const rows = [], add = (name, sim, target, unit, kind, note) => rows.push({ name, sim: r4(sim), target, unit, kind, note });
  const y0 = base.years[0], PN = kt.provinces.length, P = kt.projection2022;
  const sumB = kt.births2024.births.reduce((a, b) => a + b, 0), sumD = kt.deaths2024.deaths.reduce((a, b) => a + b, 0);
  add('전국 출생아 (첫 해)', y0.births, sumB, 'per year', 'emergent', 'province TFR fitted, count follows from the age shape');
  add('전국 사망자 (첫 해)', y0.deaths, sumD, 'per year', 'emergent', 'band rates fitted to 2024 national rates, province ratio from age standardized rates');
  add('전국 합계출산율 (첫 해)', y0.tfr, kt.births2024.nationalTfr, '', 'calibrated', 'province TFR 2024');
  add('혼인 건수 (첫 해)', y0.marriages, kt.marriage.marriages, 'per year', 'calibrated', '2024');
  add('이혼 건수 (첫 해)', y0.divorces, kt.marriage.divorces, 'per year', 'calibrated', '2024');
  add('시도간 이동자 (첫 해)', y0.betweenProvinceMovers, Math.round(kt.migration2024.annualMovers * kt.migration2024.betweenProvinceShare), 'persons', 'calibrated', '2024 movers x 34.6%');
  add('서울 전출 중 경기행 비율', base.od[0][8], kt.migration2024.seoulToGyeonggiShare, 'share', 'measured', 'measured 2024 matrix used as input');
  const sn = (lo, hi) => y0.prov[0].netByAge.slice(lo, hi).reduce((a, b) => a + b, 0), mn = (lo, hi) => kt.migration2024.byAge.in[0].slice(lo, hi).reduce((a, b) => a + b, 0) - kt.migration2024.byAge.out[0].slice(lo, hi).reduce((a, b) => a + b, 0);
  add('서울 20대 시도간 순이동 (첫 해)', sn(4, 6), mn(4, 6), 'persons', 'emergent', 'households move with the head age band; 2024 measured');
  add('서울 30대 시도간 순이동 (첫 해)', sn(6, 8), mn(6, 8), 'persons', 'emergent', '2024 measured');
  add('서울 시도간 순이동 (첫 해)', y0.prov[0].net, mn(0, 17), 'persons', 'calibrated', 'out movers per province and inflow weights fitted');
  add('1인 가구 비율 (첫 해)', y0.onePersonShare, kt.households.onePersonShare2024, 'share', 'emergent', 'start state built from couple and co-residence prevalence');
  // province errors in the first year
  const err = (k, t) => mean(y0.prov.map((p, i) => Math.abs(p[k] / t[i] - 1)));
  add('시도별 출생아 평균 오차 (첫 해)', err('births', kt.births2024.births), 0, 'share', 'emergent', 'mean absolute relative error over 17 provinces');
  add('시도별 사망자 평균 오차 (첫 해)', err('deaths', kt.deaths2024.deaths), 0, 'share', 'emergent', 'mean absolute relative error over 17 provinces');
  // 2052 against the projection (official assumptions scenario)
  const L = off.years.find(y => y.year === 2052) || off.years[off.years.length - 1];
  add(`전국 인구 ${L.year}`, L.pop, P.national[3] * 1000, 'persons', 'projection', 'official medium projection (2022 based)');
  add(`전국 65세 이상 비율 ${L.year}`, L.share65, P.national65_2052 / 100, 'share', 'projection', 'official medium projection');
  add(`전국 중위연령 ${L.year}`, L.medianAge, P.nationalMedian2052, 'years', 'projection', 'official medium projection');
  add(`시도 인구 평균 오차 ${L.year}`, mean(L.prov.map((p, i) => Math.abs(p.pop / (P.pop[i][3] * 1000) - 1))), 0, 'share', 'projection', 'mean absolute relative error over 17 provinces');
  add(`시도 65세 이상 비율 평균 오차 ${L.year}`, mean(L.prov.map((p, i) => Math.abs(p.share65 - P.share65_2052[i] / 100))), 0, 'points', 'projection', 'mean absolute difference');
  return rows;
}

const fmt = n => Math.round(n).toLocaleString('en-US');
function report(res, rows, kt, a, man) {
  const P = kt.projection2022, off = res.official, base = res.baseline, L = off.years.find(y => y.year === 2052) || off.years.at(-1);
  const t = [];
  t.push('# Korea population dynamics (17 provinces)', '');
  t.push(`Generated by \`npm run sim:korea\` (research/seoulsim/korea-run.mjs, model ${KOREA_VERSION}). ${a.agents.toLocaleString('en-US')} agents, seeds ${a.seeds.join(', ')}, ${base.years[0].year} to ${base.years.at(-1).year}; one agent stands for about ${Math.round(base.scale)} residents. Inputs: research/seoulsim/data/korea-targets.json (sources inside), life table and household rules shared with the Seoul model (DEMOGRAPHY.md). Every rate is fitted in the first year and then frozen, so the long run is emergent. Estimated inputs are flagged \`measured: false\` in the targets file.`, '');
  t.push('## Validation', '', '| check | model | target | unit | kind | note |', '|---|---:|---:|---|---|---|');
  for (const r of rows) t.push(`| ${r.name} | ${Math.abs(r.sim) > 1000 ? fmt(r.sim) : r.sim} | ${Math.abs(r.target) > 1000 ? fmt(r.target) : r.target} | ${r.unit} | ${r.kind} | ${r.note} |`);
  t.push('', 'kind: calibrated = fitted in the first year; measured = input data shown for reference; emergent = not fitted; projection = compared with Statistics Korea\'s 2022 based provincial projection (medium) under the official assumptions scenario.', '');
  t.push('## Scenarios, national', '', '| scenario | pop 2025 | pop 2052 | 65+ 2052 | births 2052 | deaths 2052 |', '|---|---:|---:|---:|---:|---:|');
  for (const [k, s] of Object.entries(KOREA_SCENARIOS)) if (res[k]) { const y = res[k].years, e = y.find(v => v.year === 2052) || y.at(-1); t.push(`| ${s.en} | ${fmt(y[0].pop)} | ${fmt(e.pop)} | ${(e.share65 * 100).toFixed(1)}% | ${fmt(e.births)} | ${fmt(e.deaths)} |`); }
  t.push('', `Official projection 2052: ${fmt(P.national[3] * 1000)}, 65+ ${P.national65_2052}%.`, '');
  t.push(`## Provinces in ${L.year} (official assumptions)`, '', '| province | model pop | projection | diff | model 65+ | projection 65+ | first year births (model / 2024) | first year deaths (model / 2024) |', '|---|---:|---:|---:|---:|---:|---:|---:|');
  L.prov.forEach((p, i) => { const y0 = base.years[0].prov[i]; t.push(`| ${kt.provincesEn[i]} | ${fmt(p.pop)} | ${fmt(P.pop[i][3] * 1000)} | ${((p.pop / (P.pop[i][3] * 1000) - 1) * 100).toFixed(1)}% | ${(p.share65 * 100).toFixed(1)}% | ${P.share65_2052[i]}% | ${fmt(y0.births)} / ${fmt(kt.births2024.births[i])} | ${fmt(y0.deaths)} / ${fmt(kt.deaths2024.deaths[i])} |`); });
  t.push('', '## Known gaps', '',
    '- Migration rates and destinations are those of 2024 held constant. Sejong grows less than projected because its 2024 inflow was far below the inflows the 2022 based projection assumed; rural provinces still age somewhat less than projected.',
    '- Households move as a unit with the head\'s age band, so movers by age are matched only approximately (the destination weights are fitted to each province\'s total inflow, not to inflow by age). The age by origin by destination table is not used.',
    '- International migration is a flat 96k a year of foreign arrivals settling by population share, with no Korean emigration and no return flows.',
    '- Births are partly noise at this scale for small provinces (Sejong, Jeju): one agent stands for a few hundred residents.', '');
  t.push('## Reproduce', '', '```', 'npm run sim:korea', '```', '', `Inputs SHA-256: ${man.inputsSha.slice(0, 16)}, commit ${man.commit}.`, '');
  return t.join('\n');
}

export function gameData(res, rows, kt) {
  const pick = s => ({
    years: s.years.map(y => y.year),
    pop: s.years.map(y => y.pop), births: s.years.map(y => y.births), deaths: s.years.map(y => y.deaths), share65: s.years.map(y => y.share65), medianAge: s.years.map(y => y.medianAge), tfr: s.years.map(y => y.tfr), movers: s.years.map(y => y.betweenProvinceMovers),
    prov: kt.provinces.map((_, i) => ({ pop: s.years.map(y => y.prov[i].pop), share65: s.years.map(y => y.prov[i].share65), net: s.years.map(y => y.prov[i].net), medianAge: s.years.map(y => y.prov[i].medianAge) })),
  });
  const P = kt.projection2022;
  return {
    schema: 'koop.korea-demography.v1', version: KOREA_VERSION, estimated: true,
    note: 'Model output of research/seoulsim/korea.mjs (agent based, rates fitted to 2024 statistics then frozen). Not an official projection.',
    provinces: kt.provinces, centroids: kt.centroids.latlon,
    scenarios: Object.fromEntries(Object.entries(KOREA_SCENARIOS).filter(([k]) => res[k]).map(([k, v]) => [k, { label: v.label, ...pick(res[k]) }])),
    pyramid: Object.fromEntries(['baseline', 'official'].filter(k => res[k]).map(k => [k, res[k].years.map(y => y.pyramid)])),
    od: res.baseline.od,
    official: { years: P.years, national: P.national.map(v => v * 1000), pop: P.pop.map(r => r.map(v => v * 1000)), share65_2052: P.share65_2052, national65_2052: P.national65_2052 },
    measured2024: { births: kt.births2024.births, deaths: kt.deaths2024.deaths, tfr: kt.births2024.tfr },
    validation: rows,
    sources: ['통계청 2024 출생통계, 사망원인통계, 국내인구이동통계 (2025)', '통계청 장래인구추계 시도편 2022~2052 (2024-05-28)', '행정안전부 주민등록 평균연령 (2026-11)', '통계청 2024 생명표'],
  };
}

export async function main(a) {
  const kt = loadKoreaTargets(), tg = loadDemographyTargets(), out = path.resolve(ROOT, a.out);
  fs.mkdirSync(out, { recursive: true });
  const res = {};
  for (const [k, s] of Object.entries(KOREA_SCENARIOS)) {
    if (a.only && !a.only.includes(k)) continue;
    const runs = a.seeds.map(seed => { const r = runKorea({ seed, agents: a.agents, years: a.years, scenario: s.scenario }, kt, tg); if (!a.quiet) console.log(`[korea] ${k} seed ${seed}: ${r.ms} ms, ${r.years.at(-1).year} pop ${fmt(r.years.at(-1).pop)}`); return r; });
    res[k] = { ...avg(runs.map(({ years, scale, od }) => ({ years, scale, od }))), rates: runs[0].rates };
  }
  const rows = validate(res.baseline, res.official || res.baseline, kt);
  const inputs = fs.readFileSync(path.join(ROOT, 'research/seoulsim/data/korea-targets.json'));
  let commit = 'unknown'; try { commit = execSync('git rev-parse --short HEAD', { cwd: ROOT }).toString().trim(); } catch {}
  const man = { version: KOREA_VERSION, agents: a.agents, seeds: a.seeds, years: a.years, inputsSha: sha(inputs), commit, rates: res.baseline.rates };
  const rep = report(res, rows, kt, a, man), game = gameData(res, rows, kt);
  fs.writeFileSync(path.join(out, 'manifest.json'), JSON.stringify(man, null, 1));
  fs.writeFileSync(path.join(out, 'results.json'), JSON.stringify(res));
  fs.writeFileSync(path.join(out, 'REPORT.md'), rep);
  if (a.publish) {
    fs.writeFileSync(path.join(ROOT, 'docs/research/KOREA-DEMOGRAPHY.md'), rep);
    fs.writeFileSync(path.join(ROOT, 'public/data/korea-demography.json'), JSON.stringify(game));
  }
  if (!a.quiet) { for (const r of rows) console.log(`  ${r.name}: ${r.sim} vs ${r.target} (${r.kind})`); }
  return { res, rows, game };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main(parseArgs(process.argv.slice(2)));
