import { STATIONS as paintStations } from './station-paint.js';
import { clearBuildings, airTree, outsidePavement } from '../airports/clearance.js';
import { paintHill } from './hill-paint.js';
import { roofGear } from './roof-gear.js';
import * as houses from './house-types.js';
import { joinAnnexes } from './annexes.js';
import { clearPavilions } from './pavilion-lots.js';
import { metroBuildings } from './metro-buildings.js';
import {aewoljeong} from './aewoljeong.js';
import {isTank,storageTank} from './storage-tank.js';
import {lowerShops,garakHall} from './garak-halls.js';
import {wolyeongji} from './wolyeongji.js';
import {paintKey} from '../traffic-ext/paint-key.js';
import {insideYeoui,yeouiGrade,yeouiPortal} from './yeoui.js';
import {junctionMark,roadMarkings} from './road-markings.js';
import {busWords} from './bus-words.js';
import {stripeSignature,stationSignature,setPaint,deckPaint,neighbourCrossings,entrances,forkEdges,CROSSING_FITS,fitCrossings} from './road-paint.js';
import { prepareRamp, donghoArm, donghoGrade } from './ramp-curves.js';
import { deckFrame, deckTop, joinDeck, joinHeights } from './han-ramps.js';
import { deckCap, easeGrade, sadangGrade, supportSpan } from './overpass-grades.js';
import { deckKey, applyProfile } from './deck-profiles.js';
import grades from './grades.js';
import { GIRDER, PANEL as TRUSS, raiseSeaDeck, seaPiers, underSeaDeck } from './sea-decks.js';
import { fitPavement } from './pavement.js';
import { trimPaths } from './bank-paths.js';
import { cyclePieces, walkPieces } from './river-path-colours.js';
import { crossesRoad, fitOverpass } from './overpasses/fit.js';
import { railSection } from './overpasses/rails.js';
import * as steelwork from './footbridge-detail.js';
import { mangwon, mangwonPath, mangwonPortal } from './mangwon.js';
import {fitRaised} from '../traffic-ext/crossing-paint.js';
import {separateZebras} from './zebra-apart.js';
import * as hdPaint from '../traffic-ext/hd-paint.js';
import {kerbLines} from '../traffic-ext/road-marks/kerb-lines.js';
import { insidePoint, portalRamp } from './tunnel-ends.js';
import { borePair } from './tunnel-pairs.js';
import { deckLeveller } from './deck-survey/worker.js';
import { layZones, insideZone, builtOver, LIFT } from './safety-zones/mesh.js';
import { walkLayer } from './footways/worker.js';
import { isBored, boreFloor, floorAt, arcs, along as alongBore, overBore } from './korea-tunnels.js';
export { finish } from '../lib/tile-ready.js'; // for the builder that loads this file
import * as corners from './sidewalk-corners.js';
import { streetWalls } from '../props-ext/street-areas.js';
const streets = streetWalls();

// Browser workers fetch the north-bank paths only for the owning tiles.
// Local survey tools also build tiles synchronously from file URLs.
const seogangCell=(x,z)=>z===5 && (x===-10 || x===-9) || x===-9 && z===4 || x===-10 && (z===6 || z===7);
let seogangAccess, loading;
const seogang=()=>loading ??= import('./seogang-walk.js').then(m=>{seogangAccess=m;});
if(import.meta.url.startsWith('file:'))await seogang();

const {reset:swReset,outside,strip,zebra,registerShoulder,fitFootway,refuges,busPlatforms,supportedPlatforms,cornerFace}=corners;
const roadFits={slip:true,forecourt:!!(registerShoulder && hdPaint.TRIPLE_STOP_STEP),
  turnBay:!!(corners.joinFootway && hdPaint.TURN_BAY_FIT),kerbed:hdPaint.KERBED_FIT};
// 워커 전용 입체 도로 구조물: 보행 육교 상판, 계단, 산악 터널 입구, 지하차도 진입로(옹벽)와 상자형 입구
// (scripts/build-road-structures.mjs가 굽는 public/data/road-structures.bin)
// Vite 번들 밖 모듈(public/structs): init에 데이터가 있을 때만 워커가 URL로 불러온다.
// 청크마다: 첫 점(터널은 각 입구)이 이 청크에 든 구조물만 그리고, 육교,계단 위로는 걸을 수 있게 길(ys) 목록을 돌려준다.
// 같은 자리의 평면 보행로(c >= 6)는 감춘다(차도 위를 납작하게 가로지르던 육교 띠 제거).
const { min, max, hypot, ceil, abs } = Math;
const dir = (a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], L = hypot(dx, dz) || 1; return [dx / L, dz / L, L]; };
const segD = (x, z, a, b) => {
  const dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz, t = L ? max(0, min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L)) : 0;
  return hypot(x - a[0] - t * dx, z - a[1] - t * dz);
};
// 점이 폴리라인 처음,끝 너머가 아니고 옆에 있는지 (처음,끝 선분의 수직선 안쪽)
const onPart = (x, z, P) => {
  const a = dir(P[0], P[1]), b = dir(P.at(-2), P.at(-1));
  return (x - P[0][0]) * a[0] + (z - P[0][1]) * a[1] >= -.5 && (x - P.at(-1)[0]) * b[0] + (z - P.at(-1)[1]) * b[1] <= .5;
};
const polyD = (x, z, P) => { let d = 1e9; for (let i = 1; i < P.length; i++) d = min(d, segD(x, z, P[i - 1], P[i])); return d; };

let box, ht, TB, han, curIn = () => 0, curV = null;
let openings;

// Surface ways omit underground segments. Reserve their entrances too,
// including pedestrian bores. Positions below a deep roof need no cut.
function overOpening(x,z,pad) {
  if (!openings) return false;
  for (const {P,Y,w} of openings) {
    for (let i=1;i<P.length;i++) {
      if (segD(x,z,P[i-1],P[i])>w*.5+pad) continue;
      const [u,v,d]=dir(P[i-1],P[i]);
      const s=max(0,min(1,((x-P[i-1][0])*u+(z-P[i-1][1])*v)/d));
      if (ht(x,z)-Y[i-1]-(Y[i]-Y[i-1])*s<pad+2.9) return true;
    }
  }
  return false;
}
// 교각 거부 목록(scripts/build-pier-veto.mjs): 기둥 자리가 이웃 청크에만 있는 지상 차도 위인 상판 꼭짓점. 워커는 자기 청크 도로만 알아서 따로 굽는다
// 램프 끝 높이 상한(scripts/build-deck-ends.mjs): 워커 sk 키(4 m 칸) -> 높이. 땅 끝에서 다리 줄기를 따라 잰 거리 x 기울기라 램프가 한 조각 안에서 급히 솟지 않는다
// The city waits for these two tables. A request without an answer must not hold it for good: 12 s, then one fresh try.
const ask = async url => {
  const get = () => fetch(url, { signal: AbortSignal.timeout(12000) }).then(async r => r.ok ? r.json() : {});
  try { return await get(); } catch (e) { if (url.protocol === 'file:') throw e; return get(); }
};
const veto = ask(new URL('../data/pier-veto.json', import.meta.url)).catch(() => ({})); // both at once
const DECK = await ask(new URL('../data/deck-ends.json', import.meta.url))
  .catch(() => import('node:fs').then(fs => JSON.parse(fs.readFileSync(new URL('../data/deck-ends.json', import.meta.url), 'utf8')))).catch(() => ({}));
const VETO = await veto;
// I: 워커 init 자료(structs, tables), box, ht: 워커 전역 함수(지연 모듈이라 순환 import 대신 init 때 받는다)
// An urban footway (OSM footway or path, class 7) running beside a street within its pavement or forecourt is
// block paving in Seoul, not asphalt: the worker drew it as a dark alley-asphalt strip down the middle of wide
// pavements (Hongdae, Yanghwa-ro, 2026-12-19). When 80 % of its points sit within w/2 + 12 m of a parallel ground
// street (class 4 or lower) of this chunk and none lies in forest cover, it comes back cut into pieces: paved pieces
// (.p: colour and the last arguments of the worker's ribbon()) and the stretches where it crosses a street carriageway, which keep the plain ribbon so zebras and road
// paint stay on top (alley mouths stay paved: Seoul pavements run on across them). Otherwise false.
const ROYAL = [[.43, .4, .35], 1, 0, 0, 1, -60];
let PAVED;
function besideRoad(P, at, dist, dy, fitted, estate) {
  if (P.length < 2 || dy?.[0] != null) return false;
  const on = [], arc = [0];
  let n = 0, touch = false, paved = true;
  for (let i = 0; i < P.length; i++) {
    const a = P[i ? i - 1 : 0], b = P[i ? i : 1], [x, z] = P[i];
    const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
    if (i) arc.push(arc[i - 1] + l);
    if (ht(x, z, 1) % 6 == 1) return false; // forest cover: a trail beside a mountain road stays earth
    const G = at(x, z);
    on.push(G.some(g => !g[9] && g[8] <= 4 && dist(x, z, g[0], g[1], g[2], g[3]) < g[4] + .5));
    if (G.some(g => g[8] <= 4 && !g[9] && Math.abs((g[5] * dx + g[6] * dz) / l) > .9 && dist(x, z, g[0], g[1], g[2], g[3]) < g[4] + 12)) n++;
    touch ||= G.some(g => g[8] <= 3 && !g[9] && dist(x, z, g[0], g[1], g[2], g[3]) < g[4] + 14);
    for (let d = 0; paved && d < l; d += 6) paved = ht(x - dx * d / l, z - dz * d / l, 1) === 0;
  }
  // A mapped footway over the paved ground in front of buildings is a line on the map, not a surface of its own:
  // people simply walk across the square. Only its crossings of a carriageway are drawn.
  // Stretches fitted whole to a survey (Samgakji) join their kerbs to the footway, so it stays there.
  const bare = !fitted && paved && touch && arc.at(-1) < 120;
  // New estates pave all their footways with blocks: widths of 2.4 and 2.5 m mark them (scripts/add-estate-paths.mjs).
  if (n < .8 * P.length && !bare && !estate) return false;
  // a segment is a crossing when an inner end of it is on a carriageway (the path's own ends may meet a kerb)
  const cross = k => on[k] && k > 0 || on[k + 1] && k + 1 < P.length - 1, out = [];
  let s = 0;
  for (let k = 1; k <= P.length - 1; k++) if (k == P.length - 1 || cross(k) != cross(k - 1)) {
    const piece = P.slice(s, k + 1); piece.arc = (P.arc || 0) + arc[s]; piece.p = cross(s) ? 0 : PAVED;
    if (!bare || !piece.p) out.push(piece);
    s = k;
  }
  return out;
}

// The map builder considers only roads at least 6 m wide when
// excluding junctions. A smaller side street can still make the worker
// put two estimated zebras on either side of a mapped crossing.
function mappedThrough(jx, jz, dirs, ways, xw, hd, segDist) {
  if (!xw?.length || dirs.length !== 3) return false;
  const main = dirs.filter(d => d[4] >= 3);
  if (main.length !== 2) return false;
  const [a, b] = main, c = ways[a[3]].c;
  if (c !== ways[b[3]].c || a[0] * b[0] + a[1] * b[1] > -.96) return false;
  for (let i = 0; i < xw.length; i += 6) {
    if (xw[i + 5] !== c) continue;
    const dx = xw[i + 2], dz = xw[i + 3], hw = xw[i + 4];
    const x = xw[i] + dx * 1.8, z = xw[i + 1] + dz * 1.8;
    if (hypot(x - jx, z - jz) > 2 || !main.every(([vx, vz, , , w]) =>
      abs(dx * vx + dz * vz) > .96 && abs(hw - w) <= .2 * w)) continue;
    // Leave the whole approach available for survey fitting.
    if (hd?.crossings?.some(p => hypot(p[0] - x, p[1] - z) < 16) ||
        hd?.stops?.some(p => segDist(x, z, p[0], p[1], p[2], p[3]) < 16)) return false;
    return true;
  }
  return false;
}

// Floor of a shop front on a slope: the ground before its middle, up to half a metre higher where the street climbs along the wall.
// Else the pavement covers the foot of the doors at the upper end. At the lower end props-ext/shop-steps.js adds the steps.
// ep(t, d): point of the wall, share t of its length, d metres before it.
export function sill(ep, h = ht) {
  const mid = h(...ep(.5, 0)), up = max(...[.05, .25, .75, .95].map(t => h(...ep(t, .3))));
  return mid + max(0, min(.5, up - .15 - mid));
}

// The ground as drawn: the banks of the Han slope down to the water, metres below the stored tiles (ht.low: src/chunk-worker.js).
// Split as dry cells are, cells at the water's edge may differ by centimetres.
const bankHt = (x, z) => {
  const t = ht.low?.find(t => t.tx === Math.floor(x / 1000) && t.tz === Math.floor(z / 1000)); if (!t) return ht(x, z);
  const a = (x - t.x0) / t.cell, b = (z - t.z0) / t.cell, H = t.heights, o = Math.floor(b) * t.n + Math.floor(a), u = a % 1, v = b % 1, p = H[o + 1], q = H[o + t.n];
  return u + v <= 1 ? H[o] + (p - H[o]) * u + (q - H[o]) * v : H[o + t.n + 1] * (u + v - 1) + q * (1 - u) + p * (1 - v);
};

// The jittered trunk is checked against the chunk bounds before this runs.
// A clearing can still reach it from outside, even across a diagonal seam.
function chunkClearings(circles, x0, z0) {
  const nearby = [];
  for (let i = 0; i < circles.length; i += 3) {
    const x = circles[i], z = circles[i + 1], r2 = circles[i + 2];
    const dx = Math.max(x0 - x, 0, x - (x0 + 500)), dz = Math.max(z0 - z, 0, z - (z0 + 500));
    if (dx * dx + dz * dz <= r2) nearby.push([x, z, r2]);
  }
  return nearby;
}

