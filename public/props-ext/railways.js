// 지상 철도 선로 (public/data/railways.json, scripts/build-railways.mjs, OSM via Overture, ODbL). 번들 밖 모듈, sign-extras.js createTowerNames가 불러온다.
// 선로: 자갈 노반(윗면에 0.6 m 간격 콘크리트 침목 무늬, 셰이더) + 레일 2줄(표준궤 1,435 mm). 차도 안 건널목은 레일만.
// 고가(rail-viaduct.js): 나란한 선로는 상판을 맞댄 한 다리로, 방호벽, 난간, 방음벽은 바깥쪽만, 25 m 안팎마다 묶음에 하나인 T형 또는 문형 교각(땅과 3 m 넘게 떨어진 곳). 높이, 교각 형식과 간격, 방음벽 구간은 추정.
// 승강장: OSM 다각형, 윗면은 선로 + 1.6 m(고상홈), 선로 쪽 노란 안전선, OSM covered/shelter=yes와 서울 고가역(추정)은 지붕과 기둥, 서울은 스크린도어.
// 전차선: 전주(실제 OSM 점 또는 50 m마다 추정) InstancedMesh, 전차선,조가선 2가닥 LineSegments.
// 서울 밖 전국은 16 km 타일(public/korea/rw_*.json)을 필요할 때 받고, 높이는 지형에서 그때 구한다.
// 선로 위 역 건물(선상역사)은 기둥 위 상자로 같은 메시에. 메시 3개(그리기 3번). 플레이어 1.5 km 안만(저사양 750 m), 250 m 움직이면 다시 만든다(생성기로 프레임마다 3 ms씩 나눠 만들고 다 되면 바꿈).
// 서울 데이터도 4 km 타일(public/rail/s_*.json)로 근처만 받는다. 땅 높이가 늦게 오면(지형 타일) 4초마다 확인해 다시 만든다.
import { thinLine } from '../lib/thin-line.js';
import { streetFloors, platformFloors } from './metro-grades.js';
import { pierSite } from '../metro/metro-clearance.js';
import { airportRun, approachPier, approachY, keepMast, tileApproach } from './han-tracks.js';
import { RAIL_STATIONS } from './rail-corridors.js';
import { VIADUCT_FINISH, conc, deckSpan, laneIndex, pierMarks, platformKit, setPier, sideGaps } from './rail-viaduct.js';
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

const STEP = 5, GAUGE = .7175, CL = 1.3;
// [BLDG-A] V72 regional surface track (gpu-a shots-1214-o, Gumi station: the track read as a flat painted strip): a raised ballast bed
//   (base KR_LIFT m over the highest ground at the centre and 2.3 m either side, slopes down to the ground on each side), real concrete
//   sleepers every SLEEPER_P m (one InstancedMesh, 2.6 x 0.16 x 0.26 m, within SLEEPER_R m, low spec SLEEPER_R_LOW, at most SLEEPER_MAX),
//   rails with a foot on the sleepers (rail top stays at bed + 0.47, where trains.js runs), and level crossings (tile state 2) with a dark
//   deck and generic crossing posts at both ends (striped post, crossbuck, twin lamps, raised boom). Sizes estimated, no marks.
export const KR_LIFT = .25, SLEEPER_P = .6, SLEEPER_R = 300, SLEEPER_R_LOW = 150, SLEEPER_MAX = 16000;
const C_PLAT = [.66, .65, .62], C_YEL = [.86, .70, .12], C_ROOF = [.42, .45, .48], C_COL = [.30, .33, .36], C_BAL = [.18, .17, .155], C_RAIL = [.30, .22, .17], C_RAILT = [.72, .71, .70], C_CON = [.60, .60, .58], C_CON2 = [.50, .50, .49], C_GLS = [.16, .21, .25];
const C_DECK = [.16, .16, .17], C_POST = [.92, .92, .9], C_STRIPE = [.08, .08, .09], C_LAMP = [.35, .04, .03], C_SL = [.56, .55, .53];

