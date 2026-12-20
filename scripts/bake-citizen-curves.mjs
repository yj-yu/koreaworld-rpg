#!/usr/bin/env node
// 오프라인 시민 시뮬레이션(scripts/lib/citizen-sim.mjs, 20만 명)으로 '시간대별 야외 인구 곡선'을 굽는다.
// 출력 public/data/citizens/curves.json, 런타임은 청크마다  야외 추정 인원 = Σ_k w_k(시각) × 수용력_k(청크)  만 계산한다.
// 곡선은 행동 모형(일과 가정) + 건물 기반 수용력 추정에서 나온 **추정치**이며 실측 생활인구가 아니다.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeCapacity, createPopulation, daySchedule, visibleChunk, ACT, GROUPS, groupOf } from './lib/citizen-sim.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FEATURES = ['res', 'jobs', 'stu', 'retail', 'leisure'];
const BUCKETS = 48, N = +(process.env.CIT_N || 200000), SEED = 2026;

const raw = fs.readFileSync(path.join(ROOT, 'public/data/citizens/capacity.bin'));
const cap = decodeCapacity(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));
const t0 = Date.now();
const P = createPopulation(cap, { count: N, seed: SEED }), RES = P;
// 서울 밖에 살며 서울로 출근하는 사람(평일만): 집이 서울 가장자리 청크인 직장인으로 흉내 내고, 집 청크에 있는 동안은 세지 않는다.
// 몫은 관측된 평일 14시 생활인구 합계 / 03시 합계 - 1 (서울 열린데이터광장 OA-15439, 약 7.9%). 들어오는 방향과 일터는 추정이다
// (가장자리 청크의 거주 가중치, 주민과 같은 거리 감쇠). docs/research/frontiers/findings/2026-12-20-inbound-commuters-game.md
const { loadInputs, world } = await import('../research/seoulsim/engine.mjs');
const inp = loadInputs(), Wd = world(inp);
const EXT_SHARE = process.env.CIT_EXT === '0' ? 0 : inp.living.gus.reduce((s, g) => s + inp.living.tot[g].wd[14], 0) / inp.living.gus.reduce((s, g) => s + inp.living.tot[g].wd[3], 0) - 1;
const edgeRes = new Float64Array(cap.n); for (let i = 0; i < cap.n; i++) if (Wd.edge[i]) edgeRes[i] = cap.res[i] + 1;
const PX = EXT_SHARE > 0 ? createPopulation({ ...cap, res: edgeRes }, { count: Math.round(N * EXT_SHARE), seed: SEED + 1, roleMix: [1, 0, 0, 0, 0, 0, 0] }) : null;

const RPA = P.realPerAgent; // 바깥 통근자도 주민과 같은 배율(한 에이전트가 대표하는 실제 인원)
function countOutdoor(day, weekend, P = RES, ext = false) {
  const Y = Array.from({ length: BUCKETS }, () => new Float64Array(cap.n));
  const G = GROUPS.map(() => Array.from({ length: BUCKETS }, () => new Float64Array(cap.n))); // 묶음별
  const F = { out: new Float64Array(BUCKETS), transit: new Float64Array(BUCKETS), toWork: new Float64Array(BUCKETS), toHome: new Float64Array(BUCKETS) }; // 지상 이동 방향
  const seg = new Float32Array(5 * 14), st = [0, 0, 0, 0];
  for (let i = 0; i < P.N; i++) {
    const n = daySchedule(P, i, day, weekend, seg), Gi = G[groupOf(P, i)];
    let k = 0;
    for (let b = 0; b < BUCKETS; b++) {
      const h = (b + 0.5) * 0.5;
      while (k < n - 1 && h >= seg[k * 5 + 1]) k++;
      const o = k * 5;
      if (seg[o + 2] !== ACT.OUT && seg[o + 2] !== ACT.TRANSIT) continue;
      st[0] = seg[o + 2]; st[1] = seg[o + 3]; st[2] = seg[o + 4]; st[3] = (h - seg[o]) / Math.max(1e-6, seg[o + 1] - seg[o]);
      const c = visibleChunk(P, st, h);
      if (c >= 0 && !(ext && c === P.home[i])) {
        Y[b][c] += RPA; Gi[b][c] += RPA; // 추정 실제 인원 단위
        F.out[b]++;
        if (st[0] === ACT.TRANSIT) { F.transit[b]++; if (st[2] === P.work[i]) F.toWork[b]++; else if (st[2] === P.home[i]) F.toHome[b]++; }
      }
    }
  }
  return { Y, G, F };
}

// 비음수 최소제곱(작은 활성 집합): y ≈ X w, w ≥ 0
function nnls(X, y, K) {
  let active = [...Array(K).keys()];
  for (let iter = 0; iter < K + 1; iter++) {
    const m = active.length, A = Array.from({ length: m }, () => new Float64Array(m)), bv = new Float64Array(m);
    for (let c = 0; c < y.length; c++) for (let a = 0; a < m; a++) { const xa = X[c][active[a]]; bv[a] += xa * y[c]; for (let q = 0; q < m; q++) A[a][q] += xa * X[c][active[q]]; }
    for (let a = 0; a < m; a++) A[a][a] += 1e-9 * (A[a][a] + 1); // 정규화
    // 가우스 소거
    for (let p = 0; p < m; p++) { let mx = p; for (let r = p + 1; r < m; r++) if (Math.abs(A[r][p]) > Math.abs(A[mx][p])) mx = r; [A[p], A[mx]] = [A[mx], A[p]]; [bv[p], bv[mx]] = [bv[mx], bv[p]]; for (let r = p + 1; r < m; r++) { const f = A[r][p] / A[p][p]; for (let q = p; q < m; q++) A[r][q] -= f * A[p][q]; bv[r] -= f * bv[p]; } }
    const sol = new Float64Array(m); for (let p = m - 1; p >= 0; p--) { let s = bv[p]; for (let q = p + 1; q < m; q++) s -= A[p][q] * sol[q]; sol[p] = s / A[p][p]; }
    const neg = [...sol].findIndex(v => v < 0);
    if (neg < 0) { const w = new Float64Array(K); active.forEach((k, a) => (w[k] = sol[a])); return w; }
    active = active.filter((_, a) => sol[a] >= 0);
    if (!active.length) return new Float64Array(K);
  }
  return new Float64Array(K);
}

