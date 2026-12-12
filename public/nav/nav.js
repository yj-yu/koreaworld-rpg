// 걷는 길 찾기 (번들 밖 모듈): 자동 생활, 소원 '알아서 하기'처럼 캐릭터가 스스로 걸을 때 쓴다.
//   예전에는 목적지 쪽으로 카메라를 돌리고 W를 누르기만 해서 건물 벽에 붙어 버티다가 2초 뒤 순간이동했다.
//   이제는 주변을 1m 칸으로 나눠 실제로 걸을 수 있는 곳을 그리고(A* 탐색) 보도를 따라 건물을 돌아간다.
//   칸 값: 건물 바닥(충돌 다각형, 벽에서 0.45m 안) 막힘, 물(cover 3) 막힘, 보도 1, 그 밖의 땅 1.25, 차도 4.5 (무단횡단은 드물다).
//   건너는 곳: 게임에 그려진 횡단보도 판(도로면 det 2: 교차로 팔마다, 길 중간 실제 OSM 횡단보도) 1.05,
//   OSM 횡단보도 자료(data/seoul-crossings.bin) 둘레 1.05, 신호 교차로(서울시 교차로 자료, data/intersections.json) 둘레 6~28m 차도 2.2
//   (판이 안 그려진 교차로 대비. 교차로 한가운데는 비싸서 모서리로 건넌다).
//   골목: 보도 없는 좁은 길(양쪽 가장자리까지 3.2m 안, 8m 안에 보도 없음)은 사람이 걷는 길이라 1.35.
//   경사: 한 칸에 0.7m 넘게 오르내리면 막힘(옹벽, 절벽), 그보다 완만하면 비탈만큼 비용을 더한다.
//   계산은 프레임마다 몇 ms씩 나눠 한다(끊김 없게). 길이 막히면 가장 가까이 갈 수 있는 곳까지 간다.
// API: plan(G, sx, sz, tx, tz, o) -> Promise<{ pts:[[x,z]...], ok, part, grid }>, walker(G) -> { go, stop, step, on }
const { floor, ceil, min, max, abs, hypot, sqrt, atan2, PI, SQRT2 } = Math;
const CS = 500, NOW = () => performance.now();
const tick = () => new Promise(r => (globalThis.requestAnimationFrame || setTimeout)(r));

