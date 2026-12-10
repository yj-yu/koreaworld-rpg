// 워커 전용 입체 도로 구조물: 보행 육교 상판, 계단, 산악 터널 입구 (scripts/build-road-structures.mjs가 굽는 public/data/road-structures.bin)
// 워커 코어 예산(15.5 KB) 밖의 지연 모듈: init에 데이터가 있을 때만 워커가 불러온다.
// 청크마다: 첫 점(터널은 각 입구)이 이 청크에 든 구조물만 그리고, 육교,계단 위로는 걸을 수 있게 길(ys) 목록을 돌려준다.
// 같은 자리의 평면 보행로(c >= 6)는 감춘다(차도 위를 납작하게 가로지르던 육교 띠 제거).
const { min, max, hypot, ceil, abs } = Math;
const dir = (a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], L = hypot(dx, dz) || 1; return [dx / L, dz / L, L]; };
const segD = (x, z, a, b) => {
  const dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz, t = L ? max(0, min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L)) : 0;
  return hypot(x - a[0] - t * dx, z - a[1] - t * dz);
};
const polyD = (x, z, P) => { let d = 1e9; for (let i = 1; i < P.length; i++) d = min(d, segD(x, z, P[i - 1], P[i])); return d; };

const lin = c => c.map(v => v ** 2.2);
let box, ht, TB;
// I: 워커 init 자료(structs, tables), box, ht: 워커 전역 함수(지연 모듈이라 순환 import 대신 init 때 받는다)
export function mk(I, b, h) {
  box = b; ht = h; TB = I.tables;
  const dv = new DataView(I.structs), items = [];
  for (let k = 0, n = dv.getUint32(4, true), o = 8; k < n; k++) {
    const t = dv.getUint8(o), w = dv.getUint8(o + 1) / 10, m = dv.getUint16(o + 2, true), P = [], Y = [];
    o += 4;
    for (let i = 0; i < m; i++, o += 10) { P.push([dv.getInt32(o, true) / 10, dv.getInt32(o + 4, true) / 10]); Y.push(dv.getInt16(o + 8, true) / 10); }
    let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
    for (const [x, z] of P) { x0 = min(x0, x); x1 = max(x1, x); z0 = min(z0, z); z1 = max(z1, z); }
    items.push({ t, w, P, Y, bb: [x0 - 4, z0 - 4, x1 + 4, z1 + 4] });
  }
  // SM 대입과 같은 작업 안에서 ready를 보내므로 첫 build 전에 준비가 끝난다
  self.postMessage({ type: 'ready' });
  return (ch, ...X) => build(items, ch, X);
}

// 폴리라인 위 거리 s의 점, 방향, 높이
function along(P, Y, s) {
  let i = 1, acc = 0;
  for (; i < P.length - 1; i++) { const L = dir(P[i - 1], P[i])[2]; if (acc + L >= s) break; acc += L; }
  const [ux, uz, L] = dir(P[i - 1], P[i]), t = min(1, max(0, (s - acc) / L));
  return [P[i - 1][0] + ux * L * t, P[i - 1][1] + uz * L * t, Y[i - 1] + (Y[i] - Y[i - 1]) * t, ux, uz];
}
const plen = P => { let L = 0; for (let i = 1; i < P.length; i++) L += dir(P[i - 1], P[i])[2]; return L; };
// 상판,계단 점을 1 m 간격으로 (extrude, ribbon이 노면 높이를 점마다 읽음)
function dense(P, Y, step) {
  const L = plen(P), n = max(1, ceil(L / step)), Q = [], H = [];
  for (let k = 0; k <= n; k++) { const a = along(P, Y, L * k / n); Q.push([a[0], a[1]]); H.push(a[2]); }
  return [Q, H];
}

// 워커 ribbon, extrude와 같은 정점 규약(B.v(x, y, z, 법선, 색, det, u, v), B.q)으로 점마다 높이 Y를 받는 판
const segN = (P, i) => { const [ux, uz] = dir(P[i ? i - 1 : 0], P[i + 1 < P.length ? i + 1 : i]); return [-uz, ux]; };
function ribbon(B, P, w, Y, col) {
  let prev = -1, arc = 0;
  for (let i = 0; i < P.length; i++) {
    if (i) arc += dir(P[i - 1], P[i])[2];
    const [nx, nz] = segN(P, i), [px, pz] = P[i], row0 = B.p.length / 3;
    for (const f of [1, -1]) B.v(px + nx * w * .5 * f, Y[i], pz + nz * w * .5 * f, 0, 1, 0, col, 0, w * .1 * f, arc * .2);
    if (prev >= 0) B.q(prev + 1, row0 + 1, row0, prev);
    prev = row0;
  }
}
function extrude(B, P, Y, prof, col) {
  for (let e = 0; e + 1 < prof.length; e++) {
    const [oa, ya] = prof[e], [ob, yb] = prof[e + 1], [ny, n0] = dir([oa, ya], [ob, yb]), no = -n0;
    let prev = -1, arc = 0;
    for (let i = 0; i < P.length; i++) {
      if (i) arc += dir(P[i - 1], P[i])[2];
      const [nx, nz] = segN(P, i), [px, pz] = P[i], fnx = nx * no, fnz = nz * no, k = .72 + .16 * ny + .1 * abs(fnx), sh = col.map(v => v * k);
      const V = (o, y, u) => B.v(px + nx * o, Y[i] + y, pz + nz * o, fnx, ny, fnz, sh, -1, u, arc);
      const va = V(oa, ya, 0), vb = V(ob, yb, 1);
      if (prev >= 0) B.q(prev, prev + 1, vb, va);
      prev = va;
    }
  }
}