export function mk(I, b, h) {
  box = b; ht = h; TB = I.tables; han = I.hanBridges || [];
  PAVED = [TB[4][6].map(v => v ** 2.2), 1, 0, 0, 1, 3];
  const dv = new DataView(I.structs), items = [];
  for (let k = 0, n = dv.getUint32(4, true), o = 8; k < n; k++) {
    const t = dv.getUint8(o), w = dv.getUint8(o + 1) / 10, m = dv.getUint16(o + 2, true), P = [], Y = [];
    o += 4;
    for (let i = 0; i < m; i++, o += 10) { P.push([dv.getInt32(o, true) / 10, dv.getInt32(o + 4, true) / 10]); Y.push(dv.getInt16(o + 8, true) / 10); }
    let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
    for (const [x,z] of P) { x0=min(x0,x); z0=min(z0,z); x1=max(x1,x); z1=max(z1,z); }
    // The nested terrace outlines at the main halls are not
    // road retaining walls. The hall GLB owns the stone steps and base.
    // Match the surveyed ends too, so nearby garden walls are untouched.
    if (t===10 && w===2.5 && (
      // Geunjeongjeon, Junghwajeon. Only whole outlines inside the
      // matching dais footprint qualify, never the walls of the grounds.
      x0>=-119 && x1<=-62 && z0>=-1357 && z1<=-1298 ||
      x0>=-307 && x1<=-259 && z0>=62 && z1<=111 ||
      // Yeongnyeongjeon. Four sections around the three stairways.
      m===3 && near(P[0],1267.1,-1046.9) && near(P[2],1285.7,-1034.5) ||
      m===4 && near(P[0],1287.7,-1033.4) && near(P[3],1290.3,-1031.9) ||
      m===4 && near(P[0],1292.6,-1030.7) && near(P[3],1295.3,-1029.2) ||
      m===3 && near(P[0],1297.2,-1028.1) && near(P[2],1319.4,-1017.8) ||
      m===6 && near(P[0],1123.4,-1420.8) && near(P[5],1189.2,-1426.3) ||
      m===4 && near(P[0],1140.8,-1421) && near(P[3],1171.7,-1424.5)
    )) continue;
    items.push({ t,w,P,Y,x0,z0,x1,z1 });
  }
  // 평지 입구의 산악 터널: 입구에서 덮개가 땅에 묻히는 곳까지는 열린 진입로(type 3)가 그린다. 진입로 땅쪽 끝은 터널 끝점과 같은 자리
  // (scripts/fix-tunnel-cover.mjs). 터널 입구벽과 속은 진입로 안쪽 끝부터
  for (const it of items) if (it.t == 2) it.op = [it.P[0], it.P.at(-1)].map((p, end) => {
    const r = portalRamp(items, p, insidePoint(it.P, end));
    return r ? plen(r.P) : 0;
  });
  for (const it of items) if (it.t == 2 && !umyeon(it.P)) it.pair = borePair(items, it);
  // SM 대입과 같은 작업 안에서 ready를 보내므로 첫 build 전에 준비가 끝난다
  self.postMessage({ type: 'ready' });
  const ranges=[];
  let seorae, hajung;
  let pavilion, fieldMarks;
  let flares, forks, paint, umyeonNorth, crossings, wallPaint, platforms, below, nodeul, sgRows, bank, zones, mapoNorth;
  const f = (ch, B, ways, hd, neighbours, dist, nearby, handed) => {
    ranges.length=0;
    fieldMarks=null;
    deckWays=decksNear=null;
    homes=ways ? homeGrid(ch.buildings) : null;
    // Surveyed safety zones: the pavement leaves them room (f.z), the paint follows once the ground roads are there.
    zones=ways && hd?.zones?.filter(z=>!builtOver(z,ch.buildings));
    f.z=zones?.length ? (x,z)=>insideZone(zones,x,z,.3) : ()=>false;
    deckStart=undefined;
    bank=null;
    f.bank=(ch.tx===-4 || ch.tx===-5) && ch.tz===11 && han[11]?.junctionEnd ?
      B=>{bank=bankRamps(B,ranges,han[11]);} : null;
    mapoNorth=ch.tx===-7 && ch.tz===6 && han[8]?.mapo && han[8];
    nodeul=ch.tx===-4 && ch.tz===11 ? [] : null;
    sgRows=ways && seogangCell(ch.tx,ch.tz) && han[7] ? [] : null;
    // One pavement along the outside. A second footway between the
    // ground lane and the viaduct would climb across the landing.
    const spur=ways && ch.tx===-5 && ch.tz===11 ? ways.findIndex(r=>r.w===4.4 && near(r.pts[0],-1985.4,5820.3)) : -1;
    f.sw=spur>=0 ? (...args)=>{
      const [q,s,w,hw,,,wi]=args;
      // The other frontage road has only 2.5 m between the kerb and
      // the eastbound landing. Keep its kerb fixed and narrow the walk.
      if(s<0 && ways[wi] && near(ways[wi].pts[0],-2284.2,5738.1) && near(ways[wi].pts.at(-1),-2002.2,5837.6)) {
        return q.map(([x,z],i)=>{
          const [u,v]=segN(q,i), f=min(1,2/w), d=hw*(f-1);
          const p=[x+d*u,z+d*v];
          p.n=[u*f,v*f];
          return p;
        });
      }
      if(wi!==spur)return strip(...args);
      if(s<0)return [];
      return q.map(([x,z],i)=>{
        const [u,v]=segN(q,i), w=flare(x);
        return [x+w*u,z+w*v];
      });
    }:strip;
    below=null;
    hajung=ways && hd && ch.tx===-9 && ch.tz===4 && han[7];
    // Footways inside the palace walls (scripts/paint-palace-grounds.mjs), u 2: bare earth, the ground itself, no ribbon. Else the king's stone way.
    const estate = new Set((ways || []).filter(r => r.c === 7 && r.w > 2.35 && r.w < 2.55).map(r => r.pts[0]));
    // Cycle paths of the river banks are 3 or 3.1 m wide, one-way ones 2.1 m (scripts/add-river-paths.mjs). .25 more than a footpath has
    // road.1.1.glsl paint their lines, over .4 without the centre line.
    const cycle = new Map((ways || []).filter(r => r.c === 7 && (r.w > 2.95 && r.w < 3.15 || abs(r.w - 2.1) < .01)).flatMap(r => r.pts.map(p => [p, r.w])));
    const cycleWidth = P => cycle.size && cycle.get(P.find(p => cycle.has(p)));
    const walks = (P, dy, u) => u ? u === 2 ? [] : [Object.assign(P, { p: ROYAL })] : besideRoad(P, nearby, dist, dy, forks?.marks?.station?.corridor, estate.has(P[0]));
    f.fw = ways && nearby ? (P, dy, u) => {
      // Red stretches and red bands (river-path-colours.js). A path on a structure keeps its points, its heights go by them.
      if (!u && cycleWidth(P)) return cyclePieces(P, cycleWidth(P), dy);
      if (!u && dy?.[0] == null) { const red = walkPieces(P, 2.6); if (red) return red; }
      // Seoul Station east square. The building apron and granite ground
      // already cover these three walking links. A second, softer footpath
      // at a slightly different height broke through them in triangles.
      // Match both ends and trim only the paint, never the pedestrian graph.
      if (ch.tx === -2 && ch.tz === 2 && !u && dy?.[0] == null) {
        const a = P[0], b = P.at(-1);
        if (near(a,-561.3,1299) && near(b,-569.4,1321.5)) return [];
        if (near(a,-536,1298.3)) {
          if (near(b,-561.3,1299)) return [];
          if (near(b,-499.2,1297.4)) {
            const i = P.findIndex(p => p[0] >= -530);
            if (i > 0) {
              // Western edge of the 5.2 m drop-off lane centred at -527.4.
              const [x,z] = P[i-1], [x1,z1] = P[i];
              const end = P.slice(i);
              if (x1 > -530) end.unshift([-530, z + (z1-z)*(-530-x)/(x1-x)]);
              return [end];
            }
          }
        }
      }
      return walks(P, dy, u);
    } : undefined;
    // OSM 226702950. The old Sorae bridge carries the path above
    // the sea. Keep its route and both dry approaches in roadSegs.
    if (f.fw && ch.tx===-43 && ch.tz===37) {
      const path=(r,x,z,u,v) => {
        if (r.c!==7 || r.w!==2.6 || r.pts.length!==2) return false;
        const [a,b]=r.pts[0][1]<r.pts[1][1] ? r.pts : [r.pts[1],r.pts[0]];
        return abs(a[0]-x)<.05 && abs(a[1]-z)<.05 && abs(b[0]-u)<.05 && abs(b[1]-v)<.05;
      };
      const span=ways.find(r=>r.f===1 && path(r,-21113.8,18801,-21063.2,18933.9));
      if (span) {
        span.u=2;
        // Two almost coincident paths from Sorae. The shorter one
        // reaches 3.5 m inside the deck. Keep it even when coarse
        // terrain makes it look like an unmarked walk across a plaza.
        const foot=(...ends)=>ways.find(r=>!r.f && path(r,...ends));
        const north=foot(-21154.2,18701.3,-21113.8,18801);
        const shore=north && foot(-21154.3,18701.2,-21121.9,18781.2);
        if (shore) north.u=2;
        const ramp=foot(-21063.2,18933.9,-21032.4,18998.7);
        const fw=f.fw, wet=p=>ht(p[0],p[1],1)%6===3;
        const follows=(P,r)=>r && P[0]===r.pts[0] &&
          abs(P.at(-1)[0]-r.pts[1][0])<.01 && abs(P.at(-1)[1]-r.pts[1][1])<.01;
        f.fw=(P,dy,u)=>{
          if (u) return fw(P,dy,u);
          if (follows(P,shore)) return [P];
          if (!follows(P,ramp)) return fw(P,dy,u);
          // At Wolgot the ramp lands at z=18991. Keep the last 6 m
          // under the approach and all of the path beyond it.
          const forward=P[0][1]<P.at(-1)[1];
          if (wet(forward ? P.at(-1) : P[0])) return fw(P,dy,u);
          let a=0,b=P.length;
          const under=p=>p[1]<18984 || wet(p);
          if (forward) { while (a<b && under(P[a])) a++; }
          else { while (b>a && under(P[b-1])) b--; }
          return b-a<2 ? [] : [P.slice(a,b)];
        };
      }
    }
    if(ch.tx===11 && ch.tz===-13)f.fw=wolyeongji(ch,ways,B,pavilion,box,f.fw);
    pavilion=null;
    if(ways && nearby && hd?.survey?.platforms?.length)hd=supportedPlatforms(hd,nearby,neighbours,dist);
    if(ways && nearby && hd?.survey?.raised?.length)hd=fitRaised(hd,nearby);
    forks=hd && ways ? forkEdges(hd,ch,roadFits) : null;
    let station=forks?.marks?.station;
    // An older route reader can expose the three-arm bend directly
    // to a two-arm sidewalk worker. Retire its paint with the bend.
    if(station?.continuation && !station.forecourt && station.verge?.[3]?.west) {
      forks.oldForecourt=station.continuation.paths;
      station=forks.marks.station={...station,continuation:null,verge:station.verge.slice(0,3)};
    }
    // Sajik-ro. B221AG060007 meets 515s 0688 and 0580 at
    // (-502.47,-1033.11). Join both 4 m walks just east of the
    // 45 cm bar. The 7 cm shoulder allowance and the three-row
    // taper back into the original approach are estimated.
    const edge=ch.tz===-3 && station &&
      (ch.tx===-2 && station.through ? 189 : ch.tx===-1 && station.islands ? 25 : 0);
    let base,path;
    // Samgakji. Pair each shoulder with its own sidewalk and leave
    // the travel path and bus paint frame untouched.
    const arm=station?.approach;
    function intact([i,key]) {
      const r=ways[i];
      return r && !r.beforeClip && paintKey(r.c,r.w,r.f,r.pts)===key;
    }
    const curb=station?.curb && intact(station.curb) &&
      (!arm || intact(arm.other) && stripeSignature(ch,hd,arm.incoming?arm.paths.concat(arm.incoming):arm.paths)===arm.sig) && station.curb;
    // Retain both footway junctions when fitting the wider east walk.
    const walk=curb && arm?.walk;
    if(walk && intact(walk)) {
      const road=ways[walk[0]],p=road.pts;
      road.pts=[p[0],walk.slice(2,4),walk.slice(4,6),p.at(-1)];
      // Taper the 18 cm step at the end of the raised pavement.
      // The last row of the 2.6 m path still meets the street at grade.
      const footway=f.fw;
      if(footway)f.fw=(P,dy)=>{
        const pieces=footway(P,dy),q=pieces?.[0];
        if(P[0]===p[0] && q?.p && q.length>=5 &&
            near(q.at(-5),walk[4],walk[5]))
          B.walkRise=B.p.length+6*(q.length-4)+1;
        return pieces;
      };
    }
    const far=curb && station.returnCurb && intact(station.returnCurb) && station.returnCurb;
    const shoulder=i=>curb && (curb[0]===i?curb:far?.[0]===i?far:null);
    flares=null;
    function extra(x,curb) {
      for(let i=4;i<curb.length;i+=2)if(x<=curb[i])
        return x<curb[i-2]?0:curb[i-1]+(curb[i+1]-curb[i-1])*(x-curb[i-2])/(curb[i]-curb[i-2]);
      return 0;
    }
    if(curb)f.sw=(...args)=>{
      const q=strip(...args);
      const fit=shoulder(args[6]);
      if(args[1]!==1 || !fit)return q;
      return q.map((p,i)=>{
        const d=extra(p[0],fit);
        if(!d)return p;
        const [u,v]=segN(q,i),a=[p[0]+u*d,p[1]+v*d];
        a.n=[u,v];
        return a;
      });
    };
    if(edge)f.sw=(...args)=>{
      const q=strip(...args),[,s,w,hw,,,wi]=args;
      if(!path || s!==1 || w!==4 || abs(hw-8.4)>.01 || wi!==edge)return q;
      const k=q.findIndex(([x,z])=>hypot(x+499.7,z+1042)<.05);
      if((k!==0 && k!==q.length-1) || q.length<2 || (k>0 && k<3) ||
          B.p.length<base+15*path.length ||
          q.some((t,i)=>i>=k-3 && i<=k+1 && !path.includes(t)))return q;
      return q.map((point,i)=>{
        if(i<k-4 || i>k+2)return point;
        const [u,v]=k===i?[-.219,.976]:segN(q,i);
        const p=point.slice();
        p.n=[u,v];
        if(i>k+1 || i<k-3)return p;
        // The five-column asphalt strip precedes the footway. Move
        // its outer vertex only. Keep the original road and inner lanes.
        const j=base+15*path.indexOf(point);
        const X=k===i?-502.1:B.p[j],Z=k===i?-1033:k>i?B.p[j+2]+(4+i-k)*.31:-1032.84;
        B.p[j+1]+=ht(X,Z)-ht(B.p[j],B.p[j+2]);
        B.p[j]=X;B.p[j+2]=Z;
        p[0]=X-hw*u;p[1]=Z-hw*v;
        return p;
      });
    };
    if(station?.corridor && station.walks && neighbours) {
      const strips=walkAprons(ways,neighbours,station.walks);
      if(strips.length)forks.marks.station={...station,aprons:(station.aprons||[]).concat(strips)};
    }
    if(station?.edges) {
      const edges=neighbours && station.edges.filter(p=>walkAprons(ways,neighbours,[p]).length);
      forks.marks.station={...forks.marks.station,edges};
    }
    platforms=ways && hd?.survey?.platforms?.length ? hd : null;
    if(ways)entrances(ch,ways,nearby);
    swReset(B, ways, ch, TB, ht, hd, forks?.marks?.station, f.r);
    f.cross=ways && neighbours ? neighbourCrossings(neighbours,dist) : undefined;
    paint=ways && nearby ? roadMarkings(ways,nearby,neighbours,dist,forks?.marks || hd,han,forks?.fitted,ht) : null;
    f.paint=forks || paint ? (rp,P,r)=>{
      // Regional underpasses can overlap a complete crossing on the
      // ground road, including when the two belong to different cells.
      if(hd && r.f>>6===1) {
        const start=B.p.length/3,end=start+rp.length*(r.w>16?5:r.w>7?3:2);
        below??=new Set();
        for(let j=start;j<end;j++)below.add(j);
      }
      if(edge && r===ways[edge]) {base=B.p.length;path=P;}
      if(curb && r.w>7 && (r===ways[curb[0]] || far && r===ways[far[0]] || arm && r===ways[arm.other[0]])) {
        const fit=r===ways[curb[0]]?curb:far;
        flares??={shift:[],open:[],support:[]};
        const start=B.p.length/3,n=r.w>16?5:3;
        flares.support.push([start,start+n*rp.length]);
        for(let i=0;i<rp.length;i++) {
          const [x]=rp[i],j=start+n*i;
          const d=fit && extra(x,fit);
          if(d) {
            const [u,v]=segN(rp,i);
            flares.shift.push([3*j,u*d,v*d]);
          }
          if(arm) {
            const [a,b,A,B]=arm.axis;
            const f=((x-a)*(A-a)+(rp[i][1]-b)*(B-b))/((A-a)**2+(B-b)**2);
            // Both keyed roads end inside the 524 box. Keep their inside
            // edges open back to those ends, including the gap to the 530.
            if(f<=1 && (f>=0 || station.keepClear))flares.open.push(j+n-1);
            // Replace both divider estimates on the incoming half only.
            // Include one extra row inside the box to stop interpolation
            // carrying a white stroke past the 530.
            if(arm.incoming && r===ways[curb[0]] && f>=-.05 && f<=1) {
              flares.incoming??=[j];
              flares.incoming[1]=j+n;
            }
          }
        }
      }
      if(station?.continuation)registerShoulder?.(r,ways,B.p.length/3,rp.length);
      forks?.add(P,r,B.p.length/3);
      if(r.w>=5)paint?.add(B.p.length/3,rp,r);
      // The default below 5 m is an unmarked path. Keep the surveyed
      // one-way road in the asphalt and collision surface queries.
      if(r.w===4.4 && r===ways[spur])return 22*16+1+1/32;
      return setPaint(rp,P,r,hd?.paint);
    } : undefined;
    if (ways && ch.tx===0 && ch.tz===-1) {
      // The bridge brings its own paving up to the south kerb. The street's pavement starts beside it.
      const walk=f.sw;
      f.sw=(q,s,...rest)=>{
        const at=q.findIndex(([x,z],i)=>x>112 && x<121.2 && z>-314 && z<-306 && s*segN(q,i)[1]>0);
        if(at<0)return walk(q,s,...rest);
        const r=q.filter(([x])=>x<112 || x>=121.2);
        return r.length>1?walk(r,s,...rest):[];
      };
    }
    seorae=ways && ch.tz===13 && ch.tx>=0 && ch.tx<=2 ? B.seorae=[] : null;
    if (seorae) {
      // The path turns on the tile boundary. A shared tangent keeps
      // the two end sections together across the full width.
      for (const {c,pts:p} of ways) if (c===5 && p.length>1) {
        if (near(p[0],1001,6653.2)) p.splice(1,0,[1002.5,6653.45]);
        if (near(p.at(-1),1001,6653.2)) p.splice(-1,0,[999.5,6652.95]);
      }
      const paint=f.paint;
      f.paint=(rp,P,r)=>{
        // Clipping a ground way removes its portal end, not its identity.
        if (r.c===0 && r.o && r.w>16) {
          const a=(r.beforeClip || r.pts)[0];
          const n=near(a,1098.8,6643.8) ? 2 :
            near(a,668.2,6819.8) || near(a,500,6864.5) ? 3 : 0;
          if (n) seorae.push([B.p.length/3,rp.length,5,n,false]);
        }
        return paint?.(rp,P,r);
      };
    }
    if (ways && ch.tx===3 && ch.tz===12) {
      const paint=f.paint, rows=B.jamsu=[];
      f.paint=(rp,P,r)=>{
        if (r.o && r.w>7 && (near(P[0],1854.4,6376) || near(P.at(-1),1854.4,6376))) {
          // ribbon() emits 5 vertices across roads over 16 m, otherwise 3 here.
          rows.push([B.p.length,rp.length,r.w>16 ? 15 : 9]);
        }
        return paint?.(rp,P,r);
      };
    }
    mouths = []; noTree = null;
    // Terrain is at hand 500 m beyond every side of the chunk (streamer.js chunkTerrainOffsets).
    const cx=ch.tx*500+250, cz=ch.tz*500+250;
    level=handed?.decks ? deckLeveller(handed.decks,(x,z)=>ht(x,z),(x,z)=>max(abs(x-cx),abs(z-cz))<740) : null;
    footways=ways && handed?.walks ? walkLayer(handed.walks,(x,z,c)=>ht(x,z,c)) : null;
    f.band=footways?.band || (()=>{});
    if(footways) {
      const lay=f.sw;
      f.sw=(q,s,w,...rest)=>{
        const out=lay(q,s,w,...rest,footways.end);
        footways.strip(B.p.length/3,out,s,w);
        return out;
      };
    }
    const rg = handed?.bores ? regionalBores(ch, handed.bores) : null;
    build(rg ? items.concat(rg) : items,ch,[B,ways],rg,handed?.overpass);
    bored = [];
    if (ch.tx === -13 && ch.tz === 7) yeouiPortal(B,box);
    crossings=ways && CROSSING_FITS[ch.tx]?.[ch.tz];
    umyeonNorth=ways && ch.tx===6 && ch.tz===18;
    if(ways && ch.traces)fieldMarks=ch.traces(ways);
  };
  // A driveway interrupts the facing line between its two endpoints.
  // Use the same inclusive projection as the pedestrian crossing.
  f.entrance = (r,g,x,z) => r.entrance && (x-g[0])*g[5]+(z-g[1])*g[6]>=0 &&
    (x-g[2])*g[5]+(z-g[3])*g[6]<=0;
  f.curve = (r,pts,near) => {
    if (isBored(r.flags)) { if (near) bored.push({ r, pts }); return []; }
    if(r.c===1 && pts[0]?.[0]<-4910 && pts[0][0]>-4980 && han[7]){
      const arms=seogangAccess?.seogangRoad(han[7],r,pts);
      if(arms){r.trace?.(arms);return arms;}
    }
    prepareRamp(r,pts,near,han[15]);
    joinDeck(r,pts,han);
    const parts=outsidePavement(r,pts);
    r.trace?.(parts || [pts]);
    return parts;
  };
  f.g = (y,d,g,p) => easeGrade(y,d,g,p,han);
  // Code bit 8 covers both expressways on the ground and bridge decks.
  // The worker emits elevated ribbons only after the barrier pass.
  let deckStart;
  f.barriers = (B,...args) => {
    footways?.place(B.p);
    const [ways,,ramps,profileFor,grid25]=args;
    deckWays=ways;
    decksNear=null;
    if (ramps.length && ways.some(r=>r.ys)) {
      const [add,at]=grid25();
      for (const r of ramps) for (let i=2,q=r.pts;i<q.length;i+=2) add(q[i-2],q[i-1],q[i],q[i+1],[q[i-2],q[i-1],q[i],q[i+1],r],r.w*.5);
      decksNear={at,profileFor};
    }
    wallPaint=B.jamsu && trimJamsu(B.p,B.jamsu);
    // Verify the last row of the footway before lifting the preceding three pairs.
    const j=B.walkRise,v=B.p;
    if(j && near([(v[j+17]+v[j+20])/2,(v[j+19]+v[j+22])/2],-375.04,3506.58)) {
      for(let i=0;i<6;i++) v[j+i*3]+=i<2 ? .11 : i<4 ? .10 : .065;
      // Samgakji, east slip. Fit only with the signed 503 and the
      // unchanged turn of footway 39. Widths are estimated between
      // the existing 19.6 and 20.4 m arms, not surveyed kerbs.
      const end=forks?.marks?.undivided?.find(m=>m.dividers?.join)?.end;
      if(flares && end && near([v[3*end-15],v[3*end-13]],-379.51,3508.92) &&
          abs(v[j+20]-v[j+26])+abs(v[j+22]-v[j+28])<.01 &&
          near([v[j+38],v[j+40]],-372.75,3501.77)) {
        // Taper just the final outer shoulder. Both walk ribbons
        // share a row where the raised part runs into the flat part.
        flares.shift.push([3*end-15,.36,.27]);
        [.78,.38,.44,.61,.61,.71,.62].forEach((d,k)=>
          flares.shift.push([j+2+6*k,-.8*d,-.6*d]));
      }
    }
    corners.closeCorners();
    barriers(B,...args);
    if(forks?.marks?.station?.islands)refuges(forks.marks.station.islands);
    if(forks?.marks?.station?.verge?.[4])corners.joinFootway();
    if(platforms)busPlatforms(platforms);
    if(zones)zones=layZones(B,zones,ht,TB[5][0]+LIFT,ranges);
    for(const strip of forks?.marks?.station?.aprons||[]) {
      const start=B.p.length/3;
      junctionSurface(B,strip,ranges);
      // Surveyed 501s can be inside the join between two carriageways.
      // Accept the matching fill as support without masking other roads.
      for(const arm of forks.marks.undivided||[])if(arm.replace)arm.support.push([start,B.p.length/3]);
    }
    const arm=forks?.marks?.station?.approach;
    if(arm && flares?.support.length===2) {
      // Both roads now reach the same 501 axis. A second strip here
      // would double the stop bar and cover part of the blue paint.
      const replace=flares.incoming && [flares.incoming];
      const paths=replace?arm.paths.concat(arm.incoming):arm.paths;
      (forks.marks.undivided??=[]).push({start:0,end:0,paths,replace,
        axis:arm.axis,support:flares.support,open:flares.open});
    }
    forks?.reserve?.(B);
    platforms=f.paint=null;
    deckStart=B.p.length/3;
  };
  // Replace the transfer list entries along with the painted arrays.
  // Sidewalk views are taken by the worker after this step.
  // Surveyed station arms rely on the complete, ordered stop and crossing
  // tables. Stale fits fall back to the normal ground overlay.
  f.stationPaint = (ch,hd) => {
    const fit=paintStations[ch.tx+','+ch.tz];
    return !!(fit?.connector || fit?.through) && stationSignature(ch,hd)===fit.sig;
  };
  f.xw = mappedThrough;
  // Kerb corners call this same function with just a vertex range.
  // Plain road strips also provide the path that owns the first vertex.
  f.r = (i,n,y,P) => {
    if(P)fieldMarks?.add(P,i,n);
    // Ground ribbons include raised sidewalks. Bridge decks pass a height
    // profile and must keep their independent grade.
    if (typeof y==='number' && n>1) ranges.push(i,i+n,y);
    else if (nodeul && typeof y!=='number') nodeul.push([i,i+n]);
    else if (sgRows && typeof y!=='number') sgRows.push([i,i+n]);
  };
  f.hd = (road, hd, transfers,tiles,flip,onRoad,house) => {
    const marked=fieldMarks;
    fieldMarks=null;
    if(nodeul && road)nodeulPaint(road,nodeul);
    if(sgRows && road)seogangAccess?.seogangPaint(han[7],road,sgRows);
    if(road && seorae?.length)seoraePaint(road,seorae);
    if (!road || !hd && !paint && !umyeonNorth && !crossings && !ranges.length) {
      paint=forks=null;
      return;
    }
    const tracks=footways?.dress(road);
    if(tracks)road.tracks=tracks; // the page keeps people and street furniture off them (StreamCollider.onTrack)
    const keys = ['pos','norm','col','uv','detail','idx'];
    const old = keys.map(k => road[k].buffer);
    if(forks?.marks?.station?.verge)fitFootway(road);
    if(crossings) fitCrossings(road,deckStart,crossings);
    let marks=paint && !forks?.fitted ? paint.finish(road,openings,deckStart) : forks?.marks || hd;
    if(flares)for(const [j,u,v] of flares.shift) {
      const p=road.pos,x=p[j],z=p[j+2];
      p[j+1]+=ht(x+u,z+v)-ht(x,z);
      p[j]+=u;p[j+2]+=v;
    }
    // A surveyed median replaces the automatic lane fit, never the
    // municipal junction markings for the rest of the tile.
    if(forks?.fitted && marks?.city)marks={...marks,guides:marks.city.filter(junctionMark)};
    if(marks?.station?.bus && marks.guides?.length)
      marks={...marks,guides:marks.guides.concat(marks.station.bus.map(row=>[...row,52]))};
    // Roads can extend past the ownership halo. Keep any outlying stop
    // bars clipped to this mesh, without changing the traffic query.
    if(marks?.border?.length) {
      const bars=marks.border.filter(a=>a.length===4);
      if(bars.length)marks={...marks,stops:marks.stops.concat(bars)};
    }
    const end=road.detail?.length;
    const cell=tiles?.[0]?.cell;
    I.observePavement?.(road,ranges,ht,0,end,tiles);
    const surface=cell && fitPavement(road,ranges,cell,ht,tiles,flip,TB[17][16][11].length-1,TB[5][7]);
    I.observePavement?.(road,ranges,ht,1,end,tiles);
    trimPaths(road,(x,z)=>ht(x,z,1));
    // The north approach overlaps the last four metres of the deck.
    // Taper just the ground ribbon, leaving the underpass and deck alone.
    if(mapoNorth) {
      const b=mapoNorth,p=road.pos;
      for(let i=0;i<ranges.length;i+=3)for(let j=3*ranges[i];j<3*ranges[i+1];j+=3) {
        const x=p[j]-b.x1,z=p[j+2]-b.z1,s=x*b.ux+z*b.uz;
        if(abs(s-b.sB)>12)continue;
        const k=min(b.sB,Math.round(s)),y=b.top[k];
        if(abs(z*b.ux-x*b.uz-(b.off[k]||0))>18 || abs(p[j+1]-y)>.45)continue;
        p[j+1]-=max(0,p[j+1]-y-.025)*min(1,(12-abs(s-b.sB))/6);
      }
    }
    if(forks?.diagonals && marks?.crossings?.length)
      marks={...marks,diagonals:forks.diagonals,cornerFace};
    if(forks?.oldForecourt && marks?.undivided)
      marks.undivided=marks.undivided.filter(arm=>arm.paths!==forks.oldForecourt);
    const words=marks && paint && !forks?.fitted && busWords(paint.ribbons,road,marks.crossings,hd?.arrows);
    if(words?.length) {
      marks={...marks,words};
      road.words=words; // the page reads where the drawn bus lane runs (StreamCollider.busWords)
    }
    if(hd?.arrows && marks!==hd)marks={...marks,arrows:hd.arrows};
    const cutEnd=road.detail?.length;
    if (marks && seorae?.length) {
      // The asphalt already follows B2 through both changes of level.
      // Leave the survey in the dash calculation for adjoining roads,
      // but don't stamp a second set of white lines over these rows.
      const dividers=seorae.map(([start,n,stride])=>({start,end:start+n*stride}));
      marks={...marks,materialDividers:dividers};
    }
    if (hajung && marks && deckStart<end)
      seogangAccess?.overCrossing(hajung,marks,road,deckStart,end,below??=new Set());
    if (marks) hdPaint.applyHdPaint(road,marks,deckStart,han,paint?.removed,surface?.source,below,end);
    if(!forks?.fitted)paint?.clear(road,deckStart,end);
    forks?.apply(road);
    // Fitted roads have their own lane material and clearance. Resolve
    // untouched one-way pairs only after the fit has claimed its rows.
    if(forks?.fitted)paint?.finish(road);
    if(wallPaint)for(const [i,t] of wallPaint) {
      const u=road.uv;
      u[i]+=(u[i]-u[i-2])*t/(1-t);
    }
    if(bank) {bank(road);bank=null;}
    if(hd?.kerbs)kerbLines(road,hd.kerbs,min(deckStart??end,end));
    surface?.refresh();
    // Pads are the last ground ranges, emitted after the decks. Skip
    // both index walks when this chunk has no fallback crossings.
    if(ranges.at(-3)>=deckStart)separateZebras(road,deckStart,end,cutEnd);
    if(ranges.at(-3)>=deckStart)hdPaint.clearPadFaces(road,deckStart,end,cutEnd);
    // A road may lie a little over its grade in a dip. The zones clear it, the border line above the strokes.
    if(zones===true)for(const [k,gap] of [[8,.012],[3,.02]])hdPaint.clearPadFaces(road,deckStart,end,cutEnd,i=>road.detail[i]===k,gap);
    if(umyeonNorth) openUmyeon(road,deckStart,end);
    paint=forks=null;
    for (let i=0; i<keys.length; i++) {
      const b = road[keys[i]].buffer;
      if (old[i] !== b) transfers[transfers.indexOf(old[i])] = b;
    }
    marked?.end(road,transfers,ht,onRoad,house);
  };
  let nearby, treeX, treeZ;
  const registry=I.bldgColors;
  // Walls of the shopping streets come by area, before the first tile that touches one is built.
  f.near=(tx,tz,job)=>{
    let walls=streets.want(tx*500+250,tz*500+250,350);
    if (!seogangAccess && (job?.lod==='near' && seogangCell(tx,tz) || tx===-10 && tz===7)) {
      const ready=seogang().catch(()=>{loading=null;});
      walls=walls ? Promise.all([walls,ready]) : ready;
    }
    if(!job?.cart)return walls;
    const {ch,cart}=job;
    // Only selected northern tiles carry a surface index. Bind it to
    // this job before the synchronous fitter takes the worker's DEM.
    return Promise.all([walls,import(cart.path).then(m=>{
      ch.traces=m.traces(ch.roads,cart.list);
    },()=>{})]);
  };
  f.fit=({buildings,tx,tz},veto)=>{
    lowerShops({buildings,tx,tz});
    nearby=undefined; treeX=tx*500; treeZ=tz*500;
    // Only Seoul tiles with shop data and current authored wall protection.
    f.floors = houses.floorFit(I.tables, tx, tz);
    // Registered walls of this tile and its edges: the list covers the whole city, and every building searches it.
    I.bldgColors=registry?.filter(c=>Math.max(Math.abs(c[0]-tx*500-250),Math.abs(c[1]-tz*500-250))<900);
    // They stand on one building each (2 m), so they go before the wider circles of the older list.
    const own=streets.rows(tx*500+250,tz*500+250,350);
    if (own.length) I.bldgColors=[...own.filter(c=>Math.max(Math.abs(c[0]-tx*500-250),Math.abs(c[1]-tz*500-250))<900),...I.bldgColors||[]];
    joinAnnexes(buildings,I.tables?.[22]?.[tx+','+tz]);
    metroBuildings(buildings,veto);
    clearBuildings(buildings,veto);
    clearPavilions(buildings,veto);
  };
  f.airTree=(x,z)=>{
    if (I.packedTreeClear) {
      nearby ||= chunkClearings(I.packedTreeClear, treeX, treeZ);
      for (const c of nearby) if ((x-c[0])**2+(z-c[1])**2<c[2]) return true;
    }
    return airTree(x,z) || !!noTree?.(x,z);
  };
  f.roof=o=>roofGear(I.tables,o);
  // Seoul and the south. Towns north of the line have their own walls.
  f.look=houses.look;f.back=houses.back;f.piers2=houses.piers;f.skin=houses.skin;
  f.sill = sill; f.outside = outside; f.sw = strip; f.zx = zebra;
  // A bridge that leads into a tunnel comes down to the ground its mouth stands on. The baked end heights still expect the
  // road to go on over the hill.
  f.deck = (r,P,paint) => {
    // Keep the shallow slab even at the end touching the main deck.
    if (r.pts?.arm)return [0,0];
    const grade=deckPaint(r,P,paint);
    if (!r.b || !mouths.length) return grade;
    const at=[P[0],P.at(-1)].map(p => mouths.some(m => hypot(p[0]-m[0],p[1]-m[1])<2));
    return at[0] || at[1] ? [0,1].map(e => at[e] ? 0 : grade?.[e]) : grade;
  };
  const profiles=I.deckProfiles??grades;
  f.h = (P,Y,r,crossing) => {
    // The offline solver must preserve existing local tie-ins and their
    // neighbours' common endpoints. No array copy in a live worker.
    const before=I.deckPins && Y.slice();
    localOverpass(P,Y,r,crossing);
    if (r.f & 128) {
      if (seongsuRamp(P,r)) r.g=SEONGSU_RED;
      else r.g=slipPaint(P,r) || r.g;
      if (r.c===0 && P[0][0]<-1990 && P[0][0]>-2582) noryangWest(P,Y);
      if (before && before.some((h,i)=>h!==Y[i])) I.deckPins.add(deckKey(P,r));
      if (r.pts?.joins) joinHeights(P,Y,r.w,r.pts.joins,(x,z)=>ht(x,z)+.2,(x,z)=>ht(x,z,1)===3);
      const p=profiles[deckKey(P,r)];
      if (p) applyProfile(P,Y,p);
    }
    // Viaducts, bridges and ramps outside Seoul: the heights of the NGII HD road map.
    if (level && r.b && !(r.f & 128) && !underSeaDeck(P)) level(P,Y,TB[5][0],mouths);
    if (r.pts?.arm)seogangAccess.seogangGrade(han[7],P,Y,r,ht);
    if (r.b) raiseSeaDeck(P,Y,r.w,r.c);
  };
  f.piers = buildPiers; f.p = piers; f.e = k => DECK[k]; f.cap = deckCap; f.x = P => P.joins || P.arm || loop(P) || han[15] && donghoArm(P);
  const palaceFootprints=new Set([
    '834,1598.7,10','916.1,1617.1,8', // Namsan beacon and shelter, drawn by public/sites/namsan-summit.js
    '-42.8,-1099.6,8','-724,-338.7,8','-889,-586,12','-892.3,-590.7,16',
    '-836.9,-499.3,22','-904.5,-575.6,44','-912.1,-530.7,8','-921.6,-552.2,8','-888.1,-569.3,16',
  ]);
  f.pr=(key,P,wall,road,coll,b)=>{
    if(isTank(b)) return storageTank(b,wall,coll,ht);
    if(garakHall(key,b,wall,coll)) return true; // the open halls of Garak Market
    // The Ichon inline rink is open. Its raised track replaces this building estimate.
    if(key==='-1,11' && P.length===20 && b.k===2 && b.h===10.5 && b.hEst===1 && b.flags===28 &&
       near(P,-395.1,5552.7) && near([P[10],P[11]],-444.6,5523.3)) return true;
    // Seonyudo's former clear water reservoir is an open colonnade.
    // The garden supplies the columns, paths and individual collision shapes.
    if(key==='-14,5' && P.length===8 && b.k===3 && b.h===12 &&
       near(P,-6798.9,2581.7) && near([P[4],P[5]],-6849.6,2586.4)) return true;
    if(key==='11,-13') {
      const site=aewoljeong(P,wall,road,coll,box);
      if(site)pavilion=site;
      return !!site;
    }
    return (key==='1,3'||key==='-1,-3'||key==='-2,-1'||key==='-2,-2')&&
      palaceFootprints.has([Math.round(P[0]*10)/10,Math.round(P[1]*10)/10,P.length].join(','));
  };
  // Leave room for the near facade's 60 cm landing strip even when the
  // mid shell comes from an instanced archetype. Flats get no balconies
  // on short ends. No floor geometry or collision data is transferred.
  f.bal = (coll, P, edges, winding, slabWidth, ax, az) => {
    const reach = winding < 0 ? -.6 : .6;
    for (let i = 0; i < edges.length; i++) {
      const [ux, uz, length] = edges[i];
      if (length < 6 || slabWidth > 0 && Math.abs(ux * ax + uz * az) < .5 && length <= slabWidth * 1.25 || houses.back(reach * uz, -reach * ux)) continue;
      const j = (i + 1) % edges.length;
      const x = P[2*i], z = P[2*i+1], X = P[2*j], Z = P[2*j+1];
      const dx = reach * uz, dz = -reach * ux;
      coll.push({
        pts: [x, z, X, Z, X + dx, Z + dz, x + dx, z + dz],
        x0: Math.min(x, X) + Math.min(0, dx), x1: Math.max(x, X) + Math.max(0, dx),
        z0: Math.min(z, Z) + Math.min(0, dz), z1: Math.max(z, Z) + Math.max(0, dz),
      });
    }
  };
  f.pf=(wc,cx,cz,glass,r,h,norm,ov,giwa,rc,long,k)=>{
    if(norm&&!ov&&!glass&&!giwa)houses.tint(wc,cx,cz,k,h);
    if(rc&&norm&&!ov)paintHill(wc,rc,cx,cz,h,long);
    if(h<18||!norm||ov||giwa)return;
    // Keep actual footprints, rooflines and explicit facade overrides. Reduce
    // saturated procedural brick in the office clusters visible over the gates.
    {
      const westCourt=cx>-545 && cx<45 && cz>-490 && cz<-105;
      const gateEast=cx>60 && cx<255 && cz>-1205 && cz<-946;
      const hospital=cx>1660 && cx<1870 && cz>-1575 && cz<-1250;
      const shops=cx>-213 && cx<-83 && cz>186 && cz<270;
      if(westCourt||gateEast||hospital||shops){
        const tint=glass||gateEast?[.24,.32,.385]:hospital?[.57,.575,.565]:[.47,.455,.42];
        for(let i=0;i<3;i++)wc[i]=wc[i]*.46+tint[i]*(.46+r*.15);
      }
    }
  };
  return f;
}

