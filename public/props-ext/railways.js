// 지상 철도 선로 (public/data/railways.json, scripts/build-railways.mjs, OSM via Overture, ODbL). 번들 밖 모듈, sign-extras.js createTowerNames가 불러온다.
// 선로: 자갈 노반(윗면에 0.6 m 간격 콘크리트 침목 무늬, 셰이더) + 레일 2줄(표준궤 1,435 mm). 차도 안 건널목은 레일만.
// 고가(rail-viaduct.js): 나란한 선로는 상판을 맞댄 한 다리로, 방호벽, 난간, 방음벽은 바깥쪽만, 25 m 안팎마다 묶음에 하나인 T형 또는 문형 교각(땅과 3 m 넘게 떨어진 곳). 높이, 교각 형식과 간격, 방음벽 구간은 추정.
// 승강장: OSM 다각형, 윗면은 선로 + 1.6 m(고상홈), 선로 쪽 노란 안전선, OSM covered/shelter=yes와 서울 고가역(추정)은 지붕과 기둥, 서울은 스크린도어.
// 전차선: 전주(실제 OSM 점 또는 50 m마다 추정) InstancedMesh, 전차선,조가선 2가닥 LineSegments.
// 서울 지상 구간: 나란한 선로는 자갈을 잇고, 맨 바깥에 울타리나 방음벽, 건널목에 경보기와 차단봉(rail-viaduct.js laneIndex, 모두 추정).
// 서울 밖 전국은 16 km 타일(public/korea/rw_*.json)을 필요할 때 받고, 높이는 지형에서 그때 구한다.
// 선로 위 역 건물(선상역사)은 기둥 위 상자로 같은 메시에. 메시 3개(그리기 3번). 플레이어 1.5 km 안만(저사양 750 m), 250 m 움직이면 다시 만든다(생성기로 프레임마다 3 ms씩 나눠 만들고 다 되면 바꿈).
// 서울 데이터도 4 km 타일(public/rail/s_*.json)로 근처만 받는다. 땅 높이가 늦게 오면(지형 타일) 4초마다 확인해 다시 만든다.
import { thinLine } from '../lib/thin-line.js';
import { streetFloors, platformFloors } from './metro-grades.js';
import { pierSite } from '../metro/metro-clearance.js';
import { airportRun, approachPier, approachY, keepMast, tileApproach } from './han-tracks.js';
import { seaRailLevel } from '../structs/sea-decks.js';
import { RAIL_STATIONS } from './rail-corridors.js';
import { VIADUCT_FINISH, conc, deckSpan, laneIndex, pierMarks, platformKit, setPier, sideGaps, spanRoof } from './rail-viaduct.js';
import { HALL, ROOF, TOP, dressHall, houseSigns, platformRoof, signSpots } from './station-house.js';
import { MAIN_LINE, PLATFORM_ROOFS, HOUSE_ROOFS, SPAN_ROOFS } from './platform-roofs.js';
import { onStair, platformStairs } from './platform-stairs.js';
import { DEPOT_FINISH, depots } from './depot-sheds.js';
import { createRailBores } from '../structs/rail-bores/layer.js';
import { createRailBanks, mastFoot } from '../structs/rail-bank/layer.js';
import { createParkedTrains } from './parked-trains.js';
import { cullToView } from './view-cull.js';
import { axisOrder, cullAlong } from './axis-cull.js';
import { mergeSpans, pack, railRuns } from './rail-runs.js';
import { levelRun, stationLevels } from './station-level.js';
import { dropTurn, nextTurn } from '../lib/build-turn.js';
// [BLDG-A] 역 구간 선로 잇기(추정): rw 타일의 지방 일반 선로가 역 안에서 끊긴 곳(동대구: 역 양쪽 160~300 m에서 모든 조각이 끝나 약 380 m 빔, 덮인 역 구간이 OSM
// 가공에서 빠진 것으로 보임)을 잇는다. 다른 조각과 끝점을 나누지 않는 끝(자유 끝) 두 개가 100~450 m 떨어져 있고, 두 끝의 바깥 방향이 서로 마주 보며(각 끝 방향과
// 두 끝을 잇는 방향 사이 14도 안, 두 방향 차이 10도 안) 그 가운데가 regional_rail 역 600 m 안이면, 두 끝 방향을 접선으로 한 부드러운 곡선(3차 에르미트, 10 m 간격)을
// 지상 선로 조각으로 더한다. 곡선 안쪽이 기존 선로에서 3.5 m 넘게 떨어진 빈 곳일 때만, 가까운 짝부터, 끝마다 한 번, 이미 놓은 잇기와 엇갈리지 않게. 놓은 조각은 est 표시(실측 아님), 그려지고 열차 run도 이 조각으로 이어진다.
export function bridgeStationGaps(pieces, stations = RAIL_STATIONS, regional = true) {
  const key = q => Math.round(q[0] * 10) + ',' + Math.round(q[1] * 10), cnt = new Map(), ends = [];
  for (const [cls, p] of pieces) if (cls === 0 && (!regional || p.kr) && p.length > 1) for (const e of [0, 1]) { const k = key(e ? p[p.length - 1] : p[0]); cnt.set(k, (cnt.get(k) || 0) + 1); }
  for (const [cls, p] of pieces) if (cls === 0 && (!regional || p.kr) && p.length > 1) for (const e of [0, 1]) {
    const a = e ? p[p.length - 1] : p[0], b = e ? p[p.length - 2] : p[1], l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1;
    if (cnt.get(key(a)) === 1 && a[3] == 0) ends.push({ p, a, tx: (a[0] - b[0]) / l, tz: (a[1] - b[1]) / l });
  }
  const C14 = Math.cos(14 * Math.PI / 180), C10 = Math.cos(10 * Math.PI / 180), cand = [];
  for (let i = 0; i < ends.length; i++) for (let j = i + 1; j < ends.length; j++) {
    const A = ends[i], B = ends[j]; if (A.p === B.p || A.p.kpTrack || B.p.kpTrack) continue;
    const dx = B.a[0] - A.a[0], dz = B.a[1] - A.a[1], g = Math.hypot(dx, dz); if (g < 100 || g > 450) continue;
    const ca = (A.tx * dx + A.tz * dz) / g, cb = -(B.tx * dx + B.tz * dz) / g, cab = -(A.tx * B.tx + A.tz * B.tz);
    if (ca < C14 || cb < C14 || cab < C10) continue;
    const mx = (A.a[0] + B.a[0]) / 2, mz = (A.a[1] + B.a[1]) / 2;
    if (!stations.some(st => Math.hypot(st[0] - mx, st[1] - mz) < 600)) continue;
    cand.push({ A, B, g, cost: g * (1 + 4 * (2 - ca - cb)) });
  }
  cand.sort((u, v) => u.cost - v.cost);
  // 빈 곳만: 곡선 안쪽 점(양 끝 15 m 밖)이 기존 선로(5 m 간격 점)에서 3.5 m 넘게 떨어져야 한다(나란한 선로,분기 사이를 잇지 않게)
  const G = new Map(), gk = (x, z) => Math.floor(x / 10) + ',' + Math.floor(z / 10);
  for (const [cls, p] of pieces) if (cls === 0 && (!regional || p.kr)) for (let i = 1; i < p.length; i++) {
    const a = p[i - 1], b = p[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 5));
    for (let k = 0; k <= n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n, kk = gk(x, z); (G.get(kk) || G.set(kk, []).get(kk)).push(x, z); }
  }
  const clear = (x, z) => { const cx = Math.floor(x / 10), cz = Math.floor(z / 10); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const a = G.get((cx + i) + ',' + (cz + j)); if (a) for (let k = 0; k < a.length; k += 2) if ((a[k] - x) ** 2 + (a[k + 1] - z) ** 2 < 12.25) return false; } return true; };
  const curve = (A, B, g) => {
    const n = Math.max(2, Math.ceil(g / 10)), q = [];
    for (let k = 0; k <= n; k++) {
      const t = k / n, h1 = 2 * t ** 3 - 3 * t * t + 1, h2 = t ** 3 - 2 * t * t + t, h3 = -2 * t ** 3 + 3 * t * t, h4 = t ** 3 - t * t;
      q.push([h1 * A.a[0] + h2 * g * A.tx + h3 * B.a[0] - h4 * g * B.tx, h1 * A.a[1] + h2 * g * A.tz + h3 * B.a[1] - h4 * g * B.tz, A.a[2] + (B.a[2] - A.a[2]) * t, 0]);
    }
    q[0] = A.a.slice(); q[n] = B.a.slice(); q[0][3] = q[n][3] = 0;
    return q;
  };
  const used = new Set(), out = [], segs = [];
  const cross = (p1, p2, p3, p4) => { const d = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); return d(p1, p2, p3) * d(p1, p2, p4) < 0 && d(p3, p4, p1) * d(p3, p4, p2) < 0; };
  for (const { A, B, g } of cand) {
    if (used.has(A) || used.has(B) || segs.some(([u, v]) => cross(A.a, B.a, u, v))) continue;
    const q = curve(A, B, g), m = Math.ceil(15 / (g / (q.length - 1)));
    if (!q.slice(m, q.length - m).every(c => clear(c[0], c[1]))) continue;
    used.add(A); used.add(B); segs.push([A.a, B.a]);
    if (regional) q.kr = 1;
    q.est = 1; out.push([0, q]);
  }
  return out;
}
function decodeTrack(a) {
  const p = []; let x = 0, z = 0, s = 0;
  for (let i = 0; i < a.length; i += 3) {
    x += a[i]; z += a[i + 1]; s += a[i + 2];
    p.push([x / 10, z / 10, (s >> 2) / 10, s & 3]);
  }
  return p;
}

// Regional tiles span 16 km. Scan their packed horizontal deltas before
// allocating point arrays for the 750 or 1500 m view. A visible point
// keeps the entire track, including off-screen ends used to join trains.
export function nearbyTrack(a, px, pz, radius) {
  const limit = radius * radius;
  let x = 0, z = 0;
  for (let i = 0; i < a.length; i += 3) {
    x += a[i];
    z += a[i + 1];
    if ((x / 10 - px) ** 2 + (z / 10 - pz) ** 2 < limit) return decodeTrack(a);
  }
  return null;
}

// 왕십리 선상역사 아래의 누락 구간만 추정한다. 시야마다 끝점 쌍이 바뀌지 않도록
// 타일 전체에서 한 번 구하고, 서울 구간에는 지방 열차용 kr 표시를 하지 않는다.
export function wangsimniGaps(tile) {
  const rows = Object.values(tile.t).flat().map(([cls, a]) => [cls, decodeTrack(a)]);
  return bridgeStationGaps(rows, [[5346, 568]], false).filter(([, p]) =>
    p.every(([x, z]) => x > 5290 && x < 5390 && z > 400 && z < 715));
}

// 용산역. 지붕 때문에 두 타일에서 빠진 지상 선로만 복원한다. 양 끝은 기존 타일,
// 중간점은 아래 OSM way의 원본 노드를 게임 좌표(0.1 m)로 투영한 값이다.
// 타일 끝과 원본 노드 사이의 짧은 이음 및 노반 높이는 추정이다.
export const YONGSAN_RAIL = {
  source: '© OpenStreetMap contributors, https://www.openstreetmap.org/copyright',
  license: 'ODbL 1.0, https://opendatacommons.org/licenses/odbl/1-0/',
  // 이미 타일에 있는 북쪽 세 선로는 중복해서 그리지 않는다.
  present: [428889979, 645613232, 965348289],
  // [연결된 way ID들, 서남쪽부터 동북쪽까지 x,z 쌍]
  gaps: [
    [[1025048362, 317153977], [-13532,41607, -13477,41553, -12243,40430, -10858,39170]],
    [[1025048363, 428889981], [-13507,41646, -13453,41593, -10826,39194]],
    [[1025048364, 428890004], [-13438,41639, -13410,41614, -10802,39225]],
    [[823086878, 1025048365, 1025048377], [-13364,41736, -13335,41710, -12191,40669, -10706,39325]],
    [[1025048366, 1030014289, 317153979], [-13339,41759, -13317,41739, -12170,40699, -10678,39346]],
    [[317153976, 1025048380], [-13222,41848, -10576,39465, -10554,39445]],
    [[458500956, 1025048379], [-13190,41873, -10548,39493, -10528,39475]],
    [[428890006, 317153983], [-13073,41988, -10550,39657, -10444,39563, -10390,39515]],
    [[315423455, 1025048381], [-13052,42015, -12926,41905, -10421,39620, -10373,39576]],
    [[1025048369, 634602543, 1025048382], [-12963,42094, -11537,40788, -10675,39995, -10463,39820, -10372,39737, -10353,39719, -10339,39707]],
    [[1025048370, 634602548, 1025048383], [-12935,42119, -12837,42039, -11662,40972, -10444,39855, -10325,39746, -10310,39732]],
    [[405672576, 1025048371], [-12894,42239, -12836,42197, -10264,39873]],
    [[405672581, 1025048384, 405672568], [-12832,42236, -11580,41102, -10273,39917, -10211,39865, -10150,39814]],
    [[1058096607, 634360970], [-12680,42152, -11555,41132, -10179,39893, -10124,39842]],
  ],
};

export function yongsanGaps(cells) {
  const ends = new Map(), out = [];
  for (const key of ['-1,3', '-2,3', '-1,4', '-2,4']) for (const [cls, a] of cells[key] || []) {
    if (cls !== 0) continue;
    let x = 0, z = 0, h = 0;
    for (let i = 0; i < a.length; i += 3) {
      x += a[i]; z += a[i + 1]; h += a[i + 2];
      if ((!i || i === a.length - 3) && !(h & 3)) ends.set(x + ',' + z, (h >> 2) / 10);
    }
  }
  for (const [, coords] of YONGSAN_RAIL.gaps) {
    const h0 = ends.get(coords.slice(0, 2).join()), h1 = ends.get(coords.slice(-2).join());
    if (h0 == null || h1 == null) continue;
    const points = [], dx = coords.at(-2) - coords[0], dz = coords.at(-1) - coords[1];
    for (let i = 0; i < coords.length; i += 2) {
      // 지형 타일 로딩 중만 쓰는 높이. 지형이 준비되면 다른 서울 선로처럼 지면을 따른다.
      const t = ((coords[i] - coords[0]) * dx + (coords[i + 1] - coords[1]) * dz) / (dx * dx + dz * dz);
      points.push([coords[i] / 10, coords[i + 1] / 10, h0 + (h1 - h0) * t, 0]);
    }
    points.lodCenter = [-1154, 4049];
    points.est = 1;
    out.push([0, points]);
  }
  return out;
}

// aR.y of the rails themselves: 9.1 to 9.2 up a side, 9.25 to 9.35 across the top. The shader draws the profile of a rail in them
const SIDE_B = [0, 9.1], SIDE_T = [0, 9.2], TOP_L = [0, 9.25], TOP_R = [0, 9.35];
const STEP = 5, GAUGE = .7175, CL = 1.3;
// [BLDG-A] V72 regional surface track (gpu-a shots-1214-o, Gumi station: the track read as a flat painted strip): a raised ballast bed
//   (base KR_LIFT m over the highest ground at the centre and 2.3 m either side, slopes down to the ground on each side), real concrete
//   sleepers every SLEEPER_P m (one InstancedMesh, 2.6 x 0.16 x 0.26 m, within SLEEPER_R m, low spec SLEEPER_R_LOW, at most SLEEPER_MAX),
//   rails with a foot on the sleepers (rail top stays at bed + 0.47, where trains.js runs), and level crossings (tile state 2) with a dark
//   deck and generic crossing posts at both ends (striped post, crossbuck, twin lamps, raised boom). Sizes estimated, no marks.
export const KR_LIFT = .25, SLEEPER_P = .6, SLEEPER_R = 300, SLEEPER_R_LOW = 150, SLEEPER_MAX = 16000;
const C_PLAT = [.66, .65, .62], C_LOW = [.50, .51, .53], C_PIPE = [.15, .16, .165],  C_YEL = [.86, .70, .12], C_ROOF = [.42, .45, .48], C_COL = [.30, .33, .36], C_BAL = [.118, .104, .09], C_RAIL = [.30, .22, .17], C_RAILT = [.72, .71, .70], C_CON = [.60, .60, .58], C_CON2 = [.50, .50, .49], C_BACK = [.09, .093, .094], C_SCREEN = [.045, .06, .066], C_GLS = [.16, .21, .25];
const C_DECK = [.16, .16, .17], C_POST = [.92, .92, .9], C_STRIPE = [.08, .08, .09], C_LAMP = [.35, .04, .03], C_PANEL = [.085, .085, .09], C_HAZ = [.80, .52, .03], C_FENCE = [.035, .10, .065], C_WALL = [.70, .72, .73], C_KERB = [.31, .31, .295], C_SL = [.56, .55, .53];

