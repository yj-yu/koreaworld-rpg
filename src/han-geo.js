import {mapoGrade} from './mapo-grade.js';
// [SENTINEL-10] 한강 교량 지형 접합 프로파일 런타임 질의 (three 무의존, 메인/워커/트래픽/노드 감사 공용)
// 데이터: public/data/han-river.json packed (scripts/build-han-bridges.mjs 생성, 상판 고도,경사는 추정치)
// 번들 상수 대신 부팅 시 setHanBridgePacked()로 주입 (main.js 매니페스트와 병렬 로드, 노드 테스트는 파일에서 주입)

import { openRails } from './han-exits.js';

import {mapoEdge} from './mapo-section.js';
import {mapoPath,mapoCycleEdge} from '../public/app-ext/mapo-bridge.js';

// Fittings read the same live profiles as the deck, after the map loads.
export function hanDecks() {
  return { profiles: HAN_BRIDGE_PROFILES, names: bridgeNames, offsetAt, deckYAt, mapoEdge, slabHalf };
}
export const HAN_RIVER_URL = 'data/han-river.json';
const STYLES = ['beam', 'arch', 'cable', 'truss', 'double'];
export let HAN_BRIDGE_PACKED = [];
export let HAN_BRIDGE_PROFILES = [];
let BR = [], surfaces = [], bridgeNames = [];
// Centreline offsets in metres sampled between the two directed map roads.
// Axis and stations stay in the original local coordinates. Widths estimated.
// Corners of the line only. smooth() turns every corner into an arc before anything reads it.
export const corners = {
  5: [[-40,54],[252,4],[352,-4],[415,-4],[880,22],[1002,34]],
  // Seogang. Midpoints of NGII B2 501 with short transitions into
  // the two carriageways at c_-10_6 and c_-10_5.
  7: [[-92,-.05],[-62,-.29],[600,-.99],[850,-1.15],[890,-.95]],
  // Midpoint of the opposed innermost A2 lanes, blended into the ramp axes.
  8: [[-75,1],[1142,2.6],[1448,4.3]],
  9: [[-113,-4.5],[85,-4.1],[1258,3.25],[1380,5.4]],
  11: [[0,-13],[449,4.5],[550,4.5],[1024,-13.275]],
  // Dongjak. Midpoint of the two innermost B2 501 markings (NGII HD Map).
  12: [[-42,-1.11],[1077,-4.56]],
  // Cheongdam: within 1 m of the centre between the mapped carriageways (c_14_9, c_15_9). The slab ends at
  // station 4, where both carriageways run on as viaducts.
  18: [[-28,97.6],[102.5,-2,100],[875,3]],
  // 광진교, c_24_5에서 c_23_4까지의 양방향 차도 중앙선.
  23: [[195,5],[453,4],[538,-1],[602,-3],[666,-2],[729,1],[870,2],[918,2],[1043,0],[1071,-1]]
};
// Each corner becomes a parabola of half length h (the third number, else as long as its neighbours allow while the
// line stays within 1 m of the corner), cut where the heading has turned 2 degrees. Deck, rails, paint, piers,
// walls, the water mask and the worker all read these same points, so none of them can turn at a different place.
export function smooth(line) {
  const out = [line[0].slice(0,2)];
  for (let i=1;i+1<line.length;i++) {
    const [r,p] = line[i-1], [s,q,w] = line[i], [t,u] = line[i+1];
    const a = (q-p)/(s-r), turn = (u-q)/(t-s)-a;
    if (Math.abs(turn)<.02) { out.push([s,q]); continue; } // about one degree, nothing to round
    const h = w ?? Math.min((s-r)/2,(t-s)/2,4/Math.abs(turn));
    const n = Math.max(1,Math.ceil(Math.abs(turn)/.035));
    for (let k=0;k<=n;k++) {
      const x = 2*h*k/n, v = s-h+x;
      if (v>out.at(-1)[0]+.01) out.push([v,q+a*(x-h)+turn*x*x/(4*h)]);
    }
  }
  out.push(line.at(-1).slice(0,2));
  return out;
}
export const bends = Object.fromEntries(Object.entries(corners).map(([i,line])=>[i,smooth(line)]));
export function offsetAt(curve,s) {
  if (!curve) return 0;
  // The deck stations are in order. Pick the first segment ending at or
  // beyond s, including at a joint. Mapo alone has 315 height samples.
  let lo = 1, hi = curve.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (s <= curve[mid][0]) hi = mid;
    else lo = mid + 1;
  }
  if (lo === curve.length) return curve[lo - 1][1];
  const left = curve[lo - 1], right = curve[lo];
  const a = left[0], p = left[1], b = right[0], q = right[1];
  return b>a ? p+(q-p)*Math.max(0,(s-a)/(b-a)) : p;
}
// One-way U-turn links on the island, OSM 470195226 and 470195227.
// Leave turning clearance for the rear overhang of a city bus.
export const turnGaps = [[422,441],[520,540]];
export const inTurnGap = (b,s) => b.curve === bends[11] && turnGaps.some(([a,z])=>s>=a && s<=z);
export const nodeulOffset = s => offsetAt(bends[11],s);
export function getWorkerBridges() {
  return BR.map((b,i) => {
    const d = b.decks[0], off = {}, top = {};
    if (b.curve) for (let i=d.sA-20;i<=d.sB+20;i++) off[i] = offsetAt(b.curve,i);
    if (d.grade) for (let i=d.sA;i<=d.sB;i++) top[i]=deckYAt(d,i);
    // A road ramp cannot join the four rail-only crossings.
    return {...b,...d,off,top,railOnly:[1,6,10,20].includes(i)};
  });
}
// Jamsil railway bridge, northbound one-way side deck. The centreline in
// c_21_8 is only 5.75 m from the bridge axis, too close to the eastern
// track. Shift it east between the ramps. Heights and offset are estimates.
export const jamsilSide = [
  [-78.7,11.14,28.77],[-75,8.85,28.83],[-72,7,29.05],[-68,5.76,29.3],[-56,5.76,29.9],
  [-36,5.76,29.65],[-4,8.55,28.2],[195,8.55,28.2],[920,8.55,33.8],
  [1140,8.55,33.8],[1198,8.55,31.23],[1205,8.55,30.87],
];
// c_22_9 meets the first quad obliquely. Its outer corner is lower than
// the inner corner. Interpolate on the same diagonal as mkBuf in hanriver.
export function jamsilEntryDrop(s,l) {
  const a=jamsilSide[0][0], end=jamsilSide[1][0];
  if (s>=end) return 0;
  const across=Math.min(1,.5+l/7.2);
  return .59*Math.max(0,across-(s-a)/(end-a));
}
export let HAN_MASK_BBOX = [Infinity, Infinity, -Infinity, -Infinity];
const MASK_TOL = 80; // 수면 중복 도로 띠 마스킹 횡방향 여유 (m)