// Crossing polygons can straddle a road ownership cut. A municipal pair
// needs pavement from both tiles to pass the three height/span checks.
// Reuse only the part of the adjacent ground segment under the crossing.
// Require its actual junction and tangent, also when the tile is rebuilt.
function walkAprons(ways,neighbours,walks) {
  const out=[];
  for(const [x,z,u,v,half,h,,median] of walks)if(median!=null)for(const r of ways) {
    if(!r.o || r.t || r.f>10 || r.w<9 || r.c<1 || r.c>3 || r.pts.length<2)continue;
    for(const end of [false,true]) {
      const [a,b]=r.pts.at(end?-1:0),[c,d]=r.pts.at(end?-2:1);
      const t=(a-x)*u+(b-z)*v,s=(b-z)*u-(a-x)*v;
      if(abs(t)>2*h+.6 || abs(s)>half || abs(s)<r.w*.25)continue;
      const [U,V]=dir([c,d],[a,b]);
      if(abs(U*u+V*v)<.99)continue;
      for(const [A,B,C,D,w,dx,dz,L] of neighbours(a,b)) {
        if(abs(2*w-r.w)>.6 || (end?A:C)!==a || (end?B:D)!==b)continue;
        const X=end?dx:-dx,Z=end?dz:-dz;
        if(X*U+Z*V<.997)continue;
        const l=2*h+.5-t*(X*u+Z*v)+w*abs(X*v-Z*u);
        if(l<.2 || l>L)continue;
        out.push([a-.4*X,b-.4*Z,a+l*X,b+l*Z,2*w]);
        break;
      }
    }
  }
  return out;
}

// Ground only, just under the through ribbons, like a kerb fillet.
// Match their grade. A low junction channel suppresses synthetic paint
// while letting the surveyed dots and crossings use the actual surface.
function junctionSurface(B,[x,z,X,Z,w],ranges) {
  const length=hypot(X-x,Z-z),n=Math.ceil(length/2.5),u=(X-x)/length,v=(Z-z)/length;
  const dy=TB[5][1]-.008,shade=[TB[4][1][0]**2.2,0,0],code=Math.round(w*5)*16;
  const start=B.p.length/3;
  ranges.push(start,start+(n+1)*5,dy);
  for(let i=0;i<=n;i++)for(let j=0;j<=4;j++) {
    const s=length*i/n,t=(.5-j*.25)*w,a=x+u*s-v*t,b=z+v*s+u*t;
    const k=B.v(a,ht(a,b)+dy,b,0,1,0,shade,code,t*.2,s*.2);
    if(i && j)B.q(k-6,k-5,k,k-1);
  }
}

// 한강대교(양녕로, layer 2) 아래의 노량대교 3개 고가. OSM 228476234,
// 1384129336, 228476242 (layer 1). 한강대교 중심축 기준 횡거리 l을
// 공통으로 써서 청크 경계 양쪽을 같은 높이로 잇는다. 종단도는 추정.
// 셋 다 서쪽의 -5,11 청크와 -4,11 청크를 잇는 이음점으로 식별한다.
function olympicJoint([x,z]) {
  return abs(x+1990.6)<.2 && abs(z-5754.9)<.2 ||
         abs(x+1996.6)<.2 && abs(z-5769.7)<.2 ||
         abs(x+2003.1)<.2 && abs(z-5778.8)<.2;
}
function olympicDeck(P,Y,joint) {
  const end = joint === 0 ? P.length-1 : 0;
  const east = P[end][0] > P[joint][0];
  // 교차부 수평 구간과 접속 경사를 40 m 길이의 포물선으로 연결한다.
  const distance = ([x,z]) => {
    const l = (x+1916.5)*.88602 + (z-5854.8)*.46365;
    const d = east ? l-50 : -133-l;
    return d < 20 ? max(0,d+20)**2 / 80 : d;
  };
  // NGII A2 surface differences at the crossing have a median near 7.5 m.
  // Fit that separation to the existing bridge crest in the game datum.
  const D = distance(P[end]), deck = 11.75;
  if (D < 200) return;
  const k = (Y[end]-deck-.056*D)/(D*D);
  for (let i=0;i<P.length;i++) {
    const d = distance(P[i]);
    Y[i] = deck + d*(.056+k*d);
  }
}

const ramp=(s,L)=>s<=0?0:s<L?s*s/(2*L):s-L/2;

// Westbound Olympic Expressway passes beneath all six Hangang railway tracks.
// NGII A2 A223AD000971, 973, 975, 977, 979 are ground links falling about
// 0.35 m eastward here. Estimate absolute levels in the game datum, leaving
// the rail deck, adjoining ramps and the main bridge crossing unchanged.
function noryangWest(P,Y) {
  const a=P[0], b=P.at(-1);
  if (!(near(a,-2581.7,5498.4) && near(b,-2819.2,5417.8) ||
        near(a,-2514.4,5544.9) && near(b,-2581.7,5498.4) ||
        near(a,-1990.6,5754.9) && near(b,-2514.4,5544.9))) return;
  // Parabolic transitions bound the climb across the coarse riverbank DEM.
  for (let i=0;i<P.length;i++) {
    const [x,z]=P[i], t=(x+1916.5)*.88602 + (z-5854.8)*.46365, d=t+680;
    if (t<=-900 || t>=-460) continue;
    const y=18.11-.0031*d+.0611*ramp(d+5,22)-.085*ramp(d-138,52);
    const u=min(1,(t+900)/40,(-460-t)/20);
    Y[i]+=(y-Y[i])*u*u*(3-2*u);
  }
}

// Spread the 4.4 m lane to the adjoining 10.1 m cross sections.
// The inside shoulder meets the main road at A223AD681336.
const flare=x=>2.85*max(0,1-abs(x+1985.4)/28,1-abs(x+2339.3)/35);
function nodeulSpur(B,ranges,j,b,h,a,slope) {
  const P=B.p,i=ranges[j],n=ranges[j+1],dy=ranges[j+2];
  const Q=[],Y=[],base=[],cap=[];
  for(let k=i;k<n;k+=2){
    const q=3*k;
    let x=.5*(P[q]+P[q+3]),z=.5*(P[q+2]+P[q+5]),u=(P[q]-x)/2.2,v=(P[q+2]-z)/2.2;
    if(k===i){x=-1985.4;z=5820.3;u=b.ux;v=b.uz;}
    if(k===n-2){x=-2339.3;z=5691.2;u=.402;v=-.916;}
    const d=(x-b.x1)*b.uz-(z-b.z1)*b.ux+b.off[0],s=(x-b.x1)*b.ux+(z-b.z1)*b.uz;
    const hw=2.2+flare(x);
    for(let t=0;t<2;t++) {
      const p=q+3*t;
      const edge=t ? -max(hw,2.2+min(.98,max(0,(-x-2187)*.04))) : hw;
      const X=P[p]=x+u*edge,Z=P[p+2]=z+v*edge;
      const low=ht(X,Z)+dy;
      // Ease the last 38 mm onto the centre vertex of the three-column
      // continuation. The two edge heights span a dip in the DEM there.
      const y=P[p+1]=max(low,h+(s-a)*slope+.02-.066*(d-28))-.038*max(0,min(1,(-x-2315)/23));
      if(!t && d<81){
        Q.push([X,Z]);Y.push(y);
        base.push(min(-.15,low-dy-y-.18));cap.push(max(0,min(.58,(79-d)*.07)));
      }
    }
    if(d<96)ranges[j]=k+2;
  }
  if(Q.length>1)extrude(B,Q,Y,[[0,-.12],[0,cap],[.18,cap],[.18,base]],TB[8]);
}
function nodeulStation([x,z]) {
  const s=(x+1982.4)*.847+(z-5830.3)*.532;
  // 서쪽 굽이에서는 접선도 따라 돌려 양방향 동일 단면을 유지한다.
  const west=(x+2025)*.947+(z-5810)*.321-48;
  return s+(west-s)*min(1,max(0,(-s-32)/40));
}
const nodeulJoint = ([x,z]) => abs(x+1985)<4 && abs(z-5832)<4;
const nodeulSpan = (a,b) => nodeulJoint(a) && abs(b[0]+1712)<=12 && abs(b[1]-6003)<=2;

// NGII B2 via V-World WFS (KOGL Type 1), B223AD681047/051 and
// B223AD681447/449. Overlapping 11 m decks need the same paint at
// each world point. Keep the two one-way road surfaces and traffic.
function nodeulPaint({pos,uv,col,detail},rows) {
  const centre=i=>[(pos[3*i]+pos[3*i+3])*.5,(pos[3*i+2]+pos[3*i+5])*.5];
  const spans=rows.filter(([i,j])=>{
    if(detail[i]!==889 || detail[j-1]!==889)return false;
    const a=centre(i),b=centre(j-2);
    return nodeulSpan(a,b) || nodeulSpan(b,a);
  });
  if(spans.length!==2)return;
  // B2 cross section in metres: yellow at +/-0.93, lane lines at
  // +/-3.9, edges at +/-6.9. The median field stores 5 cm steps plus
  // one. Set the two-way double-line bit so ordinary roads retain
  // the standard centre spacing and one-way bus medians stay separate.
  const median = 1 + 18, solidBothWays = 5;
  for(const [i,j] of spans)for(let k=i;k<j;k++) {
    const x=pos[3*k]+1929,z=pos[3*k+2]-5868;
    uv[2*k]=(.843*z-.538*x-.22)*.2;
    uv[2*k+1]=(.843*x+.538*z)*.2;
    detail[k]=74*16+8+2/32;
    col[3*k]=-col[3*k]-(median*512+solidBothWays)/4;
    col[3*k+2]=Math.round(col[3*k+2])|32;
  }
}
// Hangang south, local station along the deck and offset from its bent
// centreline. Only the two ground turns and the continuation to the west.
// Leave both Nodeul viaducts and the through streets on their own grades.
function bankRamps(B,ranges,b) {
  const P=B.p, [, [a,h], [end,top]]=b.grade, slope=(top-h)/(end-a);
  const at=(i,x,z,tol=3)=>hypot(P[i*3]-x,P[i*3+2]-z)<tol;
  let entry;
  for(let j=ranges.length-3;j>=0;j-=3) {
    const i=ranges[j],n=ranges[j+1];
    if((n-i)%2===0 && n-i>30 && at(i,-1985.4,5820.3,5) && at(n-1,-2339.3,5691.2,5) &&
       abs(hypot(P[i*3]-P[i*3+3],P[i*3+2]-P[i*3+5])-4.4)<.1) {
      nodeulSpur(B,ranges,j,b,h,a,slope);
      continue;
    }
    if((n-i)%3 || n-i<9)continue;
    const w=hypot(P[i*3]-P[i*3+6],P[i*3+2]-P[i*3+8]);
    // At the two eastern exits share the end sections with c_-4_12.
    // A common centre alone leaves a wedge along the outer lane at mid LOD.
    const cut=abs(w-13)<.05 && at(n-2,-1709.9,6009.5,.5) ? [n-2,-1603.8,6044.2,-6.5] :
      abs(w-14.6)<.05 && at(i+1,-1701.5,6003.4,.5) ? [i+1,-1583.3,6043.7,7.45] : null;
    if(cut) {
      const [mid,x,z,d]=cut,q=3*mid,[u,v]=dir([P[q],P[q+2]],[x,z]);
      for(const t of [-1,1]) {
        const p=q+3*t;
        P[p]=P[q]-v*d*t;P[p+2]=P[q+2]+u*d*t;
        P[p+1]=ht(P[p],P[p+2])+ranges[j+2];
      }
    }
    const east=abs(w-14.7)<.1 && at(i+1,-1885,5884) && at(n-2,-1907,5854);
    const west=abs(w-10)<.1 && at(i+1,-1939,5835) && at(n-2,-1985.4,5820.3);
    if(!east&&!west)continue;
    // The two tile owners extrapolate different normals at the same
    // cut. Share the whole section at both LODs, not just the centre.
    const seam=n-3;
    if(!east)for(let t=0;t<3;t++) {
      P[(seam+t)*3]=-1985.4+5.05*(1-t)*b.ux;
      P[(seam+t)*3+2]=5820.3+5.05*(1-t)*b.uz;
    }
    // Keep the original pavement fit on either end. Continue the deck
    // grade through both openings. Flatten the crossfall over 21 m on
    // the western descent. Its inside edge meets the bank first.
    let last=i,fit=i;
    for(let k=i;k<n;k+=3) {
      const mid=k*3+3,x=P[mid]-b.x1,z=P[mid+2]-b.z1;
      const station=x*b.ux+z*b.uz, d=x*b.uz-z*b.ux+b.off[0];
      if(d>91)break;
      if(east && d< -35)fit=k+3;
      for(let t=0;t<3;t++) {
        const p=(k+t)*3;
        let s=(P[p]-b.x1)*b.ux+(P[p+2]-b.z1)*b.uz;
        // The coarse western bend cuts inside the A2 outer wheel path.
        if(west && !t) {
          const shift=max(0,4.1-s)*max(0,1-abs(d-28)/19);
          P[p]+=shift*b.ux;P[p+2]+=shift*b.uz;s+=shift;
        }
        const l=(P[p]-b.x1)*b.uz-(P[p+2]-b.z1)*b.ux+b.off[0];
        const f=min(1,max(0,(d-28)/21));
        const rise=h+(s+(station-s)*f-a)*slope+.02-(t===2 ? .105 : .066)*max(0,l-28);
        P[p+1]=max(P[p+1]+(east && k>i ? .03 : 0),rise);
        // The two-column continuation needs a level section at the cut.
        if(west && t===2 && d>53)P[p+1]+=(P[p-2]-P[p+1])*min(1,(d-53)/11);
      }
      last=k+3;
    }
    // Also apply the 3 cm clearance over the intersecting footway to
    // any extra eastern vertices generated by fitPavement.
    if(fit>i) {ranges[j+1]=fit;ranges[j+2]+=.03;}
    else ranges.splice(j,3);
    // Close the western embankment with tapered parapets. These faces
    // use the same geometry for the rendered road and the collider.
    if(east)entry=[i,n];
    else for(const side of [1,-1]) {
      const Q=[],Y=[],base=[],cap=[];
      for(let k=i;k<last;k+=3) {
        const p=(k+1-side)*3,x=P[p],z=P[p+2],y=P[p+1];
        const d=(x-b.x1)*b.uz-(z-b.z1)*b.ux+b.off[0];
        if(d<26 || d>(side>0?80:52))continue;
        Q.push([x,z]);Y.push(y);
        base.push(min(-.15,ht(x,z)-y-.18));
        cap.push(max(0,min(.58,(d-25)*.2,((side>0?79:49)-d)*.07)));
      }
      const profile=[[0,-.12],[0,cap],[side*.18,cap],[side*.18,base]];
      if(Q.length>1)extrude(B,Q,Y,side>0?profile:profile.reverse(),TB[8]);
    }
  }
  // The signalised approach has one diverging lane on its right. Keep
  // the inner edge open where the straight-through carriageway overlaps.
  if(entry)return ({col,pos})=>{
    for(let k=entry[0];k<entry[1];k+=3) {
      const x=pos[k*3+3]-b.x1,z=pos[k*3+5]-b.z1;
      const s=x*b.ux+z*b.uz;
      for(let t=0;t<3;t++) {
        const p=(k+t)*3;
        // Drop just TURN (bit 8) from the packed red channel.
        if(col[p]<0 && (Math.floor(-4*col[p])&256)) {
          const red=col[p]+64;
          col[p]=red>-.25 ? -red : red;
        }
        col[p+1]=t===2 ? 0 : t ? min(1,max(0,(b.junctionEnd-s)*.3)) : 1;
      }
    }
  };
}