// 막힘 칸을 그린다: 건물 다각형(지상), 랜드마크(extra), 옥상 소품은 빼고, 물. 비용: 도로 삼각형(보도 2, 차도 1)
async function buildGrid(G, x0, z0, x1, z1, C, budget) {
  const nx = ceil((x1 - x0) / C) + 1, nz = ceil((z1 - z0) / C) + 1, N = nx * nz;
  const blk = new Uint8Array(N), kind = new Uint8Array(N), hgt = new Float32Array(N);
  const col = G.streamer?.collider, quads = col?.quads, R = .45;
  let t0 = NOW();
  const pause = async () => { if (NOW() - t0 > budget) { await tick(); t0 = NOW(); } };
  // 1) 건물: 칸 중심이 다각형 안이거나 변에서 R 안이면 막힘
  const lists = [];
  for (let tx = floor(x0 / CS); tx <= floor(x1 / CS); tx++) for (let tz = floor(z0 / CS); tz <= floor(z1 / CS); tz++) { const l = col?.byChunk?.get(`${tx},${tz}`); if (l) lists.push(l); }
  if (col?.extra?.length) lists.push(col.extra);
  for (const l of lists) {
    for (const b0 of l) {
      if (b0.bx !== undefined || b0.ledge || b0.x1 < x0 || b0.x0 > x1 || b0.z1 < z0 || b0.z0 > z1) continue;
      for (const q of quads ? quads(b0) : [b0]) {
        const P = q.pts, n = P.length / 2; if (n < 3) continue;
        let qx0 = Infinity, qz0 = Infinity, qx1 = -Infinity, qz1 = -Infinity;
        for (let i = 0; i < P.length; i += 2) { qx0 = min(qx0, P[i]); qx1 = max(qx1, P[i]); qz0 = min(qz0, P[i + 1]); qz1 = max(qz1, P[i + 1]); }
        const i0 = max(0, floor((qx0 - R - x0) / C)), i1 = min(nx - 1, ceil((qx1 + R - x0) / C)), j0 = max(0, floor((qz0 - R - z0) / C)), j1 = min(nz - 1, ceil((qz1 + R - z0) / C));
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
          const id = j * nx + i; if (blk[id]) continue;
          const x = x0 + i * C, z = z0 + j * C;
          if (inPoly(x, z, P) || polyDist2(x, z, P) < R * R) blk[id] = 1;
        }
      }
    }
    await pause();
  }
  // 2) 도로면: 보도(detail 1) 2, 차도 1. 머리 위 고가 상판(땅보다 2.5m 넘게 높음)은 빼고 그 아래 땅으로 본다
  const RP = col?._p;
  if (RP) for (const [nk, pk] of RP) {
    const tx = Math.round(nk / 65536), tz = nk - tx * 65536;
    if ((tx + 1) * CS < x0 || tx * CS > x1 || (tz + 1) * CS < z0 || tz * CS > z1) continue;
    const Pp = pk.pos, Nn = pk.norm, I = pk.idx, D = pk.detail;
    for (let t = 0; t < I.length; t += 3) {
      if (!(t % 3000)) await pause();
      const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, det = D ? D[I[t]] : 0;
      if (det < 0 || (Nn[a + 1] + Nn[b + 1] + Nn[c + 1]) / 3 <= .45) continue;
      const ax = Pp[a], az = Pp[a + 2], bx = Pp[b], bz = Pp[b + 2], cx = Pp[c], cz = Pp[c + 2];
      const mx0 = min(ax, bx, cx), mx1 = max(ax, bx, cx), mz0 = min(az, bz, cz), mz1 = max(az, bz, cz);
      if (mx1 < x0 || mx0 > x1 || mz1 < z0 || mz0 > z1) continue;
      const i0 = max(0, ceil((mx0 - x0) / C)), i1 = min(nx - 1, floor((mx1 - x0) / C)), j0 = max(0, ceil((mz0 - z0) / C)), j1 = min(nz - 1, floor((mz1 - z0) / C));
      if (i0 > i1 || j0 > j1) continue;
      const yTop = max(Pp[a + 1], Pp[b + 1], Pp[c + 1]), k = det === 1 ? 2 : det === 2 ? 3 : 1; // det 2 = 그려진 횡단보도 판
      if (yTop > (G.heightAt?.((ax + bx + cx) / 3, (az + bz + cz) / 3) ?? yTop) + 2.5) continue;
      const den = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (abs(den) < 1e-9) continue;
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const x = x0 + i * C, z = z0 + j * C, l1 = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / den, l2 = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / den;
        if (l1 < -1e-6 || l2 < -1e-6 || l1 + l2 > 1 + 1e-6) continue;
        const id = j * nx + i; if (kind[id] !== 2 && (k !== 1 || !kind[id])) kind[id] = k; // 보도 > 횡단보도 > 차도 (연석 경계)
      }
    }
  }
  await pause();
  // 3) 땅 높이와 물
  const cov = G.coverAt;
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const id = j * nx + i, x = x0 + i * C, z = z0 + j * C;
      hgt[id] = G.heightAt ? G.heightAt(x, z) : 0;
      if (!kind[id] && cov && cov(x, z) === 3) blk[id] = 1; // 강, 호수 (다리 위는 도로면이 있어 열린다)
    }
    if (!(j & 15)) await pause();
  }
  const g = { x0, z0, C, nx, nz, blk, kind, hgt, dyn: [] };
  await costLayer(g).catch(() => {});
  return g;
}

function inPoly(x, z, P) {
  let c = false;
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) {
    const xi = P[i], zi = P[i + 1], xj = P[j], zj = P[j + 1];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;
  }
  return c;
}
function segD2(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz, t = L ? max(0, min(1, ((px - ax) * dx + (pz - az) * dz) / L)) : 0, qx = ax + dx * t - px, qz = az + dz * t - pz;
  return qx * qx + qz * qz;
}
function polyDist2(x, z, P) { let b = Infinity; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) b = min(b, segD2(x, z, P[j], P[j + 1], P[i], P[i + 1])); return b; }