export function setHanBridgePacked(packed, rail, names = []) {
  bridgeNames = names;
  HAN_BRIDGE_PACKED = packed || [];
  HAN_BRIDGE_PROFILES = HAN_BRIDGE_PACKED.map(unpackProfile);
  BR = HAN_BRIDGE_PROFILES.map(maskBounds);
  surfaces = BR.flatMap((b,i) => {
    if (!rail?.[i] || ![1,6,10,20].includes(i)) return [b];
    // Use the same graded slab for picking, underpass clearance and walls.
    return rail[i].flatMap((path,j) => path.slice(1).map(([x,z,h],k) => {
      const [x1,z1,y] = path[k], len = Math.hypot(x-x1,z-z1);
      const single = i===10 && j>=4, w = single ? 5.6 : 4.5;
      const d = { w, t:1.85, sA:0, sa:len, sb:len, sB:len, yA:y+.3, D:h+.3, yB:h+.3, side:single?0:j%2?1:-1 };
      return maskBounds({x1,z1,ux:(x-x1)/len,uz:(z-z1)/len,w,sw0:0,sw1:len,decks:[d]});
    }));
  });
  if (rail?.[20]) {
    const [sA] = jamsilSide[0], [sB] = jamsilSide.at(-1);
    const d = {manual:true,drop:jamsilEntryDrop,sA,sB,w:7.2,t:1.4,grade:jamsilSide.map(([s,,y])=>[s,y])};
    surfaces.push(maskBounds({...BR[20],curve:jamsilSide,decks:[d]}));
  }
  indexDecks();
  HAN_MASK_BBOX = BR.reduce((a, b) => [Math.min(a[0], b.x0), Math.min(a[1], b.z0), Math.max(a[2], b.x1b), Math.max(a[3], b.z1b)], [Infinity, Infinity, -Infinity, -Infinity]);
}

