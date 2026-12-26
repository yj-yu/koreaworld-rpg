// 지방 한옥 마을(전주 한옥마을, 경주 황리단길, 안동 하회 등 korea-atlas.json cfg.hanok 원 = 저장소 추정 구역) 낮은 기와집에 곡선 기와 지붕.
//   워커가 기와 우진각(gw)을 못 씌운 집(ㄱ,ㄷ자, 폭 10m 넘음 등 직사각형 판정 밖)은 납작한 먹색 평지붕이었고, roof-life가 그 위에 칼라 강판 박공이나 옥상 살림을 얹었다.
//   절차적 추정(실측 아님: 지붕 꼴,높이 데이터 없음, 한옥 팔작,우진각 지붕을 단순화한 오목 우진각 + 처마 끝 들림)
// 번들 밖 모듈(public/props, totalJS 밖): src/street-props-bundle.js가 처음 쓸 때 URL로 받아 make(L).create(o). 지방 청크(manifest에 없는 청크)만
// 대상(isHanokHouse, public/props/roof-life.js의 옥상 살림,강판 지붕 제외 규칙과 같은 식): 충돌체 건물 k=2, 기와 우진각 gw,용마루 ridge,옥탑 tank,띠 ledge,묶음 bx 아님, 꼭짓점 4+,
//   중심이 cfg.hanok 원 안, 높이 h = 옥상 − min(꼭짓점 지반 평균, 중심 지반) 2.5~8.5m
// 날개 나눔: 가장 긴 변 방향 축(u, w). 길이 1m+ 변이 모두 축에서 12° 안이면 직교 다각형 → 꼭짓점 u,w 좌표(0.3m 안은 하나로) 격자 칸 중 안쪽 칸으로
//   직사각형을 욕심껏 고름(아직 안 덮인 칸 넓이가 가장 큰, 모두 안쪽 칸인 직사각형, 짧은 변 2.5m+, 날개 4개까지; 이미 덮인 칸과 겹쳐도 됨 → ㄱ자 모서리에서 지붕이 엇물림).
//   직교 아니면 넓이 ≥ 축 bbox × 0.8일 때 bbox 하나, 아니면 생략
// 지붕(날개마다): 긴 축 반길이 A = A′ + 처마, 반폭 B = B′ + 처마(처마 0.6m, 처마 모서리가 다른 건물에 들면 0.15m), 높이 Hr = clamp(0.62 B′, 1.2, 3.2), 밑면 y = 옥상 + 0.02
//   단위 지오메트리(x ±1 긴 축, z ±1, y 0~1): 앞뒤 사다리꼴 면 + 양 끝 삼각 면, 경사 오목 y = v^1.45, 처마 모서리 들림 0.14, e³, (1 − v)²(e = 모서리 쪽 0~1),
//   용마루 반길이 ρ = 1 − B/A: 기본 꼴 ρ = 1에 morph 0(ρ = 0 사각뿔, 상대값) 영향 = B/A. 색 = 먹기와(팔레트 8, 처마 쪽 어둡게) × 집마다 ±6% × 기왓골 줄무늬
//   용마루: 길이 2(A − B) + 0.5, 0.3 × 0.34m 먹색 기와 단(가운데 = 지붕 꼭대기 + 0.05). 전엔 회백 0.22 × 0.3m라 멀리서 흰 줄로 보였음(shots-1211-m 2)
// 메시 2개(DC +2): 0 지붕(양면 Lambert, morph), 1 용마루 상자. 초가 마을(원의 넷째 값 3)에서만 초가 지붕 메시가 하나 더(DC +1, 용마루 없음). 이 모듈 지붕 대상 중 워커 물탱크가 있는 집은 평지붕 그대로. 충돌체 없음(옥상 착지는 평지붕 그대로)
// 서울 청크는 temple-houses.js가 고른 절 전각만(hall): 용도와 높이를 가리지 않고, 처마가 길고(1.2 m) 지붕이 높다(폭의 0.36배, 6 m까지). 추정
// 절, 서원, 고택 경내 기와집 벽(public/props/precinct-walls.js)도 이 층이 같이 만듦(번들 그대로): 구역 원에서 PW_ON m 안일 때만, PW_OFF m 밖이면 해제
import { hallCircles, inTile } from './temple-houses.js';
import { make as makePrecinctWalls, ON as PW_ON, OFF as PW_OFF } from './precinct-walls.js';
export function make(L) {
  const { THREE, createStreetProps, pip, ring, run, isBldg } = L;
  const { max: Mmax, min: Mmin, hypot: Mhypot, atan2: Matan2, abs: Mabs, round: Mround, PI } = Math;
  const lin = c => c.map(v => v ** 2.2);
  // 초가: korea-atlas.json 원의 넷째 값 3 안에서 넓이 THATCH_A m² 아래인 집(public/app-ext/korea-stream.js와 같은 값). 짚 색과 두께는 추정
  const THATCH_A = 260, STRAW = [0.56, 0.505, 0.42];
  const GIWA = [0.196, 0.212, 0.235], RIDGE = lin(GIWA.map(v => v * 0.78));
  const isKr = (o, { tx, tz }) => !!o.manifest?.chunks && !o.manifest.chunks[tx + ',' + tz];
  // cfg.hanok [[lat, lon, r]] → [[x, z, r²]]
  const circlesOf = o => {
    const C = o.streamer?.korea?.atlas?.cfg?.hanok, O = o.manifest?.origin;
    return C && O ? C.map(([la, lo, r, kind]) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz, r * r, kind]) : [];
  };
  const inHanok = (hk, x, z) => hk.some(([hx, hz, r2]) => (x - hx) ** 2 + (z - hz) ** 2 <= r2);
  // roof-life.js와 같은 식(그쪽은 이 집에 옥상 살림,강판 지붕을 두지 않음)
  const isHanokHouse = (b, hk, H) => {
    if (!hk.length || b.k !== 2 || b.bx !== undefined || b.tank || b.ledge || b.ridge || b.gw || !(b.pts?.length >= 8)) return null;
    const [cx, cz, s, n, gs] = ring(b.pts, H);
    if (!inHanok(hk, cx, cz)) return null;
    const h = b.top - Mmin(gs / n, H(cx, cz));
    return h >= 2.5 && h <= 8.5 ? { cx, cz, s, n, h } : null;
  };
  // 서울 절 전각: 목록의 자리로만 고름
  const isHall = (b, hk, H) => {
    if (!hk.length || b.bx !== undefined || b.tank || b.ledge || b.ridge || b.gw || !(b.pts?.length >= 8)) return null;
    const [cx, cz, s, n] = ring(b.pts, H);
    return inHanok(hk, cx, cz) ? { cx, cz, s, n } : null;
  };
  // 날개 직사각형 [{ a0, a1, w0, w1 }](축 좌표)
  function wings(P, n, ux, uz, area, hall) {
    const A = [], W = [];
    for (let i = 0; i < n; i++) { A.push(P[i * 2] * ux + P[i * 2 + 1] * uz); W.push(P[i * 2 + 1] * ux - P[i * 2] * uz); }
    let ortho = true;
    for (let i = 0; i < n && ortho; i++) {
      const j = (i + 1) % n, da = A[j] - A[i], dw = W[j] - W[i], l = Mhypot(da, dw);
      if (l < 1) continue;
      const t = Mabs(Matan2(dw, da)) % (PI / 2);
      if (Mmin(t, PI / 2 - t) > 12 * PI / 180) ortho = false;
    }
    const a0 = Mmin(...A), a1 = Mmax(...A), w0 = Mmin(...W), w1 = Mmax(...W);
    // 절 전각은 기단, 계단까지 그린 들쭉날쭉한 외곽선이 많다: 1.5 m 안의 꼭짓점은 한 선으로 보고 큰 직사각형을 찾는다
    if (!ortho && !(hall && n > 4)) return area >= 0.8 * (a1 - a0) * (w1 - w0) ? [{ a0, a1, w0, w1 }] : [];
    const uniq = v => { const s = [...v].sort((p, q) => p - q), o = [s[0]]; for (const x of s) if (x - o[o.length - 1] > (ortho ? 0.3 : 1.5)) o.push(x); return o; };
    const ga = uniq(A), gw = uniq(W), NA = ga.length - 1, NW = gw.length - 1;
    if (NA < 1 || NW < 1 || NA * NW > (hall ? 400 : 144)) return [];
    const xz = (a, w) => [a * ux - w * uz, a * uz + w * ux];
    const inside = [], cov = [];
    for (let i = 0; i < NA; i++) for (let j = 0; j < NW; j++) { inside.push(pip(...xz((ga[i] + ga[i + 1]) / 2, (gw[j] + gw[j + 1]) / 2), P)); cov.push(false); }
    const at = (i, j) => i * NW + j, out = [];
    for (let k = 0; k < 4; k++) {
      let best = null, bs = 0;
      for (let i0 = 0; i0 < NA; i0++) for (let i1 = i0; i1 < NA; i1++) for (let j0 = 0; j0 < NW; j0++) for (let j1 = j0; j1 < NW; j1++) {
        if (ga[i1 + 1] - ga[i0] < 2.5 || gw[j1 + 1] - gw[j0] < 2.5) continue;
        let ok = true, nu = 0;
        for (let i = i0; i <= i1 && ok; i++) for (let j = j0; j <= j1; j++) { if (!inside[at(i, j)]) { ok = false; break; } if (!cov[at(i, j)]) nu += (ga[i + 1] - ga[i]) * (gw[j + 1] - gw[j]); }
        if (ok && nu > bs + 1e-6) { bs = nu; best = [i0, i1, j0, j1]; }
      }
      if (!best || bs < 4) break;
      const [i0, i1, j0, j1] = best;
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) cov[at(i, j)] = true;
      out.push({ a0: ga[i0], a1: ga[i1 + 1], w0: gw[j0], w1: gw[j1 + 1] });
    }
    return out;
  }
  // 반환 [{ t: 0 지붕 / 1 용마루, x, y, z, yaw, s, m(모프 영향, 지붕만), col }]
  function* placeSteps({ coll: list, H, hk, hall }) {
    const out = [], B = list.filter(b => isBldg(b) && b.pts?.length >= 6);
    const inOther = (x, z, me) => B.some(o => o !== me && x >= o.x0 && x <= o.x1 && z >= o.z0 && z <= o.z1 && pip(x, z, o.pts));
    // 워커가 평지붕에 그린 물탱크(충돌체 tank, bx,bz = 건물 x0,z0; 높이 0.8~1.2m)는 지울 수 없어 곡선 지붕을 뚫고 흰 상자로 보임(shots-1211-m 2): 그 집은 평지붕 그대로
    const tanks = new Set(list.filter(o => o.tank).map(o => o.bx + ',' + o.bz));
    // 워커가 9 m 이상 건물에 세운 옥상 난간(충돌체 in, 옥상 + 1 m): 절 전각은 지붕을 그 위에 얹어 난간이 처마 밑 벽이 된다
    const rims = hall && new Set(list.filter(o => o.in).map(o => o.bx + ',' + o.bz));
    let k = 0;
    for (const b of list) {
      const hh = (hall ? isHall : isHanokHouse)(b, hk, H);
      if (!hh || tanks.has(b.x0 + ',' + b.z0)) continue;
      if (++k % 8 === 0) yield;
      const P = b.pts, n = P.length >> 1;
      let bl = 0, ux = 1, uz = 0;
      for (let i = 0; i < n; i++) { const j = (i + 1) % n, dx = P[j * 2] - P[i * 2], dz = P[j * 2 + 1] - P[i * 2 + 1], l = Mhypot(dx, dz); if (l > bl) { bl = l; ux = dx / l; uz = dz / l; } }
      const tone = 0.94 + 0.12 * ((Mabs(Mround(hh.cx * 1.3 + hh.cz * 0.7)) % 7) / 6), thatch = Mabs(hh.s) / 2 < THATCH_A && hk.some(([hx, hz, r2, kind]) => kind === 3 && (hh.cx - hx) ** 2 + (hh.cz - hz) ** 2 <= r2), col = lin((thatch ? STRAW : GIWA).map(v => v * tone));
      for (const r of wings(P, n, ux, uz, Mabs(hh.s) / 2, hall)) {
        const am = (r.a0 + r.a1) / 2, wm = (r.w0 + r.w1) / 2, la = (r.a1 - r.a0) / 2, lw = (r.w1 - r.w0) / 2, alongA = la >= lw;
        const Ap = alongA ? la : lw, Bp = alongA ? lw : la, ex = alongA ? ux : -uz, ez = alongA ? uz : ux, fx = -ez, fz = ex;
        const cx = am * ux - wm * uz, cz = am * uz + wm * ux;
        let ov = hall ? 1.2 : thatch ? 0.75 : 0.6;
        const cl = hall ? ov : 0.6;
        for (const [sa, sb] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) if (inOther(cx + ex * (Ap + cl) * sa + fx * (Bp + cl) * sb, cz + ez * (Ap + cl) * sa + fz * (Bp + cl) * sb, b)) { ov = 0.15; break; }
        const A = Ap + ov, Bw = Bp + ov, Hr = thatch ? Mmin(2.7, Mmax(1.3, 0.7 * Bp)) : hall ? Mmin(6, Mmax(1.4, 0.72 * Bp)) : Mmin(3.2, Mmax(1.2, 0.62 * Bp)), y = b.top + (hall && rims.has(b.x0 + ',' + b.z0) ? 1.04 : 0.02), yaw = Matan2(-ez, ex);
        out.push({ t: thatch ? 2 : 0, x: cx, y, z: cz, yaw, s: [A, Hr, Bw], m: Bw / A, col });
        if (!thatch) out.push({ t: 1, x: cx, y: y + Hr + 0.05, z: cz, yaw, s: [2 * (A - Bw) + 0.5, 0.3, 0.34], col: RIDGE });
      }
    }
    return out;
  }
  const CAP = [
    [0, 1, 0, [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]]], [0, 0, 1, [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]], [0, 0, -1, [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]]],
    [1, 0, 0, [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]]], [-1, 0, 0, [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]]],
  ], CAP_C = RIDGE[1] / lin(GIWA)[1];
  // 단위 오목 우진각 지붕(ρ = 1 기본 + morph 0 = ρ 0 상대 이동)
  // cap = 용마루 단(가로 0.34 m, 높이 0.3 m, 양 끝 0.25 m씩 더 김)을 같은 지오메트리에 넣음: 용마루 선 위에 접어 두고 셰이더가 m 단위로 펼침(그리기 1회 절약)
  function buildRoofGeometry(NU = 12, NV = 6, cap = true) {
    const uv = [], pos = [], pos0 = [], col = [], idx = [], nor = [];
    const Y = (u, v) => v ** 1.45 + 0.14 * Mabs(2 * u - 1) ** 3 * (1 - v) ** 2;
    // 면: eave(u) → ridge(u, ρ). 앞(z +1), 뒤(z −1), 끝(x +1), 끝(x −1)
    const faces = [
      { e: u => [-1 + 2 * u, 1], r: (u, p) => [(-1 + 2 * u) * p, 0] },
      { e: u => [1 - 2 * u, -1], r: (u, p) => [(1 - 2 * u) * p, 0] },
      { e: u => [1, 1 - 2 * u], r: (u, p) => [p, 0] },
      { e: u => [-1, -1 + 2 * u], r: (u, p) => [-p, 0] },
    ];
    for (const f of faces) {
      const b0 = pos.length / 3;
      for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
        const u = i / NU, v = j / NV, [ex, ez] = f.e(u), [r1x, r1z] = f.r(u, 1), [r0x, r0z] = f.r(u, 0), y = Y(u, v);
        pos.push(ex + (r1x - ex) * v, y, ez + (r1z - ez) * v);
        pos0.push((r0x - r1x) * v, 0, (r0z - r1z) * v);
        const c = 0.72 + 0.28 * v; col.push(c, c, c);
        const end = f.e(0)[0] === f.e(1)[0]; uv.push(end ? pos.at(-1) : pos.at(-3), (end ? 2 : 0) + v);
      }
      for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = b0 + j * (NU + 1) + i, b = a + 1, c = a + NU + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    }
    const nRoof = pos.length / 3;
    // 밑면은 지붕에 묻혀 안 보임. uv = (위 2 + 앞 1, 4)
    if (cap) for (const [nx, ny, nz, C4] of CAP) {
      const b0 = pos.length / 3;
      for (const [x, y, z] of C4) { pos.push(x, 1, 0); pos0.push(-x, 0, 0); uv.push((y > 0 ? 2 : 0) + (z > 0 ? 1 : 0), 4); col.push(CAP_C, CAP_C, CAP_C); nor.push(nx, ny, nz); }
      idx.push(b0, b0 + 1, b0 + 2, b0, b0 + 2, b0 + 3);
    }
    // 공용 L.THREE에 BufferGeometry가 없음: PlaneGeometry(BufferGeometry 하위)를 그릇으로 쓰고 속성을 갈아 끼움
    const g = new THREE.PlaneGeometry(1, 1);
    g.deleteAttribute('normal');
    // uv = (처마를 따라간 단위 좌표, 처마 0 ~ 용마루 1에 양 끝 면이면 2를 더한 값): 기왓골과 초가 셰이더용
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2));
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    nor.forEach((v, i) => { g.attributes.normal.array[nRoof * 3 + i] = v; });
    g.morphAttributes.position = [new THREE.BufferAttribute(new Float32Array(pos0), 3)];
    g.morphTargetsRelative = true;
    return g;
  }
  // 기왓골: 처마를 따라 0.32 m마다 밝은 수키와 줄. 화소보다 가늘어지면 평균 밝기로 이어짐(멀리서 어른거리지 않게). 그리기와 삼각형은 그대로
  const inc = (s, name, b) => { const re = new RegExp('#include\\s*<' + name + '>'); if (!re.test(s)) throw new Error('hanok-roofs shader: missing #include <' + name + '>'); return s.replace(re, () => b); };
  const tiles = sh => {
    sh.vertexShader = 'varying float vRow;\nvarying float vUp;\n' + inc(sh.vertexShader, 'begin_vertex', `#include <begin_vertex>
#ifdef USE_INSTANCING
vRow = uv.x * length(instanceMatrix[uv.y > 1.5 ? 2 : 0].xyz) / 0.32;
vUp = uv.y > 1.5 ? uv.y - 2.0 : uv.y;
if (uv.y > 3.5) {
  vRow = 0.0;
  vUp = -1.0;
  transformed += vec3(sign(position.x) * 0.25, uv.x > 1.5 ? 0.2 : -0.1, mod(uv.x, 2.0) > 0.5 ? 0.17 : -0.17) / vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
}
#ifdef USE_INSTANCING_COLOR
else if (instanceColor.r > 0.12) transformed.y = 1.0 - pow(1.0 - vUp, 1.8) - 0.1 * step(vUp, 0.01);
#endif
#else
vRow = uv.x;
vUp = 0.0;
#endif`);
    sh.fragmentShader = 'varying float vRow;\nvarying float vUp;\n' + inc(sh.fragmentShader, 'color_fragment', `#include <color_fragment>
float tile = mix(0.75 + 1.5 * smoothstep(0.15, 0.95, abs(fract(vRow) * 2.0 - 1.0)), 1.45, smoothstep(0.25, 0.7, fwidth(vRow)));
float a = floor(vRow * 14.0), s = fract(sin(a * 12.9898 + floor(vUp * 7.0) * 78.233) * 43758.5453);
float straw = (0.8 + 0.4 * mix(s, 0.5, smoothstep(0.03, 0.12, fwidth(vRow)))) * (1.0 - 0.12 * smoothstep(0.6, 1.0, fract(vUp * 5.0)));
diffuseColor.rgb *= vUp < -0.5 ? 1.0 : vColor.r > 0.08 ? straw : tile;`);
  };
  const MAX = [3000, 1500];
  const create = o => {
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color(), MO = { morphTargetInfluences: [0] };
    let all;
    const api = createStreetProps({
      ...o, geometry: buildRoofGeometry(), material: new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), maxCount: MAX[0], radius: [520, 320], move: 60, target: 'coll', col: true,
      compute: function* (ctx) { if (isKr(o, ctx)) return yield* placeSteps({ ...ctx, hk: circlesOf(o) });
        const hk = o.manifest?.origin ? inTile(hallCircles(o.manifest.origin), ctx) : [];
        return hk.length ? yield* placeSteps({ ...ctx, hk, hall: true }) : []; }, write: () => {},
      onRebuild: placed => {
        const n = [0, 0];
        if (!all[1] && placed.some(it => it.t === 2)) all.push(straw());
        for (const it of placed) {
          const k = it.t >> 1; // 용마루 단(t 1)은 지붕 지오메트리에 들어 있음
          if (it.t === 1 || n[k] >= MAX[k]) continue;
          const m = all[k], i = n[k]++;
          m.setMatrixAt(i, M4.compose(V.set(it.x, it.y, it.z), Q.setFromAxisAngle(UP, it.yaw), S.set(...it.s)));
          m.setColorAt(i, C.setRGB(...it.col));
          MO.morphTargetInfluences[0] = it.m; m.setMorphAt(i, MO);
        }
        all.forEach((m, t) => { m.count = n[t]; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; if (m.morphTexture) m.morphTexture.needsUpdate = true; if (n[t]) m.computeBoundingSphere(); if (all[1]) m.visible = n[t] > 0 || !m.frustumCulled; });
      },
      onDispose: () => { if (all[1]) { o.scene.remove(all[1]); all[1].dispose(); all[1].geometry.dispose(); } },
    });
    // 모프 표는 첫 setMorphAt 때 그때 count 크기로 만들어지므로 용량으로 한 번 만듦(metal-roofs와 같음)
    const m0 = api.mesh, c0 = m0.count;
    m0.material.onBeforeCompile = tiles; m0.material.customProgramCacheKey = () => 'hanok-roofs-tiles-3';
    m0.setColorAt(0, C.set(1, 1, 1)); m0.count = m0.instanceMatrix.count; m0.setMorphAt(0, MO); m0.count = c0; m0.morphTexture.needsUpdate = true;
    m0.name = 'hanok-roofs';
    // 초가 지붕: 같은 셰이더, 성긴 꼴(삼각형 72개, 성읍민속마을처럼 수백 채가 한눈에 보임). 초가 마을 청크에서 처음 놓일 때 만듦
    api.meshes = all = [m0];
    const straw = () => {
      const m = new THREE.InstancedMesh(buildRoofGeometry(3, 3, false), m0.material, MAX[1]);
      m.name = 'thatch-roofs'; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.setColorAt(0, C.set(1, 1, 1)); m.setMorphAt(0, MO); m.receiveShadow = true; m.count = 0; o.scene.add(m);
      return m;
    };
    const PW = makePrecinctWalls(L), up = api.update, off = api.dispose;
    let zones = null, walls = null;
    api.update = (t, p) => {
      up(t, p);
      if (!zones?.length) zones = PW.zonesOf(o);
      const d = p ? Mmin(Infinity, ...zones.map(q => Mhypot(p.x - q.x, p.z - q.z) - q.r)) : Infinity;
      if (!walls && d < PW_ON) walls = PW.create(o); else if (walls && d > PW_OFF) { walls.dispose(); walls = null; }
      walls?.update(t, p);
    };
    api.dispose = () => { off(); walls?.dispose(); walls = null; };
    Object.defineProperty(api, 'walls', { get: () => walls });
    return api;
  };
  return { circlesOf, inHanok, isHanokHouse, wings, placeSteps, place: o => run(placeSteps(o)), buildRoofGeometry, create };
}