// 서울역 본관의 원거리 전환 반경 2.3 km에 갱신 간격 여유를 더한다.
// 선상역사 외곽과 높이는 타일 원본, 지붕 높이와 창틀 분할은 추정. 선로와 같은 한 메시.
const seoulRange = (x, z) => (x + 584) ** 2 + (z - 1178) ** 2 < 2600 ** 2;
const FLANK = 300;
const SHADE = .45; // 역사 아래의 밝기(추정)
const insideRing = (f, x, z) => { let c = false; for (let i = 0, j = f.length - 2; i < f.length; j = i, i += 2) if ((f[i + 1] > z) !== (f[j + 1] > z) && x < (f[j] - f[i]) * (z - f[i + 1]) / (f[j + 1] - f[i + 1]) + f[i]) c = !c; return c; };
const southHall = p => p[0] === -6965 && p[1] === 15702;
function hallRoof(quad, y, close) {
  // 위성 사진(Esri World Imagery, 2026년 12월 열람)의 나눔: 북쪽 가로 동, 양옆 금속 지붕 동, 가운데 유리 지붕과 그 양옆 홈통. 높이는 추정.
  const metal = [.19, .2, .205], seam = [.15, .16, .165], trim = [.5, .52, .52], pane = [.055, .11, .105], bar = [.15, .22, .21], dark = [.05, .065, .07], gutter = [.2, .195, .18];
  const N = 1409, B = 1444, S = 1567, base = y + .4;
  const top = (x0, x1, z0, z1, h, c) => quad([x0, h, z1], [x1, h, z1], [x1, h, z0], [x0, h, z0], c);
  const rim = (x0, x1, z0, z1, h0, h1, c) => { const P = [[x0, z0], [x0, z1], [x1, z1], [x1, z0]]; for (let i = 0; i < 4; i++) { const [a, b] = P[i], [d, e] = P[(i + 1) % 4]; const L = Math.hypot(d - a, e - b); quad([a, h0, b], [d, h0, e], [d, h1, e], [a, h1, b], c, [0, 32], [L, 32], [L, 32 + h1 - h0], [0, 32 + h1 - h0]); } };
  // 등이 굽은 천창: 밝은 틀 안의 어두운 유리. along = 긴 쪽이 동서면 1, 남북이면 0
  const lens = (x, z, l, w, h, along) => {
    const m = close ? 6 : 2, at = (k, o, dy) => { const t = -l / 2 + l * k / m, q = h + dy + .75 * Math.sin(Math.PI * k / m); return along ? [x + t, q, z + o] : [x + o, q, z + t]; };
    for (let k = 0; k < m; k++) {
      quad(at(k, -w / 2, .1), at(k + 1, -w / 2, .1), at(k + 1, w / 2, .1), at(k, w / 2, .1), trim);
      quad(at(k, -w / 2 + .28, .16), at(k + 1, -w / 2 + .28, .16), at(k + 1, w / 2 - .28, .16), at(k, w / 2 - .28, .16), dark);
      if (close) for (const o of [-w / 2, w / 2]) { const a = at(k, o, .1), b = at(k + 1, o, .1); quad([a[0], h - .1, a[2]], [b[0], h - .1, b[2]], b, a, trim); }
    }
  };
  // 북쪽 가로 동: 평지붕에 남북으로 난 천창 열일곱 줄
  top(-693, -576, N, B, base + 2.6, metal); rim(-693, -576, N, B, y, base + 2.9, trim);
  for (let i = 0; i < 17; i++) lens(-684.6 + i * 6.25, (N + B) / 2 - 1, 27, 1.9, base + 2.6, 0);
  // 양옆 동: 15 m마다 천창이 하나씩 놓인 금속 지붕
  for (const [a, b] of [[-693, -657], [-600, -576]]) {
    top(a, b, B, S, base + 1.4, metal); rim(a, b, B, S, y, base + 1.65, trim);
    for (let i = 0; i < 9; i++) lens((a + b) / 2, B + 1.6 + i * 14.9, (b - a) * .72, 2.1, base + 1.4, 1);
    if (close) for (let x = a + 2; x < b - 1; x += 2.4) top(x - .06, x + .06, B, S, base + 1.44, seam);
  }
  // 홈통과 가운데 유리 지붕: 완만한 활꼴, 촘촘한 살, 양옆으로 내민 흰 가새
  for (const [a, b] of [[-657, -650], [-610, -600]]) top(a, b, B, S, base + .2, gutter);
  const n = close ? 10 : 4, x0 = -650, x1 = -610, pt = (k, z, dy = 0) => [x0 + (x1 - x0) * k / n, base + 1.2 + 2.8 * Math.sin(Math.PI * k / n) + dy, z];
  for (let k = 0; k < n; k++) {
    quad(pt(k, S), pt(k + 1, S), pt(k + 1, B), pt(k, B), pane);
    for (const z of [B, S]) { const a = pt(k, z), b = pt(k + 1, z); quad(a, b, [b[0], y, z], [a[0], y, z], C_GLS); }
    if (!close) continue;
    for (let z = B + 4; z < S; z += 4.1) quad(pt(k, z + .08, .06), pt(k + 1, z + .08, .06), pt(k + 1, z - .08, .06), pt(k, z - .08, .06), bar);
    if (k) { const [x, h] = pt(k, B, .08); top(x - .1, x + .1, B, S, h, bar); }
  }
  for (const x of [x0, x1]) { const [, h] = pt(0, B); quad([x, y, B], [x, y, S], [x, h, S], [x, h, B], trim); top(x - .35, x + .35, B, S, h + .1, trim); }
  if (close) for (let i = 0; i < 4; i++) for (const [x, d] of [[x0, -7], [x1, -7]]) {
    const z = B + 15 + i * 30, h = base + 3.4;
    quad([x, h, z + 3.6], [x, h, z + 3], [x + d, h + 1.2, z - .3], [x + d, h + 1.2, z + .3], trim);
    quad([x, h - .4, z + 3.3], [x, h, z + 3.3], [x + d, h + 1.2, z], [x + d, h + .8, z], trim);
  }
}

function sleeperGeo(THREE) {
  const g = new THREE.BoxGeometry(2.6, .16, .26); g.deleteAttribute('uv'); return g;
}
// 전주 하나(56 삼각형): H형강 기둥, 팔(위 관, 경사 관, 곡선 당김 관, 매달림 관), 갈색 애자, 콘크리트 기초. 칠은 꼭짓점 색, 치수는 추정.
function mastGeo(THREE) {
  const P = [], C = [], STEEL = [.25, .27, .28], PIPE = [.33, .35, .36], INS = [.12, .045, .03], FOOT = [.31, .31, .295];
  const quad = (a, b, c, d, m) => { P.push(...a, ...b, ...c, ...a, ...c, ...d); for (let k = 0; k < 6; k++) C.push(...m); };
  // 세모 단면 관: x = 0 면 안의 두 점을 잇는다(끝 막음 없음)
  const pipe = (y0, z0, y1, z1, r, m) => {
    const l = Math.hypot(y1 - y0, z1 - z0), ny = (z1 - z0) / l * r, nz = -(y1 - y0) / l * r, R = [[0, 1], [-.87, -.5], [.87, -.5]];
    for (let i = 0; i < 3; i++) { const [u0, v0] = R[i], [u1, v1] = R[(i + 1) % 3]; quad([u0 * r, y0 + ny * v0, z0 + nz * v0], [u0 * r, y1 + ny * v0, z1 + nz * v0], [u1 * r, y1 + ny * v1, z1 + nz * v1], [u1 * r, y0 + ny * v1, z0 + nz * v1], m); }
  };
  // H형강: 플랜지 둘은 선로 쪽과 바깥쪽을 보고 웨브가 잇는다
  for (const z of [-.14, .14]) quad([-.14, .2, z], [.14, .2, z], [.14, 7.8, z], [-.14, 7.8, z], STEEL);
  quad([0, .2, -.14], [0, .2, .14], [0, 7.8, .14], [0, 7.8, -.14], STEEL);
  // 기초(밑면 없음)
  const b = .42, F = [[-b, -b], [-b, b], [b, b], [b, -b]];
  for (let i = 0; i < 4; i++) { const [x0, z0] = F[i], [x1, z1] = F[(i + 1) % 4]; quad([x0, -.6, z0], [x1, -.6, z1], [x1, .32, z1], [x0, .32, z0], FOOT); }
  quad([-b, .32, -b], [-b, .32, b], [b, .32, b], [b, .32, -b], FOOT);
  pipe(7.15, .5, 6.72, 2.9, .028, PIPE); // 위 관
  pipe(5.75, .5, 6.66, 2.84, .038, PIPE); // 경사 관(조가선을 받침)
  pipe(5.95, 1.02, 5.62, 3.1, .024, PIPE); // 당김 관
  quad([0, 5.62, 3.08], [0, 5.66, 3.1], [0, 5.47, 2.9], [0, 5.43, 2.9], PIPE); // 당김 쇠
  for (const y of [7.15, 5.75]) pipe(y, .14, y, .52, .075, INS); // 애자
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return g;
}

// Estimated station finishes, not a survey of individual interiors. Reuse
// the rail mesh, its existing aR attribute and the game's light cycle.
const HALL_FINISH = `
// The unused aR ranges encode distances on station surfaces. Keep the
// existing ballast path and use its two floats, including on mobile.
uniform float hallNight;
float hallBand(float dist, float radius, float pixel) {
  return clamp(.5+(radius-dist)/pixel,0.,1.)*min(1.,2.*radius/pixel);
}
vec2 hallSeam(vec2 pos, vec2 pitch) {
  return abs(fract(pos/pitch+.5)-.5)*pitch;
}
void finishHall(inout vec3 base, inout vec3 emission) {
  vec2 px=max(fwidth(vR),vec2(.001));
  if(vR.y<0.){
    // Metal ceiling trays with recessed linear battens on a 3 x 6 m grid.
    vec2 p=vR+vec2(0.,512.);
    vec2 seam=hallSeam(p,vec2(1.5,3.));
    float rib=max(hallBand(seam.x,.05,px.x),hallBand(seam.y,.09,px.y));
    float joint=max(hallBand(seam.x,.018,px.x),hallBand(seam.y,.026,px.y));
    vec2 d=hallSeam(p+vec2(.75,1.5),vec2(3.,6.));
    float recess=hallBand(d.x,.16,px.x)*hallBand(d.y,1.02,px.y);
    float lamp=hallBand(d.x,.075,px.x)*hallBand(d.y,.92,px.y);
    float wash=max(0.,1.-.64*d.x)*max(0.,1.-.36*d.y);
    base*=.52+.22*rib-.37*joint-.34*recess;
    emission+=vec3(1.,.91,.76)*((.72+.58*hallNight)*lamp+.088*wash*wash);
  }else if(vR.y<32.){
    // Each pier is 90 cm wide. Heights start at the local pavement.
    float y=vR.y-16., side=min(vR.x,.9-vR.x);
    float edge=1.-smoothstep(0.,.045,side);
    float joint=hallBand(hallSeam(vec2(y),vec2(.75)).x,.009,px.y);
    float foot=1.-smoothstep(.29,.31,y);
    float trim=hallBand(abs(y-.32),.022,px.y);
    base*=mix(vec3(.70,.71,.71),vec3(.24,.27,.29),foot);
    base*=(1.-.45*joint-.25*edge+.4*trim)*(.54+.46*smoothstep(0.,.46,y));
    emission+=base*hallNight*(.046+.13*smoothstep(2.,9.,y));
  }else if(vR.y<64.){
    vec2 d=hallSeam(vR,vec2(1.5,.5));
    float run=smoothstep(.5,.9,railMott(vec2(vR.x*1.9,vR.y*.22)))*(.35+.65*railMott(vec2(vR.x*.33,3.)));
    float panel=fract(sin(floor(vR.x/3.)*12.9898)*43758.5453), gap=hallBand(hallSeam(vR,vec2(3.,8.)).x,.016,px.x);
    base*=(.60+.06*panel-.28*max(hallBand(d.x,.009,px.x),hallBand(d.y,.009,px.y)))*(1.-.45*gap);
    base*=mix(vec3(1.),vec3(.74,.71,.65),.75*run);
  }else{
    // The glass strip is measured in bays and storeys. Align mullions to
    // the two ends of each elevation, even on a short return.
    vec2 p=vR-vec2(0.,64.), f=fract(p);
    vec2 d=abs(f-.5);
    float frame=max(hallBand(.5-d.x,.022,px.x),hallBand(.5-d.y,.038,px.y));
    float bar=hallBand(abs(f.y-.71),.012,px.y);
    float detail=1.-smoothstep(.12,.65,max(px.x,px.y));
    // Recess the inner light line behind the window. Its displacement
    // depends on the view ray in world space, never the camera pitch.
    vec3 ray=normalize(vViewPosition);
    float elevation=-dot(ray,viewMatrix[1].xyz);
    float incidence=max(.24,abs(dot(ray,vNormal)));
    float interior=f.y+.16*elevation/incidence;
    float band=hallBand(d.y,.328,px.y);
    float zone=fract(dot(floor(p*vec2(.25,1.)),vec2(.618,.39))+.27);
    float pier=hallBand(hallSeam(p,vec2(6.,1.)).x,.155,px.x);
    float stone=max(pier,1.-band);
    float joint=max(hallBand(.5-d.y,.006,px.y),hallBand(.5-d.x,.01,px.x));
    vec3 precast=vec3(.54,.55,.53)*(.97-.51*joint-.20*hallBand(abs(d.y-.346),.014,px.y));
    float reflection=smoothstep(-.12,.52,elevation);
    vec3 glass=vec3(.044,.093,.129)*(.81+detail*(.30*f.y+.29*zone));
    float shade=hallBand(abs(interior-.67),.058,px.y);
    float mask=max(frame,bar)*detail;
    base=mix(mix(glass,vec3(.32,.34,.35),mask),precast,stone);
    // A concourse is one lit hall: the same neutral white in every bay, a little weaker here and there (estimated)
    vec3 light=vec3(.93,.97,1.)*(.86+.14*zone);
    float inside=hallBand(abs(interior-.742),.010,px.y);
    float glow=.07+.108*smoothstep(.22,.71,interior)+.29*inside-.032*shade;
    vec3 sky=vec3(.044,.078,.119)*reflection*(.9+.16*zone*detail);
    vec3 room=light*mix(.28,2.4*glow,detail);
    emission+=mix(sky,room,hallNight)*(1.-mask)*(1.-stone);
  }
}
`;

// Daylight comes in below the two halls of Seoul Station from their open ends and sides only. How far it reaches is estimated.
const DECK_SHADE = `
float deckIn(vec2 p, vec4 r) { vec2 d=min(p-r.xy,r.zw-p); return min(d.x*1.6,d.y); }
// After dark the tubes in the ceiling light everything below it: floors most, walls and stairs less, the ceiling by what the floor throws back.
// A baked term, no light source. up: how far a face looks up, floor: the floor pattern has already halved its colour.
void deckLight(vec3 p, float up, float floored, inout vec3 base, inout vec3 emission) {
  float far=max(deckIn(p.xz,vec4(-690.,1214.,-599.,1388.)),deckIn(p.xz,vec4(-697.,1407.,-572.,1570.)));
  // north of the main hall the platforms lie in the open
  if(p.z<1214.){ base*=1.+floored; return; }
  float tubes=smoothstep(-2.,7.,far)*mix(.05,1.,hallNight)*(up>.5 ? .95+.95*floored : up<-.5 ? .75 : .8);
  emission+=base*vec3(1.,.95,.86)*tubes;
  base*=mix(1.,.46,smoothstep(0.,34.,far));
}
`;
const RAIL_MOTT = `
float railMott(vec2 p){vec2 i=floor(p),f=smoothstep(0.,1.,p-i);vec4 h=fract(sin(vec4(0.,1.,57.,58.)+dot(i,vec2(1.,57.)))*43758.5453);return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);}
`;
// 마디 i에서 앞뒤 마디를 잇는 방향의 오른쪽 단위 벡터
const jointNormal = (S, i) => {
  const a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [(b[1] - a[1]) / L, -(b[0] - a[0]) / L];
};

