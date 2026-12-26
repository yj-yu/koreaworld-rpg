// 곧은 구간의 레일을 5 m 조각 대신 긴 한 조각으로 잇는다. 사이 점들이 두 끝을 이은 직선에서 8 mm 안(가로, 높이 모두)일 때만 이으므로 보이는 모양은 같다.
export const RUN_TOL = .008, RUN_MAX = 40;

// S: 선로 점 [x, z, y, 상태, 거리], key(i): i번째 칸의 종류(0이면 레일 없음), rise(s): 점 높이에 더할 값, cut(s): 다르면 잇지 않는 표시(역사 그늘 안팎)
// 돌려주는 값: [첫 점, 끝 점, 종류] 목록
export function railRuns(S, key, rise, cut) {
  const out = [];
  for (let i = 0; i + 1 < S.length;) {
    const k = key(i); let j = i + 1;
    if (!k) { i = j; continue; }
    const a = S[i], ya = a[2] + rise(a), c = cut(a);
    if (cut(S[j]) === c) grow: while (j + 1 < S.length && key(j) === k && cut(S[j + 1]) === c) {
      const b = S[j + 1], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), dy = b[2] + rise(b) - ya;
      if (L > RUN_MAX) break;
      for (let m = i + 1; m <= j; m++) {
        const s = S[m], u = s[0] - a[0], v = s[1] - a[1], t = (u * dx + v * dz) / (L * L);
        if (!(t > 0 && t < 1) || Math.abs(u * dz - v * dx) > RUN_TOL * L || Math.abs(ya + dy * t - s[2] - rise(s)) > RUN_TOL) break grow;
      }
      j++;
    }
    out.push([i, j, k]); i = j;
  }
  return out;
}

// 노반과 고가 상판: 칸마다 같은 순서로 놓인 띠(네모의 앞 두 점은 칸 시작, 뒤 두 점은 칸 끝)를 이웃 칸과 잇는다.
// 한 칸의 띠를 모두 같은 마디에서 끊으므로 띠 사이에 틈이 생기지 않는다. 색이 다르거나 무늬 좌표가 고르지 않으면 잇지 않는다.
// spans: [첫 꼭짓점, 끝 꼭짓점, 앞 칸과 이어지면 1] 목록. 버릴 꼭짓점에 1을 적은 배열을 돌려준다. 남는 꼭짓점은 P, A에서 바로 고친다
export function* mergeSpans(P, C, A, spans, tick) {
  const dead = new Uint8Array(P.length / 3);
  // 난간 기둥처럼 칸 시작에만 서는 네모는 그대로 둔다
  const strips = ([v0, v1]) => { const q = []; for (let v = v0; v < v1; v += 4) if (Math.hypot(P[3 * v] - P[3 * v + 9], P[3 * v + 2] - P[3 * v + 11]) > .5) q.push(v); return q; };
  const same = (u, v) => Math.abs(C[3 * u] - C[3 * v]) + Math.abs(C[3 * u + 1] - C[3 * v + 1]) + Math.abs(C[3 * u + 2] - C[3 * v + 2]) < .5;
  // 꼭짓점 v가 a에서 b로 가는 직선 위인가(자리와 무늬 좌표)
  const on = (a, b, v) => {
    const dx = P[3 * b] - P[3 * a], dy = P[3 * b + 1] - P[3 * a + 1], dz = P[3 * b + 2] - P[3 * a + 2], L = dx * dx + dy * dy + dz * dz;
    const x = P[3 * v] - P[3 * a], y = P[3 * v + 1] - P[3 * a + 1], z = P[3 * v + 2] - P[3 * a + 2], t = (x * dx + y * dy + z * dz) / L;
    return t > 0 && t < 1 && L < RUN_MAX * RUN_MAX && (x - dx * t) ** 2 + (y - dy * t) ** 2 + (z - dz * t) ** 2 < RUN_TOL * RUN_TOL
      && Math.abs(A[2 * a] + (A[2 * b] - A[2 * a]) * t - A[2 * v]) < .03 && Math.abs(A[2 * a + 1] + (A[2 * b + 1] - A[2 * a + 1]) * t - A[2 * v + 1]) < .03;
  };
  let run = [];
  const close = () => {
    if (run.length > 1) {
      const F = run[0], E = run[run.length - 1];
      F.forEach((f, k) => { for (const [to, from] of [[f + 2, E[k] + 2], [f + 3, E[k] + 3]]) { for (let c = 0; c < 3; c++) P[3 * to + c] = P[3 * from + c]; A[2 * to] = A[2 * from]; A[2 * to + 1] = A[2 * from + 1]; } });
      for (let r = 1; r < run.length; r++) for (const v of run[r]) dead.fill(1, v, v + 4);
    }
  };
  for (let i = 0; i < spans.length; i++) {
    if (!(i & 63) && tick()) yield;
    const q = strips(spans[i]), F = run[0], prev = run[run.length - 1];
    const joins = spans[i][2] && F && q.length === F.length && q.every((v, k) => {
      const f = F[k], b0 = v + 3, b1 = v + 2;
      if (!same(f, f + 3) || !same(f + 1, f + 2) || !same(f, v) || !same(f + 1, v + 1) || !same(v, b0) || !same(v + 1, b1)) return false;
      if (Math.abs(P[3 * v] - P[3 * prev[k] + 9]) + Math.abs(P[3 * v + 1] - P[3 * prev[k] + 10]) + Math.abs(P[3 * v + 2] - P[3 * prev[k] + 11]) > .02) return false;
      for (let r = 1; r < run.length; r++) if (!on(f, b0, run[r][k]) || !on(f + 1, b1, run[r][k] + 1)) return false;
      return on(f, b0, v) && on(f + 1, b1, v + 1);
    });
    if (joins) run.push(q); else { close(); run = [q]; }
  }
  close();
  return dead;
}

// 버린 꼭짓점을 빼고 형식 배열로 옮긴다
export function* pack(P, N, C, A, I, dead, tick) {
  const n = dead.length, to = new Uint32Array(n); let m = 0;
  for (let v = 0; v < n; v++) if (!dead[v]) to[v] = m++;
  const fP = new Float32Array(m * 3), fN = new Float32Array(m * 3), fC = new Uint8Array(m * 3), fA = new Float32Array(m * 2);
  for (let v = 0; v < n; v++) {
    if (!(v & 4095) && tick()) yield;
    if (dead[v]) continue;
    const o = to[v];
    for (let c = 0; c < 3; c++) { fP[3 * o + c] = P[3 * v + c]; fN[3 * o + c] = N[3 * v + c]; fC[3 * o + c] = C[3 * v + c]; }
    fA[2 * o] = A[2 * v]; fA[2 * o + 1] = A[2 * v + 1];
  }
  let k = 0; for (let t = 0; t < I.length; t += 3) if (!dead[I[t]]) k += 3;
  yield;
  const fI = new (m > 65535 ? Uint32Array : Uint16Array)(k); k = 0;
  for (let t = 0; t < I.length; t += 3) if (!dead[I[t]]) { fI[k++] = to[I[t]]; fI[k++] = to[I[t + 1]]; fI[k++] = to[I[t + 2]]; }
  return { fP, fN, fC, fA, fI };
}
