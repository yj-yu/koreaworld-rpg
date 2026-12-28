// 지방 7개 광역,특별자치시 옛 도심의 작은 공원(OSM leisure=park, 1 ha 미만): 정자, 운동 기구, 의자, 나무. 모양,색,자리는 절차적 추정(실측 아님), 공원 면만 OSM(ODbL)
// 자리: public/props/small-parks-data.js(scripts/bake-small-parks.mjs), 플레이어가 처음 지방 청크(manifest에 없는 청크)에 들어설 때 받음(서울에서만 놀면 안 받음)
// 소품(공원 가운데가 이 청크인 공원만, 모두 런타임에서 다시 봄: 바닥 점이 건물 안이거나 길(등급 ≤ 6) 0.3 m 안이면 그 소품 없음, 정자,운동 마당은 바닥 높이 차 ≤ 0.6 m):
//   정자(4.2 m 사각): 마루(최고 지반 + 0.5) + 기둥 4 + 도리 + 3단 기와색 지붕 + 꼭지 (public/props/apt-grounds.js 정자 모양을 크게)
//   운동 마당(7 × 4.5 m): 흙색 판(최고 지반 + 0.08, 바닥 판 위) + 기구 4 = 철봉(기둥 2, 2.3 m, 가로대), 허리 돌리기(기둥 + 손잡이 + 발판 원판), 윗몸 일으키기 판(0.35 rad 기운 판 + 받침), 공중 걷기(기둥 2 + 위 보 + 흔들 막대 2 + 발판 2)
//   바닥(gpu-a shots-1213-h 1: 둘레 회색 포장과 같아 빈터처럼 보임): 면 고리(자료) 안 1 m 칸을 줄마다 이은 판에 풀색, 정자,운동 마당 둘레 5 m 흙색.
//     칸이 건물 아래(네 귀)거나 길 0.55 m 안이면 없음(면 안 건물, gpu-a shots-1213-h 2). 윗면 지반 + 0.04(보행로 등급 7,8 도로 높이 0.06 ~ 0.065 아래라 공원 안 길은 위에 보임)
//   의자: 1.6 m 앉는 판 + 등판(바깥쪽) + 다리 2, 공원 안쪽을 봄
//   나무: 둘레 2.5 m(8점) 안 건물이 있으면 없음. 느티,소나무를 streamer.addTrees(청크 가로수와 같은 나무 풀,재질; 새 재질 없음)로, 높이 느티 6.5 + 해시 × 2.5, 소나무 6 + 해시 × 2 m, 지반 = heightAt
// 메시: 단위 상자 small-parks(Lambert + instanceColor, DC +1), 나무는 가로수 재질 나무 묶음(느티 줄기,잎 / 소나무 줄기,잎, 있을 때 DC +2 ~ +4). 충돌체 없음
// 번들 밖 모듈(public/props, totalJS 밖): src/street-props-bundle.js가 처음 쓸 때 URL로 받아 make(L).create(o)
// 지방 역 둘레 빈 땅 광장(public/props/station-plazas.js): 아래 create가 역 기준점 NEAR_ON m 안에서 만들고 NEAR_OFF m 밖이면 해제
import { make as makeStationPlazas, NEAR_ON as SP_ON, NEAR_OFF as SP_OFF } from './station-plazas.js';
// 지방 KTX 역 건물 껍질(public/props/station-skins.js): 지방 청크에 처음 들면 역 자료를 받고, 껍질 입힐 역 가운데 SK_ON m 안에서 만들고 SK_OFF m 밖이면 해제
import { make as makeStationSkins, loadRows as skinRows, NEAR_ON as SK_ON, NEAR_OFF as SK_OFF } from './station-skins.js';
// [BLDG-D 89] 지방 이름난 광장(public/props/plaza-sites.js, 여수 이순신광장): 광장 가운데 PS_ON m 안에서 만들고 PS_OFF m 밖이면 해제
import { make as makePlazaSites, NEAR_ON as PS_ON, NEAR_OFF as PS_OFF } from './plaza-sites.js';
// [BLDG-D 90] 울산 태화강 국가정원 정원(public/props/gardens.js: 대숲,대숲 길,꽃밭): 정원 가운데 GD_ON m 안에서 만들고 GD_OFF m 밖이면 해제
// 차밭 가운데(tea-fields-data.js와 같은 자리)와 만들고 푸는 거리(m)
export const TEA_AT = [[9416, 316508], [-60116, 472741]], TEA_ON = 2200, TEA_OFF = 3000;
// 대숲 가운데(bamboo-groves-data.js)와 거리(m)
// 제주 모래 해변(public/props/beaches.js) 가운데 자리
export const BEACH_AT = [[-58623, 483286], [-63332, 483226], [-59937, 481766], [-58121, 480230], [-56925, 479990], [-50080, 479473], [-12401, 470282], [-65246, 462963], [-4775, 458354], [-59348, 456625], [-4537, 456189], [-3462, 455402], [-46402, 451454], [-3105, 450902], [-1742, 449663], [-6855, 449482], [-10370, 448403], [-34574, 448254], [-27172, 446370], [-16010, 444982], [-19294, 444785], [-14794, 444735]], BEACH_ON = 1700, BEACH_OFF = 2200;
// 고창 학원농장 청보리밭(barley-fields-data.js)
export const BARLEY_AT = [[-38592, 243089]], BARLEY_ON = 1500, BARLEY_OFF = 2000;
export const BAMBOO_AT = [[658, 248461]], BAMBOO_ON = 1500, BAMBOO_OFF = 2000;
import { make as makeGardens, NEAR_ON as GD_ON, NEAR_OFF as GD_OFF } from './gardens.js';
// Mapped playgrounds (OSM, public/grounds/playgrounds) in these parks: their ground, lamps, seats and trees leave them free
import { playgroundsRound, waitForPlaygrounds } from '../grounds/playgrounds/real.js';
// ... and so do their lamps and seats where the map has some
import { mappedPoints } from '../grounds/points/real.js';
export function make(L) {
  const { THREE, createStreetProps, pip, isBldg, mergeParts, hash, run } = L;
  const { max: Mmax, min: Mmin, sin: Msin, cos: Mcos, floor: Mfloor, ceil: Mceil, hypot: Mhypot, atan2: Matan2, PI } = Math;
  const lin = c => c.map(v => v ** 2.2);
  // apt-grounds.js 정자 색
  const TILE = lin([0.28, 0.31, 0.3]), TIMBER = lin([0.5, 0.3, 0.18]);
  const GRASS = lin([0.36, 0.46, 0.24]), EARTH = lin([0.6, 0.52, 0.4]), WOOD = lin([0.55, 0.38, 0.22]), IRON = lin([0.18, 0.18, 0.2]), DIRT = lin([0.56, 0.47, 0.36]);
  const YEL = lin([0.92, 0.76, 0.2]), GRN = lin([0.25, 0.6, 0.35]), BLU = lin([0.2, 0.42, 0.78]), STEEL = lin([0.6, 0.6, 0.62]);
  // 웅덩이 PX,PZ 6 m(gpu-a shots-1214-f 울산 4: 8 m 베이지 원이 조금 강함)
  const LAMP_A = 600, LAMP_G = 14, LAMP_H = 4.2, LAMP_PER = 350, LAMP_MAX = 14, LAMPC = lin([0.92, 0.9, 0.82]), LED = [1, 0.84, 0.66], GLOW = 8, LMAX = 600, PX = 6, PZ = 6, LIFT = 0.29;
  const C0 = 500, isKr = (o, tx, tz) => !!o.manifest?.chunks && !o.manifest.chunks[tx + ',' + tz];
  // 자료 → 청크 키(공원 가운데) → [{ x, z, A, city, ring: [x, z, ...], props: [[k, x, z, yaw(rad)]] }]
  const index = data => {
    const BY = new Map();
    for (const [x, z, A, city, F, G = []] of data) {
      const ring = []; for (let i = 0; i + 1 < G.length; i += 2) ring.push(x + G[i] / 10, z + G[i + 1] / 10);
      const props = [];
      for (let i = 0; i + 3 < F.length; i += 4) props.push([F[i], x + F[i + 1] / 10, z + F[i + 2] / 10, F[i + 3] * PI / 180]);
      const k = Mfloor(x / C0) + ',' + Mfloor(z / C0);
      (BY.get(k) || BY.set(k, []).get(k)).push({ x, z, A, city, ring, props });
    }
    return BY;
  };
  // 반환 [{ x, y(가운데), z, yaw, s, col, p(로컬 x축 기울기), g(바닥 판 1), tree: [종류 0 느티 1 소나무, 높이, 돌림] (낮 메시 크기 0) }]
  //   기록 placeSteps.last = { parks, pavilions, gyms, benches, trees, skipped, ground(판), cells(1 m 칸) }
  // [gpu-a shots-1214-c 울산 3] 35.5372,129.3370 공원 잔디에 띠 모양 이음선, 21시 공원 전체 캄캄(정자,놀이터 안 보임)
  //   smooth(런타임 켬, 기본 끔): 잔디 판 색 = 풀색 × (0.97 + 0.06 × 해시(공원, 6 m 줄 묶음)). 1 m 줄마다 다른 색(0.92 ~ 1.08)이던 판이 이웃 줄과 0.02 m 겹친 같은 높이 면에서
  //     번갈아 비쳐 줄무늬였음: 이웃 줄이 같은 색이면 겹친 면이 안 보임
  //   lamps(런타임 켬, 기본 끔): 면 넓이 LAMP_A m² 이상 공원에 LAMP_G m 격자 점(공원 가운데 기준) 중 면 안 2.5 m 들어온 곳, 건물,길 밖, 소품 자리 2.5 m 밖에
  //     공원등(기둥 0.14 × LAMP_H m + 머리, 넓이 LAMP_PER m²마다 하나, 많아야 LAMP_MAX). 머리 it.lh = 밤 층(block-yards와 같은 Lambert 발광 + streetlight-pools 웅덩이)
  // [gpu-a shots-1214-f 울산 4] smooth 뒤에도 13시 잔디에 줄 이음선: 1 m 줄 판 윗면이 줄마다 자기 위아래 지반 최고라 비탈에서 줄마다 (기울기 × 1 m) 계단, 그 옆면,그림자가 선
  //   flush(런타임 켬, 기본 끔): 판 윗면 = 네 모서리 지반(양끝 × 줄 위아래 ±0.5 m)에 맞춘 평면(가운데 = 평균 + 0.04 + 비틀림/4, 줄 방향 기울기 p, 가로 기울기 rl)
  //     이웃 줄과 같은 경계선 지반을 쓰므로 계단 없음(곡면 차이만). rl = 로컬 z축(판 길이) 둘레 회전, write가 씀(it.r은 createStreetProps 항목별 반경이라 피함)
  function* placeSteps({ tx, tz, bAt, rd, H, BY, smooth = false, lamps = false, flush = false, mapped = null }) {
    const out = [], st = { parks: 0, pavilions: 0, gyms: 0, benches: 0, trees: 0, skipped: 0, ground: 0, cells: 0, ...(lamps ? { lamps: 0 } : {}) };
    const inB = (x, z) => bAt(x, z).some(o => isBldg(o) && pip(x, z, o.pts));
    const real = playgroundsRound((tx + 0.5) * C0, (tz + 0.5) * C0, 450);
    const ok = (x, z) => !rd(x, z, 0.3, 6) && !inB(x, z) && !real.covers(x, z, 0.3);
    // 바닥: 1 m 칸(세계 축) 가운데가 면 안, 칸 가운데와 둘레 8점(귀,변 가운데 ±0.5)이 건물 밖, 가운데가 길(등급 ≤ 6) 0.55 m 밖이고 둘레 8점이 0.05 m 밖이면 칸(0.5 m보다 가는 건물 끝은 들 수 있음). 줄(z)마다 이어진 칸을 12 m 이하 판으로
    //   판 (길이) × 0.3 × 1.02, 윗면 = 양끝 줄 위아래 지반 최고 + 0.04, 줄 방향 기울기. 색: 정자,운동 마당 가운데 5 m 안은 흙색, 나머지 풀색 × 해시 0.92 ~ 1.08
    const CELL9 = [[-0.5, -0.5], [0, -0.5], [0.5, -0.5], [-0.5, 0], [0.5, 0], [-0.5, 0.5], [0, 0.5], [0.5, 0.5]];
    const ground = function* (pk) {
      const R = pk.ring; let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (let i = 0; i < R.length; i += 2) { x0 = Mmin(x0, R[i]); x1 = Mmax(x1, R[i]); z0 = Mmin(z0, R[i + 1]); z1 = Mmax(z1, R[i + 1]); }
      const hubs = pk.props.filter(q => q[0] <= 1).map(q => [q[1], q[2]]);
      const tone = (x, z) => hubs.some(([a, b]) => Mhypot(x - a, z - b) < 5) ? 1 : 0;
      const cell = (x, z) => pip(x, z, R) && !real.covers(x, z, 0) && !rd(x, z, 0.55, 6) && !inB(x, z) && CELL9.every(([a, b]) => !inB(x + a, z + b) && !rd(x + a, z + b, 0.05, 6));
      const top = (x, z) => Mmax(H(x, z - 0.5), H(x, z + 0.5)) + 0.04;
      const run = (a, b, z, t) => {
        const k = Mceil((b - a) / 12);
        for (let j = 0; j < k; j++) {
          const s0 = a + (b - a) * j / k, s1 = a + (b - a) * (j + 1) / k, l = s1 - s0, y0 = top(s0, z), y1 = top(s1, z), cx = (s0 + s1) / 2;
          const col = t ? EARTH : GRASS.map(v => v * (smooth ? 0.97 + 0.06 * hash(Math.round(pk.x) + 5, Mfloor(z / 6)) : 0.92 + 0.16 * hash(Math.round(cx * 3) + 11, Math.round(z * 3))));
          if (flush) {
            const a0 = H(s0, z - 0.5), a1 = H(s0, z + 0.5), b0 = H(s1, z - 0.5), b1 = H(s1, z + 0.5), ym = (a0 + a1 + b0 + b1) / 4, tw = Math.abs(a0 + b1 - a1 - b0) / 4;
            const px = (b0 + b1 - a0 - a1) / 2, pz = (a1 + b1 - a0 - b0) / 2;
            out.push({ x: cx, y: ym + 0.04 + tw - 0.15, z, yaw: PI / 2, s: [1.02, 0.3, Math.hypot(l, px) + 0.02], col, p: -Matan2(px, l), rl: -Matan2(pz, 1), g: 1 });
          } else out.push({ x: cx, y: (y0 + y1) / 2 - 0.15, z, yaw: PI / 2, s: [1.02, 0.3, l + 0.02], col, p: -Matan2(y1 - y0, l), g: 1 });
          st.ground++;
        }
      };
      let n = 0;
      for (let z = Mfloor(z0) + 0.5; z < z1; z += 1) {
        if (++n % 16 === 0) yield;
        let a = null, t = 0;
        for (let x = Mfloor(x0) + 0.5; x < x1 + 1; x += 1) {
          const c = x < x1 && cell(x, z), tt = c ? tone(x, z) : 0;
          if (c) st.cells++;
          if (a !== null && (!c || tt !== t)) { run(a, x - 0.5, z, t); a = null; }
          if (c && a === null) { a = x - 0.5; t = tt; }
        }
      }
    };
    for (const pk of BY.get(tx + ',' + tz) || []) {
      yield;
      st.parks++;
      for (const [k, px, pz, yaw] of pk.props) {
        const c = Mcos(yaw), s = Msin(yaw), at = (lx, lz) => [px + c * lx + s * lz, pz - s * lx + c * lz];
        const box = (lx, y, lz, sz, col, p) => { const [x, z] = at(lx, lz); out.push(p ? { x, y, z, yaw, s: sz, col, p } : { x, y, z, yaw, s: sz, col }); };
        // 바닥 점들(hx, hz 반폭 격자 3 × 3)이 모두 ok일 때 [최저, 최고] 지반
        const floor = (hx, hz) => { let lo = Infinity, hi = -Infinity; for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) { const [x, z] = at(i * hx, j * hz); if (!ok(x, z)) return null; const y = H(x, z); lo = Mmin(lo, y); hi = Mmax(hi, y); } return [lo, hi]; };
        if (k === 0) {
          const f = floor(2.1, 2.1); if (!f || f[1] - f[0] > 0.6) { st.skipped++; continue; }
          const [lo, hi] = f, ft = hi + 0.5;
          box(0, (ft + lo - 0.1) / 2, 0, [4.2, ft - lo + 0.1, 4.2], TIMBER);
          for (const a of [-1.9, 1.9]) for (const b of [-1.9, 1.9]) box(a, ft + 1.3, b, [0.2, 2.6, 0.2], TIMBER);
          for (const a of [-1.9, 1.9]) { box(0, ft + 2.67, a, [4.0, 0.16, 0.16], TIMBER); box(a, ft + 2.67, 0, [0.16, 0.16, 4.0], TIMBER); }
          box(0, ft + 2.85, 0, [5.4, 0.2, 5.4], TILE); box(0, ft + 3.2, 0, [4.0, 0.5, 4.0], TILE); box(0, ft + 3.6, 0, [2.4, 0.34, 2.4], TILE); box(0, ft + 3.9, 0, [0.6, 0.28, 0.6], TILE);
          st.pavilions++;
        } else if (k === 1) {
          const f = floor(3.5, 2.25); if (!f || f[1] - f[0] > 0.6) { st.skipped++; continue; }
          const [lo, hi] = f, g = hi + 0.08;
          box(0, (g + lo - 0.1) / 2, 0, [7, g - lo + 0.1, 4.5], DIRT);
          // 철봉(로컬 x −2.4)
          for (const b of [-0.55, 0.55]) box(-2.4 + b, g + 1.15, 0, [0.1, 2.3, 0.1], YEL);
          box(-2.4, g + 2.25, 0, [1.3, 0.06, 0.06], STEEL);
          // 허리 돌리기(−0.8)
          box(-0.8, g + 0.65, 0.3, [0.12, 1.3, 0.12], GRN); box(-0.8, g + 1.25, 0.3, [0.8, 0.06, 0.06], STEEL); box(-0.8, g + 0.15, -0.25, [0.6, 0.06, 0.6], GRN);
          // 윗몸 일으키기 판(0.8): 로컬 z로 기운 판 + 높은 쪽 받침
          box(0.8, g + 0.45, 0, [0.45, 0.06, 1.6], BLU, 0.35); box(0.8, g + 0.38, -0.65, [0.1, 0.76, 0.1], BLU);
          // 공중 걷기(2.4)
          for (const b of [-0.6, 0.6]) box(2.4 + b, g + 0.85, 0, [0.1, 1.7, 0.1], YEL);
          box(2.4, g + 1.7, 0, [1.3, 0.1, 0.1], YEL);
          for (const b of [-0.25, 0.25]) { box(2.4 + b, g + 1.1, 0, [0.05, 1.1, 0.05], STEEL); box(2.4 + b, g + 0.5, 0.08, [0.2, 0.04, 0.3], GRN); }
          st.gyms++;
        } else if (k === 2) {
          // 로컬 +z = 공원 안쪽(앞), 등판은 뒤(−z)
          if (![[-0.8, 0], [0.8, 0], [0, -0.3], [0, 0.3]].every(([a, b]) => ok(...at(a, b))) || mapped?.('seat', px, pz)) { st.skipped++; continue; }
          const g = H(px, pz);
          box(0, g + 0.45, 0, [1.6, 0.06, 0.45], WOOD);
          box(0, g + 0.75, -0.22, [1.6, 0.4, 0.05], WOOD);
          for (const a of [-0.65, 0.65]) box(a, g + 0.21, 0, [0.06, 0.42, 0.42], IRON);
          st.benches++;
        } else {
          if (![[0, 0], [0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]].every(([a, b]) => ok(px + a, pz + b)) || [[2.5, 0], [-2.5, 0], [0, 2.5], [0, -2.5], [1.8, 1.8], [-1.8, 1.8], [1.8, -1.8], [-1.8, -1.8]].some(([a, b]) => inB(px + a, pz + b))) { st.skipped++; continue; }
          const pine = k === 4, r = hash(Math.round(px * 7), Math.round(pz * 7)), h = pine ? 6 + r * 2 : 6.5 + r * 2.5;
          out.push({ x: px, y: H(px, pz), z: pz, yaw: 0, s: [0, 0, 0], col: WOOD, tree: [pine ? 1 : 0, h, r * 2 * PI] });
          st.trees++;
        }
      }
      if (pk.ring.length >= 6) yield* ground(pk);
      if (lamps && pk.ring.length >= 6 && pk.A >= LAMP_A) {
        const R = pk.ring, inR = (x, z) => pip(x, z, R) && [[2.5, 0], [-2.5, 0], [0, 2.5], [0, -2.5]].every(([a, b]) => pip(x + a, z + b, R));
        const P = pk.props.map(q => [q[1], q[2]]), cap = Mmin(LAMP_MAX, Mceil(pk.A / LAMP_PER));
        let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
        for (let i = 0; i < R.length; i += 2) { x0 = Mmin(x0, R[i]); x1 = Mmax(x1, R[i]); z0 = Mmin(z0, R[i + 1]); z1 = Mmax(z1, R[i + 1]); }
        const cand = [];
        for (let gx = pk.x - Mceil((pk.x - x0) / LAMP_G) * LAMP_G; gx <= x1; gx += LAMP_G) for (let gz = pk.z - Mceil((pk.z - z0) / LAMP_G) * LAMP_G; gz <= z1; gz += LAMP_G) {
          if (!inR(gx, gz) || !ok(gx, gz) || !ok(gx + 0.6, gz) || P.some(([a, b]) => Mhypot(a - gx, b - gz) < 2.5) || mapped?.('lamp', gx, gz)) continue;
          cand.push([Mhypot(gx - pk.x, gz - pk.z), gx, gz]);
        }
        cand.sort((a, b) => a[0] - b[0]);
        for (const [, x, z] of cand.slice(0, cap)) {
          const g = H(x, z), yaw = hash(Math.round(x * 2), Math.round(z * 2)) * 2 * PI;
          out.push({ x, y: g + LAMP_H / 2, z, yaw, s: [0.14, LAMP_H, 0.14], col: IRON });
          out.push({ x: x + Msin(yaw) * 0.3, y: g + LAMP_H - 0.05, z: z + Mcos(yaw) * 0.3, yaw, s: [0.06, 0.06, 0.6], col: IRON });
          out.push({ x: x + Msin(yaw) * 0.55, y: g + LAMP_H - 0.15, z: z + Mcos(yaw) * 0.55, yaw, s: [0.36, 0.16, 0.36], col: LAMPC, lh: 1 });
          st.lamps++;
        }
      }
    }
    placeSteps.last = st;
    return out;
  }
  const create = (o, data) => {
    let inner = null, dead = false, loading = false, asked = !!data, freeT = [];
    const st = o.streamer;
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), QP = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), RX = new THREE.Vector3(1, 0, 0), RZ = new THREE.Vector3(0, 0, 1), V = new THREE.Vector3(), S = new THREE.Vector3(), CC = new THREE.Color();
    // 나무: 바뀔 때마다 이전 묶음 해제 후 종류별 한 번 addTrees(가로수 풀,재질)
    const plant = placed => {
      for (const f of freeT) f(); freeT = [];
      if (!st?.addTrees) return;
      for (const [kind, kk] of [['zelk', 0], ['pine', 1]]) {
        const T = placed.filter(it => it.tree && it.tree[0] === kk);
        if (!T.length) continue;
        const m = new Float32Array(T.length * 16);
        let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
        T.forEach((it, i) => {
          M4.compose(V.set(it.x, it.y, it.z), Q.setFromAxisAngle(UP, it.tree[2]), S.set(it.tree[1], it.tree[1], it.tree[1])).toArray(m, i * 16);
          x0 = Mmin(x0, it.x); x1 = Mmax(x1, it.x); z0 = Mmin(z0, it.z); z1 = Mmax(z1, it.z); y0 = Mmin(y0, it.y); y1 = Mmax(y1, it.y + it.tree[1]);
        });
        freeT.push(st.addTrees(kind, m, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2 + 5]));
      }
    };
    const build = d => {
      if (dead || inner) return;
      const BY = index(d);
      inner = createStreetProps({
        ...o, geometry: mergeParts([[new THREE.BoxGeometry(1, 1, 1), [1, 1, 1]]]), maxCount: 16000, radius: [450, 280], move: 60, target: 'coll', col: true,
        compute: function* (ctx) { if (!isKr(o, ctx.tx, ctx.tz)) return []; yield* waitForPlaygrounds(ctx); return yield* placeSteps({ ...ctx, BY, smooth: true, lamps: true, flush: true, mapped: yield* mappedPoints(ctx) }); },
        // 공원등 머리(lh)는 상자 메시에선 0 크기(자리만), 밤 층이 그림
        write: (it, i, m) => { Q.setFromAxisAngle(UP, it.yaw); if (it.p) Q.multiply(QP.setFromAxisAngle(RX, it.p)); if (it.rl) Q.multiply(QP.setFromAxisAngle(RZ, it.rl)); m.setMatrixAt(i, M4.compose(V.set(it.x, it.y, it.z), Q, it.lh ? S.set(1e-4, 1e-4, 1e-4) : S.set(...it.s))); m.setColorAt(i, CC.setRGB(...it.col)); },
        onRebuild: placed => { plant(placed); lit = placed.filter(it => it.lh); dirty = true; },
        onDispose: () => { for (const f of freeT) f(); freeT = []; },
      });
      // 메시 이름(gpu-a 촬영,__game 장면 검색용)
      inner.mesh.name = 'small-parks';
    };
    // 밤 층(block-yards.js 그대로: 머리 Lambert 발광 = GLOW × 길 가로등 uGlow, 웅덩이 = streetlight-pools 재질). 첫 공원등이 생길 때 만듦
    const { scene } = o, Hh = o.heightAt;
    let heads = null, hm = null, hg = null, pg = null, pools = null, src = null, lit = [], dirty = false;
    const RING = Array.from({ length: 8 }, (_, i) => [Mcos(i * PI / 4), Msin(i * PI / 4)]);
    const poolAt = it => {
      const g = Hh(it.x, it.z);
      for (const k of [1, 0.8, 0.6, 0.45]) if (RING.every(([u, v]) => Math.abs(Hh(it.x + u * PX * k, it.z + v * PZ * k) - g) <= 0.35)) return { x: it.x, y: g + LIFT, z: it.z, k };
      return null;
    };
    const glow = () => src?.material?.uniforms?.uGlow?.value || 0;
    const night = () => {
      if (!heads && lit.length && scene) {
        hm = new THREE.MeshLambertMaterial({ color: new THREE.Color(...LAMPC), emissive: new THREE.Color(...LED), emissiveIntensity: 0 });
        hg = new THREE.BoxGeometry(1, 1, 1);
        heads = new THREE.InstancedMesh(hg, hm, LMAX); heads.name = 'small-park-lamp-heads'; heads.count = 0; heads.visible = false; heads.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(heads);
        pg = new THREE.PlaneGeometry(2, 2).rotateX(-PI / 2); pg.deleteAttribute('uv'); pg.deleteAttribute('normal');
      }
      if (!heads) return;
      if (!src) {
        src = scene.getObjectByName?.('streetlight-pools') || null;
        if (src?.material) { pools = new THREE.InstancedMesh(pg, src.material, LMAX); pools.name = 'small-park-light-pools'; pools.count = 0; pools.visible = false; pools.renderOrder = src.renderOrder; pools.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(pools); dirty = true; }
      }
      const gl = glow();
      if (dirty && gl > 0.01) {
        heads.count = 0;
        for (const it of lit) { if (heads.count >= LMAX) break; heads.setMatrixAt(heads.count++, M4.compose(V.set(it.x, it.y, it.z), Q.setFromAxisAngle(UP, it.yaw), S.set(...it.s))); }
        heads.instanceMatrix.needsUpdate = true; heads.computeBoundingSphere();
        if (pools && Hh) {
          pools.count = 0;
          for (const it of lit) { const p = pools.count < LMAX && poolAt(it); if (p) pools.setMatrixAt(pools.count++, M4.compose(V.set(p.x, p.y, p.z), Q.identity(), S.set(PX * p.k, 1, PZ * p.k))); }
          pools.instanceMatrix.needsUpdate = true; pools.computeBoundingSphere();
        }
        dirty = false;
      }
      hm.emissiveIntensity = GLOW * gl;
      heads.visible = heads.count > 0 && gl > 0.01;
      if (pools) pools.visible = pools.count > 0 && gl > 0.01;
    };
    if (data) build(data);
    // 역 광장 층(지방 역 기준점 SP_ON m 안에서 만듦, SP_OFF m 밖이면 해제)
    const SPZ = makeStationPlazas(L), spc = o.manifest?.origin ? SPZ.stationsOf(o.manifest.origin) : [];
    let spz = null;
    const plazas = p => {
      const d = p ? Mmin(Infinity, ...spc.map(c => Mhypot(p.x - c.x, p.z - c.z))) : Infinity;
      if (!spz && d < SP_ON && scene) spz = SPZ.create(o); else if (spz && d > SP_OFF) { spz.dispose(); spz = null; }
      skins(p);
      if (p && scene) squares(p);
    };
    // 역 건물 껍질 층: 역 가운데 목록은 지방 청크에 처음 들 때 받음
    const SKZ = makeStationSkins(L);
    let skz = null, skc = null, skAsk = false;
    const skins = p => {
      if (!p || !scene) return;
      if (!skAsk && o.manifest?.chunks && !o.manifest.chunks[Mfloor(p.x / C0) + ',' + Mfloor(p.z / C0)]) { skAsk = true; skinRows().then(r => { if (!dead) skc = SKZ.hallsOf(r); }); }
      if (!skc) return;
      const d = Mmin(Infinity, ...skc.map(c => Mhypot(p.x - c.x, p.z - c.z)));
      if (!skz && d < SK_ON) skz = SKZ.create(o); else if (skz && d > SK_OFF) { skz.dispose(); skz = null; }
    };
    // 이름난 광장 층
    const PSZ = makePlazaSites(L), psc = PSZ.sitesOf(o.manifest?.origin);
    let psz = null;
    const GDZ = makeGardens(L), gdc = GDZ.centerOf();
    let gdz = null;
    // 차밭(보성, 제주 서광)과 대숲(담양 죽녹원), 제주 모래 해변 층: 가까이 갈 때 처음 받아 만들고 멀어지면 해제
    const landLayer = (at, on, off, load) => {
      let mod = null, asked = false, z = null, here = null;
      return {
        get layer() { return z; },
        update(p) {
          if (!asked && at.some(([x, y]) => Mhypot(p.x - x, p.z - y) < on)) { asked = true; load().then(m => { if (!dead) mod = m.make(L); }).catch(() => { asked = false; }); }
          if (!mod) return;
          // 다른 곳 가까이로 바로 옮기면(순간이동, 이웃 해변) 먼저 것을 놓고 그곳을 만듦
          const site = mod.siteNear(p, on);
          if (z && (site ? site !== here : !mod.siteNear(p, off))) { z.dispose(); z = null; }
          if (!z && site) z = mod.create(o, here = site);
        },
        dispose() { z?.dispose(); z = null; },
      };
    };
    const tea = landLayer(TEA_AT, TEA_ON, TEA_OFF, () => import('./tea-fields.js')), bamboo = landLayer(BAMBOO_AT, BAMBOO_ON, BAMBOO_OFF, () => import('./bamboo-groves.js')), beach = landLayer(BEACH_AT, BEACH_ON, BEACH_OFF, () => import('./beaches.js')), barley = landLayer(BARLEY_AT, BARLEY_ON, BARLEY_OFF, () => import('./barley-fields.js'));
    const squares = p => {
      tea.update(p); bamboo.update(p); beach.update(p); barley.update(p);
      const d = Mmin(Infinity, ...psc.map(c => Mhypot(p.x - c.cx, p.z - c.cz)));
      if (!psz && d < PS_ON) psz = PSZ.create(o); else if (psz && d > PS_OFF) { psz.dispose(); psz = null; }
      const dg = Mhypot(p.x - gdc.x, p.z - gdc.z);
      if (!gdz && dg < GD_ON) gdz = GDZ.create(o); else if (gdz && dg > GD_OFF) { gdz.dispose(); gdz = null; }
    };
    const ask = () => {
      asked = loading = true;
      import('./small-parks-data.js').then(m => build(m.SMALL_PARKS)).catch(() => {}).finally(() => { loading = false; });
    };
    return {
      get stationPlazas() { return spz; }, get stationSkins() { return skz; }, get plazaSites() { return psz; }, get gardens() { return gdz; }, get teaFields() { return tea.layer; }, get bambooGrove() { return bamboo.layer; }, get beach() { return beach.layer; }, get barley() { return barley.layer; },
      get items() { return inner?.items || []; }, get busy() { return loading || !!inner?.busy || !!spz?.busy || !!skz?.busy || !!psz?.busy || !!gdz?.busy || !!tea.layer?.busy || !!bamboo.layer?.busy || !!beach.layer?.busy || !!barley.layer?.busy; }, get mesh() { return inner?.mesh; }, get trees() { return freeT.length; }, get heads() { return heads; }, get pools() { return pools; },
      update(t, p) { if (!asked && p && o.manifest?.chunks && !o.manifest.chunks[Mfloor(p.x / C0) + ',' + Mfloor(p.z / C0)]) ask(); inner?.update(t, p); night(); plazas(p); spz?.update(t, p); skz?.update(t, p); psz?.update(t, p); gdz?.update(t, p); tea.layer?.update(t, p); bamboo.layer?.update(t, p); beach.layer?.update(t, p); barley.layer?.update(t, p); },
      dispose() { dead = true; inner?.dispose(); spz?.dispose(); spz = null; skz?.dispose(); skz = null; psz?.dispose(); psz = null; gdz?.dispose(); gdz = null; tea.dispose(); bamboo.dispose(); beach.dispose(); barley.dispose(); if (heads) { scene.remove(heads); hg.dispose(); hm.dispose(); pg.dispose(); } if (pools) { scene.remove(pools); pools.dispose?.(); } },
    };
  };
  return { index, placeSteps, place: o => run(placeSteps(o)), create };
}