const X = Array.from({ length: cap.n }, (_, c) => FEATURES.map(f => cap[f][c]));
function fit(Y) {
  const W = [], R2 = [];
  for (const y of Y) {
    const w = nnls(X, y, FEATURES.length);
    let mean = 0; for (const v of y) mean += v; mean /= y.length;
    let ssr = 0, sst = 0; for (let c = 0; c < y.length; c++) { let p = 0; for (let k = 0; k < FEATURES.length; k++) p += w[k] * X[c][k]; ssr += (y[c] - p) ** 2; sst += (y[c] - mean) ** 2; }
    W.push([...w].map(v => +v.toPrecision(4))); R2.push(+(sst ? 1 - ssr / sst : 1).toFixed(3));
  }
  return { W, R2 };
}

// 30분 경계에서 군중 수가 튀지 않도록 인접 시간대와 원형 [1,2,1]/4 평활(관측치 기준)
const smooth = Y => Y.map((y, b) => { const p = Y[(b + BUCKETS - 1) % BUCKETS], q = Y[(b + 1) % BUCKETS], o = new Float64Array(y.length); for (let c = 0; c < y.length; c++) o[c] = (p[c] + 2 * y[c] + q[c]) / 4; return o; });
function flowOf(F) {
  const sm = a => a.map((v, b) => (a[(b + BUCKETS - 1) % BUCKETS] + 2 * v + a[(b + 1) % BUCKETS]) / 4);
  const out = sm([...F.out]), tr = sm([...F.transit]), w = sm([...F.toWork]), hm = sm([...F.toHome]);
  return { transit: out.map((o, b) => +(o > 0 ? tr[b] / o : 0).toFixed(3)), toWork: tr.map((t, b) => +(t > 0 ? (w[b] - hm[b]) / t : 0).toFixed(3)) };
}
const cWd = countOutdoor(100, false), cWe = countOutdoor(101, true);
// 바깥 통근자는 따로 맞춰 가중치를 더한다. 한꺼번에 맞추면 주민 몫의 가중치가 일자리 쪽으로 옮겨 가 일자리가 적은 곳(지방 해변 등)의 인파가 줄어든다.
const cX = PX ? countOutdoor(100, false, PX, true) : null;
const addFit = (a, b, Ya, Yb) => {
  const W = a.W.map((w, t) => w.map((v, k) => +(v + b.W[t][k]).toPrecision(4)));
  const R2 = Ya.map((ya, t) => { let m = 0, ssr = 0, sst = 0; const y = ya.map((v, c) => v + Yb[t][c]); for (const v of y) m += v; m /= y.length; for (let c = 0; c < y.length; c++) { let q = 0; for (let k = 0; k < FEATURES.length; k++) q += W[t][k] * X[c][k]; ssr += (y[c] - q) ** 2; sst += (y[c] - m) ** 2; } return +(sst ? 1 - ssr / sst : 1).toFixed(3); });
  return { W, R2 };
};
const fitWd = (Ya, Yb) => { const A = smooth(Ya), f = fit(A); if (!Yb) return f; const B = smooth(Yb); return addFit(f, fit(B), A, B); };
const wd = fitWd(cWd.Y, cX?.Y), we = fit(smooth(cWe.Y));
// 이동 방향 곡선(flow)은 주민만으로 둔다(단순화): 지방 군중도 이 곡선을 쓰는데 서울로 들어오는 통근 흐름은 서울에만 해당한다.
// 묶음별 곡선(같은 평활, 같은 비음수 최소제곱), 런타임은 청크 묶음 비율로 군중 아키타입 묶음을 고름
const gWd = cWd.G.map((Y, g) => fitWd(Y, cX?.G[g])), gWe = cWe.G.map(Y => fit(smooth(Y)));
const out = {
  version: 1, estimated: true,
  source: `scripts/bake-citizen-curves.mjs, offline agent simulation (scripts/lib/citizen-sim.mjs, ${N} agents${PX ? ' + ' + PX.N + ' weekday inbound commuters' : ''}, seed ${SEED}) over public/data/citizens/capacity.bin; behavioural schedule assumptions, not measured living-population data`,
  features: FEATURES, bucketHours: 0.5,
  weekday: wd.W, weekend: we.W, fitR2: { weekday: wd.R2, weekend: we.R2 },
  groups: { names: GROUPS, weekday: gWd.map(g => g.W), weekend: gWe.map(g => g.W) },
  // 시간대별 지상 이동 비율(transit/야외)과 통근 방향(직장행 - 귀가행)/이동, 인접 시간대 원형 평활
  flow: { weekday: flowOf(cWd.F), weekend: flowOf(cWe.F) },
};
const file = path.join(ROOT, 'public/data/citizens/curves.json');
fs.writeFileSync(file, JSON.stringify(out) + '\n');
const avg = a => (a.reduce((s, v) => s + v, 0) / a.length).toFixed(3);
console.log(`[CIT-1] curves.json ${fs.statSync(file).size} B, ${N} agents, ${Date.now() - t0} ms, mean R² weekday ${avg(wd.R2)} weekend ${avg(we.R2)}`);