function unpackProfile(a, bi) {
  const [st, w, x1, z1, ux, uz, sw0, sw1] = a, decks = [];
  for (let i = 8, k = 0; i + 6 < a.length; i += 7, k++) {
    decks.push({ D: a[i], sA: a[i + 1], yA: a[i + 2], sa: a[i + 3], sb: a[i + 4], sB: a[i + 5], yB: a[i + 6], w: k ? bi === 18 ? 10.8 : Math.round(w * 8.2) / 10 : w, t: k ? bi === 18 ? 3.2 : 1.4 : 2.2, med: !k && w >= 26 && ![1, 6, 10, 12, 15, 20, 25].includes(bi) });
  }
  // Mapo and Wonhyo. Fitted to A2 lane heights over water, with estimated
  // ramps that clear Gangbyeonbuk-ro and meet the existing approach roads.
  if (bi===8) {
    const d=decks[0];
    d.mapo=true;
    d.exits=[[-120,-45],[-120,-45]];
    // Shared survey profile, also sampled by the 1 m approach terrain bake.
    d.sA=-120;
    // North landing: the measured stations end at 898 m. Past the ramps beside it the last 88 m come down to the surveyed street (yB) at 9%.
    const [from]=mapoGrade.filter(([s])=>s>=1360)[0], top=mapoGrade.find(([s])=>s===from)[1];
    const ease=t=>t<.1?t*t/.19:(t-.05)/.95;
    d.grade=mapoGrade.filter(([s])=>s>=d.sA).map(([s,y])=>[s,s>from?top+(d.yB-top)*ease((s-from)/(d.sB-from)):y]);
    d.yA=d.grade[0][1];
  }
  if (bi===9) {
    const d=decks[0];
    d.grade=[[d.sA,d.yA],[-105,16.03],[-90,16.45],[20,22.39],[50,23.45],[80,23.9],
      [300,24],[1100,24],[1150,24.6],[1240,28.2],[1260,28.6],[d.sB,d.yB]];
  }
  // Estimated profile fitted to NGII HD Map lane elevations (V-World
  // WFS, KOGL Type 1). Preserve 4.5 m below the slab at both expressways,
  // the two terrain joins and the Nodeul turns and footbridge at d.D.
  if (bi===11) {
    const d=decks[0];
    // Carry the southbound outer lane down the existing 8 m apron at 7%.
    // Keep the crossing open until the left turn clears the divider.
    d.apron = [d.sA-8,d.yA-.56];
    d.junctionEnd = 5;
    // A2 A223AD681002 and A2242C970013 leave and join through the side rails.
    d.exits = [[d.sA,5],[d.sA,9]];
    d.grade = [d.apron,[d.sA,d.yA],[21,18.94],[26,19.2],[31,19.3],[76,19.3],
      [200,19.45],[300,19.35],[330,19.08],[393,17.81],[416,d.D],[550,d.D],
      [570,17.72],[640,18.65],[670,18.8],[900,18.8],[976,19.4],[1013,19.4],
      [1025,19.05],[1040,18.35],[d.sB,d.yB]];
  }
  // Chainage windows on the negative and positive sides. The World
  // Cup Bridge has two distinct entries on the same edge.
  if (bi===3) decks[0].exits=[[1160,1175],[1037,1063,1123,1193]];
  if (bi===4) decks[0].exits=[[1174,1191],[1137,1151]];
  if (bi===17) decks[0].exits=[[751,790],[724,783]];
  // Dongjak south. Both side ramps leave the deck at the abutment.
  if (bi===12) decks[0].exits=[[-42,-13],[-42,-26]];
  // Hannam. Mean A2 lane heights every 40 to 60 m (NGII HD Map, KOGL Type 1).
  // The bridge climbs from 22.8 m in the south to 27.6 m in the north.
  if (bi===14) {
    const d=decks[0];
    d.grade=[[d.sA,d.yA],[240,23.2],[280,23.62],[320,24.08],[360,24.5],[400,24.93],[440,25.35],
      [480,25.65],[520,26.05],[560,26.3],[600,26.52],[640,26.78],[700,26.96],[760,27.2],[820,27.4],[880,27.58],[d.sB,d.yB]];
  }
  // Dongho south: the east entry and west exit cross opposite deck
  // edges at different stations. Share both openings with hanriver.js.
  if (bi===15) decks[0].exits=[[156,191],[51,82]];
  // Seongsu. Mean A2 lane heights every 40 to 60 m (NGII HD Map, KOGL Type 1).
  // The four riverside slips cross the side rails, and the two southern loops
  // run beside the first 50 m at deck level. Openings fit the ramp axes.
  if (bi===16) {
    const d=decks[0];
    d.grade=[[d.sA,d.yA],[60,29.07],[100,29.9],[140,30.38],[180,30.58],[260,30.94],
      [340,31.17],[420,31.32],[500,d.D+.08],[620,31.28],[700,31.1],[780,30.9],[d.sB,d.yB]];
    d.exits=[[d.sA,56,180,212,694,728],[d.sA,50,180,214,686,722]];
  }
  // Cheongdam upper ramps only. The two carriageway edges cross the
  // barrier at different stations. The median and railway remain closed.
  if (bi===18) decks[0].exits=[[959,977],[955,984]];
  // Guri Amsa: the loop from Olympic-daero comes alongside at the south end.
  if (bi===24) decks[0].exits=[[204,241],[]];
  // The last entry of a surveyed bridge: deck heights and roadways from src/han-survey.js, rail openings from
  // src/han-exits.js (scripts/build-han-bridges.mjs).
  const { up, low, ways, gaps } = a[8 + 7 * decks.length] || {};
  if (up) decks[0].grade = up;
  if (low) decks[1].grade = low;
  if (ways) {
    // A barrier stands .75 m beside the yellow line on both sides of each gap between two roadways.
    decks[0].roadways = ways;
    if (ways[0].edge) {
      const d = decks[0];
      d.bays = ways;
      d.fit = {...ways[0].fit, ...ways[1].fit};
      // The side roads now enter at the end of the slab. Leave openings
      // for the pedestrian links instead, one at each lift.
      d.exits = ways.map(({cafe:[s]}) => [s-2,s+2]);
    }
    const edge = (line, by) => line.map(([s, l]) => [s, l + by]);
    decks[0].walls = ways.slice(1).flatMap((r, i) => [edge(ways[i][i ? 'out' : 'in'], .75), edge(r.in, -.75)]);
  }
  openRails(gaps, decks[0]);
  return { curve:bends[bi], style: STYLES[st], w, x1, z1, ux, uz, sw0, sw1, decks };
}