export function createRailways({ THREE }, scene, heightAt) {
  // 저사양은 옥상 소품 재배치를 건너뛰므로 선로 로딩과 지형 보정은 별도로 진행한다.
  // 일반 모드에서도 모듈이 늦게 로드되면 다음 재배치까지 정지한 채 기다리지 않는다.
  const forceLow = new URLSearchParams(globalThis.location?.search).get('lowspec') === '1';
  let low = false, R = 1500, dead = false;
  let D = null, key = '', mesh = null, masts = null, wires = null, sleepers = null, probes = [], lastProbe = 0;
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92, metalness: 0, side: THREE.DoubleSide });
  const hallNight = { value: 0 };
  mat.onBeforeCompile = s => {
    s.uniforms.hallNight = hallNight;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aR;varying vec2 vR;varying float vNy;varying vec3 vHp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=aR;vNy=normalize(mat3(modelMatrix)*objectNormal).y;vHp=(modelMatrix*vec4(position,1.)).xyz;');
    // 고가 상판 밑면(아래를 보는 면)은 반구광 땅색만 받아 거의 검게 보였음. 실제 밑면은 밝은 길바닥에서 튄 빛으로 회색이라, 하늘빛의 일부를 되비춤으로 더함(밤엔 하늘빛을 따라 어두워짐)
    s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n#if NUM_HEMI_LIGHTS>0\nreflectedLight.indirectDiffuse+=BRDF_Lambert(diffuseColor.rgb)*dot(hemisphereLights[0].skyColor,vec3(.8,1.1,.8))*clamp(-vNy*faceDirection,0.,1.);\n#endif');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vR;varying float vNy;varying vec3 vHp;').replace('#include <normal_pars_fragment>', '#include <normal_pars_fragment>' + RAIL_MOTT + HALL_FINISH + DECK_SHADE + VIADUCT_FINISH + DEPOT_FINISH).replace('#include <color_fragment>', `#include <color_fragment>
if(vR.y>5.1&&vR.y<8.9){
// 울타리 그물(5 cm x 20 cm 용접망): 가까우면 철선, 멀면 같은 밀도의 성긴 막. 기둥은 2.5 m마다
vec2 fp=max(fwidth(vR),vec2(.0005)),fd=vec2(hallSeam(vec2(vR.x),vec2(.05)).x,hallSeam(vec2(vR.y),vec2(.2)).x);
float fine=1.-smoothstep(.012,.03,fp.x),wire=max(step(fd.x,.004+.3*fp.x),step(fd.y,.004+.5*fp.y)),post=step(hallSeam(vec2(vR.x),vec2(2.5)).x,max(.035,.5*fp.x)),rail=step(8.02,vR.y+max(.04,fp.y));
ivec2 fc=ivec2(gl_FragCoord.xy)&1;bool veil=fc.x+fc.y==0;
if(max(post,rail)<.5&&(fine>.5?wire<.5:!veil))discard;
diffuseColor.rgb*=mix(.85,1.,post);
}else if(abs(vR.y)<5.){float fu=fract(vR.x/.6),aw=clamp(fwidth(vR.x)*1.2,.0,1.),sl=mix(step(fu,.4),.4,clamp(aw*2.-.3,0.,1.))*step(abs(vR.y),1.3);
// 자갈: 4 cm 안팎의 깬 돌. 돌마다 밝기가 다르고 한쪽이 밝다. 화소보다 작아지면 얼룩만 남긴다
float px=max(fwidth(vR.x),fwidth(vR.y)),near=1.-smoothstep(.008,.04,px),tone=.5,lump=0.;
if(near>.01){
vec2 q=vR/.038,c=floor(q),lean=vec2(0.);float a=9.;
for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 g=c+vec2(i,j),h=fract(sin(vec2(dot(g,vec2(12.9898,78.233)),dot(g,vec2(39.346,11.135))))*43758.5453),e=g+h-q;float d=dot(e,e)*(.7+.6*h.x);if(d<a){a=d;lean=e*(h-.5);tone=fract(h.x*7.+h.y*3.);}}
lump=clamp(dot(lean,vec2(1.6)),-.35,.35)-.55*smoothstep(.2,.75,a);}
float mott=railMott(vR*1.3),mid=1.-smoothstep(.03,.12,px);
if(mid>.01)mott=mix(mott,.5*mott+.5*railMott(vR*vec2(8.,8.)),mid);
// 돌 하나하나가 사라지는 거리부터는 같은 크기의 거친 알갱이가 이어받아, 자갈이 선 하나를 두고 매끈해지지 않는다
float grit=0.,fine=(1.-near)*(1.-smoothstep(.03,.1,px)),coarse=(1.-near)*(1.-smoothstep(.06,.3,px));
if(coarse>.01)grit=coarse*.45*(railMott(vR.yx*9.+3.)-.5)+(fine>.01?fine*.6*(railMott(vR*23.+7.)-.5):0.);
float n=fract(sin(floor(vR.x/.6)*12.9898)*43758.5453),stone=(1.+(.24+.28*mid)*(mott-.5))*mix(1.,.72+.75*tone+lump,near)*(1.+grit);
// 침목 가장자리와 끝에는 돌이 조금 올라와 있고, 윗면은 먼지와 녹으로 얼룩진다
sl*=1.-near*step(.5,tone)*max(smoothstep(.12,.19,abs(fu-.2)),smoothstep(1.15,1.3,abs(vR.y)));
diffuseColor.rgb=mix(diffuseColor.rgb*stone,vec3(.25,.255,.255)*(.86+.28*n*(1.-aw))*(.9+.2*mott),sl);
// 레일 둘레 쇳가루로 붉은 자갈
diffuseColor.rgb*=mix(vec3(1.),vec3(1.12,.84,.64),(1.-.6*sl)*(1.-smoothstep(.12,.55,abs(abs(vR.y)-.7175))));
float rw=max(fwidth(vR.y),.035),rl=clamp((.07-abs(abs(vR.y)-${GAUGE})+rw)/(2.*rw),0.,1.)*min(1.,.07/rw);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.36,.28,.22),rl);}
else if(vR.y>9.05&&vR.y<9.4){
// 레일: 옆면은 녹슨 복부 위에 머리 아래 그늘과 먼지 앉은 밑동, 윗면은 바퀴가 닦은 좁은 띠만 은회색
float wide=fwidth(vR.y)*10.;
if(vR.y<9.22){float h=(vR.y-9.1)*10.;
diffuseColor.rgb=mix(vec3(.105,.062,.041),vec3(.135,.088,.062),smoothstep(.7-wide,.78+wide,h))*(1.-.62*smoothstep(.5-wide,.6,h)*(1.-smoothstep(.68,.74+wide,h))*(1.-smoothstep(.3,.9,wide)));
diffuseColor.rgb=mix(vec3(.15,.118,.09),diffuseColor.rgb,smoothstep(.06,.2+wide,h));
}else{float u=abs((vR.y-9.3)*20.);diffuseColor.rgb=mix(vec3(.43,.435,.44),vec3(.135,.088,.062),smoothstep(.52-wide,.72+wide,u));}
}
else if(vR.y>999.) finishShed(diffuseColor.rgb,totalEmissiveRadiance);
else if(vR.y>500.) finishPlatform(diffuseColor.rgb,totalEmissiveRadiance);
else if(vR.y>12. || vR.y< -16.) finishHall(diffuseColor.rgb,totalEmissiveRadiance);
else if(vR.y>9.4 || vR.y< -5.2) finishRail(diffuseColor.rgb,totalEmissiveRadiance);
if(vHp.x<-560.&&vHp.x>-700.&&vHp.z>1070.&&vHp.z<1572.&&vHp.y<38.75)deckLight(vHp,vNy,step(600.,vR.y)*step(vR.y,700.),diffuseColor.rgb,totalEmissiveRadiance);`);
  };
  mat.customProgramCacheKey = () => 'railways-v17';
  const mgeo = mastGeo(THREE), mmat = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .15, roughness: .65, side: THREE.DoubleSide });
  const lmat = new THREE.LineBasicMaterial({ color: 0x2c2f33 });
  let sleeperView, mastView;
  const smat = new THREE.MeshStandardMaterial({ color: new THREE.Color().setRGB(...C_SL), roughness: .95, metalness: 0 });
  // 첫 생성 때 렌더 중 셰이더 컴파일 끊김이 없게 세 재질을 미리 병렬 컴파일 (작은 임시 메시, 장면에는 넣지 않음)
  { const wh = window.__game?.zeroHitch?.warmHidden, tg = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, -9999, 0, .1, -9999, 0, 0, -9999, .1], 3)); tg.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); tg.setAttribute('color', new THREE.Float32BufferAttribute([1, 1, 1, 1, 1, 1, 1, 1, 1], 3));
    if (wh) { const o = new THREE.Group(); o.add(Object.assign(new THREE.Mesh(tg, mat), { receiveShadow: true }), thinLine(new THREE.LineSegments(tg, lmat), .02), new THREE.InstancedMesh(tg, mmat, 1)); wh(o); } }
  const follow = () => {
    const p = window.__game?.st?.pos;
    if (p && !dead) api.update(p.x, p.z);
  };
  const timer = setInterval(follow, 500);
  let pending=1;
  fetch(new URL('data/railways.json', document.baseURI)).then(r => r.json()).then(j => {
    if (dead) return;
    D = j; key = ''; follow(); kick();
  }, () => {}).finally(()=>pending--);
  // 서울 밖 전국: public/korea/rw_{gx}_{gz}.json (16 km 타일, scripts/build-korea-railways.mjs), 목록은 D.k. 높이 없이 상태와 고가 여유 높이 c만 있다
  // 서울: public/rail/s_{gx}_{gz}.json (4 km 타일, 안은 1 km 칸 t,m,p), 목록은 D.s. 받은 칸은 SD에 모은다
  const KT = new Map(), ST = new Set(), SD = { t: {}, m: {}, p: {}, h: {} };
  const near = (L, S, px, pz) => {
    const o = []; if (!L) return o;
    for (let i = 0; i < L.length; i += 2) { const gx = L[i], gz = L[i + 1], cx = Math.max(gx * S, Math.min(px, gx * S + S)), cz = Math.max(gz * S, Math.min(pz, gz * S + S)); if ((cx - px) ** 2 + (cz - pz) ** 2 < R * R) o.push(gx + '_' + gz); }
    return o;
  };
  let activeRail;
  const northRail = () => window.__game?.streamer?.korea?.north;
  // A raised platform can overlap a ballast shoulder. Sample natural
  // ground at the centre there, keeping the rail below the lip.
  const northSide = (x, z, y) => northRail()?.railPlatform?.(x, z) == null ? gnd(x, z, y) : y;
  const ktiles = (px, pz) => {
    const kp = northRail(), tiles = near(D.k, 16000, px, pz);
    if (kp) for (const key of near(kp.railTiles, 16000, px, pz)) tiles.push('kp:' + key);
    return tiles;
  };
  const nearYongsan = (x, z) => (x + 1154) ** 2 + (z - 4049) ** 2 < (R + 200) ** 2;
  let wangsimni = [], yongsan = [];
  const tracksOf = (px, pz) => {
    const out = [], gx0 = Math.floor((px - R - 200) / 1000), gx1 = Math.floor((px + R) / 1000), gz0 = Math.floor((pz - R - 200) / 1000), gz1 = Math.floor((pz + R) / 1000);
    for (let gx = gx0; gx <= gx1; gx++) for (let gz = gz0; gz <= gz1; gz++) for (const [cls, a] of SD.t[gx + ',' + gz] || []) {
      const p = tileApproach(cls, decodeTrack(a));
      if (p.length > 1 && (p[0][0] - px) ** 2 + (p[0][1] - pz) ** 2 < (R + 200) ** 2) out.push([cls, p]);
    }
    if (Math.hypot(px - 5346, pz - 568) < R + 150) out.push(...wangsimni);
    if (nearYongsan(px, pz)) out.push(...yongsan);
    // OSM 405672584. Short missing joint north of Hangang B, estimated grade.
    if (Math.hypot(px+1857,pz-4719)<R+200) out.push([0,tileApproach(0,[[-1853.3,4714.7,16.5,0],[-1860.8,4723.8,15.2,0]])]);
    for (const k of ktiles(px, pz)) for (const [cls, a] of KT.get(k)?.t || []) {
      const p = nearbyTrack(a, px, pz, R);
      if (p) {
        const q = tileApproach(cls,p);
        if (q.length > 1) {
          q.kr = 1;
          if (k.startsWith('kp:')) {
            if (cls === 1) q.kpTram = true;
            if (cls === 0) q.kpTrack = a;
          }
          out.push([cls,q]);
        }
      }
    }
    return out;
  };
  // [BLDG-A] V75 drawn track and pier spots for the shot spawn clearance (src/lazy-entry.js): every drawn segment's points (5 m apart near,
  //   10 m far) in 20 m cells, and the piers [x, z] (Seoul and regional, bridged station gaps too); rebuilt with the mesh
  // [BLDG-A] V80 sG: ground track segments [ax, az, bx, bz] (states 0 and 2) by 20 m cell; gridVer counts rebuilds
  let trainGrid = new Map(), tG = new Map(), pierL = [], sG = new Map(), gridVer = 0, slabL = [];
  const tCell = (G, x, z, v) => { const k = Math.floor(x / 20) + ',' + Math.floor(z / 20); (G.get(k) || G.set(k, []).get(k)).push(v); };
  // [BLDG-A] V77 track points are [x, z, rail y, bridge 0 or 1]; br: only bridge points
  const gridNear = (G, x, z, r, br = 0) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const s of G.get((Math.floor(x / 20) + i) + ',' + (Math.floor(z / 20) + j)) || []) if ((!br || s[3]) && (s[0] - x) ** 2 + (s[1] - z) ** 2 < r * r) return s; return null; };
  const kG = new Map(), kNear = (x, z, r) => { let b = null, bd = r * r; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const s of kG.get((Math.floor(x / 20) + i) + ',' + (Math.floor(z / 20) + j)) || []) { const d = (s[0] - x) ** 2 + (s[1] - z) ** 2; if (d < bd) { bd = d; b = s; } } return b; };
  const gnd = (x, z, y) => { const h = heightAt(x, z); return Number.isFinite(h) ? h : y; };
  let galwol, bankShadow;
  // Distance to the Gyeongbu corridor, including the station at its south end.
  const yardDistance = (x, z) => (x + 602) ** 2 + Math.max(2130 - z, z - 3290, 0) ** 2;
  const clear = () => {
    if (bankShadow) {
      bankShadow.removeFromParent();
      bankShadow.geometry.dispose();
      bankShadow.material.dispose();
      bankShadow = null;
    }
    for (const o of [mesh, wires]) { o?.removeFromParent(); o?.geometry.dispose(); }
    mastView?.dispose(); mastView = null;
    if (masts && masts.geometry !== mgeo) masts.geometry.dispose();
    sleeperView?.dispose(); sleeperView = null;
    sleepers?.geometry.dispose();
    masts?.removeFromParent(); masts?.dispose(); sleepers?.removeFromParent(); sleepers?.dispose(); mesh = masts = wires = sleepers = null;
  };
  // 한 번에 다 만들면 프레임이 끊기므로 생성기로 만들고 update가 프레임마다 3 ms씩 돌린다. 다 만들면 옛 메시와 바꾼다
  const signs = houseSigns(THREE, scene), parked = createParkedTrains(THREE, scene);
  let gen = null, sliceT = 0, dirty = 0, lp = null, raf = 0, api = null;
  // [BLDG-A] 서울 밖 열차(trains.js, 번들 밖): 지방 일반 선로가 처음 생길 때 불러 오고, 다시 만들 때마다 그린 높이 그대로의 선로를 넘긴다
  let TR = null, trP = null, nBridged = 0, bridgedPts = [];
  // 생성 중이거나 새 타일이 오면 프레임당 한 번만 다음 조각을 만든다.
  const pump = () => { raf = 0; if (!lp || !D) return; api.update(lp[0], lp[1]); if (gen || dirty) kick(); };
  const kick = () => { if (!dead && !raf) raf = nextTurn(pump); };
  // 지방 철도 터널(structs/rail-bores): 같은 메시에 그리고, 열차가 다닐 선을 넘긴다
  const bores = createRailBores({ url: new URL('data/rail-tunnels.bin', document.baseURI), heightAt, onReady: () => { dirty = 1; kick(); } });
  // 지방 선로의 둑(structs/rail-bank): 지형이 울퉁불퉁한 곳도 철도다운 경사로 지나가게 흙을 쌓는다
  const banks = createRailBanks({ url: new URL('data/rail-crossings.bin', document.baseURI), onReady: () => { dirty = 1; kick(); }, collider: () => window.__game?.streamer?.collider });
  // 가까운 3 x 3 청크의 찻길 수. 울타리와 건널목은 찻길을 보고 놓으므로, 찻길이 나중에 도착해 자리가 잡히면 한 번 더 만든다
  let fenced = false, builtSig = 0, lastSig = 0;
  const roadSig = (px, pz) => {
    const q = window.__game?.streamer?.roadsOfChunk; let n = 0; if (!q) return 0;
    const cx = Math.floor(px / 500), cz = Math.floor(pz / 500);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) n = n * 31 + (q(cx + i, cz + j)?.length || 0) | 0;
    return n;
  };
  function* buildGen(px, pz) {
    // 첫 조각을 만들기 전 도착한 타일은 아래 tracksOf에 이미 반영된다.
    dirty = 0; fenced = false; builtSig = lastSig = roadSig(px, pz);
    let northTracks;
    // The ride renderer supplies its own contact wire. Keep separate
    // trackside equipment on parallel lines and on other levels.
    const streamer=window.__game?.streamer;
    const reserve=streamer?.rail, elevated=[];
    const newProbes = [], newTrk = [], newPlat = [], newCross = [], newTrams = [], newSigns = []; kG.clear();
    // Han bridges are drawn by the river renderer and clipped from
    // railway tiles. Index both sources without duplicating any decks.
    const running=new Map();
    function indexRail(a,b,bridge) {
      const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
      if(!len) return;
      const segment=[a[0],a[1],a[2],dx,dz,b[2]-a[2],len,bridge];
      const steps=Math.ceil(len/10);
      let prev;
      for(let i=0;i<steps;i++) {
        const key=Math.floor((a[0]+dx*i/steps)/20)+','+Math.floor((a[1]+dz*i/steps)/20);
        if(key!==prev) (running.get(key) || running.set(key,[]).get(key)).push(segment);
        prev=key;
      }
    }
    for(const lines of Object.values(scene.userData?.hanRail || {}))
      for(const line of lines) for(let j=1;j<line.length;j++) indexRail(line[j-1],line[j],true);
    const nTG = new Map(), nPier = [], nSG = new Map(), nSlab = [];
    let island;
    const P = [], N = [], C = [], A = [], I = [], W = [];
    // [BLDG-A] V72 sleeper instances [x, y, z, yaw] (regional, near the player)
    const SL = [], slR = low ? SLEEPER_R_LOW : SLEEPER_R;
    // 면 법선은 그 자리에서(computeVertexNormals 없이), 색은 0~255 정수(Uint8 정규화)
    const quad = (a, b, c, d, col, r0 = [0, 9], r1 = r0, r2 = r1, r3 = r0) => {
      // 펼침(...) 없이 값을 하나씩 넣는다(같은 값, 펼침이 이 생성기 시간의 절반이었다)
      const o = P.length / 3; P.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], d[0], d[1], d[2]);
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      const cr = col[0] * 255, cg = col[1] * 255, cb = col[2] * 255;
      for (let k = 0; k < 4; k++) { N.push(nx, ny, nz); C.push(cr, cg, cb); } A.push(r0[0], r0[1], r1[0], r1[1], r2[0], r2[1], r3[0], r3[1]); I.push(o, o + 1, o + 2, o, o + 2, o + 3);
    };
    // [BLDG-A] V72 an upright box (centre x, z, from y0 to y1, half sizes hw across and hd along (ux, uz)): 4 sides and top
    const boxAt = (x, z, y0, y1, hw, hd, ux, uz, col) => {
      const c = (s1, s2, y) => [x + uz * hw * s1 + ux * hd * s2, y, z - ux * hw * s1 + uz * hd * s2];
      quad(c(-1, -1, y0), c(1, -1, y0), c(1, -1, y1), c(-1, -1, y1), col); quad(c(1, 1, y0), c(-1, 1, y0), c(-1, 1, y1), c(1, 1, y1), col);
      quad(c(-1, 1, y0), c(-1, -1, y0), c(-1, -1, y1), c(-1, 1, y1), col); quad(c(1, -1, y0), c(1, 1, y0), c(1, 1, y1), c(1, -1, y1), col);
      quad(c(-1, -1, y1), c(1, -1, y1), c(1, 1, y1), c(-1, 1, y1), col);
    };
    // a level crossing post facing along the track (ux, uz): banded post 3.2 m, crossbuck (two crossed boards), twin lamps, raised boom
    const crossingPost = (x, z, y, ux, uz) => {
      for (let k = 0; k < 6; k++) boxAt(x, z, y + k * .5, y + k * .5 + .5, .07, .07, ux, uz, k & 1 ? C_STRIPE : C_POST);
      boxAt(x, z, y + 3, y + 3.2, .07, .07, ux, uz, C_POST);
      // crossbuck: two boards 1.2 x 0.2 m crossed at 2.75 m, in the plane across the track
      for (const t of [1, -1]) {
        const cx = uz, cz = -ux, h = .42, w = .07, q = (s1, s2) => [x + cx * (s1 * h) + ux * .1, y + 2.75 + s1 * h * t + s2 * w, z + cz * (s1 * h) + uz * .1];
        quad(q(-1, -1), q(1, -1), q(1, 1), q(-1, 1), C_POST);
      }
      // twin lamps 0.25 m either side at 2.2 m, facing along the track
      for (const t of [-1, 1]) boxAt(x + uz * .25 * t + ux * .1, z - ux * .25 * t + uz * .1, y + 2.05, y + 2.35, .11, .06, ux, uz, C_LAMP);
      // the boom (red and white, turning down across the road when a train comes) and the flashing lamps: level-crossings.js via trains.js
    };
    // 서울 지상 선로 바깥쪽 울타리와 방음벽(추정: 목록이 없어 120 m 칸 위치로 종류를 정한다). 찻길, 건물, 승강장, 건널목 자리는 비운다.
    // 바깥으로 40 m 안에 다른 선로가 없는 쪽에만 서므로 구내에서는 맨 바깥 한 줄이다.
    const FO = 3.9, plats = [];
    // Asked for every 2 m of fence: one point that is used again and plain index reads, so that a flight along a line leaves nothing for the collector.
    const tp = { x: 0, z: 0 };
    const taken = (x, z) => {
      for (const f of plats) if (x > f[0] && x < f[1] && z > f[2] && z < f[3]) return true;
      tp.x = x; tp.z = z;
      if (streamer?.collider?.hits?.(tp, .5)) return true;
      if (streamer?.roadWaysAround) for (const w of streamer.roadWaysAround(x, z, 14)) for (let i = 1, P = w.pts; i < P.length; i++) {
        const ax = P[i - 1][0], az = P[i - 1][1], dx = P[i][0] - ax, dz = P[i][1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
        if (Math.hypot(ax + dx * t - x, az + dz * t - z) < w.w / 2 + .6) return true;
      }
      return false;
    };
    const noisy = (x, z) => { const n = Math.sin(Math.floor(x / 120) * 91.7 + Math.floor(z / 120) * 47.3) * 43758.5453; return n - Math.floor(n) < .35; };
    const lineside = (a, b, sd, nx, nz, near, S, i) => {
      fenced = true;
      for (let k = Math.max(0, i - 1); k <= Math.min(S.length - 1, i + 2); k++) if (S[k][3] != 0) return;
      let wall = noisy((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); if (!near && !wall) return;
      // 건널목 앞뒤 60 m는 시야를 막지 않게 낮은 그물 울타리
      for (const q of wall ? crossAt : []) if ((q[0] - a[0]) ** 2 + (q[1] - a[1]) ** 2 < 3600) { wall = false; break; }
      if (!near && !wall) return;
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      // 자료가 끊긴 선로 끝에서 토막 울타리가 서지 않게 앞뒤 20 m도 본다
      for (const k of [0, -4, 4]) { const s = S[i + k]; if (s && beds.lateral(s[0], s[1], s[5], (b[0] - a[0]) / L, (b[1] - a[1]) / L, 40).some(o => o * sd > .4)) return; }
      const at = s => [s[0] + nx * FO * sd, s[1] + nz * FO * sd], [ax, az] = at(a), [bx, bz] = at(b);
      if (taken((ax + bx) / 2, (az + bz) / 2) || taken(ax, az) || taken(bx, bz)) return;
      const ga = gnd(ax, az, a[2]), gb = gnd(bx, bz, b[2]); if (Math.abs(ga - a[2]) > 2.5 || Math.abs(gb - b[2]) > 2.5) return;
      const v = (y, e = 0) => [[ax + nx * e, ga + y, az + nz * e], [bx + nx * e, gb + y, bz + nz * e]], face = (y0, y1, e, col, r0, r1) => { const [p, q] = v(y0, e), [t, u] = v(y1, e); quad(p, q, u, t, col, r0 && [a[4], r0], r0 && [b[4], r0], r1 && [b[4], r1], r1 && [a[4], r1]); };
      const cap = (y, w, col) => { const [p, q] = v(y, -w), [t, u] = v(y, w); quad(p, q, u, t, col); };
      if (wall) {
        // 콘크리트 기초 0.7 m + 방음판 3 m(아래 금속, 위 투명, VIADUCT_FINISH)
        for (const e of near ? [-.16, .16] : [.16 * sd]) face(-.4, .7, e, C_KERB, -6.5, -5.4);
        if (near) cap(.7, .16, C_KERB);
        face(.7, 3.7, 0, C_WALL, -15.95, -12.95); if (near) cap(3.7, .06, C_COL);
      } else {
        for (const e of [-.1, .1]) face(-.3, .22, e, C_KERB); cap(.22, .1, C_KERB);
        face(.22, 1.95, 0, C_FENCE, 6.3, 8.03);
      }
    };
    // 서울 건널목(OSM 선로가 찻길을 지상에서 건너는 3 ~ 24 m 구간): 네 모서리의 경보기, 세운 차단봉, 관리원 초소. 차단기는 움직이지 않는다. 모양과 자리는 추정.
    // 건널목 앞뒤 14 m를 1.25 m 간격으로 다시 나누고, 실제 찻길과 보도 겉면이 있는 점만 건널목(상태 2)으로, 그 밖 8 m는 노반이 완만히 내려온다.
    // s[8] = 1 찻길, 2 보도, s[9] = 노반 윗면 높이(점 높이 기준)
    const crossingRun = S => {
      const top = window.__game?.surfaceAt; if (!top || !S.some(s => s[3] == 2)) return S;
      const out = [];
      for (let i = 0; i < S.length; i++) {
        const a = S[i], b = S[i + 1]; if (!b) { out.push(a); break; }
        const hit = [a, b].some(q => crossAt.some(c => (c[0] - q[0]) ** 2 + (c[1] - q[1]) ** 2 < 196)) && a[3] != 1 && b[3] != 1 && a[3] != 3 && b[3] != 3;
        const n = hit ? Math.max(1, Math.round((b[4] - a[4]) / 1.25)) : 1;
        for (let k = 0; k < n; k++) {
          const f = k / n, q = a.map((v, j) => v + (b[j] - v) * f); q[3] = a[3];
          if (hit) { q[2] = gnd(q[0], q[1], q[2]); const v = top(q[0], q[1], q[2] + 1.2) - q[2]; q[10] = v > .03 && v < 1.2 ? v : 0; }
          out.push(q);
        }
      }
      if (!out.some(q => q[10])) return S;
      let low = 9; for (const q of out) if (q[10]) low = Math.min(low, q[10]);
      for (let i = 0; i < out.length; i++) if (out[i][10] !== undefined) {
        const q = out[i], v = q[10]; q[3] = v ? 2 : 0; if (!v) continue;
        let t = 0, n = 0; for (let k = -2; k <= 2; k++) { const w = out[i + k]?.[10]; if (w) { t += w; n++; } }
        q[8] = v > low + .08 ? 2 : 1; q[9] = Math.max(v, t / n) - .07;
      }
      for (let i = 0; i < out.length; i++) if (out[i][3] == 0) {
        let d = 8, e = 0; for (let k = -12; k <= 12; k++) { const w = out[i + k]; if (w?.[9] !== undefined && w[3] == 2 && Math.abs(w[4] - out[i][4]) < d) { d = Math.abs(w[4] - out[i][4]); e = w[2] + w[9] - out[i][2]; } }
        if (d < 8) { const f = d / 8, m = f * f * (3 - 2 * f); out[i][9] = e + (.3 - e) * m; }
      }
      return out;
    };
    const seoulCrossings = (S, gapsAt) => {
      for (let i = 0; i < S.length; i++) if (S[i][3] == 2) {
        let j = i; while (j + 1 < S.length && S[j + 1][3] == 2) j++;
        // 경보기는 보도를 뺀 찻길 양 끝에서 물러난 자리에
        let i0 = i, j0 = j; while (i0 < j0 && S[i0][8] === 2) i0++; while (j0 > i0 && S[j0][8] === 2) j0--;
        const A = S[i0], B = S[j0], run = B[4] - A[4];
        if (i && j + 1 < S.length && run <= 24) for (const [e, o, k] of [[A, S[i0 - 1], i0], [B, S[j0 + 1], j0]]) {
          const L = Math.hypot(o[0] - e[0], o[1] - e[1]) || 1, ux = (o[0] - e[0]) / L, uz = (o[1] - e[1]) / L, fw = k === i0 ? -1 : 1, g = gapsAt(k);
          for (const sd of [-1, 1]) {
            if (g[sd < 0 ? 0 : 1]) continue;
            // sd: 선로 진행 방향의 n 쪽. (ux, uz)는 찻길 밖
            const nx = uz * fw * sd, nz = -ux * fw * sd; let x = 0, z = 0, ok = false;
            for (const d of [2, 3.5, 5, 6.5]) { x = e[0] + ux * d + nx * 3; z = e[1] + uz * d + nz * 3; if (!taken(x, z)) { ok = true; break; } }
            if (!ok) continue;
            warner(x, z, gnd(x, z, e[2]), ux, uz, nx, nz, Math.max(3, Math.min(6.5, run / 2 + 2)));
            if (e === A && sd > 0) { const hx = x + ux * 2.6 + nx * .5, hz = z + uz * 2.6 + nz * .5; if (!taken(hx, hz) && !streamer?.collider?.hits?.({ x: hx, z: hz }, 1.5)) hut(hx, hz, gnd(hx, hz, e[2]), ux, uz, nx, nz); }
          }
        }
        i = j;
      }
    };
    // 경보기: (ux, uz) 찻길 밖 선로 방향, (nx, nz) 선로 바깥(차가 오는 쪽)
    const warner = (x, z, y, ux, uz, nx, nz, len) => {
      const at = (u, n, h) => [x + ux * u + nx * n, y + h, z + uz * u + nz * n];
      for (let k = 0; k < 8; k++) boxAt(x, z, y + k * .45 - (k ? 0 : .3), y + k * .45 + .45, .06, .06, ux, uz, k & 1 ? C_STRIPE : C_HAZ);
      boxAt(x, z, y - .3, y + .16, .28, .28, ux, uz, C_CON2);
      // X 표지(차가 오는 쪽을 봄), 검은 배경판과 경보등 둘, 스피커
      for (const t of [1, -1]) for (const [w, n, c] of [[.12, .09, C_STRIPE], [.09, .10, C_HAZ]]) { const h = .5, q = (a, b) => at(a * h - b * w * t * .7, n, 3.1 + a * h * t * .75 + b * w); quad(q(-1, -1), q(1, -1), q(1, 1), q(-1, 1), c); }
      quad(at(-.42, .09, 2.12), at(.42, .09, 2.12), at(.42, .09, 2.5), at(-.42, .09, 2.5), C_STRIPE);
      for (const u of [-.24, .24]) { const c = at(u, .13, 2.31), R = [0, 1, 2, 3, 4, 5].map(k => { const w = k * Math.PI / 3; return [c[0] + ux * .13 * Math.cos(w), c[1] + .13 * Math.sin(w), c[2] + uz * .13 * Math.cos(w)]; }); quad(R[0], R[1], R[2], R[3], C_LAMP); quad(R[0], R[3], R[4], R[5], C_LAMP); quad(at(u - .15, .1, 2.43), at(u + .15, .1, 2.43), at(u + .15, .32, 2.45), at(u - .15, .32, 2.45), C_STRIPE); }
      // 차단기 몸통과 세운 차단봉(찻길 쪽으로 10도 기울어짐)
      const bx = x + nx * .5, bz = z + nz * .5, st = Math.max(4, Math.round(len / .6));
      boxAt(bx, bz, y - .2, y + 1.05, .2, .24, ux, uz, C_HAZ);
      for (let k = -2; k < st; k++) { const f = t => [-.17 * (len * t), 1 + len * t * .985], p = f(k / st), q = f((k + 1) / st), w = k < 0 ? .09 : .045; boom(bx, bz, y, ux, uz, nx, nz, p, q, w, k < 0 ? C_COL : k & 1 ? C_STRIPE : C_HAZ); }
    };
    const boom = (x, z, y, ux, uz, nx, nz, p, q, w, col) => {
      const at = (u, h, a, b) => [x + ux * (u + a) + nx * (.24 + b), y + h, z + uz * (u + a) + nz * (.24 + b)];
      for (const [a0, b0, a1, b1] of [[-w, -w, w, -w], [w, -w, w, w], [w, w, -w, w], [-w, w, -w, -w]]) quad(at(p[0], p[1], a0, b0), at(p[0], p[1], a1, b1), at(q[0], q[1], a1, b1), at(q[0], q[1], a0, b0), col);
    };
    // 관리원 초소 1.8 x 1.8 m: 허리벽, 유리 띠, 지붕
    const hut = (x, z, y, ux, uz, nx, nz) => {
      boxAt(x, z, y - .4, y + 1, .9, .9, ux, uz, C_CON); boxAt(x, z, y + 1, y + 2.1, .86, .86, ux, uz, C_GLS);
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) boxAt(x + ux * .86 * a + nx * .86 * b, z + uz * .86 * a + nz * .86 * b, y + 1, y + 2.1, .06, .06, ux, uz, C_CON);
      boxAt(x, z, y + 2.1, y + 2.4, 1.08, 1.08, ux, uz, C_ROOF);
    };
    const TK = tracksOf(px, pz), BR = bridgeStationGaps(TK); nBridged = BR.length; bridgedPts = BR.map(b => b[1]);
    const lanes = laneIndex(), beds = laneIndex(true), crossAt = [], PL = TK.concat(BR);
    // Keep the visible radius independent of the wider unload radius.
    const yard = galwol?.kit && yardDistance(px, pz) < R * R ? galwol.kit : null;
    let raised = false;
    // Apply the road survey before distance-dependent subdivision so
    // both LODs share bridge heights and joins at tile boundaries.
    for (const [, p] of PL) {
      if (performance.now() - sliceT > 3) yield;
      for(const q of p)if(q[3]!==3){
        const floor=streetFloors[Math.round(q[0]*10)*4000000+Math.round(q[1]*10)];
        if(floor){
          q[2]=Math.max(q[2],floor/10-(p.kr?gnd(q[0],q[1],0):0));
          q[3]=1;
        }
      }
      lanes.add(p); if (!p.kr) { beds.add(p); for (const q of p) if (q[3] === 2 && (q[0] - px) ** 2 + (q[1] - pz) ** 2 < 1.2e6) crossAt.push(q); }
    }
    const krPieces = PL.filter(([cls, p]) => cls === 0 && p.kr && !p.kpTrack).map(([, p]) => p);
    bores.begin(px, pz, R, krPieces);
    // 지상 승강장 옆 선로는 승강장 높이 그대로 둔다
    const krEdges = krPieces.length ? ktiles(px, pz).flatMap(k => (KT.get(k)?.p || []).filter(r => !r[4]).flatMap(({ 0: f }) => f.length < 6 ? [] : Array.from({ length: f.length / 2 }, (_, i) => [f[2 * i], f[2 * i + 1], f[(2 * i + 2) % f.length], f[(2 * i + 3) % f.length]].map(v => v / 10)))).filter(e => Math.hypot(e[0] - px, e[1] - pz) < R + 600) : [];
    for (const _ of banks.begin(px, pz, R, krPieces, (x, z) => gnd(x, z, 0), krEdges, bores.held)) if (performance.now() - sliceT > 3) yield;
    // 고가 승강장 다각형: 그 자리 방호벽을 빼고, 역 구간 바깥벽을 세우는 데 쓴다
    const decks = [], placed = [], halls = seoulRange(px, pz) ? [{ f: [-690, 1214, -599, 1214, -599, 1388, -690, 1388], x0: -690, x1: -599, z0: 1214, z1: 1388, y: 36 }] : []; // 서울역 본관 아래
    for (let gx = Math.floor((px - R) / 1000); gx <= Math.floor((px + R) / 1000); gx++) for (let gz = Math.floor((pz - R) / 1000); gz <= Math.floor((pz + R) / 1000); gz++) for (const a of SD.p[gx + ',' + gz] || []) {
      const f = a[0].map(v => v / 10), xs = f.filter((_, i) => !(i & 1)), zs = f.filter((_, i) => i & 1);
      plats.push([Math.min(...xs) - 2, Math.max(...xs) + 2, Math.min(...zs) - 2, Math.max(...zs) + 2]); if (!a[5]) continue;
      decks.push([f, Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]);
    }
    const levels = stationLevels(ktiles(px, pz).flatMap(k => (KT.get(k)?.p || []).filter(r => r[4] && Math.hypot(r[0][0] / 10 - px, r[0][1] / 10 - pz) < R + 600)), gnd);
    // 서울 밖 고가 승강장(scripts/bake-regional-platforms.mjs)도 같은 자리에서 방호벽을 비운다
    for (const k of ktiles(px, pz)) for (const r of KT.get(k)?.p || []) if (r[4]) {
      const f = r[0].map(v => v / 10), xs = f.filter((_, i) => !(i & 1)), zs = f.filter((_, i) => i & 1); decks.push([f, Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]);
    }
    const onDeck = (x, z) => decks.some(([f, x0, x1, z0, z1]) => {
      if (x < x0 || x > x1 || z < z0 || z > z1) return false;
      let c = false; for (let i = 0, j = f.length - 2; i < f.length; j = i, i += 2) if ((f[i + 1] > z) !== (f[j + 1] > z) && x < (f[j] - f[i]) * (z - f[i + 1]) / (f[j + 1] - f[i + 1]) + f[i]) c = !c;
      return c;
    });
    const nearDeck = (x, z) => decks.some(d => x > d[1] - 12 && x < d[2] + 12 && z > d[3] - 12 && z < d[4] + 12);
    const pierOk = (x, z, y, r) => pierSite(streamer, x, z, y, r), pierFloor = (x, z) => gnd(x, z, 0);
    const ways = streamer?.roadWaysAround && ((x, z) => [...streamer.roadWaysAround(x, z, 30)]), pierFree = (x, z, y, r) => !streamer?.rail?.metro?.hits(x, z, y - 60, 61, r, true);
    const bedSpans = [], deckSpans = []; // 이어도 되는 노반과 상판 칸
    const railWork = []; // 레일은 역사 그늘 자리를 안 뒤에 놓는다
    for (const [cls, p] of PL) {
      if (performance.now() - sliceT > 3) yield;
      if (performance.now() - sliceT > 3) yield;
      // 가까운 조각(저사양 220 m, 일반 500 m 안)만 5 m 간격,레일 입체,노반 비탈. 먼 조각은 10 m 간격, 레일은 노반 셰이더 줄로
      const anchor = p.lodCenter || p[0], d0 = Math.hypot(anchor[0] - px, anchor[1] - pz), near = d0 < (low ? 220 : 500), step = near ? STEP : 10, slope = d0 < (low ? 450 : 1000);
      // 다시 나눈 점: [x, z, y, 상태, 거리]
      let S = [], dist = 0;
      for (let i = 0; i < p.length; i++) {
        if (i) {
          const a = p[i - 1], b = p[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / step));
          for (let k = 1; k <= n; k++) {
            const f = k / n, x = a[0] + (b[0] - a[0]) * f, z = a[1] + (b[1] - a[1]) * f, yi = a[2] + (b[2] - a[2]) * f, br = a[3] == 1 || b[3] == 1;
            S.push([x, z, p.kr ? gnd(x, z, 0) : br ? yi : gnd(x, z, yi), br ? 1 : f < .5 ? a[3] : b[3], dist + L * f, yi]);
          }
          dist += L;
        } else S.push([p[0][0], p[0][1], p[0][3] == 1 && !p.kr ? p[0][2] : gnd(p[0][0], p[0][1], p[0][2]), p[0][3], 0, p[0][2]]);
      }
      if (p.kr) {
        // 서울 밖: 지상은 땅 높이를 앞뒤 3점 평균으로 다듬고, 고가는 양 끝 지상 높이 직선과 땅 + c 중 높은 쪽
        const g = S.map(s => s[2]), sideY = p.kpTrack ? northSide : gnd;
        for (let i = 0; i < S.length; i++) if (S[i][3] != 1) { let t = 0, n = 0; for (let j = Math.max(0, i - 3); j <= Math.min(S.length - 1, i + 3); j++) if (S[j][3] != 1) { t += g[j]; n++; } S[i][2] = t / n; }
        // [BLDG-A] V72 raised bed: a ground point's base is KR_LIFT over the highest ground at the centre and 2.3 m either side
        //   (the smoothed centre alone left the bed sunk where the ground rises beside the track, e.g. station yards)
        for (let i = 0; i < S.length; i++) {
          const s = S[i]; if (s[3] == 1) continue;
          const a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L;
          const gl = sideY(s[0] - nx * 2.3, s[1] - nz * 2.3, s[2]), gr = sideY(s[0] + nx * 2.3, s[1] + nz * 2.3, s[2]);
          s[6] = gl; s[7] = gr; s[2] = Math.max(s[2], g[i], gl, gr) + KR_LIFT;
        }
        if (cls === 0 && !p.kpTrack) banks.lift(S, p, (x, z) => gnd(x, z, 0));
        for (let i = 0; i < S.length; i++) if (S[i][3] == 1) {
          let j = i; while (j + 1 < S.length && S[j + 1][3] == 1) j++;
          const ya = i ? S[i - 1][2] : Math.max(g[i], banks.end(p, 0) || -1e9), yb = j + 1 < S.length ? S[j + 1][2] : Math.max(g[j], banks.end(p, 1) || -1e9), d0 = S[i][4], d1 = S[j][4] || d0 + 1;
          for (let k = i; k <= j; k++) S[k][2] = Math.max(ya + (yb - ya) * (S[k][4] - d0) / (d1 - d0 || 1), g[k] + S[k][5], seaRailLevel(S[k][0], S[k][1]));
          levelRun(S, i, j, levels);
          i = j;
        }
        if (cls === 0 && !p.kpTrack) { bores.grade(S, p); if (near) banks.solid(S); }
        if (p.kpTram) {
          // Embedded street tracks run near asphalt grade. Share these
          // final samples with the tram wheels and overhead contact wire.
          for (let i=0;i<S.length;i++) if (S[i][3]!==1) S[i][2]=g[i]-.31;
          northRail()?.tramGrade?.(S,px,pz,low?220:500,window.__game?.streamer?.collider);
          newTrams.push(S);
        }
        p.kpTrack?.crossing?.(S,newCross,px,pz);
        for (const s of S) { const kk = Math.floor(s[0] / 20) + ',' + Math.floor(s[1] / 20); (kG.get(kk) || kG.set(kk, []).get(kk)).push(s); }
        if (p.kpTrack) (northTracks ||= []).push([p.kpTrack, S]);
        else if (cls === 0) { bores.piece(S); newTrk.push(airportRun(S).map(s => [s[0], s[1], s[2]])); }
      }
      if (yard && !p.kr && cls === 0 && p[0][0] > -665 && p[0][0] < -556 &&
          p[0][1] > 1930 && p[0][1] < 3460) {
        if (yard.grade(S)) raised = true;
      }
      // 서울 건널목: 찻길 겉면이 땅보다 높으므로 레일과 판을 찻길 겉면에 맞춘다(찻길이 늦게 오면 아래 roadSig가 다시 만들게 한다)
      if (!p.kr && near && cls === 0) S = crossingRun(S);
      const runs = !p.kpTrack && !p.kpTram;
      if (runs) railWork.push([p.kr, S, near]);
      if (p[0][3] != 1) newProbes.push([p[0][0], p[0][1], gnd(p[0][0], p[0][1], 0)]);
      let gap = null, gapAt = -1, lastPier = -99;
      const gaps = i => {
        if (gapAt === i && gap) return gap;
        const a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        gapAt = i; gap = sideGaps(lanes, S[i][0], S[i][1], S[i][2], (b[0] - a[0]) / L, (b[1] - a[1]) / L); gap.push((b[1] - a[1]) / L, -(b[0] - a[0]) / L); return gap;
      };
      // 서울 지상: 양옆 이웃 선로까지 거리 [왼쪽, 오른쪽](14 m 안에 없으면 0)
      let bedPrev = null, bedAt = -1;
      const bedGaps = i => {
        if (bedAt === i) return bedPrev;
        const a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        let l = 0, r = 0; for (const o of beds.lateral(S[i][0], S[i][1], S[i][5], (b[0] - a[0]) / L, (b[1] - a[1]) / L, 14)) { if (o < -.4) l = -o; else if (o > .4 && !r) r = o; }
        bedAt = i; return bedPrev = [l, r];
      };
      const joinable = !p.kr && near; // 울타리 자리 검사가 있는 조각은 더 자주 쉰다
      const linked = [-9, -9], span = (list, k, i, v0) => { const v1 = P.length / 3; if (v1 > v0) { list.push([v0, v1, linked[k] === i - 1 ? 1 : 0]); linked[k] = i; } };
      for (let i = 0; i + 1 < S.length; i++) {
        // 긴 조각(서울 밖은 최대 3 km)도 32 칸마다 시간을 보고 넘치면 다음 프레임으로
        if (!(i & (joinable ? 1 : 15)) && performance.now() - sliceT > 3) yield;
        const a = S[i], b = S[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1, nx = dz / L, nz = -dx / L;
        if (a[3] != 3 && b[3] != 3 && a[3] != 1 && b[3] != 1) { const sg = [a[0], a[1], b[0], b[1]]; for (let gx = Math.floor(Math.min(a[0], b[0]) / 20); gx <= Math.floor(Math.max(a[0], b[0]) / 20); gx++) for (let gz = Math.floor(Math.min(a[1], b[1]) / 20); gz <= Math.floor(Math.max(a[1], b[1]) / 20); gz++) tCell(nSG, gx * 20 + 1, gz * 20 + 1, sg); }
        if (a[3] != 3 && b[3] != 3) {
          const n = Math.max(1, Math.ceil(L / 2.5));
          indexRail(a,b,a[3]===1 || b[3]===1);
          for (let k = 0; k < n; k++) {
            const f = k / n, point = [a[0] + dx * f, a[1] + dz * f, a[2] + (b[2] - a[2]) * f, a[3] == 1 || b[3] == 1 ? 1 : 0];
            tCell(nTG, point[0], point[1], point);
          }
        }
        if (a[3] == 3 || b[3] == 3) continue; // 차량기지,역 구내처럼 여러 선로가 한 차도를 함께 건너는 곳: 실제론 지하,고가차도라 차도 위엔 그리지 않음
        // 서울 선로는 마디마다 앞뒤 방향의 가운데로 벌려 굽은 곳의 노반과 레일이 벌어지지 않게 한다
        const [ax, az] = p.kr ? [nx, nz] : jointNormal(S, i), [bx, bz] = p.kr ? [nx, nz] : jointNormal(S, i + 1);
        const O = (s, o, dy) => s === b ? [s[0] + bx * o, s[2] + dy, s[1] + bz * o] : [s[0] + ax * o, s[2] + dy, s[1] + az * o];
        const stony = (s, o) => Math.abs(gnd(s[0] + nx * o, s[1] + nz * o, s[2]) - s[2]) < .5 && [.35, .5, .65].every(f => window.__game?.coverAt?.(s[0] + nx * o * f, s[1] + nz * o * f) === 33);
        const detail=p.kpTram && a[8]!==undefined ? a[8]||b[8] : near || p.kpTrack && (a[8]||b[8]);
        const paved=p.kpTram ? (a[8]===2||b[8]===2) && a[3]!==1 && b[3]!==1 :
          p.kpTrack && a[8]===2 && b[8]===2;
        const road = a[3] == 2 && b[3] == 2, br = a[3] == 1 || b[3] == 1, top = road ? p.kr ? .05 : -.07 : .3;
        // 서울 건널목: 노반과 레일이 찻길 높이까지 이어져 내려간다
        const ta = p.kr ? top : a[9] ?? (a[3] == 2 ? -.07 : top), tb = p.kr ? top : b[9] ?? (b[3] == 2 ? -.07 : top), joinA = !p.kr && !br && slope ? bedGaps(i) : null, joinB = joinA && bedGaps(i + 1);
        const bed0 = P.length / 3;
        if (!road && !paved) {
          // 자갈 노반: 윗면(침목 무늬) + 양쪽 비탈
          // [BLDG-A] V72 regional segment with real sleepers along all of it: no painted sleeper pattern (aR.y 9 is outside the shader band)
          const ry = p.kr && detail && (a[0] - px) ** 2 + (a[1] - pz) ** 2 < slR * slR && (b[0] - px) ** 2 + (b[1] - pz) ** 2 < slR * slR ? 9 : 0;
          quad(O(a, -CL - .1, ta), O(a, CL + .1, ta), O(b, CL + .1, tb), O(b, -CL - .1, tb), C_BAL, [a[4], ry || -CL - .1], [a[4], ry || CL + .1], [b[4], ry || CL + .1], [b[4], ry || -CL - .1]);
          if (!br && (a.high || b.high)) for (const sd of [-1, 1]) banks.side({ quad, conc }, O, a, b, sd, top, (a[0] - px) ** 2 + (a[1] - pz) ** 2 < 9e4);
          else if (slope || p.kpTrack && detail) for (const sd of [-1, 1]) {
            // [BLDG-A] V72 regional ground track: each slope reaches 0.1 m under that side's ground (stored with the raised base)
            const lo = br ? 0 : p.kr && a[6] !== undefined ? Math.min(-.6, (sd < 0 ? a[6] : a[7]) - a[2] - .1) : -.6;
            const ga = joinA?.[sd < 0 ? 0 : 1], gb = joinB?.[sd < 0 ? 0 : 1];
            if (joinA) {
              // 이웃 선로가 6.4 m 안이거나 그 사이 땅이 차량기지 자갈(지표 33)이면 노반을 가운데까지 자갈로 메우고(두 선로 높이의 평균), 아니면 비탈
              if (ga && gb && ga < 2.8 && gb < 2.8) continue;
              const edge = (s, g, t) => { if (!g || g > 6.4 && !stony(s, g * sd)) return O(s, 2.3 * sd, Math.min(-.6, t - .1)); const o = Math.max(CL + .1, g / 2 + .1) * sd, q = O(s, g * sd, 0); return O(s, o, t - .05 + Math.max(-.4, Math.min(.4, (gnd(q[0], q[2], s[2]) - s[2]) / 2))); };
              const u = O(a, (CL + .1) * sd, ta), v = O(b, (CL + .1) * sd, tb), eu = edge(a, ga, ta), ev = edge(b, gb, tb), w = 1.4;
              const off = (q, s) => sd * Math.max(w + .1, Math.min(4.9, Math.hypot(q[0] - s[0], q[2] - s[1])));
              const ru = [a[4], sd * w], rv = [b[4], sd * w], su = [a[4], off(eu, a)], sv = [b[4], off(ev, b)];
              if (sd < 0) quad(eu, u, v, ev, C_BAL, su, ru, rv, sv); else quad(u, eu, ev, v, C_BAL, ru, su, sv, rv);
              continue;
            }
            if (sd < 0) quad(O(a, -2.3, lo), O(a, -CL - .1, top), O(b, -CL - .1, top), O(b, -2.3, lo), C_BAL);
            else quad(O(a, CL + .1, top), O(a, 2.3, lo), O(b, 2.3, lo), O(b, CL + .1, top), C_BAL);
          }
        }
        span(bedSpans, 0, i, bed0);
        // 레일 2줄: 윗면 + 양 옆면
        const rt = top + .17, rb = top, da = ta - top, db = tb - top;
        // the 17 cm sides of a rail are less than half a pixel from 300 m on
        const flank = p.kr || (a[0] - px) ** 2 + (a[1] - pz) ** 2 < FLANK * FLANK;
        if (!runs && (detail || road)) for (const g of [-GAUGE, GAUGE]) {
          quad(O(a, g - .035, rt + da), O(a, g + .035, rt + da), O(b, g + .035, rt + db), O(b, g - .035, rt + db), C_RAILT, TOP_L, TOP_R, TOP_R, TOP_L);
          if (flank) quad(O(a, g - .035, rb + da), O(a, g - .035, rt + da), O(b, g - .035, rt + db), O(b, g - .035, rb + db), C_RAIL, SIDE_B, SIDE_T, SIDE_T, SIDE_B);
          if (flank) quad(O(a, g + .035, rt + da), O(a, g + .035, rb + da), O(b, g + .035, rb + db), O(b, g + .035, rt + db), C_RAIL, SIDE_T, SIDE_B, SIDE_B, SIDE_T);
          // [BLDG-A] V72 regional rail foot (0.14 m wide) on the sleeper tops
          if (paved) {
            // Grooved channel and a concrete sill which meets bare
            // terrain where the pavement ends midway across the track.
            quad(O(a,g-.09,rt-.014),O(a,g+.09,rt-.014),O(b,g+.09,rt-.014),O(b,g-.09,rt-.014),C_DECK);
            quad(O(a,g-.19,rt-.028),O(a,g+.19,rt-.028),O(b,g+.19,rt-.028),O(b,g-.19,rt-.028),C_CON);
            for(const d of [-.19,.19])quad(O(a,g+d,rt-.028),O(a,g+d,0),O(b,g+d,0),O(b,g+d,rt-.028),C_CON);
          } else if (p.kr && !road) quad(O(a, g - .07, top + .05), O(a, g + .07, top + .05), O(b, g + .07, top + .05), O(b, g - .07, top + .05), C_RAIL);
        }
        // [BLDG-A] V72 regional sleepers: every SLEEPER_P m of track length within slR m of the player (bridges too, not crossings)
        if (p.kr && !road && !paved && detail && SL.length < SLEEPER_MAX * 4 && Math.hypot(a[0] - px, a[1] - pz) < slR + 10) {
          const yaw = Math.atan2(dx, dz);
          // stop 2.5 m short of a level crossing road point (the deck and boom area)
          const t0 = a[3] == 2 ? a[4] + 2.5 : a[4], t1 = b[3] == 2 ? b[4] - 2.5 : b[4];
          for (let t = Math.ceil(t0 / SLEEPER_P) * SLEEPER_P; t < t1 && SL.length < SLEEPER_MAX * 4; t += SLEEPER_P) {
            const f = (t - a[4]) / ((b[4] - a[4]) || 1), x = a[0] + dx * f, z = a[1] + dz * f;
            if ((x - px) ** 2 + (z - pz) ** 2 < slR * slR) SL.push(x, a[2] + (b[2] - a[2]) * f + top - .03, z, yaw);
          }
        }
        if (!p.kr && road && near) {
          // 서울 건널목 판: 레일 사이와 양옆 고무판, 레일 옆 홈은 비워 두고, 바깥은 찻길로 내려가는 얕은 비탈
          const ya = ta + .155, yb = tb + .155, lip = s => (s[9] === undefined ? 0 : s[10]) - .02;
          for (const [u, v] of [[-GAUGE + .1, GAUGE - .1], [-1.75, -GAUGE - .05], [GAUGE + .05, 1.75]]) quad(O(a, u, ya), O(a, v, ya), O(b, v, yb), O(b, u, yb), C_PANEL);
          const ga = bedGaps(i), gb = bedGaps(i + 1);
          for (const k of [0, 1]) {
            const sd = k ? 1 : -1, e = (g, y, s) => g && g < 6.4 ? [Math.max(1.75, g / 2) * sd, y] : [2.4 * sd, lip(s)], [ea, za] = e(ga[k], ya, a), [eb, zb] = e(gb[k], yb, b), o = 1.75 * sd;
            if (sd < 0) quad(O(a, ea, za), O(a, o, ya), O(b, o, yb), O(b, eb, zb), C_DECK); else quad(O(a, o, ya), O(a, ea, za), O(b, eb, zb), O(b, o, yb), C_DECK);
          }
        }
        if (joinA && !road && slope) for (const sd of [-1, 1]) if (!joinA[sd < 0 ? 0 : 1] && !joinB[sd < 0 ? 0 : 1]) lineside(a, b, sd, nx, nz, near, S, i);
        // [BLDG-A] V72 regional level crossing: a dark deck 3.6 m wide over the road between and beside the rails
        if (p.kr && road) quad(O(a, -1.8, .07), O(a, 1.8, .07), O(b, 1.8, .07), O(b, -1.8, .07), C_DECK);
        // The Galwol tracks sit on one retaining wall. Individual
        // decks can put piers in the streets before the roads arrive.
        if (br && !a.retained && !b.retained) {
          if(reserve?.metro)elevated.push([a[0],a[1],a[2]-1.8,b[0],b[1],b[2]-1.8,2.7]);
          const ga = gaps(i), gb = gaps(i + 1), mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
          const stop = decks.length > 0 && nearDeck(mx, mz), side = [-1, 1].map(k => stop && onDeck(mx + nx * 3 * k, mz + nz * 3 * k));
          // 역 구간: 선로 어느 쪽이든 승강장이 붙어 있으면 바깥쪽은 방호벽 위 가림벽
          const deck0 = P.length / 3;
          deckSpan(quad, a, b, ga, gb, near, side, stop && (side[0] || side[1]));
          span(deckSpans, 1, i, deck0);
          const solo = !!p.approach;
          for (const f of solo ? a[4] - lastPier >= 25 && approachPier(a[0], a[1]) ? [0] : [] : seaRailLevel(a[0], a[1]) > 9 ? [] : pierMarks(a, b)) {
            const x = a[0] + dx * f, z = a[1] + dz * f, y = a[2] + (b[2] - a[2]) * f;
            const feet = setPier(quad, { x, z, y, ux: dx / L, uz: dz / L, slope: (b[2] - a[2]) / L, lanes, near, ok: pierOk, floor: pierFloor, placed, onDeck, solo, ways, free: pierFree });
            if (feet?.length) lastPier = a[4];
            for (const [fx, fz, g, r] of feet || []) {
              if(reserve?.metro)elevated.push([fx,fz,g-.5,fx,fz,g-.5,r,0]);
              nPier.push([fx, fz]);
            }
          }
        }
        // 전차선(땅,상판 위 5.45 m, 레일 윗면 위 약 5 m), 조가선(6.6 m). 전주 팔 높이와 같음, 처짐은 생략
        if (!p.kpTram && !scene.userData?.conductorRail?.(a[0],a[1]) &&
            !reserve?.blocked((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2+5.45,1.15,.1)) W.push(a[0], a[2] + 5.45, a[1], b[0], b[2] + 5.45, b[1], a[0], a[2] + 6.6, a[1], b[0], b[2] + 6.6, b[1]);
        // 가까운 곳은 조가선에서 전차선을 매단 행어(10 m마다, 실제보다 성김)
        if (near && !p.kr && Math.floor(a[4] / 10) !== Math.floor(b[4] / 10) && W[W.length - 1] === b[1]) W.push(a[0], a[2] + 5.45, a[1], a[0], a[2] + 6.6, a[1]);
      }
      if (!p.kr && cls === 0 && near) seoulCrossings(S, bedGaps);
      // [BLDG-A] V72 regional level crossing posts: where the track enters or leaves a road run (state 2), 2 m back along the track
      //   from the run end and 3.2 m to each side: a white post with black bands, a crossbuck, twin lamps, a raised red and white boom
      //   [BLDG-A] each whole road run (both ends in this piece) also goes to newCross for level-crossings.js: road points every 2.5 m
      //   along the track and the posts with their boom length (half the run plus 1.5 m, 3 to 7 m)
      if (p.kr && near) for (let i = 0, cr = null; i + 1 < S.length; i++) {
        const r0 = S[i][3] == 2, r1 = S[i + 1][3] == 2; if (r0 === r1) continue;
        const [e, o] = r1 ? [S[i + 1], S[i]] : [S[i], S[i + 1]], L = Math.hypot(e[0] - o[0], e[1] - o[1]) || 1, ux = (o[0] - e[0]) / L, uz = (o[1] - e[1]) / L;
        const y = gnd(e[0], e[1], e[2]), posts = [];
        for (const sd of [-1, 1]) { const x = e[0] + ux * 2 + uz * 3.2 * sd, z = e[1] + uz * 2 - ux * 3.2 * sd; crossingPost(x, z, y, ux, uz); posts.push([x, y, z, ux, uz]); }
        if (r1) cr = { e, posts };
        else if (cr) {
          const a0 = cr.e, run = Math.hypot(e[0] - a0[0], e[1] - a0[1]), n = Math.max(1, Math.ceil(run / 2.5)), len = Math.max(3, Math.min(7, run / 2 + 1.5)), pts = [];
          for (let k = 0; k <= n; k++) { const f = k / n, x = a0[0] + (e[0] - a0[0]) * f, z = a0[1] + (e[1] - a0[1]) * f; pts.push([x, gnd(x, z, y), z]); }
          newCross.push({ p: pts, posts: cr.posts.concat(posts).map(q => [...q, len]), x: (a0[0] + e[0]) / 2, z: (a0[1] + e[1]) / 2 });
          cr = null;
        }
      }
    }
    // 긴 터널 한가운데서는 가까운 선로가 없어도 터널은 있다
    newTrk.push(...bores.lay(px, pz, R));
    for (const _ of bores.draw({ quad, conc }, px, pz, R, low)) if (performance.now() - sliceT > 3) yield;
    // 승강장: 윗면(콘크리트), 선로 쪽 변 안쪽 0.6 m 노란 안전선, 옆벽(땅 0.3 m 아래까지, 고가는 3.4 m 아래까지), OSM 지붕 있으면 지붕과 기둥
    const gx0p = Math.floor((px - R) / 1000), gx1p = Math.floor((px + R) / 1000), gz0p = Math.floor((pz - R) / 1000), gz1p = Math.floor((pz + R) / 1000);
    for (let gx = gx0p; gx <= gx1p; gx++) for (let gz = gz0p; gz <= gz1p; gz++) for (const a of SD.p[gx + ',' + gz] || []) { if (performance.now() - sliceT > 3) yield; platform(...a, true); }
    function platformAt(key) {
      const [x, z] = key.split(',').map(Number), gx = Math.floor(x / 10000), gz = Math.floor(z / 10000);
      for (let i = gx - 1; i <= gx + 1; i++) for (let j = gz - 1; j <= gz + 1; j++) for (const q of SD.p[i + ',' + j] || []) if (q[0][0] === x && q[0][1] === z) return q[0];
      return null;
    }
    function platform(pp, tri, y10, em, cov, elev, seoul) {
      const paint = seoul && pp[0] === -5919 && pp[1] === 30049 ? yard?.namyeong : null;
      if (paint) y10 = paint.y * 10;
      const n = pp.length / 2, X = i => pp[i * 2] / 10, Z = i => pp[i * 2 + 1] / 10, main = MAIN_LINE.has(pp[0] + ',' + pp[1]), Y = (elev && platformFloors[pp[0]+","+pp[1]] || y10) / 10 - (main ? .6 : 0), bands = PLATFORM_ROOFS.get(pp[0] + ',' + pp[1]), roof = cov || elev && seoul || !!bands;
      if ((X(0) - px) ** 2 + (Z(0) - pz) ** 2 > R * R) return;
      // [BLDG-A] V83 the drawn slab for slabAt: outline, platform top and the roof top when covered
      { const f = pp.map(v => v / 10), xs = f.filter((_, i) => !(i & 1)), zs = f.filter((_, i) => i & 1); nSlab.push({ f, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs), y: Y, roof: roof ? Y + 3.85 : 0, main, bands, em }); }
      if (paint) island = nSlab.at(-1);
      // 자료의 삼각형은 도는 방향이 뒤집힌 것도 있어(양면 재질이라 법선이 거꾸로 되어 윗면이 검게 보였다) 위를 보게 맞춘다
      let long = 0, fx = 1, fz = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n, dx = X(j) - X(i), dz = Z(j) - Z(i), L = Math.hypot(dx, dz); if (L > long) { long = L; fx = dx / L; fz = dz / L; } }
      const tri3 = (ia, ib, ic, y, col, ny = 1) => {
        if (((Z(ib) - Z(ia)) * (X(ic) - X(ia)) - (X(ib) - X(ia)) * (Z(ic) - Z(ia))) * ny < 0) [ib, ic] = [ic, ib];
        const o = P.length / 3; for (const i of [ia, ib, ic]) { P.push(X(i), y, Z(i)); N.push(0, ny, 0); C.push(col[0] * 255, col[1] * 255, col[2] * 255); const dx = X(i) - X(0), dz = Z(i) - Z(0); if (ny > 0) A.push(dx * fx + dz * fz, (roof ? 650 : 550) + dz * fx - dx * fz); else A.push(0, 9); } I.push(o, o + 1, o + 2); };
      for (let t = 0; t < tri.length; t += 3) tri3(tri[t], tri[t + 1], tri[t + 2], Y, main ? C_LOW : C_PLAT);
      let turn = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; turn += X(i) * Z(j) - X(j) * Z(i); }
      const out = turn > 0 ? 1 : -1; // which side of an edge is outside
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, ax = X(i), az = Z(i), bx = X(j), bz = Z(j), L = Math.hypot(bx - ax, bz - az) || 1, ix = -(bz - az) / L, iz = (bx - ax) / L;
        const lo = elev ? Y - 3.4 : Math.min(gnd(ax, az, Y - 1.6), gnd(bx, bz, Y - 1.6)) - .3;
        // away from the track a platform on sloping ground ends in a tall wall: weathered concrete in the sun, and a panel fence on top
        const back = !elev && em[i] !== '1' && Y - lo > 2.6;
        quad([ax, Y, az], [bx, Y, bz], [bx, lo, bz], [ax, lo, az], back ? C_BACK : C_CON2, conc(0, 0), conc(L, 0), conc(L, Y - lo), conc(0, Y - lo));
        if (back && L > 6) {
          // the panel fence: louvred metal, a clear sheet and a post every 2 m (VIADUCT_FINISH). Coping and ribs of the wall below it (estimated)
          quad([ax, Y + 2, az], [bx, Y + 2, bz], [bx, Y, bz], [ax, Y, az], C_SCREEN, [0, -13.95], [L, -13.95], [L, -15.95], [0, -15.95]);
          if ((ax + bx - 2 * px) ** 2 + (az + bz - 2 * pz) ** 2 < 4 * (L / 2 + (low ? 120 : 250)) ** 2) {
            const at = (d, o, y) => [ax + (bx - ax) * d / L - ix * o * out, y, az + (bz - az) * d / L - iz * o * out];
            quad(at(0, .14, Y + .1), at(L, .14, Y + .1), at(L, .14, Y - .22), at(0, .14, Y - .22), C_CON2, conc(0, 0), conc(L, 0), conc(L, .32), conc(0, .32));
            quad(at(0, 0, Y + .1), at(L, 0, Y + .1), at(L, .14, Y + .1), at(0, .14, Y + .1), C_CON2);
            const ribs = Math.max(1, Math.round(L / 4));
            for (let k = 0; k <= ribs; k++) {
              const d = Math.max(.2, Math.min(L - .2, L * k / ribs)), h = Y - .22 - lo;
              quad(at(d - .18, .12, Y - .22), at(d + .18, .12, Y - .22), at(d + .18, .12, lo), at(d - .18, .12, lo), C_BACK, conc(-d, 0), conc(-d - .36, 0), conc(-d - .36, h), conc(-d, h));
              for (const e of [-.18, .18]) quad(at(d + e, 0, Y - .22), at(d + e, .12, Y - .22), at(d + e, .12, lo), at(d + e, 0, lo), C_CON2);
            }
          }
        }
        if (em[i] == '1') {
          // the yellow studded tiles: at the screen doors, along the edge, or .75 m back from it on a low platform where trains pass at speed
          const [e, w] = main ? [.75, .6] : seoul ? [.5, .3] : [.1, .6], code = roof ? 690 : 590, S = (d, end, y) => end ? [bx + ix * d, Y + y, bz + iz * d] : [ax + ix * d, Y + y, az + iz * d];
          if (main) {
            // the stone near the edge is walked dark, fading into the floor. The slab pattern runs on: same numbers as the floor's triangles
            const at = p => { const dx = p[0] - X(0), dz = p[2] - Z(0); return [dx * fx + dz * fz, 650 + dz * fx - dx * fz]; }, o = P.length / 3;
            // It ends two centimetres under the yellow tiles, so no floor shows beside them at a slant and nothing can hide them
            for (const [d, end, k] of [[0, 0, .66], [0, 1, .66], [e + .02, 1, .75], [e + .02, 0, .75], [e + w - .02, 0, .8], [e + w - .02, 1, .8], [3.2, 1, 1], [3.2, 0, 1]]) { const p = S(d, end, .006); P.push(...p); N.push(0, 1, 0); C.push(C_LOW[0] * 255 * k, C_LOW[1] * 255 * k, C_LOW[2] * 255 * k); A.push(...at(p)); }
            for (const [a, b, c, d] of [[0, 1, 2, 3], [4, 5, 6, 7]]) if (out > 0) I.push(o + a, o + c, o + b, o + a, o + d, o + c); else I.push(o + a, o + b, o + c, o + a, o + c, o + d);
          }
          quad(S(e, 0, .015), S(e, 1, .015), S(e + w, 1, .015), S(e + w, 0, .015), C_YEL, [0, code], [L, code], [L, code + w], [0, code + w]);
        }
      }
      // 고가 승강장 밑면
      if (elev) for (let t = 0; t < tri.length; t += 3) tri3(tri[t], tri[t + 1], tri[t + 2], Y - 3.4, [.105, .108, .106], -1);
      // 두 승강장을 한 지붕으로 덮는 역. 짝이 아직 안 실렸으면 승강장마다 따로 덮는다
      const span = SPAN_ROOFS.get(pp[0] + ',' + pp[1]), pair = span && platformAt(span.other);
      const boards = paint && [];
      const dz = paint ? Math.max(0, island.z0 - pz, pz - island.z1) : Z(0) - pz;
      platformKit(quad, { n, X, Z, em, Y, near: (X(0) - px) ** 2 + dz * dz < (low ? 300 : 500) ** 2, roof, bands, psd: seoul && !main, walls: elev, spanned: !!pair, style: paint, boards });
      if (boards?.length) newSigns.push({ ...paint.sign, hanging: true, y: Y + 2.56, spots: boards });
      if (pair && (span.first === pp[0] + ',' + pp[1] || (pair[0] / 10 - px) ** 2 + (pair[1] / 10 - pz) ** 2 > R * R)) spanRoof(quad, { a: pp.map(v => v / 10), b: pair.map(v => v / 10), Y, near: (X(0) - px) ** 2 + (Z(0) - pz) ** 2 < (low ? 300 : 500) ** 2, ...span });
      if (main && X(0) > -700 && X(0) < -560 && Z(0) < 1700) platformStairs(quad, z => {
        const cut = [];
        for (let i = 0; i < n; i++) { const j = (i + 1) % n; if ((Z(i) > z) !== (Z(j) > z)) cut.push(X(i) + (X(j) - X(i)) * (z - Z(i)) / (Z(j) - Z(i))); }
        return cut.length > 1 ? [Math.min(...cut), Math.max(...cut)] : null;
      }, Y, z => !low && (X(0) - px) ** 2 + (z - pz) ** 2 < 150 ** 2);
    }
    // 선로 위 역 건물(선상역사, scripts/build-rail-station-houses.mjs): 청크에서 숨긴 건물을 선로 위 바닥판(밑 = 선로 + 7.8 m, 추정)부터 지붕까지 띄우고 기둥으로 받친다.
    // 밑면(아래를 보는 면, 되비춤 셰이더), 옆벽은 아래 띠 콘크리트 + 유리 띠 + 위 난간, 지붕. 같은 메시라 그리기 호출은 늘지 않는다
    for (let gx = gx0p; gx <= gx1p; gx++) for (let gz = gz0p; gz <= gz1p; gz++) for (const a of SD.h[gx + ',' + gz] || []) if (!southHall(a[0])) house(...a);
    if (seoulRange(px, pz)) for (const a of SD.h['-1,1'] || []) if (southHall(a[0])) house(...a);
    // The ceiling below the main hall, just under the beams of its model, with the same trays and tubes as in the south hall (estimated).
    // Along the east side it slopes down below the stairs of the entrance hall to a wall behind the last track.
    if (seoulRange(px, pz)) {
      const x0 = -612, x1 = -602.6, z0 = 1214, z1 = 1388, y0 = 38.3, y1 = 34.8, at = (x, z) => [x + 690, z - 1214 - 512];
      quad([-690, y0, z0], [x0, y0, z0], [x0, y0, z1], [-690, y0, z1], C_CON2, at(-690, z0), at(x0, z0), at(x0, z1), at(-690, z1));
      quad([x0, y0, z0], [x1, y1, z0], [x1, y1, z1], [x0, y0, z1], C_CON2, at(x0, z0), at(x1, z0), at(x1, z1), at(x0, z1));
      quad([x1, 28.6, z0], [x1, 28.6, z1], [x1, y1, z1], [x1, y1, z0], C_CON2, [0, -11.9], [174, -11.9], [174, -5.3], [0, -5.3]);
      for (const z of [z0, z1]) quad([x0, y0, z], [x1, y1, z], [x1, y0, z], [x0, y0, z], C_CON2);
    }
    function house(pp, tri, d10, t10, cols, g10) {
      const n = pp.length / 2, X = i => pp[i * 2] / 10, Z = i => pp[i * 2 + 1] / 10, Yd = d10 / 10, Yt = t10 / 10;
      const hall = southHall(pp), close = (X(0) - px) ** 2 + (Z(0) - pz) ** 2 < R * R;
      if (!hall && !close) return;
      if (hall) hallRoof(quad, Yt, close);
      if (close) { const f = pp.map(v => v / 10), xs = f.filter((_, i) => !(i & 1)), zs = f.filter((_, i) => i & 1); halls.push({ f, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs), y: Yd - .1 }); }
      const id = pp[0] + ',' + pp[1], dressed = HALL[id], detail = (X(0) - px) ** 2 + (Z(0) - pz) ** 2 < (low ? 350 : 700) ** 2;
      if (ROOF.has(id)) {
        platformRoof(quad, { colour: HOUSE_ROOFS[id], n, X, Z, rail: Yd - 7.8, near: detail, ground: (x, z) => gnd(x, z, g10 / 10), clear: (x, z) => !gridNear(nTG, x, z, 1.9) && pierSite(streamer, x, z, Yd, .4) });
        return;
      }
      if (dressed?.length) newSigns.push({ ko: dressed[0] + '역', en: dressed[1] + ' Station', y: Yt + .5, spots: signSpots(n, X, Z, dressed.slice(2)) });
      // Align the soffit to the longest wall. One basis per footprint
      // keeps the panel grid continuous through all the roof triangles.
      let ux = 1, uz = 0, longest = 0;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, dx = X(j) - X(i), dz = Z(j) - Z(i), len2 = dx * dx + dz * dz;
        if (len2 > longest) { ux = dx; uz = dz; longest = len2; }
      }
      const span = Math.sqrt(longest) || 1;
      ux /= span; uz /= span;
      const tri3 = (ia, ib, ic, y, ny, col) => {
        const o = P.length / 3;
        for (const i of [ia, ib, ic]) {
          const x = X(i), z = Z(i), dx = x - X(0), dz = z - Z(0);
          P.push(x, y, z); N.push(0, ny, 0); C.push(col[0] * 255, col[1] * 255, col[2] * 255);
          if (ny < 0) A.push(dx * ux + dz * uz, dz * ux - dx * uz - 512);
          else A.push(0, 9);
        }
        I.push(o, o + 1, o + 2);
      };
      for (let t = 0; t < tri.length; t += 3) { tri3(tri[t], tri[t + 2], tri[t + 1], Yd, -1, C_CON2); tri3(tri[t], tri[t + 1], tri[t + 2], Yt, 1, TOP[id] || C_ROOF); }
      // Write wall and pier faces directly into the rail batch. No corner
      // arrays per face. In aR.y the track bed uses |y| < 5 and plain
      // faces use 9. Pier bases start at 15.7, stone at 32, panes at 64.
      function wall(x, z, ex, ez, y0, y1, color, u0, u1, v0, v1) {
        const o = P.length / 3, h = y1 - y0, nx = (z - ez) * h, nz = (ex - x) * h;
        const len = Math.hypot(nx, nz) || 1;
        const r = color[0] * 255, g = color[1] * 255, b = color[2] * 255;
        P.push(x,y0,z, ex,y0,ez, ex,y1,ez, x,y1,z);
        for (let k = 0; k < 4; k++) { N.push(nx / len, 0, nz / len); C.push(r, g, b); }
        A.push(u0,v0, u1,v0, u1,v1, u0,v1);
        I.push(o, o + 1, o + 2, o, o + 2, o + 3);
      }
      const b1 = Math.min(Yd + 1.2, Yt), b2 = Math.max(b1, Yt - .9);
      const levels = Math.max(1, Math.round((b2 - b1) / 4));
      // Keep adjacent returns in phase and make the window pattern stable
      // across tile reloads, independent of the player or the LOD radius.
      let bay = Math.abs(pp[0] + pp[1]) % 72;
      const bays = [];
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, x = X(i), z = Z(i), ex = X(j), ez = Z(j);
        const dx = ex - x, dz = ez - z, len = Math.hypot(dx, dz);
        const panes = Math.max(1, Math.round(len / 1.55));
        wall(x, z, ex, ez, Yd, b1, C_CON, 0, len, 32, 32 + b1 - Yd);
        wall(x, z, ex, ez, b1, b2, C_GLS, bay, bay + panes, 64, 64 + levels);
        wall(x, z, ex, ez, b2, Yt, C_CON, 0, len, 32, 32 + Yt - b2);
        bays.push([bay, panes]);
        bay += panes;
        if (hall && close && len) {
          const pt = (t, y, out = .15) => [x + (dx * t + dz * out) / len, y, z + (dz * t - dx * out) / len];
          const bays = Math.ceil(len / 4);
          for (let k = 0; k < bays; k++) {
            const t = len * k / bays;
            quad(pt(t, b1), pt(t + .22, b1), pt(t + .22, b2), pt(t, b2), C_CON);
          }
          // gutter under the roof edge, a drip strip over the glass, downpipes every sixteen metres
          const bar = (t0, t1, y0, y1, o, c) => { quad(pt(t0, y0, o), pt(t1, y0, o), pt(t1, y1, o), pt(t0, y1, o), c); quad(pt(t0, y1, 0), pt(t1, y1, 0), pt(t1, y1, o), pt(t0, y1, o), c); quad(pt(t0, y0, 0), pt(t1, y0, 0), pt(t1, y0, o), pt(t0, y0, o), c); };
          bar(0, len, Yt - .24, Yt - .02, .3, C_PIPE); bar(0, len, b1 - .07, b1, .2, C_PIPE); bar(0, len, Yd, Yd + .09, .16, C_PIPE);
          for (let k = 4; k < bays; k += 4) { const t = len * k / bays + .11; bar(t - .07, t + .07, Yd + .1, Yt - .2, .3, C_PIPE); }
          quad(pt(0, b2 - 1.3, .24), pt(len, b2 - 1.3, .24), pt(len, b2 - 1.1, .24), pt(0, b2 - 1.1, .24), C_CON2);
        }
      }
      if (dressed) dressHall(quad, { id, n, X, Z, Yd, Yt, b1, b2, ux, uz, bays, near: detail });
      const g0 = g10 / 10;
      for (let k = 0; k < cols.length; k += close ? 2 : 16) {
        const x = cols[k] / 10, z = cols[k + 1] / 10, y0 = gnd(x, z, g0) - .3;
        if(!pierSite(streamer,x,z,Yd,.65) || hall && onStair(x,z))continue;
        const v = 15.7 + Math.max(0, Math.min(16, Yd - y0));
        const l = x - .45, r = x + .45, a = z - .45, b = z + .45;
        wall(l, a, r, a, y0, Yd, C_CON2, 0, .9, 15.7, v);
        wall(r, a, r, b, y0, Yd, C_CON2, 0, .9, 15.7, v);
        wall(r, b, l, b, y0, Yd, C_CON2, 0, .9, 15.7, v);
        wall(l, b, l, a, y0, Yd, C_CON2, 0, .9, 15.7, v);
      }
    }
    // 서울 밖 승강장: 높이 = 가까운 선로 + 1.6 m
    for (const k of ktiles(px, pz)) for (const [pp, tri, em, cov, up, est] of KT.get(k)?.p || []) {
      if ((pp[0] / 10 - px) ** 2 + (pp[1] / 10 - pz) ** 2 > R * R) continue;
      let s = null;
      // 추정 승강장은 끝이 아니라 가운데 선로에 높이를 맞춘다: 비탈진 선로에서 양 끝의 어긋남이 반으로 준다
      if (est) { let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (let i = 0; i < pp.length; i += 2) { x0 = Math.min(x0, pp[i]); x1 = Math.max(x1, pp[i]); z0 = Math.min(z0, pp[i + 1]); z1 = Math.max(z1, pp[i + 1]); } s = kNear((x0 + x1) / 20, (z0 + z1) / 20, 20); }
      for (let i = 0; i < pp.length && !s; i += 2) s = kNear(pp[i] / 10, pp[i + 1] / 10, 6);
      if (s) platform(pp, tri, Math.round((s[2] + 1.6) * 10), em, cov, up || 0);
      // [BLDG-A] 열차가 서는 자리: 승강장 가운데, 긴 축(단위 벡터), 길이, 윗면 높이, 테두리(0.1 m) [cx, cz, ux, uz, len, y, pp]
      if (s) {
        const n = pp.length >> 1; let cx = 0, cz = 0; for (let i = 0; i < n; i++) { cx += pp[2 * i] / 10; cz += pp[2 * i + 1] / 10; } cx /= n; cz /= n;
        let sxx = 0, sxz = 0, szz = 0; for (let i = 0; i < n; i++) { const dx = pp[2 * i] / 10 - cx, dz = pp[2 * i + 1] / 10 - cz; sxx += dx * dx; sxz += dx * dz; szz += dz * dz; }
        const th = .5 * Math.atan2(2 * sxz, sxx - szz), ux = Math.cos(th), uz = Math.sin(th);
        let t0 = Infinity, t1 = -Infinity; for (let i = 0; i < n; i++) { const t = (pp[2 * i] / 10 - cx) * ux + (pp[2 * i + 1] / 10 - cz) * uz; t0 = Math.min(t0, t); t1 = Math.max(t1, t); }
        newPlat.push([cx + ux * (t0 + t1) / 2, cz + uz * (t0 + t1) / 2, ux, uz, t1 - t0, s[2] + 1.6, pp]);
      }
    }
    // 차량기지 검수고와 창동 구내(depot-sheds.js)
    yield* depots({ quad, box: boxAt, gnd, px, pz, R, tick: () => performance.now() - sliceT > 3 });
    // 레일 2줄: 윗면 + 양 옆면. 곧은 구간은 한 조각으로 잇는다(rail-runs.js)
    const hallAt = s => { let k = 0; for (const h of halls) { k++; if (s[0] >= h.x0 && s[0] <= h.x1 && s[1] >= h.z0 && s[1] <= h.z1 && insideRing(h.f, s[0], s[1])) return k; } return 0; };
    for (const [kr, S, near] of railWork) {
      if (performance.now() - sliceT > 3) yield;
      const isRoad = i => S[i][3] == 2 && S[i + 1][3] == 2;
      const key = i => {
        const a = S[i], road = isRoad(i); if (a[3] == 3 || S[i + 1][3] == 3 || !near && !road) return 0;
        // the 17 cm sides of a rail are less than half a pixel from 300 m on
        return 1 + (road ? 2 : 0) + (kr || (a[0] - px) ** 2 + (a[1] - pz) ** 2 < FLANK * FLANK ? 4 : 0);
      };
      const rise = kr ? () => 0 : s => s[9] ?? (s[3] == 2 ? -.07 : .3);
      for (const [i, j, k] of railRuns(S, key, rise, hallAt)) {
        const a = S[i], b = S[j], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1, n = [dz / L, -dx / L], road = !!(k - 1 & 2), flank = k > 4;
        const [ax, az] = kr ? n : jointNormal(S, i), [bx, bz] = kr ? n : jointNormal(S, j), up = kr ? road ? .05 : .3 : 0;
        const ya = a[2] + rise(a) + up, yb = b[2] + rise(b) + up;
        const A0 = (o, dy) => [a[0] + ax * o, ya + dy, a[1] + az * o], B0 = (o, dy) => [b[0] + bx * o, yb + dy, b[1] + bz * o];
        for (const g of [-GAUGE, GAUGE]) {
          quad(A0(g - .035, .17), A0(g + .035, .17), B0(g + .035, .17), B0(g - .035, .17), C_RAILT, TOP_L, TOP_R, TOP_R, TOP_L);
          if (flank) quad(A0(g - .035, 0), A0(g - .035, .17), B0(g - .035, .17), B0(g - .035, 0), C_RAIL, SIDE_B, SIDE_T, SIDE_T, SIDE_B);
          if (flank) quad(A0(g + .035, .17), A0(g + .035, 0), B0(g + .035, 0), B0(g + .035, .17), C_RAIL, SIDE_T, SIDE_B, SIDE_B, SIDE_T);
          // [BLDG-A] V72 regional rail foot (0.14 m wide) on the sleeper tops
          if (kr && !road) quad(A0(g - .07, .05), A0(g + .07, .05), B0(g + .07, .05), B0(g - .07, .05), C_RAIL);
        }
      }
    }
    // 이 메시는 그림자를 드리우지 않으므로 역사 아래의 노반, 레일, 기둥 밑동을 그늘 밝기로 낮춘다(천장과 승강장 바닥은 따로 처리)
    for (const h of halls) for (let i = 0; i < P.length / 3; i++) {
      if (!(i & 4095) && performance.now() - sliceT > 3) yield;
      const x = P[i * 3], z = P[i * 3 + 2]; if (x < h.x0 || x > h.x1 || z < h.z0 || z > h.z1 || P[i * 3 + 1] > h.y || A[i * 2 + 1] > 500 || !insideRing(h.f, x, z)) continue;
      C[i * 3] *= SHADE; C[i * 3 + 1] *= SHADE; C[i * 3 + 2] *= SHADE;
    }
    // 곧은 노반과 상판을 잇고, 큰 배열을 형식 배열로 바꾸는 것도 프레임을 나눠서
    const bank = raised ? yard.build({ quad, conc, px, pz, low, newSigns }) : null;
    if (island && bank?.boxes.length) {
      const { f, x0, x1, z0, z1, y } = island;
      bank.boxes.push({ pts: f, x0, x1, z0, z1, top: y, walkableRoof: true });
    }
    yield; const late = () => performance.now() - sliceT > 3, joined = yield* mergeSpans(P, C, A, bedSpans.concat(deckSpans), late);
    yield; const { fP, fN, fC, fA, fI } = yield* pack(P, N, C, A, I, joined, late);
    yield; const along = I.length ? yield* axisOrder(fP, fI) : null;
    yield;
    const stabled = yield* parked.plan(running, px, pz, () => performance.now() - sliceT > 3);
    clear(); probes = newProbes; trainGrid = running; tG = nTG; pierL = nPier; sG = nSG; slabL = nSlab; gridVer++; signs.set(newSigns); signs.night(hallNight.value); parked.show(stabled);
    if(reserve?.metro){
      reserve.metro.replace('street-viaducts',elevated);
      if(elevated.length)streamer.reserveRail(reserve);
    }
    bores.open(); banks.show(bank?.boxes);
    northRail()?.tramTracks?.(newTrams, px, pz);
    if ((newTrk.length || northTracks) && !trP) trP = import('./trains.js').then(m => { if (D) TR = m.createTrains({ THREE, scene }); }, () => {});
    const source = northTracks && northRail();
    trP?.then(() => {
      if (!TR || dead) return;
      TR.setPlayer(px, pz);
      TR.setTracks(newTrk, newPlat, source && source === northRail() ? source.railTraffic?.(northTracks) : null);
      TR.setCrossings(newCross);
    });
    if (I.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(fP, 3)); g.setAttribute('normal', new THREE.BufferAttribute(fN, 3));
      g.setAttribute('color', new THREE.BufferAttribute(fC, 3, true)); g.setAttribute('aR', new THREE.BufferAttribute(fA, 2));
      g.setIndex(new THREE.BufferAttribute(along.index, 1));
      mesh = new THREE.Mesh(g, mat); mesh.name = 'railways'; mesh.frustumCulled = false; mesh.receiveShadow = true; cullAlong(THREE, mesh, along); scene.add(mesh);
      if (bank?.shade.length) {
        bankShadow = yard.caster(THREE, bank.shade);
        mesh.add(bankShadow);
      }
    }
    if (W.length) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(W, 3));
      wires = thinLine(new THREE.LineSegments(g, lmat), .02); wires.name = 'railway-wires'; wires.frustumCulled = false; scene.add(wires);
    }
    const ms = [];
    const gx0 = Math.floor((px - R) / 1000), gx1 = Math.floor((px + R) / 1000), gz0 = Math.floor((pz - R) / 1000), gz1 = Math.floor((pz + R) / 1000);
    for (let gx = gx0; gx <= gx1; gx++) for (let gz = gz0; gz <= gz1; gz++) for (const m of SD.m[gx + ',' + gz] || []) if ((m[0] - px) ** 2 + (m[1] - pz) ** 2 < R * R && keepMast(m) && !scene.userData?.conductorRail?.(m[0],m[1])) ms.push(m);
    // 서울 밖 전주 [x, z, yaw, est, 고가]
    for (const k of ktiles(px, pz)) for (const m of KT.get(k)?.m || []) if ((m[0] - px) ** 2 + (m[1] - pz) ** 2 < R * R && keepMast(m) && !scene.userData?.conductorRail?.(m[0],m[1])) { const c = m.slice(); c.kr = 1; c.br = m[4]; ms.push(c); }
    if (ms.length) {
      masts = new THREE.InstancedMesh(mgeo, mmat, ms.length); masts.name = 'railway-masts'; masts.frustumCulled = false;
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
      // 전주 받침 높이: 지상은 땅, 고가 위는 저장된 상판 높이(땅보다 3 m 넘게 높으면)
      let count=0;
      for(const m of ms) {
        const g=gnd(m[0],m[1],m[2]);
        const y=m.kr ? (m.br ? kNear(m[0],m[1],5)?.[2] ?? g : mastFoot(g, kNear(m[0],m[1],5)?.[2])) :
          Math.max(m[2]-g>3 ? gridNear(tG,m[0],m[1],6,1)?.[2] ?? m[2] : g,approachY(m[0],m[1]),bank ? yard.bed(m[0], m[1]) : -Infinity); // 저장된 받침 높이는 도로 위로 올린 상판보다 낮아 상판 밑에 매달려 보였다
        if(reserve?.blocked(m[0],m[1],y,7,.35) || m.kr && bores.inside(m[0],m[1])) continue;
        // 고가 승강장 지붕을 뚫고 서는 전주는 세우지 않는다(역 안 전차선은 지붕 틀에 매단다)
        // Below the halls and through the roofs of the low platforms no mast stands either: the wires hang from ceiling and roof frame
        // Do not grow estimated masts through the island or its screen doors.
        if (island && !m.kr && m[4] && m[0] > island.x0 - .25 && m[0] < island.x1 + .25 && m[1] > island.z0 && m[1] < island.z1) continue;
        if(!m.kr && (halls.some(h=>m[0]>h.x0 && m[0]<h.x1 && m[1]>h.z0 && m[1]<h.z1) || nSlab.some(b=>b.main && m[0]>b.x0 && m[0]<b.x1 && m[1]>b.z0 && m[1]<b.z1 && insideRing(b.f,m[0],m[1])))) continue;
        if(!m.kr && decks.length && nearDeck(m[0],m[1]) && onDeck(m[0],m[1])) continue;
        masts.setMatrixAt(count++, m4.compose(v.set(m[0], y, m[1]), q.setFromAxisAngle(up, m.kr ? m[2] : m[3]), one));
      }
      masts.count = count;
      if (count >= 24) {
        // The view copy belongs to this placement, not the shared model.
        masts.geometry = mgeo.clone();
        const rows = masts.instanceMatrix.array;
        mastView = cullToView(scene, masts, {
          few: 24, count: () => count,
          boxOf(i, b) {
            // Yaw only. Include the foot below ground and the cantilever
            // reaching just over three metres across the track.
            const j = i * 16, x = rows[j + 12], y = rows[j + 13], z = rows[j + 14];
            b[0] = x - 3.3; b[1] = y - .7; b[2] = z - 3.3;
            b[3] = x + 3.3; b[4] = y + 7.9; b[5] = z + 3.3;
          },
        });
      }
      scene.add(masts);
    }
    if (SL.length) {
      const n = Math.min(SLEEPER_MAX, SL.length / 4);
      sleepers = new THREE.InstancedMesh(sleeperGeo(THREE), smat, n); sleepers.name = 'railway-sleepers'; sleepers.frustumCulled = false; sleepers.receiveShadow = true;
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
      for (let i = 0; i < n; i++) sleepers.setMatrixAt(i, m4.compose(v.set(SL[4 * i], SL[4 * i + 1], SL[4 * i + 2]), q.setFromAxisAngle(up, SL[4 * i + 3]), one));
      scene.add(sleepers);
      // Only yaw varies. A 1.32 m radius covers every horizontal corner
      // of the 2.6 by .26 m sleeper, even at the edges of the atlas.
      const rows = sleepers.instanceMatrix.array;
      sleeperView = cullToView(scene, sleepers, {
        count: () => n,
        boxOf(i, b) {
          const j = i * 16, x = rows[j + 12], y = rows[j + 13], z = rows[j + 14];
          b[0] = x - 1.32; b[1] = y - .09; b[2] = z - 1.32;
          b[3] = x + 1.32; b[4] = y + .09; b[5] = z + 1.32;
        },
      });
    }
  }
  return api = {
    get trains() { return TR; },
    get bores() { return bores.laid; },
    get banks() { return banks.count; },
    get busy() { return !dead && !!(pending || gen || dirty); },
    // A large jump can finish streaming the street before the scenery
    // queue reaches the rail layer. Start its tile requests immediately.
    prepare(x,z) {
      if(!lp || Math.abs(x-lp[0])>100 || Math.abs(z-lp[1])>100) api.update(x,z);
    },
    // [BLDG-A] 역 구간에 이은 추정 선로 조각 수와 점들([[x, z, c, 0], ...])
    get bridged() { return { n: nBridged, pieces: bridgedPts }; },
    // [BLDG-A] V72 the sleeper mesh (null when no regional track is near)
    get sleepers() { return sleepers; },
    // [BLDG-A] V75 a drawn track point [x, z, y] within r m of (x, z) (points 2.5 m apart along drawn segments), or null
    // Project a street-view train onto the actual drawn rail. Ignore
    // transverse lines and prefer the right deck at a grade separation.
    trainPose(p) {
      const c = Math.cos(p.yaw), s = Math.sin(p.yaw);
      let best = 18 * 18, pose;
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
        const cell = trainGrid.get((Math.floor(p.x / 20) + i) + ',' + (Math.floor(p.z / 20) + j));
        if (!cell) continue;
        for (const [x,z,y,dx,dz,dy,l,bridge] of cell) {
          const along = dx*c - dz*s;
          if (Math.abs(along) < l*.88) continue;
          const t = Math.max(0, Math.min(1, ((p.x-x)*dx+(p.z-z)*dz)/(l*l)));
          const u = x+t*dx, v = z+t*dz;
          const score = (u-p.x)**2+(v-p.z)**2+((p.kind===2)!==bridge?36:0);
          if (score >= best) continue;
          best = score;
          const sign = Math.sign(along);
          pose = {x:u, z:v, y:y+dy*t+1.44, yaw:Math.atan2(-dz*sign,dx*sign), pitch:Math.atan2(dy*sign,l)};
        }
      }
      return pose;
    },
    trackNear(x, z, r) { return gridNear(tG, x, z, r); },
    // [BLDG-A] V77 a drawn bridge (viaduct) track point within r m (at most 20) of (x, z), or null
    deckNear(x, z, r) { return gridNear(tG, x, z, r, 1); },
    // drawn bridge (viaduct) track points [x, z, rail y, 1] with a 20 m cell in the box (x0, z0) to (x1, z1) (viaduct-lights.js)
    decks(x0, z0, x1, z1) { const out = []; for (let gx = Math.floor(x0 / 20); gx <= Math.floor(x1 / 20); gx++) for (let gz = Math.floor(z0 / 20); gz <= Math.floor(z1 / 20); gz++) for (const s of tG.get(gx + ',' + gz) || []) if (s[3]) out.push(s); return out; },
    // [BLDG-A] V80 ground track segments [ax, az, bx, bz] (world x, z; states 0 and 2, no bridges) with a 20 m cell in the box (x0, z0)
    //   to (x1, z1); version: a new number each time the near track is rebuilt (the player moved on), for layers that cache by it
    segs(x0, z0, x1, z1) { const out = new Set(); for (let gx = Math.floor(x0 / 20); gx <= Math.floor(x1 / 20); gx++) for (let gz = Math.floor(z0 / 20); gz <= Math.floor(z1 / 20); gz++) for (const s of sG.get(gx + ',' + gz) || []) out.add(s); return [...out]; },
    get version() { return gridVer; },
    // low platforms of the main line: { f, y, bands } (rail-platforms.js)
    get lowPlatforms() { return slabL.filter(b => b.main); },
    // [BLDG-A] V83 drawn platforms over (x, z): [highest platform top, highest roof top (0 when none)], or null outside every platform
    slabAt(x, z) {
      let o = null;
      for (const b of slabL) {
        if (x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1) continue;
        const f = b.f; let c = false; for (let i = 0, j = f.length - 2; i < f.length; j = i, i += 2) if ((f[i + 1] > z) !== (f[j + 1] > z) && x < (f[j] - f[i]) * (z - f[i + 1]) / (f[j + 1] - f[i + 1]) + f[i]) c = !c;
        if (c) o = o ? [Math.max(o[0], b.y), Math.max(o[1], b.roof)] : [b.y, b.roof];
      }
      return o;
    },
    // [BLDG-A] V75 drawn piers [x, z] within r m of (x, z)
    piersNear(x, z, r) { return pierL.filter(p => (p[0] - x) ** 2 + (p[1] - z) ** 2 < r * r); },
    update(px, pz) {
      const tod = window.__game?.env?.tod;
      hallNight.value = Math.max(tod === 'night' ? 1 : tod === 'sunset' ? .5 : 0, globalThis.__game?.env?.dark || 0);
      signs.night(hallNight.value);
      lp = [px, pz]; TR?.setPlayer(px, pz);
      if (!D) return;
      const light = forceLow || !!window.__game?.mobile?.lowSpecActive;
      if (low !== light) {
        low = light; R = low ? 750 : 1500;
        gen = null; key = '';
      }
      if (activeRail !== northRail()) {
        activeRail = northRail();
        for (const t of KT.keys()) if (t.startsWith('kp:')) KT.delete(t);
        dirty = 1; gen = null; key = '';
      }
      // Request the bank in parallel with the tracks. Waiting for the
      // tile first can draw a frame of piers in the lanes below.
      const inYard = yardDistance(px, pz) < (R + (galwol ? 310 : 110)) ** 2;
      if (!inYard) galwol = null;
      else if (!galwol) {
        const visit = galwol = {};
        pending++;
        import('./galwol.js').then(kit => {
          if (dead || visit !== galwol) return;
          visit.kit = kit;
          if (SD.t['-1,2']) { dirty = 1; kick(); }
        }, () => {}).finally(() => pending--);
      }
      const kt = ktiles(px, pz);
      for (const t of kt) if (!KT.has(t)) {
        KT.set(t, null);
        pending++;
        const source = t.startsWith('kp:') && activeRail;
        const data = source ? source.rail(t.slice(3))
          : fetch(new URL(`korea/rw_${t}.json`, document.baseURI)).then(r => r.ok ? r.json() : null);
        data.then(j => { if (j && KT.has(t) && (!source || source === activeRail)) { KT.set(t, j); dirty = 1; kick(); } }, () => {}).finally(()=>pending--);
      }
      // 멀어진 전국 타일은 버린다(메모리)
      if (KT.size > kt.length + 2) for (const t of KT.keys()) if (!kt.includes(t)) KT.delete(t);
      const tiles = near(D.s, 4000, px, pz);
      if (seoulRange(px, pz) && !tiles.includes('-1_0')) tiles.push('-1_0');
      // 용산역은 4 km 경계에 걸쳐 있어 저사양으로 역에 접근할 때도 양쪽 타일이 필요하다.
      if (nearYongsan(px, pz)) for (const t of ['-1_0', '-1_1']) if (!tiles.includes(t)) tiles.push(t);
      for (const t of tiles) if (!ST.has(t)) {
        ST.add(t);
        pending++;
        fetch(new URL(`rail/s_${t}.json`, document.baseURI)).then(r => r.ok ? r.json() : null).then(j => { if (j) {
          if (t === '1_0') wangsimni = wangsimniGaps(j);
          for (const f of ['t', 'm', 'p', 'h']) Object.assign(SD[f], j[f]);
          if (t === '-1_0' || t === '-1_1') yongsan = yongsanGaps(SD.t);
          dirty = 1; kick();
        } }, () => ST.delete(t)).finally(()=>pending--);
      }
      const k = Math.round(px / 250) + ',' + Math.round(pz / 250) + ',' + (window.__game?.streamer?.rail?.version || 0), now = performance.now();
      // Fast flight crosses a cell sooner than a build ends. Finish the one at hand first, or none ever would.
      if (k != key && !(gen && globalThis.__koopRush)) { key = k; gen = buildGen(px, pz); lastProbe = now; kick(); return; }
      if (gen) { sliceT = performance.now(); if (gen.next().done) gen = null; }
      // 타일이 도착하면 만들던 것을 끝낸 뒤 다시 만든다(도착할 때마다 처음부터 다시 하면 끝나지 않는다)
      if (!gen && dirty) { dirty = 0; gen = buildGen(px, pz); lastProbe = now; kick(); return; }
      if (!gen && now - lastProbe > 4000) {
        lastProbe = now;
        if (fenced) { const sig = roadSig(px, pz), same = sig === lastSig; lastSig = sig; if (same && sig !== builtSig) { gen = buildGen(px, pz); kick(); return; } }
        if (bores.moved() || probes.some(([x, z, y]) => Math.abs(gnd(x, z, y) - y) > .5 && Math.abs(gnd(x, z, y) - y) < 200)) { gen = buildGen(px, pz); kick(); }
      }
    },
    dispose() { dead = true; galwol = null; clearInterval(timer); gen = null; lp = null; dropTurn(raf); clear(); bores.close(); banks.close(); parked.dispose(); signs.dispose(); TR?.dispose(); TR = null; mgeo.dispose(); mmat.dispose(); smat.dispose(); mat.dispose(); lmat.dispose(); D = null; },
  };
}