// 서울역 본관의 원거리 전환 반경 2.3 km에 갱신 간격 여유를 더한다.
// 선상역사 외곽과 높이는 타일 원본, 채광창과 창틀 분할은 추정. 선로와 같은 한 메시.
const seoulRange = (x, z) => (x + 584) ** 2 + (z - 1178) ** 2 < 2600 ** 2;
const southHall = p => p[0] === -6965 && p[1] === 15702;
function hallRoof(quad, y, close) {
  const rib = [.73, .77, .8], frame = [.26, .32, .37], pane = [.17, .33, .45];
  // 남북 방향으로 긴 지붕 다섯 동. 가운데 채광창은 넓고 높게, 동 사이의 홈은 빗물받이로 남긴다.
  const edges = [-693, -671, -649, -620, -598, -576];
  for (let i = 0; i < 5; i++) {
    const x = edges[i] + .5, w = edges[i + 1] - x - .5, rise = i === 2 ? 4.2 : 2.5;
    const n = close ? 8 : 4;
    const pt = (k, z, dy = 0) => [x + w * k / n, y + .4 + rise * Math.sin(Math.PI * k / n) + dy, z];
    for (let k = 0; k < n; k++) {
      const glass = Math.abs((k + .5) / n - .5) < .2;
      quad(pt(k, 1567), pt(k + 1, 1567), pt(k + 1, 1411), pt(k, 1411), glass ? pane : rib);
      for (const z of [1411, 1567]) {
        const a = pt(k, z), b = pt(k + 1, z);
        quad(a, b, [b[0], y, z], [a[0], y, z], glass ? C_GLS : frame);
      }
      if (!close) continue;
      for (let z = 1411; z <= 1567; z += 12) {
        quad(pt(k, z + .22, .09), pt(k + 1, z + .22, .09), pt(k + 1, z - .22, .09), pt(k, z - .22, .09), glass ? rib : frame);
      }
    }
    for (const k of [0, n]) {
      const a = pt(k, 1411), b = pt(k, 1567);
      quad(a, b, [b[0], y, b[2]], [a[0], y, a[2]], frame);
    }
  }
}

function sleeperGeo(THREE) {
  const g = new THREE.BoxGeometry(2.6, .16, .26); g.deleteAttribute('uv'); return g;
}
function mastGeo(THREE) {
  const P = [], I = [];
  const box = (x0, y0, z0, x1, y1, z1) => {
    const o = P.length / 3;
    for (const [x, y, z] of [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]]) P.push(x, y, z);
    for (const f of [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [3, 7, 6, 2], [0, 4, 7, 3], [1, 2, 6, 5]]) I.push(o + f[0], o + f[1], o + f[2], o + f[0], o + f[2], o + f[3]);
  };
  box(-.16, -.4, -.16, .16, 7.6, .16); // 기둥 (H형강을 상자로)
  box(-.05, 6.55, 0, .05, 6.65, 2.9); // 위 팔(조가선)
  box(-.04, 5.4, 0, .04, 5.48, 2.9); // 아래 팔(전차선 당김)
  box(-.03, 5.48, 2.75, .03, 6.55, 2.85); // 팔 끝 세로대
  box(-.45, -.4, -.45, .45, .3, .45); // 기초
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
  const n = g.toNonIndexed(); n.computeVertexNormals(); g.dispose(); return n;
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
    base*=mix(vec3(.77,.76,.73),vec3(.24,.27,.29),foot);
    base*=(1.-.45*joint-.25*edge+.4*trim)*(.54+.46*smoothstep(0.,.46,y));
    emission+=base*hallNight*(.046+.13*smoothstep(2.,9.,y));
  }else if(vR.y<64.){
    vec2 d=hallSeam(vR,vec2(1.5,.5));
    base*=.72-.28*max(hallBand(d.x,.009,px.x),hallBand(d.y,.009,px.y));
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
    float lit=smoothstep(.25,.41,zone);
    float pier=hallBand(hallSeam(p,vec2(6.,1.)).x,.155,px.x);
    float stone=max(pier,1.-band);
    float joint=max(hallBand(.5-d.y,.006,px.y),hallBand(.5-d.x,.01,px.x));
    vec3 precast=vec3(.54,.55,.53)*(.97-.51*joint-.20*hallBand(abs(d.y-.346),.014,px.y));
    float reflection=smoothstep(-.12,.52,elevation);
    vec3 glass=vec3(.044,.093,.129)*(.81+detail*(.30*f.y+.29*zone));
    float shade=hallBand(abs(interior-.67),.058,px.y);
    float mask=max(frame,bar)*detail;
    base=mix(mix(glass,vec3(.32,.34,.35),mask),precast,stone);
    vec3 light=mix(vec3(1.,.72,.42),vec3(.80,.88,1.),smoothstep(.66,.84,zone));
    float inside=hallBand(abs(interior-.742),.010,px.y);
    float glow=.07+.108*smoothstep(.22,.71,interior)+.29*inside-.032*shade;
    vec3 sky=vec3(.044,.078,.119)*reflection*(.9+.16*zone*detail);
    vec3 room=light*mix(.065,lit*glow,detail);
    emission+=mix(sky,room,hallNight)*(1.-mask)*(1.-stone);
  }
}
`;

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
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aR;varying vec2 vR;varying float vNy;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=aR;vNy=normalize(mat3(modelMatrix)*objectNormal).y;');
    // 고가 상판 밑면(아래를 보는 면)은 반구광 땅색만 받아 거의 검게 보였음. 실제 밑면은 밝은 길바닥에서 튄 빛으로 회색이라, 하늘빛의 일부를 되비춤으로 더함(밤엔 하늘빛을 따라 어두워짐)
    s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n#if NUM_HEMI_LIGHTS>0\nreflectedLight.indirectDiffuse+=BRDF_Lambert(diffuseColor.rgb)*dot(hemisphereLights[0].skyColor,vec3(.8,1.1,.8))*clamp(-vNy*faceDirection,0.,1.);\n#endif');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vR;varying float vNy;').replace('#include <normal_pars_fragment>', '#include <normal_pars_fragment>' + HALL_FINISH + VIADUCT_FINISH).replace('#include <color_fragment>', `#include <color_fragment>