// The two flared shoulders continue out to the tower landings only
// across each 4 m walkway. Road search stays on the carriageways.
function slabHalf(d,s,l,routing) {
  if (!d.bays) return d.w * .5;
  const {edge,cafe:[at,r]} = d.bays[+(l>0)];
  return !routing && Math.abs(s-at)<=2 ? r-5.7 : offsetAt(edge,s);
}

// 상판 상면 고도 (선형 3구간: 시점램프 → 수평 상판 → 종점램프)
export function deckYAt(d, s, sl = 0) {
  if (d.grade) return offsetAt(d.grade,s)-(d.drop ? d.drop(s,sl) : 0);
  if (s <= d.sa) return d.yA + (d.D - d.yA) * (s - d.sA) / Math.max(1e-6, d.sa - d.sA);
  if (s >= d.sb) return d.D + (d.yB - d.D) * (s - d.sb) / Math.max(1e-6, d.sB - d.sb);
  return d.D;
}

function maskBounds(b) {
  let s0 = Math.min(b.sw0, ...b.decks.map(d => d.sA)), s1 = Math.max(b.sw1, ...b.decks.map(d => d.sB));
  const hw = b.w * 0.5 + MASK_TOL + Math.max(0,...(b.curve||[]).map(p=>Math.abs(p[1]))), nx = -b.uz, nz = b.ux;
  const xs = [], zs = [];
  for (const s of [s0, s1]) for (const o of [-hw, hw]) { xs.push(b.x1 + b.ux * s + nx * o); zs.push(b.z1 + b.uz * s + nz * o); }
  return { ...b, nx, nz, x0: Math.min(...xs), x1b: Math.max(...xs), z0: Math.min(...zs), z1b: Math.max(...zs) };
}