const KC = [1.25, 4.5, 1, 1.05]; // 땅, 차도, 보도, 횡단보도 판
const cellCost = (g, id) => g.cost ? g.cost[id] : KC[g.kind[id]];
// 횡단보도와 교차로 자료 (한 번만 받는다)
let XW = null;
const xwData = () => XW ||= Promise.all([
  fetch(new URL('data/seoul-crossings.bin', document.baseURI)).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null),
  fetch(new URL('data/intersections.json', document.baseURI)).then(r => r.ok ? r.json() : null).catch(() => null),
]).then(([b, ij]) => {
  const xw = [], d = b && new DataView(b);
  for (let i = 0, n = d ? d.getUint32(6, true) : 0; i < n; i++) { const q = 10 + i * 14; xw.push([d.getInt32(q, true) / 10, d.getInt32(q + 4, true) / 10, d.getInt16(q + 8, true) / 1e4, d.getInt16(q + 10, true) / 1e4, d.getUint8(q + 12) / 10]); }
  return { xw, ix: (ij?.rows || []).map(r => [r[2], r[3]]) };
});
// 거리 마당(2번 훑기, 1과 1.414): mask 칸까지의 거리(m)
function chamfer(g, mask) {
  const { nx, nz, C } = g, D = new Float32Array(nx * nz);
  for (let i = 0; i < D.length; i++) D[i] = mask(i) ? 0 : 1e4;
  const a = C, b = C * SQRT2;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; let v = D[k]; if (i) v = min(v, D[k - 1] + a); if (j) { v = min(v, D[k - nx] + a); if (i) v = min(v, D[k - nx - 1] + b); if (i < nx - 1) v = min(v, D[k - nx + 1] + b); } D[k] = v; }
  for (let j = nz - 1; j >= 0; j--) for (let i = nx - 1; i >= 0; i--) { const k = j * nx + i; let v = D[k]; if (i < nx - 1) v = min(v, D[k + 1] + a); if (j < nz - 1) { v = min(v, D[k + nx] + a); if (i < nx - 1) v = min(v, D[k + nx + 1] + b); if (i) v = min(v, D[k + nx - 1] + b); } D[k] = v; }
  return D;
}
async function costLayer(g) {
  const { nx, nz, C, kind } = g, N = nx * nz, cost = new Float32Array(N);
  const dNon = chamfer(g, i => kind[i] !== 1), dSw = chamfer(g, i => kind[i] === 2);
  for (let i = 0; i < N; i++) cost[i] = kind[i] === 1 ? (dNon[i] <= 3.2 && dSw[i] > 8 ? 1.35 : KC[1]) : KC[kind[i]];
  const X = await xwData(), x1 = g.x0 + (nx - 1) * C, z1 = g.z0 + (nz - 1) * C;
  const paint = (cx, cz, R, f) => { for (let j = max(0, floor((cz - R - g.z0) / C)), j1 = min(nz - 1, ceil((cz + R - g.z0) / C)); j <= j1; j++) for (let i = max(0, floor((cx - R - g.x0) / C)), i1 = min(nx - 1, ceil((cx + R - g.x0) / C)); i <= i1; i++) { const k = j * nx + i; if (kind[k] === 1) f(k, g.x0 + i * C - cx, g.z0 + j * C - cz); } };
  for (const [cx, cz] of X.ix) if (cx > g.x0 - 30 && cx < x1 + 30 && cz > g.z0 - 30 && cz < z1 + 30) paint(cx, cz, 28, (k, dx, dz) => { const r = hypot(dx, dz); if (r >= 6 && r <= 28) cost[k] = min(cost[k], 2.2); });
  for (const [cx, cz, ux, uz, hw] of X.xw) if (cx > g.x0 - 30 && cx < x1 + 30 && cz > g.z0 - 30 && cz < z1 + 30) paint(cx, cz, hw + 4, (k, dx, dz) => { const a = dx * ux + dz * uz, b = abs(dx * uz - dz * ux); if (abs(a) <= hw + 1.5 && b <= 2.2) cost[k] = 1.05; });
  g.cost = cost;
}
export const cellOf = (g, x, z) => { const i = Math.round((x - g.x0) / g.C), j = Math.round((z - g.z0) / g.C); return i < 0 || j < 0 || i >= g.nx || j >= g.nz ? -1 : j * g.nx + i; };
const free = (g, id) => id >= 0 && !g.blk[id];

// 막히지 않은 가장 가까운 칸 (목적지가 가게 간판처럼 건물 벽 위에 있거나, 집 앵커처럼 건물 안일 때)
export function nearestFree(g, id, maxR = 40) {
  if (free(g, id)) return id;
  if (id < 0) return -1;
  const ci = id % g.nx, cj = (id - ci) / g.nx;
  for (let r = 1; r <= maxR; r++) {
    let best = -1, bd = Infinity;
    for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
      if (max(abs(di), abs(dj)) !== r) continue;
      const i = ci + di, j = cj + dj; if (i < 0 || j < 0 || i >= g.nx || j >= g.nz) continue;
      const k = j * g.nx + i; if (g.blk[k]) continue;
      const d = di * di + dj * dj + (g.kind[k] === 1 ? 6 : 0); // 같은 거리면 보도, 땅 쪽 (차도 한가운데 말고)
      if (d < bd) { bd = d; best = k; }
    }
    if (best >= 0) return best;
  }
  return -1;
}

