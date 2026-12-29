// [CGC] 청계천 복원 구간: 도로보다 약 5 m 낮은 석축 수로, 양쪽 벽 아래 산책로, 가운데 물길 (data/cheonggyecheon.json, scripts/build-cheonggyecheon.mjs)
// 지형은 수로 띠 안 삼각형을 빼고(streamer.js), public/app-ext/cheonggyecheon.js가 벽,산책로,바닥,가장자리 포장과 수면을 3 km 구간 메시로 그린다(구간당 2 Draw Call, 시야 밖 컬링).
// heightAt은 띠 안에서 바닥 높이를 돌려주고, 차도가 건너는 다리 구간(cross)은 도로 높이 그대로 둔다(다리 밑을 걷는 높이는 under).
// 하천은 둘이다: 청계천, 그리고 거기로 드는 성북천(data/seongbukcheon.json). locate가 자리에 맞는 하천의 자료를 아래 변수에 올린다(use).
// 물가 둔덕 폭, 징검다리와 계단 자리는 추정이다. 돌, 포장, 물의 질감과 풀, 바위, 난간은 번들 밖 public/props-ext/cheonggye-stream.js가 입힌다.
import { BufferAttribute, BufferGeometry, DoubleSide, Group, Mesh, MeshStandardMaterial } from './three-ns.js';

const { floor: Mf, hypot: Mh, max: Mx, min: Mn, abs: Ma } = Math;
const BK = 25;
let D = null, cs = null, bk = null, rows = [], stairs = [], SILL = 125, all = [];
// SILL: // 이보다 상류(청계광장, 모전교)는 광장 모형에 맞춘 단면을 그대로 둔다
const BED = -.2, KERB = .36, RISE = .16, GO = .3, STW = 1.4;

export const CHEONGGYE_URL = 'data/cheonggyecheon.json';
export const cgcReady = () => !!D;
const use = c => { ({ D, cs, bk, rows, stairs, SILL } = c); };
// 벽 아래 길의 폭: 하천마다 하나, 또는 표본마다(wk, dm)
const dm = (a, i, t) => (a[i] + (a[i + 1] - a[i]) * t) / 10, wkAt = (i, t, q) => D.wk ? dm(D.wk[q], i, t) : D.walk;
// gw: 길과 물가 사이 평평한 풀밭, stands: 물가 계단 좌석 [시작, 끝, 쪽]
const gwAt = (i, t, q) => D.gw ? dm(D.gw[q], i, t) : 0, SEAT = { n: 6, go: .8, rise: .42 };
// 지류가 들어오는 입구: 산책로와 둔덕을 끊고 물이 벽 자리까지 이어진다. 양 끝 LAP m는 지류의 산책로가 와 닿는 자리
// 지류의 산책로는 본류 산책로 폭만큼만 더 나간다
const LAP = 3.2, OUT = 3.6, gaps = d => (d.mouth || []).map(([a, b, g]) => d.at ? [a + OUT, b, g] : [a + LAP, b - LAP, g]).filter(m => m[1] - m[0] > .4), inGap = (s, sg) => (D.mouth || []).some(([a, b, g]) => g === sg && (D.at ? s > a + OUT : s > a + LAP && s < b - LAP));
// plaza [시작, 끝, 쪽, 비탈 깊이, 비탈 높이, 비탈 시작, 비탈 끝]: 벽에 기댄 돌 비탈이 벽에서 o m인 곳에서 길보다 높은 만큼
const slope = (s, sg, o) => { let h = 0; for (const [, , g, go, rise, a, b] of D.plaza || []) if (g === sg && o < go) h = Mx(h, rise * Mn(1, (s - a) / 6, (b - s) / 6) * (1 - o / go)); return h; };