export function bboxTouchesHanBridges(x0, z0, x1, z1) {
  for (const b of BR) if (!(x1 < b.x0 || x0 > b.x1b || z1 < b.z0 || z0 > b.z1b)) return true;
  return false;
}

// Group road ramps, rail alignments and the Jamsil side deck together.
// Keep source order for overlapping spans. The 8 m margin covers the
// midpoint probe used by the flight collider as well as individual pushes.
const deckCells = new Map(), noDecks = [];
const cell = x => Math.floor(x / 256);
const deckKey = (i, j) => i * 65536 + j;
function indexDecks() {
  deckCells.clear();
  for (const b of surfaces) {
    for (let i = cell(b.x0-8); i <= cell(b.x1b+8); i++) {
      for (let j = cell(b.z0-8); j <= cell(b.z1b+8); j++) {
        const k = deckKey(i,j);
        if (!deckCells.has(k)) deckCells.set(k,[]);
        deckCells.get(k).push(b);
      }
    }
  }
}

export function nearDeckWalls(x, z, pad) {
  return forDecks(x, z, pad);
}

function forDecks(x, z, pad, fn) {
  const list = pad > 8 ? surfaces : deckCells.get(deckKey(cell(x),cell(z))) || noDecks;
  for (const b of list) {
    if (!(x >= b.x0 - pad && x <= b.x1b + pad && z >= b.z0 - pad && z <= b.z1b + pad)) continue;
    if (!fn) return true;
    const px = x - b.x1, pz = z - b.z1, s = px * b.ux + pz * b.uz, sl = px * b.nx + pz * b.nz - offsetAt(b.curve,s);
    for (const d of b.decks) fn(b, d, s, sl, Math.abs(sl));
  }
  return false;
}

// 교량 상판 위(반폭 + latTol 이내, 램프 포함 구간)이면 maxY 이하 가장 높은 상판 상면 y, 아니면 null. 2층이면 상층 우선.
// Keep the structural surface for traffic, road masking and clearance checks.
export function bridgeSurfaceAt(x, z, latTol = 1.5, maxY = Infinity, routing = false) {
  return surface(x, z, latTol, maxY, routing, false);
}

// The player stands on the paving or cycle lane. Test the finished level
// against maxY before picking a deck, including when passing below it.
export function deckHeightAt(x, z, curY = Infinity, maxStep = 2.8) {
  return surface(x, z, 1, curY + maxStep, false, true, curY) ?? -Infinity;
}