// A* (8방향, 대각선은 양옆 칸이 열려 있어야). 시간 예산마다 한 프레임 쉰다.
async function astar(g, s, t, budget, maxExp = 260000) {
  const N = g.nx * g.nz, nx = g.nx, gs = new Float32Array(N).fill(Infinity), came = new Int32Array(N).fill(-1), shut = new Uint8Array(N);
  const tI = t % nx, tJ = (t - tI) / nx, h = id => { const i = id % nx, j = (id - i) / nx, dx = abs(i - tI), dz = abs(j - tJ); return (dx + dz + (SQRT2 - 2) * min(dx, dz)) * g.C; };
  const heap = [], hf = [];
  const push = (id, f) => { heap.push(id); hf.push(f); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (hf[p] <= hf[i]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; [hf[p], hf[i]] = [hf[i], hf[p]]; i = p; } };
  const pop = () => {
    const top = heap[0], lid = heap.pop(), lf = hf.pop();
    if (heap.length) { heap[0] = lid; hf[0] = lf; let i = 0; for (;;) { const l = i * 2 + 1, r = l + 1; let m = i; if (l < heap.length && hf[l] < hf[m]) m = l; if (r < heap.length && hf[r] < hf[m]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; [hf[m], hf[i]] = [hf[i], hf[m]]; i = m; } }
    return top;
  };
  const D8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  gs[s] = 0; push(s, h(s));
  let best = s, bh = h(s), n = 0, t0 = NOW();
  while (heap.length) {
    const u = pop(); if (shut[u]) continue; shut[u] = 1;
    if (u === t) return { path: back(came, t), ok: true, gs };
    const hu = h(u); if (hu < bh) { bh = hu; best = u; }
    if (++n > maxExp) break;
    if (!(n & 1023) && NOW() - t0 > budget) { await tick(); t0 = NOW(); }
    const ui = u % nx, uj = (u - ui) / nx, hu0 = g.hgt[u];
    for (const [di, dj] of D8) {
      const i = ui + di, j = uj + dj; if (i < 0 || j < 0 || i >= nx || j >= g.nz) continue;
      const v = j * nx + i; if (shut[v] || g.blk[v]) continue;
      if (di && dj && (g.blk[u + di] || g.blk[u + dj * nx])) continue; // 모서리를 비스듬히 자르지 않는다
      const L = (di && dj ? SQRT2 : 1) * g.C, dh = abs(g.hgt[v] - hu0);
      if (dh > .7 * L + .1 && !(g.kind[v] && g.kind[u])) continue; // 옹벽, 절벽 (도로면끼리는 계단, 경사로로 이어져 있다고 본다)
      const c = gs[u] + L * (cellCost(g, u) + cellCost(g, v)) * .5 * (1 + 2.5 * min(1, dh / L));
      if (c < gs[v]) { gs[v] = c; came[v] = u; push(v, c + h(v)); }
    }
  }
  return { path: back(came, best), ok: false, gs };
}
function back(came, t) { const out = [t]; for (let u = came[t]; u >= 0; u = came[u]) out.push(u); return out.reverse(); }

// 두 칸 사이를 곧게 걸어도 되는지: 지나는 칸이 모두 열려 있고, 곧은 길의 값(칸 값 x 길이)이 A* 길 값보다 크지 않다
//   (차도를 비스듬히 오래 가로지르거나 보도를 버리고 질러가는 곧은 선을 막는다). lim이 없으면 두 끝 칸 값까지만 허용
export function los(g, a, b, lim) {
  const nx = g.nx, ai = a % nx, aj = (a - ai) / nx, bi = b % nx, bj = (b - bi) / nx, cm = max(cellCost(g, a), cellCost(g, b));
  const n = max(abs(bi - ai), abs(bj - aj)) * 2; if (!n) return true;
  const step = hypot(bi - ai, bj - aj) * g.C / n; let sum = 0;
  for (let k = 1; k < n; k++) {
    const fi = ai + (bi - ai) * k / n, fj = aj + (bj - aj) * k / n, id0 = Math.round(fj) * nx + Math.round(fi);
    for (const id of [id0, floor(fj) * nx + floor(fi), ceil(fj) * nx + ceil(fi)]) if (g.blk[id]) return false;
    const c = cellCost(g, id0); sum += c * step;
    if (lim == null ? c > cm + .01 : sum > lim) return false;
  }
  return true;
}
// 칸 경로를 꺾이는 곳만 남긴 점 목록으로 (값을 아는 끈 당기기)
function pull(g, P, gs) {
  if (P.length < 3) return P;
  const out = [P[0]]; let a = 0;
  while (a < P.length - 1) { let b = P.length - 1; while (b > a + 1 && !los(g, P[a], P[b], gs ? (gs[P[b]] - gs[P[a]]) * 1.03 + .5 : void 0)) b--; out.push(P[b]); a = b; }
  return out;
}
const xzOf = (g, id) => { const i = id % g.nx; return [g.x0 + i * g.C, g.z0 + (id - i) / g.nx * g.C]; };

/** 길 찾기. o.grid가 이 구간을 덮으면 다시 쓰고(막힘 표시가 남아 있다), 아니면 새로 그린다. */
export async function plan(G, sx, sz, tx, tz, o = {}) {
  const d = hypot(tx - sx, tz - sz), M = 30 + min(90, d * .25);
  let g = o.grid;
  const covers = g && min(sx, tx) - 8 >= g.x0 && min(sz, tz) - 8 >= g.z0 && max(sx, tx) + 8 <= g.x0 + (g.nx - 1) * g.C && max(sz, tz) + 8 <= g.z0 + (g.nz - 1) * g.C;
  if (!covers) {
    const x0 = min(sx, tx) - M, z0 = min(sz, tz) - M, x1 = max(sx, tx) + M, z1 = max(sz, tz) + M, C = max(1, sqrt((x1 - x0) * (z1 - z0) / 300000));
    g = await buildGrid(G, x0, z0, x1, z1, C, o.budget ?? 4);
  }
  for (const [x, z, r] of g.dyn) { const c = cellOf(g, x, z); if (c < 0) continue; const ci = c % g.nx, cj = (c - ci) / g.nx, k = ceil(r / g.C); for (let j = cj - k; j <= cj + k; j++) for (let i = ci - k; i <= ci + k; i++) if (i >= 0 && j >= 0 && i < g.nx && j < g.nz && (i - ci) ** 2 + (j - cj) ** 2 <= k * k) g.blk[j * g.nx + i] = 1; }
  const s = nearestFree(g, cellOf(g, sx, sz), 12), t = nearestFree(g, cellOf(g, tx, tz), o.goalR ?? 40);
  if (s < 0 || t < 0) return { pts: [[tx, tz]], ok: false, part: true, grid: g };
  const r = await astar(g, s, t, o.budget ?? 4);
  const pts = pull(g, r.path, r.gs).map(id => xzOf(g, id));
  pts[0] = [sx, sz];
  return { pts, ok: r.ok, part: !r.ok, grid: g, end: xzOf(g, t) };
}

/**
 * 걷기 도우미: 경로를 따라 가상 W 키와 카메라 방향으로 걷는다. 막히면(사람, 차, 소품) 그 자리를 막힘으로 표시하고 다시 찾는다.
 * go(x, z, { r }) -> Promise<'arrived'|'stopped'|'failed'>, step(dt)는 프레임마다 부른다.
 */
export function walker(G, wo = {}) {
  const st = G.st, keys = G.keys;
  let job = null, w = false;
  const press = v => { if (v && !w) { keys.add('KeyW'); w = true; } else if (!v && w) { keys.delete('KeyW'); w = false; } };
  const end = res => { const j = job; job = null; press(false); j?.done(res); };
  async function replan(j) {
    j.busy = true;
    const p = st.pos, r = await plan(G, p.x, p.z, j.x, j.z, { grid: j.grid, goalR: j.goalR, budget: wo.budget });
    if (job !== j) return;
    j.grid = r.grid; j.pts = r.pts.length > 1 ? r.pts : [r.pts[0], r.end || [j.x, j.z]]; j.i = 1; j.part = r.part; j.end = r.part ? j.pts[j.pts.length - 1] : r.end; j.busy = false; j.lp = [p.x, p.z]; j.st = 0; // 끝까지 못 가는 길이면 갈 수 있는 마지막 점이 끝
  }
  return {
    get on() { return !!job; }, get job() { return job; }, get waiting() { return !!job?.wait; },
    go(x, z, o = {}) {
      if (job) end('stopped');
      return new Promise(done => { job = { x, z, r: o.r ?? 2, goalR: o.goalR, done, pts: null, i: 1, st: 0, stuck: 0, lp: null, busy: false, grid: null }; void replan(job); });
    },
    stop() { if (job) end('stopped'); },
    step(dt) {
      const j = job; if (!j) return;
      if (st.mode !== 'walk') return end('stopped');
      const p = st.pos, dGoal = hypot(j.x - p.x, j.z - p.z);
      if (dGoal <= j.r) return end('arrived');
      if (j.busy || !j.pts) { press(false); return; }
      // 갈 수 있는 끝(목적지가 건물 안이면 그 앞 칸)에 닿으면 도착으로 친다
      if (j.end && hypot(j.end[0] - p.x, j.end[1] - p.z) < 1.4 && j.i >= j.pts.length - 1) return end(j.part ? 'failed' : 'arrived');
      while (j.i < j.pts.length - 1 && hypot(j.pts[j.i][0] - p.x, j.pts[j.i][1] - p.z) < 1.3) j.i++;
      // 다음 꺾임점이 곧게 보이면 바로 그쪽으로 (지나쳐 되돌아오지 않게)
      if (j.i < j.pts.length - 1 && j.grid) { const a = cellOf(j.grid, p.x, p.z), b = cellOf(j.grid, ...j.pts[j.i + 1]); if (a >= 0 && b >= 0 && !j.grid.blk[a] && los(j.grid, a, b)) j.i++; }
      const [wx, wz] = j.pts[j.i], want = atan2(wx - p.x, wz - p.z) - PI;
      let dy = want - st.camYaw; dy = atan2(Math.sin(dy), Math.cos(dy));
      st.camYaw += max(-1, min(1, dy)) * min(1, dt * 7); // 사람처럼 부드럽게 돈다
      // 보행 신호: 보도에서 찻길(횡단보도 판 포함)로 막 들어서려 할 때, 건너는 방향의 보행등이 빨강이면 연석에서 기다린다.
      //   신호는 교통 모듈의 그 교차로 신호(시민 보행자와 같은 규칙, traffic.pedGo). 이미 건너는 중이면 깜빡여도 마저 건넌다. 신호 없는 곳은 그냥 건넌다
      if (j.grid) {
        const g = j.grid, here = cellOf(g, p.x, p.z), fx = -Math.sin(st.camYaw), fz = -Math.cos(st.camYaw), ahead = cellOf(g, p.x + fx * 1.4, p.z + fz * 1.4), onR = k => k === 1 || k === 3, car = id => g.kind[id] === 3 || g.kind[id] === 1 && cellCost(g, id) > 2; // 골목(값 1.35)은 신호를 보지 않는다
        if (here >= 0 && ahead >= 0 && !onR(g.kind[here]) && car(ahead)) {
          const dx = wx - p.x, dz = wz - p.z, L = hypot(dx, dz) || 1, mx = p.x + dx / L * min(L, 10), mz = p.z + dz / L * min(L, 10);
          const tr = G.traffic, go = typeof tr?.pedGo !== 'function' || tr.pedGo(mx, mz, dx / L, dz / L);
          if (!go && (j.wt = (j.wt || 0) + dt) < 75) { press(false); j.wait = 1; j.st = 0; j.lp = [p.x, p.z]; return; }
        } else if (onR(g.kind[here] ?? 0)) j.wt = 0;
        j.wait = 0;
      }
      press(abs(dy) < 1.3); // 뒤로 돌 때는 멈춰서 돈다
      if ((j.st += dt) > 1.2) {
        const mv = j.lp ? hypot(p.x - j.lp[0], p.z - j.lp[1]) : 9; j.lp = [p.x, p.z]; j.st = 0;
        if (w && mv < .5) {
          // 막혔다: 바로 앞(1.2m)을 잠시 막힘으로 표시하고 다시 찾는다. 네 번 넘게 막히면 실패로 돌려준다(부른 쪽이 정한다)
          if (++j.stuck > 4) return end('failed');
          j.grid?.dyn.push([p.x - Math.sin(st.camYaw) * 1.2, p.z - Math.cos(st.camYaw) * 1.2, .9]);
          void replan(j);
        } else if (mv > 2) j.stuck = max(0, j.stuck - 1);
      }
    },
  };
}
