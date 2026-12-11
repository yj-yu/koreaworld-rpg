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
// 메시 1개(DC +1): 단위 상자(가운데 원점, Lambert + instanceColor, 기울기 p(로컬 x),r(로컬 z)). 충돌체 없음
export function make(L) {
  const { THREE, createStreetProps, pip, isBldg, run, warm, mergeParts } = L;
  const { max: Mmax, min: Mmin, round: Mround, atan2: Matan2, hypot: Mhypot, abs: Mabs, floor: Mfloor } = Math;
  const lin = c => c.map(v => v ** 2.2);
  // 아스팔트 sRGB 0.36(0.22였을 때 그늘에서 검은 구멍처럼 보임, gpu-a shots-1212-a 4)
  const ASPH = lin([0.36, 0.36, 0.37]), LINE = lin([0.92, 0.92, 0.9]), RUB = lin([0.62, 0.3, 0.24]), YEL = lin([0.92, 0.76, 0.2]), RED = lin([0.78, 0.18, 0.15]);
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
  // 반환 [{ x, y, z, yaw, p, r, s, col }], 기록 placeSteps.last = { complexes, stalls, playgrounds, booths }
  function* placeSteps({ coll: own, bAt, rd, H, roads = [] }) {
    const out = [], stalls = [], pgs = [], booths = [], used = []; // used: 놓은 칸,놀이터,경비실 [x, z, 반경]
    const inB = (x, z) => bAt(x, z).some(o => isBldg(o) && pip(x, z, o.pts));
    const clear = (x, z, pad = 0.3) => !inB(x, z) && !rd(x, z, pad, 6) && !used.some(([ux, uz, r]) => (x - ux) ** 2 + (z - uz) ** 2 < r * r);
    const A = [];
    let k = 0;
    for (const b of own) { if (++k % 64 === 0) yield; const f = isApt(b, H); if (f) A.push({ b, f, cx: (f.a0 + f.a1) / 2 * f.ux - (f.w0 + f.w1) / 2 * f.uz, cz: (f.a0 + f.a1) / 2 * f.uz + (f.w0 + f.w1) / 2 * f.ux }); }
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
      if (cx.length >= 2) {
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
        if (best) {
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
          booths.push({ x, z, nx, nz });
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
    placeSteps.last = { complexes, stalls, playgrounds: pgs, booths };
    return out;
  }
  const MAX = 6000;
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