// The openings in the side barrier must also be open when landing from above.
function railGap(d, s, side) {
  const gaps = d.exits?.[side > 0 ? 1 : 0];
  if (gaps) for (let i = 0; i < gaps.length; i += 2) if (s >= gaps[i] && s <= gaps[i + 1]) return true;
  return false;
}

function surface(x, z, latTol, maxY, routing, paving, feet) {
  let best = null;
  forDecks(x, z, 0, (_, d, s, sl, lat) => {
    // 잠실 측도는 북단 램프만 자동 경로에 들어오면 남쪽으로 연결되지 않는다.
    if (routing && d.manual) return;
    if (s >= (d.apron?.[0] ?? d.sA)-.01 && s <= d.sB+.01 && (d.mapo ? lat <= mapoEdge(s,sl,true)+latTol && lat+latTol>=mapoEdge(s,sl) : lat <= slabHalf(d,s,sl,routing) + latTol)) {
      const top = deckYAt(d, s, sl);
      let y = top;
      if (paving && d.mapo && s >= mapoPath.start) {
        const v = lat - mapoPath.road(s);
        if (v >= 0) y += v >= mapoPath.centre - mapoPath.half && lat <= mapoCycleEdge(s,sl,mapoEdge)
          ? mapoPath.cycle : mapoPath.walk;
      }
      // The upper tube is inset from the slab edge. Leave road, spawn
      // and routing probes at their usual level, and never pull a walker
      // up from the paving underneath a rail.
      if (paving && feet !== Infinity && feet > y + .5 && s >= d.sA + 1.5 && s <= d.sB - 1.5) {
        const side = sl < 0 ? -1 : 1, cap = top + (d.mapo ? 2.28 : 1.25);
        const centre = d.mapo ? mapoEdge(s, sl, true) - .15 - .56 : slabHalf(d,s,sl) - .25;
        if (cap <= maxY && feet >= cap - .25 && Math.abs(lat - centre) <= .12 &&
            (!d.side || d.side === side) && !railGap(d, s, side)) y = cap;
      }
      if (y <= maxY && (best === null || y > best)) best = y;
    }
  });
  return best;
}

// 교량 상판 밑면(천장) 충돌: [y0, y1] 구간이 상판 슬래브 [top - d.t, top]를 아래에서 침범하면 최저 밑면 y, 아니면 Infinity
export function bridgeCeilAt(x, z, y0, y1, fromRoad = false) {
  let best = Infinity;
  forDecks(x, z, 0, (_, d, s, sl, lat) => {
    if (s >= (d.apron?.[0] ?? d.sA)-.01 && s <= d.sB+.01 && (d.mapo ? lat <= mapoEdge(s,sl,true)+.35 && lat+.35>=mapoEdge(s,sl) : lat <= slabHalf(d,s,sl) + 0.35)) {
      const top = deckYAt(d, s, sl), bot = top - d.t;
      // The apron continues the roadway over earth fill. A ground ribbon
      // embedded in that fill has no overhead crossing at the buried soffit.
      // Still block poles and probes crossing the underside from below.
      if (fromRoad && d.apron && s < d.sA && y0 > bot) return;
      if (y0 < top - 0.35 && y1 > bot && bot < best) best = bot;
    }
  });
  return best;
}

