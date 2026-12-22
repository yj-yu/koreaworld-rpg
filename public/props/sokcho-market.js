// [BLDG-D] 속초 중앙시장(관광수산시장) 아케이드 지붕,좌판,입구 문(gpu-a shots-1214-p 속초 3: 38.20377,128.59019 / 38.20472,128.58883 시장 지붕,좌판 없이 보통 상자 건물 길)
//   절차적 추정(실측 아님): 시장 원(가운데,반경)은 저장소 표지 이름 근거(OSM via Overture 가게 점: '예스닭강정중앙 시장점' 38.20562,128.58881,
//   닭강정 가게 '천하닭강정' 38.20442,128.58959)의 둘레와 촬영 두 자리를 덮게 고름. 아케이드 범위,높이,좌판,문 자리 데이터 없음
//   market-arcades.js MARKETS_BIG에 넣지 않음(그 목록,원 목록을 고정한 검사가 있음): 같은 규칙을 이 원 하나로 따로 돌림
// 1. 아케이드 지붕,철골: public/props/market-arcades.js placeSteps 그대로(이 원을 mk로 넘김: 골목 등급 3~5, 폭 ≤ 8 m, 양옆 건물, 처마 = min(옥상 최저 − 0.6, 지반 최고 + 7.5) ≥ 지반 + 4.2)
// 2. 좌판: 아케이드 칸(지붕 띠 하나 = 3 m)마다 양옆 건물 면 앞(가운데에서 폭/2 − 0.55 m), 해시 80 %: 궤짝 상자(2.0 × 0.7 × 0.6, 플라스틱 통,궤짝 색 4종) + 위 물건 판
//   (1.8 × 0.12 × 0.5, 얼음,생선,닭강정,채소 색 4종). 폭 ≥ STALL_SPAN m 칸만(가운데 통로 남김), 네 모서리(±0.9, ±0.3)가 건물 밖이고 차도(등급 ≤ 5) 밖일 때만
// 3. 입구 문: 원 안 골목(등급 3~5, 폭 ≤ 8 m, 다리 아님)의 끝점이 큰 길(등급 ≤ 2 또는 폭 > 8 m) 반폭 + 3 m 안이면 그 어귀,
//   골목 안쪽으로 큰 길 가운데에서 반폭 + 2.5 m 자리(문 점이 이 청크일 때만), 큰 길이 넓은 순 GATES곳(서로 40 m 밖). 모양 = public/props/market-gates.js placeGates 그대로
//   이름 판 글 = 공공 장소 이름 '중앙시장'(market-gates.js NAMES와 같은 일반 이름, 일반 글꼴, 상호,로고 없음)
// 메시 3개(DC +3, 빈 동안 숨김): 0 지붕(반투명, market-arcades와 같은 재질 값), 1 상자(Lambert + instanceColor: 철골,좌판,문), 2 이름 판. 충돌체 없음. 지방 청크(manifest에 없는 청크)만
// 밤: 이름 판 발광 = market-streets.js와 같음(streetlight-pools uGlow × 0.85)
// 번들 밖 모듈(public/props, totalJS 밖): public/props/market-arcades.js create가 같이 만듦(그 placeSteps,buildVault를 넘겨 받음, 서로 import 없음)
import { restCanvas } from '../lib/canvas-rest.js';
import { make as makeGates } from './market-gates.js';
export const SOKCHO = { id: 'sokcho-jungang', lat: 38.2045, lon: 128.5896, r: 130 };
// [BLDG-D 87] 포항 죽도시장(gpu-a shots-1214-v jd0 ~ jd4: 아케이드 지붕만, 좌판,수산물 가게,문 없음): 같은 층을 이 원으로 한 번 더(market-arcades.js create가 만듦)
//   원 = market-arcades.js MARKETS 'pohang-jukdo'와 같음(OSM marketplace way 172241993 둘레, ODbL). 지붕,철골은 그 목록이 이미 그려 roofs: false(좌판 자리 계산에만 씀)
export const JUKDO = { id: 'pohang-jukdo', lat: 36.03523, lon: 129.36826, r: 200 };
// [BLDG-D 89] 대구 서문시장(gpu-a shots-1215-f sm0 ~ sm4: 시장 건물,아케이드,좌판,차양이 어디에도 없고 사무 빌딩처럼 읽힘): 원 = market-arcades MARKETS 'daegu-seomun'.
//   골목이 시장 건물(1 ~ 5지구) 안이라 아케이드 칸이 0 -> halls: 원 + HALL_PAD m 안 큰 상업 건물(k 3, 또는 원 안 큰 건물이 산업 k 6으로 든 시장 동, 바닥 상자 HALL_A m² 이상, 높이 4 ~ 35 m) 변마다 시장 앞면
//   (BAY m마다 열린 가게(짙은 안) / 셔터, 바랜 천 차양 + 앞 띠, 열린 가게 앞 보도 좌판), 큰길 쪽 가장 긴 변에 이름 판. 문은 market-gates.js가 이미 그려 gates: false
export const SEOMUN = { id: 'daegu-seomun', lat: 35.86943, lon: 128.57991, r: 170 };
export const JG_TANG = 0.6, JG_FISH = 0.3;
export const HALL_A = 1200, HALL_PAD = 40, BAY = 3.2, TOP_H = 12;
// [BLDG-D 90] 울산 성남동 젊음의거리(gpu-a shots-1215-h sn0 ~ sn4: 원도심 상가 아케이드,젊음의 거리가 없음, 일반 상가,노면 주차장): 원 = ulsan-sites-data.js SEONGNAM.circle
//   (상가 면 둘,젊음의거리 선을 덮음). 지붕은 이 층이 그림(roofs 참, MARKETS에 없음). clip: 상가 면(OSM landuse=retail) 안이거나 젊음의거리 선 arcPad m 안 항목만
import { SEONGNAM as SEONGNAM_DATA } from './ulsan-sites-data.js';
export const SEONGNAM = { id: 'ulsan-seongnam', ...SEONGNAM_DATA.circle };
// [BLDG-D 93] 제주 동문시장(OSM 시장 블록 27, 시장 건물 앞면,아케이드,문, goods 'jeju'), 칠성로(OSM 제주칠성로 보행길 7, 아케이드 지붕,좌판): 원 = jeju-market-data.js
import { DONGMUN as DONGMUN_DATA, CHILSEONG as CHILSEONG_DATA } from './jeju-market-data.js';
export const DONGMUN = { id: 'jeju-dongmun', ...DONGMUN_DATA.circle }, CHILSEONG = { id: 'jeju-chilseong', ...CHILSEONG_DATA.circle };
export const LABEL = '중앙시장', STALL_SPAN = 4.2, STALL_P = 0.8, GATES = 5, GATE_GAP = 40;
// site: 시장 원(기본 속초), opt: { roofs(지붕,철골 그림, 기본 참), label(문 이름 판 글), name(메시 이름 앞말, 기본 'sokcho-market'), halls(시장 건물 앞면, 기본 거짓), gates(어귀 문, 기본 참),
//   clip((x, z) => 참이면 남김, 기본 없음 = 모두), goods('jeju' = 감귤,생선 좌판, 기본 일반 평판) }
export function make(L, A, site = SOKCHO, opt = {}) {
  const ROOFS = opt.roofs !== false, LBL = opt.label || LABEL, NM = opt.name || 'sokcho-market', HALLS = !!opt.halls, GATES_ON = opt.gates !== false, CLIP = opt.clip || null, JEJU_G = opt.goods === 'jeju';
  const { THREE, createStreetProps, pip, isBldg, mergeParts, warm, hash, run } = L;
  const { max: Mmax, min: Mmin, hypot: Mhypot, atan2: Matan2, floor: Mfloor, sin: Msin, cos: Mcos, PI } = Math;
  const lin = c => c.map(v => v ** 2.2);
  const STEEL = lin([0.42, 0.44, 0.46]);
  const CRATE = [[0.2, 0.38, 0.68], [0.7, 0.18, 0.14], [0.55, 0.55, 0.55], [0.52, 0.38, 0.22]].map(lin);
  const GOODS = [[0.88, 0.92, 0.95], [0.62, 0.66, 0.7], [0.72, 0.36, 0.12], [0.34, 0.56, 0.22]].map(lin);
  // [BLDG-D 93] 제주 좌판(opt.goods 'jeju', 동문시장,칠성로): 평판 하나 대신 감귤 더미(JG_TANG) / 얼음 판 + 은빛 생선(JG_FISH) / 푸성귀, 추정
  const TANG = [[0.95, 0.5, 0.06], [0.98, 0.6, 0.1]].map(lin), ICE = lin([0.86, 0.9, 0.93]), FISH = [[0.62, 0.66, 0.7], [0.4, 0.45, 0.52]].map(lin), GREEN = lin([0.3, 0.52, 0.18]);
  const jejuGoods = (out, x, y, z, yaw, len, dep, hv) => {
    const ex = Mcos(yaw), ez = -Msin(yaw), n = Mmax(2, Mfloor(len / 0.6));
    if (hv < JG_TANG) { for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n - 0.5) * (len - 0.3); out.push({ t: 1, x: x + ex * a, y: y + 0.09, z: z + ez * a, yaw, s: [len / n - 0.08, 0.18, dep - 0.12], col: TANG[i & 1] }); } return; }
    if (hv < JG_TANG + JG_FISH) {
      out.push({ t: 1, x, y: y + 0.03, z, yaw, s: [len, 0.06, dep], col: ICE });
      for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n - 0.5) * (len - 0.3); out.push({ t: 1, x: x + ex * a, y: y + 0.08, z: z + ez * a, yaw: yaw + PI / 2, s: [0.12, 0.05, dep - 0.1], col: FISH[i & 1] }); }
      return;
    }
    out.push({ t: 1, x, y: y + 0.06, z, yaw, s: [len, 0.12, dep], col: GREEN });
  };
  // 시장 건물 앞면 색: 열린 가게 안(짙음), 셔터, 바랜 천 차양 6색, 이름 판 바탕
  const INNER = lin([0.1, 0.09, 0.08]), SHUT = lin([0.7, 0.71, 0.7]), BOARD = lin([0.12, 0.24, 0.45]);
  const AWN = [[0.62, 0.2, 0.16], [0.18, 0.36, 0.6], [0.24, 0.5, 0.3], [0.85, 0.7, 0.2], [0.82, 0.45, 0.16], [0.8, 0.8, 0.76]].map(lin);
  const G = makeGates(L);
  const isKr = (o, tx, tz) => !!o.manifest?.chunks && !o.manifest.chunks[tx + ',' + tz];
  const circleOf = O => ({ id: site.id, x: (site.lon - O.lon) * O.kx, z: -(site.lat - O.lat) * O.kz, r: site.r });
  const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = Mmax(0, Mmin(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Mhypot(x - ax - t * dx, z - az - t * dz); };
  // 어귀 문 목록 [[x, z, yaw(시장 안쪽), 골목 반폭, 0]] (이 청크 문만)
  const gatesOf = ({ tx, tz, roads = [] }, m) => {
    const big = roads.filter(r => (r.c <= 2 || r.w > 8) && !r.bridge && r.pts?.length > 1), cand = [];
    for (const rw of roads) {
      if (rw.c < 3 || rw.c > 5 || !(rw.w <= 8) || rw.bridge || !(rw.pts?.length > 1)) continue;
      const P = rw.pts;
      for (const [p, q] of [[P[0], P[1]], [P[P.length - 1], P[P.length - 2]]]) {
        if (Mhypot(p[0] - m.x, p[1] - m.z) > m.r) continue;
        const l = Mhypot(q[0] - p[0], q[1] - p[1]); if (l < 3) continue;
        const ux = (q[0] - p[0]) / l, uz = (q[1] - p[1]) / l;
        let best = null;
        for (const b of big) for (let i = 1; i < b.pts.length; i++) { const d = segD(p[0], p[1], ...b.pts[i - 1], ...b.pts[i]); if (d < b.w / 2 + 3 && (!best || b.w > best.w)) best = { w: b.w, d }; }
        if (!best) continue;
        const k = Mmax(0, best.w / 2 + 2.5 - best.d), gx = p[0] + ux * k, gz = p[1] + uz * k;
        if (k > l || Mfloor(gx / 500) !== tx || Mfloor(gz / 500) !== tz) continue;
        cand.push({ g: [gx, gz, Matan2(ux, uz), rw.w / 2, 0], w: best.w });
      }
    }
    cand.sort((a, b) => b.w - a.w || a.g[0] - b.g[0] || a.g[1] - b.g[1]);
    const out = [];
    for (const c of cand) if (out.length < GATES && out.every(g => Mhypot(g[0] - c.g[0], g[1] - c.g[1]) >= GATE_GAP)) out.push(c.g);
    return out;
  };
  // 시장 건물 앞면(opt.halls): 이 청크 충돌 건물 중 시장 건물마다 변을 따라 가게 칸,차양,좌판, 큰길 쪽 가장 긴 변에 이름 판(t 2 글 + t 1 바탕)
  function halls({ tx, tz, coll = [], rd, H, m }, out, rec, inB) {
    rec.halls = 0; rec.bays = 0; rec.hallStalls = 0; rec.boards = 0;
    for (const b of coll) {
      if (b.bx !== undefined || b.tank || b.ledge || !isBldg(b) || (b.k !== 3 && b.k !== 6) || !(b.pts?.length >= 6)) continue;
      const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2;
      if (Mfloor(cx / 500) !== tx || Mfloor(cz / 500) !== tz || (b.x1 - b.x0) * (b.z1 - b.z0) < HALL_A || Mhypot(cx - m.x, cz - m.z) > m.r + HALL_PAD) continue;
      const h = b.top - H(cx, cz);
      if (h < 4 || h > 35) continue;
      rec.halls++;
      const P = b.pts, n = P.length >> 1;
      let best = null;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, ax = P[2 * i], az = P[2 * i + 1], dx = P[2 * j] - ax, dz = P[2 * j + 1] - az, len = Mhypot(dx, dz);
        if (len < 6) continue;
        const ex = dx / len, ez = dz / len;
        let nx = ez, nz = -ex;
        if (pip(ax + dx / 2 + nx * 0.5, az + dz / 2 + nz * 0.5, P)) { nx = -nx; nz = -nz; }
        const yaw = Matan2(-ez, ex);
        if ((!best || len > best.len) && rd(ax + dx / 2 + nx * 4, az + dz / 2 + nz * 4, 0, 9)) best = { ax, az, ex, ez, nx, nz, len, yaw };
        for (let s = 0.8 + BAY / 2; s + BAY / 2 <= len - 0.8; s += BAY) {
          const wx = ax + ex * s, wz = az + ez * s;
          if (inB(wx + nx * 0.6, wz + nz * 0.6)) continue;
          const g = H(wx + nx * 0.6, wz + nz * 0.6), open = hash(wx * 0.41, wz * 0.73) < 0.65, k = Mfloor(hash(wx * 1.7, wz * 0.3) * AWN.length) % AWN.length;
          out.push({ t: 1, x: wx + nx * 0.04, y: g + 1.3, z: wz + nz * 0.04, yaw, s: [BAY - 0.2, 2.6, 0.04], col: open ? INNER : SHUT });
          rec.bays++;
          if (!rd(wx + nx * 1.4, wz + nz * 1.4, 0, 5) && !inB(wx + nx * 1.4, wz + nz * 1.4)) {
            out.push({ t: 1, x: wx + nx * 0.7, y: g + 2.95, z: wz + nz * 0.7, yaw, s: [BAY - 0.1, 0.06, 1.3], col: AWN[k] });
            out.push({ t: 1, x: wx + nx * 1.34, y: g + 2.78, z: wz + nz * 1.34, yaw, s: [BAY - 0.1, 0.3, 0.03], col: AWN[k] });
          }
          if (!open || hash(wz * 0.9, wx * 1.1) >= 0.7) continue;
          const px = wx + nx * 1.0, pz = wz + nz * 1.0;
          if (![[1.2, 0.35], [-1.2, 0.35], [1.2, -0.35], [-1.2, -0.35]].every(([a, c]) => { const qx = px + ex * a + nx * c, qz = pz + ez * a + nz * c; return !inB(qx, qz) && !rd(qx, qz, 0, 5); })) continue;
          const kc = Mfloor(hash(px, pz) * 4) & 3, kg = Mfloor(hash(pz * 1.3, px * 0.7) * 4) & 3;
          out.push({ t: 1, x: px, y: g + 0.35, z: pz, yaw, s: [2.4, 0.7, 0.7], col: CRATE[kc] });
          if (JEJU_G) jejuGoods(out, px, g + 0.7, pz, yaw, 2.2, 0.6, hash(px * 0.53, pz * 0.71)); else out.push({ t: 1, x: px, y: g + 0.76, z: pz, yaw, s: [2.2, 0.12, 0.6], col: GOODS[kg] });
          rec.hallStalls++;
        }
      }
      if (best) {
        const { ax, az, ex, ez, nx, nz, len, yaw } = best, s = len / 2, wx = ax + ex * s, wz = az + ez * s, g = H(wx + nx, wz + nz), W = Mmin(14, len - 2), y = g + Mmin(h - 1.4, 7.5);
        out.push({ t: 1, x: wx + nx * 0.15, y, z: wz + nz * 0.15, yaw, s: [W, 1.8, 0.25], col: BOARD });
        out.push({ t: 2, x: wx + nx * 0.29, y, z: wz + nz * 0.29, yaw: Matan2(nx, nz), s: [W * 0.85, 1.4, 1] });
        rec.boards++;
        // [BLDG-D 92] gpu-a shots-1215-k sm: 시장 건물이 사무 빌딩처럼 읽힘 -> TOP_H m 넘는 건물은 옥상 2.2 m 아래 큰 이름 판(폭 ≤ 22 m, 2.8 m)도
        if (h > TOP_H) {
          const WT = Mmin(22, len - 2), yt = g + h - 2.2;
          out.push({ t: 1, x: wx + nx * 0.15, y: yt, z: wz + nz * 0.15, yaw, s: [WT, 2.8, 0.25], col: BOARD });
          out.push({ t: 2, x: wx + nx * 0.29, y: yt, z: wz + nz * 0.29, yaw: Matan2(nx, nz), s: [WT * 0.85, 2.2, 1] });
          rec.boards++;
        }
      }
    }
  }
  // 반환 [{ t: 0 지붕 / 1 상자 / 2 이름 판, x, y, z, yaw, s, col, pt, rl }], 기록 placeSteps.last = { lanes, cells, stalls, gates, (halls 켜면) halls, bays, hallStalls, boards }
  function* placeSteps(ctx) {
    const { bAt, rd, H, m } = ctx, out = [], rec = { lanes: [], cells: 0, stalls: 0, gates: [] };
    const inB = (x, z) => bAt(x, z).some(o => isBldg(o) && pip(x, z, o.pts));
    const arc = yield* A.placeSteps({ ...ctx, mk: [m] });
    rec.lanes = A.placeSteps.last?.lanes || [];
    for (const it of arc) {
      if (it.t) { if (ROOFS) out.push({ ...it, t: 1, col: STEEL }); continue; }
      if (ROOFS) out.push(it);
      rec.cells++;
      const span = it.s[0];
      if (span < STALL_SPAN) continue;
      // 지붕 띠 yaw = 골목 yaw + 90°: 골목 방향 e = (cos, −sin)(골목 yaw), 가로 n = (sin, cos)(골목 yaw)
      const ly = it.yaw - PI / 2, ex = Mcos(ly), ez = -Msin(ly), nx = Msin(ly), nz = Mcos(ly);
      for (const sd of [1, -1]) {
        const d = span / 2 - 0.55, x = it.x + nx * d * sd, z = it.z + nz * d * sd;
        if (hash(x * 0.37, z * 0.61) >= STALL_P) continue;
        if (![[0.9, 0.3], [0.9, -0.3], [-0.9, 0.3], [-0.9, -0.3]].every(([a, b]) => { const px = x + ex * a + nx * b, pz = z + ez * a + nz * b; return !inB(px, pz) && !rd(px, pz, 0, 5); })) continue;
        const g = H(x, z), k = Mfloor(hash(x, z) * 4) & 3, kg = Mfloor(hash(z * 1.3, x * 0.7) * 4) & 3;
        out.push({ t: 1, x, y: g + 0.35, z, yaw: ly, s: [2.0, 0.7, 0.6], col: CRATE[k] });
        if (JEJU_G) jejuGoods(out, x, g + 0.7, z, ly, 1.8, 0.5, hash(x * 0.53, z * 0.71)); else out.push({ t: 1, x, y: g + 0.76, z, yaw: ly, s: [1.8, 0.12, 0.5], col: GOODS[kg] });
        rec.stalls++;
      }
    }
    yield;
    if (HALLS) halls(ctx, out, rec, inB);
    const list = GATES_ON ? gatesOf(ctx, m) : [];
    for (const it of G.placeGates(ctx, list)) out.push(it.t ? { ...it, t: 2 } : { ...it, t: 1 });
    rec.gates = GATES_ON ? (G.placeGates.last || []).map(g => ({ x: g.x, z: g.z, W: g.W, b: g.b })) : [];
    if (CLIP) {
      const keep = out.filter(it => CLIP(it.x, it.z));
      rec.cells = keep.filter(it => it.t === 0).length; rec.stalls = keep.filter(it => it.t === 1 && it.s[0] === 2.0 && it.s[1] === 0.7).length; rec.gates = rec.gates.filter(g => CLIP(g.x, g.z));
      out.length = 0; out.push(...keep);
    }
    placeSteps.last = rec;
    return out;
  }
  function atlas() {
    const cv = document.createElement('canvas'), c = cv.getContext('2d');
    cv.width = 256; cv.height = 64;
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = 'bold 46px "Noto Sans KR","Noto Sans CJK KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
    c.fillText(LBL, 128, 34, 236);
    const t = restCanvas(new THREE.CanvasTexture(cv));
    return t;
  }
  const MAX = [400, 6000, 20], NIGHT = 0.85, NIGHTC = [1, 0.88, 0.7];
  const create = o => {
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), QR = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), RX = new THREE.Vector3(1, 0, 0), FZ = new THREE.Vector3(0, 0, 1), V = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
    const box = new THREE.InstancedMesh(mergeParts([[new THREE.BoxGeometry(1, 1, 1), [1, 1, 1]]]), new THREE.MeshLambertMaterial(), MAX[1]);
    box.name = NM; box.count = 0; box.visible = false; box.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.scene.add(box); warm(box);
    const txt = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshLambertMaterial({ map: atlas(), alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }), MAX[2]);
    txt.name = NM + '-text'; txt.count = 0; txt.visible = false; txt.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.scene.add(txt); warm(txt);
    const O = o.manifest?.origin, m = O ? circleOf(O) : null;
    let all;
    const near = (tx, tz) => m && m.x + m.r + 60 >= tx * 500 && m.x - m.r - 60 <= tx * 500 + 500 && m.z + m.r + 60 >= tz * 500 && m.z - m.r - 60 <= tz * 500 + 500;
    const api = createStreetProps({
      ...o, geometry: A.buildVault(), material: new THREE.MeshLambertMaterial({ color: new THREE.Color().setRGB(...lin([0.9, 0.91, 0.86])), transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide }),
      maxCount: MAX[0], radius: [520, 320], move: 60, target: 'coll', shadow: false,
      compute: function* (ctx) { return isKr(o, ctx.tx, ctx.tz) && near(ctx.tx, ctx.tz) ? yield* placeSteps({ ...ctx, m }) : []; }, write: () => {},
      onRebuild: placed => {
        const n = [0, 0, 0];
        for (const it of placed) {
          if (n[it.t] >= MAX[it.t]) continue;
          const mm = all[it.t], i = n[it.t]++;
          Q.setFromAxisAngle(UP, it.yaw);
          if (it.pt) Q.multiply(QR.setFromAxisAngle(RX, -it.pt));
          if (it.rl) Q.multiply(QR.setFromAxisAngle(FZ, it.rl));
          mm.setMatrixAt(i, M4.compose(V.set(it.x, it.y, it.z), Q, S.set(...it.s)));
          if (it.t === 1) mm.setColorAt(i, C.setRGB(...it.col));
        }
        all.forEach((mm, t) => { mm.count = n[t]; mm.visible = n[t] > 0; mm.instanceMatrix.needsUpdate = true; if (mm.instanceColor) mm.instanceColor.needsUpdate = true; if (n[t]) mm.computeBoundingSphere(); });
      },
      onDispose: () => { for (const mm of [box, txt]) { o.scene.remove(mm); mm.dispose(); mm.geometry.dispose(); mm.material.map?.dispose(); mm.material.dispose(); } },
    });
    api.mesh.name = NM + '-roof';
    api.meshes = all = [api.mesh, box, txt];
    const tm = txt.material, up = api.update;
    tm.emissive.setRGB(...NIGHTC);
    let src = null;
    api.update = (dt, p) => { up(dt, p); src ||= o.scene.getObjectByName?.('streetlight-pools') || null; tm.emissiveIntensity = NIGHT * (src?.material?.uniforms?.uGlow?.value || 0); };
    return api;
  };
  return { circleOf, gatesOf, placeSteps, place: o => run(placeSteps(o)), create };
}