if(abs(vR.y)<5.){float fu=fract(vR.x/.6),aw=clamp(fwidth(vR.x)*1.2,.0,1.),sl=mix(step(fu,.4),.4,clamp(aw*2.-.3,0.,1.))*step(abs(vR.y),1.3);
float n=fract(sin(dot(floor(vR*vec2(6.,6.)),vec2(12.9898,78.233)))*43758.5453);
diffuseColor.rgb=mix(diffuseColor.rgb*(.86+.28*n*(1.-clamp(aw*3.,0.,1.))),vec3(.52,.51,.49),sl);
float rw=max(fwidth(vR.y),.035),rl=clamp((.07-abs(abs(vR.y)-${GAUGE})+rw)/(2.*rw),0.,1.)*min(1.,.07/rw);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.36,.28,.22),rl);}
else if(vR.y>12. || vR.y< -16.) finishHall(diffuseColor.rgb,totalEmissiveRadiance);
else if(vR.y>9.4 || vR.y< -5.2) finishRail(diffuseColor.rgb,totalEmissiveRadiance);`);
  };
  mat.customProgramCacheKey = () => 'railways-v9';
  const mgeo = mastGeo(THREE), mmat = new THREE.MeshStandardMaterial({ color: 0x8a8e90, metalness: .3, roughness: .6, side: THREE.DoubleSide });
  const lmat = new THREE.LineBasicMaterial({ color: 0x2c2f33 });
  const sgeo = sleeperGeo(THREE), smat = new THREE.MeshStandardMaterial({ color: new THREE.Color().setRGB(...C_SL), roughness: .95, metalness: 0 });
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
      const p = []; let x = 0, z = 0, s = 0, near = false;
      for (let i = 0; i < a.length; i += 3) { x += a[i]; z += a[i + 1]; s += a[i + 2]; p.push([x / 10, z / 10, (s >> 2) / 10, s & 3]); if (!near && (x / 10 - px) ** 2 + (z / 10 - pz) ** 2 < R * R) near = true; }
      if (near) {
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
  const clear = () => {
    for (const o of [mesh, wires]) { o?.removeFromParent(); o?.geometry.dispose(); }
    masts?.removeFromParent(); masts?.dispose(); sleepers?.removeFromParent(); sleepers?.dispose(); mesh = masts = wires = sleepers = null;
  };
  // 한 번에 다 만들면 프레임이 끊기므로 생성기로 만들고 update가 프레임마다 3 ms씩 돌린다. 다 만들면 옛 메시와 바꾼다
  let gen = null, sliceT = 0, dirty = 0, lp = null, raf = 0, api = null;
  // [BLDG-A] 서울 밖 열차(trains.js, 번들 밖): 지방 일반 선로가 처음 생길 때 불러 오고, 다시 만들 때마다 그린 높이 그대로의 선로를 넘긴다
  let TR = null, trP = null, nBridged = 0, bridgedPts = [];
  // 생성 중이거나 새 타일이 오면 프레임당 한 번만 다음 조각을 만든다.
  const pump = () => { raf = 0; if (!lp || !D) return; api.update(lp[0], lp[1]); if (gen || dirty) kick(); };
  const kick = () => { if (!dead && !raf) raf = requestAnimationFrame(pump); };
  function* buildGen(px, pz) {
    // 첫 조각을 만들기 전 도착한 타일은 아래 tracksOf에 이미 반영된다.
    dirty = 0;
    let northTracks;
    // The ride renderer supplies its own contact wire. Keep separate
    // trackside equipment on parallel lines and on other levels.
    const streamer=window.__game?.streamer;
    const reserve=streamer?.rail, elevated=[];
    const newProbes = [], newTrk = [], newPlat = [], newCross = [], newTrams = []; kG.clear();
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
    const TK = tracksOf(px, pz), BR = bridgeStationGaps(TK); nBridged = BR.length; bridgedPts = BR.map(b => b[1]);
    const lanes = laneIndex(), PL = TK.concat(BR);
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
      lanes.add(p);
    }
    // 고가 승강장 다각형: 그 자리 방호벽을 빼고, 역 구간 바깥벽을 세우는 데 쓴다
    const decks = [], placed = [];
    for (let gx = Math.floor((px - R) / 1000); gx <= Math.floor((px + R) / 1000); gx++) for (let gz = Math.floor((pz - R) / 1000); gz <= Math.floor((pz + R) / 1000); gz++) for (const a of SD.p[gx + ',' + gz] || []) if (a[5]) {
      const f = a[0].map(v => v / 10), xs = f.filter((_, i) => !(i & 1)), zs = f.filter((_, i) => i & 1);
      decks.push([f, Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]);
    }
    const onDeck = (x, z) => decks.some(([f, x0, x1, z0, z1]) => {
      if (x < x0 || x > x1 || z < z0 || z > z1) return false;
      let c = false; for (let i = 0, j = f.length - 2; i < f.length; j = i, i += 2) if ((f[i + 1] > z) !== (f[j + 1] > z) && x < (f[j] - f[i]) * (z - f[i + 1]) / (f[j + 1] - f[i + 1]) + f[i]) c = !c;
      return c;
    });
    const nearDeck = (x, z) => decks.some(d => x > d[1] - 12 && x < d[2] + 12 && z > d[3] - 12 && z < d[4] + 12);
    const pierOk = (x, z, y, r) => pierSite(streamer, x, z, y, r), pierFloor = (x, z) => gnd(x, z, 0);
    const ways = streamer?.roadWaysAround && ((x, z) => [...streamer.roadWaysAround(x, z, 30)]), pierFree = (x, z, y, r) => !streamer?.rail?.metro?.hits(x, z, y - 60, 61, r, true);
    for (const [cls, p] of PL) {
      if (performance.now() - sliceT > 3) yield;
      if (performance.now() - sliceT > 3) yield;
      // 가까운 조각(저사양 220 m, 일반 500 m 안)만 5 m 간격,레일 입체,노반 비탈. 먼 조각은 10 m 간격, 레일은 노반 셰이더 줄로
      const anchor = p.lodCenter || p[0], d0 = Math.hypot(anchor[0] - px, anchor[1] - pz), near = d0 < (low ? 220 : 500), step = near ? STEP : 10, slope = d0 < (low ? 450 : 1000);
      // 다시 나눈 점: [x, z, y, 상태, 거리]
      const S = []; let dist = 0;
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
        for (let i = 0; i < S.length; i++) if (S[i][3] == 1) {
          let j = i; while (j + 1 < S.length && S[j + 1][3] == 1) j++;
          const ya = i ? S[i - 1][2] : g[i], yb = j + 1 < S.length ? S[j + 1][2] : g[j], d0 = S[i][4], d1 = S[j][4] || d0 + 1;
          for (let k = i; k <= j; k++) S[k][2] = Math.max(ya + (yb - ya) * (S[k][4] - d0) / (d1 - d0 || 1), g[k] + S[k][5]);
          i = j;
        }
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
        else if (cls === 0) newTrk.push(airportRun(S).map(s => [s[0], s[1], s[2]]));
      }
      if (p[0][3] != 1) newProbes.push([p[0][0], p[0][1], gnd(p[0][0], p[0][1], 0)]);
      let gap = null, gapAt = -1, lastPier = -99;
      const gaps = i => {
        if (gapAt === i && gap) return gap;
        const a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        gapAt = i; gap = sideGaps(lanes, S[i][0], S[i][1], S[i][2], (b[0] - a[0]) / L, (b[1] - a[1]) / L); gap.push((b[1] - a[1]) / L, -(b[0] - a[0]) / L); return gap;
      };
      for (let i = 0; i + 1 < S.length; i++) {
        // 긴 조각(서울 밖은 최대 3 km)도 32 칸마다 시간을 보고 넘치면 다음 프레임으로
        if (!(i & 15) && performance.now() - sliceT > 3) yield;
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
        const O = (s, o, dy) => [s[0] + nx * o, s[2] + dy, s[1] + nz * o];
        const detail=p.kpTram && a[8]!==undefined ? a[8]||b[8] : near || p.kpTrack && (a[8]||b[8]);
        const paved=p.kpTram ? (a[8]===2||b[8]===2) && a[3]!==1 && b[3]!==1 :
          p.kpTrack && a[8]===2 && b[8]===2;
        const road = a[3] == 2 && b[3] == 2, br = a[3] == 1 || b[3] == 1, top = road ? .05 : .3;
        if (!road && !paved) {
          // 자갈 노반: 윗면(침목 무늬) + 양쪽 비탈
          // [BLDG-A] V72 regional segment with real sleepers along all of it: no painted sleeper pattern (aR.y 9 is outside the shader band)
          const ry = p.kr && detail && (a[0] - px) ** 2 + (a[1] - pz) ** 2 < slR * slR && (b[0] - px) ** 2 + (b[1] - pz) ** 2 < slR * slR ? 9 : 0;
          quad(O(a, -CL - .1, top), O(a, CL + .1, top), O(b, CL + .1, top), O(b, -CL - .1, top), C_BAL, [a[4], ry || -CL - .1], [a[4], ry || CL + .1], [b[4], ry || CL + .1], [b[4], ry || -CL - .1]);
          if (slope || p.kpTrack && detail) for (const sd of [-1, 1]) {
            // [BLDG-A] V72 regional ground track: each slope reaches 0.1 m under that side's ground (stored with the raised base)
            const lo = br ? 0 : p.kr && a[6] !== undefined ? Math.min(-.6, (sd < 0 ? a[6] : a[7]) - a[2] - .1) : -.6;
            if (sd < 0) quad(O(a, -2.3, lo), O(a, -CL - .1, top), O(b, -CL - .1, top), O(b, -2.3, lo), C_BAL);
            else quad(O(a, CL + .1, top), O(a, 2.3, lo), O(b, 2.3, lo), O(b, CL + .1, top), C_BAL);
          }
        }
        // 레일 2줄: 윗면 + 양 옆면
        const rt = top + .17, rb = top;
        if (detail || road) for (const g of [-GAUGE, GAUGE]) {
          quad(O(a, g - .035, rt), O(a, g + .035, rt), O(b, g + .035, rt), O(b, g - .035, rt), C_RAILT);
          quad(O(a, g - .035, rb), O(a, g - .035, rt), O(b, g - .035, rt), O(b, g - .035, rb), C_RAIL);
          quad(O(a, g + .035, rt), O(a, g + .035, rb), O(b, g + .035, rb), O(b, g + .035, rt), C_RAIL);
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
        // [BLDG-A] V72 regional level crossing: a dark deck 3.6 m wide over the road between and beside the rails
        if (p.kr && road) quad(O(a, -1.8, .07), O(a, 1.8, .07), O(b, 1.8, .07), O(b, -1.8, .07), C_DECK);
        if (br) {
          if(reserve?.metro)elevated.push([a[0],a[1],a[2]-1.8,b[0],b[1],b[2]-1.8,2.7]);
          const ga = gaps(i), gb = gaps(i + 1), mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
          const stop = decks.length > 0 && nearDeck(mx, mz), side = [-1, 1].map(k => stop && onDeck(mx + nx * 3 * k, mz + nz * 3 * k));
          // 역 구간: 선로 어느 쪽이든 승강장이 붙어 있으면 바깥쪽은 방호벽 위 가림벽
          deckSpan(quad, a, b, ga, gb, near, side, stop && (side[0] || side[1]));
          const solo = !!p.approach;
          for (const f of solo ? a[4] - lastPier >= 25 && approachPier(a[0], a[1]) ? [0] : [] : pierMarks(a, b)) {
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
      }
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
    // 승강장: 윗면(콘크리트), 선로 쪽 변 안쪽 0.6 m 노란 안전선, 옆벽(땅 0.3 m 아래까지, 고가는 3.4 m 아래까지), OSM 지붕 있으면 지붕과 기둥
    const gx0p = Math.floor((px - R) / 1000), gx1p = Math.floor((px + R) / 1000), gz0p = Math.floor((pz - R) / 1000), gz1p = Math.floor((pz + R) / 1000);
    for (let gx = gx0p; gx <= gx1p; gx++) for (let gz = gz0p; gz <= gz1p; gz++) for (const a of SD.p[gx + ',' + gz] || []) { if (performance.now() - sliceT > 3) yield; platform(...a, true); }
    function platform(pp, tri, y10, em, cov, elev, seoul) {
      const n = pp.length / 2, X = i => pp[i * 2] / 10, Z = i => pp[i * 2 + 1] / 10, Y = (elev && platformFloors[pp[0]+","+pp[1]] || y10) / 10, roof = cov || elev && seoul;
      if ((X(0) - px) ** 2 + (Z(0) - pz) ** 2 > R * R) return;
      // [BLDG-A] V83 the drawn slab for slabAt: outline, platform top and the roof top when covered
      { const f = pp.map(v => v / 10), xs = f.filter((_, i) => !(i & 1)), zs = f.filter((_, i) => i & 1); nSlab.push({ f, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs), y: Y, roof: roof ? Y + 3.85 : 0 }); }
      // 자료의 삼각형은 도는 방향이 뒤집힌 것도 있어(양면 재질이라 법선이 거꾸로 되어 윗면이 검게 보였다) 위를 보게 맞춘다
      const tri3 = (ia, ib, ic, y, col, ny = 1) => {
        if (((Z(ib) - Z(ia)) * (X(ic) - X(ia)) - (X(ib) - X(ia)) * (Z(ic) - Z(ia))) * ny < 0) [ib, ic] = [ic, ib];
        const o = P.length / 3; for (const i of [ia, ib, ic]) { P.push(X(i), y, Z(i)); N.push(0, ny, 0); C.push(col[0] * 255, col[1] * 255, col[2] * 255); A.push(0, 9); } I.push(o, o + 1, o + 2); };
      for (let t = 0; t < tri.length; t += 3) tri3(tri[t], tri[t + 1], tri[t + 2], Y, C_PLAT);
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, ax = X(i), az = Z(i), bx = X(j), bz = Z(j), L = Math.hypot(bx - ax, bz - az) || 1, ix = -(bz - az) / L, iz = (bx - ax) / L;
        const lo = elev ? Y - 3.4 : Math.min(gnd(ax, az, Y - 1.6), gnd(bx, bz, Y - 1.6)) - .3;
        quad([ax, Y, az], [bx, Y, bz], [bx, lo, bz], [ax, lo, az], C_CON2, conc(0, 0), conc(L, 0), conc(L, Y - lo), conc(0, Y - lo));
        if (em[i] == '1' && seoul) quad([ax + ix * .5, Y + .015, az + iz * .5], [bx + ix * .5, Y + .015, bz + iz * .5], [bx + ix * .8, Y + .015, bz + iz * .8], [ax + ix * .8, Y + .015, az + iz * .8], C_YEL);
        else if (em[i] == '1') quad([ax + ix * .1, Y + .015, az + iz * .1], [bx + ix * .1, Y + .015, bz + iz * .1], [bx + ix * .7, Y + .015, bz + iz * .7], [ax + ix * .7, Y + .015, az + iz * .7], C_YEL);
      }
      // 고가 승강장 밑면
      if (elev) for (let t = 0; t < tri.length; t += 3) tri3(tri[t], tri[t + 1], tri[t + 2], Y - 3.4, [.105, .108, .106], -1);
      platformKit(quad, { n, X, Z, em, Y, near: (X(0) - px) ** 2 + (Z(0) - pz) ** 2 < (low ? 300 : 500) ** 2, roof, psd: seoul, walls: elev });
    }
    // 선로 위 역 건물(선상역사, scripts/build-rail-station-houses.mjs): 청크에서 숨긴 건물을 선로 위 바닥판(밑 = 선로 + 7.8 m, 추정)부터 지붕까지 띄우고 기둥으로 받친다.
    // 밑면(아래를 보는 면, 되비춤 셰이더), 옆벽은 아래 띠 콘크리트 + 유리 띠 + 위 난간, 지붕. 같은 메시라 그리기 호출은 늘지 않는다
    for (let gx = gx0p; gx <= gx1p; gx++) for (let gz = gz0p; gz <= gz1p; gz++) for (const a of SD.h[gx + ',' + gz] || []) if (!southHall(a[0])) house(...a);
    if (seoulRange(px, pz)) for (const a of SD.h['-1,1'] || []) if (southHall(a[0])) house(...a);
    function house(pp, tri, d10, t10, cols, g10) {
      const n = pp.length / 2, X = i => pp[i * 2] / 10, Z = i => pp[i * 2 + 1] / 10, Yd = d10 / 10, Yt = t10 / 10;
      const hall = southHall(pp), close = (X(0) - px) ** 2 + (Z(0) - pz) ** 2 < R * R;
      if (!hall && !close) return;
      if (hall) hallRoof(quad, Yt, close);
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
      for (let t = 0; t < tri.length; t += 3) { tri3(tri[t], tri[t + 2], tri[t + 1], Yd, -1, C_CON2); tri3(tri[t], tri[t + 1], tri[t + 2], Yt, 1, C_ROOF); }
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
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, x = X(i), z = Z(i), ex = X(j), ez = Z(j);
        const dx = ex - x, dz = ez - z, len = Math.hypot(dx, dz);
        const panes = Math.max(1, Math.round(len / 1.55));
        wall(x, z, ex, ez, Yd, b1, C_CON, 0, len, 32, 32 + b1 - Yd);
        wall(x, z, ex, ez, b1, b2, C_GLS, bay, bay + panes, 64, 64 + levels);
        wall(x, z, ex, ez, b2, Yt, C_CON, 0, len, 32, 32 + Yt - b2);
        bay += panes;
        if (hall && close && len) {
          const pt = (t, y, out = .15) => [x + (dx * t + dz * out) / len, y, z + (dz * t - dx * out) / len];
          const bays = Math.ceil(len / 4);
          for (let k = 0; k < bays; k++) {
            const t = len * k / bays;
            quad(pt(t, b1), pt(t + .22, b1), pt(t + .22, b2), pt(t, b2), C_CON);
          }
          quad(pt(0, b2 - 1.3, .24), pt(len, b2 - 1.3, .24), pt(len, b2 - 1.1, .24), pt(0, b2 - 1.1, .24), C_CON2);
        }
      }
      const g0 = g10 / 10;
      for (let k = 0; k < cols.length; k += close ? 2 : 16) {
        const x = cols[k] / 10, z = cols[k + 1] / 10, y0 = gnd(x, z, g0) - .3;
        if(!pierSite(streamer,x,z,Yd,.65))continue;
        const v = 15.7 + Math.max(0, Math.min(16, Yd - y0));
        const l = x - .45, r = x + .45, a = z - .45, b = z + .45;
        wall(l, a, r, a, y0, Yd, C_CON2, 0, .9, 15.7, v);
        wall(r, a, r, b, y0, Yd, C_CON2, 0, .9, 15.7, v);
        wall(r, b, l, b, y0, Yd, C_CON2, 0, .9, 15.7, v);
        wall(l, b, l, a, y0, Yd, C_CON2, 0, .9, 15.7, v);
      }
    }
    // 서울 밖 승강장: 높이 = 가까운 선로 + 1.6 m
    for (const k of ktiles(px, pz)) for (const [pp, tri, em, cov] of KT.get(k)?.p || []) {
      if ((pp[0] / 10 - px) ** 2 + (pp[1] / 10 - pz) ** 2 > R * R) continue;
      let s = null; for (let i = 0; i < pp.length && !s; i += 2) s = kNear(pp[i] / 10, pp[i + 1] / 10, 6);
      if (s) platform(pp, tri, Math.round((s[2] + 1.6) * 10), em, cov, 0);
      // [BLDG-A] 열차가 서는 자리: 승강장 가운데, 긴 축(단위 벡터), 길이 [cx, cz, ux, uz, len]
      if (s) {
        const n = pp.length >> 1; let cx = 0, cz = 0; for (let i = 0; i < n; i++) { cx += pp[2 * i] / 10; cz += pp[2 * i + 1] / 10; } cx /= n; cz /= n;
        let sxx = 0, sxz = 0, szz = 0; for (let i = 0; i < n; i++) { const dx = pp[2 * i] / 10 - cx, dz = pp[2 * i + 1] / 10 - cz; sxx += dx * dx; sxz += dx * dz; szz += dz * dz; }
        const th = .5 * Math.atan2(2 * sxz, sxx - szz), ux = Math.cos(th), uz = Math.sin(th);
        let t0 = Infinity, t1 = -Infinity; for (let i = 0; i < n; i++) { const t = (pp[2 * i] / 10 - cx) * ux + (pp[2 * i + 1] / 10 - cz) * uz; t0 = Math.min(t0, t); t1 = Math.max(t1, t); }
        newPlat.push([cx + ux * (t0 + t1) / 2, cz + uz * (t0 + t1) / 2, ux, uz, t1 - t0]);
      }
    }
    // 큰 배열을 형식 배열로 바꾸는 것도 프레임을 나눠서
    yield; const fP = new Float32Array(P);
    yield; const fN = new Float32Array(N), fC = new Uint8Array(C);
    yield; const fA = new Float32Array(A), fI = P.length / 3 > 65535 ? new Uint32Array(I) : new Uint16Array(I);
    yield;
    clear(); probes = newProbes; trainGrid = running; tG = nTG; pierL = nPier; sG = nSG; slabL = nSlab; gridVer++;
    if(reserve?.metro){
      reserve.metro.replace('street-viaducts',elevated);
      if(elevated.length)streamer.reserveRail(reserve);
    }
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
      g.setIndex(new THREE.BufferAttribute(fI, 1));
      mesh = new THREE.Mesh(g, mat); mesh.name = 'railways'; mesh.frustumCulled = false; mesh.receiveShadow = true; scene.add(mesh);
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
        const y=m.kr ? (m.br ? kNear(m[0],m[1],5)?.[2] ?? g : g) :
          Math.max(m[2]-g>3 ? gridNear(tG,m[0],m[1],6,1)?.[2] ?? m[2] : g,approachY(m[0],m[1])); // 저장된 받침 높이는 도로 위로 올린 상판보다 낮아 상판 밑에 매달려 보였다
        if(reserve?.blocked(m[0],m[1],y,7,.35)) continue;
        // 고가 승강장 지붕을 뚫고 서는 전주는 세우지 않는다(역 안 전차선은 지붕 틀에 매단다)
        if(!m.kr && decks.length && nearDeck(m[0],m[1]) && onDeck(m[0],m[1])) continue;
        masts.setMatrixAt(count++, m4.compose(v.set(m[0], y, m[1]), q.setFromAxisAngle(up, m.kr ? m[2] : m[3]), one));
      }
      masts.count=count;
      scene.add(masts);
    }
    if (SL.length) {
      const n = Math.min(SLEEPER_MAX, SL.length / 4);
      sleepers = new THREE.InstancedMesh(sgeo, smat, n); sleepers.name = 'railway-sleepers'; sleepers.frustumCulled = false; sleepers.receiveShadow = true;
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
      for (let i = 0; i < n; i++) sleepers.setMatrixAt(i, m4.compose(v.set(SL[4 * i], SL[4 * i + 1], SL[4 * i + 2]), q.setFromAxisAngle(up, SL[4 * i + 3]), one));
      scene.add(sleepers);
    }
  }
  return api = {
    get trains() { return TR; },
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
      if (k != key) { key = k; gen = buildGen(px, pz); lastProbe = now; kick(); return; }
      if (gen) { sliceT = performance.now(); if (gen.next().done) gen = null; }
      // 타일이 도착하면 만들던 것을 끝낸 뒤 다시 만든다(도착할 때마다 처음부터 다시 하면 끝나지 않는다)
      if (!gen && dirty) { dirty = 0; gen = buildGen(px, pz); lastProbe = now; kick(); return; }
      if (!gen && now - lastProbe > 4000) {
        lastProbe = now;
        if (probes.some(([x, z, y]) => Math.abs(gnd(x, z, y) - y) > .5 && Math.abs(gnd(x, z, y) - y) < 200)) { gen = buildGen(px, pz); kick(); }
      }
    },
    dispose() { dead = true; clearInterval(timer); gen = null; lp = null; cancelAnimationFrame(raf); clear(); TR?.dispose(); TR = null; mgeo.dispose(); mmat.dispose(); sgeo.dispose(); smat.dispose(); mat.dispose(); lmat.dispose(); D = null; },
  };
}