// A2 lane elevations relative to the parallel ground link, not absolute
// game heights. Keep the grade at the shared eastern joint, taper each
// deck independently and land both on the DEM before the merge (estimate).
function nodeulApproach(P,Y) {
  const west=nodeulJoint(P[0]);
  for(let i=0;i<P.length;i++){
    const s=-nodeulStation(P[i]);
    const profile=21.38-.075*s+(west ?
      .0355*ramp(s-30,20)+.0535*ramp(s-125,40) :
      .051*ramp(s-2.5,16)+.004*ramp(s-125,35)+.045*ramp(s-207,38));
    const t=min(1,max(0,(s-(west?175:226))/40));
    Y[i]=profile+(ht(...P[i])+TB[5][1]+.005-profile)*t*t*(3-2*t);
  }
}

// Cheongdam north, OSM 202271436/437/438 and 1590343352/54 (layer 3).
// The southbound loop crosses above both main carriageways instead of
// joining the deck. Retain it when trimming the duplicate bridge roads.
const near = (p,x,z) => abs(p[0]-x)<.2 && abs(p[1]-z)<.2;
const loop = P => near(P[0],7863.5,3776.3) && near(P.at(-1),7765.5,4001.7);
const cdStation = ([x,z]) => (x-7443.7)*.33583 - (z-4939.5)*.94192;
// 청담대교 북단 c_15_7. 상판의 8 m 연장부 아래에서 능동로 진출로
// 바깥 가장자리로 폭을 줄인다. 폭과 경사는 워커 차도 경계에 맞춘 추정치.
// sB에서 잰 거리, 만곡축 기준 좌우 경계, 상판 끝 대비 높이(m).
function cheongdamJoin(B, d) {
  const {x1,z1,ux,uz,sB,yB,w}=d;
  const shift=d.off?.[sB] ?? d.curve?.at(-1)?.[1] ?? 0;
  const asphalt=TB[4][0].map(v=>v**2.2), concrete=TB[8];
  function strip(rows, guard) {
    let prev;
    const edge=[], ys=[];
    for (const [t,left,right,rise] of rows) {
      const s=sB+t, y=yB+rise, start=B.p.length/3;
      for (const l of [left,right]) {
        const o=l+shift, x=x1+s*ux-o*uz, z=z1+s*uz+o*ux;
        B.v(x,y,z,0,1,0,asphalt,0,l*.2,t*.2);
        B.v(x,y-1.38,z,0,-1,0,concrete,-1,0,0);
        if (l===right) { edge.push([x,z]); ys.push(y); }
      }
      if (prev!=null) {
        B.q(prev,start,start+2,prev+2);
        B.q(prev+1,prev+3,start+3,start+1);
      }
      prev=start;
    }
    if (guard) extrude(B,edge,ys,[[0,-1.38],[0,.95],[.22,.95],[.22,-1.38]],concrete);
  }
  // 기존 상판과 진출로보다 약간 낮게 두어 포장면이 겹쳐 깜빡이지 않게 한다.
  strip([[-.1,7.7,w/2,-.02],[8,7.7,w/2,-.08],[24,7.8,12.8,-.1],
    [42,7.9,8.9,-.1],[52,8,8.2,-.08]],true);
  // 강변북로 양방향이 서쪽으로 휘며 벌어지는 중앙부의 폭 1 m 안쪽 틈.
  strip([[-.1,-6,-4,-.07],[8,-8.5,-6.7,-.08],[18,-12.5,-10.4,-.07],
    [24,-15.3,-13.3,-.07]]);
}
// Gangbyeonbuk-ro, NGII A2 via VWorld, Oct 2023. A2238C800394..397
// fall by about 0.1 m across the 27 m span, 324..327 and 331..334
// stay near 17.5 to 18 m at the split. The vertical datum differs from
// the game. Estimate each joint from the adjacent through lanes and
// retain the other endpoints, including the lower ramp under the loop.
function bankGrade(P,Y) {
  const a=P[0], b=P.at(-1);
  const west=near(a,-3487.3,2912.8) && near(b,-3468.3,2930.6);
  const split=near(a,-3468.3,2930.6);
  const feeder=split && near(b,-3398.8,2983.9);
  const north=near(a,-2201.3,4357.3) && near(b,-2173.4,4511);
  if (!(west || feeder || split && near(b,-3415.8,3000.8) ||
        north || near(a,-2173.4,4511) && near(b,-2163.6,4535.9))) return false;
  const joint=west || split ? 18.63 : 18.55;
  const start=west ? Y[0] : joint, end=split ? Y.at(-1) : joint;
  const d=[0];
  for(let i=1;i<P.length;i++) d.push(d[i-1]+dir(P[i-1],P[i])[2]);
  for(let i=0;i<P.length;i++) {
    let t=d[i]/d.at(-1);
    // Ease into the descent past the shared asphalt at the split.
    if (feeder) {
      const u=max(0,t-.24);
      t=.1*t+.9*(u<.12 ? u*u/.24 : u-.06)/.70;
    }
    Y[i]=start+(end-start)*t;
  }
  return true;
}

// Mapo north, shared Gangbyeonbuk-ro split in c_-7_6. The four A2
// through lanes at the crossing are 11.96 to 12.18 m above datum
// (A2238C800131 to 134, NGII via VWorld). Keep the other joints fixed.
function riverJoins(P,Y) {
  const last=P.length-1, a=P[0], b=P[last];
  if (near(a,-3256.8,3273.4) || near(b,-3256.8,3273.4)) {
    const rev=near(b,-3256.8,3273.4), fork=near(b,-3017.8,3229.3);
    const dist=[0];
    for (let i=1;i<=last;i++) dist.push(dist[i-1]+dir(P[i-1],P[i])[2]);
    const L=dist[last], far=Y[rev?0:last];
    for (let i=0;i<=last;i++) {
      const d=rev?L-dist[i]:dist[i];
      // The short west span needs all its length to descend. The split
      // stays level to the opposite parapet, then diverges down the ramp.
      const t=rev ? d/L : max(0,(d-72)/(fork?78:L-72));
      if (fork && t>1) continue;
      Y[i]=12.1+((fork?Y[i]:far)-12.1)*(rev?t*t*.25+.75*t:t*t*(3-2*t));
    }
    return true;
  }
  // Wonhyo continues as a flyover on both sides of the c_-5_8 / c_-5_7
  // seam. Anchor the four adjoining directions to the shared crest.
  if (!han[9]) return false;
  const joint=p=>near(p,-2273.6,3989.3)||near(p,-2264.6,4005.5)||
    near(p,-2270.1,3995.9)||near(p,-2267.3,4000);
  const first=joint(a);
  if (!first && !joint(b)) return false;
  const d=han[9], end=first?last:0, far=Y[end];
  const s=([x,z])=>(x-d.x1)*d.ux+(z-d.z1)*d.uz;
  const L=s(P[end])-1400;
  for (let i=0;i<=last;i++) {
    const t=L>0?max(0,min(1,(s(P[i])-1400)/L)):0;
    Y[i]=d.yB+(far-d.yB)*t*t*(2-t);
  }
  return true;
}

// Banpo-daero crosses over the westbound carriageway of Olympic-daero
// which clears the Jamsu rotary approach below. Heights are game estimates.
function banpoGrade(P, Y, b) {
  if (!b) return false;
  const head=P[0], tail=P.at(-1);
  const smooth=t=>(t=max(0,min(1,t)),t*t*(3-2*t));
  if (near(head,1836,6216.8) && near(tail,1618.6,6346.7)) {
    for (let i=1;i<P.length-1;i++) {
      const [x,z]=P[i], u=(x-b.x1)*b.uz-(z-b.z1)*b.ux;
      Y[i]=17.15+(Y[0]-17.15)*smooth((-14-u)/15.5)+.65*smooth((u-12)/53)
        -2.5*smooth((u-65)/45)+(Y.at(-1)-15.3)*smooth((u-110)/92);
    }
    return true;
  }
  const north=near(head,1830.2,6254.7) && near(tail,1793.5,6160.9);
  if (!north && !(near(head,1780.4,6165.9) && near(tail,1816.8,6264.9))) return false;
  // Ease both carriageways into the middle of their own half of the deck.
  for (const p of P) {
    const x=p[0]-b.x1,z=p[1]-b.z1;
    const d=((north?-7:7)-x*b.uz+z*b.ux)*smooth((x*b.ux+z*b.uz-60)/65);
    p[0]+=d*b.uz; p[1]-=d*b.ux;
  }
  return true;
}

// Ramps and approaches of Seongsu Bridge: red steel girders under a concrete parapet. Photographs of October 2022,
// commons.wikimedia.org/wiki/File:Seongsu_Bridge1.jpg to Seongsu_Bridge5.jpg (Glabb, CC BY-SA 4.0, used for
// measuring only). Approximate linear RGB.
const SEONGSU_RED=[136,28,28].map(v=>(v/255)**2.2);
const steelRamp=r=>r.c===1 && r.w>10 || r.c===0 && r.w<8;
// Slips and approaches in the paint of their bridge: x, x, z, z around it, sRGB.
// Hannam, Yeongdong, Jamsil (photographs named in public/app-ext/han-parts.js).
const SLIPS=[[2790,3520,3960,4670,117,150,67],[6690,7230,3600,4590,58,84,116],[9690,10410,4190,5240,150,156,122]];
function slipPaint(P,r) {
  if (!steelRamp(r)) return;
  const s=SLIPS.find(([a,b,c,d])=>[P[0],P.at(-1)].some(([x,z])=>x>a && x<b && z>c && z<d));
  return s && s.slice(4).map(v=>(v/255)**2.2);
}
function seongsuRamp(P,r) {
  if (!steelRamp(r)) return false;
  const inside=([x,z])=>x>4770 && x<5440 && z>2700 && z<3830;
  return inside(P[0]) || inside(P.at(-1));
}
function localOverpass(P, Y, r, crossing) {
  if (P[0][0] < -5800 && P[0][0] > -6100 && P[0][1] > 3600 && P[0][1] < 4000 && yeouiGrade(P,Y,r,ht,TB[5][0])) return;
  if (P.approach) return supportSpan(P, Y, ht, TB[5][0]);
  // Sinuiju. Keep the carriageway inside the shared railway truss.
  // w218437324 is 2.33 to 2.52 m off its centre line.
  if (crossing && !crossing.bores && r.c === 1 && P.every(([x,z]) => {
    const a=x-crossing.x, b=z-crossing.z;
    return abs(a*crossing.c+b*crossing.s)<485 && abs(b*crossing.c-a*crossing.s+2.45)<.48;
  })) return Y.fill(crossing.y);
  if (P[0][0]>1750 && P[0][0]<1850 && P[0][1]>6100 && P[0][1]<6300 &&
      banpoGrade(P,Y,han[13])) return;
  if (han[15] && donghoGrade(P,Y,han[15])) return;
  if (sadangGrade(P, Y, r, ht, TB[5][0])) return;
  if (P[0][0]>-1080 && P[0][0]<-900 && P[0][1]>=5100 && P[0][1]<5230) ichonGrade(P,Y);
  if (P[0][0]>-3490 && P[0][0]<-2170 && bankGrade(P,Y)) return;
  if (P[0][0]>-3320 && P[0][0]<-1980 && riverJoins(P,Y)) return;
  if (P[0][0]>7300 && P[0][0]<8200) return; // Cheongdam: surveyed, scripts/lib/viaduct-controls.mjs
  const last=P.at(-1);
  // Jamsil side road. Spread the old 9 m step over the complete
  // southern feeder. Keep the Olympic Expressway below it (estimated).
  const joint=([x,z])=>abs(x-10992.7)<.2 && abs(z-4797)<.2;
  const feeder=joint(last) && abs(P[0][0]-11072.2)<.2;
  if (feeder || joint(P[0]) && abs(last[0]-10980.06)<.2) {
    const dist=[0];
    for(let i=1;i<P.length;i++) dist.push(dist.at(-1)+dir(P[i-1],P[i])[2]);
    const a=feeder?Y[0]:27.2, b=feeder?27.2:28.73;
    for(let i=0;i<P.length;i++) Y[i]=a+(b-a)*dist[i]/dist.at(-1);
    return;
  }
  // 광진교 북단 c_23_4. 마스킹 후 남은 합류로 끝 36m가 지상 본선에
  // 포개진다. 높은 쪽의 측벽이 차선을 가로막지 않게 양쪽 가장자리 중
  // 낮은 지형에 맞춘다. 다른 길이나 이전 마스크의 긴 구간에는 적용하지 않는다.
  if (abs(last[0]-11514.5)<.2 && abs(last[1]-2249)<.2 &&
      abs(P[0][0]-11550.25)<1 && abs(P[0][1]-2253.94)<1) {
    const [ux,uz] = dir(P[0],last);
    for (let i=0;i<P.length;i++) {
      const [x,z]=P[i], dx=-uz*3.75, dz=ux*3.75;
      Y[i]=min(Y[i],ht(x+dx,z+dz)-.3,ht(x-dx,z-dz)-.3);
    }
    return;
  }
  if (olympicJoint(P[0])) return olympicDeck(P,Y,0);
  if (olympicJoint(P.at(-1))) return olympicDeck(P,Y,P.length-1);
  const a = P[0][0] < P.at(-1)[0] ? 0 : P.length - 1, b = P.length - 1 - a;
  if (r.w===7 && nodeulJoint(P[b]) && (abs(P[a][0]+2339.3)<.2 || abs(P[a][0]+2245.9)<.2)) {
    return nodeulApproach(P,Y);
  }
  // 한강대교 남단 교차로를 가로지르는 고가차도 두 방향. 지형 평균에 따른
  // 처짐으로 17.5 m 차도 위에 20 m짜리 상판이 걸렸다. 양 끝의 기존 이음 높이를
  // 유지하면서 교차부 노면을 24.9 m로 올린다 (상판 밑 1.38 m 제외 순고 5 m 이상).
  if (!nodeulSpan(P[a],P[b])) return;
  // Use a single height across the overlap. The eastbound cut is
  // 17 m before the other deck lands on the rising through road.
  for (let i = 0; i < Y.length; i++) {
    if (i===b) continue;
    const s = nodeulStation(P[i]);
    const t = max(0,min(1,(s-140)/172.6));
    const rise = 21.38 + s * .075;
    const end = 24.9 - 1.59*t*t*(3-2*t) + .017*ramp(s-308.6,8);
    const k = max(0, .8 - abs(rise - end));
    Y[i] = min(rise, end) - k*k / 3.2;
  }
}

// 폴리라인 위 거리 s의 점, 방향, 높이
function along(P, Y, s) {
  let i = 1, acc = 0;
  for (; i < P.length - 1; i++) { const L = dir(P[i - 1], P[i])[2]; if (acc + L >= s) break; acc += L; }
  const [ux, uz, L] = dir(P[i - 1], P[i]), t = min(1, max(0, (s - acc) / L));
  return [P[i - 1][0] + ux * L * t, P[i - 1][1] + uz * L * t, Y[i - 1] + (Y[i] - Y[i - 1]) * t, ux, uz];
}
// 터널 천장 높이: 땅까지 깊이 d에서 덮개 .7 m를 뺀 값, 2.9 m(작은 차가 지나는 높이) ~ 6.1 m
const tH = d => min(6.1, max(2.9, d - .7));
// 폴리라인의 거리 a ~ b 구간을 4 m 간격 점으로
function cut(P, Y, a, b) {
  const n = max(1, ceil((b - a) / 4)), Q = [], H = [];
  for (let k = 0; k <= n; k++) { const v = along(P, Y, a + (b - a) * k / n); Q.push([v[0], v[1]]); H.push(v[2]); }
  return [Q, H];
}
const plen = P => { let L = 0; for (let i = 1; i < P.length; i++) L += dir(P[i - 1], P[i])[2]; return L; };
// 상판,계단 점을 1 m 간격으로 (extrude, ribbon이 노면 높이를 점마다 읽음)
function dense(P, Y, step) {
  const L = plen(P), n = max(1, ceil(L / step)), Q = [], H = [];
  for (let k = 0; k <= n; k++) { const a = along(P, Y, L * k / n); Q.push([a[0], a[1]]); H.push(a[2]); }
  return [Q, H];
}

// 워커 extrude와 같은 정점 규약(B.v(x, y, z, 법선, 색, det, u, v), B.q)으로 점마다 높이 Y를 받는 판
const segN = (P, i) => { const [ux, uz] = dir(P[i ? i - 1 : 0], P[i + 1 < P.length ? i + 1 : i]); return [-uz, ux]; };
// surfaceDetail: the same masonry finish as -1, but sheltered from snow.
const COVERED_FLOOR = -.75;
function extrude(B, P, Y, prof, col, codes) {
  for (let e = 0; e + 1 < prof.length; e++) {
    // 높이(ya, yb)는 수 또는 점마다의 배열 (옹벽 윗선처럼 땅을 따라가는 단면)
    const [oa, ya] = prof[e], [ob, yb] = prof[e + 1], [ny, n0] = dir([oa, ya.at ? ya[0] : ya], [ob, yb.at ? yb[0] : yb]), no = -n0;
    let prev = -1, arc = 0;
    for (let i = 0; i < P.length; i++) {
      if (i) arc += dir(P[i - 1], P[i])[2];
      const [nx, nz] = segN(P, i), [px, pz] = P[i], fnx = nx * no, fnz = nz * no, k = .72 + .16 * ny + .1 * abs(fnx), sh = col.map(v => v * k);
      const V = (o, y, u) => B.v(px + nx * o, Y[i] + (y.at ? y[i] : y), pz + nz * o, fnx, ny, fnz, sh, typeof codes === 'number' ? codes : codes ? codes[i] : -1, u, arc);
      const va = V(oa, ya, 0), vb = V(ob, yb, 1);
      if (prev >= 0) B.q(prev, prev + 1, vb, va);
      prev = va;
    }
  }
}

// c_-2_10 이촌동. 이촌 지하차도 동쪽 진입로와 분기점 사이 91 m가
// 청크에서 빠졌다. NGII A2 A2238C800579/580, 583/584 (VWorld)의
// 차로 사이로 잇고, 남쪽 병행 두 차로(589/590)의 폭도 맞춘다(폭 추정).
function ichonFork(ways) {
  // 지상 띠가 끝에서 2.2 m 연장된다. 진입로 위를 덮지 않도록 그만큼 물린다.
  ways.push({c:0,w:8.6,o:1,pts:[[-781,5267.5],[-800,5259.4],[-835,5242.7],[-862,5230.2]]});
}
// 이촌동. NGII A2 A2238C800050은 587/588 위로 약 6.5 m 높게
// 건넌다. 청크 이음점과 양끝은 게임 지형 기준, 사이 종단은 추정.
const ichonUpper = p => near(p,-1076.7,5100) || near(p,-1003.4,5167.3);
function ichonLevels(ways) {
  for (const r of ways) {
    if (r.c!==0) continue;
    const a=r.pts[0];
    if (near(a,-664.6,5335.7) && r.w===13.5) r.w=12.5;
    if (near(a,-746.5,5297.5)) {
      r.w=8.6;
      r.pts=[[-666.4,5339],[-708,5317.5],[-750,5296.05],[-820,5264.3],[-903.5,5228]];
    }
    // 587/588의 빠진 길을 두 차로로 잇고, 지형이 함몰된 곳은 낮은 상판으로 건넌다.
    if (near(a,-903.5,5228) || near(a,-1006.4,5182.8)) {
      if (near(a,-1006.4,5182.8)) {
        r.pts=[a,[-1095.2,5141.4],[-1103.7,5137.4]];
        ways.push({c:0,w:8.6,o:1,pts:[r.pts.at(-1),[-1120,5129.8],[-1150,5113.6],[-1210,5083.5]]});
      }
      Object.assign(r,{w:8.6,b:true,x:true,l:3});
    }
    if (near(a,-1000,5185.8) || near(a,-993.2,5188.8) || near(a,-963.22,5185.35) || near(a,-1032.9,5155.7)) {
      // Retire only the duplicated stubs. Preserve the other way indices
      // already referenced by the worker junction grid.
      r.pts=[a]; r.c=9;
    }
  }
}
function ichonGrade(P,Y) {
  if (near(P[0],-903.5,5228) || near(P[0],-1006.4,5182.8)) {
    const east=near(P[0],-903.5,5228), a=east ? 13.5 : 11.6;
    // The eastern half sags under the ramp above it.
    for (let i=0;i<P.length;i++) { const d=P[i][0]-P[0][0]; Y[i]=a+d*(east ? .01846 : .001)-(east ? .45*Math.sin(Math.PI*Math.min(1,Math.max(0,-d/102.9))) : 0); }
    return;
  }
}
// Three southbound surface ribbons meet beside the Jamsu cut. Pin only
// the inner edge inside the 3.70 to 4.10 m retaining wall, including one row
// past each end. Interpolate along the same row to keep the road grade.
function trimJamsu(p,rows) {
  const [ux,uz,L]=dir([1864.8,6372.3],[1887.2,6430.1]);
  const taper=[];
  for (const [start,n,stride] of rows) for (let k=1;k<=n;k++) {
    const i=start+k*stride-3, x=p[i]-1864.8, z=p[i+2]-6372.3;
    const s=ux*x+uz*z, d=3.88-(ux*z-uz*x);
    if (s< -4 || s>L+16 || d<=0) continue;
    const t=d/(ux*(p[i-1]-p[i+2])-uz*(p[i-3]-p[i]));
    // The wall ends abruptly. Ease only the paint back to the full
    // carriageway over 12 m, keeping the entire paved shoulder.
    if(s>L+4) {
      const q=(s-L-4)/12;
      if(t>0 && t<.65)taper.push([i/3*2,t*(1-q*q*(3-2*q))]);
      continue;
    }
    if (t>0 && t<1) for (let j=i;j<i+3;j++) p[j]+=t*(p[j-3]-p[j]);
  }
  return taper;
}

// 우면산터널. 새 북쪽 램프의 두 축은 약 8.5 m 떨어져 있다.
// 일괄 부여된 11 m 폭을 그대로 그리면 이웃 굴의 벽이 차로까지 들어온다.
// https://ko.wikipedia.org/wiki/우면산터널 의 왕복 4차로와 유효폭을 참고해
// 각 굴에 두 차로를 그린다. 도색 폭 6.7 m는 추정치다.
function umyeon(P) {
  const p=P.at(-1);
  if (near(p,3019.2,9305.9) || near(p,3562.3,11328.9)) return 1;
  return near(P[0],3011.2,9308.9) || near(p,3011.2,9308.9) ? -1 : 0;
}

