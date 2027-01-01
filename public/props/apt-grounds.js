// 지방 1990년대 판상 아파트 단지 마당: 동 앞뒤 주차 칸 선, 단지 놀이터(고무 바닥, 그네, 미끄럼틀, 의자), 단지 입구 경비실(+ 올린 차단기).
//   절차적 추정(실측 아님: 주차장,놀이터,경비실 위치 데이터 없음). 동 판정 = public/props/apt-blocks.js와 같은 규칙(slab)
// 번들 밖 모듈(public/props, totalJS 밖): src/street-props-bundle.js가 처음 쓸 때 URL로 받아 make(L).create(o). 지방 청크(manifest에 없는 청크)만
// 동: k=1, 꼭짓점 4+, 판상(가장 긴 변 방향 길이 ≥ 폭 × 2, 폭 8~25m), 높이(옥상 − 워커 밑면 min(꼭짓점 지반 평균, 꼭짓점 평균점 지반)) 12~45m. 단지 = 이 청크 동 중 중심 90m 안끼리 이어진 묶음
// 주차: 동마다 앞(남향 발코니 쪽) d 1.5~6.5m, 뒤(계단실 쪽) d 2.4~7.4m(계단실 차양 1.9m 밖, 계단실 자리 ±2.5m 제외)에 칸 2.5 × 5m를 길이 따라(양끝 1m 안)
//   칸마다 다섯 점(네 모서리 0.2m 안, 가운데)이 건물 밖, 길(등급 ≤ 6) 0.3m 밖, 이미 놓은 칸,놀이터,경비실과 안 겹칠 때만. 이어진 칸 3개+ = 한 줄: 아스팔트 판(윗면 = 최고 지반 + 0.06, 범위 ≤ 0.8m) + 칸 선(0.08 × 5m)
// 놀이터(동 2개+ 단지에 하나): 첫 동(청크 기록 순) 양 박공 끝 바깥 4~16m, 12 × 9m 판 2m 격자가 건물,길(1m) 밖, 범위 ≤ 0.6m
//   고무 바닥(적갈 0.08m), 그네(기둥 2 + 가로대 + 의자 2, 노랑,빨강), 미끄럼틀(기둥 4 + 판 1.5m 높이 + 기운 미끄럼판, 파랑), 의자 1
// 경비실(단지마다 하나): 단지 상자 30m 밖까지의 진입로(등급 4~5) 4m 간격 점 중 큰길(등급 ≤ 3) 중심선까지 (반폭 + 8)~40m이고 가장 가까운 점, 진입로 옆(반폭 + 2m),
//   2.2 × 2.2 × 2.5m 상자(흰 벽, 유리 띠, 지붕판) + 진입로 쪽 차단기 기둥과 위로 올린 팔(흰,빨강). 건물,길 밖일 때만
// 주차 칸 자리는 scene.userData.aptStalls로 교통에 넘겨 세운 차를 채운다(src/traffic/index.js refreshParked, 밤 85 %, 낮 35 %, 추정).
// 정자(동 2개+ 단지에 하나): 놀이터 둘레 11/14m 8방향, 없으면 동 박공 끝 바깥. 3.4m 사각 마루(0.45m) + 기둥 4 + 3단 기와색 지붕
// 분리수거장(동마다 하나): 계단실 쪽 양끝 벽 앞 1.3/8.2/10.5m, 반대쪽, 박공 끝 순. 4.2 × 1.8m 지붕 헛간(초록 철망) + 색 수거함 4
// 문주(경비실마다, 진입로 폭 ≤ 10m): 진입로 양옆 벽돌 기둥 2(6m) + 가로보(밑 5.3m) + 빈 이름판(글자,단지명 없음)
// 놀이터에 시소 1, 스프링 말 2 추가. 시설은 주차를 다 놓은 뒤 빈 자리에만(칸,놀이터,경비실 배치 그대로), 모두 추정
// 메시 1개(DC +1): 단위 상자(가운데 원점, Lambert + instanceColor, 기울기 p(로컬 x),r(로컬 z)). 충돌체 없음
// Mapped playgrounds (OSM, public/grounds/playgrounds): nothing of this layer is put on one, and an estate that has one within ESTATE m of its blocks gets no estimated one.
import { playgroundsRound, waitForPlaygrounds } from '../grounds/playgrounds/real.js';
import { standingRound, waitForStanding } from '../grounds/standing/real.js';
const ESTATE = 30;
const MAPPED = 40; // 지도에 있는 차단기나 분리수거장이 이 거리(m) 안이면 추정한 것을 놓지 않음
export function make(L) {
  const { THREE, createStreetProps, pip, isBldg, run, warm, mergeParts } = L;
  const { max: Mmax, min: Mmin, round: Mround, atan2: Matan2, hypot: Mhypot, abs: Mabs, floor: Mfloor } = Math;
  const lin = c => c.map(v => v ** 2.2);
  // 아스팔트 sRGB 0.36(0.22였을 때 그늘에서 검은 구멍처럼 보임, gpu-a shots-1212-a 4)
  const ASPH = lin([0.36, 0.36, 0.37]), LINE = lin([0.92, 0.92, 0.9]), RUB = lin([0.62, 0.3, 0.24]), YEL = lin([0.92, 0.76, 0.2]), RED = lin([0.78, 0.18, 0.15]);
  // 정자,분리수거장,문주(입구 기둥문) 색
  const TILE = lin([0.28, 0.31, 0.3]), TIMBER = lin([0.5, 0.3, 0.18]), MESH = lin([0.22, 0.42, 0.3]), CONC = lin([0.62, 0.62, 0.6]), BRICK = lin([0.55, 0.33, 0.25]), PANEL = lin([0.16, 0.25, 0.42]);
  const BINS = [[0.2, 0.4, 0.75], [0.92, 0.74, 0.18], [0.25, 0.58, 0.32], [0.55, 0.56, 0.58]].map(lin), RIDE = [[0.3, 0.7, 0.3], [0.95, 0.55, 0.15]].map(lin);
  const BLU = lin([0.2, 0.42, 0.78]), STEEL = lin([0.6, 0.6, 0.62]), WOOD = lin([0.55, 0.38, 0.22]), WALL = lin([0.92, 0.91, 0.88]), GLASS = lin([0.2, 0.27, 0.33]), ROOF = lin([0.35, 0.36, 0.38]);
  const isKr = (o, { tx, tz }) => !!o.manifest?.chunks && !o.manifest.chunks[tx + ',' + tz];
  // apt-blocks.js slab과 같은 식
  const slab = (b, H) => {
    const P = b.pts, n = P.length >> 1;
    let bl = 0, ux = 1, uz = 0, g = Infinity, gs = 0, sx = 0, sz = 0;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, dx = P[j * 2] - P[i * 2], dz = P[j * 2 + 1] - P[i * 2 + 1], l = Mhypot(dx, dz);
      if (l > bl) { bl = l; ux = dx / l; uz = dz / l; }
      const y = H(P[i * 2], P[i * 2 + 1]);
      g = Mmin(g, y); gs += y; sx += P[i * 2]; sz += P[i * 2 + 1];
    }
    let a0 = Infinity, a1 = -Infinity, w0 = Infinity, w1 = -Infinity;
    for (let i = 0; i < n; i++) { const x = P[i * 2], z = P[i * 2 + 1], a = x * ux + z * uz, w = z * ux - x * uz; a0 = Mmin(a0, a); a1 = Mmax(a1, a); w0 = Mmin(w0, w); w1 = Mmax(w1, w); }
    // gb = 워커 건물 밑면(chunk-worker top = min(꼭짓점 지반 평균, 꼭짓점 평균점 지반) + h, rooftop-props와 같은 식): 높이 규칙은 이것으로 재야 워커 높이 그대로임
    //   (최저 꼭짓점 지반으로 재면 기운 땅에서 h가 커져 높이 22m 학교가 22m 상한을 넘어 빠졌음, gpu-a shots-1212-a 3)
    const gb = Mmin(gs / n, H(sx / n, sz / n));
    return { ux, uz, a0, a1, w0, w1, len: a1 - a0, W: w1 - w0, g, gb, h: b.top - g, hb: b.top - gb };
  };
  const isApt = (b, H) => { if (b.k !== 1 || !isBldg(b) || !(b.pts?.length >= 8)) return null; const f = slab(b, H); return f.len < 2 * f.W || f.W < 8 || f.W > 25 || f.hb < 12 || f.hb >= 45 ? null : f; };
  const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = Mmax(0, Mmin(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Mhypot(x - ax - t * dx, z - az - t * dz); };
  // 반환 [{ x, y, z, yaw, p, r, s, col }], 기록 placeSteps.last = { complexes, stalls, playgrounds, booths, gazebos, recycling, gates }
  function* placeSteps({ coll: own, bAt, rd, H, roads = [] }) {
    const out = [], stalls = [], pgs = [], booths = [], used = []; // used: 놓은 칸,놀이터,경비실 [x, z, 반경]
    const inB = (x, z) => bAt(x, z).some(o => isBldg(o) && pip(x, z, o.pts));
    let real = null, things = null; // what the map has: playgrounds, and barriers, bins and toilets
    const clear = (x, z, pad = 0.3) => !inB(x, z) && !rd(x, z, pad, 6) && !real?.covers(x, z, pad) && !things?.covers(x, z, pad) && !used.some(([ux, uz, r]) => (x - ux) ** 2 + (z - uz) ** 2 < r * r);
    const A = [];
    let k = 0;
    for (const b of own) { if (++k % 64 === 0) yield; const f = isApt(b, H); if (f) A.push({ b, f, cx: (f.a0 + f.a1) / 2 * f.ux - (f.w0 + f.w1) / 2 * f.uz, cz: (f.a0 + f.a1) / 2 * f.uz + (f.w0 + f.w1) / 2 * f.ux }); }
    if (A.length) { const xs = A.map(a => a.cx), zs = A.map(a => a.cz), x0 = Mmin(...xs), x1 = Mmax(...xs), z0 = Mmin(...zs), z1 = Mmax(...zs); const at = [(x0 + x1) / 2, (z0 + z1) / 2, Mhypot(x1 - x0, z1 - z0) / 2 + 250]; real = playgroundsRound(...at); things = standingRound(...at); }
    const mapped = cx => real.all.some(([a, b, c, d]) => cx.some(({ b: q }) => a < q.x1 + ESTATE && c > q.x0 - ESTATE && b < q.z1 + ESTATE && d > q.z0 - ESTATE));
    // 단지 묶음(중심 90m 안 이어짐)
    const grp = A.map((_, i) => i), root = i => grp[i] === i ? i : (grp[i] = root(grp[i]));
    for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) if (Mhypot(A[i].cx - A[j].cx, A[i].cz - A[j].cz) < 90) grp[root(i)] = root(j);
    const C = new Map();
    A.forEach((a, i) => { const r = root(i); (C.get(r) || C.set(r, []).get(r)).push(a); });
    const complexes = [...C.values()];
    const push = (x, y, z, yaw, s, col, p = 0, r = 0) => out.push({ x, y, z, yaw, p, r, s, col });
    for (const cx of complexes) {
      yield;
      // 놀이터
      if (cx.length >= 2 && !mapped(cx)) {
        const { b, f } = cx[0], wm = (f.w0 + f.w1) / 2, yawU = Matan2(-f.uz, f.ux);
        found: for (const [e, aE] of [[1, f.a1], [-1, f.a0]]) for (const gap of [4, 8, 12, 16]) {
          const am = aE + e * (gap + 6), xz = (u, v) => [(am + e * u) * f.ux - (wm + v) * f.uz, (am + e * u) * f.uz + (wm + v) * f.ux];
          let lo = Infinity, hi = -Infinity, ok = true;
          for (let u = -6; u <= 6 && ok; u += 2) for (let v = -4.5; v <= 4.5; v += 1.5) { const [x, z] = xz(u, v); if (!clear(x, z, 1)) { ok = false; break; } const y = H(x, z); lo = Mmin(lo, y); hi = Mmax(hi, y); }
          if (!ok || hi - lo > 0.6) continue;
          const y0 = hi + 0.05, P = (u, v, y, s, col, p = 0, r = 0) => { const [x, z] = xz(u, v); push(x, y0 + y, z, yawU, s, col, p, r * e); };
          const [pcx, pcz] = xz(0, 0);
          push(pcx, (y0 + lo - 0.1) / 2, pcz, yawU, [12, y0 - lo + 0.1, 9], RUB);
          // 그네(u −3): 기둥 v ±1.8, 가로대, 의자 2(줄 2씩)
          for (const v of [-1.8, 1.8]) P(-3, v, 1.2, [0.1, 2.4, 0.1], YEL);
          P(-3, 0, 2.4, [0.1, 0.1, 3.8], YEL);
          for (const v of [-0.8, 0.8]) { P(-3, v, 0.5, [0.2, 0.04, 0.45], RED); for (const dv of [-0.2, 0.2]) P(-3, v + dv, 1.45, [0.02, 1.9, 0.02], STEEL); }
          // 미끄럼틀(u +2.5): 기둥 4, 판 1.5m, 미끄럼판(u 방향으로 내려감)
          for (const du of [-0.6, 0.6]) for (const dv of [-0.6, 0.6]) P(2.5 + du, dv, 0.8, [0.08, 1.6, 0.08], BLU);
          P(2.5, 0, 1.5, [1.3, 0.08, 1.3], BLU);
          P(2.5 + 0.6 + 1.4, 0, 0.78, [3.2, 0.05, 0.6], RED, 0, -0.49);
          P(0, 3.8, 0.45, [1.6, 0.06, 0.4], WOOD);
          for (const du of [-0.6, 0.6]) P(du, 3.8, 0.22, [0.06, 0.44, 0.36], STEEL);
          // 시소(u 0.5, v −3.3): 받침 + 기운 판(로컬 z축 0.15 rad), 스프링 말 2(u −5.2, v ±3.2): 스프링 + 몸통 + 머리
          P(0.5, -3.3, 0.18, [0.25, 0.36, 0.25], STEEL);
          P(0.5, -3.3, 0.4, [2.8, 0.06, 0.28], YEL, 0, 0.15);
          for (const [i, v] of [[0, -3.2], [1, 3.2]]) { P(-5.2, v, 0.18, [0.08, 0.36, 0.08], STEEL); P(-5.2, v, 0.5, [0.55, 0.3, 0.24], RIDE[i]); P(-4.95, v, 0.75, [0.18, 0.26, 0.18], RIDE[i]); }
          used.push([pcx, pcz, 8]);
          pgs.push({ x: pcx, z: pcz, b });
          break found;
        }
      }
      // 경비실: 단지 상자 30m 밖까지
      {
        let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
        for (const { b } of cx) { x0 = Mmin(x0, b.x0); z0 = Mmin(z0, b.z0); x1 = Mmax(x1, b.x1); z1 = Mmax(z1, b.z1); }
        const inBox = (x, z, m) => x >= x0 - m && x <= x1 + m && z >= z0 - m && z <= z1 + m;
        const main = roads.filter(r => r.c <= 3 && r.pts?.length > 1 && r.pts.some(([x, z]) => inBox(x, z, 120)));
        let best = null, bd = Infinity;
        for (const r of roads) {
          if (r.c < 4 || r.c > 5 || !(r.pts?.length > 1)) continue;
          for (let i = 1; i < r.pts.length; i++) {
            const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], l = Mhypot(bx - ax, bz - az);
            for (let t = 0; t <= l; t += 4) {
              const x = ax + (bx - ax) * t / (l || 1), z = az + (bz - az) * t / (l || 1);
              if (!inBox(x, z, 30)) continue;
              let dm = Infinity, hw = 0;
              for (const m of main) for (let j = 1; j < m.pts.length; j++) { const d = segD(x, z, ...m.pts[j - 1], ...m.pts[j]); if (d < dm) { dm = d; hw = m.w / 2; } }
              if (dm < hw + 8 || dm > 40 || dm >= bd) continue;
              const ex = (bx - ax) / (l || 1), ez = (bz - az) / (l || 1), off = r.w / 2 + 2;
              for (const sg of [1, -1]) {
                const px = x - ez * off * sg, pz = z + ex * off * sg;
                if ([[0, 0], [1.1, 1.1], [-1.1, 1.1], [1.1, -1.1], [-1.1, -1.1]].every(([dx, dz]) => clear(px + dx, pz + dz, 0.5))) { best = { x: px, z: pz, nx: ez * sg, nz: -ex * sg, ex, ez, rw: r.w }; bd = dm; break; }
              }
            }
          }
        }
        if (best && !things.has(['arm'], best.x, best.z, MAPPED)) {
          const { x, z, nx, nz } = best, yaw = Matan2(nx, nz), g = H(x, z);
          push(x, g + 1.25, z, yaw, [2.2, 2.5, 2.2], WALL);
          push(x + nx * 1.12, g + 1.55, z + nz * 1.12, yaw, [1.9, 0.8, 0.04], GLASS);
          push(x, g + 2.57, z, yaw, [2.6, 0.14, 2.6], ROOF);
          // 차단기 기둥(진입로 쪽 앞 모서리) + 위로 올린 팔(로컬 x축으로 1.2 rad)
          const bx = x + nx * 1.6, bz = z + nz * 1.6;
          push(bx, H(bx, bz) + 0.5, bz, yaw, [0.3, 1, 0.3], WALL);
          // 팔 3.4m: 로컬 x축 −1.2 rad 회전이면 +z가 (위 sin 1.2, 앞 cos 1.2), 가운데 = 기둥 꼭대기 + 1.7 × 그 방향
          push(bx + nx * 1.7 * Math.cos(1.2), H(bx, bz) + 1 + 1.7 * Math.sin(1.2), bz + nz * 1.7 * Math.cos(1.2), yaw, [0.1, 0.1, 3.4], RED, -1.2);
          used.push([x, z, 2.5]);
          booths.push({ x, z, nx, nz, ex: best.ex, ez: best.ez, rw: best.rw, cx });
        }
      }
      // 주차
      for (const { b, f } of cx) {
        yield;
        const sd = f.ux > 0 ? -1 : 1, cores = Mmax(1, Mround(f.len / 24)), coreA = [...Array(cores)].map((_, c) => f.a0 + f.len * (c + 0.5) / cores);
        const yawU = Matan2(-f.uz, f.ux);
        for (const side of [-sd, sd]) {
          const wall = side > 0 ? f.w1 : f.w0, d0 = side === sd ? 2.4 : 1.5, xz = (a, d) => [a * f.ux - (wall + side * d) * f.uz, a * f.uz + (wall + side * d) * f.ux];
          const nS = Mfloor((f.len - 2) / 2.5), ok = [];
          for (let s = 0; s < nS; s++) {
            const a = f.a0 + 1 + 2.5 * s + 1.25;
            if (side === sd && coreA.some(c => Mabs(c - a) < 2.5 + 1.25)) { ok.push(false); continue; }
            ok.push([[0, 2.5], [-1.05, 0.2], [1.05, 0.2], [-1.05, 4.8], [1.05, 4.8]].every(([da, dd]) => clear(...xz(a + da, d0 + dd))));
          }
          for (let s = 0; s < nS;) {
            if (!ok[s]) { s++; continue; }
            let e = s; while (e + 1 < nS && ok[e + 1]) e++;
            const n = e - s + 1;
            if (n >= 3) {
              const aS = f.a0 + 1 + 2.5 * s, aE = aS + 2.5 * n;
              let lo = Infinity, hi = -Infinity;
              for (let a = aS; a <= aE + 1e-6; a += 2.5) for (const dd of [0, 2.5, 5]) { const y = H(...xz(a, d0 + dd)); lo = Mmin(lo, y); hi = Mmax(hi, y); }
              if (hi - lo <= 0.8) {
                // + 0.06: 지형 메시 삼각형이 쌍선형 표본보다 몇 cm 높은 곳에서 판이 묻혀 선만 보였음
                const top = hi + 0.06, [px, pz] = xz((aS + aE) / 2, d0 + 2.5);
                push(px, (top + lo - 0.1) / 2, pz, yawU, [2.5 * n, top - lo + 0.1, 5.2], ASPH);
                for (let i = 0; i <= n; i++) { const [lx, lz] = xz(aS + 2.5 * i, d0 + 2.5); push(lx, top + 0.01, lz, yawU, [0.08, 0.02, 5], LINE); }
                for (let i = 0; i < n; i++) { const [sx, sz] = xz(aS + 2.5 * i + 1.25, d0 + 2.5); used.push([sx, sz, 1.2]); stalls.push({ x: sx, z: sz, b, side, y: top, yaw: Matan2(side * f.uz, -side * f.ux) }); }
              }
            }
            s = e + 1;
          }
        }
      }
    }
    // 단지 시설(주차를 모두 놓은 뒤라 칸,놀이터,경비실 배치는 그대로): 정자, 분리수거장, 문주
    const gzs = [], recs = [], gates = [];
    // 회전 사각형(가운데 x,z, yaw, 반폭 hx(로컬 x), hz(로컬 z)) 25점이 모두 clear(pad)이고 지반 범위 ≤ sl이면 [최저, 최고]
    const fit = (x, z, yaw, hx, hz, pad, sl) => {
      const c = Math.cos(yaw), sn = Math.sin(yaw);
      let lo = Infinity, hi = -Infinity;
      for (let i = -1; i <= 1; i += 0.5) for (let j = -1; j <= 1; j += 0.5) {
        const px = x + c * i * hx + sn * j * hz, pz = z - sn * i * hx + c * j * hz;
        if (!clear(px, pz, pad)) return null;
        const y = H(px, pz); lo = Mmin(lo, y); hi = Mmax(hi, y);
      }
      return hi - lo <= sl ? [lo, hi] : null;
    };
    const loc = (x, z, yaw) => { const c = Math.cos(yaw), sn = Math.sin(yaw); return (lx, y, lz, s, col, p = 0) => push(x + c * lx + sn * lz, y, z - sn * lx + c * lz, yaw, s, col, p); };
    for (const cx of complexes) {
      yield;
      // 정자(동 2개+ 단지에 하나, 3.4 × 3.4m): 놀이터 둘레 8방향 11/14m, 없으면 둘째,첫 동 박공 끝 바깥 3~12m. 마루 0.45m, 기둥 4, 도리, 3단 지붕 + 꼭지
      if (cx.length >= 2) {
        const pg = pgs.find(q => cx.some(a => a.b === q.b)), cand = [];
        const { f } = cx[0], yawU = Matan2(-f.uz, f.ux);
        if (pg) for (const r of [11, 14]) for (let k = 0; k < 8; k++) cand.push([pg.x + r * Math.cos(k * Math.PI / 4), pg.z + r * Math.sin(k * Math.PI / 4), yawU]);
        for (const { f: g } of [cx[1], cx[0]]) { const wm = (g.w0 + g.w1) / 2, yw = Matan2(-g.uz, g.ux); for (const [e, aE] of [[1, g.a1], [-1, g.a0]]) for (const gap of [3, 6, 9, 12]) { const a = aE + e * (gap + 2.2); cand.push([a * g.ux - wm * g.uz, a * g.uz + wm * g.ux, yw]); } }
        for (const [x, z, yaw] of cand) {
          const r = fit(x, z, yaw, 2.2, 2.2, 0.5, 0.5);
          if (!r) continue;
          const [lo, hi] = r, ft = hi + 0.45, Lp = loc(x, z, yaw);
          Lp(0, (ft + lo - 0.1) / 2, 0, [3.4, ft - lo + 0.1, 3.4], TIMBER);
          for (const a of [-1.5, 1.5]) for (const b2 of [-1.5, 1.5]) Lp(a, ft + 1.15, b2, [0.16, 2.3, 0.16], TIMBER);
          for (const a of [-1.5, 1.5]) { Lp(0, ft + 2.37, a, [3.3, 0.14, 0.14], TIMBER); Lp(a, ft + 2.37, 0, [0.14, 0.14, 3.3], TIMBER); }
          Lp(0, ft + 2.53, 0, [4.4, 0.18, 4.4], TILE); Lp(0, ft + 2.83, 0, [3.3, 0.42, 3.3], TILE); Lp(0, ft + 3.18, 0, [2.0, 0.3, 2.0], TILE); Lp(0, ft + 3.45, 0, [0.5, 0.24, 0.5], TILE);
          used.push([x, z, 3]); gzs.push({ x, z, yaw, cx });
          break;
        }
      }
      // 분리수거장(동마다 하나, 4.2 × 1.8m, 앞 = 로컬 +z): 계단실 쪽 양끝(벽 앞 1.3 / 8.2 / 10.5m), 다음 반대쪽, 다음 박공 끝 바깥 1.5m.
      //   바닥 판, 뒷면 초록 철망, 옆판 2, 지붕판(앞으로 숙임 0.06 rad), 수거함 4(파랑,노랑,초록,회색) + 뚜껑
      for (const { f } of cx) {
        const sd = f.ux > 0 ? -1 : 1, yawU = Matan2(-f.uz, f.ux), wm = (f.w0 + f.w1) / 2, cand = [];
        const xz = (a, w) => [a * f.ux - w * f.uz, a * f.uz + w * f.ux];
        for (const side of [sd, -sd]) for (const d of [1.3, 8.2, 10.5]) for (const a of [f.a0 + 2.6, f.a1 - 2.6]) cand.push([...xz(a, (side > 0 ? f.w1 : f.w0) + side * (d + 0.9)), side > 0 ? yawU : yawU + Math.PI]);
        for (const [e, aE] of [[1, f.a1], [-1, f.a0]]) cand.push([...xz(aE + e * 2.4, wm), Matan2(e * f.ux, e * f.uz)]);
        for (const [x, z, yaw] of cand) {
          const r = fit(x, z, yaw, 2.1, 0.9, 0.3, 0.3);
          if (!r) continue;
          if (things.has(['station', 'rack'], x, z, MAPPED)) break;
          const [lo, hi] = r, ft = hi + 0.08, Lp = loc(x, z, yaw);
          Lp(0, (ft + lo - 0.1) / 2, 0, [4.2, ft - lo + 0.1, 1.8], CONC);
          Lp(0, ft + 1, -0.88, [4.2, 2, 0.04], MESH);
          for (const a of [-2.08, 2.08]) Lp(a, ft + 1, 0, [0.04, 2, 1.8], MESH);
          Lp(0, ft + 2.1, 0.05, [4.5, 0.08, 2.1], ROOF, 0.06);
          BINS.forEach((c, i) => { Lp(-1.5 + i, ft + 0.5, -0.3, [0.8, 1, 0.9], c); Lp(-1.5 + i, ft + 1.03, -0.3, [0.84, 0.06, 0.94], c.map(v => v * 0.6)); });
          used.push([x, z, 2.3]); recs.push({ x, z, yaw, b: cx.find(a => a.f === f).b });
          break;
        }
      }
    }
    // 문주(경비실마다, 진입로 폭 ≤ 10m): 진입로 가운데 = 경비실 + n(반폭 + 2), 경비실 기준 진입로 따라 ±3.5 / ±6m에 진입로 양옆(반폭 + 0.9m) 벽돌 기둥 2(0.8 × 6m),
    //   위 가로보(밑 5.3m, 흰색) + 앞뒤 빈 이름판(남색, 글자 없음). 기둥 둘 다 건물,길(0.3m),놓은 시설 밖, 지반 범위 ≤ 1m
    for (const bo of booths) {
      if (bo.rw > 10) continue;
      const cxo = bo.x + bo.nx * (bo.rw / 2 + 2), czo = bo.z + bo.nz * (bo.rw / 2 + 2), off = bo.rw / 2 + 0.9, yaw = Matan2(bo.ex, bo.ez);
      for (const sh of [3.5, -3.5, 6, -6]) {
        const mx = cxo + bo.ex * sh, mz = czo + bo.ez * sh, pil = [1, -1].map(q => [mx + bo.nx * off * q, mz + bo.nz * off * q]);
        const rs = pil.map(([x, z]) => fit(x, z, yaw, 0.4, 0.4, 0.3, 1));
        if (rs.some(r => !r)) continue;
        const g = Mmin(rs[0][0], rs[1][0]), span = 2 * off + 0.8, Lp = loc(mx, mz, yaw);
        pil.forEach(([x, z], i) => push(x, (rs[i][0] - 0.1 + g + 6) / 2, z, yaw, [0.8, g + 6 - rs[i][0] + 0.1, 0.8], BRICK));
        Lp(0, g + 5.65, 0, [span, 0.7, 0.6], WALL);
        for (const q of [1, -1]) Lp(0, g + 5.65, q * 0.32, [Mmin(4, span * 0.5), 0.46, 0.03], PANEL);
        for (const p of pil) used.push([...p, 0.8]);
        gates.push({ x: mx, z: mz, yaw, span, g, bo });
        break;
      }
    }
    placeSteps.last = { complexes, stalls, playgrounds: pgs, booths, gazebos: gzs, recycling: recs, gates };
    return out;
  }
  // 9000: 정자,분리수거장,문주로 청크당 상자 약 35 % 늘어 지방 아파트 밀집 지역(김해 3×3 7288 → 약 9700 중 반경 420m 안)에서 6000을 넘지 않게
  const MAX = 9000;
  const create = o => {
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), QP = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), RX = new THREE.Vector3(1, 0, 0), RZ = new THREE.Vector3(0, 0, 1), V = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
    let api;
    api = createStreetProps({
      ...o, geometry: mergeParts([[new THREE.BoxGeometry(1, 1, 1), [1, 1, 1]]]), maxCount: MAX, radius: [420, 260], move: 60, target: 'coll', col: true,
      // 항목 키 r(미끄럼판 옆 기울기)은 공용 street-props에선 항목별 설치 반경(it.r || 반경)이라 음수,0.49면 런타임에서 빠졌음(미끄럼판이 안 보임):
      //   런타임 항목에선 ro로 옮김(place 출력은 그대로)
      // [BLDG-A] 칸 자리(가운데, 높이 = 판 윗면, 차 방향 = 동 쪽으로 머리)를 scene.userData.aptStalls(청크 키 → 칸들)에 남긴다: 교통(src/traffic/index.js refreshParked)이
      //   세운 차 자리로 쓴다(밤에 더 참, 추정). 3 km 밖 청크 기록은 지운다
      compute: function* (ctx) {
        if (!isKr(o, ctx)) return [];
        yield* waitForPlaygrounds(ctx);
        yield* waitForStanding(ctx);
        const out = (yield* placeSteps(ctx)).map(({ r, ...it }) => r ? { ...it, ro: r } : it), ud = o.scene?.userData;
        if (ud) {
          const A = ud.aptStalls ||= new Map(), k = ctx.tx + ',' + ctx.tz;
          for (const q of A.keys()) { const [a, b] = q.split(',').map(Number); if (Mhypot(a - ctx.tx, b - ctx.tz) * 500 > 3000) A.delete(q); }
          A.set(k, placeSteps.last.stalls.map(({ x, z, y, yaw }) => ({ x, z, y, yaw }))); ud.aptStallsV = (ud.aptStallsV | 0) + 1;
        }
        return out;
      },
      write: (it, i, m) => {
        Q.setFromAxisAngle(UP, it.yaw); if (it.p) Q.multiply(QP.setFromAxisAngle(RX, it.p)); if (it.ro) Q.multiply(QP.setFromAxisAngle(RZ, it.ro));
        m.setMatrixAt(i, M4.compose(V.set(it.x, it.y, it.z), Q, S.set(...it.s)));
        m.setColorAt(i, C.setRGB(...it.col));
      },
    });
    api.mesh.name = 'apt-grounds';
    return api;
  };
  return { isApt, placeSteps, place: o => run(placeSteps(o)), create };
}
