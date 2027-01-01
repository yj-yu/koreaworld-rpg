// 지방 전통 한옥 마을(전주 밖: 경주 교촌, 경주 황남(황리단길 둘레), 안동 하회): 자갈 골목, 낮은 돌담(기와 갓), 기와 지붕 대문. 모두 절차적 추정(실측 아님)
// 구역(저장소 추정 원, korea-atlas cfg.hanok 원보다 좁게 한옥 많은 곳만): QUARTERS [id, 위도, 경도, 반경 m]
// 골목: 런타임 길(배치 ctx.roads) 중 등급 4 ~ 6, 폭 ≤ 6 m, 다리 아님, 토막 가운데가 구역 안이고 이 청크인 것
//   자갈 바닥: 토막을 4 m 이하 조각으로, 판 (폭) × 0.3 × (len + 0.2), 윗면 = 양끝 가로 세 점 최고 지반 + 도로 높이(src/worker-tables.js ROAD_Y[c]) + 0.03, 앞뒤 기울기,
//     자갈색 × 조각 해시 0.94 ~ 1.06. 가운데가 큰길(등급 ≤ 3) 차도 위면 없음
//   돌담: 골목 양쪽 반폭 + 0.35 m에 4 m 조각(두께 0.45, 높이 1.3 ~ 1.7 m, 돌색) + 기와 갓(0.7 × 0.14, 먹기와색). 조각 양끝,가운데가 건물 안(0.3 m 둘레 포함)이거나
//     다른 길(등급 ≤ 6) 0.05 m 안이면 없음, 담 뒤 0.8 / 1.5 m가 건물 안이면(건물 앞면이 골목에 바로 닿음) 없음
//   대문: 구역 안 낮은 집(k 2, 높이 ≤ 8.5 m, 이 청크)마다 집 가운데에서 14 m 안, 담 바깥쪽에 집이 있는 가장 가까운 담 조각을 대문으로 바꿈(대문끼리 10 m 이상):
//     기둥 둘(±1.2 m, 0.28 × 2.65 m, 지붕 밑에 닿음), 인방, 나무 문짝(2.1 × 2.1 m), 맞배 기와 지붕(두 판 ±0.5 rad, 3.4 × 1.0 m) + 용마루
// 메시 1개(DC +1): 단위 상자(Lambert + instanceColor, 로컬 x축 기울기 p). 충돌체 없음. 지방 청크(manifest에 없는 청크)만
// 번들 밖 모듈(public/props, totalJS 밖): src/street-props-bundle.js가 처음 쓸 때 URL로 받아 make(L).create(o)
export const QUARTERS = [['gyochon', 35.8296, 129.2153, 260], ['hwangnam', 35.8368, 129.2112, 380], ['hahoe', 36.5391, 128.518, 600]];
// [gpu-a shots-1213-z 2, 4] 히어로 한옥 마을(전주): 집이 워커 건물이 아니라 히어로 GLB(palace-kr-hanok-jeonju-*, 경기전)라 넓은 회색 판에 집만 드문드문, 밤엔 캄캄
//   HERO_QUARTERS [id, 위도, 경도, 반경 m, 히어로 id 정규식]: 같은 골목,돌담,대문 규칙에 '건물' = 히어로 집 다각형(landmarks-meta coll, 세계 좌표) + 히어로 배제 외곽 밖 워커 건물
//   (배제 외곽 안 워커 건물은 런타임에 지워짐), 대문은 히어로 집(면적 ≥ GATE_A m²)마다. 이 구역만 밤 등롱: 골목 LANT m마다 번갈아 담 줄에 나무 기둥 + 등롱,
//   대문 기둥마다 등롱(머리 = block-yards 밤 층과 같은 Lambert 발광 + 길 가로등 streetlight-pools 재질 빛 웅덩이, uGlow)
//   게임의 랜드마크 목록과 충돌 외곽 요청을 공유한다. 히어로 구역 청크만 그 지역의 다각형을 기다린다.
// [gpu-a shots-1214-e 경주 2, 3] 황리단길이 상가 거리로 안 보임(한옥 상가 앞면 없음), 20시 경주 한옥 캄캄: 경주 황남,교촌도 집이 히어로 GLB(palace-kr-hanok-hwangnam-*, -gyochon-*)
//   → 같은 id,원(QUARTERS)으로 히어로 구역에 넣음. 런타임은 히어로 자료가 있으면 같은 id 일반 구역을 빼고 히어로 모드만(담,대문 중복 없음, 히어로 집을 지나는 담 없음)
//   한옥 상가 앞면(히어로 모드 + shops 옵션, 런타임 = public/props/heritage-data.js SHOPS, OSM shop,cafe,restaurant 점): 점에서 SHOP_D m 안 집(히어로 집 + 배제 밖 워커 건물)
//     변(길이 ≥ 2.5 m) 중 바깥 1.5, 3 m가 건물 밖인 가장 가까운 변(바깥 6 m 안 길이 있으면 앞섬)에 나무 기둥 둘, 인방, 문지방, 살창(유리 + 살 + 밤 불빛 lh), 글 없는 나무 현판,
//     등롱 하나. 폭 = min(SHOP_W, 변 − 0.4) ≥ 2.2 m, 다른 상가 앞면 3.5 m 밖. 불빛 lh,등롱은 등롱 밤 층 그대로
//   GYEONGJU_HERO_QUARTERS(같은 꼴)는 HERO_QUARTERS와 따로 내보냄(전주 시험이 HERO_QUARTERS 청크만 빌드), 안에선 HQS = 둘 합
export const HERO_QUARTERS = [['jeonju', 35.8140, 127.1530, 420, /^palace-kr-(?:hanok-jeonju-\d+|gyeonggijeon)$/]];
export const GYEONGJU_HERO_QUARTERS = [['gyochon', 35.8296, 129.2153, 260, /^palace-kr-hanok-gyochon-\d+$/], ['hwangnam', 35.8368, 129.2112, 380, /^palace-kr-hanok-hwangnam-\d+$/]];
const HQS = [...HERO_QUARTERS, ...GYEONGJU_HERO_QUARTERS];
export const SHOP_D = 8, SHOP_W = 4.2;
// 흙길 구역(골목 바닥을 자갈 대신 다진 흙색으로): 민속 마을 하회
export const DIRT_Q = new Set(['hahoe']);
// 마당 구역(전주): 위성사진엔 큰길(등급 3, 넓은 보행로)에도 담이 이어지고 집마다 마당에 나무가 있는데 게임엔 맨 포장판뿐이었음
//   담: 폭 WIDE_W m까지의 등급 3 ~ 6 길도 보도 바깥(WALK[등급] + 0.35 m)에 6 m 조각 담과 대문. 바닥 판과 등롱은 좁은 골목에만
//   마당 나무: 히어로 집(YARD_A m² 이상) 둘레 2.6 ~ 4 m, 집 1.6 m, 길 1.2 m(등급 3 이하는 보도 포함) 밖, 서로 7 m 이상. 가로수 풀을 써서 그리기 수 그대로. 자리와 크기는 추정
export const YARD_Q = new Set(['jeonju']), WIDE_W = 11, WALK = [0, 0, 0, 3, 1.8, 0, 0], YARD_A = 45, YARD_R = 28; // YARD_R: 마당 나무가 잎 한 장씩 보이는 거리(m), 그 밖은 덩어리 나무
// 담 무늬(텍스처 없음, 추정): 두께 0.45 m 상자는 흙 줄눈에 돌을 켜켜이 박은 담, 폭 0.7 m 상자는 기왓골이 가로지르는 갓. 멀면 평균색으로 흐려짐
export const masonry = sh => {
  sh.vertexShader = 'varying vec3 vHw;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  { vec3 sc = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
    // world places are hundreds of km off, where a float steps by 1.5 cm: measured once per piece, plus the way inside it
    vHw = vec3(mod(dot(instanceMatrix[3].xyz, instanceMatrix[2].xyz / sc.z), 512.) + position.z * sc.z, (.5 - position.y) * sc.y,
      abs(sc.x - .45) < .004 && sc.y > .9 && abs(normal.x) > .5 ? 1. : abs(sc.x - .7) < .004 && abs(sc.y - .14) < .004 ? 2. : 0.); }`);
  sh.fragmentShader = 'varying vec3 vHw;\nfloat hw1(vec2 p) { p = fract(p * vec2(.1031, .1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  { float fw = max(fwidth(vHw.x), fwidth(vHw.y)), far = smoothstep(.05, .16, fw);
    if (vHw.z > 1.5) { float r = abs(fract(vHw.x / .3) - .5) * 2.; diffuseColor.rgb *= mix(.55 + 1.1 * smoothstep(.15, .75, r), 1.1, far); }
    else if (vHw.z > .5) {
      float row = floor(vHw.y / .19), w = .24 + .1 * hw1(vec2(row, 3.)), x = vHw.x + w * hw1(vec2(row, 7.)) + .02 * sin(vHw.y * 25.), c = floor(x / w), a = hw1(vec2(c, row + 11.));
      vec2 e = (vec2(fract(x / w), fract(vHw.y / .19)) - .5) * vec2(w, .19), h = vec2(w, .19) * (.34 + .1 * a);
      vec2 q = abs(e) - h + .045; float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - .045, aa = max(fw, .006);
      vec3 clay = vec3(1.32, 1.14, .88) * (.94 + .12 * hw1(floor(vHw.xy * 30.))), stone = mix(vec3(.5, .52, .54), vec3(.98, .93, .86), a) * (1. - .5 * smoothstep(-.05, 0., d));
      diffuseColor.rgb *= mix(mix(stone, clay, smoothstep(-aa, aa, d)), vec3(.96, .88, .76), far); } }`);
};
export const GATE_A = 30, LANT = 15, FROW = 0.7;
// 경주 고분, 포항 영일대(public/props/heritage-sites.js)도 이 층이 같이 만듦(번들 그대로)
import { make as makeHeritage } from './heritage-sites.js';
// 원도심 근대 입면(public/props/old-town.js, gpu-a shots-1214-k 목포 3)도 이 층이 같이 만듦(번들 그대로)
import { make as makeOldTown, oldTownZones } from './old-town.js';
import { EUNHAENG, lineDist, TAEJO } from './jeonju-lines.js';
// [BLDG-D 91] 제주 현무암 돌담 골목(public/props/jeju-walls.js): 구역 원 가운데 JW_ON m 안에서 만들고 JW_OFF m 밖이면 해제
import { make as makeJejuWalls, NEAR_ON as JW_ON, NEAR_OFF as JW_OFF } from './jeju-walls.js';
import { SHOPS } from './heritage-data.js';
// Hwangnidan-gil, the main street of cafes and shops (Poseok-ro, centre line from OpenStreetMap): the map names only a part of them, so a front is
// also tried every STEP m along both sides. placeSteps keeps it only where a house really faces the street. Which kind it is stays a guess.
const POSEOK = [196938.6, 191607.9, 196931.1, 191707.9, 196926.6, 191758.5, 196919.4, 191840, 196914.2, 191924.5, 196903.4, 192052.8], STEP = 6.5;
export function streetShops(L = POSEOK) {
  const out = [];
  for (let i = 0, k = 0; i + 3 < L.length; i += 2) { const dx = L[i + 2] - L[i], dz = L[i + 3] - L[i + 1], l = Math.hypot(dx, dz), m = Math.floor(l / STEP); for (let j = 0; j < m; j++) for (const s of [-1, 1]) { const t = (j + .5) / m; k++; out.push(L[i] + dx * t - dz / l * s * 6.5, L[i + 1] + dz * t + dx / l * s * 6.5, k * 7 % 5 < 2 ? 1 : k * 7 % 5 < 4 ? 0 : 2); } }
  return out;
}
const ALL_SHOPS = [...SHOPS, ...streetShops()];
export function make(L) {
  const { THREE, createStreetProps, pip, isBldg, mergeParts, hash, run } = L;
  const { max: Mmax, min: Mmin, hypot: Mhypot, atan2: Matan2, floor: Mfloor, ceil: Mceil, round: Mround, PI } = Math;
  const lin = c => c.map(v => v ** 2.2);
  // src/worker-tables.js ROAD_Y
  const RY = [0.115, 0.110, 0.105, 0.100, 0.095, 0.090, 0.075, 0.065, 0.060];
  // 먹기와색 = public/props/hanok-roofs.js GIWA
  const CROP = lin([0.3, 0.42, 0.17]), GLASS = lin([0.36, 0.31, 0.24]), SIGNC = lin([0.8, 0.68, 0.5]), LANTC = lin([0.86, 0.3, 0.2]), HANJI = lin([0.76, 0.69, 0.56]), // lantern paper, door paper
    GRAVEL = lin([0.64, 0.6, 0.53]), DIRT = lin([0.47, 0.39, 0.28]), SETT = lin([0.52, 0.51, 0.49]), STONE = lin([0.58, 0.55, 0.5]), GIWA = lin([0.196, 0.212, 0.235]), TIMBER = lin([0.42, 0.27, 0.16]), DOOR = lin([0.35, 0.22, 0.13]);
  const isKr = (o, tx, tz) => !!o.manifest?.chunks && !o.manifest.chunks[tx + ',' + tz];
  const quartersOf = O => QUARTERS.map(([id, la, lo, r]) => ({ id, x: (lo - O.lon) * O.kx, z: -(la - O.lat) * O.kz, r }));
  const quarterAt = (Q, x, z) => Q.find(q => Mhypot(x - q.x, z - q.z) <= q.r) || null;
  // 히어로 자료 → { Q: 히어로 구역, houses: [{ pts(평평 배열), x0, z0, x1, z1, cx, cz, A }], ex: [배제 외곽 평평 배열] }
  const heroesOf = (O, ws, lm) => {
    const Q = HQS.map(([id, la, lo, r, re]) => ({ id, x: (lo - O.lon) * O.kx, z: -(la - O.lat) * O.kz, r, re }));
    const houses = [], ex = [], meta = new Map((lm?.meta || []).map(m => [m.id, m]));
    for (const l of ws?.heroLandmarks || []) {
      if (!Q.some(q => q.re.test(l.id))) continue;
      const x = (l.lon - O.lon) * O.kx, z = -(l.lat - O.lat) * O.kz, m = meta.get(l.id) || {}, ry = m.ry || 0, sc = m.scale || 1, cs = Math.cos(ry), sn = Math.sin(ry);
      if (Array.isArray(l.exclusionPoly) && l.exclusionPoly.length >= 3) ex.push(l.exclusionPoly.flatMap(([la, lo]) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz]));
      for (const c of m.coll || []) {
        if (!c?.pts || c.pts.length < 3) continue;
        const pts = c.pts.flatMap(([lx, lz]) => [x + (lx * cs + lz * sn) * sc, z + (-lx * sn + lz * cs) * sc]);
        let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity, cx = 0, cz = 0, A = 0;
        for (let i = 0, j = pts.length - 2; i < pts.length; j = i, i += 2) { x0 = Mmin(x0, pts[i]); x1 = Mmax(x1, pts[i]); z0 = Mmin(z0, pts[i + 1]); z1 = Mmax(z1, pts[i + 1]); cx += pts[i]; cz += pts[i + 1]; A += pts[j] * pts[i + 1] - pts[i] * pts[j + 1]; }
        houses.push({ pts, x0, z0, x1, z1, cx: cx / (pts.length / 2), cz: cz / (pts.length / 2), A: Math.abs(A) / 2 });
      }
    }
    return { Q, houses, ex };
  };
  // 반환 [{ x, y, z, yaw, s, col, p }], 기록 placeSteps.last = { lanes, gravel, walls, gates, gateAt: [[x, z]], quarters: Set }
  // hero = heroesOf 결과(히어로 구역 모드: Q 대신 hero.Q, 집 = 히어로 다각형 + 배제 밖 워커 건물, 등롱 st.lanterns)
  function* placeSteps({ tx, tz, bAt, rd, H, roads = [], coll = [], Q, hero = null, shops = null, cover = null }) {
    const out = [], st = { lanes: 0, gravel: 0, walls: 0, gates: 0, gateAt: [], quarters: new Set(), ...(hero ? { lanterns: 0, trees: [] } : {}), ...(hero && shops ? { shops: 0, shopAt: [] } : {}) };
    const x0 = tx * 500, z0 = tz * 500;
    if (hero) Q = hero.Q;
    if (!Q.some(q => q.x + q.r > x0 && q.x - q.r < x0 + 500 && q.z + q.r > z0 && q.z - q.r < z0 + 500)) { placeSteps.last = st; return out; }
    const hs = hero ? hero.houses.filter(b => b.x1 > x0 - 40 && b.x0 < x0 + 540 && b.z1 > z0 - 40 && b.z0 < z0 + 540) : [];
    const pipF = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) { const xi = P[i], zi = P[i + 1], xj = P[j], zj = P[j + 1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
    const exd = o => { if (!hero) return false; let cx = 0, cz = 0; const m = o.pts.length / 2; for (let i = 0; i < o.pts.length; i += 2) { cx += o.pts[i]; cz += o.pts[i + 1]; } cx /= m; cz /= m; return hero.ex.some(P => pipF(cx, cz, P)); };
    const exC = new Map(), exOf = o => { let v = exC.get(o); if (v === undefined) exC.set(o, v = exd(o)); return v; };
    const inH = (x, z) => hs.some(b => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && pipF(x, z, b.pts));
    const inB = hero ? (x, z) => inH(x, z) || bAt(x, z).some(o => isBldg(o) && !exOf(o) && pip(x, z, o.pts)) : (x, z) => bAt(x, z).some(o => isBldg(o) && pip(x, z, o.pts));
    const lanes = [];
    const box = (x, y, z, yaw, s, col, p) => out.push(p ? { x, y, z, yaw, s, col, p } : { x, y, z, yaw, s, col });
    const walls = [], capAt = new Set();
    let n = 0;
    for (const r of roads) {
      const wide = r.c < 4 || r.w > 6;
      if (r.c < (hero ? 3 : 4) || r.c > 6 || r.w > (hero ? WIDE_W : 6) || r.bridge || !(r.pts?.length > 1)) continue;
      const hw = r.w / 2, ry = (RY[r.c] ?? 0.06) + 0.03;
      for (let i = 1; i < r.pts.length; i++) {
        const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], l = Mhypot(bx - ax, bz - az);
        if (l < 0.5) continue;
        const mx = (ax + bx) / 2, mz = (az + bz) / 2;
        if (Mfloor(mx / 500) !== tx || Mfloor(mz / 500) !== tz) continue;
        const q = quarterAt(Q, mx, mz); if (!q || wide && !YARD_Q.has(q.id)) continue;
        if (q.id === 'jeonju' && r.w > 4 && lineDist(EUNHAENG, mx, mz) < 1.5) continue; // the paved shopping street with its channel (props-ext/jeonju-streets.js)
        if (++n % 16 === 0) yield;
        st.lanes++; st.quarters.add(q.id);
        const ux = (bx - ax) / l, uz = (bz - az) / l, nx = -uz, nz = ux, yaw = Matan2(ux, uz);
        if (hero && !wide) lanes.push({ ax, az, ux, uz, nx, nz, l, hw, yaw });
        // 자갈 바닥
        const k = wide ? 0 : Mceil(l / 4);
        for (let j = 0; j < k; j++) {
          const s0 = l * j / k, s1 = l * (j + 1) / k, cx = ax + ux * (s0 + s1) / 2, cz = az + uz * (s0 + s1) / 2;
          if (rd(cx, cz, 0, 3)) continue;
          if (q.id === 'jeonju' && (lineDist(EUNHAENG, cx, cz) < 5.6 || lineDist(TAEJO, cx, cz) < 6.4)) continue; // side lanes stop at the edge of the paved streets
          const top = s => { const px = ax + ux * s, pz = az + uz * s; return Mmax(H(px, pz), H(px + nx * hw, pz + nz * hw), H(px - nx * hw, pz - nz * hw)) + ry; };
          const y0 = top(s0), y1 = top(s1), t = 0.94 + 0.12 * hash(Math.round(cx * 2), Math.round(cz * 2));
          // 하회(민속 마을, gpu-a shots-1215-a)는 다진 흙길 색, 다른 마을은 자갈
          box(cx, (y0 + y1) / 2 - 0.15, cz, yaw, [r.w, 0.3, s1 - s0 + 0.2], (DIRT_Q.has(q.id) ? DIRT : q.id === 'jeonju' ? SETT : GRAVEL).map(v => v * t), -Matan2(y1 - y0, s1 - s0));
          st.gravel++;
        }
        // 흙길 마을(하회) 꺾인 곳,만나는 곳 덮개: 토막 판은 길 폭만큼 곧게 놓여 꺾임 바깥 쐐기와 길이 만나는 자리에 워커 보행로(등급 6, 회색 보도
        // 블록 색) 판이 남았음(gpu-a shots-1215-k 하회 hh0 90도, hh2 180도, hh4 0도,270도). 토막 시작점(꼭짓점)마다 (폭 + 0.3) 정사각 흙판,
        // 이 토막 방향(꺾인 곳 바깥 모서리가 판 모서리에 듦: 45도 돌린 판은 직각 꺾임 바깥 모서리를 못 덮음), 같은 자리(0.5 m 칸) 한 번, 이 청크 꼭짓점만, 큰길 위 없음. 길 끝점은 마지막 토막이 덮음
        if (DIRT_Q.has(q.id)) for (const [vx, vz, last] of i === r.pts.length - 1 ? [[ax, az, 0], [bx, bz, 1]] : [[ax, az, 0]]) {
          if (Mfloor(vx / 500) !== tx || Mfloor(vz / 500) !== tz || rd(vx, vz, 0, 3)) continue;
          const key = Mround(vx * 2) * 65536 + Mround(vz * 2); if (capAt.has(key)) continue; capAt.add(key);
          const cw = r.w + 0.3, ch = Mmax(H(vx, vz), H(vx + nx * hw, vz + nz * hw), H(vx - nx * hw, vz - nz * hw), H(vx + ux * hw, vz + uz * hw), H(vx - ux * hw, vz - uz * hw)) + ry;
          box(vx, ch - 0.15, vz, yaw, [cw, 0.3, cw], DIRT.map(v => v * (0.94 + 0.12 * hash(Mround(vx * 2), Mround(vz * 2)))));
          st.gravel++; st.caps = (st.caps || 0) + 1;
        }
        // 돌담 조각(양쪽)
        const kw = Mceil(l / (wide ? 6 : 4)), walk = wide ? WALK[r.c] : 0;
        for (const sd of [1, -1]) {
          const d = hw + walk + 0.35, ex = nx * sd, ez = nz * sd;
          for (let j = 0; j < kw; j++) {
            const s0 = l * j / kw, s1 = l * (j + 1) / kw, sm = (s0 + s1) / 2, P = [s0 + 0.1, sm, s1 - 0.1].map(s => [ax + ux * s + ex * d, az + uz * s + ez * d]);
            if (!P.every(([x, z]) => !inB(x, z) && !inB(x + ex * 0.3, z + ez * 0.3) && !inB(x - ex * 0.3, z - ez * 0.3) && !rd(x, z, 0.05, 6) && !(wide && rd(x, z, WALK[3] + 0.1, 3)))) continue;
            const [cx, cz] = P[1];
            if (inB(cx + ex * 0.8, cz + ez * 0.8) || inB(cx + ex * 1.5, cz + ez * 1.5)) continue;
            walls.push({ wide, row: hero && YARD_Q.has(q.id) && `${n},${sd}`, j, x: cx, z: cz, yaw, ex, ez, ux, uz, len: s1 - s0, lo: Mmin(...P.map(([x, z]) => H(x, z))), hi: Mmax(...P.map(([x, z]) => H(x, z))) });
          }
        }
      }
    }
    // 대문: 낮은 집마다 가장 가까운 담 조각(집이 담 바깥쪽)
    const gateOf = new Set();
    for (const b of coll) {
      if (b.k !== 2 || !isBldg(b) || !(b.pts?.length >= 8) || exOf(b)) continue;
      let cx = 0, cz = 0; const m = b.pts.length / 2; for (let i = 0; i < b.pts.length; i += 2) { cx += b.pts[i]; cz += b.pts[i + 1]; } cx /= m; cz /= m;
      if (Mfloor(cx / 500) !== tx || Mfloor(cz / 500) !== tz || !quarterAt(Q, cx, cz) || b.top - H(cx, cz) > 8.5) continue;
      let best = null, bd = 14;
      for (const w of walls) { const d = Mhypot(w.x - cx, w.z - cz); if (d < bd && (cx - w.x) * w.ex + (cz - w.z) * w.ez > 0 && !gateOf.has(w)) { bd = d; best = w; } }
      if (!best || st.gateAt.some(([x, z]) => Mhypot(x - best.x, z - best.z) < (best.wide ? 22 : 10))) continue;
      gateOf.add(best); st.gateAt.push([best.x, best.z]);
    }
    // 히어로 집 대문(히어로 구역): 이 청크 가운데, 면적 GATE_A m² 이상 집마다 같은 규칙
    for (const b of hs) {
      if (b.A < GATE_A || Mfloor(b.cx / 500) !== tx || Mfloor(b.cz / 500) !== tz || !quarterAt(Q, b.cx, b.cz)) continue;
      let best = null, bd = 14;
      for (const w of walls) { const d = Mhypot(w.x - b.cx, w.z - b.cz); if (d < bd && (b.cx - w.x) * w.ex + (b.cz - w.z) * w.ez > 0 && !gateOf.has(w)) { bd = d; best = w; } }
      if (!best || st.gateAt.some(([x, z]) => Mhypot(x - best.x, z - best.z) < (best.wide ? 22 : 10))) continue;
      gateOf.add(best); st.gateAt.push([best.x, best.z]);
    }
    // 마당 나무(마당 구역)
    if (hero) for (const b of hs) {
      if (b.A < YARD_A || Mfloor(b.cx / 500) !== tx || Mfloor(b.cz / 500) !== tz) continue;
      const q = quarterAt(Q, b.cx, b.cz); if (!q || !YARD_Q.has(q.id)) continue;
      yield;
      const h0 = hash(Mround(b.cx * 3), Mround(b.cz * 3)), m = b.pts.length / 2;
      for (let e = 0, put = 0; e < m && put < (h0 < 0.3 || b.A > 200 ? 1 : 0); e++) {
        const i = (e + Mfloor(h0 * m)) % m * 2, j = (i + 2) % b.pts.length, ax = b.pts[i], az = b.pts[i + 1], l = Mhypot(b.pts[j] - ax, b.pts[j + 1] - az);
        if (l < 3) continue;
        const ux = (b.pts[j] - ax) / l, uz = (b.pts[j + 1] - az) / l, t = l * (0.2 + 0.6 * hash(e + 7, Mround(b.cx))), k = 2.6 + 1.4 * hash(e + 3, Mround(b.cz));
        for (const sd of [1, -1]) {
          const x = ax + ux * t - uz * sd * k, z = az + uz * t + ux * sd * k;
          if (inB(x, z) || RING.some(([c, s]) => inB(x + c * 1.6, z + s * 1.6)) || rd(x, z, 1.2, 6) || rd(x, z, WALK[3] + 0.8, 3) || walls.some(w => Mhypot(w.x - x, w.z - z) < 1.2) || st.trees.some(([a, c]) => Mhypot(a - x, c - z) < 7)) continue;
          const g = H(x, z), size = 3.4 + 2.4 * hash(Mround(x * 2), Mround(z * 2));
          st.trees.push([x, z]); out.push({ x, y: g, z, yaw: 0, s: [1e-4, 1e-4, 1e-4], col: TIMBER, tree: [size, h0 * 2 * PI] }); put++; break;
        }
      }
    }
    // 등롱(히어로 구역): it.lh = 머리 자리(밤 층), 기둥은 상자
    const lantern = (x, z, yaw, g, top) => { out.push({ x, y: top, z, yaw, s: [0.3, 0.42, 0.3], col: LANTC, lh: 1 }); st.lanterns++; };
    if (hero) {
      const near = (x, z, r) => st.gateAt.some(([gx, gz]) => Mhypot(gx - x, gz - z) < r);
      for (const L of lanes) {
        const k = Mfloor(L.l / LANT);
        for (let j = 0; j < k; j++) {
          const s = (j + 0.5) * L.l / k, sd = (Mround(L.ax * 0.37 + L.az * 0.61) + j) % 2 ? 1 : -1, d = L.hw + 0.35 + 0.45;
          const x = L.ax + L.ux * s + L.nx * sd * d, z = L.az + L.uz * s + L.nz * sd * d;
          if (inB(x, z) || rd(x, z, 0.3, 6) || near(x, z, 4)) continue;
          const g = H(x, z);
          box(x, g + 1.2, z, L.yaw, [0.12, 2.4, 0.12], TIMBER);
          box(x - L.nx * sd * 0.25, g + 2.35, z - L.nz * sd * 0.25, L.yaw, [0.5, 0.06, 0.06], TIMBER);
          lantern(x - L.nx * sd * 0.45, z - L.nz * sd * 0.45, L.yaw, g, g + 2.05);
        }
      }
    }
    // 마당 구역 담: 같은 줄에서 이어지고 땅 높이가 비슷한 조각은 한 조각으로(골목 12 m, 큰길 30 m까지; 상자 수 절약)
    const runs = [];
    for (const w of walls) {
      const a = runs.at(-1);
      if (w.row && a && !gateOf.has(w) && !gateOf.has(a) && a.row === w.row && a.j + 1 === w.j && a.len + w.len <= (w.wide ? 30 : 12.5) && Mmax(a.hi, w.hi) - Mmin(a.lo, w.lo) < 0.45) {
        const len = a.len + w.len; a.x += w.ux * w.len / 2; a.z += w.uz * w.len / 2;
        a.len = len; a.j = w.j; a.lo = Mmin(a.lo, w.lo); a.hi = Mmax(a.hi, w.hi);
      } else runs.push(w);
    }
    for (const w of runs) {
      const hh = 1.3 + 0.4 * hash(Math.round(w.x * 3), Math.round(w.z * 3)), g = w.hi;
      if (!gateOf.has(w)) {
        const base = w.lo - 0.2, t = 0.92 + 0.16 * hash(Math.round(w.x * 5) + 3, Math.round(w.z * 5));
        box(w.x, (base + g + hh) / 2, w.z, w.yaw, [0.45, g + hh - base, w.len + 0.05], STONE.map(v => v * t));
        box(w.x, g + hh + 0.07, w.z, w.yaw, [0.7, 0.14, w.len + 0.1], GIWA);
        st.walls++;
        continue;
      }
      // 대문(로컬: a = 골목 방향, b = 바깥(집) 쪽)
      const at = (a, b) => [w.x + w.ux * a + w.ex * b, w.z + w.uz * a + w.ez * b], base = w.lo - 0.2;
      for (const a of [-1.2, 1.2]) { const [x, z] = at(a, 0); box(x, (base + g + 2.65) / 2, z, w.yaw, [0.28, g + 2.65 - base, 0.28], TIMBER); }
      box(w.x, g + 2.45, w.z, w.yaw, [0.3, 0.25, 2.7], TIMBER);
      { const [x, z] = at(0, 0.05); box(x, g + 1.08, z, w.yaw, [0.08, 2.1, 2.1], DOOR); }
      // 맞배 지붕: 용마루는 골목 방향, 두 판은 바깥,안쪽으로 내려감(로컬 z = b 쪽이 되게 yaw2)
      const yaw2 = Matan2(w.ex, w.ez);
      for (const sb of [1, -1]) { const [x, z] = at(0, sb * 0.42); box(x, g + 2.85, z, yaw2, [3.4, 0.12, 1.0], GIWA, sb * 0.5); }
      box(w.x, g + 3.08, w.z, w.yaw, [0.22, 0.2, 3.5], GIWA);
      if (hero && !w.wide) for (const a of [-1.2, 1.2]) { const [x, z] = at(a, -0.35); lantern(x, z, w.yaw, g, g + 2.1); }
      st.gates++;
    }
    // 한옥 상가 앞면(히어로 모드 + shops)
    if (hero && shops) {
      const pol = [];
      for (let i = 0; i < shops.length; i += 3) {
        const sx = shops[i], sz = shops[i + 1];
        if (Mfloor(sx / 500) !== tx || Mfloor(sz / 500) !== tz || !quarterAt(Q, sx, sz)) continue;
        yield;
        const cand = new Set(hs.filter(b => b.x1 > sx - SHOP_D && b.x0 < sx + SHOP_D && b.z1 > sz - SHOP_D && b.z0 < sz + SHOP_D).map(b => b.pts));
        for (const a of [-6, 0, 6]) for (const b of [-6, 0, 6]) for (const o of bAt(sx + a, sz + b)) if (isBldg(o) && o.pts && !exOf(o)) cand.add(o.pts);
        let best = null;
        for (const P of cand) for (let i0 = 0; i0 < P.length; i0 += 2) {
          const i1 = (i0 + 2) % P.length, ax = P[i0], az = P[i0 + 1], l = Mhypot(P[i1] - ax, P[i1 + 1] - az);
          if (l < 2.5) continue;
          const ux = (P[i1] - ax) / l, uz = (P[i1 + 1] - az) / l, t = Mmax(0, Mmin(l, (sx - ax) * ux + (sz - az) * uz)), px = ax + ux * t, pz = az + uz * t, d = Mhypot(sx - px, sz - pz);
          if (d > SHOP_D) continue;
          let nx = -uz, nz = ux;
          const mx = ax + ux * l / 2, mz = az + uz * l / 2;
          if (pipF(mx + nx * 0.3, mz + nz * 0.3, P)) { nx = -nx; nz = -nz; }
          if (inB(mx + nx * 1.5, mz + nz * 1.5) || inB(mx + nx * 3, mz + nz * 3)) continue;
          const road = [4, 6].some(k => rd(mx + nx * k, mz + nz * k, 0.5, 6)), sc = d + (road ? 0 : 4);
          if (!best || sc < best.sc) best = { sc, ax, az, ux, uz, nx, nz, l, t };
        }
        if (!best) continue;
        const { ax, az, ux, uz, nx, nz, l } = best, w = Mmin(SHOP_W, l - 0.4);
        if (w < 2.2) continue;
        const t = Mmax(w / 2 + 0.2, Mmin(l - w / 2 - 0.2, best.t)), cx = ax + ux * t, cz = az + uz * t;
        if (pol.some(([x, z]) => Mhypot(x - cx, z - cz) < 3.5)) continue;
        // 기둥 둘,앞면 가운데(바깥 0.12, 0.6 m)가 다른 집,건물 안이면 없음(맞붙은 집 모서리)
        if ([[-(w / 2 - 0.1), 0.12], [w / 2 - 0.1, 0.12], [0, 0.12], [0, 0.6]].some(([a, b]) => inB(cx + ux * a + nx * b, cz + uz * a + nz * b))) continue;
        pol.push([cx, cz]); st.shopAt.push([cx, cz]); st.shops++;
        const g = H(cx + nx * 0.5, cz + nz * 0.5), yaw = Matan2(ux, uz), at = (a, b) => [cx + ux * a + nx * b, cz + uz * a + nz * b], kind = shops[i + 2];
        const bx = (a, b, y, s, col, p) => { const [x, z] = at(a, b); box(x, y, z, yaw, s, col, p); };
        for (const a of [-(w / 2 - 0.1), w / 2 - 0.1]) bx(a, 0.12, g + 1.25, [0.2, 2.5, 0.2], TIMBER);
        bx(0, 0.12, g + 2.6, [0.24, 0.22, w], TIMBER);
        bx(0, 0.1, g + 0.2, [0.22, 0.4, w - 0.4], TIMBER);
        bx(0, 0.05, g + 1.35, [0.05, 1.9, w - 0.4], GLASS.map(v => v * (1 + 0.12 * kind)));
        { const [x, z] = at(0, 0.09); out.push({ x, y: g + 1.35, z, yaw, s: [0.02, 1.8, w - 0.5], col: HANJI, lh: 1 }); }
        const nb = Mmax(2, Mround((w - 0.4) / 0.55));
        for (let j = 1; j < nb; j++) bx(-(w - 0.4) / 2 + (w - 0.4) * j / nb, 0.11, g + 1.35, [0.04, 1.9, 0.04], TIMBER);
        for (const y of [0.9, 1.8]) bx(0, 0.11, g + y, [0.04, 0.04, w - 0.4], TIMBER);
        bx(0, 0.28, g + 2.62, [0.06, 0.5, Mmin(2.2, w - 0.8)], SIGNC); Object.assign(out[out.length - 1], { sg: kind, g, nx, nz }); // 글씨는 hanok-signs.js
        { const sd = hash(Mround(cx * 3), Mround(cz * 3)) < 0.5 ? -1 : 1, a = sd * (w / 2 - 0.1); bx(a, 0.3, g + 2.35, [0.5, 0.05, 0.05], TIMBER); const [x, z] = at(a, 0.5); lantern(x, z, yaw, g, g + 2.1); }
      }
    }
    // 흙길 마을(하회) 밭 이랑: 마을 안 OSM 밭(지형 cover 11)이 테 없는 짙은 회녹색 판으로만 보였음(gpu-a shots-1215-k 하회 hh1 90도, hh1 동쪽
    // 110 ~ 200 m). 10 m 밭 칸마다 이랑 셋(폭 FROW m, 높이 0.22 m, 길이 9.4 m, 작물 초록 × 칸 해시), 이랑 방향은 50 m 칸마다 해시로 동서 또는
    // 남북(+ 0 ~ 0.2 rad), 칸 가운데가 이 청크, 흙길 구역, 건물 밖, 길(등급 ≤ 7) 1 m 밖. 작물 꼴,방향은 추정(실측 아님)
    if (cover && !hero) for (let gz = z0 + 5; gz < z0 + 500; gz += 10) for (let gx = x0 + 5; gx < x0 + 500; gx += 10) {
      if (cover(gx, gz) !== 11) continue;
      const q = quarterAt(Q, gx, gz); if (!q || !DIRT_Q.has(q.id)) continue;
      if (inB(gx, gz) || rd(gx, gz, 1, 7)) continue;
      if (++n % 64 === 0) yield;
      const bh = hash(Mfloor(gx / 50), Mfloor(gz / 50)), yaw = (bh < 0.5 ? 0 : PI / 2) + 0.2 * hash(Mfloor(gz / 50), Mfloor(gx / 50)), ux = Math.sin(yaw), uz = Math.cos(yaw);
      for (const k of [-1, 0, 1]) {
        const x = gx + uz * k * 3.2, z = gz - ux * k * 3.2;
        if (inB(x, z) || rd(x, z, 0.5, 7)) continue;
        const t = 0.88 + 0.24 * hash(Mround(x * 2), Mround(z * 2));
        box(x, H(x, z) + 0.06, z, yaw, [FROW, 0.22, 9.4], CROP.map(v => v * t));
        st.rows = (st.rows || 0) + 1;
      }
    }
    placeSteps.last = st;
    return out;
  }
  const LMAX = 1200, LED = [1, 0.62, 0.38], GLOW = 6, PX = 7, PZ = 7, LIFT = 0.29;
  const RING = Array.from({ length: 8 }, (_, i) => [Math.cos(i * PI / 4), Math.sin(i * PI / 4)]);
  // 웅덩이 자리(block-yards poolAt 그대로, 7 × 7 m), 등롱 아래 땅
  const poolAt = (H, it) => {
    const g = H(it.x, it.z), c = Math.cos(it.yaw), s = Math.sin(it.yaw);
    for (const k of [1, 0.8, 0.6, 0.45]) if (RING.every(([u, v]) => { const lx = u * PX * k, lz = v * PZ * k; return Math.abs(H(it.x + lx * c + lz * s, it.z - lx * s + lz * c) - g) <= 0.35; })) return { x: it.x, y: g + LIFT, z: it.z, yaw: it.yaw, k };
    return null;
  };
  // Standalone tools can read the same files without the game module.
  const read = async file => {
    const r = await fetch(new URL('../data/' + file + '.json', import.meta.url));
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  };
  const loadHeroes = async (O, area) => {
    const lm = await L.landmarks?.();
    if (area.gone) return;
    const [world, entries] = lm ? [lm.SEOUL_TOP15_META, lm.SEOUL_TOP15_META]
      : await Promise.all([read('world-static').then(w => w.heroLandmarks), read('landmarks-meta').then(l => l.meta)]);
    const matches = row => area.quarters.some(q => q[4].test(row.id));
    const load = lm?.readLandmarkColl || ((id, area) => read('lm-coll/' + (area || id)).then(c => area ? c[id] : c));
    const rows = entries.filter(matches);
    const missing = rows.filter(m => m.collF);
    // Only retry missing files. Keep the other quarters usable during an outage.
    const outlines = new Map();
    for (let pass = 0; pass < 2 && outlines.size < missing.length; pass++) {
      if (area.gone) return;
      if (pass) await new Promise(done => setTimeout(done, 300));
      if (area.gone) return;
      await Promise.allSettled(missing.filter(m => !outlines.has(m.id)).map(async m => {
        const coll = await load(m.id, m.collG);
        if (Array.isArray(coll)) outlines.set(m.id, coll);
      }));
    }
    if (area.gone) return;
    if (outlines.size < missing.length) area.retryAt = performance.now() + 10000;
    const meta = rows.map(m => outlines.has(m.id) ? { ...m, coll: outlines.get(m.id) } : m);
    return heroesOf(O, { heroLandmarks: world.filter(matches) }, { meta });
  };
  const createLanes = o => {
    const { scene } = o, O = o.manifest?.origin, Q = O ? quartersOf(O) : [], H = o.heightAt;
    let lastHero;
    // Gyochon and Hwangnam share boundary tiles. Jeonju is independent.
    const areas = O ? [HERO_QUARTERS, GYEONGJU_HERO_QUARTERS].map(quarters => ({
      quarters, retryAt: 0, circles: quarters.map(([, la, lo, r]) => ({ x: (lo - O.lon) * O.kx, z: -(la - O.lat) * O.kz, r })),
    })) : [];
    const touches = (q, tx, tz) => q.x + q.r > tx * 500 && q.x - q.r < tx * 500 + 500 && q.z + q.r > tz * 500 && q.z - q.r < tz * 500 + 500;
    const loadHero = area => {
      if (area.pending || performance.now() < area.retryAt) return;
      area.retryAt = Infinity;
      area.pending = (o.hanokHeroes ? Promise.resolve(o.hanokHeroes) : loadHeroes(O, area))
        .then(h => { if (!area.gone) area.data = h; }, () => { area.data = null; area.retryAt = performance.now() + 10000; })
        .finally(() => { area.pending = null; });
    };
    const M4 = new THREE.Matrix4(), QQ = new THREE.Quaternion(), QP = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), RX = new THREE.Vector3(1, 0, 0), V = new THREE.Vector3(), S = new THREE.Vector3(), CC = new THREE.Color();
    // 밤 층(block-yards 그대로: 등롱 머리 Lambert 발광 + streetlight-pools 재질 웅덩이)
    const hm = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: new THREE.Color(...LED), emissiveIntensity: 0 });
    const hg = new THREE.BoxGeometry(1, 1, 1);
    const heads = new THREE.InstancedMesh(hg, hm, LMAX);
    heads.name = 'hanok-lanterns'; heads.count = 0; heads.visible = false; heads.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(heads);
    const pg = new THREE.PlaneGeometry(2, 2).rotateX(-PI / 2);
    pg.deleteAttribute('uv'); pg.deleteAttribute('normal');
    let pools = null, src = null, lit = [], dirty = false, signs = null, fronts = [], signsWait = false, gone = false;
    const glow = () => src?.material?.uniforms?.uGlow?.value || 0;
    const fill = () => {
      heads.count = 0;
      for (const it of lit) { if (heads.count >= LMAX) break; heads.setMatrixAt(heads.count++, M4.compose(V.set(it.x, it.y, it.z), QQ.setFromAxisAngle(UP, it.yaw), S.set(...it.s))); heads.setColorAt(heads.count - 1, CC.setRGB(...it.col)); }
      heads.instanceMatrix.needsUpdate = true; if (heads.instanceColor) heads.instanceColor.needsUpdate = true; heads.computeBoundingSphere();
      if (pools) {
        pools.count = 0;
        for (const it of lit) { const p = pools.count < LMAX && H && poolAt(H, it); if (p) pools.setMatrixAt(pools.count++, M4.compose(V.set(p.x, p.y, p.z), QQ.setFromAxisAngle(UP, p.yaw), S.set(PX * p.k, 1, PZ * p.k))); }
        pools.instanceMatrix.needsUpdate = true; pools.computeBoundingSphere();
      }
      dirty = false;
    };
    let freeT = [];
    // 마당 나무: 청크 가로수(느티 꼴)와 같은 풀에 넣어 재질과 잎을 나눠 씀
    const plant = placed => {
      for (const f of freeT) f(); freeT = [];
      const T = placed.filter(it => it.tree);
      if (!o.streamer?.addTrees || !T.length) return;
      const m = new Float32Array(T.length * 16), lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
      T.forEach((it, i) => {
        const h = it.tree[0];
        M4.compose(V.set(it.x, it.y, it.z), QQ.setFromAxisAngle(UP, it.tree[1]), S.set(h, h, h)).toArray(m, i * 16);
        [it.x, it.y, it.z].forEach((v, k) => { lo[k] = Mmin(lo[k], v); hi[k] = Mmax(hi[k], v); });
      });
      const f = o.streamer.addTrees('zelk', m, [...lo.map((v, k) => (v + hi[k]) / 2), Mhypot(...lo.map((v, k) => hi[k] - v)) / 2 + 8], YARD_R);
      if (f.group) f.group.name = 'hanok-yard-trees';
      freeT.push(f);
    };
    const material = new THREE.MeshLambertMaterial({ vertexColors: true });
    material.onBeforeCompile = masonry; material.customProgramCacheKey = () => 'hanok-lanes-masonry';
    let boxes = 0;
    const inner = createStreetProps({
      ...o, material, geometry: mergeParts([[new THREE.BoxGeometry(1, 1, 1), [1, 1, 1]]]), compact: true, maxCount: 12000, radius: [380, 240], move: 60, target: 'coll', col: true,
      compute: function* (ctx) {
        if (!isKr(o, ctx.tx, ctx.tz)) return [];
        ctx = { ...ctx, cover: o.coverAt };
        const area = areas.find(a => a.circles.some(q => touches(q, ctx.tx, ctx.tz)));
        if (!area) return yield* placeSteps({ ...ctx, Q });
        loadHero(area);
        while (area.pending) yield 'wait';
        const hero = lastHero = area.data;
        // 히어로 구역과 같은 id 일반 구역은 뺌(경주 황남,교촌)
        const Qp = hero ? Q.filter(q => !hero.Q.some(h => h.id === q.id)) : Q;
        const a = yield* placeSteps({ ...ctx, Q: Qp }), b = hero ? yield* placeSteps({ ...ctx, Q, hero, shops: ALL_SHOPS }) : [];
        return a.length ? a.concat(b) : b;
      },
      // 등롱 머리(lh)와 나무 자리(tree)는 상자를 그리지 않음: 밤 층과 나무 풀이 그림
      write: (it, i, m) => {
        if (!i) boxes = 0;
        if (it.lh || it.tree) return;
        QQ.setFromAxisAngle(UP, it.yaw); if (it.p) QQ.multiply(QP.setFromAxisAngle(RX, it.p));
        m.setMatrixAt(boxes, M4.compose(V.set(it.x, it.y, it.z), QQ, S.set(...it.s))); m.setColorAt(boxes++, CC.setRGB(...it.col));
      },
      onDispose: () => { for (const f of freeT) f(); freeT = []; },
      onRebuild: placed => {
        if (!placed.length) boxes = 0;
        if (boxes < placed.length) { inner.mesh.count = boxes; inner.mesh.computeBoundingSphere(); }
        plant(placed); lit = placed.filter(it => it.lh); dirty = true;
        fronts = placed.filter(it => it.sg !== undefined);
        if (signs) signs.set(fronts); else if (fronts.length && !signsWait && typeof document < 'u') { signsWait = true; import('./hanok-signs.js').then(m => { if (!gone) (signs = m.create(o, THREE)).set(fronts); }, () => {}).finally(() => { signsWait = false; }); }
      },
    });
    // 메시 이름(gpu-a 촬영,__game 장면 검색용)
    inner.mesh.name = 'hanok-lanes';
    return {
      get items() { return inner.items; }, get busy() { return inner.busy; }, mesh: inner.mesh, heads, get pools() { return pools; }, get hero() { return lastHero; },
      update(t, p) {
        inner.update(t, p);
        if (!src && lit.length) {
          src = scene.getObjectByName?.('streetlight-pools') || null;
          if (src?.material) { pools = new THREE.InstancedMesh(pg, src.material, LMAX); pools.name = 'hanok-lantern-pools'; pools.count = 0; pools.visible = false; pools.renderOrder = src.renderOrder; pools.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(pools); dirty = true; }
        }
        const gl = glow();
        if (dirty && gl > 0.01) fill();
        hm.emissiveIntensity = GLOW * gl; signs?.glow(gl);
        heads.visible = heads.count > 0 && gl > 0.01;
        if (pools) pools.visible = pools.count > 0 && gl > 0.01;
      },
      dispose() {
        gone = true;
        for (const area of areas) { area.gone = true; area.data = null; }
        signs?.dispose(); signs = null; inner.dispose();
        scene.remove(heads); heads.dispose(); hg.dispose(); hm.dispose();
        if (pools) { scene.remove(pools); pools.dispose(); }
        pg.dispose();
      },
    };
  };

  // The 600 m facade and 380 m lane layers only scan overlapping 500 m
  // chunks. Warm them well before that range and keep them across short turns.
  const create = o => {
    const O = o.manifest?.origin, empty = [];
    const towns = O ? oldTownZones(O) : [];
    const lanes = O ? [...QUARTERS, ...HERO_QUARTERS, ...GYEONGJU_HERO_QUARTERS].map(([, la, lo, r]) => {
      const x = (lo - O.lon) * O.kx, z = (O.lat - la) * O.kz;
      return { x0: x - r, z0: z - r, x1: x + r, z1: z + r };
    }) : [];
    const near = (boxes, p, active) => {
      const pad = active ? 2500 : 1500;
      for (const b of boxes) if (p.x >= b.x0 - pad && p.x <= b.x1 + pad && p.z >= b.z0 - pad && p.z <= b.z1 + pad) return true;
      return false;
    };
    const her = makeHeritage(L).create(o);
    const JWM = makeJejuWalls(L), jwc = O ? JWM.zonesOf(O) : [];
    let inner = null, old = null, jw = null, gone = false;
    const jeju = (t0, p) => {
      const d = Math.min(Infinity, ...jwc.map(c => Math.hypot(p.x - c.x, p.z - c.z)));
      if (!jw && d < JW_ON) jw = JWM.create(o); else if (jw && d > JW_OFF) { jw.dispose(); jw = null; }
      jw?.update(t0, p);
    };
    return {
      get items() { return inner?.items || empty; }, get busy() { return !!(inner?.busy || old?.busy); },
      get mesh() { return inner?.mesh; }, get heads() { return inner?.heads; }, get pools() { return inner?.pools; },
      get hero() { return inner?.hero; }, heritage: her, get oldTown() { return old; }, get jejuWalls() { return jw; },
      update(t, p) {
        if (gone || !p) return;
        if (near(lanes, p, inner)) inner ??= createLanes(o);
        else if (inner) { inner.dispose(); inner = null; }
        inner?.update(t, p);
        her.update(t, p);
        if (near(towns, p, old)) old ??= makeOldTown(L).create(o);
        else if (old) { old.dispose(); old = null; }
        if (old) old.update(t, p);

        jeju(t, p);
      },
      dispose() {
        if (gone) return;
        gone = true;
        inner?.dispose(); her.dispose(); old?.dispose(); jw?.dispose();
        inner = old = jw = null;
      },
    };
  };
  return { QUARTERS, HERO_QUARTERS, GYEONGJU_HERO_QUARTERS, quartersOf, heroesOf, placeSteps, place: o => run(placeSteps(o)), create };
}