// 지상의 바깥 옹벽과 굴 중심선은 그대로 두고, 이웃 차로로 나온 안쪽 벽만
// 두 축의 중간으로 모은다. 양쪽 갓길에서 폭을 줄여 도색 간격은 유지한다.
// Bores closer than their width: bring everything past the middle of the two axes back to it (tunnel-pairs.js).
function splitBores(B, start, P, pair) {
  for (let j = start; j < B.p.length; j += 3) {
    const x = B.p[j], z = B.p[j + 2]; let bd = 1e9, o = 0, u;
    for (let i = 1; i < P.length; i++) {
      const [ux, uz, L] = dir(P[i - 1], P[i]), dx = x - P[i - 1][0], dz = z - P[i - 1][1], s = dx * ux + dz * uz, c = max(0, min(L, s)), d = hypot(dx - ux * c, dz - uz * c);
      if (d < bd) { bd = d; o = dz * ux - dx * uz; u = [ux, uz, s - c]; }
    }
    if (o * pair.side <= 0 || abs(u[2]) > 3) continue;
    const ax = x + u[1] * o, az = z - u[0] * o, lim = pair.near(ax, az), k = abs(o) - lim;
    if (k > 0) { B.p[j] = x + u[1] * k * pair.side; B.p[j + 2] = z - u[0] * k * pair.side; }
  }
}

// Metres behind an open-hillside mouth before the hill is deep enough for the full height. A street over that
// stretch keeps the ground as it is: only the portal's own 13.4 m roof then.
function hoodLength(P, Y, e, ways) {
  const L = plen(P); let n = 13.4;
  for (; n < min(46, L / 2); n += 3) { const a = along(P, Y, e ? L - n : n); if (ht(a[0], a[1]) - a[2] >= 6.8) break; }
  if (n > 13.5) for (let s = 13.4; s < n; s += 3) {
    const [x, z] = along(P, Y, e ? L - s : s);
    if (ways.some(r => r.c <= 3 && r.pts.some((p, i) => i && segD(x, z, r.pts[i - 1], p) < r.w * .5 + 4))) return 13.4;
  }
  return n;
}

// The streets that may run over a mouth: not the one that leads into it, however wide it is.
const past = (ways, m) => ways.filter(r => !r.pts.some(p => hypot(p[0] - m[0], p[1] - m[1]) < 6));

function pairBores(B, start, side, half) {
  for (let j=start; j<B.p.length; j+=3) {
    const x=B.p[j], z=B.p[j+2];
    if (z>9552) continue;
    const L=3070.1+min((z-9463.2)*57/149.3,(z-9463.2)*13.1/51.2,13.1-(z-9514.4)*.8/33.9);
    const R=3078.1+min((z-9460.2)*57/149.3,(z-9460.2)*17.7/63,17.7+(z-9523.2)*.9/27);
    const mid=(L+R)*.5, axis=side>0 ? R : L;
    const slope=side>0 ? (z<9460.2 ? 57/149.3 : z<9523.2 ? 17.7/63 : .9/27) : (z<9463.2 ? 57/149.3 : z<9514.4 ? 13.1/51.2 : -.8/33.9);
    const scale=hypot(1,slope), reach=half*scale;
    const span=side*(axis-mid)+.09, cut=max(0,reach-span);
    const t=side*(x-axis), w=3.5*scale;
    const k=min(1,max(0,(abs(t)-w)/(reach-w)));
    if(t<0) B.p[j]+=side*cut*k;
  }
}

// 우면산터널 북쪽. 지상 도로 중심선은 바깥이지만 차도 가장자리가 진입로를
// 덮어 차가 4 m 위로 올라간다. 7.8 m 램프 양쪽 옹벽 가운데(축에서 4.35 m)를
// 이은 영역만 뺀다. 횡단보도 대체 판정이 바뀌지 않도록 HD 도색 후에 자른다.
function openUmyeon(road, deckStart, end) {
  const P=[[3007.14,9310.45],[3023.26,9304.35],[3080.26,9453.65],[3064.14,9459.75]];
  const edges=P.map(([x,z],i)=>{
    const [u,w]=P[(i+1)%4];
    return p=>(u-x)*(p[1]-z)-(w-z)*(p[0]-x);
  });
  const {idx,pos,detail}=road, extra=[], tail=[];
  const point=i=>[pos[i*3],pos[i*3+2],i];
  let n=0;
  for(let i=0;i<idx.length;i+=3){
    const u=idx[i],v=idx[i+1],w=idx[i+2],d=detail[u],x=pos[3*u],z=pos[3*u+2];
    // 북쪽 유턴 합류는 교차로가 아니다. 갱문에서 끊기는 자동 횡단보도만 제외한다.
    // 정밀지도와 OSM 보행선의 pad는 두 번째 색 성분이 0이다.
    if(d===2 && road.col[3*u+1] && hypot(x-3083,z-9449)<10) continue;
    // 지상 차도와 그 노면표시만. 구조물, 고가, 인도는 제외한다.
    const test=d>=2 && (d<10 || u<deckStart || u>=end) && x>2985 && x<3105 && z>9278 && z<9482;
    let face=test && [point(u),point(v),point(w)];
    if(!face || edges.some(side=>face.every(p=>side(p)<=0))){
      idx[n++]=u;idx[n++]=v;idx[n++]=w;continue;
    }
    for(const side of edges){
      const outer=[],inner=[];
      let prev=face.at(-1),a=side(prev);
      for(const p of face){
        const b=side(p);
        if(a*b<0){
          const t=b/(b-a), id=detail.length+extra.length;
          extra.push([p[2],prev[2],t]);
          inner.push([p[0]+(prev[0]-p[0])*t,p[1]+(prev[1]-p[1])*t,id]);
          outer.push(id);
        }
        if(b<=0)outer.push(p[2]);
        if(b>=0)inner.push(p);
        a=b;prev=p;
      }
      for(let j=2;j<outer.length;j++)tail.push(outer[0],outer[j-1],outer[j]);
      if(inner.length<3) break;
      face=inner;
    }
  }
  road.idx=new Uint32Array(n+tail.length);
  road.idx.set(idx.subarray(0,n));road.idx.set(tail,n);
  // 원래 인덱스(보도 오프셋)는 보존. 새 꼭짓점은 같은 면의 높이, UV, 색을 보간.
  for(const [key,size] of [['pos',3],['norm',3],['col',3],['uv',2],['detail',1]]){
    const src=road[key], dst=road[key]=new Float32Array(src.length+size*extra.length);
    dst.set(src);
    let j=src.length;
    for(const [a,b,t] of extra)for(let k=0;k<size;k++){
      const v=dst[a*size+k];
      dst[j++]=v+(dst[b*size+k]-v)*t;
    }
  }
}

const jamsuMouth = (p,north) => north ? near(p,1818.1,6252.1) : near(p,1864.8,6372.3);
const jamsuStub = P => near(P[0],1802.1,6211.3) && near(P.at(-1),1824.3,6272.1) ||
  near(P[0],1861.3,6363.3) && near(P.at(-1),1886.6,6430.4);
// Olympic-daero at Seorae. NGII HD Map via V-World WFS, KOGL Type 1.
// B223AD000313, 835, 836 and 838, simplified to 14 cm. The divider
// between lanes 1 and 2 continues through the bore. The shell is
// deliberately wider than the travel lanes. It includes both shoulders.
const seoraeStripe = [
  [1088.23,6645.89],[1071.61,6650.48],[1053.68,6654.99],[926.85,6684.17],
  [902.79,6689.9],[894.74,6692.09],[889.74,6693.7],[879.8,6697.35],
  [865.46,6703.77],[857.63,6707.83],[850.13,6712.05],[668.56,6821.86],
  [656.2,6828.33],[648.69,6831.64],[640.85,6834.68],[629.87,6838.16],
  [613.98,6842.12],[452.43,6878.31]
];
const seoraeBore = p => near(p,839.9,6721.1) || near(p,670.5,6818.8);
const seoraePassage = P => near(P.at(-1),911.9,6679.1);

// Reuse the normal road material. Duplicate only the boundary row of
// each run so packed style and lane count never interpolate across it.
function seoraeFloor(B, P, Y, w, asphalt, bore) {
  const first=B.p.length;
  let start=0;
  const floor=(end,lanes,solid)=>{
    B.seorae.push([B.p.length/3,end-start+1,2,lanes,solid]);
    extrude(B,P.slice(start,end+1),Y.slice(start,end+1),[[-w,0],[w,0]],asphalt);
    start=end;
  };
  if (!bore) return floor(P.length-1,2,true);
  // Split at the projected survey endpoint, between the 2 m sections.
  P=P.slice();
  Y=Y.slice();
  const split=(x,z,lanes)=>{
    for (let i=start;i<P.length-1;i++) {
      const [a,b]=P[i], [u,v,l]=dir(P[i],P[i+1]);
      // Start 2 cm upstream so the survey endpoint belongs to the new run.
      const t=(x+.02-a)*u+(z-b)*v;
      if (t<0 || t>l) continue;
      P.splice(i+1,0,[a+t*u,b+t*v]);
      Y.splice(i+1,0,Y[i]+(Y[i+1]-Y[i])*t/l);
      return floor(i+1,lanes,true);
    }
  };
  if (P[0][0]>800) {
    split(850.13,6712.05,2);
    floor(P.length-1,2,false);
  } else {
    split(627.90,6835.05,2); // B223AD000314, start of the third lane
    split(613.98,6842.12,3);
    floor(P.length-1,3,false);
  }
  // Both floors share the bore's own end plane. Separate tangents
  // otherwise leave a wedge of open sky below the road.
  const q=P[0], [u,v]=dir(q[0]>800 ? bore.P[1] : bore.P.at(-2),q);
  B.p[first]=q[0]+v*w;
  B.p[first+2]=q[1]-u*w;
  B.p[first+3]=q[0]-v*w;
  B.p[first+5]=q[1]+u*w;
}

function seoraePaint({pos,detail,uv,col},rows) {
  // Expressway bit 8, one-way bit 1, 3.7 m or 3.87 m lanes.
  // The red channel's low bit holds a solid first divider.
  const tone=TB[4][0][0]**2.2;
  for (const [start,count,stride,lanes,solid] of rows) {
    const code=(lanes===2 ? 42 : 63)*16+9+lanes/32;
    for (let i=start;i<start+count*stride;i+=stride) {
      const j=(i+stride-1)*3;
      const x=(pos[i*3]+pos[j])/2, z=(pos[i*3+2]+pos[j+2])/2;
      let s=0,k=1;
      for (;k<seoraeStripe.length-1 && x<seoraeStripe[k][0];k++)
        s+=dir(seoraeStripe[k-1],seoraeStripe[k])[2];
      const a=seoraeStripe[k-1], [u,v]=dir(a,seoraeStripe[k]);
      const offset=lanes===3 ? 5.8/3 : 0;
      // Leave clearance against the north wall at the tightest bend.
      const centre=max(-4.3,u*(z-a[1])-v*(x-a[0]));
      // Distance to B223AD000314 widens gradually downstream.
      const scale=lanes===3 ? (11.6/3)/(3.46+max(0,580-x)*.0075) : 1;
      const along=s+(x-a[0])*u+(z-a[1])*v;
      for (let n=i;n<i+stride;n++) {
        const dx=pos[3*n]-x, dz=pos[3*n+2]-z;
        detail[n]=code;
        col[n*3]=solid ? -.25-tone : tone;
        col[n*3+1]=1;
        col[n*3+2]=0;
        uv[n*2]=((centre+u*dz-v*dx)*scale-offset)*.2;
        uv[n*2+1]=along*.2; // Equal V across a row identifies its transverse edge in hd-paint.
      }
    }
  }
}

const ichonPortal = p => near(p,-959.7,5187) || near(p,-1037.4,5153.7);

// At Seorae the surface road stops half a metre short (onPart).
// Meet its raised asphalt by extending the last span of the cut.
// Blend the 12 cm freeway overlay over the last five 2 m spans.
const seoraeLip=.65;
function seoraeEnd(Q, H, ht) {
  const i = Q.length - 1, p = Q[i];
  if (!near(p,1000,6669.4) && !near(p,606.2,6840.8)) return;
  const [dx, dz] = dir(Q[i - 1], p);
  const rise = ht(...p) + .12 - H[i];
  for (let j = 0; j < 5; j++) H[i - j] += rise * (1 - j / 5);
  p[0] += dx * seoraeLip;
  p[1] += dz * seoraeLip;
}

// The surface road and the open cut have different shoulder widths.
// Taper the last few barrier sections to the retaining wall. Only
// move a run which actually reaches this end of the same road.
function seoraeWall(p, start, r, run, side) {
  const a=(r.beforeClip || r.pts)[0], east=near(a,1098.8,6643.8);
  if (!east && !near(a,668.2,6819.8)) return;
  const endPoint=east ? [1000,6669.4] : [606.2,6840.8];
  const ramp=openings?.find(t=>t.t===3 && near(t.P.at(-1),...endPoint));
  if (!ramp) return;
  const {P,w}=ramp, q=P.at(-1), [u,v]=dir(P.at(-2),q);
  const x=q[0]+u*seoraeLip, z=q[1]+v*seoraeLip, y=ht(x,z);
  const n=run.length, end=east ? n-1 : 0, sign=east ? -1 : 1;
  const dx=run[end][0]-x, dz=run[end][1]-z;
  if (abs(u*dx+v*dz)>2.5 || abs(u*dz-v*dx-sign*side*(r.w*.5+.35))>.25) return;
  // extrude emits a pair of vertices per row for each edge of JB.
  for (let e=0;e<JB.length-1;e++) for (let j=0;j<2;j++) {
    const [o,h]=JB[e+j], outer=o*side>0;
    const d=sign*side*(w*.5+(outer ? .65 : .25));
    const i=start+(e*n+end)*6+j*3;
    const tx=x-v*d-p[i], tz=z+u*d-p[i+2];
    const ty=y+(h || (outer ? -.3 : -.03))-p[i+1];
    const m=min(7,n-1);
    for (let k=0;k<m;k++) {
      const t=k/m, f=1-t*t*(3-2*t), l=i+6*sign*k;
      p[l]+=tx*f;
      p[l+1]+=ty*f;
      p[l+2]+=tz*f;
    }
  }
}

// Road pieces of this chunk inside a tunnel outside Seoul (korea-tunnels.js cutBores), taken out of the ground roads by
// f.curve. The bores themselves come with the chunk: they are cut and levelled on the page, where the DEM is.
let bored = [], mouths = [], noTree = null, level = null, footways = null;
function regionalBores(ch, bores) {
  const cx = ch.tx * 500 + 250, cz = ch.tz * 500 + 250;
  // Past this the terrain tile of a mouth may not be with the worker. The floor there no longer depends on it.
  const ground = (x, z) => max(abs(x - cx), abs(z - cz)) < 500 ? ht(x, z) : null;
  const list = bores.map(t => {
    const [P, Y] = boreFloor(t, t.ya, t.yb, ground), it = { t: 2, kr: 1, w: t.w, P, Y, src: t, op: [0, 0] };
    it.x0 = min(...P.map(p => p[0])); it.x1 = max(...P.map(p => p[0])); it.z0 = min(...P.map(p => p[1])); it.z1 = max(...P.map(p => p[1]));
    return it;
  });
  for (const it of list) { it.pair = borePair(list, it); mouths.push(it.P[0], it.P.at(-1)); }
  noTree = overBore(list, ht);
  return list;
}
// The floor as a road for the cars: the same kind of record as a bridge deck, points close enough for a straight grade.
function boredWays(rg, out) {
  for (const { r, pts } of bored) {
    const m = pts[pts.length >> 1], it = rg.reduce((a, b) => { const d = alongBore(b.src.P, b.src.D, m[0], m[1]); return d[1] < (a?.[1] ?? 3) && d[0] > -1 && d[0] < b.src.L + 1 ? [b, d[1]] : a; }, null)?.[0];
    if (!it) continue;
    const D = arcs(it.P), Q = [pts[0]];
    for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], n = max(1, ceil(dir(a, b)[2] / 20)); for (let k = 1; k <= n; k++) Q.push(k < n ? [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n] : b); }
    out.push({ c: r.c, w: r.w, f: r.flags, o: r.flags >> 1 & 1, b: true, pts: Q, ys: Q.map(p => floorAt(it.P, it.Y, D, p[0], p[1])) });
  }
}