function build(items, ch, [B, ways]) {
  const near = !!ways, rib = (...a) => ribbon(B, ...a), ext = (...a) => extrude(B, ...a);
  // 땅 위 차도(동네길 이상, 교량 제외) 위에는 육교 기둥을 세우지 않는다
  const onGround = (x, z, pad) => ways.some(r => r.c <= 4 && !r.b && r.pts.some((p, i) => i && segD(x, z, r.pts[i - 1], p) < r.w * .5 + pad));
  const cx0 = ch.tx * 500, cz0 = ch.tz * 500, inCh = p => p[0] >= cx0 && p[0] < cx0 + 500 && p[1] >= cz0 && p[1] < cz0 + 500;
  const mine = items.filter(it => it.bb[2] >= cx0 - 60 && it.bb[0] <= cx0 + 560 && it.bb[3] >= cz0 - 60 && it.bb[1] <= cz0 + 560);
  const out = [];
  if (!mine.length || !near && mine.every(it => it.t < 2)) return;
  // 워커는 roadSegs를 ways.filter로 만든다: 이 청크의 ways 배열에서만 상판,계단 길을 덧붙여 돌려준다(본 루프가 평면 띠로 다시 그리지 않게 ways에는 넣지 않음)
  if (near) ways.filter = f => [...ways, ...out].filter(f);
  const steel = TB[11], rail = TB[9], conc = TB[15], dark = [.012, .012, .014];
  const rails = (P, Y, hw, h) => { for (const s of [1, -1]) { const a = s > 0 ? hw - .08 : -hw, b = s > 0 ? hw : .08 - hw; ext(P, Y, [[a, 0], [a, h], [b, h], [b, 0]], rail); } };

  if (near) {
    // 평면 보행로 감추기: 모든 구간 중점이 육교,계단 중심선 가까이
    const walk = mine.filter(it => it.t < 2);
    for (const r of ways) if (r.c >= 6 && r.pts.length > 1 && r.pts.every((p, i) => !i || walk.some(it => polyD((p[0] + r.pts[i - 1][0]) / 2, (p[1] + r.pts[i - 1][1]) / 2, it.P) < it.w * .5 + 1.4))) { r.c = 9; r.pts = [r.pts[0]]; }
  }
  for (const it of mine) {
    const { t, w, P, Y } = it, hw = w * .5;
    if (t == 2) {
      // 터널 입구: 양 끝 각각 [입구, 안쪽 12 m]
      for (const [p, q, y] of [[P[0], P[1], Y[0]], [P[3], P[2], Y[3]]]) {
        if (!inCh(p)) continue;
        const [ux, uz] = dir(p, q), nx = -uz, nz = ux, W = w + 1.2, H = 6.4, at = (s, o) => [p[0] + ux * s + nx * o, p[1] + uz * s + nz * o];
        const hb = (s, o, y0, a, h, d, c) => { const [x, z] = at(s, o); box(B, x, y0, z, a, h, d, c, ux, uz, -1); };
        hb(-.3, 0, y + H, 1.4, 3.6, W + 9, conc);                  // 상부 면벽
        for (const s of [1, -1]) hb(-.3, s * (W / 2 + 2.25), y - 1.5, 1.4, H + 1.5, 4.5, conc); // 좌우 면벽
        hb(7, 0, y + H - .2, 13, 1.4, W + 2, TB[8]);               // 갱문 후드 지붕
        for (const s of [1, -1]) hb(7, s * (W / 2 + .5), y - 1, 13, H + .8, 1, TB[8]);
        hb(7.4, 0, y - .5, 13.2, H + .3, W, dark);                  // 어두운 갱 안
        if (near) for (const s of [1, -1]) hb(-1.1, s * (W / 2 - .6), y + H - .9, .2, .35, .9, [.9, .78, .4]); // 입구 조명
      }
      continue;
    }
    if (!near || !inCh(P[0])) continue;
    const [Q, H] = dense(P, Y, t ? .5 : 1.2);
    out.push({ c: 7, w, b: true, pts: Q, ys: H });
    if (t == 0) {
      // 육교 상판: 노면, 강재 거더, 난간, 기둥
      rib(Q, w, H, lin(TB[4][6]));
      ext(Q, H, [[hw, -.02], [hw, -1], [-hw, -1], [-hw, -.02]], steel);
      rails(Q, H, hw, 1.3);
      const L = plen(Q), n = max(1, ceil((L - 1.6) / 24));
      for (let k = 0; k <= n; k++) {
        const [x, z, y, ux, uz] = along(Q, H, .8 + (L - 1.6) * k / n), g = ht(x, z);
        if (y - g < 2.5 || onGround(x, z, .8)) continue;
        box(B, x, y - 1.45, z, .8, .45, w, steel, ux, uz, -1);
        for (const o of w >= 3.4 ? [-hw + .4, hw - .4] : [0]) box(B, x - uz * o, g - .3, z + ux * o, .55, y - 1.15 - g, .55, steel, ux, uz, -1);
      }
    } else {
      // 계단: 경사 받침보 + 디딤판(30 cm) + 난간
      ext(Q, H.map(y => y - .12), [[hw, 0], [hw, -.4], [-hw, -.4], [-hw, 0]], steel);
      const L = plen(Q);
      for (let s = .15; s < L; s += .3) {
        const [x, z, y, ux, uz] = along(Q, H, s);
        if (y - ht(x, z) > .1) box(B, x, y - .2, z, .32, .22, w, conc, ux, uz, -1);
      }
      rails(Q, H, hw, 1.1);
      const m = along(Q, H, L * .5), g = ht(m[0], m[1]);
      if (m[2] - g > 2.4) box(B, m[0], g - .3, m[1], .5, m[2] - .5 - g, .5, steel, m[3], m[4], -1);
    }
  }
}
