#!/usr/bin/env node
// 도시 맥박(city pulse) 굽기: 연구용 시민 시뮬레이션(research/seoulsim)을 작게 돌려 게임 뉴스,이벤트 층이 읽을 요약을 만든다.
//   node scripts/bake-city-pulse.mjs           -> public/data/news/pulse.json
//   node scripts/bake-city-pulse.mjs --check   -> 다시 돌려 같은 결과인지만 본다 (결정적)
// 들어가는 것: 자치구별 시간대 체류 인구(평일,주말, 시뮬레이션), 관측 생활인구(OA-15439 평균, 비교용),
// 평일 자치구 간 이동 상위 쌍(시뮬레이션 OD), 출발 시각 분포. 모두 시뮬레이션 추정치이며 est: true로 표시한다.
import fs from 'node:fs';
import path from 'node:path';
import { run, loadInputs, ENGINE_VERSION, ROOT } from '../research/seoulsim/engine.mjs';

const OUT = path.join(ROOT, 'public/data/news/pulse.json');
const check = process.argv.includes('--check');
const AGENTS = 30000, DAYS = 7, SEED = 1;

const inputs = loadInputs();
const t0 = Date.now();
const { W, S, P, M } = run({ agents: AGENTS, days: DAYS, seed: SEED, quiet: true }, inputs);
const G = W.G, lp = inputs.living;

// 자치구 중심: 그 구에 속한 500 m 칸의 주거 가중 평균
const gx = new Float64Array(G), gz = new Float64Array(G), gw = new Float64Array(G);
for (let i = 0; i < W.C; i++) { const g = W.gu[i]; if (g < 0) continue; const w = W.cap.res[i] + W.cap.jobs[i] + 1; gx[g] += W.lat[i] * w; gz[g] += W.lon[i] * w; gw[g] += w; }
const r5 = v => Math.round(v * 1e5) / 1e5, k1 = v => Math.round(v / 100) / 10; // 천 명 단위, 소수 한 자리
const gus = W.guName.map((n, g) => {
  const wd = Array.from(S.presence.wd[g], v => k1(v / Math.max(1, S.dayCount.wd)));
  const we = Array.from(S.presence.we[g], v => k1(v / Math.max(1, S.dayCount.we)));
  const ow = lp.tot[lp.gus[g]].wd.map(k1), oe = lp.tot[lp.gus[g]].we.map(k1);
  return { n, c: lp.gus[g], la: r5(gx[g] / gw[g]), lo: r5(gz[g] / gw[g]), wd, we, ow, oe };
});
// 평일 자치구 간 이동 상위 40쌍 (같은 구 안 이동 제외), 하루 평균 사람 수
const od = M.mobility.weekdayOdPersons, pairs = [];
for (let a = 0; a < G; a++) for (let b = 0; b < G; b++) if (a !== b && od[a][b] > 0) pairs.push([a, b, od[a][b]]);
pairs.sort((x, y) => y[2] - x[2] || x[0] - y[0] || x[1] - y[1]);
const dep = M.mobility.departureHourHistogram, dm = Math.max(...dep);
const pulse = {
  source: 'research/seoulsim (SeoulSim ' + ENGINE_VERSION + '), ' + AGENTS + ' agents, ' + DAYS + ' days, seed ' + SEED + '; observed: ' + lp.source,
  est: true,
  agents: AGENTS, days: DAYS, seed: SEED, personsPerAgent: Math.round(P.scale * 10) / 10,
  unit: '1000 persons',
  fit: { holdoutPearson: M.presence.holdout?.pearson ?? null, weekdayShapeMedian: M.presence.hourlyShapeMedianWeekday, weekendShapeMedian: M.presence.hourlyShapeMedianWeekend },
  dep: dep.map(v => Math.round(v / dm * 1000) / 1000),
  od: pairs.slice(0, 40).map(([a, b, n]) => [a, b, n]),
  gus,
};
const text = JSON.stringify(pulse) + '\n';
if (check) {
  const old = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
  if (old !== text) { console.error('[pulse] differs from committed file, rerun without --check'); process.exit(1); }
  console.log('[pulse] ok, unchanged');
} else {
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, text);
  console.log('[pulse] wrote', path.relative(ROOT, OUT), text.length, 'bytes in', Date.now() - t0, 'ms');
}
