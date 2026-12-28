// 지방 아파트 단지 동 사이 빈 마당 채우기(대전 둔산, 광주 상무): 두 줄 주차장(아스팔트 판 + 칸 선)과 단지 놀이터 더. 절차적 추정(실측 아님: 주차장,놀이터 자리 데이터 없음)
//   public/props/apt-grounds.js는 판상 동(높이 12~45 m, 판 모양)만 단지로 보고 동마다 앞뒤 한 줄 주차, 단지마다 놀이터 하나라, 둔산,상무의 탑상,고층 동 단지와 큰 단지 동 사이 땅이 비었음
// 자리(DISTRICTS, 추정 원): 청크 가운데가 원 + 300 m 안인 지방 청크(manifest에 없는 청크)만
// 동: k = 1, 꼭짓점 4+, 높이(옥상 − 꼭짓점 평균 지반) 12~160 m, 넓이 120 m² 이상(탑상,판상 모두). 축 = 가장 긴 변. 단지 = 이 청크 동 중 가운데 90 m 안끼리 이어진 묶음(동 2개+)
// 빈 땅: apt-grounds.js 배치(같은 ctx로 다시 돌린 상자들, 각 상자 + 0.8 m), src/civic-props.js 단지 주차 선 자리(아파트 20 m+ 북향 변 앞 0~9.5 m 띠)와 이 모듈이 놓은 판 밖, 건물(변까지 2 m) 밖, 길(등급 ≤ 6) 1.2 m 밖
// 후보: 단지 상자 + 20 m 안 4 m 격자점 중 이 청크 안,빈 땅(해시 순서). 방향 = 가장 가까운 동 축(안 되면 90도)
//   놀이터: 단지 놀이터(apt-grounds 것 포함, 단지 상자 안)가 동 6개마다 하나보다 적으면 13 × 10 m(25점 + 1 m 격자)가 빈 땅, 지반이 맞춘 평면(기울기 ≤ 8 %)에서 0.08 m 안일 때, apt-grounds와 같은 모양(12 × 9 고무판, 그네, 미끄럼틀, 시소, 스프링 말 2, 의자)
//   주차장: 칸 n = 10 → 4(한 줄), 판 (2.5 n + 1) × 16.4 m(칸 5 m 두 줄 + 가운데 통로 6 m + 가 0.2 m)가 1.25 m 격자(가장자리 포함)로 빈 땅, 지반이 맞춘 평면(기울기 ≤ 8 %)에서 0.1 m 안
//     (단지 안 진입로는 길 자료에 없어 길 거리는 안 봄) 단지마다 ceil(동 수 × 1.5)개까지. 판은 그 평면을 따라 기울이고 윗면 = 평면 + 가장 나온 표본 + 0.04(옆면이 땅 위로 많아야 0.24 m, 보통 0.1 m 밑), 칸 선,칸도 그 면 위(0.08 × 5 m) 두 줄 + 통로 쪽 끝선
// 주차 칸 자리는 scene.userData.aptStalls(청크 키 + '#lots')로 교통에 넘김(src/traffic/index.js가 apt-grounds 칸과 같이 세운 차로 채움, 추정)
// 메시 1개(DC +1): 단위 상자(Lambert + instanceColor, 기울기 p(로컬 x), ro(로컬 z)). 충돌체 없음. 새 재질 없음
// 번들 밖 모듈(public/props, totalJS 밖): src/street-props-bundle.js가 처음 쓸 때 URL로 받아 make(L).create(o)
import { make as makeGrounds } from './apt-grounds.js';
import { playgroundsRound, waitForPlaygrounds } from '../grounds/playgrounds/real.js';
import { standingRound, waitForStanding } from '../grounds/standing/real.js';
// [id, 위도, 경도, 반경 m] 추정(둔산 신도시 아파트 단지, 상무 신도시 아파트 단지 범위)
export const DISTRICTS = [['dunsan', 36.3545, 127.3835, 1700], ['sangmu', 35.1495, 126.8525, 1500]];
export function make(L) {
  const { THREE, createStreetProps, pip, isBldg, run, warm, mergeParts, hash } = L;
  const { max: Mmax, min: Mmin, atan2: Matan2, hypot: Mhypot, floor: Mfloor, ceil: Mceil, cos: Mcos, sin: Msin, abs: Mabs, round: Mround, PI } = Math;
  const lin = c => c.map(v => v ** 2.2);
  // 색은 apt-grounds.js와 같음
  const ASPH = lin([0.36, 0.36, 0.37]), LINE = lin([0.92, 0.92, 0.9]), RUB = lin([0.62, 0.3, 0.24]), YEL = lin([0.92, 0.76, 0.2]), RED = lin([0.78, 0.18, 0.15]);
  const BLU = lin([0.2, 0.42, 0.78]), STEEL = lin([0.6, 0.6, 0.62]), WOOD = lin([0.55, 0.38, 0.22]), RIDE = [[0.3, 0.7, 0.3], [0.95, 0.55, 0.15]].map(lin);
  const AG = makeGrounds(L);
  const clusterRadius = 90;
  const isKr = (o, { tx, tz }) => !!o.manifest?.chunks && !o.manifest.chunks[tx + ',' + tz];
  const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = Mmax(0, Mmin(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Mhypot(x - ax - t * dx, z - az - t * dz); };
  const circlesOf = o => { const O = o.manifest?.origin; return O ? DISTRICTS.map(([id, la, lo, r]) => ({ id, x: (lo - O.lon) * O.kx, z: -(la - O.lat) * O.kz, r })) : []; };
  // 동 판정(탑상 포함): [축 ux, uz, 가운데 x, z] 또는 null
  const blockOf = (b, H) => {
    if (b.k !== 1 || !isBldg(b) || !(b.pts?.length >= 8)) return null;
    const P = b.pts, n = P.length >> 1;
    let bl = 0, ux = 1, uz = 0, gs = 0, sx = 0, sz = 0, ar = 0;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, dx = P[j * 2] - P[i * 2], dz = P[j * 2 + 1] - P[i * 2 + 1], l = Mhypot(dx, dz);
      if (l > bl) { bl = l; ux = dx / l; uz = dz / l; }
      gs += H(P[i * 2], P[i * 2 + 1]); sx += P[i * 2]; sz += P[i * 2 + 1]; ar += P[i * 2] * P[j * 2 + 1] - P[j * 2] * P[i * 2 + 1];
    }
    const h = b.top - gs / n;
    return h < 12 || h > 160 || Mabs(ar) / 2 < 120 ? null : { b, ux, uz, cx: sx / n, cz: sz / n };
  };
  // 반환 [{ x, y, z, yaw, s, col, p?, ro? }], 기록 placeSteps.last = { complexes, lots: [{ x, z, n, yaw }], stalls: [{ x, z, y, yaw }], playgrounds: [{ x, z }], agPlaygrounds }
  function* placeSteps(ctx) {
    const { tx, tz, coll: own, bAt, rd, H, mk = [] } = ctx, C0 = 500, cxm = (tx + 0.5) * C0, czm = (tz + 0.5) * C0;
    const rec = { complexes: [], lots: [], stalls: [], playgrounds: [], agPlaygrounds: 0 };
    placeSteps.last = rec;
    if (!mk.some(m => Mhypot(cxm - m.x, czm - m.z) <= m.r + 300)) return [];
    const out = [], push = (x, y, z, yaw, s, col, p, ro) => out.push({ x, y, z, yaw, s, col, ...(p ? { p } : {}), ...(ro ? { ro } : {}) });
    // apt-grounds 배치(같은 ctx)를 1 m 칸 점유로
    const occ = new Set(), key = (i, j) => i * 65536 + j;
    const mark = (x, z, yaw, hx, hz) => { const c = Mcos(yaw), s = Msin(yaw), R = Mhypot(hx, hz); for (let i = Mfloor(x - R); i <= Mceil(x + R); i++) for (let j = Mfloor(z - R); j <= Mceil(z + R); j++) { const dx = i + 0.5 - x, dz = j + 0.5 - z, u = dx * c - dz * s, v = dx * s + dz * c; if (Mabs(u) <= hx && Mabs(v) <= hz) occ.add(key(i, j)); } };
    const ag = yield* AG.placeSteps(ctx), agL = AG.placeSteps.last;
    for (const it of ag) if (it.s[0] * it.s[2] > 0.05) mark(it.x, it.z, it.yaw, it.s[0] / 2 + 0.8, it.s[2] / 2 + 0.8);
    // src/civic-props.js 단지 안 주차 선(아파트 k < 2 동, 20 m+ 북향 변 앞 3.5~8.5 m)과 안 겹치게: 그런 변 앞 0~9.5 m 띠를 점유로
    for (const b of own) {
      if (!(b.k < 2) || !isBldg(b)) continue;
      const P = b.pts, n = P.length >> 1;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, ax = P[i * 2], az = P[i * 2 + 1], dx = P[j * 2] - ax, dz = P[j * 2 + 1] - az, l = Mhypot(dx, dz);
        if (l < 20) continue;
        let nx = dz / l, nz = -dx / l;
        if (pip(ax + dx / 2 + nx, az + dz / 2 + nz, P)) { nx = -nx; nz = -nz; }
        if (nz >= -0.5) continue;
        mark(ax + dx / 2 + nx * 4.75, az + dz / 2 + nz * 4.75, Matan2(-dz, dx), l / 2 + 0.5, 4.75);
      }
    }
    yield;
    // bAt(x, z)는 상자 + 0.4 m가 점을 덮는 건물만 줌: pad만큼 떨어진 네 점도 물어 합침
    const nearB = (x, z, pad) => { const seen = new Set(); for (const [dx, dz] of [[0, 0], [pad, 0], [-pad, 0], [0, pad], [0, -pad]]) for (const o of bAt(x + dx, z + dz)) { if (seen.has(o) || !isBldg(o)) continue; seen.add(o); if (pip(x, z, o.pts)) return true; const P = o.pts; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if (segD(x, z, P[j], P[j + 1], P[i], P[i + 1]) < pad) return true; } return false; };
    // mapped playgrounds (OSM) stay free and count among those an estate has
    const real = playgroundsRound(cxm, czm, 450), things = standingRound(cxm, czm, 450);
    const free = (x, z, pb = 2) => !real.covers(x, z, 1) && !things.covers(x, z, .5) && !occ.has(key(Mfloor(x), Mfloor(z))) && !rd(x, z, 1.2, 6) && !nearB(x, z, pb);
    // 동,단지
    const A = [];
    let k = 0;
    for (const b of own) { if (++k % 64 === 0) yield; const f = blockOf(b, H); if (f) A.push(f); }
    const grp = A.map((_, i) => i), root = i => grp[i] === i ? i : (grp[i] = root(grp[i]));
    for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) if (Mhypot(A[i].cx - A[j].cx, A[i].cz - A[j].cz) < clusterRadius) grp[root(i)] = root(j);
    const CM = new Map();
    A.forEach((a, i) => { const r = root(i); (CM.get(r) || CM.set(r, []).get(r)).push(a); });
    // 회전 사각형(가운데, 축 u, 반폭 hu, hv)을 step 격자로 검사: 빈 땅이고 지반이 평면에 맞으면 { a, b, c, up, lo }
    //   [gpu-a shots-1213-n 1] 판 윗면을 최고 지반 + 0.06(범위 0.8 m까지)에 두어 낮은 쪽 옆면이 잔디 위로 0.3 m쯤 보였음:
    //   최소제곱 평면 y = a + b u + c v(대칭 격자라 b = Σyu / Σu², c = Σyv / Σv², a = 평균), 표본이 평면에서 sl 안, 기울기 |b|,|c| ≤ 0.08일 때만,
    //   up = 평면 위로 가장 높이 나온 표본(판 윗면 = 평면 + up + 0.04라 땅이 판을 뚫지 않고, 가장자리는 땅 위로 많아야 2 sl + 0.04)
    const fit = (x, z, ux, uz, hu, hv, step, pb, sl) => {
      let lo = Infinity, hi = -Infinity;
      const S = [];
      // 양 가장자리까지 고르게(마지막 점 = 가장자리)
      const nu = Mceil(2 * hu / step), nv = Mceil(2 * hv / step);
      for (let iu = 0; iu <= nu; iu++) for (let iv = 0; iv <= nv; iv++) {
        const u = -hu + 2 * hu * iu / nu, v = -hv + 2 * hv * iv / nv;
        const px = x + ux * u - uz * v, pz = z + uz * u + ux * v;
        if (!free(px, pz, pb)) return null;
        const y = H(px, pz); lo = Mmin(lo, y); hi = Mmax(hi, y); S.push(u, v, y);
      }
      let a = 0, su = 0, sv = 0, uu = 0, vv = 0;
      for (let i = 0; i < S.length; i += 3) { a += S[i + 2]; su += S[i + 2] * S[i]; sv += S[i + 2] * S[i + 1]; uu += S[i] * S[i]; vv += S[i + 1] * S[i + 1]; }
      a /= S.length / 3;
      const b = uu ? su / uu : 0, c = vv ? sv / vv : 0;
      if (Mabs(b) > 0.08 || Mabs(c) > 0.08) return null;
      let up = -Infinity, dn = Infinity;
      for (let i = 0; i < S.length; i += 3) { const r = S[i + 2] - (a + b * S[i] + c * S[i + 1]); up = Mmax(up, r); dn = Mmin(dn, r); }
      return up <= sl && -dn <= sl ? { a, b, c, up, lo } : null;
    };
    // 평면 판 위 점 높이, 기울기(상자 p = 로컬 x축(u) 둘레 = v 기울기, ro = 로컬 z축(v) 둘레 = u 기울기)
    const topAt = (g, u, v, d) => g.a + g.b * u + g.c * v + g.up + d;
    const tilt = g => [-Math.atan(g.c), Math.atan(g.b)];
    for (const cx of CM.values()) {
      if (cx.length < 2) continue;
      yield;
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (const { b } of cx) for (let i = 0; i < b.pts.length; i += 2) { x0 = Mmin(x0, b.pts[i]); x1 = Mmax(x1, b.pts[i]); z0 = Mmin(z0, b.pts[i + 1]); z1 = Mmax(z1, b.pts[i + 1]); }
      x0 -= 20; x1 += 20; z0 -= 20; z1 += 20;
      const inBox = (x, z) => x >= x0 && x <= x1 && z >= z0 && z <= z1;
      const existing = agL.playgrounds.filter(p => inBox(p.x, p.z));
      let pg = existing.length + real.all.filter(([a, b, c, d]) => inBox((a + c) / 2, (b + d) / 2)).length;
      rec.agPlaygrounds += pg;
      const needPg = Mceil(cx.length / 6);
      // When adding a second playground, try the unserved part of the complex first.
      const spread = pg > 0 && pg < needPg;
      // 단지 안 진입로는 길 자료에 없어(둔산,상무 단지 안 후보 90 %가 길 40 m 밖) 길 거리는 보지 않음
      let lots = 0;
      const maxLots = Mceil(cx.length * 1.5);
      const cand = [];
      for (let x = Mfloor(x0 / 4) * 4 + 2; x <= x1; x += 4) for (let z = Mfloor(z0 / 4) * 4 + 2; z <= z1; z += 4) if (Mfloor(x / C0) === tx && Mfloor(z / C0) === tz && free(x, z, 2.5)) {
        const near = spread && existing.some(p => (p.x - x) ** 2 + (p.z - z) ** 2 < clusterRadius * clusterRadius);
        cand.push([hash(x * 0.37, z * 0.53) + (near ? 1 : 0), x, z]);
      }
      cand.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
      rec.complexes.push({ n: cx.length, cand: cand.length });
      for (const [, x, z] of cand) {
        if (pg >= needPg && lots >= maxLots) break;
        if (!free(x, z, 2.5)) continue;
        // 가장 가까운 동 축
        let nb = cx[0], nd = Infinity;
        for (const a of cx) { const d = Mhypot(a.cx - x, a.cz - z); if (d < nd) { nd = d; nb = a; } }
        let done = false;
        for (const [ux, uz] of [[nb.ux, nb.uz], [-nb.uz, nb.ux]]) {
          const yaw = Matan2(-uz, ux), xz = (u, v) => [x + ux * u - uz * v, z + uz * u + ux * v];
          if (pg < needPg) {
            const g = fit(x, z, ux, uz, 6.5, 5, 1, 1.5, 0.08);
            if (g) {
              // 고무판 윗면 = 평면 + up + 0.05(기울임), 기구는 그 점 윗면 높이에 곧게
              const [tp, tr] = tilt(g), th = g.up + 0.05 + 0.3, P = (u, v, y, s, col, p = 0, ro = 0) => { const [px, pz] = xz(u, v); push(px, topAt(g, u, v, 0.05) + y, pz, yaw, s, col, p, ro); };
              push(x, topAt(g, 0, 0, 0.05) - th / 2, z, yaw, [12, th, 9], RUB, tp, tr);
              for (const v of [-1.8, 1.8]) P(-3, v, 1.2, [0.1, 2.4, 0.1], YEL);
              P(-3, 0, 2.4, [0.1, 0.1, 3.8], YEL);
              for (const v of [-0.8, 0.8]) { P(-3, v, 0.5, [0.2, 0.04, 0.45], RED); for (const dv of [-0.2, 0.2]) P(-3, v + dv, 1.45, [0.02, 1.9, 0.02], STEEL); }
              for (const du of [-0.6, 0.6]) for (const dv of [-0.6, 0.6]) P(2.5 + du, dv, 0.8, [0.08, 1.6, 0.08], BLU);
              P(2.5, 0, 1.5, [1.3, 0.08, 1.3], BLU);
              P(2.5 + 0.6 + 1.4, 0, 0.78, [3.2, 0.05, 0.6], RED, 0, -0.49);
              P(0, 3.8, 0.45, [1.6, 0.06, 0.4], WOOD);
              for (const du of [-0.6, 0.6]) P(du, 3.8, 0.22, [0.06, 0.44, 0.36], STEEL);
              P(0.5, -3.3, 0.18, [0.25, 0.36, 0.25], STEEL);
              P(0.5, -3.3, 0.4, [2.8, 0.06, 0.28], YEL, 0, 0.15);
              for (const [i, v] of [[0, -3.2], [1, 3.2]]) { P(-5.2, v, 0.18, [0.08, 0.36, 0.08], STEEL); P(-5.2, v, 0.5, [0.55, 0.3, 0.24], RIDE[i]); P(-4.95, v, 0.75, [0.18, 0.26, 0.18], RIDE[i]); }
              mark(x, z, yaw, 7.5, 6);
              pg++; rec.playgrounds.push({ x, z });
              done = true; break;
            }
          }
          if (lots >= maxLots) continue;
          for (let n = 10; n >= 4 && !done; n--) {
            const Lh = (2.5 * n + 1) / 2, g = fit(x, z, ux, uz, Lh, 8.2, 1.25, 1.5, 0.1);
            if (!g) continue;
            // 아스팔트 판: 윗면 = 평면 + up + 0.04(기울임), 두께 = 그 아래 평면 − 0.1 − 0.3까지(땅 밑으로 묻힘)
            const [tp, tr] = tilt(g), th = g.up + 0.04 + 0.1 + 0.3, top = (u, v) => topAt(g, u, v, 0.04);
            push(x, top(0, 0) - th / 2, z, yaw, [2 * Lh, th, 16.4], ASPH, tp, tr);
            for (const sv of [-1, 1]) {
              // 칸 줄 가운데 v = ±5.6(통로 6 m 양옆 5 m 칸), 칸 사이 선, 통로 쪽 끝선
              for (let i = 0; i <= n; i++) { const u = -2.5 * n / 2 + 2.5 * i, [px, pz] = xz(u, sv * 5.6); push(px, top(u, sv * 5.6) + 0.01, pz, yaw, [0.08, 0.02, 5], LINE, tp, tr); }
              const [ex, ez] = xz(0, sv * 3.05); push(ex, top(0, sv * 3.05) + 0.01, ez, yaw, [2.5 * n, 0.02, 0.08], LINE, tp, tr);
              // 차 머리 = 줄 바깥(통로 반대) 쪽
              const hx = -uz * sv, hz = ux * sv;
              for (let i = 0; i < n; i++) { const u = -2.5 * n / 2 + 2.5 * i + 1.25, [sx, sz] = xz(u, sv * 5.6); rec.stalls.push({ x: sx, z: sz, y: top(u, sv * 5.6), yaw: Matan2(hx, hz) }); }
            }
            mark(x, z, yaw, Lh + 0.8, 9);
            lots++; rec.lots.push({ x, z, n, yaw });
            done = true;
          }
          if (done) break;
        }
      }
    }
    return out;
  }
  // 9000: 둔산 3 × 3 런타임 2440, 반경 420 m 안 청크 12개쯤이면 6000을 넘을 수 있어 apt-grounds와 같게
  const MAX = 9000;
  const create = o => {
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), QP = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), RX = new THREE.Vector3(1, 0, 0), RZ = new THREE.Vector3(0, 0, 1), V = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
    const mk = circlesOf(o);
    const api = createStreetProps({
      ...o, geometry: mergeParts([[new THREE.BoxGeometry(1, 1, 1), [1, 1, 1]]]), maxCount: MAX, radius: [420, 260], move: 60, target: 'coll', col: true,
      // [BLDG-D] 칸 자리를 scene.userData.aptStalls(키 = 청크 + '#lots', apt-grounds 키와 안 겹침)에 남김, 3 km 밖 '#lots' 기록은 지움
      compute: function* (ctx) {
        if (!isKr(o, ctx)) return [];
        yield* waitForPlaygrounds(ctx);
        yield* waitForStanding(ctx);
        const out = yield* placeSteps({ ...ctx, mk }), ud = o.scene?.userData;
        if (ud) {
          const A = ud.aptStalls ||= new Map();
          for (const q of A.keys()) { if (!q.endsWith('#lots')) continue; const [a, b] = q.slice(0, -5).split(',').map(Number); if (Mhypot(a - ctx.tx, b - ctx.tz) * 500 > 3000) A.delete(q); }
          A.set(ctx.tx + ',' + ctx.tz + '#lots', placeSteps.last.stalls); ud.aptStallsV = (ud.aptStallsV | 0) + 1;
        }
        // [gpu-a shots-1213-n 1] 이 모듈 놀이터는 apt-lots 메시 안 상자라 apt-playground 메시로는 안 보임: 자리를 mesh.userData.playgrounds(청크 키 → [{ x, z }])에
        const pgs = api.mesh.userData.playgrounds ||= new Map();
        if (placeSteps.last.playgrounds.length) pgs.set(ctx.tx + ',' + ctx.tz, placeSteps.last.playgrounds); else pgs.delete(ctx.tx + ',' + ctx.tz);
        return out;
      },
      write: (it, i, m) => {
        Q.setFromAxisAngle(UP, it.yaw); if (it.p) Q.multiply(QP.setFromAxisAngle(RX, it.p)); if (it.ro) Q.multiply(QP.setFromAxisAngle(RZ, it.ro));
        m.setMatrixAt(i, M4.compose(V.set(it.x, it.y, it.z), Q, S.set(...it.s)));
        m.setColorAt(i, C.setRGB(...it.col));
      },
    });
    api.mesh.name = 'apt-lots';
    return api;
  };
  return { DISTRICTS, circlesOf, blockOf, placeSteps, place: o => run(placeSteps(o)), create };
}