function build(items, ch, [B, ways], rg, overpass) {
  const near = !!ways, ext = (...a) => extrude(B, ...a);
  if (ch.tx===15 && ch.tz===7 && han[18]) cheongdamJoin(B,han[18]);
  // 땅 위 차도(동네길 이상, 교량 제외) 위에는 육교 기둥을 세우지 않는다
  const onGround = (x, z, pad) => ways.some(r => r.c <= 4 && !r.b && r.pts.some((p, i) => i && segD(x, z, r.pts[i - 1], p) < r.w * .5 + pad));
  const cx0 = ch.tx * 500, cz0 = ch.tz * 500, south = cx0 === -1e4 && cz0 === 500 ? 440 : cz0; // Yeomgang passage: tile -20,0 has no data of its own
  const inCh = p => p[0] >= cx0 && p[0] < cx0 + 500 && p[1] >= south && p[1] < cz0 + 500;
  const mine = items.filter(it => it.x1>=cx0-110 && it.x0<=cx0+610 &&
    it.z1>=cz0-110 && it.z0<=cz0+610 && polyD(cx0 + 250, cz0 + 250, it.P) < 360); // 긴 터널은 점이 멀어도 경로가 지나가면 포함
  const out = [];
  const crossing = near && overpass && !mine.some(it => it.t < 2) && crossesRoad(overpass, ways) && fitOverpass(overpass, ht);
  if (crossing) mine.push(...crossing);
  curIn = inCh;
  openings=near && mine.filter(it=>it.t===3 || it.t===4 || it.t===8);
  if (!openings?.length) openings=null;
  const vv = VETO[ch.tx + ',' + ch.tz]; curV = null;
  if (vv) { curV = new Set(); for (let i = 0; i < vv.length; i += 2) curV.add(vv[i] + ',' + vv[i + 1]); }
  const onSeogang=near && seogangCell(ch.tx,ch.tz) && han[7];
  // The river tile owns the two short abutment walks even though it
  // has no separate tunnel or footbridge in the structures file.
  if (!onSeogang && (!mine.length || !near && mine.every(it => it.t != 2))) return;
  // 워커는 roadSegs를 ways.filter로 만든다: 이 청크의 ways 배열에서만 상판,계단 길을 덧붙여 돌려준다(본 루프가 평면 띠로 다시 그리지 않게 ways에는 넣지 않음)
  if (near) ways.filter = f => [...ways, ...out].filter(f);
  if (onSeogang)
    seogangAccess?.seogangWalk(onSeogang,B,ways,out,{extrude,shells:steelwork.shells,ht,column});
  if (!mine.length) return;
  if (near && rg) boredWays(rg, out);
  const steel = TB[11], rail = TB[9], conc = TB[15], dark = [.012, .012, .014], ASP = TB[4][1].map(v => v ** 2.2), WHT = [.78, .78, .74], TILE = [.62, .6, .52], UPW = [.2, .2, .21], CEIL = [.1, .1, .11], LAMP = [1, .9, .66];
  // 터널 속 (이 청크에 드는 구간만): 노면,차선, 아래 밝은 타일 벽과 위 어두운 벽, 천장, 천장 양쪽 조명 줄,
  // 바깥 덮개(땅이 천장보다 낮은 곳은 지형 구멍으로 위에서 보인다)
  // 천장은 땅 밑에 둔다(덮개 꼭대기가 땅 위로 솟아 도로와 건물을 덮지 않게): 땅까지 깊이에서 덮개 .7 m를 뺀 높이, 2.9 ~ H m
  const tube = (P, Y, W, H0, um, hood, pair) => { // hood: metres behind each open-hillside portal that keep the full height under a made earth cover (tunnel-detail.js draws the lining)
    const [Q, Hs] = dense(P, Y, 4), h2 = W / 2, HS = plen(P) / (Q.length - 1), EO = hood ? 1.2 : .45, runs = [], inHood = i => i * HS < hood[0] || (Q.length - 1 - i) * HS < hood[1];
    let a = -1;
    for (let i = 1; i <= Q.length; i++) {
      const ok = i < Q.length && inCh([(Q[i][0] + Q[i - 1][0]) / 2, (Q[i][1] + Q[i - 1][1]) / 2]);
      if (ok && a < 0) a = i - 1;
      if (!ok && a >= 0) { runs.push([a, i]); a = -1; }
    }
    for (const [i0, i1] of runs) {
      const q = Q.slice(i0, i1), h = Hs.slice(i0, i1), H = q.map((p, i) => hood && inHood(i + i0) ? H0 : min(H0, tH(ht(...p) - h[i]))), H6 = H.map(v => v + .6), H26 = H.map(v => max(2.6, v));
      // Where tunnel-detail.js draws a lining, this plain shell stands a little behind it so it never shows through at bends
      const bk = hood ? .25 : 0, w2 = h2 + bk, Hc = H.map(v => v + bk), Hu = H26.map(v => v + bk), up = hood ? [.1, .095, .085] : UPW, ce = hood ? [.055, .052, .047] : CEIL;
      const seorae=B.seorae && seoraeBore(P[0]);
      if (seorae) seoraeFloor(B,q,h,w2,ASP);
      else {
        ext(q, h, [[-w2, 0], [w2, 0]], ASP, COVERED_FLOOR);
        for (const o of um ? [-3.275,3.425] : [h2 - EO, EO + .15 - h2]) ext(q, h, [[o - .15, .02], [o, .02]], WHT, COVERED_FLOOR);
      }
      const open = pair?.open ? pair.side : 0;
      if (open <= 0) { ext(q, h, [[w2, 0], [w2, 2.6]], TILE); ext(q, h, [[w2, 2.6], [w2, Hu]], up); }
      if (open >= 0) { ext(q, h, [[-w2, Hu], [-w2, 2.6]], up); ext(q, h, [[-w2, 2.6], [-w2, 0]], TILE); }
      ext(q, h, [[w2, Hc], [-w2, Hc]], ce);
      ext(q, h, [[-h2 - .5, -.5], [-h2 - .5, H6], [h2 + .5, H6], [h2 + .5, -.5]].slice(open < 0 ? 1 : 0, open > 0 ? 3 : 4), conc);
      if (hood && (hood[0] || hood[1])) { // earth over the shallow first metres, sloped down to the hillside
        const by = (i, n) => { for (let k = -n; k <= n; k++) if (i + i0 + k >= 0 && i + i0 + k < Q.length && inHood(i + i0 + k)) return true; }, on = q.map((_, i) => by(i, 2)), g = q.map((p, i) => min(H6[i], ht(...p) - h[i]) - .3), roof = i => H0 + 1.65 + max(0, hood[0] && (i + i0) * HS < 18 ? Hs[0] - h[i] : hood[1] && (Q.length - 1 - i - i0) * HS < 18 ? Hs.at(-1) - h[i] : 0), t = H6.map((_, i) => by(i, 1) ? roof(i) : ht(...q[i]) - h[i] + .1), SOIL = [.12, .125, .085];
        for (let i = 0, c = -1; i <= q.length; i++) {
          if (i < q.length && on[i]) { if (c < 0) c = i; } else if (c >= 0) { if (i - c > 1) ext(q.slice(c, i), h.slice(c, i), [[-h2 - 6.5, g.slice(c, i)], [-h2 - 1.1, t.slice(c, i)], [h2 + 1.1, t.slice(c, i)], [h2 + 6.5, g.slice(c, i)]].slice(pair?.side < 0 ? 1 : 0, pair?.side > 0 ? 3 : 4), SOIL); c = -1; }
        }
      }
      const jamsu=jamsuMouth(P[0],false);
      if (jamsu) ext(q,h,[[-.08,.02],[.08,.02]],[.7,.44,.03], COVERED_FLOOR);
      const L = plen(q), nL = jamsu || seorae ? 1 : um || ichonPortal(P[0]) ? 2 : max(1, Math.round((W - (hood ? 2.6 : 1.1)) / 3.5));
      for (let s = 4; s < L; s += 8) {
        const [x, z, y, ux, uz] = along(q, h, s);
        const hc = H[min(H.length - 1, Math.round(s / L * (H.length - 1)))];
        for (const o of [h2 - .5, .5 - h2]) box(B, x - uz * o, y + hc - .35, z + ux * o, 1.2, .14, .3, LAMP, ux, uz, -1);
        for (let k = 1; k < nL; k++) { const o = -h2 + EO + .15 + (W - 2 * EO - .3) * k / nL; box(B, x - uz * o, y + .01, z + ux * o, 3, .02, .14, WHT, ux, uz, COVERED_FLOOR); }
      }
    }
  };
  // 보행 지하보도 (type 8): 화강석 바닥, 계단 디딤판, 열린 구덩이는 땅 위 1 m 난간벽과 손잡이, 덮인 통로는 타일 벽, 천장, 조명, 입구 윗벽
  const pedTube = (P, Y, W) => {
    const seorae = seoraePassage(P), ground = seorae ? ht : bankHt;
    const [Q, Hs] = dense(P, Y, 1), G = Q.map(p => ground(...p)), h2 = W / 2, GR = [.46, .44, .41], runs = [];
    let a = -1;
    for (let i = 1; i <= Q.length; i++) {
      const ok = i < Q.length && inCh([(Q[i][0] + Q[i - 1][0]) / 2, (Q[i][1] + Q[i - 1][1]) / 2]);
      if (ok && a < 0) a = i - 1;
      if (!ok && a >= 0) { runs.push([a, i]); a = -1; }
    }
    for (const [i0, i1] of runs) {
      const q = Q.slice(i0, i1), h = Hs.slice(i0, i1), g = G.slice(i0, i1), cov = g.map((y, i) => y - h[i] >= 3.3);
      const top = g.map((y, i) => cov[i] ? 2.7 : y - h[i] + 1), gl = g.map((y, i) => max(top[i], y - h[i] - .3)), hr = top.map(t => t + .9);
      if (seorae) {
        // The ground is cut out beside the entrance. Give the low parapets
        // an outside face and return the rails to the wall at the roof.
        for (let i=0;i<q.length;i++) if (!cov[i]) {
          gl[i]=-.08;
          top[i]=max(.4,g[i]-h[i]+.22);
          hr[i]=top[i]+.9;
        }
        const last=q.length-1;
        if (last>=2 && seoraePassage(q) && !cov[last-2]) {
          top[last-1]=(top[last]+top[last-2])/2;
          hr[last-1]=top[last-1]+.9;
        }
      }
      ext(q, h, [[-h2, 0], [h2, 0]], GR, cov.map(covered=>covered ? COVERED_FLOOR : -1));
      if (seorae && seoraePassage(q)) {
        // The cycleway crosses the mouth at a slight angle. Reuse the
        // last row of the floor and tuck the apron under the path edge.
        const first=B.p.length/3-2, shade=GR.map(v=>v*.88), arc=plen(q)+2.45;
        const end=(x,z,u)=>B.v(x,ht(x,z)+TB[5][7]-.015,z,0,1,0,shade,-1,u,arc);
        const left=end(909.7,6677.06,0), right=end(913.2,6676.25,1);
        B.q(first,first+1,right,left);
        // Return both sides to the grass.
        for (const [i,j] of [[first,left],[right,first+1]]) {
          const a=i*3, b=j*3, p=B.p;
          ext([[p[a],p[a+2]],[p[b],p[b+2]]],[p[a+1],p[b+1]],[[0,-.1],[0,0]],GR);
        }
      }
      const wall = seorae ? q.map(() => -1) : null;
      for (let i = 0, start = -1; i <= q.length; i++) {
        if (cov[i]) {
          if (start < 0) start = i;
          continue;
        }
        if (start < 0) continue;
        if (i - start > 1) {
          ext(q.slice(start, i), h.slice(start, i), [[h2, 2.7], [-h2, 2.7]], CEIL);
          // Distance inside the roof from either open end. Keep the
          // original masonry code at the portals, steps and floor.
          if (wall) for (let k = start + 1; k < i - 1; k++) {
            wall[k] -= min(48, dir(q[k],q[start])[2], dir(q[k],q[i-1])[2]) / 128;
          }
        }
        start = -1;
      }
      for (const sd of [1, -1]) {
        const o = h2 * sd, f = v => sd > 0 ? v : v.slice().reverse();
        ext(q, h, f([[o, 0], [o, top]]), TILE, wall);
        ext(q, h, f([[o, top], [o + .3 * sd, top], [o + .3 * sd, gl]]), conc, wall);
        // Only the two open ends need handrails at Seorae. Continuing
        // them above the ceiling puts steel bars through Olympic-daero.
        const rail = (p, y, r) => ext(p, y, f([[o + .08 * sd, r], [o + .2 * sd, r]]), steel);
        if (seorae && cov.includes(true)) {
          const end = cov.indexOf(true) + 1, start = cov.lastIndexOf(true);
          if (end > 1) rail(q.slice(0, end), h.slice(0, end), hr.slice(0, end));
          if (start < q.length - 1) rail(q.slice(start), h.slice(start), hr.slice(start));
        } else rail(q, h, hr);
      }
      for (let i = 0; i < q.length; i++) {
        const [ux, uz] = dir(q[max(0, i - 1)], q[min(q.length - 1, i + 1)]), nx = -uz, nz = ux;
        if (seorae && !cov[i] && (i===0 || i===q.length-1)) {
          for (const side of [-1,1]) {
            const d=(h2+.15)*side;
            box(B,q[i][0]+nx*d,h[i]-.08,q[i][1]+nz*d,.30,top[i]+.08,.04,conc,nx,nz,-1);
          }
        }
        if (cov[i] && i % 6 == 3) box(B, q[i][0], h[i] + 2.55, q[i][1], 1.2, .12, .3, LAMP, ux, uz, -1);
        if (i && cov[i] != cov[i - 1]) { const k = cov[i] ? i : i - 1; box(B, q[k][0], h[k] + 2.7, q[k][1], W + .6, g[k] - h[k] - 2.6, .4, conc, nx, nz, -1); }
        if (!cov[i] && i % 2 == 0) for (const sd of [1, -1]) box(B, q[i][0] + nx * (h2 + .14) * sd, h[i] + top[i], q[i][1] + nz * (h2 + .14) * sd, .06, .9, .06, steel, ux, uz, -1);
        // 계단 디딤판 (0.17 m 단)
        const dy = i + 1 < q.length ? h[i + 1] - h[i] : 0;
        if (abs(dy) > .3) for (let k = 0; k < abs(dy) / .17; k++) { const t = (k + .5) / ceil(abs(dy) / .17), x = q[i][0] + (q[i + 1][0] - q[i][0]) * t, z = q[i][1] + (q[i + 1][1] - q[i][1]) * t, y = h[i] + dy * t; box(B, x, y - .17, z, W, .17, 1 / ceil(abs(dy) / .17) + .02, GR.map(v => v * (k % 2 ? 1 : 1.12)), nx, nz, -1); }
      }
    }
  };
  // Footbridge railings (public/structs/footbridge-detail.js): open bars to see, the same closed walls as ever to walk into
  const K = near && steelwork.kit(B, { along, plen }), wall = near && steelwork.shells(B), web = near && steelwork.shells(B, 1);
  if (crossing) K.railing = (...a) => railSection(K, ...a);
  const rails = (P, Y, hw, h, paint, opening = 0, gap = 0, tail = 0, stair) => {
    for (const s of [1, -1]) {
      const a = s > 0 ? hw - .08 : -hw, b = s > 0 ? hw : .08 - hw;
      const skip = s === opening || !opening ? gap : 0;
      const end = s === opening && tail ? -tail : undefined;
      const p = P.slice(skip,end), y = Y.slice(skip,end);
      extrude(wall, p, y, [[a, 0], [a, h], [b, h], [b, 0]], rail);
      if (plen(p) > .3) K.railing(p, y, s, hw - .05, stair ? steelwork.STAIR_H : steelwork.RAIL_H, paint[1], stair ? .2 : .13, stair && .86);
    }
  };

  if (near) {
    // 평면 보행로 감추기: 모든 구간 중점이 육교,계단 중심선 가까이
    const walk = mine.filter(it => it.t < 2 || it.t == 12);
    for (const r of ways) if (r.c >= 6 && r.pts.length > 1 && r.pts.every((p, i) => !i || walk.some(it => polyD((p[0] + r.pts[i - 1][0]) / 2, (p[1] + r.pts[i - 1][1]) / 2, it.P) < it.w * .5 + 1.4))) { r.c = 9; r.pts = [r.pts[0]]; }
  }
  if (near) {
    // 지하차도 진입로 자리의 땅 위 길(차도,보도)은 판 자리에서 끊는다 (4 m 간격으로 잘게 나눠 진입로 안 점을 뺀다)
    const ramps = mine.filter(it => it.t == 3);
    // a street that runs into an open-hillside portal climbed the slope inside the bore: end it at the mouth
    const mouths = mine.filter(it => it.t == 2 && !umyeon(it.P)).flatMap(it => [0, 1].filter(e => !it.op?.[e]).map(e => {
      const L = plen(it.P), [Q, H] = e ? cut(it.P, it.Y, max(0, L - 46), L) : cut(it.P, it.Y, 0, min(46, L));
      return { P: Q, y: e ? H.at(-1) : H[0], w: it.w, u: dir(Q[0], Q.at(-1)) };
    }));
    const inRamp = (x, z) => ramps.some(({ P, w }) => polyD(x, z, P) < w * .5 + .2 && onPart(x, z, P));
    const inMouth = (D, i, c, [x, z] = D[i]) => mouths.some(({ P, y, w, u }) => {
      const v = dir(D[i ? i - 1 : 0], D[i ? i : 1]); // main streets crossing over the bore stay, lanes drawn through it do not
      return (c > 3 || abs(v[0] * u[0] + v[1] * u[1]) > .8) && polyD(x, z, P) < w * .5 + .5 && onPart(x, z, P) && ht(x, z) - y < 6.6;
    });
    if (ramps.length || mouths.length) for (const r of ways.slice()) {
      if (r.c > 7 || r.b || r.t || r.pts.length < 2) continue;
      // The final cross-section at the fork is clipped by openUmyeon.
      if (r.c===0 && hypot(r.pts[0][0]-3007.8,r.pts[0][1]-9288.1)<.1) continue;
      const D = [r.pts[0]];
      for (let i = 1; i < r.pts.length; i++) { const a = r.pts[i - 1], b = r.pts[i], n = ceil(dir(a, b)[2] / 4); for (let k = 1; k <= n; k++) D.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
      // The old Jamsu approach starts under the road. Keep only its open end.
      const exit=ch.tx===3 && ch.tz===12 && r.c===3 && jamsuStub(D) &&
        ramps.find(r=>jamsuMouth(r.P[0],true));
      const ins = D.map((p, i) => inRamp(...p) || inMouth(D, i, r.c) || exit && p[1]>6252 && p[1]<6373);
      if (!ins.includes(true)) continue;
      // a street reaches the mouth, or the level end of the approach, itself: ending it at the last 4 m sample left bare soil in between
      const reach = (i, j) => {
        const top = inRamp(...D[j]) && ramps.find(({ P, Y, w }) => [0, P.length - 1].some(k => hypot(P[k][0] - D[j][0], P[k][1] - D[j][1]) < w * .5 + 4 && abs(ht(...P[k]) - Y[k]) < .6));
        if (!top && !inMouth(D, j, r.c)) return;
        let a = D[i], b = D[j];
        for (let k = 0; k < 6; k++) { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (top ? inRamp(...m) : inMouth(D, j, r.c, m)) b = m; else a = m; }
        cur.push(a);
      };
      const runs = []; let cur = [];
      D.forEach((p, i) => { if (!ins[i]) { if (ins[i - 1]) reach(i, i - 1); cur.push(p); } else { if (cur.length) reach(i - 1, i); if (cur.length > 1) runs.push(cur); cur = []; } });
      if (cur.length > 1) runs.push(cur);
      if (exit && runs.length && D[0][1]<6252) runs[0].push(exit.P.at(-1));
      if (!runs.length) { r.c = 9; r.pts = [r.pts[0]]; continue; }
      if (r.c<=4) r.beforeClip=r.pts;
      r.pts = runs[0];
      for (const q of runs.slice(1)) ways.push({ ...r, pts: q });
    }
  }
  if (near && ch.tx===-2 && ch.tz===10) ichonFork(ways);
  if (near && (ch.tx===-2 || ch.tx===-3) && ch.tz===10) ichonLevels(ways);
  for (const it of mine) {
    const { t, w, P, Y } = it, hw = w * .5;

    if (t > 2) {
      if (!near || t == 5) continue;
      if ((t===4 && mangwon(P[0])) || (t===8 && mangwonPath(P[0]))) {
        if (inCh(P[0])) mangwonPortal(B,box,ext,P,Y,t===8,ASP);
        continue;
      }
      if (t == 8) { pedTube(P, Y, w); continue; }
      if (t == 9) continue;
      if (t == 12) {
        // 데크길: 땅 위 0.5 m 나무 데크(완만하게 다듬음), 2 m 간격 기둥, 1 m 난간, 걸을 수 있게 길(ys)로도 돌려준다. 이 청크 안 구간만
        const [Q] = dense(P, Y, 1), G = Q.map(p => ht(...p)), H = G.map(g => g + .5);
        for (let r = 0; r < 3; r++) for (let i = 1; i + 1 < H.length; i++) H[i] = max(G[i] + .3, (H[i - 1] + 2 * H[i] + H[i + 1]) / 4);
        const WD = [.4, .28, .18], WD2 = [.28, .19, .12];
        for (let i = 0, a = -1; i <= Q.length; i++) {
          const ok = i < Q.length && inCh(Q[i]);
          if (ok && a < 0) a = max(0, i - 1);
          if ((!ok || i == Q.length) && a >= 0) {
            const e = min(Q.length, i + 1), q = Q.slice(a, e), h = H.slice(a, e), g = G.slice(a, e);
            if (q.length > 1) {
              out.push({ c: 7, w, b: true, pts: q, ys: h });
              // a floor steeper than 19 % lies 11 cm lower: the treads of public/nature/hill-walks.js cross the walked slope half a step up and down
              const st = i => abs(h[i + 1] - h[i]) > .19 * hypot(q[i + 1][0] - q[i][0], q[i + 1][1] - q[i][1]), dn = -.11;
              for (let i = 0, j; i + 1 < q.length; i = j) { for (j = i + 1; j + 1 < q.length && st(j) === st(i); j++); const o = st(i) ? dn : 0; ext(q.slice(i, j + 1), h.slice(i, j + 1), [[-hw, o], [hw, o]], WD); }
              ext(q, h, [[hw, 0], [hw, -.2], [-hw, -.2], [-hw, 0]], WD2);
              for (const o of [hw - .05, .05 - hw]) ext(q, h, [[o - .04, 1], [o - .04, 1.08], [o + .04, 1.08], [o + .04, 1]], WD2); // top and both sides: seen from the deck and from the slope beside it
              for (let k = 0; k < q.length; k += 2) {
                const [ux, uz] = dir(q[max(0, k - 1)], q[min(q.length - 1, k + 1)]);
                for (const sd of [1, -1]) box(B, q[k][0] - uz * (hw - .05) * sd, g[k] - .2, q[k][1] + ux * (hw - .05) * sd, .09, h[k] - g[k] + 1.25, .09, WD2, ux, uz, -1);
              }
            }
            a = -1;
          }
        }
        continue;
      }
      if (t == 11) {
        // 가드레일: 2 m 간격 H형 기둥 + 두 면 W형 빔 (아연도금 강판 색), 방호벽: 뉴저지형 콘크리트. 이 청크 안 구간만
        const [Q] = dense(P, Y, 2), H = Q.map(p => ht(...p)), GV = [.6, .63, .64];
        for (let i = 0, a = -1; i <= Q.length; i++) {
          const ok = i < Q.length && inCh(Q[i]);
          if (ok && a < 0) a = max(0, i - 1);
          if ((!ok || i == Q.length) && a >= 0) {
            const e = min(Q.length, i + 1), q = Q.slice(a, e), h = H.slice(a, e);
            if (q.length > 1) {
              if (w > 1.5) ext(q, h, JB.map(([o, y]) => [o, y * .85]), conc);
              else {
                ext(q, h, [[-.07, .48], [-.07, .8], [.07, .8], [.07, .48], [-.07, .48]], GV);
                for (let k = 0; k < q.length; k++) { const [ux, uz] = dir(q[max(0, k - 1)], q[min(q.length - 1, k + 1)]); box(B, q[k][0] - uz * .14, h[k] - .2, q[k][1] + ux * .14, .12, 1, .12, steel, ux, uz, -1); }
              }
            }
            a = -1;
          }
        }
        continue;
      }
      if (t == 10) {
        // 옹벽: 오른쪽(낮은 쪽) 석축 면, 0.5 m 두께, 콘크리트 갓돌, 높은 쪽은 갓돌에서 땅으로 내려가는 흙 비탈 (지형이 매끈해 높은 쪽 땅을 비탈로 채움). 이 청크 안 구간만
        const [Q] = dense(P, Y, 2), H = Q.map(p => ht(...p));
        for (let i = 0, a = -1; i <= Q.length; i++) {
          const ok = i < Q.length && inCh(Q[i]);
          if (ok && a < 0) a = max(0, i - 1);
          if ((!ok || i == Q.length) && a >= 0) { const e = min(Q.length, i + 1); if (e - a > 1) { ext(Q.slice(a, e), H.slice(a, e), [[-.55, -.3], [-.55, w - .2], [.05, w - .2], [.05, -.3]], [.52, .48, .42]); ext(Q.slice(a, e), H.slice(a, e), [[-.6 - 1.3 * w, -.15], [-.62, w - .05]], [.17, .18, .13]); ext(Q.slice(a, e), H.slice(a, e), [[-.62, w - .2], [-.62, w], [.12, w], [.12, w - .2]], conc); } a = -1; }
        }
        continue;
      }
      if (t == 7) { const m = [(P[0][0] + P[1][0]) / 2, (P[0][1] + P[1][1]) / 2]; if (inCh(m)) tollPlaza(B, P, Y, w); continue; }
      if (t == 6) continue; // 방음벽은 그리지 않는다 (차로 위에 서거나 꼬이는 버그)
      if (t == 3) {
        const um=umyeon(P), from=B.p.length;
        // 지하차도 진입로: 판 노면(아스팔트, 차선), 양쪽 옹벽과 땅 위 1 m 방호벽
        if (!inCh(P[0])) continue;
        // 우면산 북단은 일직선의 일정 경사 160 m. 옹벽 윗면만 10 m 지형 격자에 맞춘다.
        const [Q, H] = dense(P, Y, um && P[0][1]<9460 ? 10 : 2);
        seoraeEnd(Q, H, ht);
        const G = Q.map(p => ht(...p)), top = H.map((y, i) => G[i] + 1 - y), gl = H.map((y, i) => G[i] - .3 - y);
        const ichon=ichonPortal(P[0]);
        if (ichon && P[0][0]<-1000) {
          // 서쪽은 지상 차도 마스크의 여백까지 진입로 포장을 잇는다.
          const [x,z]=Q.at(-1), [ux,uz]=dir(Q.at(-2),Q.at(-1));
          ext([Q.at(-1),[x+ux,z+uz]], [H.at(-1),H.at(-1)], [[-hw-.3,0],[hw+.3,0]], ASP);
        }
        const seorae=B.seorae && seoraeBore(P[0]);
        if (seorae) seoraeFloor(B,Q,H,hw+.3,ASP,mine.find(t=>t.t===4 && seoraeBore(t.P[0])));
        else {
          ext(Q, H, [[-hw - .3, 0], [hw + .3, 0]], ASP);
          for (const o of um ? [-3.275,3.425] : [hw - .35, .15 - hw]) ext(Q, H, [[o - .15, .02], [o, .02]], WHT);
        }
        const lower=jamsuMouth(P[0],true), jamsu=lower || jamsuMouth(P[0],false);
        if (jamsu) ext(Q,H,[[-.08,.02],[.08,.02]],[.7,.44,.03]);
        // Taper the retaining wall under the southbound viaduct and
        // again where the open ramp fans out into the rotary.
        if (lower) for (let i=0;i<Q.length;i++)
          top[i]=G[i]-H[i]+min(1,max(-.1,(i-2)*.25),max(-.1,(Q.length-i-3)*.33));
        const nL = jamsu || seorae ? 1 : um || ichon ? 2 : max(1, Math.round((w - 1.4) / 3.4)), L = plen(Q);
        for (let k = 1; k < nL; k++) {
          const o = -hw + .35 + (w - .7) * k / nL;
          for (let s = 2; s + 3 < L; s += 8) { const [Q2, H2] = dense([along(Q, H, s), along(Q, H, s + 3)].map(a => [a[0], a[1]]), [along(Q, H, s)[2], along(Q, H, s + 3)[2]], 3); ext(Q2, H2, [[o - .07, .02], [o + .07, .02]], WHT); }
        }
        ext(Q, H, [[hw + .25, -.15], [hw + .25, top], [hw + .65, top], [hw + .65, gl]], conc);
        // 동쪽 지상 진출로와 접하는 북측 벽은 분기점 쪽으로 낮춘다.
        // 지하차도 노면과 지형 사이의 옹벽은 남긴다.
        if (ichon && P[0][0]>-1000) for (let i=Q.length-8;i<Q.length;i++) {
          top[i]=G[i]-H[i]+max(.05,(Q.length-i-5)/3);
        }
        if (ichon && P[0][0]<-1000) for (let i=Q.length-18;i<Q.length;i++) {
          top[i]=G[i]-H[i]+max(-.12,(Q.length-i-15)/3);
        }
        ext(Q, H, [[-hw - .65, gl], [-hw - .65, top], [-hw - .25, top], [-hw - .25, -.15]], conc);
        if (um) pairBores(B,from,um,hw+.65);
        continue;
      }
      // 지하차도 상자형 입구: 양 끝 각각 [입구, 안쪽]
      for (const [p, q, y] of [[P[0], P[1], Y[0]], [P.at(-1), P.at(-2), Y.at(-1)]]) {
        if (!inCh(p)) continue;
        const [ux, uz] = dir(p, q), g = ht(...p), hb = (s, o, y0, a, h, d, c) => box(B, p[0] + ux * s - uz * o, y0, p[1] + uz * s + ux * o, a, h, d, c, ux, uz, -1);
        hb(-.4, 0, y + 4.9, .8, max(.6, g + (jamsuMouth(p,true) ? 0 : 1) - y - 4.9), w + 1.3, conc);       // 입구 위 면벽(덮개 앞면)
      }
      tube(P, Y, w + .5, 4.9, 0, w >= 7.5 && !ichonPortal(P[0]) && [0, 0]);
      continue;
    }
    if (t == 2) {
      // 터널 입구: 양 끝 각각 [입구, 안쪽 12 m]. 열린 진입로가 붙은 끝은 진입로 안쪽 끝이 입구
      const um=umyeon(it.P), from=B.p.length;
      let P = it.P, Y = it.Y;
      if (it.op?.[0] || it.op?.[1]) { const L = plen(P); if (L - it.op[0] - it.op[1] < 8) continue; [P, Y] = cut(P, Y, it.op[0], L - it.op[1]); }
      for (const [p, q, y, e] of [[P[0], P[1], Y[0], 0], [P.at(-1), P.at(-2), Y.at(-1), 1]]) {
        if (!inCh(p)) continue;
        const [ux, uz] = dir(p, q), nx = -uz, nz = ux, W = w + 1.2, H = 6.4, at = (s, o) => [p[0] + ux * s + nx * o, p[1] + uz * s + nz * o];
        const hb = (s, o, y0, a, h, d, c) => { const [x, z] = at(s, o); box(B, x, y0, z, a, h, d, c, ux, uz, -1); };
        // 열린 진입로 끝: 산 입구벽 대신 상자형 입구(지하차도처럼 덮개 앞면만, 땅 위 1 m까지)
        if (it.op?.[e]) { const g = ht(...p), hc = tH(g - y); hb(-.4, 0, y + hc, .8, max(.6, g + 1 - y - hc), um && p[1]<9460 ? 8.9 : W + .6, conc); continue; }
        // a mouth just behind the one beside it: its face starts no lower, so no beam hangs in the shared opening
        const j = it.pair ? [0, it.pair.P.length - 1].find(k => { const f = it.pair.P[k], dx = f[0] - p[0], dz = f[1] - p[1]; return hypot(dx, dz) < 16 && dx * ux + dz * uz < 0; }) : undefined;
        const up = j === undefined ? 0 : min(3, max(0, it.pair.Y[j] - y));
        hb(-.3, 0, y + H + up, 1.4, 3.6 - up, W + 9, conc);        // 상부 면벽
        const legs = [1, -1].filter(s => s !== (e ? -1 : 1) * it.pair?.side); // no leg in the lanes of a bore this close
        for (const s of legs) hb(-.3, s * (W / 2 + 2.25), y - 1.5, 1.4, H + 1.5, 4.5, conc); // 좌우 면벽
        // a bore that climbs from its mouth rises under the level roof of the hood: lift the roof with it
        const rise = it.kr ? max(0, along(P, Y, e ? max(0, plen(P) - 13.5) : 13.5)[2] - y) : 0;
        hb(7, 0, y + H - .2 + rise, 13, 1.4, W + 2, TB[8]);        // 갱문 후드 지붕
        for (const s of legs) hb(7, s * (W / 2 + .5), y - 1, 13, H + .8, 1, TB[8]);
        if (it.kr) hb(.3, 0, y - 4, .5, 3.97, W + 1.4, conc); // a wide road crosses a slope: the sill under the floor closes the lower side
        if (!near) hb(7.4, 0, y - .5, 13.2, H + .3, W, dark); // 먼 곳은 어두운 갱 안
        else for (const s of [1, -1]) hb(-1.1, s * (W / 2 - .6), y + H - .9, .2, .35, .9, [.9, .78, .4]); // 입구 조명
      }
      if (near) tube(P, Y, w + 1.2, 6.1, um, !um && [0, 1].map(e => it.op?.[e] ? 0 : hoodLength(P, Y, e, it.kr ? past(ways, e ? P.at(-1) : P[0]) : ways)), it.pair);
      if (it.pair) splitBores(B, from, P, it.pair);
      if (um && (ch.tz===19 || ch.tz===18)) pairBores(B,from,um,hw+1.1);
      continue;
    }
    if (!near || !inCh(P[0])) continue;
    const [Q, H] = dense(P, Y, it.regionalWalk ? 3 : t ? .5 : 1.2);
    // A flight wears the paint of the deck it leaves
    const over = t ? mine.find(d => !d.t && [d.P[0], d.P.at(-1)].some(p => hypot(p[0] - P[0][0], p[1] - P[0][1]) < .5)) : it, paint = steelwork.paintOf((over || it).P[0]);
    out.push({ c: 7, w, b: true, pts: Q, ys: H });
    // Nodeul 3F branches (scripts/nodeul-footbridge.mjs). At the two T
    // junctions open the south rail for the existing ground stairs.
    const joint = ch.tx === -4 && ch.tz === 10 && (P[0][0] === -1712.6 && P[0][1] === 5400.5 || P[0][0] === -1656.4 && P[0][1] === 5427.7);
    const west = joint && !t && P.length > 2, east = joint && t && w === 3.6;
    if (t == 0) {
      // 육교 상판: 노면, 강재 거더, 난간, 기둥
      ext(Q, H, [[-hw, 0], [hw, 0]], TB[6]); // 보행 노면(윗면)
      extrude(web, Q, H, [[hw, -.02], [hw, -1], [-hw, -1], [-hw, -.02]], steel);
      steelwork.deck(B, K, Q, H, hw, paint[0], { along, plen });
      if (west) rails(Q, H, hw, 1.3, paint, -1, 3);
      else rails(Q, H, hw, 1.3, paint, 1, 0, joint ? 1 : 0);
      const L = plen(Q), n = max(1, ceil((L - 1.6) / 24));
      for (let k = 0; k <= n; k++) {
        const [x, z, y, ux, uz] = along(Q, H, .8 + (L - 1.6) * k / n), g = ht(x, z);
        // West end rests on the roof. The existing deck supports the stair landing.
        if (west && (k === 0 || k > 1)) continue;
        // 한강 교량의 도로는 청크 ways에서 빠진다. 휜 차도와 코핑의 횡방향 투영 폭까지 본다.
        if (y - g < 2.5 || onGround(x, z, .8) || han.some(b => {
          const dx = x - b.x1, dz = z - b.z1, s = dx * b.ux + dz * b.uz;
          const cap = hw * abs(ux*b.ux + uz*b.uz) + .8;
          return s >= b.sA && s <= b.sB && abs(dz * b.ux - dx * b.uz - (b.off?.[Math.round(s)] || 0)) < b.w * .5 + cap;
        })) continue;
        const legs = w >= 3.4 ? [-hw + .4, hw - .4] : [0];
        box(web, x, y - 1.45, z, .8, .45, w, steel, ux, uz, -1);
        for (const o of legs) box(wall, x - uz * o, g - .3, z + ux * o, .55, y - 1.15 - g, .55, steel, ux, uz, -1);
        steelwork.pier(B, K, [x, z, y, ux, uz], g, hw, legs, paint[0], prism, k === 0 || k === n);
      }
    } else {
      // 계단: 경사 받침보 + 디딤판(30 cm) + 난간
      steelwork.flight(B, K, Q, H, w, ht, paint[0], { along, plen }, !joint);
      const L = plen(Q);
      let tread = .15;
      if (joint) {
        // 양쪽 계단과 숲 루프탑으로 꺾이는 평참은 디딤판을 돌려 놓으면 바깥쪽이 벌어진다.
        // 난간의 곡선을 따라 한 판으로 잇고 첫 단의 앞 모서리까지 덮는다.
        const i = H.findIndex(y => y < H[0]);
        const slab = Q.slice(0,i), [ux,uz] = dir(Q[0],Q[1]);
        if (east) slab[0] = [Q[0][0] - ux*.15, Q[0][1] - uz*.15];
        tread = plen(P.slice(0,Y.findIndex(y => y < Y[0]))) + .15;
        const [x,z,,dx,dz] = along(Q,H,tread);
        slab.push([x - dx*.2, z - dz*.2], [x - dx*.12, z - dz*.12]);
        ext(slab, slab.map(() => H[0] + .02), [[-hw,-.14],[-hw,0],[hw,0],[hw,-.14]], conc);
      }
      for (let s = tread; joint && s < L; s += .3) {
        // 다음 단과 방향이 달라질 때 양쪽 바깥 모서리까지 이어 준다.
        const [x, z, y, ux, uz] = along(Q, H, s), [, , , dx, dz] = along(Q, H, s + .3), overlap = hw * abs(ux*dz - uz*dx);
        box(B, x + ux*overlap/2, y - .2, z + uz*overlap/2, .32 + overlap, .22, w, conc, ux, uz, -1);
      }
      rails(Q, H, hw, 1.1, paint, east ? 1 : 0, joint ? 5 : 0, 0, true);
      const m = along(Q, H, L * .5), g = ht(m[0], m[1]);
      if (m[2] - g > 2.4) {
        box(wall, m[0], g - .3, m[1], .5, m[2] - .5 - g, .5, steel, m[3], m[4], -1);
        steelwork.stairPost(B, K, m, g, hw, paint[0]);
      }
    }
  }
}

// 고가도로 교각 (가까운 청크, 워커 본체가 고가 상판마다 부른다): 32 m 간격, 땅에서 3.4 m 넘게 뜬 곳
// 망치머리 모양 코핑(위 넓고 아래 좁은 육각 단면), 팔각 기둥(넓은 상판은 둘), 받침(교좌) 4개
// openFn(x, z, y, ux, uz, 1): 다른 상판,한강 다리와 겹치는 자리면 참, onGround(x, z, pad): 땅 위 차도 위면 참
// 고속도로,도시고속도로(c 0, 땅 위) 양쪽 끝 콘크리트 방호벽 (뉴저지형 단면, 높이 1 m: 국내 고속도로 방호울타리 SB 등급 형태를 본뜬 추정치)
// 2 m 간격 표본마다, 다른 차도(진출입로, 교차로, 나란한 반대편 차도 포함)가 닿는 곳은 끊어 출입구를 연다
const JB = [[-.3, 0], [-.24, .26], [-.09, 1], [.09, 1], [.24, .26], [.3, 0]];
// 이웃 교량은 그리지 않고 기존 워커의 종단면 계산만 공유한다. 방호벽과
// 겹친 교량만 3m 간격으로 계산하고, 같은 청크에서는 렌더에 쓴 상판을 그대로 본다.
function barriers(B, ways, nbHit, ramps, profileFor, grid25, eAt) {
  if (!ways.some(r => r.c === 0 && !r.b)) return;
  const [add, at] = grid25();
  for (const r of ramps) {
    if (!(r.flags & 128)) continue; // RFLAG_EXPLICIT
    const q = r.pts, pad = r.w * .5 + 1.2;
    for (let i = 2; i < q.length; i += 2)
      add(q[i-2], q[i-1], q[i], q[i+1], [q[i-2], q[i-1], q[i], q[i+1], r], pad);
  }
  function joins(x, z, p, nx, nz, hw) {
    if (overOpening(x,z,1.2)) return true;
    if (nbHit(x, z, 1.2, [p[0], p[1], nz, -nx, hw])) return true;
    const near = y => y != null && abs(y - ht(x,z)) < 1.65;
    for (const s of eAt(x,z)) if (near(deckAt(x,z,1.2,...s))) return true;
    for (const [ax,az,bx,bz,r] of at(x,z)) {
      if (deckAt(x,z,1.2,ax,az,bx,bz,0,0,r.w/2) == null) continue;
      const {path,ys} = r.profile ||= rampProfile(r,profileFor);
      if (!ys) return true;
      for (let i=1; i<path.length; i++)
        if (near(deckAt(x,z,1.2,...path[i-1], ...path[i], ys[i-1], ys[i], r.w/2))) return true;
    }
    return false;
  }
  medianBarriers(B, ways, curIn, joins);
}
export function medianBarriers(B, ways, inCh, joins) {
  const hw0 = ways.filter(r => r.c == 0 && !r.b && !r.ys && !r.t && r.pts.length > 1);
  if (!hw0.length) return;
  const others = ways.filter(r => r.c <= 7 && !r.ys && r.pts.length > 1);
  for (const q of others) { let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const [x, z] of q.pts) { x0 = min(x0, x); x1 = max(x1, x); z0 = min(z0, z); z1 = max(z1, z); } const e = q.w * .5 + 1.3; q.bb = [x0 - e, z0 - e, x1 + e, z1 + e]; }
  const col = TB[15].map(v => v * 1.08);
  for (const r of hw0) {
    const hw = r.w * .5, [Q] = dense(r.pts, r.pts.map(() => 0), 2);
    const [x0,z0,x1,z1] = r.bb;
    const bridges = han.filter(b => x0 <= b.x1b && x1 >= b.x0 && z0 <= b.z1b && z1 >= b.z0);
    for (const sd of [1, -1]) {
      const o = (hw + .35) * sd, run = [];
      // run already follows the road edge. A second offset puts the wall in opposing traffic.
      const flush = () => {
        if (run.length>2) {
          const first=B.seorae && B.p.length;
          extrude(B,run,run.map(p=>ht(...p)-.05),JB,col);
          if (B.seorae && r.o && r.w>16) seoraeWall(B.p,first,r,run,sd);
        }
        run.length=0;
      };
      for (let i = 0; i < Q.length; i++) {
        const [nx, nz] = segN(Q, i), x = Q[i][0] + nx * o, z = Q[i][1] + nz * o;
        // 나란한 고속도로 차도(반대편 차도, 같은 길 이어진 조각)는 방호벽이 그 차선 안에 들 때만 끊는다
        // 한강 교량 접속부는 others에 없는 독립 노면이다. 폭 전체에서 차단벽을 끊는다.
        // 이웃 청크와 낮은 교량 끝도 실제 차로 폭만큼 비운다.
        const open = !inCh(Q[i]) || joins?.(x, z, Q[i], nx, nz, hw) || bridges.some(b => {
          const dx = x - b.x1, dz = z - b.z1, s = dx * b.ux + dz * b.uz;
          if (s < b.sA - 4 || s > b.sB + 4 || abs(dz*b.ux - dx*b.uz - (b.off?.[Math.round(s)] || 0)) > b.w*.5 + 2) return false;
          const dy = b.top?.[Math.round(s)] ?? (s < b.sa ? b.yA + (b.D-b.yA)*max(0,s-b.sA)/max(1,b.sa-b.sA)
            : s > b.sb ? b.yB + (b.D-b.yB)*max(0,b.sB-s)/max(1,b.sB-b.sb) : b.D);
          return abs(ht(x,z) - dy) < 2;
        }) || others.some(q => q !== r && x > q.bb[0] && z > q.bb[1] && x < q.bb[2] && z < q.bb[3] && q.pts.some((p, k) => {
          if (!k) return 0;
          const d = segD(x, z, q.pts[k - 1], p);
          if (q.c == 0 && abs(dir(q.pts[k - 1], p)[0] * nz - dir(q.pts[k - 1], p)[1] * nx) > .96) return d < q.w * .5 - .3;
          return d < q.w * .5 + 1.2;
        }));
        if (open) { if (run.length && !inCh(Q[i])) run.push([x, z]); flush(); } else run.push([x, z]);
      }
      flush();
    }
  }
}
// 요금소 (type 7): P = 차도 가로 양 끝, w = 지붕 깊이. 차로 경계마다 부스 섬(콘크리트 섬, 노랑,검정 머리, 부스), 섬 위 기둥과 흰 지붕
const TB_ROOF = [.82, .84, .85], TB_EDGE = [.1, .32, .2], TB_YEL = [.85, .62, .08], TB_BOOTH = [.7, .76, .8], TB_GLASS = [.2, .28, .33];
function tollPlaza(B, P, Y, d) {
  const [ax, az] = P[0], [bx, bz] = P[1], [nx, nz, W] = dir(P[0], P[1]), ux = nz, uz = -nx, y = min(Y[0], Y[1]);
  const n = max(1, Math.round(W / 3.7)), lw = W / n, cx = (ax + bx) / 2, cz = (az + bz) / 2;
  for (let k = 0; k <= n; k++) {
    const o = k * lw, x = ax + nx * o, z = az + nz * o, h = ht(x, z);
    box(B, x, h, z, .9, .25, d + 8, TB_EDGE.map(v => v * 2.6), nx, nz, -1);
    for (const s of [1, -1]) box(B, x + ux * s * (d / 2 + 4.6), h, z + uz * s * (d / 2 + 4.6), .9, .9, 1.2, TB_YEL, nx, nz, -1);
    if (k && k < n) { box(B, x, h + .25, z, .9, 2.3, 2.4, TB_BOOTH, nx, nz, -1); box(B, x, h + 1.2, z, .94, .9, 1.6, TB_GLASS, nx, nz, -1); box(B, x, h + 2.55, z, 1.2, .18, 2.8, TB_ROOF, nx, nz, -1); }
    for (const s of [1, -1]) column(B, x + ux * s * d * .3, z + uz * s * d * .3, .22, h + .25, y + 6.2, TB_ROOF.map(v => v * .8));
  }
  box(B, cx, y + 6.2, cz, W + 2, 1.1, d, TB_ROOF, nx, nz, -1);
  box(B, cx, y + 6.15, cz, W + 2.1, .25, d + .1, TB_EDGE, nx, nz, -1);
}
const P8 = Array.from({ length: 8 }, (_, k) => [Math.cos((k + .5) * Math.PI / 4), Math.sin((k + .5) * Math.PI / 4)]);
function column(B, x, z, r, y0, y1, c) {
  for (let k = 0; k < 8; k++) {
    const [ax, az] = P8[k], [bx, bz] = P8[(k + 1) & 7], nx = ax + bx, nz = az + bz, nl = hypot(nx, nz), sh = c.map(v => v * (.78 + .18 * nx / nl));
    const v = (cx, cz, y, u) => B.v(x + cx * r, y, z + cz * r, nx / nl, 0, nz / nl, sh, -1, u, y - y0);
    const a = v(ax, az, y0, 0), b = v(bx, bz, y0, 1), d = v(bx, bz, y1, 1), e = v(ax, az, y1, 0);
    B.q(a, b, d, e);
  }
}
// 단면 Q(가로 o, 높이 y)를 진행 방향 (ux, uz)로 길이 L만큼 민 기둥 (양 끝면 포함)
function prism(B, x, z, ux, uz, y, Q, L, c, stain = 1) {
  const nx = -uz, nz = ux, h = L / 2;
  extrude(B, [[x - ux * h, z - uz * h], [x + ux * h, z + uz * h]], [y, y], Q.concat([Q[0]]), c);
  for (const s of [1, -1]) {
    const sh = c.map(v => v * (s > 0 ? .86 : .7)), wet = sh.map(v => v * stain), hi = max(...Q.map(q => q[1])), vs = Q.map(([o, yy]) => B.v(x + ux * h * s + nx * o, y + yy, z + uz * h * s + nz * o, ux * s, 0, uz * s, yy === hi ? wet : sh, -1, o, yy));
    for (let i = 1; i + 1 < vs.length; i++) s > 0 ? B.q(vs[0], vs[i], vs[i + 1], vs[i + 1]) : B.q(vs[0], vs[i + 1], vs[i], vs[i]);
  }
}
// 난간과 교각은 같은 격자에서 상판까지 최단거리와 해당 위치의 높이를 검사한다.
function deckAt(x, z, pad, ax, az, bx, bz, ya, yb, hw) {
  const dx = bx-ax, dz = bz-az;
  const t = max(0,min(1, ((x-ax)*dx + (z-az)*dz)/(dx*dx+dz*dz || 1)));
  if (hypot(x-ax-t*dx,z-az-t*dz) < hw + pad) return ya + t*(yb-ya);
}
// 이촌 진입 고가. A2 050 너비와 선형은 청크에서, 높이는 구운 종단에서 읽는다.
function ichonRails(B,P,Y) {
  const end=P.findIndex(p=>p[0]>-770), last=end<0?P.length:end;
  const q=P.slice(0,last), y=Y.slice(0,last), col=TB[15];
  for (const o of [-2.3,2.3]) extrude(B,q,y,[[o-.07,.022],[o+.07,.022]],[.78,.78,.74]);
  const first=q.findIndex(p=>p[0]>-1058), path=q.slice(first), height=y.slice(first);
  for (const side of [-1,1]) {
    const rim=2.5*side, edge=2.7*side;
    extrude(B,path,height,[[rim,-.38],[rim,.84],[edge,.84],[edge,-.38]],col);
  }
  for (const at of [-1024,-960,-926,-890]) {
    const i=q.findIndex(p=>p[0]>=at);
    if(i<1) continue;
    const [x,z]=q[i], g=ht(x,z), [ux,uz]=dir(q[i-1],q[i]);
    column(B,x,z,.75,g-.6,y[i]-1.8,TB[8]);
    box(B,x,y[i]-1.9,z,1.65,.95,3.9,TB[8],ux,uz,-1);
  }
}
// Elevated deck dressing, all inside the chunk's own road mesh (no draw call). Shapes follow Seoul's urban expressways:
// concrete parapets on expressways, a kerb and steel rail on city overpasses, a twin steel box with cross beams underneath.
// Every size, the noise barrier sites (homes within 34 m of the edge) and the staining are estimates, not surveyed.
// None of it is a wall to the collider (which ignores faces that lean back more than 27 degrees): the lanes stay as wide as before.
const LEAN=.48, RIM=TB=>TB[8].map(v=>v*1.12), PANEL=[.33,.40,.385], RAIL=[.30,.32,.33], SLOT=[.10,.10,.095], JOINT=[.03,.03,.032];
const STRIPE=[.72,.47,.02], INK=[.018,.018,.02], PIPE=[.25,.27,.28];
const STAIN=[.62,.94,.7,1,.82,.58,.97,.74,.9,.66];
let homes=null, decksNear=null, deckWays=null;
// Homes of this chunk on a 32 m grid (kinds 1 apartments, 2 brick villas), looked up beside the deck.
const cell32=(x,z)=>Math.floor(x/32)*65536+Math.floor(z/32);
function homeGrid(buildings) {
  const G=new Map();
  for (const b of buildings||[]) if ((b.k===1 || b.k===2) && b.h>=6) {
    let x=0,z=0,n=b.pts.length/2;
    for (let i=0;i<b.pts.length;i+=2) { x+=b.pts[i]; z+=b.pts[i+1]; }
    G.set(cell32(x/n,z/n),max(b.h,G.get(cell32(x/n,z/n))||0));
  }
  return G;
}
function rampProfile(r, profileFor) {
  const q = r.pts, path = [[q[0], q[1]]];
  for (let i = 2; i < q.length; i += 2) {
    const a = path.at(-1), b = [q[i], q[i+1]], n = ceil(dir(a,b)[2] / 3);
    for (let j = 1; j < n; j++) path.push([a[0]+(b[0]-a[0])*j/n, a[1]+(b[1]-a[1])*j/n]);
    path.push(b);
  }
  const l = r.flags >> 5 & 3; // RFLAG_LAYER_MASK
  const ys = profileFor({c:r.c, w:r.w, f:r.flags, x:true, l, dh:l === 3 ? 0 : TB[17][1][l]}, path)?.[0];
  return {path, ys};
}
// Is (x, z) well inside this deck, between its two ends? Its height there. The clamp at an end would close every joint between two pieces.
function onDeck(x, z, ax, az, bx, bz, ya, yb, hw) {
  const dx=bx-ax, dz=bz-az, L=dx*dx+dz*dz;
  if (!L) return;
  const t=((x-ax)*dx+(z-az)*dz)/L;
  if (t>=0 && t<=1 && abs((x-ax)*dz-(z-az)*dx)/Math.sqrt(L)<hw-.25) return ya+t*(yb-ya);
}
// One strip per profile edge over the rows K: [x, y, z, nx, nz, arc]. Colours go with the profile points.
function strips(B, K, prof, col, det=-1, vs=1/3) {
  for (let e=0;e+1<prof.length;e++) {
    const [oa,ya]=prof[e],[ob,yb]=prof[e+1],[U,V]=dir([oa,ya],[ob,yb]);
    const ny=abs(yb-ya)>.4 ? max(LEAN,U) : U, no=-Math.sign(V)*Math.sqrt(1-ny*ny), k=.72+.16*U;
    const ca=col[e].map(v=>v*k), cb=(col[e].b||col[e]).map(v=>v*k);
    for (let i=0;i<K.length;i++) {
      const [x,y,z,nx,nz,arc]=K[i];
      const a=B.v(x+nx*oa,y+ya,z+nz*oa,nx*no,ny,nz*no,ca,det,0,arc*vs);
      B.v(x+nx*ob,y+yb,z+nz*ob,nx*no,ny,nz*no,cb,det,1,arc*vs);
      if (i) B.q(a-2,a-1,a+1,a);
    }
  }
}
// Keep a row only where the straight line between kept rows would leave the deck by over 3 cm.
function thinRows(R, a, b) {
  const K=[R[a]];
  for (let i=a;i<b;) {
    let j=min(b,i+12);
    for (;j>i+1;j--) {
      const p=R[i],q=R[j],L=q[5]-p[5]||1;
      let ok=1;
      for (let k=i+1;k<j && ok;k++) {
        const r=R[k],t=(r[5]-p[5])/L;
        ok=hypot(p[0]+(q[0]-p[0])*t-r[0],p[2]+(q[2]-p[2])*t-r[2])<.03 && abs(p[1]+(q[1]-p[1])*t-r[1])<.03;
      }
      if (ok) break;
    }
    K.push(R[j]); i=j;
  }
  return K;
}
function dressDeck(B, P, ys, r, wi, eAt, hanHit, onGround) {
  const w=r.w, hw=w/2, n=P.length, R=[], G=[], fast=r.c===0;
  // Small bridges outside Seoul keep their own handrails (public/props/bridge-details.js).
  if (w<5 || !fast && hypot(P[0][0],P[0][1])>24000) return;
  let arc=0;
  for (let i=0;i<n;i++) {
    if (i) arc+=dir(P[i-1],P[i])[2];
    const [nx,nz]=segN(P,i);
    R.push([P[i][0],ys[i],P[i][1],nx,nz,arc]); G.push(ys[i]-ht(P[i][0],P[i][1]));
  }
  const run=(ok,fn)=>{ for (let i=0,a=-1;i<=n;i++) if (i<n && ok(i)) { if (a<0) a=i; } else { if (a>=0 && i-a>1) fn(a,i-1); a=-1; } };
  const rim=RIM(TB), dirt=rim.map(v=>v*.62), wet=rim.map(v=>v*.8);
  for (const sd of [1,-1]) {
    const blocked=(x,z,y,nx,nz)=>{
      if (r.zebra?.gate(x,z)) return true;
      for (const s of eAt(x,z)) if (abs(s[4]-y)<5) {
        // A hairpin meets its own other leg. The leg the parapet stands on runs along it.
        if (s[7]===wi && abs((s[2]-s[0])*nz-(s[3]-s[1])*nx)>.75*hypot(s[2]-s[0],s[3]-s[1])) continue;
        if (s[7]!==wi) busy=1;
        const h=onDeck(x,z,s[0],s[1],s[2],s[3],s[4],s[5],s[6]); if (h!=null && abs(h-y)<3) return true; }
      if (decksNear) for (const [ax,az,bx,bz,q] of decksNear.at(x,z)) if (onDeck(x,z,ax,az,bx,bz,0,0,q.w/2)!=null) {
        busy=1;
        const {path,ys:Y}=q.profile ||= rampProfile(q,decksNear.profileFor);
        if (!Y) return true;
        for (let i=1;i<path.length;i++) { const p=path[i-1],e=path[i],h=onDeck(x,z,p[0],p[1],e[0],e[1],Y[i-1],Y[i],q.w/2); if (h!=null && abs(h-y)<3) return true; }
      }
      // No rail where the ramp already lies on the deck of a Han bridge.
      if (hanHit) for (const b of han) if (x>b.x0 && x<b.x1b && z>b.z0 && z<b.z1b) {
        const [s,l]=deckFrame(b,x,z);
        if (s>b.sA && s<b.sB && abs(l)<b.w/2-.25 && abs(deckTop(b,s)-y)<3) return true;
      }
    };
    // Rows with no other deck in their grid cells need no test between them.
    const free=[];
    let busy=0, was=0;
    for (let i=0;i<n;i++) {
      const [x,y,z,nx,nz]=R[i], o=(hw-.1)*sd;
      was=busy; busy=0;
      let ok=G[i]>1.3 && !blocked(x+nx*o,z+nz*o,y,nx,nz);
      if (ok && G[i]<3) ok=!onGround?.(x+nx*o,z+nz*o,.6);
      if (ok && i && (was || busy)) { const q=R[i-1]; if (blocked((x+q[0])/2+nx*o,(z+q[2])/2+nz*o,(y+q[1])/2,nx,nz)) free[i-1]=ok=false; }
      free.push(ok);
    }
    // Noise barrier: homes beside the edge and reaching its height. Short gaps are closed, short pieces dropped.
    const quiet=new Uint8Array(n);
    if (fast && homes?.size) for (let i=0;i<n;i+=2) {
      const [x,y,z,nx,nz]=R[i];
      for (const o of [16,34]) {
        const a=x+nx*(hw+o)*sd, b=z+nz*(hw+o)*sd, h=homes.get(cell32(a,b));
        if (h && ht(a,b)+h>y-2) { for (let k=max(0,i-5);k<=min(n-1,i+5);k++) quiet[k]=1; break; }
      }
    }
    const S=(K,prof,col,...a)=>sd>0 ? strips(B,K,prof,col,...a) : strips(B,K,prof.map(([o,y])=>[-o,y]).reverse(),col.map(c=>c.b ? Object.assign(c.b.slice(),{b:c}) : c).reverse(),...a);
    const H=fast ? .95 : .42;
    run(i=>free[i],(a,b)=>{
      const K=thinRows(R,a,b);
      S(K,[[hw-.2,-.03],[hw-.14,H],[hw+.05,H],[hw+.05,-.52]],[Object.assign(dirt.slice(),{b:rim}),rim,Object.assign(rim.slice(),{b:wet})]);
      if (!fast) {
        S(K,[[hw-.1,1],[hw-.1,1.09],[hw-.02,1.09],[hw-.02,1]],[RAIL,RAIL,RAIL]);
        for (let i=a;i<b;i++) {
          const [x,y,z,nx,nz]=R[i], ux=nz, uz=-nx, m=hw-.06;
          // Two-sided post, seen from the road and from the street below.
          for (const f of [1,-1]) {
            const c=RAIL.map(v=>v*.8), q=(t,h)=>B.v(x+nx*m*sd+ux*t*f,y+h,z+nz*m*sd+uz*t*f,-nx*f*.87,LEAN,-nz*f*.87,c,-1,.5,0);
            B.q(q(.05,H),q(-.05,H),q(-.05,1),q(.05,1));
          }
        }
      }
    });
    if (fast) run(i=>free[i] && quiet[i],(a,b)=>{
      if (R[b][5]-R[a][5]<24) return;
      S(thinRows(R,a,b),[[hw-.09,H],[hw-.09,3.2],[hw,3.2],[hw,H]],[PANEL,RAIL,PANEL],-2,1);
    });
  }
  // Underside: the dark gap between two box girders with a cross beam about every 12 m.
  if (w>=9 && w<=16) run(i=>G[i]>5,(a,b)=>{
    const g=w*.1;
    strips(B,thinRows(R,a,b),[[g,-1.4],[-g,-1.4]],[SLOT]);
    for (let i=a+2;i<b;i+=4) { const p=R[i], q=R[i-1], f=.5/(p[5]-q[5]||1); if (f<1) strips(B,[p.map((v,k)=>v+(q[k]-v)*f),p],[[g,-1.42],[-g,-1.42]],[TB[8]]); }
  });
  // Expansion joints: a pale concrete band with the dark steel gap in it, about every 96 m.
  for (let i=2,next=30;i+2<n;i++) if (R[i][5]>=next) {
    next=R[i][5]+96;
    if (G[i]<3 || r.zebra?.gate(R[i][0],R[i][2],1)) continue;
    const p=R[i],q=R[i+1],L=q[5]-p[5]||1,at=d=>p.map((v,k)=>v+(q[k]-v)*d/L);
    strips(B,[at(-.4),at(.4)],[[-hw+.2,.018],[hw-.2,.018]],[TB[8]]);
    strips(B,[at(-.07),at(.07)],[[-hw+.2,.028],[hw-.2,.028]],[JOINT]);
  }
}
// Piers and trusses of the sea crossings (sea-decks.js). Sections are estimates. far leaves out posts and floor beams.
const SEA_STEEL = [.5, .55, .57];
function drawSeaPiers(B, P, ys, w, far) {
  const conc = TB[8], cap = conc.map(v => min(1, v * 1.08));
  const rod = (a, b, t) => extrude(B, [[a[0], a[2]], [b[0], b[2]]], [a[1], b[1]], [[t, t], [t, -t], [-t, -t], [-t, t], [t, t]], SEA_STEEL);
  return seaPiers(P, ys, w, {
    girder(p, y) {
      extrude(B, p, y, [[w * .34, -1.3], [w * .24, -GIRDER], [-w * .24, -GIRDER], [-w * .34, -1.3]], conc);
    },
    pier([x, z, y], ux, uz, drop) {
      const foot = ht(x, z) - 2.5, top = y - drop, r = 1.05 + max(0, y - 12) * .026, W = min(w * .78, 13.5) / 2;
      if (top - foot < 4) return;
      prism(B, x, z, ux, uz, top - .4, [[-W, 1.5], [-W, .9], [-r, 0], [r, 0], [W, .9], [W, 1.5]].reverse(), max(1.9, r * 1.7), cap);
      column(B, x, z, r, foot, top - .3, conc);
      column(B, x, z, r + 1.6, foot, max(1.6, ht(x, z) + .4), cap);
    },
    truss([x, z, y, side], ux, uz, gap, dTop, dLow, odd, shoulder) {
      const s = side > 0 ? 1 : -1, px = x - uz * s * (w / 2 + .5), pz = z + ux * s * (w / 2 + .5);
      const qx = px + ux * TRUSS, qz = pz + uz * TRUSS, lo = y - .7, hi = y + gap - .9;
      rod([px, lo, pz], [qx, lo + dLow, qz], .45);
      rod([px, hi, pz], [qx, hi + dTop, qz], .45);
      if (odd) rod([px, lo, pz], [qx, hi + dTop, qz], .3); else rod([px, hi, pz], [qx, lo + dLow, qz], .3);
      // the upper level is wider than its lanes; over the cable spans the bridge model draws this shoulder
      if (shoulder) {
        const o = 3, a = [px + uz * s * o, pz - ux * s * o], b = [qx + uz * s * o, qz - ux * s * o];
        extrude(B, [a, b], [y + gap - .55, y + gap + dTop - .55], [[3.3, .1], [3.3, -.3], [-3.3, -.3], [-3.3, .1], [3.3, .1]], TB[8]);
      }
      if (far) return;
      box(B, px, lo, pz, .5, hi - lo, .5, SEA_STEEL, ux, uz, -1);
      rod([px, hi - .4, pz], [px + uz * s * 17, hi - .4, pz - ux * s * 17], .35);
    },
  });
}
function buildPiers(B, P, ys, w, wi, eAt, hanHit, onGround) {
  // no neighbour grid: a chunk at middle distance, where only the high sea crossings show their piers
  if (!eAt) return void drawSeaPiers(B, P, ys, w, true);
  if (w===5 && (ichonUpper(P[0]) || ichonUpper(P[1]))) return ichonRails(B,P,ys);
  const r=deckWays?.[wi];
  if (r) dressDeck(B,P,ys,r,wi,eAt,hanHit,onGround);
  r?.zebra?.paint(B,P,ys,w/2,r.g || TB[8]);
  // Keep the stock girders and rails. The paired abutments on the
  // Han model carry the whole tied arch, including these two approaches.
  if (r?.c===1 && w===11 &&
      (near(r.pts[0],-4452.9,2860.3) && near(r.pts.at(-1),-4358.9,2681.3) ||
       near(r.pts[0],-4369.1,2675.6) && near(r.pts.at(-1),-4465.9,2858.2))) return;

  if (drawSeaPiers(B, P, ys, w)) return;
  piers(B, P, ys, w, (x, z, y, ux, uz) => {
    for (const s of eAt(x,z)) if (s[7] !== wi) {
      const h = deckAt(x,z,1.6,...s);
      if (h != null && h <= y + 2.6) return true;
    }
    const h = hanHit ? hanHit(x,z,ux,uz,3) : null;
    return h != null && h <= y + 2.6;
  }, onGround);
}
// Pier positions of the southern ramps of Seongsu Bridge: [x, z, deck height, shaft radius, half width of the coping].
// Each is where the line of sight to a pier in those photographs meets the surveyed centre line of its ramp. Piers seen
// in two photographs agree to 1 to 5 m. The third one is hidden and set midway. Radii are estimates.
export const SEONGSU_PIERS = [
  [4970.4,3521.5,30.4,1.5,4.2], [4937.3,3540.5,30.3,1.5,3.4],                         // west slip
  [5043.3,3569.7,30.2,1.5,3.4], [5025,3532.9,30.3,1.5,3.4], [5070.4,3600.9,30.3,1.5,3.4], // east slip
  [4943.2,3567.3,29.1,1.2,3], [4962,3599,29.4,1.2,3],                                 // west loop
  [5017.4,3619.3,29.2,1.2,3], [5049,3607.9,29.1,1.2,3], [5058.5,3692.2,24.7,1.2,3], [5043.9,3695.7,23.9,1.2,3], [5013.2,3695.7,22.5,1.2,3], // east loop, the third moved 7 m to clear the ramp below
  [5127.3,3655.7,30.2,1.5,9,5.8,.7],                                                  // one wide coping under two ramps, offset to its middle
  [4964.9,3638.7,28.7,0,0], [5000.6,3643.4,28.9,0,0],                                // none here: the wide portal of the bridge carries both loops (east side assumed)
];
function piers(B, P, ys, w, openFn, onGround) {
  const conc = TB[8], cap = TB[8].map(v => min(1, v * 1.08)), brg = [.16, .16, .17];
// 코핑: 윗면 폭 W, 아래 기둥 쪽으로 좁아짐 (깊이 1.9 m). 거더 밑(-1.38)과 코핑 사이 0.19 m에 받침이 보인다. 윗면은 빗물 자국으로 어둡다
  const coping = (px, pz, ux, uz, capY, W, bw) => {
    prism(B, px, pz, ux, uz, capY - .4, [[-W, 1.28], [-W, .9], [-bw, 0], [bw, 0], [W, .9], [W, 1.28]].reverse(), 1.9, cap, .6);
    for (const o of [-W * .6, -W * .2, W * .2, W * .6]) post(B, px - uz * o, pz + ux * o, .3, capY + .88, capY + 1.08, ux, uz, brg);
  };
  const known = P[0][0] > 4500 && P[0][0] < 5500 && P[0][1] > 3300 && P[0][1] < 4000 ? SEONGSU_PIERS : [];
  for (const [x, z, y, r, W, dx = 0, dz = 0] of known) if (r) for (let i = 1; i < P.length; i++) {
    const [ax, az] = P[i - 1], [ux, uz, len] = dir(P[i - 1], P[i]), t = (x - ax) * ux + (z - az) * uz;
    if (t < 0 || t >= len || abs((z - az) * ux - (x - ax) * uz) > 1.5) continue;
    const top = ys[i - 1] + (ys[i] - ys[i - 1]) * t / len;
    if (abs(top - y) > 4) continue;
    coping(x + dx, z + dz, ux, uz, top - 2.45, W, r + .4);
    shaft(B, x + dx, z + dz, r, ht(x + dx, z + dz), top - 2.75, conc, false, ux, uz, false, i);
    break;
  }
  for (let i = 1, acc = 0, nextP = 18; i + 1 < P.length; i++) {
    acc += dir(P[i - 1], P[i])[2];
    const [px, pz] = P[i];
    if (acc < nextP || ys[i] - ht(px, pz) < 3.4) continue;
    nextP = acc + 32;
    if (insideYeoui(px,pz)) continue;
    if (known.some(k => hypot(px-k[0],pz-k[1])<22 && abs(ys[i]-k[2])<4)) continue;
    // Never plant an expressway pier on either line 7 track.
    if (px>7750 && px<8130 && pz>3070 && pz<4030 &&
        abs((px-7443.7)*.94192+(pz-4939.5)*.33583 - (cdStation(P[i])*.01-3))<7) continue;
    const [ux, uz] = dir(P[i - 1], P[i + 1]), nx = -uz, nz = ux, capY = ys[i] - 2.45, two = w > 16, cols = two ? [-w * .22, w * .22] : [0];
    const op = (x, z) => openFn(x, z, capY, nz, -nx, 1);
    if (openings && cols.some(o=>overOpening(px+nx*o,pz+nz*o,1.65))) continue;
    // 기둥은 아래 차도(지상 도로 c<=4) 위에 세우지 않는다. 기둥 둘짜리(넓은 상판)도 기둥마다 본다 (서울로7017 아래 차로 한가운데 기둥)
    if (curV?.has(Math.round(px * 2) + ',' + Math.round(pz * 2)) || op(px, pz) || (two ? cols.some(co => onGround?.(px + nx * co, pz + nz * co, 1.4)) : onGround?.(px, pz, 1.4))) continue;
    const W = min(w * .78, 13.5) / 2;
    coping(px, pz, ux, uz, capY, W, two ? W : min(W, 1.6));
    for (const co of cols) {
      const cx = px + nx * co, cz = pz + nz * co;
      if (op(cx, cz)) continue;
      // The riverbank pass lowers wet terrain after the worker has read the DEM.
      const cover = ht(cx, cz, 1), bed = ht(cx, cz);
      const foot = (cover===3 || cover===6) && cx>-5700 && cx<-2000 && cz>1900 && cz<5100 ? min(bed,3.2) : bed;
      shaft(B, cx, cz, two ? .85 : 1.05, foot, capY - .3, conc, two, ux, uz, onGround?.(cx, cz, 4.4) && cover!==3, i);
    }
  }
}
// Bearing block: four sides, the top and bottom are never seen.
function post(B, x, z, h, y0, y1, ux, uz, c) {
  for (let k=0;k<4;k++) {
    const [a,b]=[[1,1],[-1,1],[-1,-1],[1,-1]][k],[d,e]=[[-1,1],[-1,-1],[1,-1],[1,1]][k],nx=(a+d)/2,nz=(b+e)/2;
    const v=(s,t,y)=>B.v(x+h*(s*ux-t*uz),y,z+h*(s*uz+t*ux),nx*ux-nz*uz,0,nx*uz+nz*ux,c,-1,.5,0);
    const p=v(a,b,y0),q=v(d,e,y0),r=v(d,e,y1),s=v(a,b,y1);
    B.q(p,q,r,s);
  }
}
const P10=Array.from({length:10},(_,k)=>[Math.cos(k*Math.PI/5),Math.sin(k*Math.PI/5)]);
const CHAMFER=[[1,-.62],[1,.62],[.62,1],[-.62,1],[-1,.62],[-1,-.62],[-.62,-1],[.62,-1]].map(([a,b])=>[a*.93,b*.93]);
// Pier shaft: round for a single column, a chamfered square under a portal. Rain runs down from the coping, splash darkens the foot.
// A down pipe on the face away from traffic, and yellow and black hazard sheeting where a lane passes within 4.4 m (estimates).
function shaft(B, x, z, r, foot, top, c, square, ux, uz, lane, seed) {
  const Q=square ? CHAMFER : P10, n=Q.length, y=[foot-2.5,min(foot+1.1,top),top], at=(k,m,h)=>{ const [a,b]=Q[k%n]; return [x+(a*ux-b*uz)*r*m,h,z+(a*uz+b*ux)*r*m]; };
  const N=(a,b)=>[a*ux-b*uz,a*uz+b*ux];
  for (let k=0;k<n;k++) {
    const p=Q[k],q=Q[(k+1)%n],l=hypot(p[0]+q[0],p[1]+q[1]),flat=N((p[0]+q[0])/l,(p[1]+q[1])/l);
    const V=(j,h)=>{ const [nx,nz]=square ? flat : N(...Q[j%n]), tone=(h===0 ? .55 : h===1 ? .98 : STAIN[(j%n+seed)%10])*(.86+.1*nx);
      return B.v(...at(j,1,y[h]),nx,0,nz,c.map(v=>v*tone),-1,.5,y[h]-foot); };
    for (const h of [0,1]) B.q(V(k,h),V(k+1,h),V(k+1,h+1),V(k,h+1));
    if (!lane || top-foot<2.5) continue;
    // Sheeting 1.2 m high: a black sleeve and slanted yellow bars, two per face.
    const nx=flat[0]*.87,nz=flat[1]*.87,S=(j,h,m,col)=>B.v(...at(j,m,foot+h),nx,LEAN,nz,col,-1,.5,0);
    B.q(S(k,.18,1.015,INK),S(k+1,.18,1.015,INK),S(k+1,1.38,1.015,INK),S(k,1.38,1.015,INK));
    for (const h of [.18,.78]) B.q(S(k,h,1.03,STRIPE),S(k+1,h+.3,1.03,STRIPE),S(k+1,h+.6,1.03,STRIPE),S(k,h+.3,1.03,STRIPE));
  }
  if (top-foot<4) return;
  const s=seed&1 ? 1 : -1, m=r+.02, w=.085;
  const v=(a,b,h,na,nb)=>{ const [ox,oz]=N(a,b),[nx,nz]=N(na,nb); return B.v(x+ox,h,z+oz,nx*.87,LEAN,nz*.87,PIPE,-1,.5,0); };
  for (const [a,b,A,D,na,nb] of [[m+.15,-w,m+.15,w,1,0],[m+.15,w,m-.12,w,0,1],[m-.12,-w,m+.15,-w,0,-1]])
    B.q(v(a*s,b*s,foot+.2,na*s,nb*s),v(A*s,D*s,foot+.2,na*s,nb*s),v(A*s,D*s,top+.3,na*s,nb*s),v(a*s,b*s,top+.3,na*s,nb*s));
}