export function setCheonggyeData(...list) {
  all = []; D = cs = bk = null; rows = []; stairs = []; SILL = 125;
  for (const d of list) if (d?.s?.length) add(d);
  if (all.length) use(all[0]);
}
function add(d) {
  const buckets = new Map(), grid = new Map();
  D = d; cs = d.cross || []; SILL = d.sill ?? 125;
  let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
  d.s.forEach(([x, z, l, r], i) => {
    const k = Mf(x / BK) * 65536 + Mf(z / BK); (buckets.get(k) || buckets.set(k, []).get(k)).push(i);
    const w = Mx(l, r) + 16; x0 = Mn(x0, x - w); x1 = Mx(x1, x + w); z0 = Mn(z0, z - w); z1 = Mx(z1, z + w);
  });
  // Index the nine neighbouring cells once. Keep the old scan order for ties
  // on a bend, and share each cell's indices across all of its neighbours.
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const [key, indices] of buckets) {
    const k = key - a * 65536 - b;
    (grid.get(k) || grid.set(k, []).get(k)).push(indices);
  }
  layout(); all.push({ D, grid, box: [x0, z0, x1, z1], cs, bk, rows, stairs, SILL });
}
// 벽 위 땅 높이(sg 1 왼쪽, -1 오른쪽; k 0..3 = 벽에서 0.6, 4, 9, 15 m)
const edgeY = (i, sg, k = 0) => D.edge ? D.s[i][4] + D.edge[i][(sg > 0 ? 0 : 4) + k] / 100 : D.s[i][4] + (D.s[i][sg > 0 ? 5 : 6] - D.s[i][4]) * k / 3;
const clear = (s, pad) => !cs.some(([a, b]) => s > a - pad && s < b + pad);
const nrm = i => { const S = D.s, a = S[Mx(0, i - 1)], b = S[Mn(S.length - 1, i + 1)], L = Mh(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; };
// 둔덕 폭(양쪽)은 자료에서 한 번 계산한다
function layout() {
  const S = D.s, N = S.length, st = D.step, wk = D.walk;
  bk = D.bw ? D.bw.map(a => Float32Array.from(a, v => v / 10)) : [2, 3].map((c, q) => Float32Array.from(S, (P, i) => {
    const s = i * st, w = P[c] - wk, all = P[2] + P[3] - 2 * wk; if (s < SILL) return .02;
    const wave = .72 + .34 * Math.sin(s / 23 + q * 2.1) + .2 * Math.sin(s / 9.7 + q * 4.4) + .14 * Math.sin(s / 61 + q);
    return Mx(.3, Mn(w * .42 * wave, all * .5 - 2.1, 7)) * Mn(1, (s - SILL) / 30 + .1);
  }));
  rows = D.rows || []; // 징검다리와 거리에서 내려오는 계단 자리: scripts/lib/cheonggye-places.mjs
  stairs = (D.stairs || []).map(([s, sg, n, top]) => ({ s, sg, n, e: s + 1.5 + n * GO, top }));
}
// 두 하천을 모두 담는 상자
export const cgcBBox = () => all.length ? all.map(c => c.box).reduce((a, b) => [Mn(a[0], b[0]), Mn(a[1], b[1]), Mx(a[2], b[2]), Mx(a[3], b[3])]) : null;

const _q = { i: 0, t: 0, sd: 0, hw: 0, s: 0, top: 0 }, _p = { ..._q };
// 가장 가까운 중심선 구간에 투영: sd > 0 이면 진행 방향 왼쪽
function locate(x, z) {
  if (all.length < 2) return D ? find(x, z, _q, all[0]) : null;
  let hit = null, own = null, g = 1e9;
  for (const c of all) {
    const q = find(x, z, hit === _q ? _p : _q, c), d = q ? Ma(q.sd) - q.hw : 1e9; if (d < g) { g = d; hit = q; own = c; }
  }
  if (own && own.D !== D) use(own); return hit;
}
function find(x, z, _q, stream) {
  const bb = stream.box;
  if (!(x >= bb[0] && x <= bb[2] && z >= bb[1] && z <= bb[3])) return null;
  const cells = stream.grid.get(Mf(x / BK) * 65536 + Mf(z / BK));
  if (!cells) return null;
  const S = stream.D.s;
  let best = -1, bd = 1e18;
  for (const cell of cells) {
    for (let j = 0; j < cell.length; j++) {
      const i = cell[j], d = (S[i][0] - x) ** 2 + (S[i][1] - z) ** 2;
      if (d < bd) { bd = d; best = i; }
    }
  }
  if (best < 0) return null;
  const i = best < S.length - 1 && (best === 0 || (S[best + 1][0] - x) ** 2 + (S[best + 1][1] - z) ** 2 < (S[best - 1][0] - x) ** 2 + (S[best - 1][1] - z) ** 2) ? best : best - 1;
  const A = S[i], C = S[i + 1], dx = C[0] - A[0], dz = C[1] - A[1], L = Mh(dx, dz) || 1, ux = dx / L, uz = dz / L;
  const tr = ((x - A[0]) * ux + (z - A[1]) * uz) / L;
  if ((i === 0 && tr < 0) || (i === S.length - 2 && tr > 1)) return null; // 수로 머리(청계광장 폭포),끝 밖은 띠가 아니다
  const t = Mx(0, Mn(1, tr)), sd = (x - A[0]) * -uz + (z - A[1]) * ux;
  const k = sd > 0 ? 2 : 3;
  _q.i = i; _q.t = t; _q.sd = sd; _q.hw = A[k] + (C[k] - A[k]) * t; _q.s = (i + t) * stream.D.step; _q.top = A[4] + (C[4] - A[4]) * t;
  return _q;
}
// 중심선 진행 방향(빌드 스크립트용)
export function cgcDirAt(x, z) { const q = locate(x, z); if (!q) return null; const A = D.s[q.i], C = D.s[q.i + 1], L = Mh(C[0] - A[0], C[1] - A[1]) || 1; return [(C[0] - A[0]) / L, (C[1] - A[1]) / L]; }
// 가운데 선의 어느 쪽인가: 1 왼쪽(남), -1 오른쪽(북), 멀면 0 (빌드 스크립트용)
export const cgcSideAt = (x, z) => { const q = locate(x, z); return q ? Math.sign(q.sd) : 0; };
const inCross = s => { for (const [a, b] of cs) { if (s < a) return false; if (s <= b) return true; } return false; };

// 수로 띠 안(벽 안쪽)인지: 지형 삼각형 제외와 소하천 수면 제외에 쓴다
export function inCgcBand(x, z, pad = 0) { const q = locate(x, z); return !!q && Ma(q.sd) < q.hw + pad; }

// 벽에서 자전거도로 바깥 끝까지: 가로수를 심지 않는다
export function onCgcLane(x, z, pad = .5) { const q = locate(x, z); if (!q) return false; const o = D.lane?.[q.sd > 0 ? 0 : 1][Math.round(q.s / D.step)]; return Ma(q.sd) < (o ? o / 10 : q.hw) + pad; }

// 자전거도로 위에 설 기둥을 보행로 쪽으로 옮길 만큼 [dx, dz], 아니면 null
export function offCgcLane(x, z) { const q = locate(x, z), o = q && D.lane?.[q.sd > 0 ? 0 : 1][Math.round(q.s / D.step)] / 10, a = Ma(q?.sd); if (!o || a > o + .3 || a < o - 1.7) return null; const [ux, uz] = cgcDirAt(x, z), k = (o - 1.75 - a) * Math.sign(q.sd); return [-uz * k, ux * k]; }

// 흩뿌린 나무 가운데 수로 안에 선 것을 뺀다: 묶음마다 행렬 16칸, 자리는 12번째와 14번째
export function dryTrees(built) {
  const b = built.treeBs;
  if (!b || !all.some(({ box }) => b[0] + b[3] >= box[0] && b[0] - b[3] <= box[2] && b[2] + b[3] >= box[1] && b[2] - b[3] <= box[3])) return;
  for (const k of ['trees0Mats', 'trees1Mats']) {
    const a = built[k]; if (!a) continue; let o = 0;
    for (let i = 0; i < a.length; i += 16) if (!inCgcBand(a[i + 12], a[i + 14], .9)) { if (o < i) a.copyWithin(o, i, i + 16); o += 16; }
    if (o < a.length) built[k] = o ? a.slice(0, o) : null;
  }
}

// 띠 안 바닥 높이(산책로 +0.4, 물길 바닥 -0.2, 상류 +0.1), 띠 밖은 null. 다리 구간도 null이고 under면 다리 밑 바닥
export function cgcFloorAt(x, z, under) {
  const q = locate(x, z); if (!q || Ma(q.sd) >= q.hw || !under && inCross(q.s)) return null;
  const y = q.top - D.depth, o = q.hw - Ma(q.sd), sg = q.sd > 0 ? 1 : -1, wk = wkAt(q.i, q.t, sg > 0 ? 0 : 1);
  if (inGap(q.s, sg) && o < wk + bk[sg > 0 ? 0 : 1][q.i]) return y + BED;
  if (o < Mx(wk, D.wk ? STW : 0) && (o < wk || stairs.some(t => t.sg === sg && q.s > t.s && q.s < t.e))) {
    if (o < STW) for (const t of stairs) if (t.sg === sg && q.s > t.s && q.s < t.e) { const n = Mf((q.s - t.s - 1.5) / GO) + 1; return Mx(y + .4, t.top - Mx(0, n) * RISE); }
    for (const [a, b, g] of D.stands || []) if (g === sg && q.s > a && q.s < b && o < SEAT.n * SEAT.go) return y + .4 + SEAT.rise * (SEAT.n - Mf(o / SEAT.go));
    return y + .4 + slope(q.s, sg, o);
  }
  if (q.s < SILL) return y + .1;
  const gw = gwAt(q.i, q.t, sg > 0 ? 0 : 1); if (o < wk + gw) return y + KERB;
  // ford [바닥판 시작, 돌비탈 시작, 비탈 끝, 바닥판 높이, 징검다리 반폭]: 성북천 끝 다리 밑 (public/props-ext/stream-mouth.js)
  const F = D.ford; if (F && q.s > F[0] && q.s < F[2] && o > wk) { for (const r of rows) if (Ma(q.s - r) < F[4]) return y + .52; return y + (q.s < F[1] ? F[3] : F[3] - (F[3] - BED) * (q.s - F[1]) / (F[2] - F[1])); }
  for (const r of rows) if (Ma(q.s - r) < .45) return y + .42;
  const w = bk[sg > 0 ? 0 : 1], b = w[q.i] + (w[q.i + 1] - w[q.i]) * q.t, f = (o - wk - gw) / b;
  return y + (f < 1 ? KERB + (BED - KERB) * f : BED);
}

// 발 디딜 땅: 눈높이 c가 다리 밑이면 다리 밑 바닥, 아니면 null
export const cgcUnder = (x, z, c) => { if (!(c < 1e9)) return null; const y = cgcFloorAt(x, z, true); return y !== null && c < y + 2.6 ? y : null; };

// 벽,산책로,바닥,수면 메시는 번들 밖 public/app-ext/cheonggyecheon.js가 만든다. 스트리머가 서면서 받기 시작한다
export const cgcShape = (c = all[0]) => {
  use(c); const own = f => (...a) => (use(c), f(...a)), st = D.step, d = D;
  const strip = g => (s, q) => { use(c); const f = Mx(0, Mn(d.s.length - 1.001, s / st)), i = Mf(f); return g(i, f - i, q); };
  return { D, SILL, SEAT, slope: own(slope), gaps: gaps(d), walk: strip(wkAt), sward: strip(gwAt), KERB, BED, RISE, GO, STW, bank: bk, rows, stairs, edgeY: own(edgeY), clear: own(clear), frame: own(nrm) };
};
const load = () => import(/* @vite-ignore */ globalThis.process?.versions?.node ? import.meta.url.replace(/\/src\/.*$/, '/public/app-ext/cheonggyecheon.js') : new URL('app-ext/cheonggyecheon.js', document.baseURI).href);
export async function buildCgcMeshes(...to) {
  if (!D) return null;
  const Cs = all.map(c => cgcShape(c)), m = await load().catch(() => new Promise(r => setTimeout(r, 3e3)).then(load)); // 한 번 더 받아 본다
  const T = { BufferAttribute, BufferGeometry, DoubleSide, Group, Mesh, MeshStandardMaterial }, made = Cs.map(C => m.default(T, C, ...to));
  return { ...made[0], dispose: () => made.forEach(b => b.dispose()) };
}