// 교량 좌우 난간,중앙분리대,슬래브 측면 수평 충돌 (상판 주행 차량/보행자 이탈,관통 방지)
export function pushBridgeWalls(p, r, y, hitOut) {
  let hit = null;
  forDecks(p.x, p.z, r, (b, d, s, sl, lat) => {
    if (s < d.sA + 1.5 || s > d.sB - 1.5) return;
    const top = deckYAt(d, s, sl), hw = d.mapo ? mapoEdge(s,sl,true)-.15 : slabHalf(d,s,sl), sg = sl < 0 ? -1 : 1, out = lat > hw + 0.18;
    if (d.side && sg!==d.side) return;
    if (d.bays) {
      const {edge,cafe:[at,end]} = d.bays[+(sl>0)];
      const dist = Math.abs(s-at) - 2;
      if (Math.abs(dist) < r && lat < end-5.7 && lat > offsetAt(edge,s) &&
          y >= top - d.t && y <= top + 1.25) {
        const dir = (dist > .18 ? 1 : -1) * (s < at ? -1 : 1);
        const ds = (dist > .18 ? r+.01-dist : r+.01+dist) * dir;
        p.x += b.ux * ds; p.z += b.uz * ds;
        hit = hitOut; hit.nx = b.ux * dir; hit.nz = b.uz * dir; hit.b = d;
        return;
      }
    }
    if (y >= (out ? top - d.t : top - 0.35) && y <= top + (d.mapo ? 2.28 : 1.25) && lat > hw - r && lat < hw + r) {
      if (railGap(d, s, sg)) return;
      const dl = (out ? hw + r + 0.01 : hw - r - 0.01) - lat, dir = sg * (out ? 1 : -1);
      p.x += b.nx * sg * dl; p.z += b.nz * sg * dl;
      hit = hitOut; hit.nx = b.nx * dir; hit.nz = b.nz * dir; hit.b = d;
    } else if (d.walls && y >= top - .35 && y <= top + 1) {
      for (const wall of d.walls) {
        const off = sl - offsetAt(wall, s), side = off < 0 ? -1 : 1;
        if (Math.abs(off) >= .14 + r) continue;
        const dl = side * (.15 + r) - off;
        p.x += b.nx * dl; p.z += b.nz * dl;
        hit = hitOut; hit.nx = b.nx * side; hit.nz = b.nz * side; hit.b = d;
        break;
      }
    } else if (d.med && s >= (d.junctionEnd ?? d.sA) && !inTurnGap(b,s) && y >= top - 0.15 && y <= top + 0.95 && lat < (d.mapo ? mapoEdge(s,sl)+.16 : .28) + r) {
      const dl = (d.mapo ? mapoEdge(s,sl)+.17 : .29) + r - lat;
      p.x += b.nx * sg * dl; p.z += b.nz * sg * dl;
      hit = hitOut; hit.nx = b.nx * sg; hit.nz = b.nz * sg; hit.b = d;
    }
  });
  return hit;
}

// 27개 교량 수면 구간 회랑(본류 수면 위, 축 ± 반폭+80m) 내부 여부 → Overture/OSM 평면 교량 도로 띠, AI 차량 경로 마스킹
export function inHanBridgeWaterCorridor(x, z, tol = MASK_TOL) {
  for (const b of BR) {
    if (x < b.x0 || x > b.x1b || z < b.z0 || z > b.z1b) continue;
    const px = x - b.x1, pz = z - b.z1, s = px * b.ux + pz * b.uz;
    if (s < b.sw0 - 5 || s > b.sw1 + 5) continue;
    if (Math.abs(px * b.nx + pz * b.nz - offsetAt(b.curve,s)) <= b.w * 0.5 + tol) return true;
  }
  return false;
}

// 폴리라인 [[x,z],...]를 수면 회랑 구간에서 잘라 육상 run 배열로 분할 (최대 step m 재샘플링)
export function splitPolylineOutsideHanWater(pts, step = 8) {
  if (!pts?.length) return [];
  const runs = [];
  let run = [];
  const push = (x, z) => {
    if (inHanBridgeWaterCorridor(x, z)) { if (run.length > 1) runs.push(run); run = []; }
    else run.push([x, z]);
  };
  push(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i];
    const m = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / step));
    for (let k = 1; k <= m; k++) push(ax + (bx - ax) * k / m, az + (bz - az) * k / m);
  }
  if (run.length > 1) runs.push(run);
  return runs;
}
