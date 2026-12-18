// 서울시 버스 노선,배차 기반 AI 시내버스 + 도로 그래프 기반 AI 차량 및 신호등 연동
import { inCgcBand } from '../cheonggyecheon.js';
import roundabouts from './roundabouts.json' with { type: 'json' };
import { busDisplay } from './bus-display.js';
import { BOARD_RADIUS, WAVE_RADIUS, canWaveToBus, waveToBus, stepBusDoors, frameBusExit } from './bus-call.js';
import * as THREE from '../three-ns.js';
import { InstancedBufferAttribute } from 'three';
import { finishCar } from '../fleet/exterior.js';
import { parkedGeometry, loadTrafficPack as _loadTrafficPack } from '../fleet/models.js';
export { setFleetSpecs } from '../fleet/specs.js';
import { setTrafficMeta, getTrafficMeta, patchShader, colorPart } from '../props/streetlights.js';
import { key as cellKey } from '../props/streetlight-placement.js';
export { createStreetlights } from '../props/streetlights.js';
export { createBusStops } from '../props/bus-stops.js';
import { inHanBridgeWaterCorridor, bridgeSurfaceAt } from '../han-geo.js';
import { loadGlbGeometries } from '../glb-lite.js';
import { warmHidden } from '../zero-hitch.js';
import { assetUrl, pointInPoly, fmt, segProj } from '../streamer.js';
import { loadTransitPoints, TRANSIT_KIND } from '../transit-points.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { parseRoadNames, pickRoadName, pickRoadAhead, signNumbers } from './road-names.js';
import { CHUNK_SIZE } from '../chunk-format.js';
import { wanted, honk, siren, lifeText } from './street-life.js';
import { createBreakables } from './breakables.js';
import { FleetSpecs } from '../fleet/specs.js';
import { hypot as Mhypot } from '../hyp.js';
export { wanted } from './street-life.js';

export const loadTrafficPack = async url => {
  const [r, m] = await Promise.all([
    _loadTrafficPack(url),
    fetch(assetUrl('data/traffic-meta.json')).then(x => (x.ok ? x.json() : null)).catch(() => null),
  ]);
  if (m) setTrafficMeta(m);
  return r;
};

const { min: Mmin, max: Mmax, abs: Mabs, floor: Mfloor, round: Mround, ceil: Mceil, sin: Msin, cos: Mcos, atan2: Matan2, sqrt: Msqrt, acos: Macos, PI } = Math;
const BRIDGE_LAT_TOL = 1.5;

function classifyHanEdge(pts) {
  // [BLDG-B] every Han bridge corridor lies within about 30 km of the origin: regional edges far from Seoul skip the 10 m sampling
  if (Mabs(pts[0]) > 45e3 || Mabs(pts[1]) > 45e3) return 0;
  let cr = 0;
  for (let i = 0; i + 3 < pts.length; i += 2) {
    const ax = pts[i], az = pts[i + 1], dx = pts[i + 2] - ax, dz = pts[i + 3] - az, m = Mmax(1, Mceil(Mhypot(dx, dz) / 10));
    for (let k = 0; k <= m; k++) {
      const x = ax + dx * k / m, z = az + dz * k / m;
      if (!inHanBridgeWaterCorridor(x, z)) continue;
      cr = 1;
      if (bridgeSurfaceAt(x, z, BRIDGE_LAT_TOL, Infinity, true) === null) return 2;
    }
  }
  return cr;
}

let SEOUL_BUS_LINES = { blue: [], green: [] };

const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _pos = new THREE.Vector3();
const _scale = new THREE.Vector3(1, 1, 1), _zeroScale = new THREE.Vector3(0, 0, 0);
const _euler = new THREE.Euler(0, 0, 0, 'YXZ'), _col = new THREE.Color(), _sigCol = new THREE.Color(), _lvC = new THREE.Color();
// [BLDG-A] 버스 도색 칸 색: 채널마다 2 + 몸(0~255) + 띠(0~255)/256, 파랑 정수부에 무늬 x 256(셰이더 veh가 풂, scripts/patches/bus-livery.mjs)
const packLiv = (im, i, [body, band, pat]) => {
  _col.setHex(body); _lvC.setHex(band); const q = v => Mmin(255, Mmax(0, Mround(v * 255)));
  im.setColorAt(i, _col.setRGB(2 + q(_col.r) + q(_lvC.r) / 256, 2 + q(_col.g) + q(_lvC.g) / 256, 2 + 256 * pat + q(_col.b) + q(_lvC.b) / 256));
};
const TOD_N = { night: 1, sunset: 0.6, morning: 0.15, noon: 0 };

// Korean 4-phase signal aspect encodings (match public/data/traffic-meta.json lensFrag):
// veh (instanceColor.r): 0.00=Green, 0.25=Green+LeftArrow, 0.50=Yellow, 0.75=Red+LeftArrow, 1.00=Red
// ped (instanceColor.g): 0.00=PedRed, 0.50=PedGreenBlinkOff, 1.00=PedGreenOn
export const SIGNAL_VEH = { GREEN: 0, GREEN_LEFT: 0.25, YELLOW: 0.5, RED_LEFT: 0.75, RED: 1 };
export const SIGNAL_PED = { RED: 0, BLINK_OFF: 0.5, GREEN: 1 };
export const SIGNAL_FLAG = { LEFT_ARROW: 1, DIAGONAL: 2, MAJOR_4WAY: 4, PED_LIGHT: 8 };

const CYCLE_STD = 42, CYCLE_DIAG = 55;

function hashSeed(a, b) {
  let h = Math.imul((a * 73856093) ^ (b * 19349663), 2654435761);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}

// Smooth avenue green-wave phase offset so driving down major Seoul corridors feels alive
function corridorOffset(cx, cz, flags) {
  const cyc = (flags & SIGNAL_FLAG.DIAGONAL) ? CYCLE_DIAG : CYCLE_STD;
  const wave = Mfloor(cx / 180) * 5.5 + Mfloor(cz / 180) * 7.0 + hashSeed(Mround(cx), Mround(cz)) * 2.5;
  return ((wave % cyc) + cyc) % cyc;
}

function boxParts(specs, base) {
  const parts = base ? [base] : [];
  for (const [w, h, d, x, y, z, hex, sym] of specs) {
    _col.setHex(hex);
    for (const s of sym ? [-1, 1] : [1]) parts.push(colorPart(new THREE.BoxGeometry(w, h, d), x * s, y, z, [_col.r, _col.g, _col.b]));
  }
  const geo = mergeGeometries(parts, false);
  for (const p of parts) p.dispose();
  geo.computeBoundingSphere();
  return geo;
}

function eachNear(m, gx, gz, fn, r = 1) {
  for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++)
    for (const v of m.get(cellKey(gx + dx, gz + dz)) || []) fn(v);
}

function buildSeoulBusGeometry() {
  const geo = parkedGeometry('shuttle').clone(), p = geo.attributes.position, col = geo.attributes.color;
  for (let i = 0; i < p.count; i++) {
    const r = col.getX(i), b = col.getZ(i);
    if ((b > 0.22 && b > r * 3) || (p.getY(i) < 1.7 && r > 0.7 && (Mabs(p.getX(i)) > 1.2 || Mabs(p.getZ(i)) > 4.8))) col.setXYZ(i, 1, 1, 1);
  }
  const bus = boxParts([
    [1.84, 0.3, 0.04, 0, 2.66, 4.9, 0x04f808],
    [0.46, 0.18, 0.05, 0.9, 0.78, 4.9, 0xd0e0f0, 1],
    [0.26, 0.58, 0.05, 1.04, 0.96, -4.93, 0xd02028, 1],
  ], geo);
  // 축간 거리와 타이어는 보존하고 앞뒤 오버행을 상세 모델에 맞춘다.
  const pos = bus.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const z = pos.getZ(i);
    pos.setZ(i, z + Math.sign(z) * Mmax(0, Mabs(z) - 3.6) * .55);
  }
  return bus;
}

const buildTrafficPoleGeometry = () => boxParts(getTrafficMeta().trafficPoleSpecs || [[0.22, 5.7, 0.22, 0, 2.85, 0, 0x2b313a]]);

// [BLDG-B] seoul-signal.glb Structure carries a fixed road-name blade '서울대로 / SEOUL-DAERO' (scripts/blender/gen_seoul_signal.py,
// 1.92 x 0.54 m at x 1.62, y 5.26) inside the box of the dynamic plate (traffic-road-signs 1.96 x 0.57 x 0.096 m), so it only showed
// where a plate is hidden: regional heads with no OSM name (gpu-a shots-1213-x, Gwangju Sangmu facing 90 degrees). Its triangles (all
// three corners inside that box) are dropped from the index; the clamps and hanger straps above stay. Returns the count dropped
export function stripSignBlade(geo) {
  const P = geo?.attributes?.position, I = geo?.index;
  if (!P || !I) return 0;
  const inBox = i => Mabs(P.getX(i) - 1.62) <= 0.99 && Mabs(P.getY(i) - 5.26) <= 0.29 && Mabs(P.getZ(i)) <= 0.06;
  const keep = [];
  for (let t = 0; t < I.count; t += 3) { const a = I.getX(t), b = I.getX(t + 1), c = I.getX(t + 2); if (!(inBox(a) && inBox(b) && inBox(c))) keep.push(a, b, c); }
  const n = (I.count - keep.length) / 3;
  if (n) geo.setIndex(keep);
  return n;
}

export function pickRoadSignIdx(x, z, yaw, signs = getTrafficMeta().roadSigns) {
  if (!signs?.length) return 0;
  const hasYaw = Number.isFinite(yaw), ax = hasYaw ? Mcos(yaw) : 0, az = hasYaw ? -Msin(yaw) : 0;
  let best = 0, bestS = Infinity;
  for (let i = 0; i < signs.length; i++) {
    const r = signs[i];
    for (let j = 2; j + 3 < r.length; j += 2) {
      const p = segProj(x, z, r[j], r[j + 1], r[j + 2], r[j + 3]), d = Msqrt(p[3]);
      let sc = d;
      if (hasYaw && d < 120 && p[4] > 1) sc -= Mabs((r[j + 2] - r[j]) * ax + (r[j + 3] - r[j + 1]) * az) / Msqrt(p[4]) * 45 * (1 - d / 120);
      if (sc < bestS) { bestS = sc; best = i; }
    }
  }
  return best;
}

// 교차로 도로명판 아틀라스(2048x2048, 512x128 칸 64개). 칸 내용은 지금 보이는 신호등 머리의 실제 도로명으로 바꿔 그립니다.
const RS_FONT = '"Noto Sans KR","Noto Sans CJK KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
function drawRoadSignCell(ctx, i, ko, en, nums) {
  const ox = (i & 3) * 512, oy = (i >> 2) * 128;
  ctx.fillStyle = '#004C97';
  ctx.fillRect(ox, oy, 512, 128);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(ox + 8, oy + 8, 496, 112, 8); else ctx.rect(ox + 8, oy + 8, 496, 112);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // nums === false: 교차로명판(화살표,번호 없음, 이름만 크게)
  if (nums !== false) for (const s of [-1, 1]) {
    const tip = ox + (s < 0 ? 22 : 490), mid = tip - s * 22, end = tip - s * 44;
    ctx.beginPath();
    ctx.moveTo(tip, oy + 64); ctx.lineTo(mid, oy + 46); ctx.lineTo(mid, oy + 56);
    ctx.lineTo(end, oy + 56); ctx.lineTo(end, oy + 72); ctx.lineTo(mid, oy + 72); ctx.lineTo(mid, oy + 82);
    ctx.closePath(); ctx.fill();
  }
  let tx0 = ox + (nums === false ? 26 : 70), tx1 = ox + (nums === false ? 486 : 442);
  if (nums) {
    ctx.font = `700 30px ${RS_FONT}`;
    ctx.fillText(String(nums[0]), ox + 92, oy + 64, 52);
    ctx.fillText(String(nums[1]), ox + 420, oy + 64, 52);
    tx0 = ox + 124; tx1 = ox + 388;
  }
  const cx = (tx0 + tx1) / 2, w = tx1 - tx0;
  ctx.font = `800 ${ko.length > 7 ? 40 : 50}px ${RS_FONT}`;
  ctx.fillText(ko, cx, en ? oy + 50 : oy + 66, w);
  if (!en) return;
  ctx.fillStyle = '#eef5ff';
  ctx.font = '700 25px "Noto Sans","Inter",Arial,sans-serif';
  ctx.fillText(en, cx, oy + 96, w);
}

// 아틀라스는 GPU에만 둔다(2048x2048 캔버스 16 MB를 들고 있지 않음, iOS에서는 캔버스도 GPU 메모리를 따로 잡는다).
// 칸은 512x128 작은 캔버스에 같은 좌표계(정수 평행이동)로 그려 그 자리에 올리므로 칸 안 픽셀은 큰 캔버스에 그리던 때와 같다.
function buildRoadSignAtlas(signs) {
  if (typeof document === 'undefined') return new THREE.CanvasTexture({ width: 1, height: 1 });
  const t = Object.assign(new THREE.DataTexture(null, 2048, 2048, THREE.RGBAFormat), { colorSpace: THREE.SRGBColorSpace, anisotropy: 8, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true });
  t.source.dataReady = false; t.needsUpdate = true;
  const q = t.userData.q = new Map();
  for (let i = 0; i < 64; i++) q.set(i, i < signs.length ? [signs[i][0], signs[i][1], null] : null);
  return t;
}

// 짧은 Float32Array 수만 개(간선 점, 역방향 점, 누적 길이)는 배열마다 버퍼를 따로 잡으면 개당 약 200 B가 붙는다.
// 큰 풀의 subarray 보기로 나눠 주면 그래프 힙이 약 4 MB 준다 (값과 길이는 같다).
let fPool = null, fAt = 0;
const fArr = n => {
  if (!fPool || fAt + n > fPool.length) { fPool = new Float32Array(Math.max(65536, n)); fAt = 0; }
  return fPool.subarray(fAt, fAt += n);
};
// 청크의 일방통행 방향은 점 순서다. 양방향 상판만 역방향 경로를 만든다.
export function viaductEdges(s, id = -1) {
  const out = [], n = s.pts.length;
  for (let rev = 0; rev < (s.o ? 1 : 2); rev++) {
    const pts = new Float32Array(n * 2), ys = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const k = rev ? n - 1 - i : i;
      pts[i * 2] = s.pts[k][0]; pts[i * 2 + 1] = s.pts[k][1]; ys[i] = s.ys[k];
    }
    const e = mkEdge(id - out.length, -1, -1, s.c, s.w, pts, ys);
    if (e) { e.ow = +!!s.o; out.push(e); }
  }
  return out;
}

// A narrowing fork has moving lane centres even along a straight arm.
const forkLane = e => e.taperEnd || e.forkEnd || e.forkStart;
// 횡가속도 2 m/s²를 가정한 추정 속도, 최대 30 km/h.
const ringSpeed = e => Mmin(8.33, Msqrt(2 * e.ring));
export function turnOf(e, n) {
  if (e.slipRight != null && n?.id === e.slipRight) return 2;
  if (e.ring && n) return n.ring ? 0 : 2;
  if (n && n === e.krMain) return 0;
  // An acute fork can run almost back along the approach without
  // sharing its start node. Never interpret its small sine as straight.
  if (e.ow && n && !e.ys && !n.ys && (n.ow || n.sep) && e.dx1 * n.dx0 + e.dz1 * n.dz0 < -.9) return 1;
  const r = n ? n.dx0 * -e.dz1 + n.dz0 * e.dx1 : 0;
  return r > 0.4 ? 2 : r < -0.4 || (e.u >= 0 && n?.v === e.u) ? 1 : 0;
}

// 회전 중인 차의 앞 범퍼가 2초 안에 지날 진입점. 짧은 호 다음도 보되 진출할 차는 거기서 끊는다.
export function markCirculating(ag, occupied) {
  const e = ag.edge, m = ag.motion, reach = ag.len * .5 + 2 * m[1] + 1 - (e.L - m[0]);
  if (reach <= 0) return;
  occupied.add(e.v);
  const n = ag.nx;
  if (ag.nf !== e || !n?.ring || reach <= n.L) return;
  occupied.add(n.v);
  if (ag.n2e === n && ag.n2?.ring && reach > n.L + ag.n2.L) occupied.add(ag.n2.v);
}

function mkEdge(id, u, v, c, w, pts, ys, ring = 0) {
  const n = pts.length >> 1, cumLen = fArr(n);
  let L = 0;
  for (let i = 1; i < n; i++) cumLen[i] = (L += Mhypot(pts[i * 2] - pts[i * 2 - 2], pts[i * 2 + 1] - pts[i * 2 - 1]));
  if (L < (ring ? 1 : ys ? 12 : 6)) return null;
  const k = n * 2, l0 = cumLen[1] || 1, l1 = L - cumLen[n - 2] || 1;
  return {
    id, u, v, c, w, pts, ys, ring, cumLen, L, mx: (pts[0] + pts[k - 2]) * 0.5, mz: (pts[1] + pts[k - 1]) * 0.5,
    dx0: (pts[2] - pts[0]) / l0, dz0: (pts[3] - pts[1]) / l0, dx1: (pts[k - 2] - pts[k - 4]) / l1, dz1: (pts[k - 1] - pts[k - 3]) / l1,
    b: c <= 2 && (!ys || w >= 6.5), bridge: false, el: -1, ea: 0, stopS: -1, sn: '',
    ri: -1, sep: 0, ow: 0, crA: null, crRaw: null, clA: null, cr: 0, cl: 0, ib: false, ibL: null, ibR: 0, icr: null, // 나중에 붙는 필드를 미리 두어 모든 간선이 한 모양(객체 안 슬롯)을 쓴다
  };
}

// 모퉁이 인도까지 바깥으로 넓혀 찾는다(넓은 간선 교차로는 모퉁이가 중심에서 40m 넘게 떨어진다).
const HEAD_ORD = [];
for (let i = 0; i < 15; i++) for (let j = 0; j < 12; j++) HEAD_ORD.push([i * 3.4, j * 3.4]);
HEAD_ORD.sort((p, q) => p[0] + p[1] - q[0] - q[1]);
function placeIntersectionHeads(cx, cz, ang0, spanM, major4Way, clearFn, out = []) {
  out.length = 0;
  const bA = Mmax(8.5, Mmin(24, spanM * 0.76)), bS = Mmax(5.8, Mmin(18, spanM * 0.48));
  for (const ax of major4Way ? [0, 1] : [0]) for (const fl of [0, PI]) {
    const ang = ang0 + ax * (PI * 0.5) + fl, fx = Msin(ang), fz = Mcos(ang);
    for (const [da, ds] of HEAD_ORD) {
      const a = bA + da, s = bS + ds, mx = cx + fx * a - fz * s, mz = cz + fz * a + fx * s;
      if (Mhypot(a, s) > 64 || out.some(o => (o[1] - mx) ** 2 + (o[2] - mz) ** 2 < 12.25) || !clearFn(mx, mz)) continue;
      out.push([ax, mx, mz, ang]); break;
    }
  }
  return out;
}

export function buildRoadGraph(mapRoads, places, zones, mapOW, mapW, opt) {
  const roads = [], rOW = [], rI = [], cellTouch = new Map(), nodes = [], nodeGrid = new Map(), edges = [];
  const pushMap = (m, k, ...v) => { let a = m.get(k); if (!a) m.set(k, a = []); a.push(...v); };
  const kF = (x, z, s) => cellKey(Mfloor(x / s), Mfloor(z / s)), k4 = (x, z) => cellKey(Mround(x / 4), Mround(z / 4));
  // 청크에 남은 원호를 복원한다. 다른 지역이나 버전의 그래프에는 적용하지 않는다.
  const arcs = new Map(), extra = [], links = [], ringOf = new Map();
  for (const [radius, approaches, ...rows] of roundabouts) {
    if (!rows.every(([i, , , x, z]) => i < 0 || (mapRoads?.[i] && Mhypot(mapRoads[i][2] - x, mapRoads[i][3] - z) < 1.3))) continue;
    links.push(...approaches);
    for (const [i, ...road] of rows) {
      ringOf.set(road, radius);
      if (i < 0) extra.push(road);
      else arcs.set(i, road);
    }
  }
  (mapRoads || []).forEach((r, i) => { if (r[0] <= 4 && r.length >= 6) {
    if (arcs.has(i)) { roads.push(arcs.get(i)); rOW.push('1'); rI.push(i); return; }
    // 일방 선의 지도 폭이 등급 기본값(18,22m)이라 실제 청크 차도보다 넓은 곳은 청크 폭(manifest.mapW)을 쓴다(고가 램프 등).
    roads.push(mapW?.[i] ? [r[0], mapW[i], ...r.slice(2)] : r); rOW.push(mapOW?.[i]); rI.push(i);
    const seen = new Set();
    for (let i = 2; i + 1 < r.length; i += 2) { const k = k4(r[i], r[i + 1]); if (!seen.has(k)) { seen.add(k); cellTouch.set(k, (cellTouch.get(k) || 0) + 1); } }
  } });
  for (const road of extra) { roads.push(road); rOW.push('1'); rI.push(-1); }
  for (const road of links) if (!road.exit) { roads.push(road); rOW.push('1'); rI.push(-2); }
  const nodeAt = (x, z, cls, ring = 0) => {
    const gx = Mround(x / 5), gz = Mround(z / 5);
    let bi = -1, bd = 49;
    eachNear(nodeGrid, gx, gz, id => { const n = nodes[id], d = (n[0] - x) ** 2 + (n[1] - z) ** 2; if (d < bd && (!(ring || n.ring) || d < 2.25)) { bd = d; bi = id; } });
    if (bi >= 0) { nodes[bi][2] = Mmin(nodes[bi][2], cls); return bi; }
    const id = nodes.length;
    nodes.push([x, z, cls, [], -1, id]);
    if (ring) nodes[id].ring = ring;
    pushMap(nodeGrid, cellKey(gx, gz), id);
    return id;
  };
  let maskedHanEdges = 0;
  // 분리 차로(중앙분리대 양쪽에 따로 그린 일방 도로): 같은 등급의 나란한 선이 4m~폭 안에 있으면 그 선은 일방이다.
  // 우측 통행이라 짝 선이 왼쪽에 오는 방향만 달리고, 차로는 두 선 사이 중앙선(sep/2)부터 바깥 가장자리까지 나눈다.
  const segG = new Map();
  roads.forEach((r, ri) => { if (r[0] <= 3 && r[1] >= 7) for (let i = 2; i + 3 < r.length; i += 2) pushMap(segG, kF((r[i] + r[i + 2]) / 2, (r[i + 1] + r[i + 3]) / 2, 40), ri, i); });
  // 청크 도로의 OSM 일방 표시(manifest.mapOW: '1' 선 방향, '2' 반대, '0' 양방향)가 있으면 그것을 따르고, 짝 선 거리는
  // 차로 나눔에만 쓴다(폭의 1.8배까지). 짝이 없는 일방로(ow 1)는 선 중심 폭 w 안에서만 왼쪽 차로를 두어 붙어 그린 반대 차도로 넘어가지 않는다. 표시가 없는 선만 위 추정을 쓴다.
  const oneWay = roads.map((r, ri) => {
    // 이촌 지하차도 서행 두 차로는 나란한 지상 진출로와 층이 다르다.
    if (r[1]===8.25 && r[2]===-781 && r[3]===5268) return [1,0];
    const f = rOW[ri], k = f === '1' ? 1 : f === '2' ? -1 : 0;
    if (f === '0' || r[0] > 3 || (r[1] < 7 && !k)) return k ? [k, 0] : null;
    let n = 0, hit = 0, left = 0, sep = 0;
    for (let i = 2; i + 3 < r.length; i += 2) {
      const mx = (r[i] + r[i + 2]) / 2, mz = (r[i + 1] + r[i + 3]) / 2, l = Mhypot(r[i + 2] - r[i], r[i + 3] - r[i + 1]) || 1, dx = (r[i + 2] - r[i]) / l, dz = (r[i + 3] - r[i + 1]) / l;
      let bd = Infinity, side = 0;
      n++;
      for (let gx = Mfloor(mx / 40) - 1; gx <= Mfloor(mx / 40) + 1; gx++) for (let gz = Mfloor(mz / 40) - 1; gz <= Mfloor(mz / 40) + 1; gz++) {
        const a = segG.get(cellKey(gx, gz));
        if (a) for (let q = 0; q < a.length; q += 2) {
          const o = roads[a[q]], j = a[q + 1];
          if (a[q] === ri || o[0] !== r[0]) continue;
          if (Mabs((o[j + 2] - o[j]) * dx + (o[j + 3] - o[j + 1]) * dz) < 0.94 * Mhypot(o[j + 2] - o[j], o[j + 3] - o[j + 1])) continue;
          const p = segProj(mx, mz, o[j], o[j + 1], o[j + 2], o[j + 3]), d = Msqrt(p[3]);
          if (p[0] > 0 && p[0] < 1 && d > 4 && d < Mmax(r[1], o[1]) * (k ? 1.8 : 1) && d < bd) { bd = d; side = (p[1] - mx) * -dz + (p[2] - mz) * dx; }
        }
      }
      if (bd < Infinity) { hit++; sep += bd; if (side < 0) left++; }
    }
    return k ? [k, hit >= n * 0.6 ? sep / hit : 0] : hit >= n * 0.6 ? [left * 2 >= hit ? 1 : -1, sep / hit] : null;
  });
  const pushPair = (u, v, cls, w, arr, ow, ri, ring) => {
    if (u === v || arr.length < 4) return;
    // 30m 안에서 되돌아가는(130도 넘게 꺾이는) 꼭짓점이 있는 구간은 지도 선 오류(교차로 고리 등)라 차가 서로 겹쳐 달리므로 뺀다.
    for (let i = 2; i + 3 < arr.length; i += 2) {
      const ax = arr[i] - arr[i - 2], az = arr[i + 1] - arr[i - 1], bx = arr[i + 2] - arr[i], bz = arr[i + 3] - arr[i + 1], la = Mhypot(ax, az), lb = Mhypot(bx, bz);
      if (ax * bx + az * bz < -0.64 * la * lb && Mmin(la, lb) < 30) return;
    }
    const pts = fArr(arr.length), h = classifyHanEdge(pts.set(arr) || pts);
    if (h === 2) { maskedHanEdges += 2; return; }
    // The two one-lane U-turns on Nodeul Island inherit the 18 m
    // carriageway width in mapRoads. Match their start coordinates, not IDs.
    if (h && arr.length>=10 && (arr[0]===-1670 && arr[1]===5366 || arr[0]===-1708 && arr[1]===5491)) w = 3.8;
    // The one-lane elevated exit at Ichon crosses the two westbound lanes.
    if (ri===1341 && arr[0]===-1077 && arr[1]===5100) w=5.6;
    if (ri===1338 && arr[0]===-665 && arr[1]===5336) w=12.5;
    // Wonhyo A2 has two lanes per direction. The 11 m generic road
    // width would paint a third lane into the opposite carriageway.
    if (ow && w===11 && (arr[0]===-3374 && arr[1]===4725 || arr[0]===-2390 && arr[1]===4070 ||
        arr[0]===-2383 && arr[1]===4075 || arr[0]===-2307 && arr[1]===4017 ||
        arr[0]===-3761 && arr[1]===5008 || arr[0]===-3373 && arr[1]===4714)) w=6.5;
    const n = arr.length, rev = fArr(n);
    for (let i = 0; i < n; i += 2) { rev[n - 2 - i] = arr[i]; rev[n - 1 - i] = arr[i + 1]; }
    for (const [a, b, P, s] of [[u, v, pts, 1], [v, u, rev, -1]]) {
      if (ow && ow[0] !== s) continue;
      const e = mkEdge(edges.length, a, b, cls, w, P, null, ring);
      if (!e) return;
      // 노량진 고가 진출입로. 7.5m 상판 밑의 지상 연석을 표본에 섞지 않는다.
      if (cls === 0 && w === 7.5 && (
          P[0] === -3590 && P[1] === 5608 && P[n-2] === -3348 && P[n-1] === 5636 ||
          P[0] === -3228 && P[1] === 5616 && P[n-2] === -2943 && P[n-1] === 5455)) {
        e.cr = e.cl = w * .5;
      }
      // Where viaducts or ramps overlap ground roads, a top-down collider
      // cannot identify which lane is usable. Prefer a surveyed side fit.
      const sides = opt?.laneBounds?.[ri];
      if (ow && sides) { [e.cl,e.cr] = sides; e.fitted = 1; }
      e.bridge = h === 1; e.ri = ri; if (ow) ow[1] ? e.sep = ow[1] : e.ow = 1;
      edges.push(e); nodes[e.u][3].push(e.id);
    }
  };
  // 회전부는 7 m보다 짧은 호가 있어 일반 노드 병합 전에 등록한다.
  for (const [p, radius] of ringOf) nodeAt(p[2], p[3], p[0], radius);
  const addLink = (P, i, ow = true) => {
    const c = P[0], ring = ringOf.get(P);
    pushPair(nodeAt(P[2], P[3], c, ring), nodeAt(P.at(-2), P.at(-1), c, ring),
      c, P[1], P.slice(2), ow ? [1, 0] : null, i, ring);
  };
  roads.forEach((P, ri) => {
    const i = rI[ri];
    if (ringOf.has(P) || i === -2) return addLink(P, i);
    let run = [P[2], P[3]], u = nodeAt(P[2], P[3], P[0]);
    for (let i = 4; i + 1 < P.length; i += 2) {
      const x = P[i], z = P[i + 1];
      run.push(x, z);
      if (i + 2 >= P.length || (cellTouch.get(k4(x, z)) || 0) >= 2) {
        const v = nodeAt(x, z, P[0]);
        // At Seoul Arts Center the 5.4 m connector (12014) folds into the
        // next northbound node. Include the last bend on both incoming paths.
        if (x === 3088 && z === 9469 && (rI[ri] === 12017 || rI[ri] === 12020) &&
            nodes[v][0] === 3086 && nodes[v][1] === 9464) run.push(3086,9464);
        pushPair(u, v, P[0], P[1], run, oneWay[ri], rI[ri]);
        u = v; run = [x, z];
      }
    }
  });
  // 광진교 북단. 강변북로와 입체 교차하는 c_23_4의 본선 두 조각과
  // c_22_4의 지상 연결로를 원래 방향대로 붙인다. 기존 간선 번호는 유지한다.
  if (mapRoads?.[14106]?.[2] === 11729 && mapRoads[14106][3] === 2329 &&
      mapRoads[2941]?.[2] === 11439 && mapRoads[2941][3] === 2219) {
    const main = nodeAt(11729,2329,2), ramp = nodeAt(11542,2258,2);
    const merge = nodeAt(11515,2249,2), bank = nodeAt(11439,2219,2);
    pushPair(main,ramp,2,14,[11729,2329,11685,2311,11568,2267,11542,2258],null,-3);
    pushPair(ramp,merge,2,16.1,[11542,2258,11515,2249],null,-3);
    pushPair(merge,bank,2,16.1,[11515,2249,11439,2219],null,-3);
  }
  const restored = [];
  // c_-2_10에서 c_-3_9까지 이촌동 진출입로. 이촌지하차도와 교차하는
  // 지상로는 청크의 차로 방향대로 이촌로에 이어 급회전을 피한다.
  if (mapRoads?.[1341]?.[2]===-1077 && mapRoads[1342]?.at(-2)===-957) {
    const link=(w,p,ow)=>{
      const road = [3,w,...p];
      restored.push(road);
      addLink(road, -4, ow);
    };
    link(7.9,[-957,5166,-976,5156,-1062,5108,-1077,5100]);
    link(12.6,[-1077,5100,-1088,5088,-1104,5064,-1124,5030,-1138,5007],false);
    link(7.9,[-1138,5007,-1141,5001,-1146,4979,-1145,4962]);
    link(7.9,[-1213,4951,-1187,4972,-1172,4981,-1151,4998,-1138,5007]);
    link(15.8,[-1349,4912,-1213,4951],false);
  }
  // Append cross-tile exits after existing roads to keep their IDs stable.
  for (const {exit} of links) if (exit) { roads.push(exit); addLink(exit, -2); }
  // 청크로 복원한 일방통행 차도. 기존 교차로, 터널과 보정 간선의 순서를 보존한다.
  for (const [i, road] of opt?.oneWayLinks?.entries() || []) {
    roads.push(road); restored.push(road); addLink(road, -5 - i);
  }
  // 넓은 일방로와 다른 길이 만나는 갈림길은 지도에서 한 점으로 합쳐진다.
  // 차도 안쪽이 겹치는 쪽은 두 중심선의 수직 거리까지만 왼쪽 차로로 쓴다.
  for (const e of edges) if ((e.ow || e.sep) && !e.ring && e.w >= 8) for (const id of nodes[e.v][3]) {
    const c = edges[id];
    if (c.ring || c.v === e.u || c.w < 8) continue;
    // Keep the approach's lateral speed cap through the first curved,
    // divided exit. Its own curb samples still set the lane positions.
    if (e.fitted && c.sep && c.pts.length > 4 && !c.fitted) c.afterFit = 1;
    const d = e.dx1 * c.dx0 + e.dz1 * c.dz0, sn = e.dx1 * c.dz0 - e.dz1 * c.dx0;
    // 분리도로 안쪽 차로가 양방향 진출로를 침범하는 급각 합류부는
    // 진입 쪽만 좁힌다. 진출로는 이미 중앙선 오른쪽으로 주행한다.
    // 신호 하나를 공유하는 짧은 분기 안에 정차 차량이 나타나면 직진 차로를 막는다.
    if (c.ow && c.L < c.w * 1.5 && sn > .8 && nodes[e.v][3].length > 1) c.forkFrom = e.id;
    if (e.sep) {
      // 서울대입구 동쪽처럼 시작 각도가 작은 우회전 전용 분기다.
      // 본선과 거의 나란해도 출구가 오른쪽으로 휘면 진입 전부터 끝 차로를 쓴다.
      if (e.w >= 14 && c.ow && c.w < e.w && c.L < 90 && d > .91 && sn > .1 && sn <= .4 &&
          e.dx1 * c.dz1 - e.dz1 * c.dx1 > .45 && nodes[e.v][3].length === 2) {
        const ids = nodes[e.v][3], main = edges[ids[0] === id ? ids[1] : ids[0]];
        if (main.sep && e.dx1 * main.dx0 + e.dz1 * main.dz0 > .99) {
          e.slipRight = id;
          // 바로 옆의 진출로까지 하나의 넓은 차도로 측정되는 짧은 본선이다.
          // 분리 폭이 반폭에도 못 미치면 두 도로가 겹치는 쪽에서 진출로 반폭의
          // 절반(추정)을 비워 대기 중인 버스의 뒤쪽이 진출 차로를 가리지 않게 한다.
          if (main.sep < main.w * .5 && main.L < c.L) main.slipLimit = main.w * .5 - c.w * .25;
        }
      }
      // 두 축이 30도 이내로 나란히 붙는 구간에 한정한다(추정).
      // 일반 교차로까지 좁히면 광화문처럼 대기 줄이 교차로를 막는다.
      if (!c.ow && !c.sep && !c.ys && d < -0.866 && sn < -0.18) e.forkEnd = Mmin(e.forkEnd ?? 1, -sn);
      continue;
    }
    if (c.ow && d < -0.75 && sn < -0.18) {
      e.forkEnd = Mmin(e.forkEnd ?? 1, -sn);
      c.forkStart = Mmin(c.forkStart ?? 1, -sn);
    }
    // 강남역 동쪽처럼 일방 진입로와 분리 진출로가 한 점에서 갈라지면
    // 두 안쪽 차로가 같은 공간을 쓴다. 두 도로 축의 각 이등분선까지만
    // 각 차도를 허용한다. 거리 s에서 폭은 s tan(각도/2)이다.
    if (c.sep && !e.ys && !c.ys && d < -0.866 && sn < -0.18) {
      const slope = -sn / (1 - d);
      e.forkEnd = Mmin(e.forkEnd ?? 1, slope);
      c.forkStart = Mmin(c.forkStart ?? 1, slope);
    }
    // 맞은편 진입로가 출구 오른쪽에 붙으면 연석 탐색에 그 차도까지 잡힌다.
    // 분리도로의 바깥 차로는 지도에 있는 반폭을 넘지 않게 한다.
    if (c.sep && d < -0.75 && sn > 0.18) c.forkOuter = true;
    // Where a divided exit opens on the right, end the approach at
    // the angle bisector. The exit keeps its mapped width. If both
    // sides narrow, laneRight keeps the outside open for long turns.
    if (!e.ys && !c.ys && (c.ow || c.sep) && d < -.866 && sn > .18) {
      const slope = sn / (1 - d);
      e.taperEnd = Mmin(e.taperEnd ?? 1, slope);
    }
  }
  const inCampus = (x, z) => (zones || []).some(({ poly: P }) => {
    if (!P || P.length < 6 || !pointInPoly(x, z, P)) return false;
    for (let i = 0; i < P.length; i += 2) if (segProj(x, z, P[i], P[i + 1], P[(i + 2) % P.length], P[(i + 3) % P.length])[3] <= 900) return false;
    return true;
  });
  const candNodes = [], candGrid = new Map();
  // [BLDG-B] opt.arms (regional graphs only): count a junction's arms over incoming edges too. OSM dual carriageways come one way
  // (Tangjeong by Cheonan-Asan station, 2026-12-13), so their junction nodes have 2 outgoing edges and never took a light.
  // An incoming edge is an arm pointing back along it; arms within 25 degrees are one arm. Seoul does not set opt.arms.
  // Only nodes with a one-way arm in (no edge back to where it came from) and a two-way side road use this; the others keep the
  // out-edge rule, so junctions of one-way carriageways only (Busan New Port's container roads, tests/regional-port-freight.mjs)
  // get the lights they had before.
  const inL = opt?.arms ? nodes.map(() => []) : null;
  if (inL) for (const e of edges) inL[e.v].push(e);
  const armsCross = n => {
    const A = [];
    for (const id of n[3]) A.push([edges[id].dx0, edges[id].dz0]);
    for (const e of inL[n[5]]) A.push([-e.dx1, -e.dz1]);
    const U = [];
    for (const a of A) if (!U.some(u => u[0] * a[0] + u[1] * a[1] > 0.9)) U.push(a);
    return U.length >= 3 && U.some((u, i) => U.some((v, j) => j > i && Mabs(u[0] * v[0] + u[1] * v[1]) < 0.72));
  };
  for (const n of nodes) {
    if (n.ring || n[2] > 2 || inCampus(n[0], n[1])) continue;
    if (inL && n[3].length && inL[n[5]].some(e => !n[3].some(id => edges[id].v === e.u)) && n[3].some(id => inL[n[5]].some(e => e.u === edges[id].v))) { if (armsCross(n)) { candNodes.push(n); pushMap(candGrid, kF(n[0], n[1], 40), n); } continue; }
    if (n[3].length < 3) continue;
    let md = 1, e0 = edges[n[3][0]];
    for (let i = 1; i < n[3].length; i++) md = Mmin(md, Mabs(e0.dx0 * edges[n[3][i]].dx0 + e0.dz0 * edges[n[3][i]].dz0));
    if (md < 0.72) { candNodes.push(n); pushMap(candGrid, kF(n[0], n[1], 40), n); }
  }
  const lights = [], used = new Uint8Array(nodes.length), poleB = new Map();
  for (let ri = 0; ri < roads.length; ri++) for (let P = roads[ri], i = 2; i + 3 < P.length; i += 2) {
    for (let gx = Mfloor((Mmin(P[i], P[i + 2]) - 24) / 100), gx1 = Mfloor((Mmax(P[i], P[i + 2]) + 24) / 100); gx <= gx1; gx++)
      for (let gz = Mfloor((Mmin(P[i + 1], P[i + 3]) - 24) / 100), gz1 = Mfloor((Mmax(P[i + 1], P[i + 3]) + 24) / 100); gz <= gz1; gz++)
        pushMap(poleB, cellKey(gx, gz), ri, i);
  }
  const clearRoad = (px, pz) => {
    const a = poleB.get(kF(px, pz, 100));
    if (!a) return true;
    for (let q = 0; q < a.length; q += 2) { const P = roads[a[q]], i = a[q + 1]; if (segProj(px, pz, P[i], P[i + 1], P[i + 2], P[i + 3])[3] < (P[1] * 0.5 + 1.25) ** 2) return false; }
    return true;
  };
  for (const nd of candNodes) {
    if (used[nd[5]]) continue;
    let sx = nd[0], sz = nd[1], cnt = 1, maxW = 8; used[nd[5]] = 1;
    const cl = [nd];
    eachNear(candGrid, Mfloor(nd[0] / 40), Mfloor(nd[1] / 40), o => {
      if (!used[o[5]] && (o[0] - nd[0]) ** 2 + (o[1] - nd[1]) ** 2 < 1444) { used[o[5]] = 1; cl.push(o); sx += o[0]; sz += o[1]; cnt++; }
    });
    const cx = sx / cnt, cz = sz / cnt, e0 = edges[nd[3][0]], lid = lights.length;
    let opposite;
    if (inL && nd[3].length >= 4) for (const id of nd[3]) {
      const e = edges[id];
      if (e.c <= 2 && e.w >= e0.w * .8 && e.dx0*e0.dx0 + e.dz0*e0.dz0 < (opposite ? opposite.dx0*e0.dx0 + opposite.dz0*e0.dz0 : -.8)) opposite=e;
    }
    const ang0 = opposite ? Matan2(e0.dx0-opposite.dx0,e0.dz0-opposite.dz0) : Matan2(e0.dx0,e0.dz0);
    for (const c of cl) { c[4] = lid; for (const eid of c[3]) maxW = Mmax(maxW, edges[eid].w); }
    const flags = SIGNAL_FLAG.LEFT_ARROW | SIGNAL_FLAG.MAJOR_4WAY | SIGNAL_FLAG.PED_LIGHT;
    const spanM = Mmax(11, maxW * 0.65 + 4);
    const heads = placeIntersectionHeads(cx, cz, ang0, spanM, true, clearRoad);
    lights.push([cx, cz, Msin(ang0), Mcos(ang0), corridorOffset(cx, cz, flags), heads, flags, spanM, -1]);
  }
  const BUCKET = 250, edgeBuckets = new Map(), busStops = [];
  for (const e of edges) {
    const lid = nodes[e.v][4];
    if (lid >= 0) { const L = lights[lid]; e.el = lid; e.ea = Mabs(e.dx1 * L[2] + e.dz1 * L[3]) >= (inL ? Math.SQRT1_2 : 0.65) ? 0 : 1; }
    pushMap(edgeBuckets, kF(e.mx, e.mz, BUCKET), e.id);
  }
  for (const st of places || []) if (st.kind === 'station' || st.kind === 'gu') {
    let best = null, bs = 0, bd = 9025;
    eachNear(edgeBuckets, Mfloor(st.x / BUCKET), Mfloor(st.z / BUCKET), eid => {
      const e = edges[eid], P = e.pts;
      if (!e.b || e.L < 35) return;
      for (let i = 0; i + 3 < P.length; i += 2) { const p = segProj(st.x, st.z, P[i], P[i + 1], P[i + 2], P[i + 3]); if (p[3] < bd) { bd = p[3]; best = e; bs = e.cumLen[i >> 1] + p[0] * Msqrt(p[4]); } }
    });
    if (best && best.stopS < 0) {
      best.stopS = Mmin(best.L - 18, Mmax(18, bs));
      best.sn = `${st.name}${st.kind === 'station' ? '역' : ''} 정류소`;
      busStops.push({ name: best.sn, edgeId: best.id, x: st.x, z: st.z });
    }
  }
  // 빌드 전용 격자는 반환되는 clearRoad 클로저가 같은 스코프를 붙잡아 남으므로 비운다(약 4MB)
  [cellTouch, nodeGrid, segG, candGrid].map(m => m.clear());
  return { nodes, edges, lights, busStops, edgeBuckets, maskedHanEdges, clearRoad, restored };
}

// motion[0..13]: 0:distance 1:speed 2:dwell 3:stopCooldown 4:x 5:y 6:z 7:tx 8:tz 9:yaw 10:pitch 11:pitchRise 12:matrixPitch 13:matrixYaw
function sampleEdgeAt(e, motion, out) {
  const s = motion[0], P = e.pts, C = e.cumLen, clamped = Mmax(0, Mmin(e.L, s));
  let idx = 0;
  for (let i = 1; i < C.length; i++) { idx = i - 1; if (C[i] >= clamped) break; }
  const s0 = C[idx], seg = Mmax(0.01, C[idx + 1] - s0), t = (clamped - s0) / seg;
  const ax = P[idx * 2], az = P[idx * 2 + 1], bx = P[idx * 2 + 2], bz = P[idx * 2 + 3];
  out[0] = ax + (bx - ax) * t; out[1] = az + (bz - az) * t; out[2] = (bx - ax) / seg; out[3] = (bz - az) / seg;
  // A lane away from the road's centre would otherwise jump sideways at
  // every polyline vertex (1 m for a lane 3 m out on a 20 degree bend).
  // Interpolate its normals between midpoints on every road.
  if (C.length > 2) {
    const j = idx + (t < .5 ? -1 : 1);
    if (j >= 0 && j + 1 < C.length) {
      // Adjacent arc segments can differ by a factor of twenty.
      const i = 2 * j, len = C[j + 1] - C[j] || 1;
      const f = Mabs(t - .5) * (e.ring ? 2 * seg / (seg + len) : 1), r = f / len;
      const x = out[2] * (1-f) + (P[i+2] - P[i]) * r, z = out[3] * (1-f) + (P[i+3] - P[i+1]) * r;
      const l = Mhypot(x, z) || 1;
      out[2] = x / l; out[3] = z / l;
    }
  }
  if (e.ys) { out[4] = e.ys[idx] + (e.ys[idx + 1] - e.ys[idx]) * t; out[5] = (e.ys[idx + 1] - e.ys[idx]) / seg; }
}

// Authentic Korean 4-phase intersection signal controller:
// Standard 42s cycle (Axis 0: 0..21s, Axis 1: 21..42s); Diagonal Scramble 55s cycle (+13s All-Ped Scramble 42..55s).
// Per-axis 21s sequence:
//   0.0..10.5s: Straight Green + Parallel Ped Green (0..7.0s steady, 7.0..10.5s 2Hz blink)
//  10.5..14.5s: Green + Protected Left-Turn Arrow (if hasLeftArrow) + Ped Red
//  14.5..17.0s: Red + Protected Left-Turn Arrow (if hasLeftArrow) + Ped Red
//  17.0..19.5s: Yellow + Ped Red
//  19.5..21.0s: All-Red Safety Clearance
const _phaseScratch = { veh: 1, ped: 0 };
// [BLDG-B] phaseFlash: after each signalPhaseState call, 1 while the walk light is in a flashing stretch (green and off every .25 s),
// whichever half of the flash it is in (ped alone cannot tell a green flash from a steady walk light); 0 otherwise. Flashing stretches
// last 2.5 s or more. Kept out of `out`, whose { veh, ped } shape the signal tests compare whole.
let phaseFlash = 0;
export const signalFlash = () => phaseFlash;
// 야간 점멸(traffic-ext/regional.js flashOn, flashLights): 켜진 동안 L.fl 교차로는 주도로 축 진행(황색 점멸), 부도로 축 정지(적색 점멸), 보행등 꺼짐
let nightFlash = 0;
export function signalPhaseState(L, t, ax, out = _phaseScratch) {
  phaseFlash = 0;
  if (nightFlash && L.fl) { out.veh = L.fl - 1 === ax ? SIGNAL_VEH.GREEN : SIGNAL_VEH.RED; out.ped = SIGNAL_PED.BLINK_OFF; return out; }
  const flags = L[6] ?? (SIGNAL_FLAG.LEFT_ARROW | SIGNAL_FLAG.MAJOR_4WAY | SIGNAL_FLAG.PED_LIGHT);
  const hasArrow = (flags & SIGNAL_FLAG.LEFT_ARROW) !== 0;
  const isDiag = (flags & SIGNAL_FLAG.DIAGONAL) !== 0;
  const cyc = isDiag ? CYCLE_DIAG : CYCLE_STD;
  const u = (((t + L[4]) % cyc) + cyc) % cyc;
  const blinkOn = (Mfloor(t * 4) & 1) === 0;

  if (isDiag && u >= 42) {
    const w = u - 42;
    out.veh = SIGNAL_VEH.RED;
    out.ped = w < 7.5 ? SIGNAL_PED.GREEN : w < 11.5 ? (blinkOn ? SIGNAL_PED.GREEN : SIGNAL_PED.BLINK_OFF) : SIGNAL_PED.RED;
    phaseFlash = w >= 7.5 && w < 11.5 ? 1 : 0;
    return out;
  }

  const activeAx = u < 21 ? 0 : 1;
  if (ax !== activeAx) {
    out.veh = SIGNAL_VEH.RED;
    out.ped = SIGNAL_PED.RED;
    return out;
  }

  const v = activeAx === 0 ? u : u - 21;
  if (v < 10.5) {
    out.veh = SIGNAL_VEH.GREEN;
    out.ped = v < 7.0 ? SIGNAL_PED.GREEN : (blinkOn ? SIGNAL_PED.GREEN : SIGNAL_PED.BLINK_OFF);
    phaseFlash = v < 7.0 ? 0 : 1;
  } else if (v < 14.5) {
    if (hasArrow) { out.veh = SIGNAL_VEH.GREEN_LEFT; out.ped = SIGNAL_PED.RED; }
    else { out.veh = SIGNAL_VEH.GREEN; out.ped = v < 12.0 ? SIGNAL_PED.GREEN : (blinkOn ? SIGNAL_PED.GREEN : SIGNAL_PED.BLINK_OFF); phaseFlash = v < 12.0 ? 0 : 1; }
  } else if (v < 17.0) {
    if (hasArrow) { out.veh = SIGNAL_VEH.RED_LEFT; out.ped = SIGNAL_PED.RED; }
    else { out.veh = SIGNAL_VEH.GREEN; out.ped = blinkOn ? SIGNAL_PED.GREEN : SIGNAL_PED.BLINK_OFF; phaseFlash = 1; }
  } else if (v < 19.5) {
    out.veh = SIGNAL_VEH.YELLOW;
    out.ped = SIGNAL_PED.RED;
  } else {
    out.veh = SIGNAL_VEH.RED;
    out.ped = SIGNAL_PED.RED;
  }
  return out;
}

// At a sunken stream the same X/Z serves the lower walk and the bridge.
// Sample the pavement beside the crossing. Never lift signs on other streets.
export function signalFooting(x,z,ground,walk,surfaceAt) {
  const base = walk > -1e8 && Mabs(walk-ground) < 2.2 ? walk : ground;
  return surfaceAt && inCgcBand(x,z,.8) ? Mmax(base,surfaceAt(x,z,ground,5.6)) : base;
}

export function createTrafficManager({ scene, manifest, heightAt, surfaceAt, sampleTerrainPair, coverAt, streamer, coll, st, onToast, onRideChange, busLines, isLowSpec }) {
  if (busLines) SEOUL_BUS_LINES = busLines;
  if (onToast) wanted.setToast(onToast);
  const breakables = createBreakables({ scene, st, onHit: spd => st?.car?.onHit?.(Math.min(6, spd * 0.3)) });
  const lowSpec = !!isLowSpec?.();
  const TM = getTrafficMeta(), graph = buildRoadGraph(manifest?.mapRoads, manifest?.places, manifest?.zones, manifest?.mapOW, manifest?.mapW, manifest);
  if (TM.help) globalThis.__game?.ui?.addHelp?.(...TM.help);
  const { nodes, edges, lights, busStops, edgeBuckets } = graph, ROAD_SURF_Y = TM.roadY || [];
  const motionFields = Object.fromEntries((TM.motion || []).map((name, i) => [name, { enumerable: true, get() { return this.motion[i]; }, set(v) { this.motion[i] = v; } }]));
  const _bulbs = (TM.bulbs || [0x1e242c, 0xff3b30, 0xffb703, 0x22c55e]).map(c => new THREE.Color(c));
  const roadLift = e => (e && !e.bridge ? (ROAD_SURF_Y[e.c] ?? 0.1) : 0);
  const surfY = (e, x, z, r = Infinity, tx = 0, tz = 0, cx = x, cz = z) => {
    const tn = e?.tun?.(x, z); if (tn != null) return tn; // 터널 안 차로: public/structs/tunnels.js가 단 노면
    const gh = heightAt(x, z), f = r < 1e8;
    let y = e?.bridge ? bridgeSurfaceAt(x, z, 4.7, f ? r + 2.8 : Infinity) : null;
    if (y !== null) return y;
    y = streamer?.deckHeightAt?.(cx, cz, r, 2.8, tx, tz, f && r > gh + 2 ? 7 : 1.5);
    // A roundabout and its approaches can run directly beneath a
    // parallel viaduct. Prefer pavement on the lower road even when
    // the deck descends into the ordinary step-up range.
    if (y > gh + .5 && (nodes[e?.u]?.ring || nodes[e?.v]?.ring)) {
      const road = coll?.roadAt(x, z, gh + 1.5, gh);
      if (road > gh - 1.5) return road;
    }
    if (y > -1e8) return y;
    y = coll?.roadAt(x, z, f ? r + 2.4 : gh + 1.5, r);
    if (!(y > -1e8)) y = gh + roadLift(e);
    return coverAt?.(x, z) === 3 && y < 5.05 ? 5.05 : y;
  };
  // 같은 청크를 다시 훑어도 기존 차의 경로와 새 차의 합류 판정은 같은 간선을 참조한다.
  const vEdges = [], decks = new WeakMap();
  let deckId = -1;
  let lastVC = -1;
  // 플레이어 시야 밖인가(300m 밖이거나 카메라 뒤쪽). 차를 없애거나 옮기는 일은 시야 밖에서만 한다(눈앞에서 사라지지 않게).
  const unseen = (x, z, px, pz) => { const ca = (st?.camYaw ?? (st?.yaw ?? 0) - PI) + PI, dx = x - px, dz = z - pz, d2 = dx * dx + dz * dz; return d2 > 9e4 || dx * Msin(ca) + dz * Mcos(ca) < 0.35 * Msqrt(d2); };
  const refreshViaducts = (px, pz, force) => {
    const cc = streamer?.committedCount ?? 0, had = vEdges.length;
    if (!streamer?.roadWaysAround || (!force && cc === lastVC)) return;
    const before = had ? share : 0;
    lastVC = cc; vEdges.length = 0; mixX = Infinity;
    for (const s of streamer.roadWaysAround(px, pz, 550)) if (s.ys && s.c <= 4 && s.w >= 4.5) {
      let list = decks.get(s);
      if (!list) {
        list = viaductEdges(s, deckId);
        deckId -= list.length;
        // Deck IDs are allocated in chunk load order. Derive a stable
        // direction-specific seed without changing routing or merge IDs.
        if (!krN) for (const e of list) e.krSeed = (hashSeed(Mround(e.pts[0]), Mround(e.pts[1])) * 4294967296 ^
          hashSeed(Mround(e.mx), Mround(e.mz)) * 4294967296) >>> 0;
        decks.set(s, list);
      }
      for (const e of list) vEdges.push(e);
    }
    // The first tile may lie outside the spawn ring. As nearer links
    // arrive only move hidden slots newly assigned to this level.
    if (!force && vEdges.length && (!had || !krN && vEdges.length > had && deckShare(px, pz) > before)) for (let i = 0; i < agents.length; i++) {
      const a = agents[i];
      if (a === ridingAgent || a.edge?.ys || a.active && !canRetire(a, px, pz)) continue;
      if (krN || a.isBus || a.hw || a.fz || a.police || a.emg) {
        if (had || !(i & 1)) continue;
      } else {
        const u = deckSeed(px, pz, i + 1);
        if (a.hl || a.run || a.sch || a.ns || a.off || u < before || u >= deckShare(px, pz)) continue;
      }
      spawnAgent(a, px, pz, i + 1);
    }
  };
  const root = Object.assign(new THREE.Group(), { name: 'seoul-ai-traffic' });
  scene.add(root);
  // [BLDG-A] the drawn instances (rIM, poleR) are culled against the camera that renders: update runs before the camera follows the player, and a
  // camera placed by a tool (gpu-a 1212-c: 10 to 22 m behind an ambulance 300 m from the player) rendered the list culled for the player's view,
  // so the ambulance was never drawn. The scene hook runs inside renderer.render after the camera matrix update and before buffers upload.
  const sceneBR = scene.onBeforeRender;
  scene.onBeforeRender = function (r, s, c, ...a) { if (!disposed && c?.isCamera && Number.isFinite(syX)) syncHi(syX, syZ, c); return sceneBR.call(this, r, s, c, ...a); };

  // 비,눈이 오면 낮에도 전조등,미등을 켠다.
  // 낮에도 비, 눈, 안개(실황 날씨 코드 45, 48)면 전조등 켬 (도로교통법 제37조 1항 2호: 안개가 끼거나 비 또는 눈이 올 때)
  const todN = (g = globalThis.__game) => Mmax(TOD_N[g?.env?.tod] ?? +(scene?.fog?.color?.r < 0.15), /rain|snow/.test(g?.weather?.mode) || g?.weather?.foggy ? 0.3 : 0), uNight = { value: todN() };
  // 차 위 눈: 눈이 오거나 쌓여 있으면(weather.snow, 실황 snowCover 중 큰 값) 지붕, 보닛처럼 위를 보는 면을 하얗게(최대 75%, 추정: 달리는 차는
  // 덜 남지만 단순화). 세계 위쪽을 뷰 공간으로 돌려 법선과 비교, 셰이더 몇 줄이라 그리기 호출은 늘지 않음
  const vSnowOf = (W = globalThis.__game?.weather) => Mmin(1, Mmax(+W?.snow || 0, +W?.snowCover || 0)) * .75, uVSnow = { value: 0 };
  const VSNOW_F = 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.9,.92),uVSnow*smoothstep(.55,.9,dot(normal,normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz))));';
  const ps = (s, v, f) => { s.vertexShader = patchShader(s.vertexShader, v); s.fragmentShader = patchShader(s.fragmentShader, f); };
  const inc = a => a.map(([k, b]) => [k, `#include <${k}>\n${b}`]);
  const displays = busDisplay((TM.agentSpec || []).reduce((n, a) => n + (a[4] ? a[3] : 0), 0));
  const trafficMat = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.17, roughness: 0.43, side: THREE.DoubleSide });
  // 차량 셰이더(전조등,미등,버스 LED,방향지시등,제동등)는 traffic-meta.json veh에 둔다(JS 용량). aSig: 1 왼쪽, 2 오른쪽 깜빡이, 4 제동.
  trafficMat.onBeforeCompile = s => {
    s.uniforms.uNight = uNight; s.uniforms.uVSnow = uVSnow;
    s.uniforms.uBusText = { value: displays.tex };
    s.uniforms.uBusRows = { value: [0, 0] };
    const V = TM.veh;
    ps(s, inc([['common', V[0]], ['color_vertex', V[1]]]), inc([['common', V[2]], ['emissivemap_fragment', V[3]]]));
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + VSNOW_F).replace('void main', 'uniform float uVSnow;\nvoid main');
    s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + V[5]).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + V[4] + '\n#ifndef TGLB\ntransformed*=1.-aHid;\n#endif').replace('void main', '#ifndef TGLB\nattribute float aHid;\n#endif\nvoid main');
  };
  // 바퀴 굴림: 차종 정점에서 바퀴(바닥 근처 어두운 정점, 축마다 z로 묶음)를 찾아 축 z(최대 5개), 중심 높이, 반지름, 앞바퀴 중심 x를
  // 재질 uniform으로 두고, 셰이더가 aSig 소수부(바퀴 위상)만큼 바퀴 정점을 돌리고 휠에 바큇살 무늬를 그린다. 새 버퍼,텍스처 없음.
  const wheelMat = (base, g, name) => {
    const P = g.attributes.position, C = g.attributes.color, dk = i => !C || Mmax(C.getX(i), C.getY(i), C.getZ(i)) < 0.15, W = [];
    // 저폴리 타이어는 아래와 위 정점 사이가 비어 있다. 접지면의 색만 골라 펜더를 지름에 넣지 않는다.
    const tire = new Set(), colorKey = i => C && (Mround(C.getX(i) * 4096) * 1024 + Mround(C.getY(i) * 4096)) * 1024 + Mround(C.getZ(i) * 4096);
    for (let i = 0; i < P.count; i++) if (P.getY(i) < .05 && dk(i)) {
      W.push([P.getZ(i), Mabs(P.getX(i))]); if (P.getY(i) < .01) tire.add(colorKey(i));
    }
    W.sort((p, q) => p[0] - q[0]);
    const A = [], R = [], uB = [0, 0, 9];
    let xO = 0, frontX = 0;
    for (let i = 0, j; i < W.length; i = j) {
      for (j = i + 1; j < W.length && W[j][0] - W[j - 1][0] < 0.3; j++);
      const z = (W[i][0] + W[j - 1][0]) / 2; let xi = 9, xo = 0, top = 0;
      for (let k = i; k < j; k++) xi = Mmin(xi, W[k][1]), xo = Mmax(xo, W[k][1]);
      for (let k = 0; k < P.count; k++) {
        if (Mabs(P.getZ(k) - z) > .1 || P.getY(k) > 1.2) continue;
        const x = Mabs(P.getX(k));
        if (x >= xi - .002 && x <= xo + .002 && tire.has(colorKey(k))) top = Mmax(top, P.getY(k));
      }
      if (A.length < 5 && top > .3) A.push(z), R.push(top / 2), uB[2] = Mmin(uB[2], xi), xO = Mmax(xO, xo), frontX = (xi + xo) / 2;
    }
    R.sort((p, q) => p - q); uB[0] = uB[1] = R.length ? R[R.length >> 1] : 0;
    // 바퀴 정점 표시: 정점 위치로 이은 덩어리(타이어, 휠, 허브 같은 부품) 중 상자 중심이 축 중심에서 반지름의 20% 안이고
    // 상자가 바퀴 지름 안인 것만 고른다(캘리퍼, 펜더, 옆 표시등은 중심이 어긋나 빠짐). 표시는 색 파랑 값을 -(b+0.001)로 바꿔 두고
    // 셰이더가 abs로 되돌린다(메모리 그대로).
    if (C && A.length) {
      // 바퀴 둘레 상자 안 정점만 본다(불러올 때 차종당 수 ms). 상자 밖 정점과 이어진 덩어리는 차체라 뺀다.
      const N = P.count, par = new Int32Array(N).fill(-1), key = new Map(), I = g.index, n = I ? I.count : N, Rr = uB[1], bad = [];
      const f = v => { while (par[v] !== v) v = par[v] = par[par[v]]; return v; }, u = (a, b) => { a = f(a); b = f(b); if (a !== b) par[a] = b; };
      for (let v = 0; v < N; v++) {
        const x = Mabs(P.getX(v)), y = P.getY(v), z = P.getZ(v);
        if (x < uB[2] - 0.1 || x > xO + 0.1 || y > Rr * 2.3 || !A.some(a => Mabs(z - a) < Rr * 1.15)) continue;
        par[v] = v;
        const k = ((Mround(P.getX(v) * 500) + 2048) * 4096 + Mround(y * 500) + 2048) * 8192 + Mround(z * 500) + 4096, q = key.get(k);
        q === undefined ? key.set(k, v) : u(v, q);
      }
      for (let t = 0; t < n; t += 3) {
        const v0 = I ? I.getX(t) : t, v1 = I ? I.getX(t + 1) : t + 1, v2 = I ? I.getX(t + 2) : t + 2, c = (par[v0] >= 0) + (par[v1] >= 0) + (par[v2] >= 0);
        if (c === 3) u(v0, v1), u(v0, v2); else if (c) bad.push(v0, v1, v2);
      }
      const bb = new Map(), no = new Set();
      for (const v of bad) if (par[v] >= 0) no.add(f(v));
      // 바큇살과 볼트는 중심에서 벗어난 별도 조각이다. 휠 바깥 면 안에 완전히 든 조각만 같이 돌린다.
      for (let v = 0; v < N; v++) if (par[v] >= 0) {
        const r = f(v), x = Mabs(P.getX(v)), y = P.getY(v), z = P.getZ(v);
        let b = bb.get(r); if (!b) bb.set(r, b = [9, -9, 99, -99]);
        b[0] = Mmin(b[0], y); b[1] = Mmax(b[1], y); b[2] = Mmin(b[2], z); b[3] = Mmax(b[3], z);
        if (Mabs(x - xO) > .04) b[4] = 1;
      }
      const ok = new Set();
      for (const [r, b] of bb) if (!no.has(r)) {
        const center = Mabs((b[0] + b[1]) / 2 - uB[0]) < Rr * .2;
        const face = !b[4] && Mmax(uB[0] - b[0], b[1] - uB[0]) < Rr * .72;
        if (A.some(z => center && Mabs((b[2] + b[3]) / 2 - z) < Rr * .2 || face && Mmax(z - b[2], b[3] - z) < Rr * .72)) ok.add(r);
      }
      for (let v = 0; v < N; v++) if (par[v] >= 0 && ok.has(f(v))) C.setZ(v, -C.getZ(v) - 0.001);
      C.needsUpdate = true;
    }
    const wb = A.length > 1 ? Mmax(...A) - Mmin(...A) : 0;
    // 앞바퀴 조향축은 타이어 안쪽 모서리가 아니라 접지면의 가운데에 있다.
    uB[2] = frontX < .1 ? 0 : frontX;
    while (A.length < 5) A.push(99);
    // [BLDG-A] lamp cut uZ (traffic-meta veh[1] Z): vehicles under 4.6 m (small car, hatchback, scooters) use half length - 0.3 m, as the
    // fixed 2 m cut left their head and tail lamps dark at night; 0 = the old 2 m (scripts/patches/small-lamps.mjs)
    let zM = 0; for (let i = 0; i < P.count; i++) zM = Mmax(zM, Mabs(P.getZ(i)));
    const m = base.clone(), uA = { value: A }, uW = { value: uB }, uZ = { value: zM < 2.3 ? zM - 0.3 : 0 }, f = base.onBeforeCompile;
    // MeshStandardMaterial.copy resets defines. Preserve the GLB paint mask on detailed vehicle trim.
    if (base.defines.TGLB) m.defines.TGLB = base.defines.TGLB;
    m.onBeforeCompile = s => { f(s); s.uniforms.uA = uA; s.uniforms.uW = uW; s.uniforms.uZ = uZ; s.uniforms.uLens = { value: TM.roadLens?.[name] || [0,0,0,0,0,0,0,0] }; if (g.busRows) s.uniforms.uBusRows.value = g.busRows; };
    m.uZ = uZ.value;
    m.wR = uB[1] || 0.33; m.wA = A; m.wB = wb;
    return finishCar(m, g, name);
  };
  const busG = buildSeoulBusGeometry(), lampMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const signalPoleMat = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.42, roughness: 0.4, envMapIntensity: 1.15 });
  const glbLensMat = new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true });
  glbLensMat.onBeforeCompile = s => { if (TM.lensVert) ps(s, [['common', TM.lensVert[0]], ['begin_vertex', TM.lensVert[1]]], [['common', TM.lensFrag[0]], ['color_fragment', TM.lensFrag[1]]]); };

  const makeIM = (g, m, n, name, recv) => {
    const im = Object.assign(new THREE.InstancedMesh(g, m, n), { name, frustumCulled: false });
    if (recv) im.receiveShadow = true;
    root.add(im); return im;
  };
  let glbSignalReady = false, disposed = false;
  const CAR_PALETTE = TM.carPalette || [0xf4f6f8], meshList = [], agents = [];
  // [BLDG-B] the private car kinds that can be rental cars (spawnAgent, regional.js rentalShare)
  const RENT_K = new Set(['sedan', 'sedan_l', 'suv', 'suv_mid', 'hatch']);
  // 차종별 InstancedMesh 1개(종류당 +1 DC). 저사양은 승용차 대수를 절반만 움직이고 그리는 수도 줄인다.
  const setM = (im, i, x, y, z, p = 0, yaw = 0, sc = _scale, r = 0) => im.setMatrixAt(i, _m4.compose(_pos.set(x, y, z), _q.setFromEuler(_euler.set(p, yaw, r)), sc));
  // 골목 주차 차량은 같은 차종 InstancedMesh 뒤쪽 칸을 쓴다(DC 추가 없음).
  // [BLDG-A] 11 coach (V32): tour coaches parked in the coach lots of big regional sights (public/data/tour-veh, day only), generic two-tone
  // liveries. Appended after the kind order the parking and rest-veh bakes share (0..10)
  // [BLDG-A] 12 mixer, 13 crane (V44): concrete mixers and mobile crane trucks at big construction sites (public/data/site-big, scripts/bake-site-vehicles.mjs)
  // [BLDG-A] 15 schoolvan (V48): hagwon shuttle vans at regional roadside spots near hagwon streets in the evening (refreshParked)
  // [BLDG-A] 14 blueBus (V46): city buses parked in rows at regional bus depots at night (public/data/depot-veh, scripts/bake-bus-depots.mjs)
  const PK_K = ['sedan', 'sedan_l', 'suv', 'suv_mid', 'kcar_box', 'ev', 'truck', 'dump', 'excav', 'taxi', 'delivery'].concat('coach', 'mixer', 'crane', 'blueBus', 'schoolvan'), PK_N = lowSpec ? 3 : 10, PK_A = lowSpec ? 0 : 12, PK_DEPOT = lowSpec ? 0 : 30, pkIM = [], pkT = new Map(), parked = [], PKE = { L: 1 };
  let pkX = NaN, pkZ = NaN, pkL, pkN, pkAV = 0, pkAN = 0, pkAP = 0;
  // [BLDG-A] V68 spawn clearing: the spot of the last teleport (shot or spawn); parked slots within PK_CLR m of it stay empty
  //   (gpu-a shots-1214-c Changwon Sangnam 35.2245,128.6822: the shot landed in a dense yard lot and black car bodies filled most of the
  //   view; shots-1214-e Pohang 36.0575,129.3765: the eye inside a parked car). Only plain parking (kerbside parking files and the yard and
  //   apartment stalls), not taxi ranks, share cars, depots or lot actors placed for their own purpose. A fixed spot, so walking on never
  //   makes a car appear or vanish
  // [BLDG-A] V70 share of terminal coach bays holding a coach by game hour (estimated: no bay data; overnight coaches stand in the yard,
  //   the bays fill for the morning and evening departure peaks, thin out late)
  const TERM_BAY = [0.4, 0.4, 0.4, 0.4, 0.45, 0.6, 0.85, 0.9, 0.85, 0.7, 0.65, 0.65, 0.7, 0.65, 0.65, 0.7, 0.8, 0.9, 0.9, 0.8, 0.7, 0.6, 0.5, 0.45];
  // [BLDG-A] V92 harbour truck lanes (public/props/jeju-harbour.js '#trucks', k 6 truck, k 10 delivery van) and terminal taxi rank
  //   stalls ('#rank', k 9): share holding a vehicle by game hour (estimated: no queue data; trucks gather for the morning arrivals and
  //   the evening mainland sailings, a few stand overnight; the rank is fullest by day and in the evening arrivals)
  const FERRY_Q = [0.2, 0.15, 0.15, 0.15, 0.2, 0.35, 0.55, 0.6, 0.5, 0.4, 0.35, 0.35, 0.4, 0.4, 0.45, 0.55, 0.7, 0.8, 0.8, 0.7, 0.55, 0.4, 0.3, 0.25];
  const TAXI_Q = [0.25, 0.2, 0.15, 0.15, 0.15, 0.25, 0.45, 0.6, 0.7, 0.75, 0.75, 0.75, 0.7, 0.7, 0.75, 0.75, 0.8, 0.85, 0.85, 0.8, 0.7, 0.55, 0.45, 0.35];
  const STALL_Q = { 6: FERRY_Q, 9: TAXI_Q, 10: FERRY_Q, 11: TERM_BAY };
  let pkSX = NaN, pkSZ = NaN; const PK_CLR = 9, pkClr = (x, z) => (x - pkSX) ** 2 + (z - pkSZ) ** 2 < PK_CLR * PK_CLR;
  // [BLDG-A] V80 no parked vehicle on a drawn regional track bed (gpu-a shots-1214-u Iksan: cars standing on the station tracks): within
  //   PK_BED m of a track point of public/props-ext/railways.js (scene.userData.railNear, bed 2.3 m either side + half a car)
  const PK_BED = 3.4, pkBed = (x, z) => !!scene?.userData?.railNear?.track?.(x, z, PK_BED);
  // [BLDG-A] V48 school buses and hagwon vans (refreshParked): hour band key, school-yards mesh (looked up every 2 s), hagwon hubs
  //   (public/data/hagwon-hubs.bin, scripts/bake-hagwon-hubs.mjs) in 1 km cells
  let pkKB = -1, pkYT = -1e9, pkYM = null, pkHG = null, pkHGP = null;
  // [BLDG-B] rest area traffic (public/traffic-ext/rest-stops.js, lazy): the module, its import, the lot count it last saw
  let tolls, tollLoad;
  let RST = null, rstP = null, pkRL = -1, rsPX = 0, rsPZ = 0;
  // [BLDG-A] V56 station and market lot traffic (public/traffic-ext/lot-gates.js + data/lot-gates.json, lazy), the player position it last saw
  let LG = null, lgP = null, lgPX = 0, lgPZ = 0;
  const SCHOOL_LIV = [0xf5c400, 0x2b2e33, 1];
  const hagwonNear = (x, z) => { if (!pkHG) return false; const X = Mfloor(x / 1000), Z = Mfloor(z / 1000); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const h of pkHG.get((X + a) + ',' + (Z + b)) || []) if ((h[0] - x) ** 2 + (h[1] - z) ** 2 < 22500) return true; return false; };
  let busOrd = 0, riderCap = 0;
  const icLate = [];
  for (const [k, model, fin, cnt, isBus, busCat, pal0, vmax] of TM.agentSpec || []) {
    // [BLDG-A] regional freight kinds: zone and size from TM.freightSpec (scripts/patches/freight-agents.mjs)
    const fx = TM.freightSpec?.[k];
    // [BLDG-A] car kinds 0..5 carry PK_A more parked slots, used only where regional apartment stalls are handed over (refreshParked);
    // taxis (9) too, used in regional cities, where a big station's ranks and a nearby terminal hold 15 to 25 rank taxis (V30)
    // [BLDG-A] V78 city buses (14) carry PK_DEPOT more, used only where a filled depot (depot-veh-2) is in range (refreshParked)
    const pk = PK_K.indexOf(k), tot = cnt + (pk < 0 ? 0 : PK_N + (pk <= 5 || pk === 9 ? PK_A : 0) + (pk === 14 ? PK_DEPOT : 0));
    const im = makeIM(isBus ? busG.clone() : parkedGeometry(model, fin).clone(), trafficMat, tot, 'traffic-' + k, 1);
    im.geometry.setAttribute('aSig', new InstancedBufferAttribute(im.sigA = new Float32Array(tot).fill(16 / 2048), 1));
    im.geometry.setAttribute('aHid', new InstancedBufferAttribute(im.hidA = new Float32Array(tot), 1));
    const cap = isBus || !lowSpec ? cnt : Mmax(1, Mceil(cnt * 0.5)), pal = pal0 === 'body' ? CAR_PALETTE : pal0;
    im.riderSlots = model === 'scooter_125' ? cap : 0;
    riderCap += im.riderSlots;
    im.count = cap < cnt || pk < 0 ? cap : tot;
    if (pk >= 0) { pkIM[pk] = im; im.pk0 = cnt; for (let i = cnt; i < tot; i++) setM(im, i, 0, -9999, 0, 0, 0, _zeroScale); }
    // 그리는 것은 im.rIM(같은 정점 버퍼 공유): 매 프레임 살아 있고 시야(여유 각) 안이며 고정밀로 옮겨지지 않은 차만 앞에서부터 채운다.
    // im은 차 칸별 자료(행렬, 색, aSig)로만 쓰고 그리지 않는다(빈 칸, 뒤쪽 차의 삼각형을 그리지 않음, DC 같음).
    const rg = new THREE.BufferGeometry(), rs = new Float32Array(tot);
    for (const n in im.geometry.attributes) if (n !== 'aSig' && n !== 'aHid') rg.setAttribute(n, im.geometry.attributes[n]);
    rg.setIndex(im.geometry.index); rg.setAttribute('aPool', new InstancedBufferAttribute(new Int16Array(tot * 4), 4));
    rg.setAttribute('aSig', new InstancedBufferAttribute(rs, 1));
    if (isBus) rg.busRows = [busOrd, cnt];
    im.rIM = makeIM(rg, wheelMat(trafficMat, rg, im.name), tot, im.name + '-lo', 1); im.wR = im.rIM.material.wR; im.wB = im.rIM.material.wB; im.rIM.sigA = rs; im.rIM.count = 0; im.visible = false;
    meshList.push(im);
    // 색 없는 차종도 흰색 instanceColor를 둔다: 같은 재질을 쓰는 메시끼리 셰이더 조건이 달라 매 그리기마다 프로그램을 다시 고르던 것(프레임당 할당)을 막음. 흰색이라 화면은 같다.
    for (let i = 0; i < tot; i++) im.setColorAt(i, _col.setHex(isBus ? ((i + (busCat === 'green' ? 1 : 0)) % 2 ? 0xd42930 : 0x165cc7) : pal ? pal[(i * 3 + k.length) % pal.length] : 0xffffff));
    // [BLDG-A] 고속,시외 코치: 일반 투톤(위 흰색, 아래 짙은 색, 추정), traffic-meta busLivery.coach
    if (k === 'coach' && TM.busLivery?.coach) for (let i = 0; i < tot; i++) packLiv(im, i, [...TM.busLivery.coach[i % TM.busLivery.coach.length], 5]);
    // [BLDG-A] V42 kind liveries [body, stripe, pattern] per slot (traffic-meta kindLivery: parking enforcement cars, white with a blue side stripe)
    const kL = TM.kindLivery?.[k]; if (kL) for (let i = 0; i < tot; i++) packLiv(im, i, kL[i % kL.length]);
    // [BLDG-A] parked slot colours kept to restore a slot after a share car (V34, livery packed per slot in refreshParked)
    if (pk >= 0) im.pkC = im.instanceColor.array.slice();
    im.instanceColor.needsUpdate = true; im.rIM.setColorAt(0, _col.setHex(0xffffff));
    const routePool = busCat ? SEOUL_BUS_LINES[busCat] : null, fs = FleetSpecs[model], hw = k === 'coach', len = fx?.len || (hw ? 12 : isBus ? 11 : fs?.length || 4.7), wid = fx?.wid || (isBus || hw ? 2.5 : fs?.width || 1.85);
    for (let i = 0; i < cnt; i++) {
      const r = routePool?.[i % routePool.length], motion = new Float64Array(14);
      // [BLDG-A] bi: order among the city bus agents (V36 night service keeps the first RX.NIGHT_BUS_N)
      if (isBus) busOrd++;
      motion[8] = 1; motion[11] = motion[12] = motion[13] = NaN;
      const ag = {
        kind: k, model, slot: i, order: agents.length, im, isBus, bi: isBus ? busOrd - 1 : -1, lineNo: r?.no || '', lineName: r?.name || '', headwayMin: r?.headwayMin || 0, l0: r || null, edge: null,
        maxSpeed: NaN, active: false, off: i >= cap, c0: i >= cap, police: k === 'police', hw, fz: fx?.z || 0, emg: k === 'ambulance' || k === 'firetruck', len: NaN, wid: NaN,
        lane: 0, otT: 0, otL: 0, otE: null, shiftE: null, rampExit: null, lo: NaN, sa: 0, bp: 0, br: 0, _br: 0, pv: NaN, py: NaN, blockT: 0, blockRecycle: 0, honkCd: 0, pursuit: false, swT: 0, stuckT: 0, sig: 0, sigT: 0, rtW: 0, turn: 0, pt: 0, cv: null, jq: null, brk: false,
        jrT: 0, jrF: 0, // [BLDG-B] rush hour recycle time and queue start flag (declared here so the agents keep one shape)
        // [BLDG-B] intercity express coach (traffic-ext/intercity.js): coach slots 4 and up run only the estimated routes between the metro
        //   cities on the expressways; icK route direction, icX / icZ its destination city (steering at junctions)
        ic: hw && i >= 4, icK: -1, icX: 0, icZ: 0,
        // per-frame numbers written later, declared as numbers so every agent keeps one shape and the writes stay unboxed (NaN reads like the unset value there)
        lv: 0, _pz: NaN, _pL: NaN, _pK: NaN, _hx: NaN, _hz: NaN, _h0: NaN, _h1: NaN, _hK: NaN, _whoV: NaN, rlT: NaN, rlW: NaN, startWait: NaN,
        wp: 0, rw: 0, hc: 0, // only read as (x || 0), !x or x > n, so 0 reads like the unset value
      };
      // maxSpeed, len and wid are whole numbers for the buses (made first) and fractions for later kinds. Declared as NaN and set here, the fields are doubles
      //   from the start; set in the literal, the first fraction replaced the hidden class and the 12 buses fell back to dictionary objects (measured)
      ag.maxSpeed = (vmax || 13) + (isBus ? 0 : ((i * 7) % 5) * 0.6); ag.len = len; ag.wid = wid;
      Object.defineProperty(ag, 'motion', { value: motion });
      Object.defineProperties(ag, motionFields);
      // every field that is first written later (here, traffic-ext, carjack, news) is added now in one fixed order, so all agents share one hidden class and the
      //   per-car property reads stay monomorphic; undefined reads exactly like a missing field. Added by assignment because an object literal of 128 or more
      //   properties starts in dictionary mode.
      ag.hl = ag.run = ag.sch = ag.ns = ag.pT = ag._u = ag.spawnN = ag.sr = ag.respawn = ag.bx = ag.bt = ag.jrG = ag._le = ag._hE = ag.nf = ag.nx = ag.n2 = ag.n2e = ag._who = ag._fd = ag._wr = ag.bxE = ag.releasePair =
        ag._pE = ag._pH = ag._pN = ag._pC = ag.rc = ag.rc0 = ag.doorAt = ag.waitUntil = ag.servedStop = ag.showNo = ag.showName = ag.spT = ag.pk = ag.kb = ag.kri = ag.kro = ag.krt = ag.rkE = ag.rkS = ag.rent = ag.pN =
        ag.icHx = ag.icHz = ag.icN = ag.icS = ag._whoH = ag._srN = ag._srT = ag._rs = ag._gd = ag._gn = ag._ckT = ag._ckZ = ag._rwL = ag._rwP = ag._rwS = ag._rwT = ag._rwZ = ag._ms0 = ag._b = ag._ut = ag._rtX =
        ag._rtZ = ag._c0 = ag._c0d = ag._dw = ag._bs = ag._ls = undefined;
      // [BLDG-B] the intercity coaches go after all other agents, so no other agent's index (spawn salts, hashes) moves
      (ag.ic ? icLate : agents).push(ag);
    }
  }
  agents.push(...icLate);
  // 운전자만 묶어 인스턴스로 그린다. 배달통 색이 옷에 섞이지 않고, 주차와 탈취에는 빈 차체만 남는다.
  // 이전 교통 팩은 지방 오토바이에 운전자가 붙어 있고 별도 운전자 모델이 없다.
  const riderGeo = riderCap && parkedGeometry('scooter_125', 'rider', true);
  const riders = riderGeo && makeIM(riderGeo.clone(), trafficMat.clone(), riderCap, 'scooter-riders', 1);
  if (riders) riders.count = 0;
  // [BLDG-B] city bus agents (bi 0 .. busN - 1): the regional day service preserves nearby trips when thinning
  const cityBuses = agents.filter(a => a.isBus && !a.c0), busN = cityBuses.length;

  // 신호등 기둥(약 1,300 삼각형)도 차처럼 poleMesh는 자료(충돌용 행렬), 그리는 것은 시야 안 기둥만 채우는 poleR('-lo', 같은 정점 버퍼).
  const MAX_HEADS = 120, poleMesh = makeIM(buildTrafficPoleGeometry(), signalPoleMat, MAX_HEADS, 'traffic-light-poles'), lampMesh = makeIM(new THREE.BoxGeometry(0.28, 0.26, 0.3), lampMat, MAX_HEADS * 3, 'traffic-light-lamps');
  const poleR = makeIM(poleMesh.geometry, signalPoleMat, MAX_HEADS, 'traffic-light-poles-lo'); poleR.count = 0; poleMesh.visible = false;
  const roadSigns = TM.roadSigns || [], signTex = buildRoadSignAtlas(roadSigns);
  const signGeo = new THREE.BoxGeometry(1.96, 0.57, 0.096).translate(1.62, 5.26, 0);
  const MAX_SIGN = MAX_HEADS + 48, signCells = new Float32Array(MAX_SIGN * 2), signCellAttr = new InstancedBufferAttribute(signCells, 2);
  signGeo.setAttribute('aSignCell', signCellAttr);
  const signMat = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.34, metalness: 0.12 });
  signMat.onBeforeCompile = s => {
    s.uniforms.uNight = uNight;
    if (TM.signVert) ps(s, [['common', TM.signVert[0]], ['uv_vertex', TM.signVert[1]]], [['common', TM.signFrag[0]], ['map_fragment', TM.signFrag[1]], ['emissivemap_fragment', TM.signFrag[2]]]);
  };
  const signMesh = makeIM(signGeo, signMat, MAX_SIGN, 'traffic-road-signs');
  // 새로 그린 도로명 칸(512x128)만 GPU에 올린다. 예전에는 칸 하나가 바뀌어도 2048 아틀라스 전체를 다시 올려(16MB + 밉맵) 비행 중 끊겼다.
  // 아직 GPU 텍스처가 없으면 첫 업로드가 캔버스 전체를 올리므로 건너뛴다. 결과 텍스처는 전체 업로드와 픽셀 단위로 같다.
  const sQ = signTex.userData.q, sCv = sQ && Object.assign(document.createElement('canvas'), { width: 512, height: 128 });
  signMesh.onBeforeRender = r => {
    if (!sQ?.size) return;
    let w = r.properties.get(signTex).__webglTexture;
    const first = !w;
    if (first) { r.initTexture(signTex); w = r.properties.get(signTex).__webglTexture; if (!w) return; }
    const gl = r.getContext(), cx = sCv.getContext('2d');
    r.state.bindTexture(3553, w); r.state.pixelStorei(37440, true); r.state.pixelStorei(37441, false);
    // 한 프레임에 칸 3개까지만(새 이름이 몰려도 글자 그리기, 업로드, 밉맵을 여러 프레임에 나눈다). 처음 한 번은 64칸 모두
    let n = 0;
    for (const [c, v] of sQ) {
      if (!first && n++ >= 3) break;
      sQ.delete(c);
      const x = (c & 3) * 512, y = (c >> 2) * 128;
      cx.setTransform(1, 0, 0, 1, -x, -y);
      if (v) drawRoadSignCell(cx, c, v[0], v[1], v[2]); else { cx.fillStyle = '#004C97'; cx.fillRect(x, y, 512, 128); }
      gl.texSubImage2D(3553, 0, x, 1920 - y, 6408, 5121, sCv);
    }
    gl.generateMipmap(3553);
  };
  // 교차로명판(서울시 교차로 관리번호별 이름, public/data/intersections.json): 교차로마다 첫 신호등 도로명판 아래에 같은 메시 인스턴스로(DC 0 추가)
  let ixGrid = null, plateN = 0;
  const readyIntersections = fetch(assetUrl('data/intersections.json')).then(r => (r.ok ? r.json() : null)).then(j => {
    if (!j?.rows?.length && !j?.k) return false;
    ixGrid = new Map();
    // 배포본은 2km 타일(data/ix/i_*.json, scripts/pack-chunks-v2.mjs)로 나뉘어 근처만 받는다
    if (j.k) { ixIdx = { T: j.tile, has: new Set(j.k), got: new Set() }; if (Number.isFinite(lastLightPx)) ensureIx(lastLightPx, lastLightPz); } else ixAdd(j.rows);
    return true;
  }).catch(() => false);
  let ixIdx = null;
  function ixAdd(rows) {
    for (const r of rows) { const k = Mfloor(r[2] / 100) * 65536 + Mfloor(r[3] / 100); let a = ixGrid.get(k); if (!a) ixGrid.set(k, a = []); a.push(r); }
    if (Number.isFinite(lastLightPx)) { lastLightCommit = -2; refreshNearbyLights(lastLightPx, lastLightPz); }
  }
  function ensureIx(px, pz) {
    if (!ixIdx) return;
    const T = ixIdx.T;
    for (let tx = Mfloor((px - 700) / T); tx <= Mfloor((px + 700) / T); tx++) for (let tz = Mfloor((pz - 700) / T); tz <= Mfloor((pz + 700) / T); tz++) {
      const k = `${tx}_${tz}`;
      if (ixIdx.got.has(k) || !ixIdx.has.has(k)) continue;
      ixIdx.got.add(k);
      fetch(assetUrl('data/ix/i_' + k + '.json')).then(r => r.json()).then(ixAdd, () => ixIdx.got.delete(k));
    }
  }
  const ixAt = (x, z, maxD = 50) => {
    let best = null, bd = maxD;
    for (let gx = Mfloor((x - maxD) / 100); gx <= Mfloor((x + maxD) / 100); gx++) for (let gz = Mfloor((z - maxD) / 100); gz <= Mfloor((z + maxD) / 100); gz++) for (const r of ixGrid.get(gx * 65536 + gz) || []) { const d = Math.hypot(r[2] - x, r[3] - z); if (d < bd) { bd = d; best = r; } }
    return best;
  };
  const _plM = new THREE.Matrix4(), _plT = new THREE.Matrix4().makeTranslation(1.62, 4.66, 0).multiply(new THREE.Matrix4().makeScale(.8, .72, 1)).multiply(new THREE.Matrix4().makeTranslation(-1.62, -5.26, 0));
  // 실제 도로명판: road-names.bin 을 받으면 칸을 동적으로 배정(같은 도로명,번호는 칸 공유), 없으면 기존 64개 간선도로 표로 대체
  // 2km 타일(public/data/road-names/rn_{tx}_{tz}.bin)을 신호등 반경(650m) 안만 받아 씁니다
  let roadNames = null, rnIdx = null;
  const rnTiles = new Map(), rnCells = new Map(), rnHead = new Array(MAX_SIGN).fill(null);
  const rnAt = (x, z) => rnIdx ? rnTiles.get(`${Mfloor(x / rnIdx.tile)}_${Mfloor(z / rnIdx.tile)}`) || null : null;
  const readyRoadNames = fetch(assetUrl('data/road-names/index.json')).then(r => (r.ok ? r.json() : null)).then(j => {
    if (!j?.tiles) return false;
    rnIdx = { tile: j.tile, has: new Set(j.tiles) };
    roadNames = { numbers: true };
    if (Number.isFinite(lastLightPx)) ensureRoadTiles(lastLightPx, lastLightPz);
    return true;
  }).catch(() => false);
  function ensureRoadTiles(px, pz) {
    if (!rnIdx) return;
    const T = rnIdx.tile;
    for (let tx = Mfloor((px - 700) / T); tx <= Mfloor((px + 700) / T); tx++) for (let tz = Mfloor((pz - 700) / T); tz <= Mfloor((pz + 700) / T); tz++) {
      const k = `${tx}_${tz}`;
      if (rnTiles.has(k) || !rnIdx.has.has(k)) continue;
      rnTiles.set(k, null);
      fetch(assetUrl(`data/road-names/rn_${k}.bin`)).then(r => (r.ok ? r.arrayBuffer() : null)).then(ab => {
        const R = ab ? parseRoadNames(ab) : null;
        if (!R) return;
        rnTiles.set(k, R);
        if (rnTiles.size > 12) for (const key of rnTiles.keys()) { if (rnTiles.size <= 12) break; if (key !== k) rnTiles.delete(key); }
        if (Number.isFinite(lastLightPx)) { lastLightCommit = -2; refreshNearbyLights(lastLightPx, lastLightPz); updateLightColors(); }
      }).catch(() => rnTiles.delete(k));
    }
  }
  // rnReg: a regional plate took an OSM road name (its cell is drawn by assignRoadCells as the Seoul names are)
  let rnMore = false, rnReg = false;
  const assignRoadCells = () => {
    const sQ = signTex.userData.q;
    if (!sQ) return;
    const want = new Map();
    for (let h = 0; h < activeHeadCount + plateN; h++) { const r = rnHead[h]; if (r) { const k = r.key; if (!want.has(k)) want.set(k, r); } }
    for (const k of [...rnCells.keys()]) if (!want.has(k)) rnCells.delete(k);
    const used = new Set(rnCells.values());
    // 새 이름 글자 그리기(캔버스 fillText)는 한 번에 6칸까지. 남은 이름판은 잠깐 숨겼다가 다음 갱신(곧바로)에 그린다
    let free = 0, drawn = 0; rnMore = false;
    for (const [k, r] of want) {
      if (rnCells.has(k)) continue;
      if (drawn++ >= 6) { rnMore = true; break; }
      while (free < 64 && used.has(free)) free++;
      if (free >= 64) break;
      rnCells.set(k, free); used.add(free);
      sQ.delete(free); sQ.set(free, [r.ko, r.en, r.nums]);
    }
    for (let h = 0; h < activeHeadCount + plateN; h++) {
      const c = rnHead[h] ? rnCells.get(rnHead[h].key) : undefined;
      if (c !== undefined) { signCells[h * 2] = c & 3; signCells[h * 2 + 1] = c >> 2; }
      else if (h >= activeHeadCount || rnMore) signMesh.setMatrixAt(h, _plM.makeScale(0, 0, 0)); // 칸이 모자라거나 아직 안 그렸으면 숨김(엉뚱한 이름 방지)
    }
  };
  poleMesh.count = lampMesh.count = signMesh.count = 0;
  for (let i = 0; i < MAX_HEADS * 3; i++) lampMesh.setColorAt(i, _bulbs[0]);
  lampMesh.instanceColor.needsUpdate = true;

  const _candEdges = [], _sampleOut = new Float64Array(6), terrainPair = new Float64Array(4);
  const headL = new Array(MAX_HEADS), headA = new Uint8Array(MAX_HEADS), headHide = new Uint8Array(MAX_HEADS), headSign = new Uint8Array(MAX_HEADS), headPose = new Float32Array(MAX_HEADS * 4);
  const _sigOut = { veh: 1, ped: 0 }, _probe = { x: 0, z: 0 }, _nearLights = [];
  let flT = '', simTime = 0, ridingAgent = null, busTrip = null, lightRefreshT = 0, lastLightPx = NaN, lastLightPz = NaN, lastLightCommit = -1, lastLightNight = -1, activeHeadCount = 0, realSignalsLoaded = 0;

  const readySignalGlb = loadGlbGeometries(assetUrl('models/seoul-signal.glb')).then(glb => {
    if (disposed || !glb?.Structure || !glb?.Lenses) return glb && Object.values(glb).forEach(g => g.dispose()), false;
    poleMesh.geometry.dispose(); lampMesh.geometry.dispose();
    stripSignBlade(glb.Structure);
    poleR.geometry = poleMesh.geometry = glb.Structure; lampMesh.geometry = glb.Lenses;
    lampMesh.material = glbLensMat; glbSignalReady = true;
    if (Number.isFinite(lastLightPx)) { refreshNearbyLights(lastLightPx, lastLightPz); updateLightColors(); }
    return true;
  }).catch(() => false);
  // 고정밀 차종의 바퀴 찾기는 불러온 직후 한꺼번에 하지 않고 프레임마다 한 차종씩(끊김 방지)
  let glbVehMat, farLod = false; const wheelQ = [];
  // 거리 LOD (2026-12-11): 차 1대 GLB가 8천~1만6천 삼각형이라 전부 고정밀로 그리면 지상 장면 삼각형의 절반(약 170만)이었다.
  // PC는 차종별로 12칸, 저사양은 청색/녹색 노선이 고정밀 버스 한 메시(2칸, 최대 1 draw call)를 공유한다.
  // 원거리 목록에서는 고정밀로 그린 칸을 뺀다. 60 m 넘게 날면 고정밀은 0대.
  const HI_R2 = 140 * 140, HI_N = lowSpec ? 2 : 12;
  let busBatch;
  const setFarLod = (f, x, z) => { if (f !== farLod) { farLod = f; syncHi(x, z); } };
  for (const f of lowSpec ? ['bus'] : ['bus', 'traffic', 'traffic-2']) loadGlbGeometries(assetUrl(`models/seoul-${f}.glb`)).then(g => {
    if (disposed) return;
    if (!glbVehMat) glbVehMat = trafficMat.clone(), glbVehMat.defines.TGLB = 1, glbVehMat.onBeforeCompile = trafficMat.onBeforeCompile;
    for (const im of meshList) {
      const n = g[im.name.slice(8).replace(/.+Bus/, 'bus')]; if (!n || im.hiIM) continue;
      if (lowSpec && !im.rIM.geometry.busRows) continue;
      im.lo = [im.geometry, im.material];
      if (busBatch) { im.hi = busBatch.hi; im.hiIM = busBatch.hiIM; continue; }
      const q = lowSpec ? n : n.clone(), sa = new Float32Array(HI_N), h = makeIM(q, glbVehMat, HI_N, im.name + '-hi', 1);
      q.busRows = lowSpec ? [0, busN] : im.rIM.geometry.busRows;
      if (lowSpec) busBatch = im;
      wheelQ.push(im);
      q.setAttribute('aPool', new InstancedBufferAttribute(new Int16Array(HI_N * 4), 4));
      q.setAttribute('aSig', new InstancedBufferAttribute(sa, 1)); h.count = 0; h.sigA = sa;
      h.setColorAt(0, _col.setHex(0xffffff));
      im.hi = [q, h.material]; im.hiIM = h;
    }
  }).catch(() => {});
  // aSig에는 칸 번호 x 32를 더해 넘긴다(앞 5비트 = 깜빡이,브레이크,경광등). 셰이더 vP.w = floor(aSig / 32)로 차마다 무늬가 칸을 따라간다.
  // 시야 검사: 카메라 절두체를 구(반경 12 m + 거리의 25 %, 약 14도 여유)로 본다. 카메라가 빨리 돌아도 가장자리 차가 늦게 나타나지 않게.
  const _fr = new THREE.Frustum(), _fm = new THREE.Matrix4(), _sp = new THREE.Sphere();
  let syX = NaN, syZ = NaN, viewTime = -1;
  // 시점과 플레이어의 위치는 다르다. 재배치 후보만 마지막 카메라로 검사한다.
  // 멀리 날아가도 풀을 소진하지 않도록 900m 밖은 회수한다.
  const inShot = a => {
    const m = a.motion;
    return simTime - viewTime < .5 && _fr.intersectsSphere(_sp.set(_pos.set(m[4], m[5] + 1, m[6]), a.len * .5 + 2));
  };
  const canRetire = (a, x, z) => unseen(a.motion[4], a.motion[6], x, z) && !inShot(a);
  // These draw buffers are repacked from slot zero on every camera pass.
  // The current prefix supersedes any pending write (also for shared buses).
  // Leave the source/parking slots alone: those are updated sparsely.
  function uploadPrefix(attr, count) {
    if (!count) return;
    attr.clearUpdateRanges();
    if (count < attr.count) attr.addUpdateRange(0, count * attr.itemSize);
    attr.needsUpdate = true;
  }
  function publishCars(mesh, count) {
    mesh.count = count;
    beams?.paint?.(mesh, count, uploadPrefix);
    uploadPrefix(mesh.instanceMatrix, count);
    uploadPrefix(mesh.geometry.attributes.aSig, count);
    if (mesh.instanceColor) uploadPrefix(mesh.instanceColor, count);
  }
  function syncHi(cx, cz, cam = globalThis.__game?.camera) {
    syX = cx; syZ = cz;
    if (cam) viewTime = simTime, _fr.setFromProjectionMatrix(_fm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const vx = cam ? cam.matrixWorld.elements[12] : cx, vz = cam ? cam.matrixWorld.elements[14] : cz;
    // 저사양은 주차 슬롯과 카메라 뒤 차량을 제외한 실제 운행 버스 중 가까운 두 대만 고른다.
    // 노선별로 나누지 않아 한 종류의 버스만 보일 때도 두 칸을 쓸 수 있다.
    let first, second;
    if (busBatch) {
      busBatch.hiIM.count = 0;
      let d1 = 55 * 55, d2 = d1;
      if (!farLod && busBatch.hiIM.material !== glbVehMat) for (const a of cityBuses) {
        const m = a.im.instanceMatrix.array, o = a.slot * 16;
        if (!a.active || a.slot >= a.im.count || m[o] ** 2 + m[o + 2] ** 2 < 1e-6) continue;
        const x = m[o + 12], y = m[o + 13] + 1.5, z = m[o + 14];
        const d = (x - vx) ** 2 + (z - vz) ** 2 + (cam ? (y - cam.matrixWorld.elements[13]) ** 2 : 0);
        if (d >= d2 || cam && !_fr.intersectsSphere(_sp.set(_pos.set(x, y, z), 6))) continue;
        if (d < d1) { second = first; d2 = d1; first = a; d1 = d; }
        else { second = a; d2 = d; }
      }
    }
    if (riders) riders.count = 0;
    for (const im of meshList) {
      const h = im.hiIM, r = im.rIM, M = im.instanceMatrix.array, C = im.instanceColor?.array, HC = h?.instanceColor?.array, RM = r.instanceMatrix.array, RC = r.instanceColor?.array;
      const slots = riders && r.visible ? im.riderSlots : 0;
      if (C && !RC) r.setColorAt(0, _col.setHex(0xffffff));
      let j = lowSpec && h ? h.count : 0, n = 0;
      for (let i = 0; i < im.count; i++) {
        const o = i * 16, dx = M[o + 12] - cx, dz = M[o + 14] - cz, live = M[o] * M[o] + M[o + 2] * M[o + 2] > 1e-6;
        // 카메라 뒤 차량이 앞쪽 차량의 고정밀 슬롯까지 차지하지 않게 두 단계에 같은 시야 검사를 쓴다.
        if (!live || cam && !_fr.intersectsSphere(_sp.set(_pos.set(M[o + 12], M[o + 13], M[o + 14]), 12 + 0.25 * Mhypot(M[o + 12] - vx, M[o + 14] - vz)))) continue;
        // 상세 모델이 비동기 셰이더 준비로 숨겨진 동안은 기존 모델을 계속 그린다.
        const near = h?.visible && !farLod && j < HI_N && (lowSpec
          ? first?.im === im && first.slot === i || second?.im === im && second.slot === i
          : dx * dx + dz * dz < HI_R2);
        if (near) {
          const HM = h.instanceMatrix.array;
          for (let k = 0; k < 16; k++) HM[j * 16 + k] = M[o + k];
          if (C && HC) HC[j * 3] = C[i * 3], HC[j * 3 + 1] = C[i * 3 + 1], HC[j * 3 + 2] = C[i * 3 + 2];
          h.sigA[j++] = im.sigA[i] + 32 * (i + (lowSpec ? r.geometry.busRows[0] : 0));
        } else {
          // 원래 칸 i로 주차 차량을 뺀다. 정차 중에도 경사와 기울기는 차체와 같아야 한다.
          if (i < slots) {
            im.getMatrixAt(i, _m4);
            riders.setMatrixAt(riders.count++, _m4);
          }
          for (let k = 0; k < 16; k++) RM[n * 16 + k] = M[o + k];
          if (C) { const RC2 = r.instanceColor.array; RC2[n * 3] = C[i * 3]; RC2[n * 3 + 1] = C[i * 3 + 1]; RC2[n * 3 + 2] = C[i * 3 + 2]; }
          r.sigA[n++] = im.sigA[i] + 32 * i;
        }
      }
      publishCars(r, n);
      if (h && (j || h.count)) publishCars(h, j);
    }
    if (riders) uploadPrefix(riders.instanceMatrix, riders.count);
    const PM = poleMesh.instanceMatrix.array, QM = poleR.instanceMatrix.array;
    let n = 0;
    for (let i = 0; i < poleMesh.count; i++) {
      const o = i * 16;
      if (cam && !_fr.intersectsSphere(_sp.set(_pos.set(PM[o + 12], PM[o + 13] + 3, PM[o + 14]), 9 + 0.15 * Mhypot(PM[o + 12] - vx, PM[o + 14] - vz)))) continue;
      for (let k = 0; k < 16; k++) QM[n * 16 + k] = PM[o + k];
      n++;
    }
    poleR.count = n; uploadPrefix(poleR.instanceMatrix, n);
  }

  // [BLDG-B] regional graph helpers live outside the bundle (public/traffic-ext/regional.js, totalJS budget); loaded with the signals
  // [BLDG-A] V64 CF: car-free downtown streets (traffic-ext/car-free.js): their regional edges are flagged e.cf (no car spawns on one or
  //   turns into one; buses keep their routes), no parked cars on them. The graph itself is built as before (same edges and ids)
  let plK = 1, plT = 0; /* 지방 자리 몫(regional.js placeK) */
  let rush, RX = null, CF = null, FX = null, fxP = null, EM = null, emP = null, EMs = null, emsP = null, wetK = 1, brK = 1, hdK = 1, hbK = 1, jamL = 0, jamK = 0, jamP = false, jamA = false, jamR = false, _jamSp = 0, _jamF = 0, airL = 0;
  let beams, beamsP;
  const rxUrl = typeof document < 'u' ? new URL('traffic-ext/regional.js', document.baseURI).href : new URL(['..', '..', 'public', 'traffic-ext', 'regional.js'].join('/'), import.meta.url).href;
  // [BLDG-B] 어린이보호구역 30 km/h (도로교통법 제12조): 서울은 붉은 노면과 같은 근사 사각형(public/data/school-zones.json, 학교 면 + 18 m),
  // 반폭 8 m 미만 차도이고 간선 표본의 30% 넘게 들면 구역. 지방은 school-runs.js가 학교 앞 길(정문까지 260 m)에 e.szR을 단다. 모두 추정 경계
  const SZ_V = 30 / 3.6, szG = new Map(), _szp = [0, 0, 0, 0];
  let szV = 0, szN = 0, szA = [];
  fetch(assetUrl('data/school-zones.json')).then(r => (r.ok ? r.json() : null)).then(a => {
    szA = a || [];
    for (const z of a || []) { const r = Mhypot(z[4], z[5]); for (let gx = Mfloor((z[0] - r) / 250); gx <= Mfloor((z[0] + r) / 250); gx++) for (let gz = Mfloor((z[1] - r) / 250); gz <= Mfloor((z[1] + r) / 250); gz++) { const k = gx + ',' + gz; (szG.get(k) || szG.set(k, []).get(k)).push(z); } }
    szV++;
  }, () => {});
  const inZoneRect = (x, z) => { for (const q of szG.get(Mfloor(x / 250) + ',' + Mfloor(z / 250)) || []) { const dx = x - q[0], dz = z - q[1]; if (Mabs(dx * q[2] + dz * q[3]) <= q[4] && Mabs(dz * q[2] - dx * q[3]) <= q[5]) return true; } return false; };
  function schoolZone(e) {
    if (e.szR) return true;
    if (!szV || e.kr || e.ys) return false;
    if (e.szV === szV) return e.sz;
    let n = 0, k = 0;
    if (!(e.w >= 16)) for (let sv = 0; sv <= e.L; sv += 10) { _szp[0] = sv; sampleEdgeAt(e, _szp, _szp); n++; if (inZoneRect(_szp[0], _szp[1])) k++; }
    e.szV = szV; e.sz = n > 0 && k / n > 0.3; if (e.sz) szN++; return e.sz;
  }
  // Pages can still serve a previous traffic module during an update. 실제 신호, 버스정류장 합치기(fuseSignals, fuseBusStops)도 이 모듈에 있다 (번들 밖)
  const rxM = import(/* @vite-ignore */ rxUrl).then(m => m.fuseBusStops ? m : import(/* @vite-ignore */ rxUrl + '?q=1'));
  const readySignals = Promise.all([Promise.all([fetch(assetUrl('data/seoul-signals.bin'))
    .then(r => (r.ok ? r.arrayBuffer() : null)), rxM])
    .then(([ab, m]) => {
      if (disposed || !ab) return 0;
      const n = m.fuseSignals(m.parseSeoulSignals(ab), { lights, edges, nodes, edgeBuckets, corridorOffset, SIGNAL_FLAG });
      if (n) { realSignalsLoaded = n; if (Number.isFinite(lastLightPx)) { refreshNearbyLights(lastLightPx, lastLightPz); updateLightColors(); } }
      return n;
    })
    .catch(() => 0), rxM.then(m => {
      rush = m.createQueues({ graph, arm, pickLane, buildRoadGraph, hashSeed, agents, laneCount, laneOffset, stopRem, turnOf, usesKerbLane, laneFits, chooseNextEdge, signalPhaseState, unseen });
      RX = m;
    }, () => {}),
    import(/* @vite-ignore */ rxUrl.replace('regional.js', 'car-free.js')).then(m => m.loadCarFree()).then(c => { CF = c; }, () => {})]).then(([v]) => v);
  // 서울 밖(전국 청크): 근경 청크 도로(주소 도로 + OSM 골목)로 같은 규칙의 그래프를 만들어 서울 그래프 뒤에 붙인다. 신호는 간선(c 1, 2)
  // 교차로에 추정(서울 같은 실제 신호 자료 없음), 일방은 OSM 표시(roadSegs o)와 나란한 짝 선 추정. 버스는 서울 노선뿐이라 붙이지 않는다.
  // 900 m 움직이거나 도로가 15 % 넘게 늘면 다시 만들고, 옛 간선은 dead로 남겨 그 위 차는 끝에서 가까운 새 간선으로 넘어간다.
  const E0 = edges.length, N0 = nodes.length, KB = new Set();
  let L0 = -1, krX = NaN, krZ = NaN, krN = 0, krC = -1, kqX = NaN, kqZ = NaN, krF = 0, krR = [], krV = -1, krLiv = '', krW = new Set();
  // [BLDG-B] regional estimated bus routes (planRegionalBuses) from the stops korea-stops.js puts in scene.userData.xs, re-planned when the
  // regional graph is rebuilt or the stop set changes (xsV). Generic livery by city (two body colours picked by the sigungu name, no operator
  // or logo); Seoul colours come back with the Seoul graph.
  // [BLDG-A] colour-band liveries (traffic-meta busLivery, scripts/patches/bus-livery.mjs): one per metro city by sido, provinces hash the
  // sigungu over the generic set; a third of the fleet runs the reversed variant (band colour body, body colour band). Estimated, no marks.
  const LIV = TM.busLivery || { metro: {}, generic: [[0xf2f2ee, 0x2f6fd0, 2]] };
  // [BLDG-A] V46 the regional city's livery, also painted on the depot buses parked at night (refreshParked kind 14); null in Seoul
  let krBL = null;
  const busCol = new Map();
  // [BLDG-A] regional taxi body colours by city (traffic-meta taxiPal, scripts/patches/taxi-colours.mjs): plain instance colours on the taxi
  // kind (moving and parked slots), the same tint path as the Seoul palette, no shader change. Generic common colours, estimated, no marks.
  // Seoul (no regional graph) gets its own palette back.
  const txOrig = [];
  let krTx = '';
  const taxiColours = sido => {
    const im = meshList.find(m => m.name === 'traffic-taxi'), P = sido ? TM.taxiPal?.[sido] || TM.taxiPal?.generic : null, k = P ? sido : '';
    if (!im || k === krTx) return;
    krTx = k;
    const n = im.instanceColor.count;
    if (!txOrig.length) for (let i = 0; i < n; i++) txOrig.push(im.getColorAt(i, _col).getHex());
    for (let i = 0; i < n; i++) im.setColorAt(i, _col.setHex(P ? P[(i * 7 + 3) % P.length] : txOrig[i]));
    im.instanceColor.needsUpdate = true;
  };
  // [BLDG-B] work counters for tests/perf-guard-regional.mjs: regional graph rebuilds, regional bus plans, agent (re)spawns
  const perfN = { graph: 0, buses: 0, spawns: 0 };
  const inNorth = (x, z) => !!streamer?.korea?.north?.has(x, z);
  const regionalBuses = () => {
    perfN.buses++;
    const ud = scene?.userData, xs = krN ? ud?.xs : null, t0 = performance.now();
    krV = ud?.xsV | 0;
    if (inNorth(krX, krZ)) {
      krR = []; krCS = []; krNR = krB = krCo = null;
      if (ud?.xsE?.length) { ud.xsE = []; ud.xsEV++; }
      taxiColours('');
      return;
    }
    // [BLDG-B] estimated stops on main roads the stop data leaves bare (regional.js estArterialStops): routes run over them, and
    // public/props/rural-stops.js draws them (scene.userData.xsE, xsEV) as a slim shelter or a stop sign pole
    //   (only those on a planned route: regional.js estRouted)
    let xe = RX?.estArterialStops && xs ? RX.estArterialStops(graph, E0, xs) : [];
    const o = RX ? RX.planRegionalBuses(graph, E0, xs && [...xs, ...xe], ridingAgent) : { routes: [], stops: 0, edges: 0 };
    if (xe.length) xe = RX.estRouted(graph, xe);
    if (ud && (xe.length || ud.xsE?.length)) { ud.xsE = xe; ud.xsEV = (ud.xsEV | 0) + 1; }
    krR = o.routes; krB = { ...o, est: xe.length, ms: performance.now() - t0 };
    // [BLDG-A] V36 night lines among the planned routes (traffic-ext/regional.js nightRoutes)
    krNR = RX?.nightRoutes ? RX.nightRoutes(krR) : null; nbWas = null;
    // [BLDG-C] a re-plan makes new route objects in a new order, and buses kept their old index (ag.krt): they read another route's order
    // (the bus ride card lost its next stops for ~15 s) and the relabel below renamed the bus the player rode. Re-pick each regional bus's
    // route on its edge, the route with its shown name first (gpu-a shots-1213-l)
    // The bus the player rides keeps the route object it boarded (ag.kro) until a route with its label covers its edge again, so it
    // does not wander off route for a while (the card had no next stops for ~15 s)
    for (const a of agents) if (a.isBus && a.active && a.edge?.kr && !a.edge.dead) rebindBus(a);
    // [BLDG-B] the regional intercity terminals (traffic-ext/terminals.js) join the stops the coach planner reads, first, so their loops win
    const oc = RX?.planRegionalCoaches?.(graph, E0, TB && krN ? [...TB.stops(manifest.origin), ...(xs || [])] : xs, krX, krZ); krCS = oc?.spawn || []; krCo = oc;
    TB?.plan(edges, E0);
    IC?.plan(edges, E0);
    let key = '';
    // [BLDG-A] region of the regional graph centre (z is the latitude axis; it used krX before, so cities resolved to the wrong region)
    const O = manifest.origin, R = krN ? streamer?.korea?.detectRegion?.(O.lat - krZ / O.kz, O.lon + krX / O.kx) : null, sido = krR.length ? R?.sido || '' : '';
    if (krR.length) key = R ? R.sido + R.sigungu.split(' ')[0] : 'kr';
    taxiColours(krN ? R?.sido || 'kr' : '');
    if (key === krLiv) return;
    krLiv = key;
    let h = 0; for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const L = LIV.metro[sido] || LIV.generic[h % LIV.generic.length];
    krBL = key ? L : null; pkX = NaN;
    for (const a of agents) if (a.isBus) {
      if (!busCol.has(a)) busCol.set(a, a.im.getColorAt(a.slot, _col).getHex());
      if (key) packLiv(a.im, a.slot, a.slot % 3 ? L : [L[1], L[0], L[2]]); else a.im.setColorAt(a.slot, _col.setHex(busCol.get(a)));
      a.im.instanceColor.needsUpdate = true;
    }
  };
  let krB = null, krCS = [], krJC = [], krJB = [], krJA = [], krJR = [], krAP = [], krCo = null, krNR = null, nbOn = false, nbWas = null, bhWas = -1, dayLimit = -1, sNight = false;
  let HD;
  readySignals.then(() => {
    L0 = lights.length; lastLightCommit = -2;
    import(/* @vite-ignore */ rxUrl.replace('regional.js', 'hd-traffic.js')).then(m => {
      if (!disposed) { HD = m.hdTraffic(graph, stopRem, () => lastLightCommit = -2); lastLightCommit = -2; }
    }, () => {});
  });
  const trafficHour = npc => {
    const g = globalThis.__game;
    return g?.hour ?? npc?.simH ?? RX?.TOD_HOUR?.[g?.env?.tod] ?? 12.5;
  };
  const refreshRegional = (px, pz, npc) => {
    // 새 지역 첫 프레임에도 아래 update와 같은 시간 기준으로 속도를 제한한다.
    jamL = RX?.jamLevel?.(trafficHour(npc), RX.weekdayNow?.()) || 0;
    const cc = streamer?.committedCount;
    if (L0 < 0 || !RX || !streamer?.roadWaysAround || cc === krC && Mhypot(px - kqX, pz - kqZ) < 100) return;
    krC = cc; kqX = px; kqZ = pz;
    let seoul = 0;
    eachNear(edgeBuckets, Mfloor(px / 250), Mfloor(pz / 250), id => { if (id < E0) seoul = 1; }, 6);
    const W = seoul ? [] : [...streamer.roadWaysAround(px, pz, 1200)].filter(s => s.c <= 4 && !s.ys && s.pts.length > 1), n = W.length;
    // [BLDG-B] rebuild on road turnover, not only growth: near chunks unloading and loading within 900 m can keep the count equal or smaller
    // (reviewer 1211 item 2). Ways are the streamer's per-chunk road objects, so a set of the last build's ways tells added and removed ones.
    let add = 0;
    for (const s of W) add += !krW.has(s);
    if (n ? Mhypot(px - krX, pz - krZ) < 900 && add + krW.size - (n - add) <= krN * 0.15 + 4 : edges.length === E0) return;
    const k0 = krN;
    perfN.graph++;
    krX = px; krZ = pz; krN = n; krW = new Set(W); plT = 0;
    for (let i = E0; i < edges.length; i++) Object.assign(edges[i], { dead: 1, u: N0, v: N0, el: -1, ms: null });
    for (const k of KB) { const a = edgeBuckets.get(k).filter(id => id < E0); a.length ? edgeBuckets.set(k, a) : edgeBuckets.delete(k); }
    KB.clear(); edges.length = E0; nodes.length = N0; lights.length = L0; krJC.length = krJB.length = krJA.length = krJR.length = krAP.length = 0;
    nodes.push([0, 0, 9, [], -1, N0]);
    if (!n) return regionalBuses();
    const E1 = edges.length;
    rush.attach(W, manifest.origin, CF, KB, krJC, krJA, krJR, krJB);
    // [BLDG-B] airport approach roads (regional.js airRoutes: e.ap 1 in, 2 out) and the flight level now (the placement below runs
    //   before the next update sets it)
    if (RX.airRoutes && RX.airportNear(px, pz, manifest.origin)) for (const e of RX.airRoutes(edges, E1, manifest.origin)) if (!e.cf) krAP.push(e);
    airL = krAP.length && RX.airportNear?.(px, pz, manifest.origin) ? RX.airLevel(trafficHour(npc)) : 0;
    // [BLDG-B] The first regional graph after arrival is built here, after the teleport spawn already ran on an empty graph, and the
    // respawn path never places a car within 220 m in front of the camera: city streets stayed empty for many seconds (Seomyeon 0 cars
    // 5 s after arrival). Place every car like a teleport does (in view allowed), and for 6 s, while near chunks keep arriving and the graph
    // grows, fill the cars that found no edge yet the same way.
    regionalBuses(); pkX = NaN;
    // [BLDG-B] cars on retired edges (reviewer 1211 item 1): the old edge is dead with its signal binding cleared, and a cached next edge
    // (ag.nx) could still lead into another dead edge and run the junction. Move each such car onto the new edge under it going the same
    // way (keeps its place, takes the new signals) and drop its cached next edge, turn and hold line. A car with no match keeps rolling to
    // the end of its dead edge, where chooseNextEdge hops to the nearest new edge, and is replaced once out of view.
    for (const a of agents) {
      if (!a.active || !a.edge?.dead) continue;
      const be = RX.remapRoad(graph, E1, a);
      dropHail(a); a.nf = a.nx = a.n2 = a.n2e = a.rc = null; a.turn = 0;
      if (be) {
        a.edge = be; a.lane = pickLane(a, be);
        if (a.isBus && be.kr) rebindBus(a);
      } else a.respawn = 1;
    }
    if (!k0 || simTime < krF) {
      if (!k0) krF = simTime + 6;
      anyView = true;
      for (let i = 0; i < agents.length; i++) { const a = agents[i]; if (a !== ridingAgent && (!k0 || !a.active || a.edge?.dead)) spawnAgent(a, px, pz, i + 1); }
      anyView = false;
    }
  };
  let realBusStops = 0;
  const readyBusStops = Promise.all([loadTransitPoints(assetUrl('data/seoul-transit-points.bin')), rxM])
    .then(([p, m]) => (disposed ? 0 : (realBusStops = m.fuseBusStops(graph, p, TRANSIT_KIND.BUS))))
    .catch(() => 0);

  // 오픈월드식 스폰 고리: 승용차는 플레이어 60~420m(버스 700m) 안의 도로에만 둔다. 카메라 앞 220m 안에는 새로 나타나지 않게 한다.
  // [BLDG-B] BUS_RK: regional city buses start within 450 m (not 700 m; they still go back to the pool beyond 700 m). The 12 buses spread
  // over 12 estimated routes and a 700 m ring passed a given downtown shelter once in 6 min or less (Daejeon Dunsan 1, Gwangju 0;
  // tests/korea-bus-shelters.mjs); started nearer, 5 to 7 pass. (Sending them back beyond 450 m too gave more, but every return is an
  // edge change off the route order that tests/korea-regional-bus-stops.mjs counts.)
  const SPAWN_R = [60, 420], BUS_R = [75, 700], BUS_RK = [75, 450], PURSUIT_R = [150, 360];
  let anyView = true;
  // A long road can have its midpoint beside the cones while its approach is out of sight.
  // Use the same distance along the road for visibility and placement.
  const spawnS = (e, salt, approach) => {
    const run = approach && e.rw ? e.rw.z.s0 - e.rw.o : 0;
    return (run >= 30 ? Mmin(e.L, run) : e.L) * (0.15 + 0.65 * hashSeed(salt, e.krSeed ?? e.id));
  };

  // Estimate nearby drivable lane metres from road geometry. A short link
  // crossing the search radius must not take half the local vehicle slots.
  // Rotate a low-discrepancy sequence by road bucket so contiguous fleet
  // slots do not repeatedly favor one level on a small budget.
  const deckSeed = (x, z, salt) => (hashSeed(Mfloor(x / 250), Mfloor(z / 250)) + salt * .61803398875) % 1;
  let mixX = Infinity, mixZ = 0, share = 0;
  const deckShare = (x, z) => {
    const near = SPAWN_R[0] ** 2, far = SPAWN_R[1] ** 2;
    if ((x - mixX) ** 2 + (z - mixZ) ** 2 <= near) return share;
    mixX = x; mixZ = z;
    const mass = e => {
      if (e.cf || !e.ys && e.L < 22 || (e.mx - x) ** 2 + (e.mz - z) ** 2 > (SPAWN_R[1] + e.L * .5) ** 2) return 0;
      const P = e.pts;
      let size = 0;
      for (let j = 1; j < e.cumLen.length; j++) {
        const L = e.cumLen[j] - e.cumLen[j - 1], n = Mceil(L / 40), p = j * 2;
        for (let i = 0; i < n; i++) {
          const t = (i + .5) / n, dx = P[p - 2] * (1 - t) + P[p] * t - x, dz = P[p - 1] * (1 - t) + P[p + 1] * t - z;
          const d = dx * dx + dz * dz;
          if (d >= near && d <= far) size += L / n * (1.25 - d / far);
        }
      }
      return size && !e.ys && !e.bridge && coverAt?.(e.mx, e.mz) === 3 ? 0 : size * laneCount(e);
    };
    let upper = 0, street = 0;
    for (const e of vEdges) upper += e.vm = mass(e);
    if (upper) eachNear(edgeBuckets, Mfloor(x / 250), Mfloor(z / 250), i => street += mass(edges[i]), Mceil(SPAWN_R[1] / 250));
    return share = upper ? upper / (street + upper) : 0;
  };
  function pickSpawnEdge(px, pz, wantBus, salt, ring = wantBus ? (krN && krR.length ? BUS_RK : BUS_R) : SPAWN_R, hw, zn) {
    _candEdges.length = 0;
    const lo2 = ring[0] ** 2, hi2 = ring[1] ** 2, ca = (st?.camYaw ?? (st?.yaw ?? 0) - PI) + PI, fx = Msin(ca), fz = Mcos(ca);
    // A long arterial can extend into the ring even when its midpoint is outside.
    // Use the same seeded chainage as placement. Half the arc length bounds
    // distance to the midpoint of the chord, even for a winding polyline.
    const local = !krN && !wantBus && !hw && !zn && ring === SPAWN_R;
    let d2, inside = 0, mass = 0, inner;
    const ok = e => {
      let dx = e.mx - px, dz = e.mz - pz;
      if (local || e.rw && !wantBus && !hw && !zn) {
        const r = ring[1] + e.L * .5;
        if (dx * dx + dz * dz > r * r) return false;
        _cp[0] = spawnS(e, salt, true);
        sampleEdgeAt(e, _cp, _cp);
        dx = _cp[0] - px; dz = _cp[1] - pz;
      }
      d2 = dx * dx + dz * dz;
      if (d2 < lo2 || d2 > hi2) return false;
      return anyView || d2 > 48400 || (dx * fx + dz * fz) < 0.35 * Msqrt(d2);
    };
    // [BLDG-B] rush hour queues: most cars that respawn near a congestion zone start in the queue of an approach into its centre that
    // is red now (regional.js JAM_SPAWN, JAM_CORE; krJC lists those approaches, so this skips the edge scan below)
    if (jamP && !wantBus && !hw && !zn && krJC.length && (_jamF || hashSeed(salt, 31) < jamL * RX.JAM_SPAWN)) {
      rush.approaches(simTime, krJB, krJC, ok, _candEdges);
      if (_candEdges.length) { _jamSp = 1; return _candEdges[Mfloor(hashSeed(Mround(px) + salt * 97, Mround(pz) + salt * 53) * _candEdges.length)]; }
    }
    // [BLDG-B] evening and morning rush on the big arterials of the ARTS cities: a share of the respawns starts in the queue of an
    // arterial signal approach that is red now (regional.js ART_SPAWN)
    if (jamA && !wantBus && !hw && !zn && krJA.length && (_jamF || hashSeed(salt, 37) < jamL * RX.ART_SPAWN)) {
      for (const e of krJA) if (!e.dead && ok(e) && signalPhaseState(lights[e.el], simTime, e.ea, _sigOut).veh >= 0.45) _candEdges.push(e);
      if (_candEdges.length) { _jamSp = 1; return _candEdges[Mfloor(hashSeed(Mround(px) + salt * 89, Mround(pz) + salt * 61) * _candEdges.length)]; }
    }
    // [BLDG-B] urban expressway rush: a share of the respawns near on-ramps starts at the tail of an on-ramp queue (regional.js RAMP_SPAWN)
    if (jamR && !wantBus && !hw && !zn && (_jamF || hashSeed(salt, 41) < jamL * RX.RAMP_SPAWN)) {
      for (const e of krJR) if (!e.dead && ok(e)) _candEdges.push(e);
      if (_candEdges.length) { _jamSp = 1; return _candEdges[Mfloor(hashSeed(Mround(px) + salt * 83, Mround(pz) + salt * 67) * _candEdges.length)]; }
    }
    // [BLDG-B] near an airport a share of the respawns starts on its approach roads (regional.js AIR_SPAWN x the flight level airL)
    if (airL > 0 && !wantBus && !hw && !zn && krAP.length && hashSeed(salt, 43) < airL * RX.AIR_SPAWN) {
      for (const e of krAP) if (!e.dead && ok(e)) _candEdges.push(e);
      if (_candEdges.length) return _candEdges[Mfloor(hashSeed(Mround(px) + salt * 79, Mround(pz) + salt * 71) * _candEdges.length)];
    }
    // [BLDG-B] regional coaches start on their terminal loops (planRegionalCoaches spawn edges) when one is out of view
    if (hw && krCS.length) { for (const e of krCS) if (!e.dead && ok(e)) _candEdges.push(e); if (_candEdges.length) return _candEdges[Mfloor(hashSeed(Mround(px) + salt * 97, Mround(pz) + salt * 53) * _candEdges.length)]; }
    if (vEdges.length && local) {
      const weight = deckShare(px, pz), u = deckSeed(px, pz, salt);
      if (u < weight) {
        let sum = 0;
        for (const e of vEdges) if (e.vm && ok(e)) { _candEdges.push(e); sum += e.vm; }
        let pick = sum * (u / weight);
        for (const e of _candEdges) if ((pick -= e.vm) < 0) return e;
      }
    } else if (vEdges.length && (salt & 1)) for (const e of vEdges) if ((!wantBus || e.b) && !(hw && e.c) && (!zn || (FX ? FX.edgeOk(zn, e) : zn === 'sweep')) && ok(e)) _candEdges.push(e);
    if (!_candEdges.length && edges.length) {
      const r = Mceil(ring[1] / 250);
      const scan = fn => eachNear(edgeBuckets, Mfloor(px / 250), Mfloor(pz / 250), id => {
        const e = edges[id];
        if (!fn(e)) return;
        let k = e.kr && !e.c && !wantBus && !hw && !zn && RX?.HW_SPAWN ? Mmax(2, Mround(e.L / 1000 * RX.HW_SPAWN)) : 1 + (e.c <= 2 && !wantBus);
        // At arrival, short outer links can outvote both sides of a long avenue.
        // Keep one inner street sample weighted by road length and distance at
        // the accepted spawn point. The outer ring still feeds arriving traffic.
        if (local && anyView && d2 <= 48400 && !e.cf) {
          const w = k * Mmin(e.L, 220) / d2;
          inside += k;
          mass += w;
          if (mass * hashSeed(salt + 43, e.id) < w) inner = e;
        }
        while (k--) _candEdges.push(e);
      }, r);
      scan(e => (!wantBus || e.b) && !(hw && e.c) && (!zn || (FX ? FX.edgeOk(zn, e) : zn === 'sweep')) && e.L >= 22 && ok(e) && (e.bridge || coverAt?.(e.mx, e.mz) !== 3));
      if (!_candEdges.length && wantBus) scan(e => e.c <= 3 && !e.kr && e.L >= 20 && ok(e));
    }
    // [BLDG-B] a regional city bus starts on the route with fewest buses among those in reach (krPick then takes it), so every estimated
    // route runs (the 12 buses had gone to the routes with the most edges in reach)
    // [BLDG-A] V36 night service: a bus starts only on a night line's edge
    if (wantBus && nbOn) { let w = 0; for (const e of _candEdges) if (e.nbs && Object.keys(e.nbs).some(k => krNR.has(+k))) _candEdges[w++] = e; _candEdges.length = w; }
    if (wantBus && krN && _candEdges.length > 1) {
      const cnt = new Map(); let rb = -1, rn = Infinity;
      for (const a of agents) if (a.isBus && a.active && a.edge?.kr) cnt.set(a.krt, (cnt.get(a.krt) || 0) + 1);
      for (const e of _candEdges) if (e.nbs) for (const k in e.nbs) { if (nbOn && !krNR.has(+k)) continue; const n = cnt.get(+k) || 0; if (n < rn) { rn = n; rb = +k; } }
      if (rb >= 0) { let w = 0; for (const e of _candEdges) if (e.nbs && rb in e.nbs) _candEdges[w++] = e; _candEdges.length = w; }
    }
    if (!_candEdges.length) return null;
    const n = _candEdges.length, i0 = Mfloor(hashSeed(Mround(px) + salt * 97, Mround(pz) + salt * 53) * n);

    // 60-220 m covers a quarter of the ring's area. Leave well-served
    // streets alone. Below that, aim for ~2/5 of arrivals on inner roads,
    // accounting for their existing votes in the regular draw.
    if (inner && inside * 4 < n && hashSeed(salt, 29) * (n - inside) < n * .42 - inside) return inner;
    // [BLDG-A] V64 Skip car-free edges in the original draw, keeping its order.
    if (wantBus || !_candEdges[i0].cf) return _candEdges[i0];
    for (let k = 1; k < n; k++) if (!_candEdges[(i0 + k) % n].cf) return _candEdges[(i0 + k) % n];
    return null;
  }

  // 넓은 도로는 방향마다 차로를 여러 개 둔다(차로 폭 약 3.4m, 최대 4차로). 차로는 그려진 차도 안에서만 나누고,
  // 차체 폭의 절반+30cm를 가장자리에서 띄워 보도,연석,중앙분리대 너머로 나가지 않는다. 분리 차로는 짝 선과의 중간까지 쓴다.
  // 차도 가장자리: 렌더된 Near 청크에서 보도가 아닌 도로면 구간을 간선 15m마다 한 번 재서 쓴다(지도 선 폭 w,위치와
  // 실제 그려진 차도가 다른 곳이 많다). 청크가 안 올라온 곳은 w/2를 쓰고, 한 프레임에 정해진 만큼만 잰다.
  const _cp = new Float64Array(6);
  let curbBudget = 0;
  const curbOf = e => {
    if (e.cr || e.ys || !coll?.hasRoad || curbBudget <= 0) return;
    const N = Mmax(1, Mceil(e.L / 15)), R = new Float32Array(N + 1), Lf = new Float32Array(N + 1);
    for (let k = 0; k <= N; k++) {
      // 교차로 끝 12m는 옆길 보도가 걸리므로 안쪽 값을 쓴다.
      _cp[0] = e.L > 30 ? Mmax(12, Mmin(e.L - 12, e.L * k / N)) : e.L * 0.5; sampleEdgeAt(e, _cp, _cp);
      const x = _cp[0], z = _cp[1], tx = _cp[2], tz = _cp[3];
      if (!coll.hasRoad(Mfloor(x / 500), Mfloor(z / 500)) || coll.roadReady?.(x, z, e.w * 0.5 + 40) === false) return;
      // 가로로 0.5m씩 훑어 보도가 아닌 도로면(차도) 구간을 찾고, 선에 가장 가까운 구간의 양 끝을 연석으로 본다.
      const W = e.w * 0.5 + 10;
      let best = null, bd = 1e9, a0 = NaN, near2 = -1, bR = null, bL = 0, onC = 0;
      for (let o = -W; o <= W + 1e-6; o += 0.5) {
        const px = x - tz * o, pz = z + tx * o, kd = coll.kindAt(px, pz, e.bridge), sw = kd > 1, cw = kd === 1;
        if ((sw || cw) && o > -2 && o < 2) near2 = 1;
        if (cw && o > -0.6 && o < 0.6) onC = 1;
        if (cw && a0 !== a0) a0 = o;
        if (a0 === a0 && (!cw || o + 0.5 > W + 1e-6)) {
          const b0 = cw ? o : o - 0.5, d = b0 < 0 ? -b0 : a0 > 0 ? a0 : 0;
          if (b0 - a0 >= 2 && d < bd) { bd = d; best = [a0, b0]; }
          if (b0 - a0 >= 5 && a0 >= 0 && a0 < 10 && !bR) bR = [a0, b0];
          if (b0 - a0 >= 5 && b0 <= 0 && b0 > -10) bL = 1;
          a0 = NaN;
        }
      }
      // 지도 선이 차도 밖으로 비껴 있으면(가까운 구간 4.5m 이내, 선 위가 빈 땅이면 16m 이내) 그 구간을 따른다. 한쪽 끝이 w/2보다 더 나가는 것은
      // 반대쪽이 그만큼 모자랄 때(선이 어긋남)만 허용해 옆 주차면,골목까지 차로로 넓히지 않는다.
      // 일방(분리) 차로인데 선이 중앙분리대 위에 있으면 오른쪽 첫 차도를 따른다.
      // 양방향 길인데 선이 가운데 교통섬(분리대) 위면 오른쪽 차도만 이 방향 차로로 쓴다(laneLeft가 음수 = 분리대 폭).
      if (bR && (e.sep ? !(bd < 3) : !onC && bL)) best = bR, bd = 0;
      const hw = e.w * 0.5, ok = best && (bd < 3 || bd < 4.5 && best[1] - best[0] >= 5 || bd < 16 && best[1] - best[0] >= 6 && near2 < 0), r0 = ok ? best[1] + 0.25 : hw, l0 = ok ? 0.25 - best[0] : hw;
      R[k] = Mmin(r0, hw + 1 + Mmax(0, hw - l0)); Lf[k] = Mmin(l0, hw + 1 + Mmax(0, hw - r0));
    }
    // 분리도로의 옆길이 양쪽 연석을 모두 가리면 한 표본만 좌우가 같은 상한에 걸린다.
    // 앞뒤의 실제 바깥 연석이 일치할 때만 이어서 직진 차가 옆길로 틀지 않게 한다.
    if (e.sep && e.w >= 16) for (let k = 1; k < N; k++) {
      const cap = e.w * .5 + 1, p = R[k-1], q = R[k+1];
      if (R[k] === cap && Lf[k] === cap && Mabs(p-q) <= .5 && Mmax(p,q) <= cap-1.5 &&
          Mmin(Lf[k-1],Lf[k+1]) > cap) R[k] = (p+q) * .5;
      // 반대 연석이 그대로인데 옆길에서만 한 차로 이상 튀고 다시 좁아지면
      // 갈림길을 지나서부터 실제 넓어진 폭으로 차츰 옮긴다.
      else if (k >= 2 && R[k] > cap && R[k]-p > 4 && R[k]-q >= 2 && q > p &&
               Mabs(R[k-2]-p) <= .5 && Mabs(Lf[k]-Lf[k-1]) <= .5 && Mabs(Lf[k]-Lf[k+1]) <= .5) R[k] = p + (q-p) * .15;
    }
    // 오른쪽 연석 15m 표본 하나만 튀는 값(버스베이,횡단보도 섬 등으로 한 번만 잘못 잰 곳)은 앞뒤 값의 중간값으로 바꾼다.
    for (const A of [R]) for (let k = 1; k < N; k++) { const p = A[k - 1], q = A[k + 1], v = A[k]; if (Mabs(p - q) < 2 && Mabs(v - p) > 4 && Mabs(v - q) > 4) A[k] = (p + q) * 0.5; }
    // 골목 어귀에서는 연석선이 한 표본만 0.5~4 m 바깥(골목 안)으로 물러난다. 앞뒤 연석이 이어져 있으면(차 1 m 이내) 그 선을 따른다:
    // 끝 차로가 골목마다 어귀 쪽으로 1 m쯤 휘었다 돌아왔고, 그 자리에 선 버스는 모퉁이 보도에 걸쳤다(노원).
    // 자동 주행(apX.laneOff)은 골목으로 꺾어 들어갈 때 어귀의 실제 폭을 쓰므로 고치기 전 값을 crRaw에 남긴다.
    let raw = null;
    for (let k = 1; k < N; k++) { const p = R[k - 1], q = R[k + 1], hi = Mmax(p, q); if (Mabs(p - q) < 1 && R[k] > hi + .5) { raw ??= R.slice(); R[k] = hi; } }
    e.crRaw = raw;
    // 일방로가 옆길과 붙어 지도 반폭을 넘다가 한 구간 만에 4m 이상
    // 좁아지면 앞쪽 연석으로 미리 맞춘다. 바깥 차로가 보도를 타지 않게 한다.
    if (e.ow) for (let k = 0; k + 1 < N; k++) {
      if (R[k] > e.w * .5 + 1 && R[k] - R[k + 1] > 4) R[k] = R[k + 1];
    }
    // 길 가운데 교통섬(분리대)이 시작,끝나는 표본 사이(앞뒤로 같은 쪽 값이 이어지는 안정된 전환)는 섬 쪽 값을 써서 섬 머리를 넘지 않는다.
    for (let k = 0; k < N; k++) { const a = Lf[k], b = Lf[k + 1]; if ((a < 0) !== (b < 0) && (k < 1 || (Lf[k - 1] < 0) === (a < 0)) && (k + 2 > N || (Lf[k + 2] < 0) === (b < 0))) { if (a < 0) Lf[k + 1] = a; else Lf[k] = b; k++; } }
    // 넓은 분리도로가 옆길과 붙으면 오른쪽 경계가 한 표본 동안 한 차로 넘게
    // 밀려난다. 반대쪽 경계도 같이 움직인 경우에만 이전 연석을 이어 간다.
    if (e.w >= 16 && e.sep) for (let k = 2; k < N; k++) {
      if (R[k] - R[k-1] > 4 && Lf[k-1] - Lf[k] >= 4 && Mabs(R[k-1] - R[k-2]) < 1 && R[k+1] < R[k]) R[k] = R[k-1];
    }
    // 오른쪽이 일정한 일방로에서는 짧은 왼쪽 돌출부 앞뒤로 좁은 폭을 유지한다.
    if (e.w >= 16 && e.ow) for (let k = 2; k + 1 < N; k++) {
      if (Lf[k] > 5 && Lf[k] < e.w * .5 && Lf[k-1] - Lf[k] >= 4 && Lf[k+1] - Lf[k] >= 4 &&
          Mabs(R[k] - R[k+1]) < 1 && Mabs(R[k] - R[k-1]) < 1) Lf[k-1] = Lf[k+1] = Lf[k];
    }
    curbBudget -= N;
    const med = a => Array.from(a).sort((p, q) => p - q)[a.length >> 1];
    e.crA = R; e.clA = Lf; e.cr = med(R); e.cl = med(Lf);
  };
  const curbAt = (A, e, s) => { const f = Mmax(0, Mmin(1, s / e.L)) * (A.length - 1), i = Mmin(A.length - 2, Mfloor(f)); return A.length < 2 ? A[0] : A[i] + (A[i + 1] - A[i]) * (f - i); };
  // s(간선 위 거리)를 주면 그 지점의 실제 차도 폭, 없으면 간선 대표값. 양방향 도로는 지도 선과 그려진 차도 중심이
  // 어긋난 곳이 있어 실제 양쪽 보도 사이 가운데를 중앙선으로 본다.
  // 짝 없는 일방로는 청크 도로선(차도 중심)과 3m 안에서 맞춘 선이라 오른쪽도 w/2+1m를 넘지 않는다(합류부 옆 램프까지 재는 것 방지).
  const laneRight = (e, s) => Mmin(s >= 0 && e.taperEnd && !e.forkEnd ? Mmax(0, e.L - s) * e.taperEnd : 1e9,
    e.slipLimit ?? 1e9, e.forkOuter ? e.w * 0.5 : e.ow ? e.w * 0.5 + 1 : 1e9, s >= 0 && e.crA ? curbAt(e.crA, e, s) : e.cr || e.w * 0.5);
  const laneLeft = (e, s) => (s >= 0 && e.clA ? curbAt(e.clA, e, s) : e.cl || e.w * 0.5);
  const laneSpan = (e, s, L = laneLeft(e, s)) => {
    if (e.ys) return -e.w * 0.5;
    if (e.sh) return 0; // 한 차도에 겹쳐 그려진 반대 방향 일방 선(hd-traffic.js sharedRoads): 선 오른쪽만 쓴다
    if (!e.sep && !e.ow) return L < 0 ? -L : (laneRight(e, s) - L) * 0.5;
    if (s >= 0 && e.forkStart) L = Mmin(L, s * e.forkStart);
    if (s >= 0 && e.forkEnd) L = Mmin(L, (e.L - s) * e.forkEnd);
    const m = Mmax(-L, -(e.sep || e.w) * 0.5);
    // 정밀도로지도 1차로가 두 일방 지도선 가운데보다 왼쪽이면(맞은편도 조사 차로를 따를 때, hd-traffic.js medians) 그 차로까지 쓴다(연석 안에서).
    return s >= 0 && e.hd?.lm && e.sep ? Mmax(-L, 1 - e.sep, Mmin(m, e.hd.ln.at(s, 0) - 1.6)) : m;
  };
  const tlS = [0, 0];
  // e.nl: OSM 차로 수(public/carjack/street-traffic.js가 채움). 그린 차도 폭보다 많을 수는 없다
  // e.hd.ln: 정밀도로지도 차로 중심(public/traffic-ext/hd-traffic.js, 플레이어 근처 간선만). 있으면 차로 수와 횡 위치를 그대로 따른다.
  const laneCount = e => (e.hd?.ln ? Mmin(6, e.hd.ln.n) : e.ys && !e.ow ? 1 : Mmax(1, Mmin(e.nl || 4, 4, Mround((laneRight(e) - laneSpan(e)) / 3.4))));
  const laneMin = (e, wid, s) => (e.sep || e.ys || e.ow ? laneSpan(e, s) : -laneLeft(e, s)) + wid * 0.5 + 0.3;
  const laneOffset = (e, lane, wid = 1.9, s = -1) => {
    // 조사된 차로들이 그려진 차도 밖으로 0.6 m 넘게 나가면(지도와 차도가 몇 m 어긋난 간선) 간격은 그대로 두고 넘친 만큼 통째로 차도 안으로 옮긴다.
    // 예전에는 차도 가장자리 한계에 두 차로가 함께 눌려 한 줄로 겹쳤다(올림픽대로 서쪽 11288, 버스가 서 있는 줄 위로 들어감).
    if (s >= 0 && e.hd?.ln) {
      const L = e.hd.ln, v = L.at(s, lane);
      if (v != null) {
        const a = L.at(s, 0) - laneMin(e, wid, s) + 0.6, b = L.at(s, L.n - 1) - laneRight(e, s) + wid * 0.5 - 0.3;
        return v - (a < 0 && b < 0 ? Mmax(a, b) : b > 0 && a > 0 ? Mmin(a, b) : 0);
      }
    }
    const a = laneSpan(e, s), b = s < 0 ? laneRight(e, s) : Mmin(laneRight(e, Mmax(0, s - 5)), laneRight(e, s), laneRight(e, s + 5)), h = wid * 0.5 + 0.3, n0 = laneCount(e);
    // 차도가 좁아지는 곳은 차로 수를 줄여(바깥 차로가 안쪽으로 합류) 나란히 겹치지 않는다.
    const n = s >= 0 && n0 > 1 ? Mmax(1, Mmin(n0, Mfloor((b - a) / 3))) : n0;
    lane = Mmin(lane, n - 1);
    const o = e.ys && !e.ow ? Mmin(3.1, Mmax(0.8, e.w * (e.w < 9 ? 0.15 : 0.22))) : n === 1 && !e.sep && !e.ow ? a + Mmin(3.1, Mmax(0.8, (b - a) * 0.44)) : a + (b - a) * (lane + 0.5) / n;
    const lo = laneMin(e, wid, s), hi = b - h;
    return lo > hi ? (lo + hi) * 0.5 : Mmax(lo, Mmin(hi, o));
  };
  // 좌회전 전용차로(정밀도로지도 차로에서 찾은 포켓, hd-traffic.js pocket): 들어간 차(ag.pk)는 그 중심을 따른다.
  const ownOff = (ag, e, s) => ag.pk === e && e.hd?.ln?.pk ? e.hd.ln.pk.at(s) + laneOffset(e, 0, ag.wid, s) - e.hd.ln.at(s, 0) : laneOffset(e, ag.lane, ag.wid, s);
  // 다음 간선 차로: 직진은 타던 차로를 이어 가고(새로 나타날 때만 무작위), 회전 직후는 돈 쪽 가장자리 차로.
  const _lp = new Float64Array(8);
  const laneP = (ag, e, s, lane, l = laneOffset(e, lane, ag.wid, s)) => { _lp[0] = s; sampleEdgeAt(e, _lp, _lp); _lp[6] = _lp[0] - _lp[3] * l; _lp[7] = _lp[1] + _lp[2] * l; };
  // Streamed decks are directional too, but have no graph node (v = -1).
  // 넓은 일방도로 자체가 왼쪽으로 꺾이면 모든 차량을 안쪽 한 차로로 모으지 않는다.
  const wideLeft = (e, n) => e.ow && n.ow && e.w >= 16 && n.w >= 16 && nodes[e.v]?.[3].length === 1 &&
    e.dx1 * n.dx0 + e.dz1 * n.dz0 < .25;
  // 폭이 비슷한 일방도로가 오른쪽으로 굽는 곳은 출구가 하나뿐이다.
  // 차량을 모두 끝 차로로 보내면 옆 차로의 차체를 가로지른다.
  const rightBend = (e, n) => e.ow && (n.ow || n.sep) && e.w >= 10 && n.w >= 10 &&
    (n.ow ? e.w === n.w : Mabs(e.w - n.w) <= 1.5) && !e.ring && !n.ring && nodes[e.v]?.[3].length === 1 &&
    e.dx1 * n.dx0 + e.dz1 * n.dz0 > -.25 && e.dx1 * n.dz0 - e.dz1 * n.dx0 > .45;
  const usesKerbLane = ag => ag.isBus || ag.kind === 'truck' || ag.fz || ag.kind === 'delivery';
  function pickLane(ag, e, keep, from = ag.edge) {
    const n = laneCount(e);
    if (n === 1) return 0;
    // 사이렌을 켜도 폭이 같은 일방통행 본선이 분리도로로 이어지는 순간에 차로를 건너뛰지 않는다.
    if (ag.sr && keep && !ag.turn && from.ow && e.sep && from.w === e.w && from.dx1 * e.dx0 + from.dz1 * e.dz0 > .99 && ag.lane < n) return ag.lane;
    if (ag.pursuit || ag.sr) return 0;
    if (keep && (ag.turn === 1 && wideLeft(from, e) || ag.turn === 2 && rightBend(from, e))) return Mmin(n - 1, ag.lane);
    if (keep && ag.turn) return ag.turn === 2 ? n - 1 : 0;
    if (usesKerbLane(ag)) return n - 1;
    if (keep) return Mmin(n - 1, ag.lane);
    // 지방 고속도로: 1차로는 앞지르기 차로, 고속버스 같은 대형 승합은 오른쪽 차로(도로교통법 시행규칙 제16조 별표 9)
    if (e.kr && !e.c && n > 1) return ag.hw ? n - 1 : 1 + Mfloor(hashSeed(ag.slot * 31 + ag.kind.length, e.krSeed ?? e.id) * (n - 1));
    return Mmin(n - 1, Mfloor(hashSeed(ag.slot * 31 + ag.kind.length, e.krSeed ?? e.id) * n));
  }

  // [BLDG-B] a taxi dropping its hail (gave up, drove past, respawned or retired) releases the citizen it called to its door: the door point is on
  // the carriageway next to the taxi, and a citizen left with that target walked out and stood at the outer lane edge for 10 s (gpu-a 1211)
  const dropHail = ag => { const a = ag.hl?.a; if (a?.st?.tx && !a.ab) { a.st = 0; a.wt = 0; } ag.hl = null; };
  // at = [edge, s]: start there, standing, at the kerb for 3 s (a rank taxi pulling out, regional taxiRanks launch)
  // [BLDG-B] intercity coach start: a due departure (traffic-ext/intercity.js) with an entry edge whose start is out of view and 150 m or
  // more away (IC.entryFor); the coach takes its route direction and destination
  const icStart = (ag, px, pz) => {
    for (const d of icDue || []) {
      const e = IC.entryFor(d.k, px, pz, (x, z) => (x - px) ** 2 + (z - pz) ** 2 >= 22500 && unseen(x, z, px, pz));
      if (!e) continue;
      IC.took(d.k); icDue.splice(icDue.indexOf(d), 1); ag.icK = d.k; ag.icX = d.to[0]; ag.icZ = d.to[1]; ag.icS = IC.entryS ?? 2;
      return e;
    }
    return null;
  };
  const congestion = (ag, e) => e.jw && jamL && !ag.pursuit && !ag.sr ? e.jw * jamL : 0;
  // 이륜차(배달, 시골 오토바이: scooter_125)는 고속도로에 못 들어간다(도로교통법 제63조)
  const noHw = (ag, e) => e.kr && !e.c && (ag.kind === 'delivery' || ag.kind === 'meal' || ag.kind === 'moto' || ag.kind === 'post');
  function spawnAgent(ag, px, pz, salt, ring, tries = 4, at = null) {
    if (ag.isBus) { ag.doorAt = null; ag.waitUntil = 0; ag.servedStop = false; }
    dropHail(ag); ag.run = null; ag.sch = null; ag.ns = null; ag.pT = null; perfN.spawns++;
    _jamF = ag.jrF; ag.jrF = 0;
    // [BLDG-A] V53 evening parcel rounds near Busan and Daegu homes: most box vans and 1 t trucks start on a residential street (zone 'home')
    const hs = vanEve > 0 && !ag.fz && (ag.kind === 'kcar_box' || ag.kind === 'truck') && hashSeed(salt, 11) < 0.9 * vanEve;
    const e = at ? at[0] : ag.off ? null : ag.ic ? icStart(ag, px, pz) : (hs && pickSpawnEdge(px, pz, false, salt, ring, false, 'home')) || pickSpawnEdge(px, pz, ag.isBus, salt, ring, ag.hw, ag.fz);
    if (!e || !tries && noHw(ag, e)) { ag.active = false; ag.edge = null; return writeInstanceMatrix(ag); }
    // A through truck should not start in a two-way alley too narrow for a
    // passing car. Keep home delivery rounds and the rural fallback.
    const single = e.kr && !e.ow && ag.kind==='truck' && !ag.fz && !hs && e.w<ag.wid+PCB.wid+.6;
    if (tries && !at && (tries>2 && single || e.forkFrom != null && e.el >= 0 && edges[e.forkFrom].el === e.el || noHw(ag, e) || tries > 2 && (ag.police || ag.emg) && e.kr && !e.c))
      return spawnAgent(ag, px, pz, salt + 17, ring, tries - 1);
    const m = ag.motion;
    if (ag.isBus) { if (e.kr) { ag.krt = krPick(e, ag); ag.kri = krR[ag.krt]?.seq?.indexOf(e) ?? -1; } busLine(ag, e); }
    // [BLDG-A] V51 container truck trip from where it is placed, the way its road points
    if (ag.fz === 'port') { const k = e.pts.length; FX?.portTrip?.(ag, e.mx, e.mz, e.pts[k - 2] - e.pts[0], e.pts[k - 1] - e.pts[1]); }
    // [BLDG-B] a private car respawning in a rental-car zone (regional.js rentalShare) takes a rental body colour, given back when it
    //   respawns as an own car (rc0: its palette colour)
    if (RENT_K.has(ag.kind) && RX?.rentalShare) { const w = e.kr && hashSeed(salt, 47) < RX.rentalShare(e.mx, e.mz, manifest.origin); if (w || ag.rc0 != null) { if (ag.rc0 == null) ag.rc0 = ag.im.getColorAt(ag.slot, _col).getHex(); ag.im.setColorAt(ag.slot, _col.setHex(w ? RX.RENT_COLS[Mfloor(hashSeed(salt, 53) * RX.RENT_COLS.length)] : ag.rc0)); ag.im.instanceColor.needsUpdate = true; ag.rent = w ? 1 : 0; if (!w) ag.rc0 = null; } }
    ag.edge = e; ag.active = true; ag._u = !e.ys; ag.spawnN = (ag.spawnN || 0) + 1; ag.lane = pickLane(ag, e); ag.rtW = ag.turn = ag.pt = ag.sig = 0; ag.cv = ag.jq = ag.hl = ag.shiftE = ag.rampExit = null; ag.sr = ag.emg && !anyView && hashSeed(salt, 7) < 0.3; ag.lo = NaN; ag.sa = ag.bp = ag.br = 0; ag.pv = ag.py = NaN; ag.swT = ag.stuckT = ag.blockT = ag.respawn = ag.blockRecycle = 0; ag.bx = -1; ag.bt = 1e9;
    if (ag.sr) barNow(ag);
    m[0] = spawnS(e, salt, !ag.isBus && !ag.hw && !ag.fz); m[1] = ag.maxSpeed * 0.6; m[2] = 0; m[3] = 5; m[11] = NaN;
    const jq = _jamSp && !at && (e.el >= 0 || e.jr) && !inBox(e);
    _jamSp = 0; ag.jrG = null;
    if (e.kr && !ag.isBus) { ag.nf = ag.rc = ag.n2e = ag.nx = ag.otE = null; ag.sigT = ag.rw = ag.otT = 0; }
    // Start regional service on approach. A new bus has no previous stop to cool down from.
    if (ag.isBus && e.kr && !at) {
      m[3] = 0;
      if (e.stopS > 0) {
        m[0] = Mmin(m[0], e.stopS - 12);
        m[1] = Mmin(m[1], 6);
      }
    }
    // [BLDG-B] a coach starting on its terminal's stop edge starts short of the stop, so it pulls in and calls
    if (ag.hw && !ag.ic && e.ts > 0) { m[0] = Mmax(0, Mmin(m[0], e.ts - 25 - (ag.slot % 3) * 15)); m[1] = 6; m[3] = 0; }
    // [BLDG-B] an intercity coach comes in at its entry point (IC.entryS m along the entry edge; the edge start before), at speed
    if (ag.ic) { m[0] = Mmin(e.L - 1, Mmax(0, ag.icS ?? 2)); m[1] = ag.maxSpeed * 0.8; }
    // [BLDG-B] a coach placed on a city road starts within the 14 m/s city cap (advanceAgentSpeed), not at 0.6 or 0.8 of its expressway
    // speed (it showed 14.6 m/s on city roads after a respawn; on busy weekdays the cars ahead hid it)
    if (ag.hw && e.c) m[1] = Mmin(m[1], 14);
    if (e.kr && NS?.entrySpeed && (ag.kind === 'garbage' || ag.kind === 'sweeper')) m[1] = NS.entrySpeed(ag.kind, e.c, m[1]);
    if (e.ring) m[1] = Mmin(m[1], ringSpeed(e));
    // 생성 프레임에는 주행 갱신을 건너뛰므로 처음부터 혼잡 구간의 속도를 지킨다.
    const jam = congestion(ag, e);
    if (jam) m[1] = Mmin(m[1], RX.jamSpeed(ag.maxSpeed, jam));
    if (at) { m[0] = at[1]; m[1] = 0; ag.kb = simTime + 3; }
    if (e.rw) RW.spawn(ag, e, m[0]);
    // 신호 교차로 앞에 나타나면 정지선보다 앞에, 정지선 앞에서 설 수 있는 속도로 시작한다(나타나자마자 적신호를 지나치지 않게).
    if (!at && e.el >= 0 && !inBox(e)) { m[0] = Mmin(m[0], Mmax(0, e.L - stopRem(e) - ag.len * 0.5 - 3)); m[1] = Mmin(m[1], Msqrt(6 * Mmax(0, e.L - stopRem(e) - m[0] - 3))); }
    // Queue joins can land on the preceding block. Reject both blocks when
    // there is no room, and let the next try use a different approach.
    const qe = jq && rush.join(ag, e, px, pz);
    if (jq && !qe) {
      ag.jrF = _jamF;
      if (tries) { e.refused = simTime; return spawnAgent(ag, px, pz, salt + 17, ring, tries - 1); }
      ag.active = false; ag.edge = null;
      return writeInstanceMatrix(ag);
    }
    updateAgentPose(ag, 1);
    // Check the final lane offset and stop-line clamp. The ordinary
    // player cone cannot exclude all visible lanes under an aerial camera.
    let blocked = false;
    if (!krN && !at && !ring && !ag.isBus && !ag.hw && !ag.fz) {
      const d = (m[4] - px) ** 2 + (m[6] - pz) ** 2;
      blocked = d < SPAWN_R[0] ** 2 || d > SPAWN_R[1] ** 2 || !anyView && inShot(ag);
    }
    // 다른 차와 겹치는 자리에는 나타나지 않는다.
    if (!blocked) for (const o of agents) if (o !== ag && o.active && o.edge && !(jq && (o.edge === qe && (o.lane !== ag.lane || o.motion[0] - o.len * 0.5 > m[0]) ||
        ((qe !== e && o.edge === e) || (qe === e && o.edge === e.jup)) && e.jup?.el < 0 && e.jup.dx1 * e.dx0 + e.jup.dz1 * e.dz0 > .96 &&
        Mhypot(o.motion[4]-m[4],o.motion[6]-m[6]) > (o.len+ag.len)*.5)) && Mabs(o.motion[4] - m[4]) < 10 && Mabs(o.motion[6] - m[6]) < 10 && (!o.edge.ys && !e.ys || Mabs(o.motion[5] - m[5]) < 3.5)) {
      if (jq && rush.opposite(qe, ag, o)) continue;
      blocked = true; break;
    }
    if (blocked) {
      if (tries && !at) { ag.jrF = _jamF; return spawnAgent(ag, px, pz, salt + 17, ring, tries - 1); }
      ag.active = false; ag.edge = null; ag.jrF=_jamF; writeInstanceMatrix(ag); return false;
    }
    return true;
  }
  // [BLDG-B] a regional rank taxi pulls out: a taxi agent that is idle or out of sight 200 m away starts on the nearest edge running the
  // rank's way (within its half width + 6 m), at the rank head
  let rkPX = 0, rkPZ = 0;
  // [BLDG-B] regional road works (traffic-ext/roadworks.js): kerb-lane closures with cones near construction sites; cars merge in
  let RW = null, rwP = null, rwX = 0, rwZ = 0, FXs = null, fxsP = null; /* FXs: 서울에서 공사장 자리만 읽는 freight(차종 규칙은 안 씀) */
  // [BLDG-B] regional school runs (traffic-ext/school-runs.js): school vans and parents' cars stop at the school gates on weekday mornings
  // and afternoons. launch: a school van (or a car in use) out of sight 200 m away starts at path[0], s and drives the path to the gate
  // [BLDG-B] a start point on an edge is free when no active car on it is within the two half lengths plus 4 m (a run launched on top of a car
  // standing there, e.g. a site mixer queued at the edge start, stayed overlapped until one drove off)
  const freeAt = (e, s, len) => !agents.some(b => b.active && b.edge === e && Mabs(b.motion[0] - s) < (b.len + len) * 0.5 + 4);
  // [BLDG-B] regional terminals: timetable stands for coaches and bays for the boarding queues (traffic-ext/terminals.js)
  let TB = null, tbP = null, IC = null, icP = null, icDue = null;
  let SR = null, srM = null, srP = null, srX = 0, srZ = 0;
  const SR_CARS = new Set(['sedan', 'sedan_l', 'suv', 'suv_mid', 'hatch', 'kcar_box']);
  const srCtx = {
    get scene() { return scene; },
    edgesNear: (x, z, r) => { const out = []; eachNear(edgeBuckets, Mfloor(x / 250), Mfloor(z / 250), id => { const e = edges[id]; if (e && !e.kr === !krN) out.push(e); }, Mceil(r / 250)); return out; },
    ok: e => !e.kr === !krN, get minC() { return krN ? 2 : 1; },
    // 서울 학교: 어린이보호구역 사각형(학교 면 + 18 m)에서 학교 면, 1.5 km 안
    get yards() { return krN ? null : () => szA.filter(q => Mabs(q[0] - srX) < 1500 && Mabs(q[1] - srZ) < 1500).map(q => ({ x: q[0], z: q[1], ux: q[2], uz: q[3], Lx: Mmax(10, 2 * q[4] - 36), D: Mmax(10, 2 * q[5] - 36) })); },
    laneCount, laneOff: (e, l, s) => laneOffset(e, l, 1.9, s),
    at: (e, s, o) => { _lp[0] = s; sampleEdgeAt(e, _lp, _lp); return [_lp[0] - _lp[3] * o, _lp[1] + _lp[2] * o]; },
    unseen: (x, z) => unseen(x, z, srX, srZ),
    // the kerb lane beside and just behind s is clear of other cars (a school run pulls in to the kerb only then)
    kerbFree: (ag, e, s) => { const k = laneCount(e) - 1; return !agents.some(b => b !== ag && b.active && b.edge === e && b.lane === k && b.motion[0] > s - (b.len + ag.len) * 0.5 - 8 && b.motion[0] < s + (b.len + ag.len) * 0.5 + 1); },
    launch: (kind, path, s, run) => {
      const C = agents.filter(a => (kind === 'van' ? a.kind === 'schoolvan' : SR_CARS.has(a.kind) && !a.off) && !a.c0 && a !== ridingAgent && !a.sch && !a.pursuit && (!a.active || (a.motion[4] - srX) ** 2 + (a.motion[6] - srZ) ** 2 > 40000 && canRetire(a, srX, srZ))), ag = C[Mfloor(hashSeed(run.t0 * 7 | 0, C.length) * C.length)];
      if (ag && !freeAt(path[0], s, ag.len)) return null;
      if (!ag || spawnAgent(ag, srX, srZ, 1, null, 0, [path[0], s]) === false) return null;
      ag.motion[1] = 7; ag.kb = 0; ag.sch = run; ag.nf = null;
      return ag;
    },
  };
  // [BLDG-B] regional night services (traffic-ext/night-services.js): garbage trucks on local streets 02:00 to 05:00, sweepers on the
  // arterials 04:30 to 07:00. place: start an agent standing at e, s (out of sight)
  let xh = null, xhP = null;
  let NS = null, nsP = null, nsX = 0, nsZ = 0;
  const nsCtx = {
    edgesNear: (x, z, r) => { const out = []; eachNear(edgeBuckets, Mfloor(x / 250), Mfloor(z / 250), id => { const e = edges[id]; if (e && (krN > 0 ? e.kr : !e.kr)) out.push(e); }, Mceil(r / 250)); return out; },
    ok: e => (krN > 0 ? !!e.kr : !e.kr), get noGarbage() { return !krN; }, /* 서울(지방 도로망 없음): 서울 길에서 쓸기, 제설, 물청소 차만(쓰레기차는 street-traffic) */
    unseen: (x, z) => unseen(x, z, nsX, nsZ), get agents() { return agents; },
    place: (ag, e, s) => { if (!freeAt(e, s, ag.len) || spawnAgent(ag, nsX, nsZ, 1, null, 0, [e, s]) === false) return false; ag.motion[1] = 2; ag.kb = 0; return true; },
  };
  const rwCtx = {
    edgesNear: (x, z, r) => { const out = []; eachNear(edgeBuckets, Mfloor(x / 250), Mfloor(z / 250), id => { const e = edges[id]; if (e && (krN > 0 ? e.kr : !e.kr)) out.push(e); }, Mceil(r / 250)); return out; },
    ok: e => (krN > 0 ? !!e.kr : !e.kr), /* 서울 길도(지방 도로망이 없을 때) */
    out: e => (nodes[e.v]?.[3] || []).map(id => edges[id]).filter(Boolean), laneCount, laneOff: (e, l, s) => laneOffset(e, l, 1.9, s), kerbOff: (e, s) => laneRight(e, s),
    at: (e, s, o) => { _lp[0] = s; sampleEdgeAt(e, _lp, _lp); return [_lp[0] - _lp[3] * o, _lp[1] + _lp[2] * o]; },
    yAt: (e, x, z) => surfY(e, x, z), agentsOn: e => agents.filter(a => a.active && a.edge === e), unseen: (x, z) => unseen(x, z, rwX, rwZ),
    toast: m => onToast?.(m), drive: () => st?.mode === 'drive',
  };
  const rankEdge = (x, z, yaw) => {
    const fx = Msin(yaw), fz = Mcos(yaw);
    let be = null, bs = 0, bd = Infinity;
    eachNear(edgeBuckets, Mfloor(x / 250), Mfloor(z / 250), id => {
      const e = edges[id], P = e.pts; if (e.dead || e.ys || e.c > 4 || e.L < 25) return;
      for (let j = 0; j + 3 < P.length; j += 2) { const p = segProj(x, z, P[j], P[j + 1], P[j + 2], P[j + 3]), L = Msqrt(p[4]) || 1; if ((fx * (P[j + 2] - P[j]) + fz * (P[j + 3] - P[j + 1])) / L > 0.7 && p[3] < bd && p[3] < (e.w / 2 + 6) ** 2) { bd = p[3]; be = e; bs = e.cumLen[j >> 1] + p[0] * L; } }
    });
    return be && [be, bs];
  };
  const launchTaxi = (x, z, yaw) => {
    const [be, bs] = rankEdge(x, z, yaw) || [];
    if (!be || bs > be.L - 8) return false;
    // 승강장에 서 있던 택시가 나가는 것이라 지방 자리 몫으로 쉬는 차(off)도 쓴다: 길이 적은 역(울산역)은 쉬지 않는 택시가 없어 손님이 타도 떠나지 못했다.
    // off인 채로 나간 차는 200 m 밖에서 안 보일 때 다시 쉰다(아래 retire). 저사양 상한 밖(c0) 차는 그대로 쓰지 않는다
    const ag = agents.find(a => a.kind === 'taxi' && !a.c0 && a !== ridingAgent && (!a.active || (a.motion[4] - rkPX) ** 2 + (a.motion[6] - rkPZ) ** 2 > 40000 && canRetire(a, rkPX, rkPZ)));
    return !!ag && spawnAgent(ag, rkPX, rkPZ, 1, null, 0, [be, bs]) !== false;
  };
  // [BLDG-A] an emergency run starts at the kerb of the nearest regional road within 120 m of the base, on an agent of that kind that is idle
  // or out of sight 200 m away, with its lights on (sr) until it next respawns
  const launchEmg = (r, px, pz) => {
    let be = null, bs = 0, bd = 14400;
    eachNear(edgeBuckets, Mfloor(r.x / 250), Mfloor(r.z / 250), id => {
      const e = edges[id], P = e.pts; if (e.dead || e.ys || (krN ? !e.kr : e.kr) || e.c > 4 || e.L < 25) return;
      for (let j = 0; j + 3 < P.length; j += 2) { const p = segProj(r.x, r.z, P[j], P[j + 1], P[j + 2], P[j + 3]), L = Msqrt(p[4]) || 1; if (p[3] < bd) { bd = p[3]; be = e; bs = e.cumLen[j >> 1] + p[0] * L; } }
    });
    if (!be) return 0;
    const ag = agents.find(a => a.kind === r.kind && a !== ridingAgent && !a.sr && (!a.active || (a.motion[4] - px) ** 2 + (a.motion[6] - pz) ** 2 > 40000 && canRetire(a, px, pz)));
    if (!ag) return false;
    // the kerb spot may hold a queue: try 0, +-15, +-30 m along the edge
    if (![0, 15, -15, 30, -30].some(o => spawnAgent(ag, px, pz, 1, null, 0, [be, Mmax(5, Mmin(bs + o, be.L - 10))]) !== false)) return false;
    ag.sr = true; ag.run = r; barNow(ag);
    return true;
  };
  // [BLDG-A] V67 a run's light bar shows from the frame its siren goes on (the signal word was written only at the agent's next update,
  //   so a run dispatched after that write began with a dark frame)
  function barNow(ag) {
    const A = ag.im?.sigA; if (!A || ag.slot == null) return;
    const w = A[ag.slot]; if (!(Mfloor(w) & 24)) { A[ag.slot] = w + (simTime * 3 % 1 < 0.5 ? 8 : 16); ag.im.sigU = 1; }
  }
  const rkCtx = {
    launch: launchTaxi,
    // a taxi coming along the rank's road 25 to 200 m before the tail spot is called to stop there (hail stop, kerb side)
    capture: (x, z, yaw) => {
      const [be, bs] = rankEdge(x, z, yaw) || []; if (!be) return null;
      let ag = agents.find(a => a.kind === 'taxi' && a.active && a.edge === be && !a.hl && a !== ridingAgent && a.motion[0] < bs - 25 && a.motion[0] > bs - 200);
      // none on the way: an idle or out-of-sight taxi starts 120 to 380 m before the spot, on this road or one of the two leading into it
      // (straightest, not the U-turn), at the first such point the player cannot see, and is sent on to this road
      if (!ag) {
        const pre = e => { let pb = null, pd = 0.5; eachNear(edgeBuckets, Mfloor(e.pts[0] / 250), Mfloor(e.pts[1] / 250), id => { const c = edges[id]; if (c.v === e.u && c.u !== e.v && !c.dead && !c.ys && c.L > 15) { const d = c.dx1 * e.dx0 + c.dz1 * e.dz0; if (d > pd) { pd = d; pb = c; } } }); return pb; };
        const ch = [be], p1 = pre(be), p2 = p1 && pre(p1); if (p1) ch.unshift(p1); if (p2) ch.unshift(p2);
        let at = null;
        for (const back of [120, 200, 300, 380]) {
          let k = ch.length - 1, sv = bs - back;
          while (sv < 0 && k > 0) { k--; sv += ch[k].L; }
          if (sv < 0) break;
          _cp[0] = sv; sampleEdgeAt(ch[k], _cp, _cp);
          if (unseen(_cp[0], _cp[1], rkPX, rkPZ)) { at = [k, sv]; break; }
        }
        const fr = at && agents.find(a => a.kind === 'taxi' && !a.off && a !== ridingAgent && (!a.active || (a.motion[4] - rkPX) ** 2 + (a.motion[6] - rkPZ) ** 2 > 40000 && canRetire(a, rkPX, rkPZ)));
        if (fr && spawnAgent(fr, rkPX, rkPZ, 1, null, 0, [ch[at[0]], at[1]]) !== false) {
          ag = fr; ag.kb = 0; ag.motion[1] = 8;
          const e0 = ch[at[0]], e1 = ch[at[0] + 1], e2 = ch[at[0] + 2];
          if (e1) { ag.nf = e0; ag.nx = e1; ag.turn = turnOf(e0, e1); ag.n2 = e2 || null; ag.n2e = e1; }
        }
      }
      if (ag) ag.rkE = be, ag.rkS = bs;
      return ag || null;
    },
    // the called taxi stands at the tail spot: it becomes the rank's parked taxi
    // the hail stop is set once the called taxi is on the rank's road (a stop point behind it would halt it at once)
    stopIfOn: ag => { if (ag.edge === ag.rkE && !ag.hl && ag.motion[0] < ag.rkS - 2) ag.hl = { a: null, s: ag.rkS, t: 0 }; },
    park: ag => { dropHail(ag); ag.active = false; ag.edge = null; ag.motion[2] = 0; writeInstanceMatrix(ag); },
    side: (x, z, yaw) => {
      const fx = Msin(yaw), fz = Mcos(yaw); let bd = 900, sd = 0;
      eachNear(edgeBuckets, Mfloor(x / 250), Mfloor(z / 250), id => {
        const e = edges[id], P = e.pts; if (e.dead || e.ys || e.c > 4) return;
        for (let j = 0; j + 3 < P.length; j += 2) { const p = segProj(x, z, P[j], P[j + 1], P[j + 2], P[j + 3]), L = Msqrt(p[4]) || 1; if (Mabs(fx * (P[j + 2] - P[j]) + fz * (P[j + 3] - P[j + 1])) / L > 0.8 && p[3] < bd) { bd = p[3]; sd = (x - p[1]) * -fz + (z - p[2]) * fx; } }
      });
      return Math.sign(sd);
    },
    unseen: (x, z) => unseen(x, z, rkPX, rkPZ),
    nearCitizen: (x, z, r) => {
      let b = null, bd = r * r; const g = Mceil(r / OB);
      for (let i = -g; i <= g; i++) for (let j = -g; j <= g; j++) for (const o of obAt(obKey(Mfloor(x / OB) + i, Mfloor(z / OB) + j)) || []) {
        const a = o.ref, d = (o.x - x) ** 2 + (o.z - z) ** 2;
        if (o.kind === 4 && a?.isCrowd && !a._rd && !a.ab && !a.st && !(a.wt > 0) && !a.hl && d < bd) { bd = d; b = a; }
      }
      return b;
    },
    setSlot: (i, x, z, yaw, show) => {
      const im = pkIM[9]; if (!im) return;
      if (!show) setM(im, im.pk0 + i, 0, -9999, 0, 0, 0, _zeroScale);
      else { const r = coll?.roadAt?.(x, z, heightAt(x, z) + 1.5); setM(im, im.pk0 + i, x, r > -1e8 ? r : heightAt(x, z), z, 0, yaw); }
      im.instanceMatrix.needsUpdate = true;
    },
  };
  let taxiRk = null;
  // [BLDG-B] pose a rest area actor's parked slot (hidden while away): road height on the road edge, lot asphalt top (+0.1 m) in the lot;
  // its parked entry moves with it (player car collisions)
  const restPose = a => {
    const im = a.im, m = a.pk?.motion; if (!im) return;
    if (!a.show) { setM(im, a.i, 0, -9999, 0, 0, 0, _zeroScale); if (m) m[4] = m[6] = 1e9; }
    else {
      // [BLDG-A] V56 lot-gates actors (a.lg) carry a road flag in a.n (1 on the kerb lane, 0 in the lot)
      const inLot = a.lg ? a.n < 0.5 : a.n >= a.lot.nA - 2, r = inLot ? -1e9 : coll?.roadAt?.(a.x, a.z, heightAt(a.x, a.z) + 1.5), y = r > -1e8 ? r : inLot && a.lot.y !== undefined ? a.lot.y : heightAt(a.x, a.z) + (inLot ? 0.1 : 0);
      setM(im, a.i, a.x, y, a.z, 0, a.yaw);
      if (m) { m[4] = a.x; m[5] = y; m[6] = a.z; m[7] = Msin(a.yaw); m[8] = Mcos(a.yaw); m[9] = a.yaw; }
    }
    im.instanceMatrix.needsUpdate = true;
  };
  // roads: the expressway (class 0) segments around a lot, for its road edge beyond the ramps (rest-stops.js traceEdge)
  const rsCtx = { unseen: (x, z) => unseen(x, z, rsPX, rsPZ), dist: (x, z) => Mhypot(x - rsPX, z - rsPZ), pose: restPose, roads: (x, z, r) => streamer?.roadSegsAround?.(x, z, r, 0) || [] };
  // [BLDG-A] V58 kerb lane polyline through a point (x, z) for traffic heading yaw: the nearest regional edge heading that way (rankEdge),
  //   then straight on (within 45 degrees, not the way back, c <= 5) back `back` m over the edges ending where it starts and on `fwd` m,
  //   the kerb lane (laneOffset of the last lane) every 5 m, upstream first; null without such an edge
  //   [BLDG-A] V61 upstream, where no edge goes straight on (a road starting at a T junction: Busan Seomyeon fuel-stations-osm:1367 traced
  //   only 55 to 85 m, so with the player looking at the forecourt no point of it was out of view or START_FAR away and no car came), the
  //   trace goes on round the corner along the straightest edge turning in (cosine over -0.3, so up to about 107 degrees)
  const kerbLane = (x, z, yaw, back, fwd) => {
    const r = rankEdge(x, z, yaw); if (!r) return null;
    const ok = c => c && !c.dead && !c.ys && c.c <= 5, kl = (e, s) => rwCtx.at(e, s, laneOffset(e, laneCount(e) - 1, 1.9, s));
    const prev = e => { let b = null, bd = 0.7, t = null, td = -0.3; eachNear(edgeBuckets, Mfloor(e.pts[0] / 250), Mfloor(e.pts[1] / 250), id => { const c = edges[id]; if (ok(c) && c.v === e.u && c.u !== e.v && c !== e) { const d = c.dx1 * e.dx0 + c.dz1 * e.dz0; if (d > bd) { bd = d; b = c; } else if (d > td) { td = d; t = c; } } }, 1); return b || t; };
    const next = e => { let b = null, bd = 0.7; for (const id of nodes[e.v]?.[3] || []) { const c = edges[id]; if (ok(c) && c.v !== e.u && c !== e) { const d = e.dx1 * c.dx0 + e.dz1 * c.dz0; if (d > bd) { bd = d; b = c; } } } return b; };
    const B = [], F = [];
    for (let e = r[0], s = r[1], left = back, k = 0; e && left > 0 && k < 20; k++) { for (; s >= 0 && left > 0; s -= 5, left -= 5) B.push(kl(e, s)); const p = prev(e); if (!p) break; e = p; s = p.L + s; }
    for (let e = r[0], s = r[1] + 5, left = fwd, k = 0; e && left > 0 && k < 20; k++) { for (; s <= e.L && left > 0; s += 5, left -= 5) F.push(kl(e, s)); const n = next(e); if (!n) break; s -= e.L; e = n; }
    return [...B.reverse(), ...F];
  };
  // [BLDG-A] V56 lot-gates ctx: cars = the traffic cars (obstacle grid kind 0) within r of a point, as { x, z, yaw, speed, len, wid }
  // stop lines on the way of a lot car (lot-gates.js setStops): P [[s, x, z, yaw]] about 2 m apart on the road. A light's links inside the
  // junction have none of their own (inBox, and one line per light in a row), as for the other cars
  const stopLines = P => {
    const out = [], seen = new Set(), c = [0, 0, 0, 0, 0, 0];
    const line = (e, s, L, ax) => {
      if (!L || s < 0) return;
      c[0] = s; sampleEdgeAt(e, c, c); let b = null, bl = e.w * 0.5 + 1;
      for (const q of P) { const dx = q[1] - c[0], dz = q[2] - c[1], al = dx * c[2] + dz * c[3], lat = Mabs(dx * c[3] - dz * c[2]); if (Mabs(al) <= 1.5 && lat < bl && Msin(q[3]) * c[2] + Mcos(q[3]) * c[3] > 0.8) { bl = lat; b = q[0] - al; } }
      if (b != null) out.push([b, L, ax]);
    };
    for (let i = 0; i < P.length; i += 100) eachNear(edgeBuckets, Mfloor(P[i][1] / 250), Mfloor(P[i][2] / 250), id => {
      if (seen.has(id)) return; seen.add(id);
      const e = edges[id]; if (!e || e.dead || e.ys) return;
      if (e.el >= 0 && !inBox(e)) line(e, e.L - stopRem(e), lights[e.el], e.ea);
      if (e.ms) for (const q of e.ms) line(e, q[0] - 3.7, lights[q[1]], q[2]);
    });
    out.sort((a, b) => a[0] - b[0]);
    return out.filter((q, i) => !out.slice(0, i).some(r => r[1] === q[1] && q[0] - r[0] < Mmax(26, q[1][7] + 10)));
  };
  const lgCtx = { kerbLane, stopLines, redCap: (sp, d, L, ax, v) => redCap(sp, d, L, ax, v), unseen: (x, z) => unseen(x, z, lgPX, lgPZ), dist: (x, z) => Mhypot(x - lgPX, z - lgPZ), pose: restPose, cars: (x, z, r) => {
    const out = [], g = Mceil(r / OB);
    for (let i = -g; i <= g; i++) for (let j = -g; j <= g; j++) for (const o of obAt(obKey(Mfloor(x / OB) + i, Mfloor(z / OB) + j)) || []) {
      if (o.kind || (o.x - x) ** 2 + (o.z - z) ** 2 > r * r) continue;
      const m = o.ref.motion; out.push({ x: m[4], z: m[6], yaw: Matan2(m[7], m[8]), speed: m[1], len: o.ref.len, wid: o.ref.wid });
    }
    return out;
  } };

  // [BLDG-A] rural motorbikes (fz 'rural', public/traffic-ext/freight.js) keep to village roads (c4) like coaches keep to c0: other roads only when no c4 road goes on
  // [BLDG-B] the estimated route a regional bus runs: of the routes through edge e (e.nbs), the one with fewest buses (ties by bus slot).
  // A bus took e.rt, the first route planned through the edge, at spawn and whenever it was off its route, so the first routes drew
  // every bus and a later route sharing their streets ran none (Ulsan 시청앞, route 9: no bus in 6 min; tests/korea-bus-shelters.mjs).
  // bus line number and name of its route (V36: N / 심야 on a night line during night service)
  function busLine(ag, e) { const r = e.kr ? krR[ag.krt] : ag.l0, nl = e.kr && nbOn && krNR?.has(ag.krt) ? RX.nightLine(r) : r; ag.lineNo = nl?.no || ''; ag.lineName = nl?.name || ''; ag.headwayMin = e.kr && !nbOn && RX?.busHeadway ? RX.busHeadway(r?.headwayMin || 0, rushH, RX.weekdayNow?.(), plK**.5) : r?.headwayMin || 0;
    // [BLDG-A] V38 player-facing label (regional: no estimate words; Seoul: none, so the shown label is lineNo / lineName, which street-traffic may renumber)
    const sh = e.kr && RX?.routeShow ? (nl !== r ? RX.nightShow(r) : RX.routeShow(r)) : null; ag.showNo = sh?.no; ag.showName = sh?.name;
  }
  const shNo = ag => ag.showNo ?? ag.lineNo, shName = ag => ag.showName ?? ag.lineName;
  // route on edge e with the bus's shown number and name (after a re-plan the same line is a new object at another index), else null
  function krSame(e, ag) {
    if (!e.nbs || !RX?.routeShow) return null;
    const no = shNo(ag), nm = shName(ag);
    for (const k of Object.keys(e.nbs)) { const r = krR[+k], s = r && RX.routeShow(r); if (s && s.no === no && s.name === nm) return +k; }
    for (const k of Object.keys(e.nbs)) { const r = krR[+k], s = r && RX.routeShow(r); if (s && s.name === nm) return +k; }
    return null;
  }
  // A stop-only re-plan can retain the boarded sequence. After a graph rebuild the old
  // edge objects are retired, so resolve the route only after moving to the new road.
  function rebindBus(a) {
    const k = krSame(a.edge, a);
    a.krt = k ?? krPick(a.edge, a);
    const route = krR[a.krt];
    a.kri = route?.seq?.indexOf(a.edge) ?? -1;
    if (a !== ridingAgent || !a.kro) return;
    if (a.kri >= 0 && (k != null || a.kro.seq?.[0]?.dead)) a.kro = route;
    else a.kri = a.kro.seq?.indexOf(a.edge) ?? -1;
  }
  function krPick(e, ag) {
    // [BLDG-A] V36: on night service only the night lines of this edge (it starts on one, see pickSpawnEdge)
    let ks = e.nbs ? Object.keys(e.nbs) : [];
    if (nbOn && ks.some(k => krNR.has(+k))) ks = ks.filter(k => krNR.has(+k));
    if (ks.length < 2) return ks.length ? +ks[0] : e.rt;
    let best = e.rt, bn = Infinity;
    for (let i = 0; i < ks.length; i++) {
      const k = +ks[(i + ag.slot) % ks.length];
      let n = 0; for (const a of agents) if (a !== ag && a.isBus && a.active && a.edge?.kr && a.krt === k) n++;
      if (n < bn) { bn = n; best = k; }
    }
    return best;
  }
  function chooseNextEdge(ag, cur, ok) {
    if (ag.sch) { const nx = SR.next(ag, cur); if (nx && (!ok || ok(nx))) return nx; }
    if (ag.ns && NS) { const nx = NS.next(ag, cur, (nodes[cur.v]?.[3] || []).map(id => edges[id])); if (nx && (!ok || ok(nx))) return nx; }
    // [BLDG-B] regional bus: next edge of its estimated route (planRegionalBuses e.nbs), so it calls at the route's stops in order
    if (ag.hw && !ag.ic && cur.hn && !cur.hn.dead && (!ok || ok(cur.hn))) return cur.hn;
    // the ridden bus on the route it boarded (kept through a re-plan, see regionalBuses), back on the planned routes once one with its label covers cur
    if (ag.isBus && ag.kro && ag === ridingAgent) {
      const k = krSame(cur, ag);
      if (k != null && krR[k] !== ag.kro && krR[k].seq?.includes(cur)) { ag.kro = krR[k]; ag.krt = k; ag.kri = -1; }
      const R = ag.kro.seq;
      if (R) {
        let i = R[ag.kri] === cur ? ag.kri : R.indexOf(cur, Mmax(0, ag.kri ?? 0));
        if (i < 0) i = R.indexOf(cur);
        if (i >= 0) {
          if (cur === ag.edge) ag.kri = i;
          const nx = i + 1 < R.length ? R[i + 1] : R[ag.kro.loop | 0];
          if (nx && !nx.dead && (!ok || ok(nx))) return nx;
        }
      }
    }
    if (ag.isBus && cur.nbs) {
      if (!(ag.krt in cur.nbs)) { ag.krt = krSame(cur, ag) ?? krPick(cur, ag); ag.kri = -1; }
      // the route's own order (planRegionalBuses seq): the next place of cur in it from where the bus is (ag.kri, its current edge),
      // then the edge after it; after the last edge the route goes on at its loop start
      const R = krR[ag.krt]?.seq;
      if (R) {
        let i = R[ag.kri] === cur ? ag.kri : R.indexOf(cur, Mmax(0, ag.kri ?? 0));
        if (i < 0) i = R.indexOf(cur);
        if (i >= 0) {
          if (cur === ag.edge) ag.kri = i;
          const nx = i + 1 < R.length ? R[i + 1] : R[krR[ag.krt].loop | 0];
          if (nx && !nx.dead && (!ok || ok(nx))) return nx;
        }
      }
      const nx = cur.nbs[ag.krt]; if (nx && !nx.dead && (!ok || ok(nx))) return nx;
    }
    const m = ag.motion, n = cur.pts.length, ex = cur.pts[n - 2], ez = cur.pts[n - 1], ey = cur.ys ? cur.ys[cur.ys.length - 1] : m[5];
    let best = null, bs = -Infinity;
    const tryC = (c, maxD, minDot, cy, maxDy) => {
      if (c === cur || (ag.isBus && !c.b) || c.cf && !cur.cf && !ag.isBus) return;
      // At a ramp end the nearby grid covers 750 m across. Sample the road
      // surface only for a link that could actually win the 15 m handoff.
      const dx = c.pts[0] - ex, dz = c.pts[1] - ez;
      if (Mabs(dx) >= maxD || Mabs(dz) >= maxD) return;
      const dot = cur.dx1 * c.dx0 + cur.dz1 * c.dz0;
      if (!(dot > minDot)) return;
      const d = Mhypot(dx, dz), sc = dot - d * 0.08;
      if (!(d < maxD && sc > bs)) return;
      if (cy === null) cy = surfY(c, c.pts[0], c.pts[1], ey, c.dx0, c.dz0);
      if (Mabs(cy - ey) <= maxDy) { bs = sc; best = c; }
    };
    if (cur.dead) { eachNear(edgeBuckets, Mfloor(ex / 250), Mfloor(ez / 250), id => tryC(edges[id], 9, -1.01, ey, 9)); return best; }
    if (cur.ys || (vEdges.length && !ag._u && m[5] > heightAt(ex, ez) + 1.8)) {
      for (const c of vEdges) tryC(c, 8, cur.ys ? 0.2 : 0.55, c.ys[0], 1.6);
      if (best || cur.ys) {
        if (!best) eachNear(edgeBuckets, Mfloor(ex / 250), Mfloor(ez / 250), id => tryC(edges[id], 15, 0.35, null, 2.2));
        return best;
      }
    }
    const nd = nodes[cur.v];
    if (!nd?.[3].length) return null;
    // The grade at the junction can differ from the car's current level
    // up to 150 m uphill. Do not reject the through road for this slope.
    const deck = vEdges.length && !ag._u && !cur.kr && (cur.ow || cur.sep)
      ? streamer?.deckHeightAt?.(ex, ez, m[5], 2.8, cur.dx1, cur.dz1, 0) : -Infinity;
    const level = deck > -1e8 ? deck : m[5];
    // [BLDG-A] V51 container truck trip (traffic-ext/freight.js portTrip: terminal to an expressway IC and back), null until loaded
    const pT = ag.fz === 'port' ? FX?.portTrip?.(ag, ex, ez) : null;
    // [BLDG-A] V64 car-free exits do not count: a car at a node whose other exits are all car-free turns back as at a dead end
    let nOpen = nd[3].length;
    if (!ag.isBus && !cur.cf) for (const eid of nd[3]) if (edges[eid].cf) nOpen--;
    // A port container truck must never leave the regional freight network.
    // Prefer a forward c0..2 edge, but permit the reverse edge at a dead end
    // instead of accepting an alley merely because it is the only forward arm.
    const portMax = ag.fz === 'port' ? (pT ? 2 : 0) : -1;
    const portForward = portMax >= 0 && nd[3].some(eid => {
      const e = edges[eid];
      return e.v !== cur.u && e.kr && e.c <= portMax && !(ok && !ok(e)) && !e.cf;
    });
    for (const eid of nd[3]) {
      const c = edges[eid];
      if (portMax >= 0 && (!c.kr || c.c > portMax) ||
          c.v === cur.u && nOpen > 1 && !ag.pursuit && (portMax < 0 || portForward) ||
          ok && !ok(c) || c.cf && !cur.cf && !ag.isBus || nOpen > 1 && noHw(ag, c)) continue;
      // Following the tangent indefinitely can trap a vehicle inside a ring.
      let sc = (cur.ring ? 0 : cur.dx1*c.dx0 + cur.dz1*c.dz0) + (ag.isBus ? (c.b ? 1.8 : -1.5) : ag.hw ? (c.c ? -2 : 2) : ag.fz === 'rural' ? (c.c >= 4 ? 2 : -2) : c.c <= 3 ? 0.35 : 0) + (hashSeed(c.krSeed ?? c.id, ag.slot + Mfloor(simTime)) - 0.5) * 0.55;
      // Avoid turning straight back into the other half of the same residential cul-de-sac.
      // A genuine delivery, bus stop or pursuit may still call there.
      if (cur.kr && c.c>=3 && nOpen>1 && nodes[cur.u][3].length===1 && !ag.isBus && !ag.pursuit && !ag.sr && !ag.fz &&
          !nodes[c.v]?.[3].some(id=>edges[id].v!==c.u && !edges[id].dead && !edges[id].cf)) sc -= 2;
      // [BLDG-B] intercity coach: the edge heading most towards its destination city
      if (ag.ic) { const k = c.pts.length, hx = c.pts[k - 2] - c.pts[0], hz = c.pts[k - 1] - c.pts[1], tx = ag.icX - c.pts[0], tz = ag.icZ - c.pts[1]; sc += 1.5 * (hx * tx + hz * tz) / ((Mhypot(hx, hz) || 1) * (Mhypot(tx, tz) || 1)); }
      // Prefer local delivery streets at junctions, but keep the only exit usable.
      if (ag.fz === 'meal' && c.kr) {
        if (c.c < 2 || c.c > 4) sc -= 3;
        else if (FX?.mealRoad?.(c.mx, c.mz)) sc += 0.6;
      }
      // [BLDG-A] V53 evening parcel rounds: a box van or 1 t truck near Busan and Daegu homes leans to the residential streets
      if (vanEve > 0 && (ag.kind === 'kcar_box' || ag.kind === 'truck') && c.kr) { if (c.c >= 3 && FX?.nearHome?.(c.mx, c.mz, 150)) sc += 2 * vanEve; else if (c.c <= 2 && cur.kr && cur.c >= 3 && FX?.nearHome?.(cur.mx, cur.mz, 150)) sc -= vanEve; }
      // [BLDG-A] V51 container truck: keeps to regional c 0..2 roads and takes the edge heading most towards its trip target
      if (ag.fz === 'port') {
        sc += c.kr && c.c <= (pT ? 2 : 0) ? 1 : -4; /* 항만 밖은 고속도로 화물(freight.js haulOn) */
        if (pT) { const k = c.pts.length, hx = c.pts[k - 2] - c.pts[0], hz = c.pts[k - 1] - c.pts[1], tx = pT[0] - c.pts[0], tz = pT[1] - c.pts[1]; sc += 1.5 * (hx * tx + hz * tz) / ((Mhypot(hx, hz) || 1) * (Mhypot(tx, tz) || 1)); }
      }
      if (ag.pursuit) {
        // 추격 순찰차: 플레이어 쪽으로 향하는 길을 고른다(유턴 허용).
        const k = c.pts.length, ox = pursueX - c.pts[0], oz = pursueZ - c.pts[1], od = Mhypot(ox, oz) || 1;
        sc += 2.6 * ((c.pts[k - 2] - c.pts[0]) * ox + (c.pts[k - 1] - c.pts[1]) * oz) / ((c.L || 1) * od) - (c.v === cur.u ? 0.6 : 0);
      } else if (graph.tb?.has(cur.id * 1048576 + c.id)) sc -= 6; // OSM 회전 금지(public/carjack/street-traffic.js가 채움)
      if (!ag._u && streamer?.deckHeightAt && Mabs(surfY(c, c.pts[0] + c.dx0 * 6, c.pts[1] + c.dz0 * 6, Infinity, c.dx0, c.dz0) - level) > 2.8) sc -= 10;
      if (sc > bs) { bs = sc; best = c; }
    }
    return best;
  }

  // [BLDG-B] heads are re-placed when chunks commit or when regional road names arrive (korea-stream nameRev): a regional plate placed
  // before its vector tile loaded stayed hidden for good (gpu-a shots-1213-x)
  const lightTag = () => (streamer?.committedCount ?? 0) + (streamer?.korea?.nameRev ?? 0) * 1e9;
  function refreshNearbyLights(px, pz, budget = 8) {
    HD?.update(px, pz, perfN.graph);
    ensureRoadTiles(px, pz);
    ensureIx(px, pz);
    activeHeadCount = 0;
    const R2 = 422500, commitTag = lightTag();
    _nearLights.length = 0;
    for (let i = 0; i < lights.length; i++) {
      const L = lights[i], d2 = (L[0] - px) ** 2 + (L[1] - pz) ** 2;
      if (d2 <= R2 && !(L.dup >= 0)) _nearLights.push([d2, L]);
    }
    _nearLights.sort((a, b) => a[0] - b[0]);

    // Build local road segment spatial grid once per refresh for 0-intrusion shoulder snapping
    let localGrid = null;
    const localSegs = streamer?.roadSegsAround?.(px, pz, 680, 4);
    if (localSegs?.length) {
      localGrid = new Map();
      for (let i = 0; i < localSegs.length; i++) {
        const s = localSegs[i];
        const gx0 = Mfloor((Mmin(s.ax, s.bx) - 24) / 80), gx1 = Mfloor((Mmax(s.ax, s.bx) + 24) / 80);
        const gz0 = Mfloor((Mmin(s.az, s.bz) - 24) / 80), gz1 = Mfloor((Mmax(s.az, s.bz) + 24) / 80);
        for (let gx = gx0; gx <= gx1; gx++) for (let gz = gz0; gz <= gz1; gz++) {
          const k = cellKey(gx, gz); let a = localGrid.get(k); if (!a) localGrid.set(k, a = []); a.push(s);
        }
      }
    }
    const clearPole = (mx, mz) => {
      if (coverAt?.(mx, mz) === 3) return false;
      if (graph.clearRoad && !graph.clearRoad(mx, mz)) return false;
      if (localGrid) {
        const segs = localGrid.get(cellKey(Mfloor(mx / 80), Mfloor(mz / 80)));
        if (segs) for (let i = 0; i < segs.length; i++) {
          const s = segs[i];
          if (segProj(mx, mz, s.ax, s.az, s.bx, s.bz)[3] < (s.w * 0.5 + 1.05) ** 2) return false;
        }
      }
      if (coll?.push) { _probe.x = mx; _probe.z = mz; if (coll.push(_probe, 0.55)) return false; }
      return true;
    };

    for (let i = 0; i < _nearLights.length && activeHeadCount < MAX_HEADS; i++) {
      const L = _nearLights[i][1];
      // 한 번에 몇 곳만 다시 배치하고 나머지는 다음 갱신(0.25초 뒤)으로 미뤄 프레임 끊김을 막는다.
      if ((!L[5] || L[8] !== commitTag) && budget-- > 0) {
        L[5] = placeIntersectionHeads(L[0], L[1], Matan2(L[2], L[3]), L[7] || 12, (L[6] & SIGNAL_FLAG.MAJOR_4WAY) !== 0, clearPole, L[5] || []);
        L[8] = commitTag;
      }
      const hs = L.hd?.(L[5], clearPole) || L[5];
      if (!hs?.length) continue;
      for (let hi = 0; hi < hs.length && activeHeadCount < MAX_HEADS; hi++) {
        const [ax, mx, mz, yaw] = hs[hi], gh = heightAt(mx, mz);
        const my = signalFooting(mx, mz, gh, coll?.sidewalkAt?.(mx, mz), surfaceAt);
        const h = activeHeadCount++;
        headL[h] = L; headA[h] = ax;
        // [BLDG-B] outside Seoul (no Seoul chunk here) the plate shows the OSM name of the crossing way (korea-stream roadNamesAt) or
        // nothing: the fallback below picks the nearest of the 64 Seoul arterials at any distance, and its fixed cell can hold a name
        // drawn earlier in Seoul (gpu-a 1213-t: Daegu Beomeo showed 남부순환로, Gwangju Sangmu 관악로28길)
        const reg = !manifest.chunks?.[`${Mfloor(mx / CHUNK_SIZE)},${Mfloor(mz / CHUNK_SIZE)}`];
        //   With no named road across the arm, the road ahead (road-names.js pickRoadAhead, a forward-direction plate)
        const kR = reg ? streamer?.korea?.roadNamesAt?.(mx, mz) || null : null;
        const rn = reg ? pickRoadName(kR, mx, mz, yaw) || pickRoadAhead(kR, mx, mz, yaw) : roadNames ? pickRoadName(rnAt(mx, mz), mx, mz, yaw) : null;
        let hide = false;
        if (rn) {
          const nums = !reg && rnAt(mx, mz).numbers ? signNumbers(rn) : null;
          rnHead[h] = { ko: rn.ko, en: rn.en, nums, key: rn.ko + (nums ? '|' + nums.join('|') : '') };
          headSign[h] = 255; if (reg) rnReg = true;
        } else if (reg) {
          rnHead[h] = null; headSign[h] = 255; hide = true;
        } else {
          rnHead[h] = null;
          const si = pickRoadSignIdx(mx, mz, yaw, roadSigns);
          headSign[h] = si; signCells[h * 2] = si & 3; signCells[h * 2 + 1] = si >> 2;
        }
        const p4 = h * 4; headPose[p4] = mx; headPose[p4 + 1] = my; headPose[p4 + 2] = mz; headPose[p4 + 3] = yaw;
        setM(poleMesh, h, mx, my, mz, 0, yaw);
        headHide[h] = hide ? 1 : 0;
        signMesh.setMatrixAt(h, hide ? _plM.makeScale(0, 0, 0) : _m4);
        if (glbSignalReady) lampMesh.setMatrixAt(h, _m4);
        else for (let b = 0, cY = Mcos(yaw), sY = Msin(yaw); b < 3; b++) { const lx = 1.95 + b * 0.4; setM(lampMesh, h * 3 + b, mx + lx * cY - 0.16 * sY, my + 5.45, mz - lx * sY - 0.16 * cY, 0, yaw); }
      }
    }
    lastLightCommit = budget < 0 ? -3 : commitTag;
    plateN = 0;
    if (ixGrid) for (let h = 0, last = null; h < activeHeadCount && plateN < 48; h++) {
      const L = headL[h];
      if (L === last) continue;
      last = L;
      const r = ixAt(L[0], L[1]);
      if (!r) continue;
      const i = activeHeadCount + plateN++, p4 = h * 4;
      rnHead[i] = { ko: r[0], en: r[1], nums: false, key: 'X|' + r[0] };
      setM(poleMesh, h, headPose[p4], headPose[p4 + 1], headPose[p4 + 2], 0, headPose[p4 + 3]);
      signMesh.setMatrixAt(i, _plM.multiplyMatrices(_m4, _plT));
    }
    if (roadNames || plateN || rnReg) { assignRoadCells(); if (rnMore) lastLightCommit = -3; }
    poleMesh.count = activeHeadCount; signMesh.count = activeHeadCount + plateN; lampMesh.count = glbSignalReady ? activeHeadCount : activeHeadCount * 3;
    poleMesh.instanceMatrix.needsUpdate = lampMesh.instanceMatrix.needsUpdate = signMesh.instanceMatrix.needsUpdate = signCellAttr.needsUpdate = true;
  }

  function updateLightColors() {
    if (!activeHeadCount) return;
    const nt = uNight.value;
    lastLightNight = nt;
    for (let i = 0; i < activeHeadCount; i++) {
      const ph = signalPhaseState(headL[i], simTime, headA[i], _sigOut), r = nightFlash && headL[i].fl ? simTime % 1 < 0.5 ? ph.veh ? 1 : 0.5 : 2 : ph.veh; // 점멸: 0.5초 켜짐(황 또는 적), 0.5초 꺼짐(2)
      if (glbSignalReady) lampMesh.setColorAt(i, _sigCol.setRGB(r, ph.ped, nt));
      else {
        const c = r > 1.5 ? -1 : r < 0.45 ? 0 : r < 0.65 ? 1 : 2;
        for (let b = 0; b < 3; b++) lampMesh.setColorAt(i * 3 + b, _bulbs[c === 2 - b ? b + 1 : 0]);
      }
    }
    lampMesh.instanceColor.needsUpdate = true;
  }

  function writeInstanceMatrix(ag) {
    const im = ag.im, m = ag.motion;
    if (!ag.active) { m[12] = m[13] = NaN; return setM(im, ag.slot, 0, -9999, 0, 0, 0, _zeroScale); }
    const p = m[10] + ag.bp;
    if (p === m[12] && m[9] === m[13] && ag.br === ag._br) { const o = ag.slot * 16 + 12, a = im.instanceMatrix.array; a[o] = m[4]; a[o + 1] = m[5]; a[o + 2] = m[6]; return; }
    m[12] = p; m[13] = m[9]; ag._br = ag.br; setM(im, ag.slot, m[4], m[5], m[6], p, m[9], _scale, ag.br);
  }

  function initSpawn(px, pz) {
    refreshViaducts(px, pz, 1);
    anyView = true;
    // A full teleport respawns every slot. Only this visit's accepted
    // positions should reserve space, not the outgoing traffic snapshot.
    if (!krN) for (const a of agents) a.active = false;
    for (let i = 0; i < agents.length; i++) spawnAgent(agents[i], px, pz, i + 1);
    anyView = false; tpFresh = 2;
    for (const im of meshList) im.instanceMatrix.needsUpdate = true;
    lastLightPx = px; lastLightPz = pz;
    refreshNearbyLights(px, pz, 24); updateLightColors();
  }

  function nearestBus(pos, maxDist = 200) {
    let best = null, bd = maxDist;
    for (const ag of agents) if (ag.active && ag.isBus) {
      const d = Mhypot(ag.motion[4] - pos.x, ag.motion[6] - pos.z);
      const held = ag.waitUntil > simTime && ag.motion[2] > 0 && d < WAVE_RADIUS && d < maxDist;
      if (held || d < bd) { bd = d; best = { agent: ag, dist: d, lineNo: ag.lineNo, lineName: ag.lineName, showNo: shNo(ag), showName: shName(ag), headwayMin: ag.headwayMin }; }
      if (held) break;
    }
    if (best && !ridingAgent && canWaveToBus(st, best.agent, simTime)) {
      // The phone card can still be open when a vehicle departs or is recycled.
      const bus = best.agent, at = bus.doorAt;
      best.wave = () => {
        if (ridingAgent || bus.doorAt !== at || !waveToBus(st, bus, simTime)) {
          onToast?.('지금은 손을 들 수 없어요. 버스 위치를 다시 확인하세요.');
          return;
        }
        globalThis.__game?.avatar?.wave?.();
        onToast?.(fmt('🚌 {no}번 기사님이 기다려요. 가까이 가서 탑승하세요.', { no: shNo(bus) }));
      };
    }
    return best;
  }

  const T = TM.toast || {};
  function toggleBusRide(forceOff = false) {
    if (!st) return false;
    if (ridingAgent) {
      const ag = ridingAgent, m = ag.motion; ridingAgent = null; ag.kro = null;
      const gx = m[4] - m[8] * 2.5, gz = m[6] + m[7] * 2.5;
      st.pos.set(gx, ag.edge?.ys ? m[5] : surfY(ag.edge, gx, gz, m[5], m[7], m[8]), gz); st.vy = 0; st.onGround = true;
      if (!forceOff) frameBusExit(st, ag, globalThis.__game?.busStops?.stops);
      onRideChange?.(false); if (!forceOff) onToast?.(fmt(T.alight, { no: shNo(ag) }));
      return false;
    }
    if (forceOff || st.mode !== 'walk') return false;
    const hit = nearestBus(st.pos, 600);
    if (!hit || hit.dist >= BOARD_RADIUS) {
      if (hit?.wave) hit.wave();
      else onToast?.(hit ? fmt(T.near, { no: hit.showNo, name: hit.showName, dist: Mround(hit.dist), hw: hit.headwayMin }) : T.none);
      return false;
    }
    ridingAgent = hit.agent;
    busTrip = { bus:ridingAgent, spawn:ridingAgent.spawnN, stops:0 };
    if (ridingAgent.waitUntil) ridingAgent.waitUntil = -1;
    ridingAgent.kro = ridingAgent.edge?.kr ? krR[ridingAgent.krt] || null : null; onRideChange?.(true); onToast?.(fmt(T.board, { no: shNo(ridingAgent), name: shName(ridingAgent) }));
    return true;
  }



  // 앞을 막는 것들(다른 차, 보행자, 플레이어, 플레이어 차)을 10m 격자에 넣고, 차마다 진행 방향 부채꼴 안만 본다.
  // 장애물 격자 키는 Smi(작은 정수) 범위로 접는다: i * 100003 + j는 서울 밖에서 2^30을 넘어 조회마다 숫자 상자를 만들었다.
  // 327 km마다 같은 칸이 되지만, 쓰는 곳마다 실제 거리로 다시 거르므로 결과는 같다.
  // 공사로 막은 길가 차로(합류 구간 30 m 앞부터 끝 10 m 뒤까지)에는 차를 대지 않는다. 택배 트럭이 라바콘 안 굴착기 자리에 섰다(대구).
  const inWorks = (e, s) => { const z = e.rw?.z; if (!z) return false; const S = e.rw.o + s; return S > z.s0 - 30 && S < z.s3 + 10; };
  const RL = { rl: 1 }, RS = { rl: 2 }, RS_STOP = 1.5, RS_GO = 10, OB = 10, obGrid = new Map(), obPool = [], obKey = (i, j) => ((i & 0x7fff) << 15) | (j & 0x7fff);
  // 빈 칸이 대부분이라 차마다 앞 칸 9 ~ 49개를 Map에서 찾는 값이 컸다: 칸 키 해시 비트표(OBH)로 빈 칸은 Map을 보지 않는다(답은 같다). 쓴 칸만 지운다
  const OBH = new Uint8Array(65536), obH = k => (k ^ (k >>> 13)) & 65535, obUsed = [], obAt = k => OBH[obH(k)] ? obGrid.get(k) : undefined;
  let obN = 0, pursueX = 0, pursueZ = 0;
  function addOb(x, y, z, r, kind, ref, vx = 0, vz = 0) {
    const o = obPool[obN] ||= { x: 0, y: 0, z: 0, r: 0, kind: 0, ref: null, vx: 0, vz: 0 };
    obN++; o.x = x; o.y = y; o.z = z; o.r = r; o.kind = kind; o.ref = ref; o.vx = vx; o.vz = vz;
    const k = obKey(Mfloor(x / OB), Mfloor(z / OB));
    let a = obGrid.get(k); if (!a) obGrid.set(k, a = []); if (!a.length) { obUsed.push(a); OBH[obH(k)] = 1; } a.push(o);
  }
  // kind: 0 AI 차, 1 차도 위 보행자, 2 걷는 플레이어, 3 플레이어 차, 4 인도 위 보행자(차를 막지 않는다)
  // 같은 쪽으로 가는 플레이어 차보다 이 차가 앞서 있으면(합류,나란히 달리다 앞선 차) 플레이어 차 때문에 서지 않는다(서로 기다리는 교착 방지).
  const aheadOfPlayer = (x, z, tx, tz) => { const c = st?.car; if (!c) return false; const fx = -Msin(c.yaw), fz = -Mcos(c.yaw); return fx * tx + fz * tz > 0.3 && (x - c.pos.x) * fx + (z - c.pos.z) * fz > 0; };
  function aheadLimit(ag, sp) {
    const m = ag.motion, x = m[4], z = m[6], y = m[5], tx = m[7], tz = m[8], hw = ag.edge?.kr && !ag.edge.c, look = Mmin(hw ? 60 : 42, 7 + m[1] * (hw ? 1.6 : 2.2) + ag.len * 0.5); /* 고속도로는 HW_GAP_K 간격만큼 멀리. 도심도 3 m/s²로 앞차 속도까지 줄일 거리만큼 본다 */
    // A slowing right turn still needs to see traffic coming from the side.
    // Keep the full search radius through the 25 m merge check below.
    const mergingRight = ag.turn === 2 && ag.edge?.ow && ag.edge.el < 0 && ag.nx?.sep && ag.edge.L - m[0] < 25;
    const cx = Mfloor((x + tx * look * 0.5) / OB), cz = Mfloor((z + tz * look * 0.5) / OB), rr = look > 34 || mergingRight ? 3 : look > 14 ? 2 : 1;
    let who = -1, whoV = 0;
    for (let gx = cx - rr; gx <= cx + rr; gx++) for (let gz = cz - rr; gz <= cz + rr; gz++) {
      const arr = obAt(obKey(gx, gz));
      if (!arr) continue;
      for (let i = 0; i < arr.length; i++) {
        const o = arr[i];
        if (o.ref === ag || o.kind > 3 || Mabs(o.y - y) > 3.5 || o.ref === RS && (ag.rlT > simTime || ag.sr)) continue;
        const dx = o.x - x, dz = o.z - z;
        let along = dx * tx + dz * tz;
        const lat = Mabs(dx * tz - dz * tx);
        // A bend or an unfinished lane change can hide a lead car outside
        // the forward cone. Keep the queue ordered along the shared lane.
        if (jamK && !o.kind && !ag.cv?.[7] && (ag.edge.ju && ag.edge.el < 0 && ag.nx === o.ref.edge && !ag.turn && ag.lane === o.ref.lane ||
            ag.edge === o.ref.edge && (ag.lane === o.ref.lane ? o.ref.motion[0] > m[0] :
              ag.edge.jc && ag.nx && ag.nx === o.ref.nx &&
              (o.ref.bx === ag.edge.el ? o.ref.motion[0] > m[0] || o.ref.motion[0] === m[0] && o.ref.lane < ag.lane :
                !ag.turn && !o.ref.turn && ag.bx !== ag.edge.el &&
                ag.edge.L - o.ref.motion[0] < stopRem(ag.edge) + o.ref.len*.5 + 1 &&
                (ag.edge.zip == null ? ag.lane>o.ref.lane : ag.edge.zip===ag.lane)) &&
              pickLane(ag,ag.nx,1) === pickLane(o.ref,ag.nx,1)))) {
          const space = o.ref.motion[0] + (ag.edge === o.ref.edge ? 0 : ag.edge.L) - m[0] - (ag.len + o.ref.len) * .5 - 1.6 + jamK * RX.JAM_GAP;
          const cap = Mmax(0, space * 1.15 * hdK);
          if (cap < sp) { sp = cap; who = 0; whoV = 9; ag._wr = o.ref; }
        }
        // 우회전 합류에서는 이미 교차로를 통과 중인 직진차가 현재 시선 뒤에
        // 있어도 외측 차로를 선점한다. 차체가 꺾이기 전에 합류점 앞에 여유를 둔다.
        // A surveyed U-turn at an unsignalled merge also yields to through traffic.
        if (!o.kind && ag.turn && ag.edge !== o.ref.edge && o.ref.edge?.v === ag.edge.v &&
            !o.ref.turn && (ag.turn === 2 && o.ref.bx >= 0 && o.ref.bt < ag.bt || ag.edge.fitted && ag.bx < 0) &&
            ag.nx && ag.nx === o.ref.nx &&
            pickLane(ag,ag.nx,1) === pickLane(o.ref,ag.nx,1)) {
          const left = ag.edge.L - m[0], om = o.ref.motion;
          const front = o.ref.edge.L - om[0] - o.ref.len * .5;
          if (left > ag.len * .5 && left < 25 && front < Mmax(7, om[1] * 2.2)) {
            const free = left - ag.len * .5 - 8;
            const cap = Msqrt(5 * Mmax(0, free));
            if (cap < sp) { sp = cap; who = 0; whoV = 9; ag._wr = o.ref; }
            continue;
          }
        }
        // 플레이어 차는 원(반지름 2.2)이 아니라 차체 직사각형을 이 차 진행 방향에 비춰 본 반폭,반길이로 잰다(옆에 나란히 선 내 차를 앞길 막는 차로 보고 서로 기다렸다).
        let pR = o.r, pL = o.r;
        if (o.kind === 3) { const pf = -Msin(st.car.yaw), pz = -Mcos(st.car.yaw), cs = Mabs(pf * tx + pz * tz), sn = Mabs(pf * tz - pz * tx); pR = sn * PCB.len * 0.5 + cs * PCB.wid * 0.5; pL = cs * PCB.len * 0.5 + sn * PCB.wid * 0.5; }
        // 차도 위 보행자는 횡단 중 한 걸음 더 움직일 수 있어 차체 옆 1.5m를 비운다(추정).
        const lim = ag.wid * 0.5 + (o.kind === 0 ? o.ref.wid * 0.5 + 0.35 : o.kind === 3 ? pR + 0.35 : o.kind === 1 ? 1.5 : o.r + 0.55);
        // A one-way ramp is about to become the opposing half of our
        // road. Let its inner lane clear the taper before entering it.
        if (!o.kind && ag.nx?.ow && ag.nf === ag.edge && ag.edge.u >= 0 &&
            o.ref.edge?.ys && o.ref.lo < 0 && o.ref.nf === o.ref.edge &&
            o.ref.nx?.u === ag.edge.v && o.ref.nx.v === ag.edge.u &&
            ag.nx.dx0*o.ref.edge.dx1 + ag.nx.dz0*o.ref.edge.dz1 < -.5 &&
            ag.edge.L - m[0] > ag.len*.5 && o.ref.edge.L - o.ref.motion[0] < o.ref.motion[1]*1.8) {
          const cap = Mmax(0, ag.edge.L - m[0] - ag.len*.5 - 1.6);
          if (cap < sp) { sp = cap; who = 0; whoV = 9; ag._wr = o.ref; }
        }
        // Parallel approaches to the same fork can turn across each
        // other as the deck ends. Yield on approach, before both noses
        // enter the conflict. Diverging lanes need no extra gap.
        if (!o.kind && ag.nx?.u >= 0 && ag.nx !== o.ref.nx && ag.nx.u === o.ref.nx?.u &&
            ag.edge !== o.ref.edge && (ag.edge.ys || o.ref.edge?.ys) &&
            ag.nf === ag.edge && o.ref.nf === o.ref.edge &&
            ag.edge.L - m[0] < look && o.ref.edge?.L - o.ref.motion[0] < look &&
            o.ref.motion[7]*tx + o.ref.motion[8]*tz > .8) {
          const cr = ag.nx.dx0*o.ref.nx.dz0 - ag.nx.dz0*o.ref.nx.dx0;
          if (cr*(tx*dz - tz*dx) < 0 && lat < lim + Mabs(cr)*(ag.len+o.ref.len)*.5) {
            const p = ag.nx.pts;
            const front = Mhypot(x-p[0],z-p[1]) - Mhypot(o.x-p[0],o.z-p[1]) + (o.ref.len-ag.len)*.5;
            if (front > .25 || front >= -.25 && ag.order > o.ref.order) {
              const cap = Mmax(0, ag.edge.L - m[0] - ag.len*.5 - 1.6);
              if (cap < sp) { sp = cap; who = 0; whoV = 9; ag._wr = o.ref; }
            }
            continue;
          }
        }
        // 나란히 겹친 두 차(합류 직후)는 번호 큰 쪽이 서서 떨어진다. 교차로 노드에서 겹치면 다음 간선에 먼저 올라선 차가 간다.
        if (along <= 0.3) { const oe = o.ref?.edge; if (o.kind || along < -0.3 || lat > lim || o.ref.motion[7] * tx + o.ref.motion[8] * tz < 0.5 || (oe && oe !== ag.edge ? oe.v === ag.edge.u : (ag.slot < o.ref.slot || ag.slot === o.ref.slot && ag.order < o.ref.order))) continue; along = 0.31; }
        if (along > look + o.r + 8) continue;
        if (o.kind === 0) {
          // 고속도로(c 0)는 입체 교차라 평면 교차가 없다: 이어지지 않은 다른 등급 길(위를 지나는 고가, 아래 굴다리)의 차에게 양보하거나 서지 않는다
          // (경부 천안 부근: 굴다리 길 차가 지날 때마다 컨테이너 트레일러가 고속도로 한가운데 섰다)
          // A ramp and a surface lane can share the next edge even when a short
          // connector separates their end nodes (Noryangjin). Keep that merge visible.
          const oe = o.ref.edge, me = ag.edge;
          if (oe && oe !== me && !oe.c !== !me.c && oe.u !== me.v && oe.v !== me.u && oe.u !== me.u && oe.v !== me.v && oe !== ag.nx && oe.u !== ag.nx?.v && !(ag.nx && ag.nx === o.ref.nx)) continue;
          const om = o.ref.motion, ox = om[7], oz = om[8], dot = ox * tx + oz * tz, cr = tx * oz - tz * ox;
          // 급각 갈림길에서는 이미 나오는 차의 모서리가 진입 차로까지 차지한다.
          // 차체 길이와 폭을 진입 차로에 투영해 겹치면 들어가는 차가 1m 더 여유를 둔다.
          const leaving = dot < -0.5 && ag.edge.ow && o.ref.edge?.u === ag.edge.v && o.ref.edge.v !== ag.edge.u &&
            lat < (ag.wid + Mabs(dot) * o.ref.wid + Mabs(cr) * o.ref.len) * 0.5 + 0.25;
          // 곡선 진입 전에는 정면 시야 밖에 있던 출구 바깥 차로도 진로를 가로지른다.
          // 상대가 분기 구간을 빠져나갈 때까지 정지선 거리의 85%(추정) 앞에서 양보한다.
          // 긴 차는 중심이 연결로를 벗어나기 전부터 앞부분이 반대 차로를 덮는다.
          // 이미 회전 중이고 분기점에 더 가까운 차의 확정된 출구도 확인한다.
          const exit = ag.edge.forkExit;
          // Yield to a turn already committed to the inside of a fork.
          const crossing = ag.edge.forkEnd && ag.edge.sr && o.ref.cv && o.ref.edge !== ag.edge &&
            o.ref.nf === o.ref.edge && o.ref.edge?.v === ag.edge.v && o.ref.nx?.forkStart && o.ref.bt < ag.bt &&
            ag.edge.dx1 * o.ref.nx.dx0 + ag.edge.dz1 * o.ref.nx.dz0 < -.75 ||
            dot < -0.3 && exit != null && o.ref.lo > 0 && (
            exit === o.ref.edge?.id && om[0] < ag.edge.sr ||
            o.ref.cv && o.ref.nf === o.ref.edge && o.ref.nx?.id === exit &&
            o.ref.edge !== ag.edge && o.ref.edge.v === ag.edge.v && o.ref.edge.L - om[0] < ag.edge.L - m[0]);
          const ramp = ag.edge.ys || o.ref.edge?.ys;
          // An oblique lane crossing at the same level is not oncoming traffic.
          if (dot < -0.5 && !leaving && !crossing && !(ramp && Mabs(cr)>.5 && Mabs(o.y-y)<1.8) && lat > (ag.wid + o.ref.wid) * 0.5 - 0.4) continue;
          // 교차,합류하는 차: 교차로에 먼저 들어간 차가 우선(들어간 순서는 하나로 정해져 서로 기다리는 고리가 생기지 않는다).
          // 둘 다 밖이면 만나는 점에 먼저 닿는 차, 같으면 번호 작은 차. 우선이면 무시, 아니면 그 점 앞에서 선다.
          if (crossing) along = Mmax(0.31, Mmin(along, ag.edge.L - m[0] - ag.edge.sr * 0.85 + o.ref.len * 0.5 + 0.6));
          else if (leaving) along = Mmax(0.31, along - 1);
          // Two roads sharing a ramp exit converge even if the lead car's
          // centre is still beyond the cone. Project its full body first.
          else if (ramp && dot > .55 && ag.edge !== o.ref.edge &&
                   (ag.nx && (ag.nx === o.ref.edge || ag.nx === o.ref.nx) ||
                    ag.edge.ys && o.ref.edge?.ys && dot>.92 && cr*(tx*dz-tz*dx)<0) &&
                   lat < lim + Mabs(cr)*Mmax(ag.len,o.ref.len)*.5) along -= Mabs(cr)*o.ref.wid*.5;
          // 같은 차로에서 먼저 굽은 길에 들어간 차는 옆에서 끼어드는 차가 아니다.
          // 앞차가 회전 중이어도 차간 거리를 지킨다.
          else if (o.ref.cv && ag.lane === o.ref.lane && ag.nx?.sep && rightBend(ag.edge, ag.nx) &&
              (o.ref.edge === ag.edge && o.ref.nx === ag.nx && om[0] > m[0] || o.ref.edge === ag.nx)) {
            along = Mmin(along, (o.ref.edge === ag.edge ? 0 : ag.edge.L) + om[0] - m[0]);
          } else if (dot < 0.92 && Mabs(cr) > 0.3) {
            const a = (dx * oz - dz * ox) / cr, b = (dx * tz - dz * tx) / cr, bt = ag.bt ?? 1e9, obt = o.ref.bt ?? 1e9;
            if (b < -o.ref.len * 0.5 - ag.wid || a > look + 4 || a < -ag.len) continue;
            const ta = a / Mmax(m[1], 1), tb = b / Mmax(om[1], 1);
            // 우선권이 있어도 출구에 정지한 차체가 내 경로를 가리면 기다린다.
            const side = (ag.wid + Mabs(dot) * o.ref.wid + Mabs(cr) * o.ref.len) * .5 + .25;
            // Exclude a waiting car only when its entire projected body clears this lane.
            if (ag.edge.ring && !om[1] && o.ref.edge?.v === ag.edge.v && !o.ref.edge.ring && lat > side) continue;
            const stopped = om[1] < 0.3 && ag.edge.el >= 0 && ag.edge.el === o.ref.edge?.el && o.ref.edge.u === ag.edge.v && lat < side;
            if (!stopped && b > -ag.wid && (bt !== obt ? bt < obt : ta < tb - 0.3 || (Mabs(ta - tb) <= 0.3 && (ag.slot < o.ref.slot || ag.slot === o.ref.slot && ag.order < o.ref.order)))) continue;
            along = Mmax(0.31, a);
          } else if (along > look + o.r) continue;
          else if (lat > lim) {
            // 차도가 좁아져 두 차로가 합쳐지면 현재 옆 차로인 앞차도 미리 따라간다.
            // 왕십리에서 앞차 옆까지 가속한 뒤 차로 수가 줄며 멈춘 배달차 위로 미끄러졌다.
            // 같은 차로의 직진차도 연석 폭을 따라 차로 중심이 옮겨진다. 굽은 길에서
            // 시선만 벗어난 경우는 빼고 실제 횡위치도 벌어졌을 때 앞차 위치를 확인한다.
            // 차로를 옮기는 중이면 옮겨 갈 차로의 앞차를 본다. 회전 차로로 옮기던 차가 그 차로에 서 있는 차를
            // 옆으로 벌어져 있다고 지나쳐 나란히 다가간 뒤 차체를 겹쳐 섰다(광화문 일방 연결로, 신호 대기 택시 옆 트럭).
            const into = ag.shiftE === ag.edge && ag.lane === o.ref.lane && o.ref.edge === ag.edge && om[0] > m[0] && dot >= .92 && !(ag.swT > 0) &&
              Mabs(ownOff(ag, ag.edge, om[0]) - o.ref.lo) <= lim;
            if (!into && (dot < .92 || o.ref.edge !== ag.edge || ag.swT > 0 ||
                ag.lane === o.ref.lane && (ag.pk === ag.edge) === (o.ref.pk === ag.edge) && (ag.turn || o.ref.turn || om[0] <= m[0] || Mabs(ag.lo - o.ref.lo) <= lim) ||
                Mabs(ownOff(ag, ag.edge, om[0]) - o.ref.lo) > lim)) continue;
          }
        } else if (o.kind === 1 && lat > lim && m[1] < 2 && along < ag.len * 0.5 + 6 && (dx * tz - dz * tx > 0 ? -1 : 1) * (o.vx * tz - o.vz * tx) * 4 > lat - lim) {
          // 서 있거나 막 움직이려는 차는 내 앞길 쪽으로 걸어오는 차도 위 보행자가 4초 안에 닿을 거리면 출발하지 않는다(추정).
          // 가속이 실제만큼 느려지자 보행자가 다가오는 횡단보도로 출발했다가 그 위에 멈춰 섰다(서울대입구 우회전 차).
        } else if (lat > lim || along > look + o.r || o.kind === 3 && (-Msin(st.car.yaw) * tx - Mcos(st.car.yaw) * tz < -0.5 && lat > ag.wid * 0.5 + pR - 0.4 || aheadOfPlayer(x, z, tx, tz) || ag.blockT > 5 && lat > ag.wid * 0.5 + 1.3)) continue;
        // (마주 오는 플레이어 차가 옆 차로로 비켜 있으면 막힌 것으로 보지 않는다: 서서 기다리다 그쪽으로 비켜 가며 들이받았다.)
        // (플레이어 차 때문에 5초 넘게 섰는데 그 차가 내 앞길 정면이 아니라 옆으로 비켜 있으면 붙어서 지나간다. 서로 기다리는 고리를 푼다.)
        // [BLDG-B] tighter standing gap in a congestion zone at rush hour (regional.js JAM_GAP)
        const gap = along - ag.len * 0.5 - (o.kind === 0 ? o.ref.len * 0.5 : o.kind === 3 ? pL : o.r) - 1.6 + (jamK ? jamK * RX.JAM_GAP : 0);
        // 젖은 길은 앞차와 거리를 1.5배, 눈 20 mm나 얼음, 짙은 안개(wetSpeed 50/100)면 3배 둔다 (빗길 50% 더, 눈길과 빙판 3배 안전거리 권고, hdK, 추정)
        const gk = o.kind === 0 ? (hw && RX?.HW_GAP_K || 1.15) * (ag.edge?.bridge ? hbK : ag.edge?.tun ? 1 : hdK) : 0.9;
        let lim2 = gap <= 0 ? 0 : Mmin(sp, gap * gk);
        // 느린 앞차는 일찍 알아채고 편한 감속(3 m/s², 추정)으로 그 속도까지 줄인다. 예전에는 간격만 보아(0.87초) 앞차 20 m 뒤에서야
        // 시속 48 km에서 8 m/s²로 급제동했다(traffic-natural brake, 잠실 앞 버스).
        // 앞차가 달리고 있으면 간격이 조금 짧아도 한 번에 서지 않고 앞차 속도에서 모자란 간격만큼(1.5초에 메움) 덜 낸다(추정).
        // 끼어든 차나 굽은 길에서 늦게 보인 앞차 뒤에서 앞차보다 느린데도 10 m/s² 넘게 급제동했다(신촌).
        if (o.kind === 0 && gap > 0) {
          const q = o.ref.motion, vL = Mmax(0, q[1] * (q[7] * tx + q[8] * tz));
          if (vL > 2 && gap > 1) lim2 = Mmax(lim2, Mmin(sp, vL + (gap - vL / gk) / 1.5));
          if (vL < m[1] && !(ag.swT > 0)) lim2 = Mmin(lim2, Msqrt(vL * vL + 6 * gap)); /* 비켜 가는 중이면 간격 규칙만 */
        }
        // 둘 다 선 채 서로를 앞차로 보면(같은 노드에서 갈라지는 두 길 입구에 나란히 겹친 차) 순번이 앞선 쪽이 먼저 간다.
        if (o.kind === 0 && o.ref._wr === ag && o.ref._who === 0 && o.ref.motion[1] < .3 && m[1] < .3 && (ag.slot < o.ref.slot || ag.slot === o.ref.slot && ag.order < o.ref.order)) continue;
        if (lim2 < sp) {
          sp = lim2; who = o.kind; ag._wr = o.ref;
          whoV = o.kind === 0 ? (o.ref.motion[2] > 0 ? 0 : 9) : o.kind === 1 ? (o.ref.kdT > 0 ? 0 : 9) : o.kind === 3 ? Mabs(st?.car?.speed || 0) : 0;
          if (o.kind === 3) ag._whoH = -Msin(st.car.yaw) * tx - Mcos(st.car.yaw) * tz < -0.5; // 플레이어 차와 마주 봄
        }
      }
    }
    ag._who = who; ag._whoV = whoV;
    return sp;
  }

  // 정지선: 교차로 끝 노드에서 (가장 넓은 팔 반폭 + 횡단보도 7m) 앞. 시작점부터 이미 교차로 안인 간선(큰 교차로 내부)은 서지 않는다.
  const stopRem = e => e.sr ??= nodes[e.v][3].reduce((r, id) => {
    const c = edges[id], d = e.dx1 * c.dx0 + e.dz1 * c.dz0, sn = e.dx1 * c.dz0 - e.dz1 * c.dx0;
    // 신호 대기 줄이 급각 갈림길의 반대편 출구를 가리지 않게 맞은편 차도 반폭을 진입 방향에 투영한다.
    // 회전 여유 4m와 상한 22m는 추정값이다.
    const fork = e.ow && !e.ys && (c.ow || c.sep) && c.v !== e.u && d < -.75 && sn > .18;
    const reach = fork ? Mmin(22, c.w * .5 / sn + 4) : 0;
    if (fork && (e.forkExit == null || reach > r)) e.forkExit = id;
    return Mmax(r, c.w * .5, reach);
  }, e.w * 0.5) + 7;
  // [BLDG-B] kept per edge (ibL, ibR: the light and its radius it was worked out for; per frame for every car near a signal before)
  const inBox = e => { const L = lights[e.el]; if (!L) return true; if (e.ibL !== L || e.ibR !== L[7]) { e.ibL = L; e.ibR = L[7]; e.ib = Mhypot(e.pts[0] - L[0], e.pts[1] - L[1]) < Mmax(10, L[7] * 0.6); } return e.ib; };
  // d: 정지선까지 남은 거리(앞 범퍼). 빨강,노랑이면 서되, 6m/s² 넘게 밟아야 하면(딜레마 구간) 그대로 지나간다.
  // 정지 신호: 황색은 6m/s² 안에 설 수 있을 때만 서고(딜레마 구간은 지나감), 적색은 12m/s² 급제동까지 써서 선다.
  // 좌회전 화살표가 있는 교차로는 직진 신호에 좌회전 차가, 좌회전 화살표에 직진 차가 기다린다(비보호 좌회전 없음). turn -1은 회전 모름.
  const arm = (L,e) => 2*e.ea + +(e.ea ? e.dx1*L[3]-e.dz1*L[2] > 0 : e.dx1*L[2]+e.dz1*L[3] > 0);
  const redCap = (sp, d, L, ea, v, turn = -1, e, clearing) => {
    // Keep a pair that fits moving across the junction. Still obey the next
    // red light and all gap, pedestrian and blocked-exit checks.
    if (L.est && !clearing && d > 12 && d < 140 && sp > 2.8 && !nightFlash && !(L[6] & SIGNAL_FLAG.DIAGONAL)) {
      const phase = (simTime+L[4]+ea*CYCLE_STD*.5)%CYCLE_STD;
      if (phase>=CYCLE_STD*.5) {
        const wait = CYCLE_STD-phase + (turn===1 && L[6]&1 ? 10.5 : 0);
        sp = Mmin(sp,Mmax(2.8,d / wait,v-.18));
      }
    }
    if (!(d > -1 && d < 60)) return sp;
    const s = signalPhaseState(L, simTime, ea, _sigOut).veh, arrow = turn >= 0 && turn !== 2 && (L[6] ?? 1) & 1;
    // A simultaneous phase switches from through-green directly to a red
    // main lens with a left arrow. Brake ahead of that change if we cannot
    // reach the stop line even under a normal acceleration of 2 m/s².
    if (L.est && arrow && turn===0 && s===SIGNAL_VEH.GREEN_LEFT && d>0 && d<v*v/5+1.5) {
      const remain=14.5-((simTime+L[4])%(L[6]&SIGNAL_FLAG.DIAGONAL?CYCLE_DIAG:CYCLE_STD)-ea*21);
      if (d>remain*(v+remain)) sp=Mmin(sp,Msqrt(5*Mmax(0,d-.3)));
    }
    if (L.est && arrow && (glbSignalReady && s === SIGNAL_VEH.RED_LEFT && turn === 1 || s === SIGNAL_VEH.GREEN_LEFT && turn === 0 && !(L.left === simTime && L.wait & 1 << arm(L,e)))) return sp;
    return (s >= 0.45 || arrow && (turn === 1 ? s === 0 : s === 0.25)) && d > v * v / (s > 0.9 ? 24 : 12) - 1 ? Mmin(sp, d < 0.5 ? 0 : Msqrt(5 * d)) : sp;
  };
  // 꼬리 물기 금지: 정지선 너머 교차로 출구 쪽에 서 있는 차가 차 한 대 길이 안에 있으면 초록이어도 정지선에서 기다린다.
  const boxFull = (ag, from, to) => {
    const m = ag.motion, tx = m[7], tz = m[8];
    for (let d = from; d <= to; d += OB) {
      const arr = obAt(obKey(Mfloor((m[4] + tx * d) / OB), Mfloor((m[6] + tz * d) / OB)));
      if (arr) for (const o of arr) if (o.kind === 0 && o.ref !== ag && o.ref.motion[1] < 2 && o.ref.motion[7] * tx + o.ref.motion[8] * tz > 0.7) {
        const dx = o.x - m[4], dz = o.z - m[6], al = dx * tx + dz * tz;
        if (al > from && al < to && Mabs(dx * tz - dz * tx) < 2) {
          // Past the merge, the receiving lane can curve away from this ray.
          // Do not turn an adjacent queue into a red light on a clear lane.
          const e=o.ref.edge, s=o.ref.motion[0];
          // A queue already beyond the box on another arm must not
          // block a turn away from that arm.
          const n=ag.nx;
          if (ag.edge.jc && ag.turn && n && e!==n && e?.u===ag.edge.v &&
              s>lights[ag.edge.el][7]-1 && Mabs((o.x-n.pts[0])*n.dz0-(o.z-n.pts[1])*n.dx0)>
              (n.w+o.ref.len)*.5+1 && !(entS.get(entryKey(n,pickLane(ag,n,1))) < stopRem(ag.edge)+ag.len+1))
            continue;
          if (ag.edge.jc && !ag.turn && e===ag.nx && e.w>=ag.edge.w &&
              e.dx0*tx+e.dz0*tz>.97 && s>9+(o.ref.len+ag.len)*.5) {
            const lane=pickLane(ag,e,1);
            if (o.ref.lane!==lane && Mabs(laneOffset(e,lane,ag.wid,s)-o.ref.lo)>(o.ref.wid+ag.wid)*.5+.4)
              continue;
          }
          return true;
        }
      }
    }
    return false;
  };
  // 보행자 NPC: 신호 교차로,횡단보도 근처에서 건너는 방향의 보행등이 초록일 때만 건넌다.
  // [BLDG-B] the light of a crossing: the nearest one whose reach ((L[7] || 12) + 18 m) covers the crossing middle. It took the first
  // in the list (sorted by distance from the player), which near dense junctions could be the next junction's light
  const pedLight = (x, z) => {
    let best = null, bd = Infinity;
    for (let k = 0; k < _nearLights.length; k++) { const L = _nearLights[k][1], d = (L[0] - x) ** 2 + (L[1] - z) ** 2; if (d < ((L[7] || 12) + 18) ** 2 && d < bd) { bd = d; best = L; } }
    return best;
  };
  // [BLDG-B] ahead (s, default 0): the state that many seconds on; steady: only a steady walk light counts, not a flashing one
  // (phaseFlash). The citizens start a crossing only on pedGo(.., 0, 1) and pedGo(.., .5, 1): flashing stretches last
  // 2.5 s or more, so the walk light is then on for all of the next .5 s (public/npc/npc.js, tests/ped-walk-steady.mjs)
  // 야간 점멸 교차로(L.fl, nightFlash)는 보행등이 꺼져 신호 없는 건널목처럼 건넌다
  const pedGo = (x, z, dx, dz, ahead = 0, steady = 0) => {
    const L = pedLight(x, z);
    return !L || nightFlash && L.fl || signalPhaseState(L, simTime + ahead, Mabs(dx * L[2] + dz * L[3]) >= (L.est ? Math.SQRT1_2 : .65) * Mhypot(dx,dz) ? 0 : 1, _sigOut).ped > 0.9 && !(steady && phaseFlash);
  };
  // 빈 택시: 앞 오른쪽 인도에서 손 흔드는 시민을 보면 깜빡이 켜고 연석에 붙여 서고, 그 사람이 걸어와 타면 떠난다.
  function hail(ag, e, sp, dt) {
    const m = ag.motion, h = ag.hl, x = m[4], z = m[6], tx = m[7], tz = m[8];
    // 고속도로, 도시고속도로(c0)에서는 정차 금지 (도로교통법 제64조): 손님 태우기, 짐 내리기로 세우지 않는다
    if (!h && !e.c) return sp;
    if (!h) {
      // [BLDG-B] lw: the late fare weight here (traffic-ext/taxi-demand.js via regional.js demandAt, 0..1); an empty taxi there cruises
      //   looking for fares at most 14 - 6 lw m/s (about 9.5 m/s at Busan station at 22:30, where they passed at 14 to 16 m/s, too fast to
      //   stop for a waving citizen within the short edges)
      const lw = ag.kind === 'taxi' && e.kr && RX?.demandAt ? RX.demandAt(x, z).w : 0;
      if (lw) sp = Mmin(sp, 14 - 6 * lw);
      if ((ag.hc = (ag.hc || 0) - dt) > 0 || e.ys || m[1] < (lw ? 1.5 : 3)) return sp;
      // [BLDG-B] at the regional late fare places and hours (weight lw above) a taxi
      //   also looks on the short regional edges (20 m left, citizen 12 to 45 m ahead and 6 m before the junction, against 45 m, 16 to 36 m and 25 m);
      //   citizens up to 5 + 7 lw m from the kerb wave it down and walk over, and every one in reach is taken (0.4 elsewhere).
      //   The nearest citizen it takes there is its stopping distance ahead (aMin: v^2 / 3, the approach below brakes at sqrt(3 d)),
      //   at least 6 m, not a fixed 12 m: the regional graph near the stations is cut into short edges (Busan station: 88 % of the
      //   looks found less than 20 m left on the edge, so a taxi saw a waving citizen about once in 5 minutes). For the same reason it
      //   also looks past the edge end onto its next edge when the road goes straight on (nS: within 14 degrees); the stop point is
      //   carried onto that edge at the edge change (ag.hl.s -= e.L, below)
      const lr = 5 + 7 * lw, lp = 0.4 + 0.6 * lw, aMin = lw ? Mmax(6, m[1] * m[1] / 3) : 16;
      const nS = lw && ag.nf === e && ag.nx && ag.nx.dx0 * e.dx1 + ag.nx.dz0 * e.dz1 > 0.97 ? ag.nx : null, eEnd = e.L + (nS ? nS.L : 0);
      if (eEnd - m[0] < (lw ? aMin + 8 : 45)) return sp;
      // Check again before a slow taxi passes the next short station frontage.
      ag.hc = lw ? .5 : 2;
      // 택배,배달 트럭과 오토바이: 가끔 길가에 비상등 켜고 20~40초 세워 둔다(뒤차는 옆으로 비켜 간다).
      if (ag.kind !== 'taxi') {
        // No random 20-40 s unloading on a queued arterial or the receiving lane of its junction.
        if (jamP && (e.jc || e.ju || e.jw && e.c <= 2)) return sp;
        if (e.L - m[0] > 75 && !inWorks(e, m[0] + 25) && hashSeed(ag.slot * 13, Mfloor(simTime / 2)) < 0.06) ag.hl = { a: null, s: m[0] + 25, t: 0 }; return sp; }
      const ca = lw ? Mmin(28, (e.L - m[0]) / 2 + 3) : 26, c0 = laneRight(e, m[0] + ca) + 2 + 3 * lw, gx = Mfloor((x + tx * ca - tz * c0) / OB), gz = Mfloor((z + tz * ca + tx * c0) / OB);
      // the wider reach looks over 5 x 5 cells
      const gn = lw ? 5 : 3, go = gn >> 1;
      for (let i = 0; i < gn * gn; i++) for (const o of obAt(obKey(gx + i % gn - go, gz + ((i / gn) | 0) - go)) || []) {
        const a = o.ref, dx = o.x - x, dz = o.z - z, al = dx * tx + dz * tz, lat = dz * tx - dx * tz, cr = laneRight(e, m[0] + al);
        if (o.kind === 4 && a?.isCrowd && !a._rd && !a.ab && !a.st && al > aMin && al < (lw ? 45 : 36) && m[0] + al < eEnd - (lw ? 6 : 25) && lat > cr && lat < cr + lr && hashSeed(ag.slot, Mfloor(simTime)) < lp) {
          // 승객 쪽으로 가로지를 모든 차로를 확인한 뒤, 승차 후에도 바깥 차로에서 출발한다.
          // 두 택시가 같은 승객이나 같은 정차 공간(진출입 여유 포함 약 9m)을 잡지 않는다.
          if (inWorks(e, m[0] + al) || agents.some(q => q.active && q.hl?.a && (q.hl.a === a || q.edge === e && Mabs(q.hl.s - m[0] - al) < 9))) continue;
          const outer = laneCount(e) - 1;
          for (let l = ag.lane + 1; l <= outer; l++) if (!laneFree(ag, e, l)) return sp;
          ag.lane = outer;
          ag.hl = { a, s: m[0] + al, t: 0 }; a.wv = 3; return sp;
        }
      }
      return sp;
    }
    const a = h.a, d = h.s - m[0];
    if (!a) {
      if (d > 0.5) return ag.sig = 2, Mmin(sp, Mmax(1.2, Msqrt(3 * d)));
      if (m[1] > 0.3) return 0;
      m[2] = 20 + hashSeed(ag.slot, e.krSeed ?? e.id) * 20; ag.sig = 3; ag.hl = null; ag.hc = 90; return 0;
    }
    if (a._rd || a.ab || d < -4 || (h.t += m[1] < 0.3 ? dt : 0) > 12) {
      // 승차나 취소 직후에는 실제 도달한 차로에서 출발한다.
      dropHail(ag); ag.hc = 30;
      let best = Infinity;
      for (let i = 0, n = laneCount(e); i < n; i++) {
        const gap = Mabs(laneOffset(e, i, ag.wid, m[0]) - ag.lo);
        if (gap < best) { best = gap; ag.lane = i; }
      }
      return sp;
    }
    ag.sig = 2;
    if (d > 0.5) return Mmin(sp, Mmax(1.2, Msqrt(3 * d)));
    if (!a.st) a.st = { x: x - tz * (ag.wid * 0.5 + 0.7), z: z + tx * (ag.wid * 0.5 + 0.7), y: a.y, yaw: 0, s: 1, tx: 1 }, a.wt = 10;
    if (Mhypot(a.x - a.st.x, a.z - a.st.z) < 0.5) { a.ab = 1; a.wt = 0; a.st = 0; h.t = 11; }
    return 0;
  }
  // 옆 차로가 비었을 때만 차로를 바꾼다(옆이나 바로 앞뒤에 같은 방향 차가 있으면 깜빡이만 켜고 기다린다).
  // 좌회전은 1차로, 우회전은 끝 차로에서. 직진할 길이 없는 T자 교차로는 왼쪽 절반이 좌회전, 오른쪽 절반이 우회전 차로.
  function laneFits(e, t, lane, n) {
    if (!t || n < 2) return true;
    let st = 0, ot = 0;
    for (const id of nodes[e.v]?.[3] || []) { const c = edges[id], k = c.v !== e.u && turnOf(e, c); if (k === 0) st = 1; else if (k && k !== t) ot = 1; }
    // 꺾이는 길밖에 없으면(도로가 굽은 곳) 모든 차로가 그쪽으로 간다.
    if (!st && !ot) return true;
    return t === 1 ? lane < (st ? 0.5 : n / 2) : lane > (st ? n - 1.5 : n / 2 - 1);
  }
  const PCB = { len: 4.8, wid: 2 };
  // 비켜 갈 쪽(왼쪽 1~6 m, 앞 45 m)에 마주 오는 차(플레이어 차 포함)가 없나
  function oncomingFree(ag) {
    // Check the passing line actually used below. Even on a wide road
    // a stopped vehicle may be too far from the kerb to clear it.
    const lead = ag._who === 0 && ag._wr;
    if (lead && lead.edge === ag.edge && lead.motion[2] > 0) {
      const e = ag.edge, s = lead.motion[0], goal = Mmax(laneMin(e, ag.wid, s), laneOffset(e, ag.lane, ag.wid, s) - 2.8);
      if (lead.lo - goal < (lead.wid + ag.wid) * .5 + .2 || ag.lane > 0 && !laneFree(ag, e, ag.lane - 1)) return false;
    }
    const m = ag.motion, x = m[4], z = m[6], tx = m[7], tz = m[8];
    // 바로 뒤에 바짝 선 차가 비켜 갈 쪽에 있으면 꽁무니가 그 차 앞머리를 쓸고 지나간다: 뒤차가 빠질 때까지 기다린다 (학교 앞 정차, korea-school-runs)
    const gl = Mmax(laneMin(ag.edge, ag.wid, m[0]), ag.lo - 2.8) - (ag.wid * .5 + 1.2);
    for (let i = 0; i < 9; i++) for (const o of obAt(obKey(Mfloor(x / OB) + i % 3 - 1, Mfloor(z / OB) + ((i / 3) | 0) - 1)) || []) {
      const q = !o.kind && o.ref; if (!q || q === ag || q.edge !== ag.edge) continue;
      const g = m[0] - q.motion[0]; if (g > 0 && g < (ag.len + q.len) * .5 + .6 && q.lo < ag.lo - .3 && q.lo > gl) return false;
    }
    for (let d = 0; d <= 40; d += OB) for (const o of obAt(obKey(Mfloor((x + tx * d) / OB), Mfloor((z + tz * d) / OB))) || []) {
      if (o.kind === 3 ? -Msin(st.car.yaw) * tx - Mcos(st.car.yaw) * tz > -0.5 : o.kind !== 0 || o.ref === ag || o.ref.motion[7] * tx + o.ref.motion[8] * tz > -0.5) continue;
      const dx = o.x - x, dz = o.z - z, a = dx * tx + dz * tz, l = dz * tx - dx * tz;
      if (a > 0 && a < 45 && l < -1 && l > -6) return false;
    }
    return true;
  }
  function laneFree(ag, e, lane) {
    const m = ag.motion, x = m[4], z = m[6], tx = m[7], tz = m[8], t = laneOffset(e, lane, ag.wid, m[0]) - ag.lo;
    for (let i = 0; i < 9; i++) for (const o of obAt(obKey(Mfloor(x / OB) + i % 3 - 1, Mfloor(z / OB) + ((i / 3) | 0) - 1)) || []) {
      // 플레이어 차(kind 3)도 본다: 자동 주행으로 나란히 달리는 플레이어 차로 밀고 들어오지 않게
      const q = o.kind === 3 ? PCB : o.kind ? null : o.ref;
      if (!q || q === ag || !o.kind && q.motion[7] * tx + q.motion[8] * tz < 0.7) continue;
      const dx = o.x - x, dz = o.z - z;
      // Cars already shifting into this lane have reserved their space
      // even when their bodies are still between the two lane centres.
      if (!o.kind && q.edge === e && q.lane === lane && (jamK || q.shiftE === e) &&
          Mabs(m[0] - q.motion[0]) < (ag.len + q.len) * .5 + 2.5) return false;
      if (Mabs(dx * tx + dz * tz) < (ag.len + q.len) * 0.5 + 2.5 && Mabs(dz * tx - dx * tz - t) < (ag.wid + q.wid) * 0.5 + 0.2) return false;
    }
    return true;
  }
  // 발진 가속도 상한(m/s², 추정): 긴 차(버스, 화물, 특수 6.5 m 이상)와 1 t 트럭, 청소차 1.3, 이륜 3.2, 승용 2.6, 긴급 출동 3.5, 추격 6
  const launchAcc = ag => ag.pursuit ? 6 : ag.sr ? 3.5 : ag.isBus || ag.hw || ag.len >= 6.5 || ag.kind === 'truck' || ag.kind === 'garbage' ? 1.3 : ag.wid < 1.3 ? 3.2 : 2.6;
  function advanceAgentSpeed(ag, e, dt) {
    const m = ag.motion;
    let sp = ag.pursuit ? 23 : ag.sr ? 17 : ag.maxSpeed;
    // [BLDG-B] coaches keep their 22 m/s for expressways (c 0); on city roads (terminal loops) 14 m/s
    if (ag.hw && e.c) sp = Mmin(sp, 14);
    if (e.ring) sp = Mmin(sp, ringSpeed(e));
    if (ag.cv?.[11]) sp = Mmin(sp, 3.5); /* 유턴 곡선을 도는 중 */
    else if (ag.cv?.[12]) sp = Mmin(sp, Mmax(ag.cv[12], m[1] - .3)); /* 처음 도는 곡선: 곡선 안에서는 3.6 m/s²까지만 줄인다(아래 12/s 추종) */
    // [BLDG-B] rush hour congestion near the big regional junctions (jamL by hour, e.jw by place; traffic-ext/regional.js jamSpeed)
    jamK = congestion(ag, e);
    if (jamK) {
      sp = rush.speed(ag, e, sp, jamP, jamK);
    }
    if (e.kr && e.c <= 2 && tolls?.active && !ag.pursuit && !ag.sr && !ag.emg) sp = tolls.limit(sp, m);
    // [BLDG-B] rain and snow: 20/100 slower, live visibility under 100 m or 20 mm of snow: 50/100 (traffic-ext/regional.js wetSpeed, Road Traffic Act rule 19)
    if (brK < 1 && !ag.pursuit && !ag.sr && !ag.emg && !ag.police) sp *= e.bridge ? brK : e.tun ? 1 : wetK; /* 터널 안은 마른 길(19조는 젖은 노면) */
    if (!ag.pursuit && !ag.sr && !ag.emg && !ag.police && schoolZone(e)) sp = Mmin(sp, SZ_V);
    else if (!ag.pursuit && !ag.sr && !ag.emg && !ag.police && ag.nx && ag.nx !== e && e.L - m[0] < 60 && schoolZone(ag.nx)) sp = Mmin(sp, Msqrt(SZ_V * SZ_V + 3 * (e.L - m[0]))); /* 보호구역 앞에서 미리 1.5 m/s²로 */
    const sS = ag.isBus ? e.stopS : ag.hw && !ag.ic ? e.ts : 0;
    const bayCap = ag.hw && !ag.ic && TB && sS > 0 && m[3] <= 0 && m[0] <= sS && m[0] > sS - 40
      ? TB.approach(ag, e) : Infinity;
    // One stop per directed edge. A bus can be boxed in at the kerb
    // longer than the cooldown, even after closing its doors.
    if (sS > 0 && m[3] <= 0 && bayCap === Infinity && !ag.servedStop) {
      const s = sS - m[0];
      if (s >= 0 && s < 1.8) {
        if (ag.isBus) { ag.doorAt = simTime; ag.servedStop = true; }
        m[2] = RX ? (e.kr && ag.hw && TB ? TB.dwell(ag, e, simTime) : RX.busDwell(ag, e)) : 3;
        m[3] = e.kr ? m[2] + 4 : 28;
        m[1] = sp = 0;
        if (ag === ridingAgent) {
          busTrip.stops++;
          onToast?.(fmt(T.stop, { stop: e.sn, no: shNo(ag) }));
        }
      } else if (s >= 1.8 && s < 18) sp = Mmin(sp, Mmax(2.5, s * 0.6));
    }
    // 교차로 회전: 다음 간선을 미리 골라 꺾이는 각도만큼 진입 전에 줄인다(직진 18, 직각 5m/s).
    const rem = e.L - m[0], hl = ag.len * 0.5, v = m[1];
    // 다음 길은 150m 앞에서 미리 골라(회전 차로로 옮길 거리 확보) 깜빡이와 차로 변경을 일찍 시작한다.
    if (!ag.pursuit && ag.nf !== e && rem < 150) { ag.nf = e; ag.nx = ag.n2e === e && ag.n2 ? ag.n2 : chooseNextEdge(ag, e); ag.n2 = ag.nx?.L < 60 ? chooseNextEdge(ag, ag.nx) : null; /* 60 m 안 다음 간선이면 그다음 회전과 신호도 미리 본다 */ ag.n2e = ag.nx; ag.turn = turnOf(e, ag.nx);
      // 넓은 교차로는 노드 둘(사이에 짧은 간선)로 그려져 좌회전이 두 칸에 걸친다: 짧은 간선 다음 회전이 이 길 기준으로도 같은 쪽이면 미리 그 회전 차로로 간다.
      if (!ag.turn && ag.n2 && ag.nx.L < 35) { const t2 = turnOf(e, ag.n2); if (t2 && turnOf(ag.nx, ag.n2) === t2) ag.turn = t2; }
      // A driver already on the median side of an unlit feeder should
      // plan the protected left before driving past a full through queue.
      const to=ag.nx;
      if (jamP && !ag.lane && !ag.turn && !ag.isBus && !ag.sr && !ag.fz && !ag.police && !ag.emg &&
          to?.jb && e===to.jup && e.el<0 && laneCount(to)>=3 && (lights[to.el][6]&1) && !ag.n2)
        ag.n2=chooseNextEdge(ag,to,c=>c.v!==to.u && turnOf(to,c)===1 && !graph.tb?.has(to.id*1048576+c.id));
    }
    // 정지선 12m 앞까지 회전 차로(좌회전 1차로, 우회전 끝 차로)에 못 들어갔으면 지금 차로에서 갈 수 있는 길로 바꾼다.
    if (ag.turn && rem < 12 && ag.rc !== e && ag.nf === e && ag.nx?.v !== e.u && !ag.pursuit && !ag.sr) {
      ag.rc = e;
      const n = laneCount(e);
      if (!laneFits(e, ag.turn, ag.lane, n)) { const alt = chooseNextEdge(ag, e, c => laneFits(e, turnOf(e, c), ag.lane, n)); if (alt) ag.nx = alt, ag.n2 = alt.L < 60 ? chooseNextEdge(ag, alt) : null, ag.n2e = alt, ag.turn = turnOf(e, alt); }
    }
    if (rem < 60 && !ag.pursuit) {
      const dest = ag.nx;
      if (dest) {
        const dot = e.dx1 * dest.dx0 + e.dz1 * dest.dz0;
        if (!e.ring && dest.ring) {
          // Leave the full outer lane clear. Once already committed,
          // physical lead-car checks govern the merge.
          const edge = laneRight(dest), vc = rem > edge && circulating.has(e.v) ? 0 : ringSpeed(dest);
          sp = Mmin(sp, Msqrt(vc * vc + 5 * Mmax(0, rem - hl - 1 - edge + Mmin(0, dot) * e.w)));
        }
        // 막다른 길 유턴은 시속 9 km로 돈다(추정). 곡선이 시작되는 자리(길 끝 약 5 m 앞)까지 줄인다.
        // 거의 곧은 이음(10도 이내)은 줄이지 않고, 20도까지는 그 사이를 잇는다. 예전에는 곧게 이어지는 고속도로에서도 간선 끝마다
        // 시속 65 km로 줄였다가 한순간에 되올렸다(가속이 실제만큼 느려지자 평균 속도가 시속 76에서 57 km로 내려가 드러남).
        // 고속도로에는 유턴이 없다. 불러온 도로망 끝에 닿아 되돌아갈 수밖에 없는 차는 보이지 않는 곳에서 다른 자리의 차로 바꾼다.
        if (e.kr && !e.c && dest.v === e.u && dest.u === e.v && dot < -.9 && !ag.respawn && ag !== ridingAgent) ag.respawn = 1;
        const vb = 5 + 13 * Mmax(0, dot) ** 3;
        const vc = dest.v === e.u && dest.u === e.v && dot < -.9 && !e.ring ? 2.5 : dot > .985 ? 99 : dot > .94 ? vb + (dot - .94) / .045 * (30 - vb) : vb;
        sp = Mmin(sp, Msqrt(vc * vc + 5 * Mmax(0, rem - (vc < 3 ? 8 : 3))));
        // 다음 간선이 짧으면 그 끝의 회전도 지금부터 줄인다: 예전에는 34 m 간선에 들어서는 순간 끝 회전 속도로 급제동했다(신촌).
        const n2 = ag.n2e === dest && ag.n2;
        if (n2 && n2 !== e && dest.L < 60 && !(n2.v === dest.u && n2.u === dest.v)) {
          const d2 = dest.dx1 * n2.dx0 + dest.dz1 * n2.dz0, v2 = d2 > .985 ? 99 : 5 + 13 * Mmax(0, d2) ** 3;
          if (v2 < 30) sp = Mmin(sp, Msqrt(v2 * v2 + 5 * Mmax(0, rem + dest.L - 3)));
        }
        const cc = !ag.cv && e.cvc?.get(dest.id * 8 + ag.lane);
        if (cc && cc[0] < 30) sp = Mmin(sp, Msqrt(cc[0] * cc[0] + 5 * Mmax(0, rem - cc[1])));
      }
      // 다음 길 입구에 다른 차 꽁무니가 걸려 있으면(합류 지점) 들어가지 않고 이 길 끝에서 기다린다(차가 겹쳐 쌓이지 않음).
      const gate = dest ? entryKey(dest, dest.ys && dest.ow || dest.kr && !dest.ow && dest.w >= 10 ? pickLane(ag, dest, 1) : 0) : -1;
      if (dest && entS.get(gate) < hl + 1) {
        // On a wide corner the turning bus has already passed the entrance
        // in world space. The next car at the line is waiting for its tail.
        const clear = e.kr && ag.turn && ag.cv &&
          (m[4] - dest.pts[0]) * dest.dx0 + (m[6] - dest.pts[1]) * dest.dz0 > hl + 1;
        // 입구에 걸린 차가 달리고 있으면 그 속도만큼은 따라 들어간다(둘 다 같은 감속도로 서면 닿지 않는 속도).
        // 예전에는 앞차가 교차점을 지나는 순간마다 뒤차가 정지 곡선으로 급히 줄였다가 0.3초 뒤 다시 급가속했다(서울대입구 3분 783회).
        if (!clear) { const lead = entV.get(gate) || 0; sp = Mmin(sp, Msqrt(lead * lead + 3 * Mmax(0, rem - hl - 0.5))); }
      }
    }
    // 교차로를 빠져나가면(신호 중심에서 멀어지면) 진입 순번을 지운다.
    // 회전할 쪽 차로로 미리 옮긴다: 깜빡이를 1.2초 켠 뒤 한 차로씩. 회전 35m 앞부터 회전 쪽 깜빡이.
    ag.sig = 0;
    if (!ag.pursuit) {
      // 사이렌 켠 긴급차가 뒤에서 오면 맨 오른쪽 차로로 비키고, 이미 거기면 천천히 간다.
      const n = laneCount(e), y = !ag.sr && sirs.length > 0 && sirs.some(o => { const q = o.motion, dx = m[4] - q[4], dz = m[6] - q[6], al = dx * q[7] + dz * q[8]; return o !== ag && al > 2 && al < 50 && Mabs(dx * q[8] - dz * q[7]) < 7 && m[7] * q[7] + m[8] * q[8] > 0.6; }), o = ag._who === 0 && ag._wr, om = o && o.motion;
      // 앞차가 한참 느리거나(버스, 쓰레기차) 길가에 서 있으면 2초 뒤 옆 차로로 앞지른다.
      ag.otT = o && !ag.turn && n > 1 && rem > 50 && o.lane === ag.lane && (om[2] > 0 || jamK < .3 && om[1] > 1 && om[1] < ag.maxSpeed * 0.55) ? ag.otT + dt : Mmax(0, ag.otT - dt * 0.5);
      if (ag.otT > 2 && ag.otE !== e) ag.otE = e, ag.otL = ag.lane > 0 ? ag.lane - 1 : ag.lane + 1, ag.otT = 0;
      if (ag.otE === e && (ag.turn || ag.lane === ag.otL || rem < 30)) ag.otE = null;
      // 분리도로 합류는 먼저 오른쪽 빈틈을 찾고, 진입 때까지 확보한 차로를 유지한다.
      const follow = ag.nx && (ag.turn === 1 && wideLeft(e, ag.nx) || ag.turn === 2 && ag.nx.ow && rightBend(e, ag.nx));
      let want = y || ag.hl?.a ? n - 1 : follow ? ag.lane : ag.turn === 2 ? n - 1 : ag.turn === 1 ? 0 : ag.isBus || ag.kind === 'truck' || ag.fz ? n - 1 : ag.otE === e ? ag.otL : !ag.lane && e.kr && !e.c && n > 1 ? 1 : ag.lane; /* 고속도로 1차로는 앞지른 뒤 비움 */
      if (e.rw) want = RW.want(ag, e, m[0], want);
      if (y && ag.lane === n - 1 && n > 1) sp = Mmin(sp, 5);
      // 신호 교차로 정지선 앞 30 m는 진로변경 제한선(실선) 구간이라 옮기지 않는다(긴 간선만, 짧은 간선은 12 m).
      // 깜빡이는 옮기기 전 30 m(시행령 별표 2) 또는 1.5~3초, 교차로 60 m 안은 1.2초.
      if (want !== ag.lane && rem > (e.el >= 0 && e.L > 90 && !y ? 30 : 12) && ag.lane % 1 === 0) {
        ag.sig = want > ag.lane ? 2 : 1;
        // A signal can outlast the approach. The curve already ends in
        // a fixed lane. Keep that lane until we arrive, then check its
        // neighbour from the actual exit position before moving across.
        if ((ag.sigT += dt) > (rem < 60 || y || ag.hl?.a ? 1.2 : Mmin(3, Mmax(1.5, 30 / Mmax(v, 1)))) &&
            (!jamK || m[1] > .5 || y || ag.otE === e || ag.hl?.a || e.rw) &&
            !ag.cv && (!ag.shiftE && !e.afterFit && !e.ring && !jamK || Mabs(laneOffset(e, ag.lane, ag.wid, m[0]) - ag.lo) < 1.2) &&
            laneFree(ag, e, ag.lane + (want > ag.lane ? 1 : -1))) {
          ag.lane += want > ag.lane ? 1 : -1;
          ag.shiftE = e;
          ag.sigT = 0;
        }
      }
      else { ag.sigT = 0; if (rem < 35 && ag.turn) ag.sig = ag.turn; }
    }
    if (m[0] < 8 && ag.pt) ag.sig = ag.pt;
    if (e.hd || ag.nx?.hd) { const pk0 = ag.pk; sp = HD.speed(ag, e, sp);
      // 포켓 차로가 연석 한계에 눌려 1차로와 차 한 대 폭도 안 떨어지면(지도선과 차도가 어긋난 곳) 들어가지 않는다: 1차로 차와 나란히 겹친다(신촌 9460).
      if (ag.pk === e && pk0 !== e) for (const q of [m[0], Mmax(m[0], e.L - 8)]) if (Mmax(laneMin(e, ag.wid, q), ownOff(ag, e, q)) > laneOffset(e, 0, ag.wid, q) - ag.wid - 0.4) { ag.pk = null; break; } }
    if (ag.bx >= 0) { const L = lights[ag.bx]; if (!L || Mhypot(m[4] - L[0], m[6] - L[1]) > Mmax(26, L[7] + 10)) ag.bx = -1, ag.bt = 1e9; }
    if (!ag.pursuit) {
      // 이 간선 끝의 신호, 또는 짧은 간선이라 정지선이 다음 간선(30m 안 짧은 간선 뒤면 그다음 간선)에 걸린 신호
      for (let pass = 0; pass < 3; pass++) { const x = pass ? (rem < 60 ? pass > 1 ? ag.nx && ag.n2 : ag.nx : null) : e, base = pass ? e.L + (pass > 1 && x ? ag.nx.L : 0) : 0; if (x && x.el >= 0 && !inBox(x)) {
        // 정지선을 통과한 뒤 같은 교차로 안의 짧은 연결로에 중복된 신호로 다시 세우지 않는다.
        // 다음 교차로, 또는 아직 정지선을 지나지 않은 차량은 계속 검사한다.
        if (pass && e.sep && x.sep && x.el === e.el && ag.bx === e.el && x.L <= Mmax(26, lights[x.el][7] + 10)) continue;
        // 앞 간선에서 이 신호의 정지선을 이미 넘었으면 교차로 안 간선에서 같은 신호로 다시 서지 않는다(부산 서면: 경찰차가 상자 한가운데 24초 섬).
        if (!pass && ag.bx === x.el && ag.bxE && ag.bxE !== e && ag.bxE.v === e.u) continue;
        // 다른 신호의 정지선을 넘어 그 교차로 상자 안에 있으면, 상자 안에 그려진 다음 신호의 정지선에서 서지 않고 빠져나간다.
        if (!pass && ag.bx >= 0 && ag.bx !== x.el && lights[ag.bx] && Mhypot(m[4] - lights[ag.bx][0], m[6] - lights[ag.bx][1]) < lights[ag.bx][7] - 6) continue;
        const d = base + x.L - stopRem(x) - m[0] - hl, sp0 = sp;
        // 정지선이 뒤로 옮겨지면(정밀도로지도 정지선을 늦게 읽음) 옛 선에 서 있던 차가 새 선을 넘은 채 적색을 만난다.
        // 그 차를 교차로에 들어선 것으로 보지 않고 그 자리에서 녹색을 기다린다(적색 우회전은 아래 규칙대로).
        // 달리던 차도 남은 14 m 안에 6 m/s²로 설 수 있으면 선다(교차로 상자에 들어가지 않는다).
        if (!base && d < 0 && d > -14 && ag.bx !== x.el && v * v < 12 * (d + 14) && ag.turn !== 2 && !ag.sr && !(nightFlash && lights[x.el].fl) && // 적색 점멸은 일시정지 뒤 진행(아래 fr)
            signalPhaseState(lights[x.el], simTime, x.ea, _sigOut).veh === SIGNAL_VEH.RED) { sp = 0; continue; }
        if (!base && d < 0 && ag.bx !== x.el) {
          if (x.jc && !ag.turn) x.zip = ag.lane;
          ag.bx = x.el; ag.bxE = e;
          ag.bt = simTime + ag.slot * 1e-4;
          ag.releasePair = jamP && x.jc && !ag.turn && rush.fitsPair(ag, x, jamK);
        }
        // 정차 완료는 이 간선을 떠날 때까지 유지한다. 출발 직후 속도가 올라도 다시 1.5초씩 멈추지 않는다.
        // 적색 우회전은 교차 방향 차량과 양쪽 횡단보도(점멸 포함)에 양보하고 약 15km/h로 서행한다(추정).
        const nd = nodes[e.v], n = ag.nx;
        const ownS = !base ? signalPhaseState(lights[x.el], simTime, x.ea, _sigOut).veh : -1;
        if (!base && ownS !== SIGNAL_VEH.RED) ag.rtW = 0;
        // At estimated intersections the simultaneous signal switches straight
        // to left-only. A through car whose bumper has crossed on green should
        // clear the conflict point rather than claim priority while stopped.
        if (!base && x.jc && !ag.turn && d < 0 && ownS === SIGNAL_VEH.RED_LEFT && v > .3 &&
            ag.bx === x.el && ag.bt < simTime &&
            signalPhaseState(lights[x.el], ag.bt, x.ea, _sigOut).veh === SIGNAL_VEH.GREEN_LEFT) continue;
        const rt = !base && ag.turn === 2 && n && d < 3 && ownS === SIGNAL_VEH.RED &&
          (ag.rtW > 1.5 || (v > 0.3 ? (ag.rtW = 0) : (ag.rtW += dt) > 1.5)) &&
          signalPhaseState(lights[x.el], simTime, 1 - x.ea, _sigOut).veh === SIGNAL_VEH.RED && !_sigOut.ped &&
          !pedGo(nd[0], nd[1], -n.dz0, n.dx0) && !phaseFlash;
        // 적색 점멸: 정지선 앞에서 1.5초 선 뒤 서행으로 지나감(추정)
        const fr = !rt && !base && nightFlash && lights[x.el].fl && ownS === SIGNAL_VEH.RED && d < 3 && (ag.rtW > 1.5 || (v > 0.3 ? (ag.rtW = 0) : (ag.rtW += dt) > 1.5));
        if (rt || fr) sp = Mmin(sp, fr ? 5.5 : 4.17);
        else {
          // 짧은 연결로에서는 앞 간선에서 이미 정지선을 만난다. 현재 경로의 출구까지 확정된 경우 회전 신호를 따른다.
          const exit = pass === 1 && ag.nf === e && ag.n2e === x && ag.n2?.u === x.v ? ag.n2 : null;
          const turn = base ? exit && exit.v !== x.u ? turnOf(x, exit) : -1 : n?.v === e.u && !(x.kr && (lights[x.el][6]&1)) ? -1 : ag.turn;
          const c = redCap(sp, d, lights[x.el], x.ea, v, turn, x, ag.releasePair && ag.bx >= 0 && ag.bx !== x.el);
          sp = ag.sr && c < sp ? Mmin(sp, 7) : c;
        }
        if (sp === sp0 && !ag.sr && d > -1 && d < 25 &&
            (!base && d >= 0 && n?.t === simTime && n.tail & 1 << pickLane(ag,n,1) ||
             boxFull(ag, d + hl + 2, d + hl + stopRem(x) * 2 + ag.len + 4))) sp = Mmin(sp, d < 0.5 ? 0 : Msqrt(5 * d));
      } }
      if (e.ms && !ag.sr) for (let k = 0; k < e.ms.length; k++) { const q = e.ms[k]; sp = redCap(sp, (e.hd?.mid?.get(q) ?? q[0] - 3.7) - m[0] - hl, lights[q[1]], q[2], v); } // 구조 분해 없이(차마다 프레임마다 할당하지 않게)
    }
    // [BLDG-B] on-ramp merge at the peaks (regional.js rampHead, RAMP_STOP): the head car holds before the merge until the ramp's next
    // release time, then goes (ag.jrG) and sets the next one; the cars behind stand in the queue. Not on a ramp with a signal at its
    // end (the signal meters it; a hold past its stop line stood in the junction and let 3 cars a minute through, Sincheon-daero)
    if (e.jr && e.el < 0 && ag.jrG !== e && !ag.pursuit && !ag.sr && !ag.emg && !ag.police) {
      const hd = RX.rampHead(jamL), d = e.L - RX.RAMP_STOP - m[0] - hl;
      if (hd && d < 25) { if (d < 1 && simTime >= e.jrT) { e.jrT = simTime + hd; ag.jrG = e; } else sp = Mmin(sp, d < 0.3 ? 0 : Msqrt(4 * d)); }
    }
    // Delivery drivers slow to look for addresses on local streets. Cache per road.
    if (vanEve > 0 && !ag.fz && ag !== ridingAgent && (ag.kind === 'kcar_box' || ag.kind === 'truck') && e.kr && e.c >= 3) {
      if (ag.homeEdge !== e) { ag.homeEdge = e; ag.byHome = FX?.edgeOk('home', e); }
      if (ag.byHome) sp = Mmin(sp, 5.5);
    }
    // [BLDG-A] regional meal-time delivery bikes ('meal', V31) stop at the kerb like the Seoul delivery scooters
    if ((ag.kind === 'taxi' || ag.kind === 'truck' || ag.kind === 'delivery' || ag.kind === 'meal' || ag.kind === 'post') && ag !== ridingAgent) sp = hail(ag, e, sp, dt);
    if (e.rw) sp = RW.speed(ag, e, m[0], sp, dt);
    if (ag.sch) sp = SR.speed(ag, e, m[0], sp, simTime);
    if (ag.ns && NS) sp = NS.speed(ag, e, m[0], sp, dt, simTime);
    if (ag !== ridingAgent) sp = aheadLimit(ag, sp);
    // 서 있던 차는 출발할 수 있게 돼도 0.5~1.1초 뒤에 움직인다(신호가 바뀌면 앞차부터 차례로 출발).
    // A low sedan lets the next driver see the queue move beyond it.
    // Behind a tall or box-bodied vehicle, wait for the normal bumper gap.
    const screened = ag._who===0 && (ag.lane===laneCount(e)-1 || !ag._wr?.model?.startsWith('sedan'));
    if (jamK>.3 && screened && m[1]<.1 && !ag.rw && !ag.sr && !ag.pursuit &&
        ag._wr?.motion?.[1]>.1 && sp<jamK * RX.JAM_GAP * 1.15 * hdK) sp=0;
    if (m[1] < .3 && sp > (jamK && ag._who === 0 ? .1 : 1) && !ag.sr && !ag.pursuit) {
      if (!ag.rw) ag.startWait = .5 + ag.slot % 4 * .2 + (jamK && ag._who === 0 ? jamK * RX.JAM_START * (screened ? 1 : .5) : 0)
            + (jamK>.3 && (ag.isBus || ag.kind==='truck') ? .5 : 0);
      if ((ag.rw = (ag.rw || 0) + dt) < ag.startWait) sp = 0;
    } else if (m[1]>=.3 || jamK>.3 && sp<=.1) ag.rw=0;
    // 멈춰 있는 장애물(사고 차, 쓰러진 사람, 서 있는 플레이어 차)은 안쪽(중앙선 쪽)으로 비켜 지나간다.
    ag.stuckT = sp < 0.5 && ag._who >= 0 && ag._whoV < 0.8 ? (ag.stuckT || 0) + dt : 0;
    // 플레이어 차(3)는 신호 대기 줄에 선 것일 수 있어 8초(자동 주행 중이면 비키지 않음, 마주 보고 섰으면 3초), 비켜 갈 반대쪽에 마주 오는 차가 있으면 기다린다.
    if (ag.stuckT > (ag._who === 2 ? 3 : ag._who === 3 ? (APM?.on && !ag._whoH ? 1e9 : ag._whoH ? 3 : 8) : 1.4) && ag.swT <= 0 && !ag.pursuit && oncomingFree(ag)) {
      ag.swT = 4.5;
      ag.stuckT = 0;
    }
    if (ag.swT > 0) {
      ag.swT -= dt;
      // 추월 시간이 끝나도 원래 차로가 차 있으면 빈틈이 생길 때까지 복귀를 미룬다.
      if (ag.swT <= 0 && ag.lane > 0 && !laneFree(ag, e, ag.lane)) ag.swT = 0.25;
      // A new lane target can be to our left. Only count actual leftward clearance.
      const out = laneOffset(e, ag.lane, ag.wid, m[0]) - ag.lo > 1.6;
      sp = Mmin(Mmax(sp, ag._who >= 0 && ag._whoV < 0.8 && !(ag._who === 3 && ag._whoH) ? (out ? 4 : 0.35) : sp), 7);
    }
    // 차끼리는 절대 겹치지 않는다. 오래 막힌 차(교착)는 플레이어에게서 멀면 다른 곳에 다시 나타난다.
    // 서로 막는 고리(막은 차도 차에 막혀 있음)는 번호 큰 차를 치우고, 그냥 오래 막힌 차는 멀리 있을 때만 치운다.
    ag.blockRecycle = 0;
    if (sp < 0.3 && ag._who === 0) {
      const w = ag._wr, d2 = (m[4] - pursueX) ** 2 + (m[6] - pursueZ) ** 2;
      // [BLDG-A] a loop through a car held by the junction box or entry gate (its blockT stays 0) is cleared after 90 s (over 1.5 of the longest signal cycle, CYCLE_DIAG 55 s)
      // even near the player: Seomyeon 02:00 had a car 53 m away waiting 383 s behind a bus that waited for the box that car was in
      const inJamQ = jamL > 0.3 && (e.jc || e.ju || e.ja || e.jr) && w && (w.edge === e && w.motion[0] > m[0] || w.edge?.u === e.v);
      if ((ag.blockT += dt) > 8 && (!inJamQ && (w?.blockT > 8 && (ag.slot > w.slot || w.blockT > ag.blockT + 4) || ag.blockT > 14 && d2 > 6400) || ag.blockT > 90 && w && w.motion[1] < 0.3)) ag.blockRecycle = ag.blockT > 45 ? 2 : 1;
    }
    else if (sp < 0.3 && ag._who === 1 && ag._wr === RS) { if ((ag.rlW = (ag.rlW || 0) + dt) > RS_STOP) { ag.rlT = simTime + RS_GO; ag.rlW = 0; } ag.blockT = 0; }
    else if (sp < 0.3 && ag._who >= 1 && !ag._wr?.rl) {
      ag.blockT += dt;
      // 사람이나 플레이어 때문에 서 있으면 경적
      if (ag.blockT > (ag._who === 1 ? 3.5 : 1.2) && ag.honkCd <= 0 && !ag.isBus) {
        ag.honkCd = 5 + (ag.slot % 4); honk(Mhypot(m[4] - pursueX, m[6] - pursueZ));
      }
    } else ag.blockT = 0;
    // A passing patrol needs an actual stop, even with no lead vehicle in its lane.
    if (ag.police && (!wanted.patrol || wanted.patrol === ag)) {
      if (wanted.held) sp = 0;
      else if (ag.pursuit && settle && Mabs(m[5] - pursueY) < 2.4) {
        const dx = pursueX - m[4], dz = pursueZ - m[6], ahead = dx * m[7] + dz * m[8];
        if (dx * dx + dz * dz < 81) {
          if (clearApproach(m)) sp = 0;
        } else if (ahead > 0 && ahead < 48 && Mabs(dx * m[8] - dz * m[7]) < 7.5) {
          sp = Mmin(sp, Msqrt(13 * Mmax(0, ahead - 4)));
        }
      }
    }
    if (bayCap < sp) sp = bayCap;
    ag.brk = sp < m[1] - 0.4 || m[1] < 0.3;
    const dv = (sp - m[1]) * Mmin(1, dt * (sp < m[1] ? 12 : 5.5));
    // 가속은 차종의 발진 가속도(launchAcc, 추정)까지만. 제동은 겹침을 막는 안전 장치라 그대로 둔다.
    // 예전에는 목표 속도를 0.18초 시정수로 따라가 신호가 바뀌면 정지 상태에서 0.5초 만에 시속 47 km가 됐다.
    m[1] += jamK > .3 && !ag.sr && !ag.pursuit ? Mmin(dv, dt * (ag.isBus || ag.kind === 'truck' ? 1.2 : 2)) : Mmin(dv, dt * launchAcc(ag));
    if (m[1] < 0.05 && sp === 0) m[1] = 0;
    // The two map endpoints need not coincide. Carry the actual distance
    // driven across the join instead of consuming the gap in one frame.
    const cv = ag.cv;
    let step = m[1] * dt;
    if (cv?.[8] < 1) {
      // Part of the last step can already be on the outgoing straight.
      const left = cv[7] ? Mmax(0, cv[6] - m[0]) / cv[8] : step;
      step -= Mmin(step, left) * (1 - cv[8]);
    }
    m[0] += step;
  }

  // 길가에 붙어 설 때의 연석선: 차체 앞, 가운데, 뒤와 앞뒤 15 m(연석 측정 간격)에서 가장 좁은 값.
  // 골목 어귀에서는 연석선이 골목 안으로 물러나 있어, 그 값만 쓰면 버스가 골목 입구로 들어가 모퉁이 보도에 걸쳐 섰다(노원).
  const kerbSide = (e, s, len) => Mmin(laneRight(e, s - len * 0.5), laneRight(e, s), laneRight(e, s + len * 0.5), laneRight(e, Mmax(0, s - 15)), laneRight(e, Mmin(e.L, s + 15)));
  // 곡선 ag.cv(2차, c[8]이면 3차 보정)의 최대 곡률: 9점 꺾임각 / 구간 길이.
  function cvBend(c) {
    let px = 0, pz = 0, qx = 0, qz = 0, k = 0;
    for (let i = 0; i <= 8; i++) {
      const t = i / 8, u = 1 - t, a = c[8] ? 2 * t * t * u : 0;
      const x = u * u * c[0] + 2 * t * u * c[2] + t * t * c[4] + a * (c[9] || 0), z = u * u * c[1] + 2 * t * u * c[3] + t * t * c[5] + a * (c[10] || 0);
      if (i > 1) { const ax = px - qx, az = pz - qz, bx = x - px, bz = z - pz, la = Mhypot(ax, az), lb = Mhypot(bx, bz); if (la > .01 && lb > .01) k = Mmax(k, Mabs(Matan2(ax * bz - az * bx, ax * bx + az * bz)) / ((la + lb) * .5)); }
      qx = px; qz = pz; px = x; pz = z;
    }
    return k;
  }
  function updateAgentPose(ag, near = false, dt = 0) {
    const m = ag.motion, e = ag.edge;
    // 멈춘 차: 지난 프레임에 자리,차로,방향,높이가 다 맞춰졌고 바뀐 입력이 없으면 그대로 둔다(신호 대기 줄의 차가 많다)
    if (dt && !m[1] && ag._pz === m[0] && ag._pE === e && ag._pL === ag.lane && ag._pH === ag.hl && ag._pN === ag.nx && ag._pC === e.crA && ag._pK === streamer?.committedCount && !ag.cv && !(ag.swT > 0) && !ag.bp && !ag.br) return;
    ag._pz = NaN;
    sampleEdgeAt(e, m, _sampleOut);
    if (near && !e.cr) curbOf(e);
    // 버스는 정류장 40m 앞부터 연석 쪽으로 붙어 선다.
    const sK = ag.isBus ? e.stopS : ag.hw && !ag.ic ? e.ts : 0, l0 = sK > 0 && m[0] > sK - 40 && m[0] < sK + 8 || ag.kb > simTime || ag.hl && ag.hl.s - m[0] < 40 ? kerbSide(e, m[0], ag.len) - ag.wid * 0.5 - 0.3 : ownOff(ag, e, m[0]), lt = ag.swT > 0 ? Mmin(l0, Mmax(laneMin(e, ag.wid, m[0]), l0 - 2.8)) : l0;
    // 합류 직전까지 차로를 옮기고 있다면 횡속도를 제한하고 현재 위치에서 회전을 시작한다.
    const merging = ag.turn === 2 && ag.nx?.sep && rightBend(e, ag.nx);
    const lo0 = ag.lo;
    // Do not snap across most of a lane while pulling out or returning.
    if (ag.swT > 0 || ag.otE === e && ag.lane === ag.otL) ag.shiftE = e;
    else if (ag.shiftE && (!dt || ag.shiftE !== e || Mabs(lt - ag.lo) <= 1.2)) ag.shiftE = null;
    // 승객에게 접근하는 택시는 목표 차로가 멀어도 아래의 횡속도 제한으로만 옮긴다.
    if (!Number.isFinite(ag.lo) || !dt || e.ys && !e.ow) { ag.lo = lt; ag.lv = 0; }
    // 곧게 이어지는 두 길의 차로 중심이 옆으로 어긋나면(지도선 위치, 폭 차이) 예전에는 10 m 남짓한 S자 곡선(jm)으로 옮겨
    // 시속 50 km에서 횡가속이 30 m/s²까지 튀었다(traffic-natural, 서울대입구 14717). 이제 길이 바뀌는 순간 지금 차체 자리를
    // 새 길 기준 옆 위치로 다시 재고, 아래 횡속도 제한(최대 2.2 m/s, 2.5 m/s²)으로 천천히 차로 중심에 붙는다.
    else if (ag._le !== e && ag._le?.v === e.u && !ag.cv && m[0] < 3 && m[7] * _sampleOut[2] + m[8] * _sampleOut[3] > .97) {
      const l = -(m[4] - _sampleOut[0]) * _sampleOut[3] + (m[6] - _sampleOut[1]) * _sampleOut[2];
      if (Mabs(l - ag.lo) > .2 && Mabs(l - ag.lo) < 3) ag.lo = l;
    }
    ag._le = e;
    // 호출 종료 후 3초 동안에도 횡속도 제한을 유지한다.
    // 차로 중심이 1.2 m 넘게 멀어지면(연석 폭이 바뀌는 곳 등) 예전에는 그 안쪽으로 한 프레임에 옮겼다(옆으로 1.4 m 건너뜀).
    // 이제는 옆으로 빨리 붙되(초속 3.5 m까지, 속도의 0.3배) 이어서 움직인다. 차도 밖으로는 아래 연석 한계가 막는다.
    const far = !(!Number.isFinite(ag.lo) || !dt || e.ys && !e.ow) && !e.ring && !e.ys && !e.fitted && !e.afterFit && !forkLane(e) && !ag.shiftE && !merging && !ag.hl?.a && !(ag.kind === 'taxi' && ag.hc > 27) && Mabs(lt - ag.lo) > 1.2;
    // 서 있는 차는 옆으로 미끄러지지 않는다(예전에는 정지 중에도 초속 0.3 m로 옆 차로에 들어갔다). 시속 4 km부터는 예전과 같다.
    // 옆 속도(ag.lv)도 한 번에 붙거나 멈추지 않는다: 횡가속 2 m/s²(멀리 벗어났으면 2.5, 손님 앞으로 붙는 택시는 4) 안에서 붙고 남은 거리에 맞춰 줄여 차로 중심에 선다.
    // 예전에는 옆 속도가 0에서 최고로 바로 뛰어 차로를 바꾸기 시작하고 끝날 때 차체가 툭 꺾였다(traffic-natural latAcc).
    if (dt) {
      const b = Mmin(1.8, Mmin(0.3, m[1] * 0.3) + m[1] * 0.35), vm = ag.swT > 0 ? 1.2 : far ? Mmax(b, Mmin(2.2, m[1] * 0.2)) : b, err = lt - ag.lo, AL = ag.hl?.a ? 4 : ag.swT > 0 ? 3 : far ? 2.5 : 2; // 연석 한계는 아래 줄이 지키므로 멀리 벗어나도 초속 2.2 m까지만 옆으로
      const want = Math.sign(err) * Mmin(vm, Msqrt(1.6 * AL * Mabs(err)));
      let lv = ag.lv || 0; lv += Mmax(-AL * dt, Mmin(AL * dt, want - lv));
      const step = lv * dt;
      if (err > 0 ? step >= err : err < 0 ? step <= err : true) { ag.lo = lt; ag.lv = 0; } else { ag.lo += step; ag.lv = lv; }
    }
    { const lm = laneMin(e, ag.wid, m[0]), hm = laneRight(e, m[0]) - ag.wid * 0.5 - 0.3; if (lm <= hm) ag.lo = Mmax(lm, Mmin(hm, ag.lo)); }
    let tx = _sampleOut[2], tz = _sampleOut[3];
    const cx = _sampleOut[0], cz = _sampleOut[1];
    let lo = ag.lo;
    let x = cx - tz * lo, z = cz + tx * lo;
    // 교차로 회전: 진입 차로 R m 앞에서 나갈 차로 R m 뒤까지 2차 베지어 곡선으로 돈다(모서리에서 꺾이지 않음).
    const n = ag.nx;
    if (!ag.cv && dt && n && ag.nf === e) {
      const deck = e.ys || n.ys, bend = deck || n.ring;
      const dot = e.dx1 * n.dx0 + e.dz1 * n.dz0;
      // 급각 우회전에서 두 바깥 차로의 교점은 도로 중심선의 교점보다 앞에 있다.
      // 차로를 바꾸는 순간 뒤차 쪽으로 건너뛰지 않도록 회전 구간을 늘린다.
      const tight = dot <= -.5 && dot > -.8 && e.ow && n.sep && ag.turn === 2 && !e.ring && !n.ring && e.L >= 40 && n.L >= 40;
      // 거의 직진이어도 분리도로에서 양방향 도로로 나가면 차로 중심이 옆으로 이동한다.
      // Surveyed lane centres may move sideways even when both axes line up.
      let join = deck || dot >= .97 && (e.forkEnd || e.taperEnd || n.forkStart || e.fitted || n.fitted || e.jc && e.w !== n.w || e.ju && n.jc && dot < .9999 || e.slipRight != null && (e.slipRight === n.id || n.slipLimit));
      // A long bus needs room for the tail to clear the through lane
      // before it finishes a shallow turn onto a one-way branch.
      // Also allow that clearance entering a surveyed U-turn from a
      // divided approach. The return merge keeps its normal radius.
      let R = Mmin(deck ? (dot > .97 ? 9 : 5) : tight || ag.turn === 1 && (wideLeft(e, n) || ag.isBus && e.sep && n.ow && e.fitted && n.fitted) ? 18 :
        ag.isBus && dot > .75 && n.ow && ag.turn === 2 ? 9 + ag.len * .5 : 9, e.L * 0.45, n.L * 0.45);
      // The intersection of two outside lanes can be well before the road node.
      // Keep both tangent handles forward, with room for the tail, and turn only
      // after the front bumper has crossed the line. Respect both short links.
      // 곧게 이어지며 옆으로 옮겨 가는 합류(join)는 속도에 맞춰 길게 옮긴다: 예전에는 시속 45 km에서도 18 m 안에서 3 m를 옮겨 횡가속이 16 m/s²였다(잠실 17824).
      if (join && !deck && dot >= .97) R = Mmax(R, Mmin(m[1] * 1.6, e.L * .45, n.L * .45));
      const corner = e.kr && n.kr && !e.ow && !n.ow && ag.turn===2 && dot>-.5 && dot<.97;
      if (corner && e.L-m[0]<e.w+ag.len+n.w) {
        const s=e.dx1*n.dz0-e.dz1*n.dx0;
        if (s>.05) {
          const a=laneOffset(e,ag.lane,ag.wid,e.L), b=laneOffset(n,pickLane(ag,n,1),ag.wid,0);
          const r=Mmax(a-b*dot,b-a*dot)/s+Mmax(5,ag.len);
          R=Mmax(R,Mmin(r,e.L*.45,n.L*.45,stopRem(e)+ag.len*.5-.5));
        }
      }
      // 직진으로 이어지는 두 길의 차로 어긋남은 곡선 없이 길이 바뀔 때 옆 위치를 다시 재서 천천히 옮긴다(위 ag._le).
      // 막다른 길 끝의 유턴(되돌아가는 간선으로 넘어감): 예전에는 길 끝에서 한 프레임에 180도 돌아 반대 차로로 건너뛰었다.
      // 길 끝 앞에서 나란한 두 차로 사이를 U자(3차 곡선)로 돈다. 곡선은 진행 방향으로 0.75h만큼 나갔다 돌아오므로 그만큼 앞에서 시작한다.
      // 차로 간격이 좁아도 회전 반경이 2.7 m는 되게 h를 잡는다(소형차 최소 회전 반경 4.5~5.5 m보다 작다: 한 번에 도는 단순화, 추정).
      const back = n.v === e.u && n.u === e.v && dot < -.9 && !e.ring && !n.ring && !deck && !ag.pursuit;
      if (back) {
        const h = Mmax(3.6, (laneOffset(e, ag.lane, ag.wid, e.L) + laneOffset(n, pickLane(ag, n, 1), ag.wid, 0)) * .667);
        const Ru = Mmin(.75 * h + ag.len * .5, e.L * .45);
        if (e.L - m[0] < Ru) {
          laneP(ag, e, e.L - Ru, ag.lane, lo);
          const ax = _lp[6], az = _lp[7], ux = _lp[2], uz = _lp[3];
          laneP(ag, n, Ru, pickLane(ag, n, 1));
          const c = ag.cv = [ax, az, ax + ux * h, az + uz * h, _lp[6], _lp[7], Ru, 0, 1, 0, 0, 1];
          c[9] = _lp[6] + ux * h - c[2]; c[10] = _lp[7] + uz * h - c[3]
        }
      }
      else if (R > 2 && (join || dot < 0.97) && (dot > -0.5 || tight || n.ring) && e.L - m[0] < R) {
        laneP(ag, e, e.L - R, ag.lane, deck || e.ring || ag.shiftE || ag.pk === e || merging || e.fitted || e.afterFit || e.taperEnd || e.forkEnd || Mabs(lo - lt) > .1 ? lo : undefined); /* 옆으로 옮기던 중이면 지금 자리에서 시작(곡선 첫 프레임에 옆으로 건너뛰지 않게) */
        // A bend within R metres puts the endpoint on a different
        // tangent from the graph node. Use the sampled lane tangent.
        const ax = _lp[6], az = _lp[7], tx = bend || e.fitted ? _lp[2] : e.dx1, tz = bend || e.fitted ? _lp[3] : e.dz1;
        if (near && (deck || n.afterFit)) curbOf(n);
        laneP(ag, n, R, pickLane(ag, n, 1));
        const qx = _lp[6], qz = _lp[7], dx = bend || n.fitted ? _lp[2] : n.dx0, dz = bend || n.fitted ? _lp[3] : n.dz0, det = tx * dz - tz * dx;
        // 두 접선의 교점이 나갈 점보다 앞에 있으면(나갈 점에 뒤로 들어가는 곡선) 교점 대신 두 점의 가운데를 쓴다:
        // 곡선 끝에서 차가 뒤를 보다가 한 프레임에 170도 돌아섰다.
        const u = Mabs(det) > 0.05 ? ((qx - ax) * dz - (qz - az) * dx) / det : -1, ok = !join && u > 0 && u < 3 * R &&
          (qx - ax - tx * u) * dx + (qz - az - tz * u) * dz > 0 &&
          (!corner || (tx*(qz-az)-tz*(qx-ax))/det>0);
        ag.cv = [ax, az, ok ? ax + tx * u : (ax + qx) / 2, ok ? az + tz * u : (az + qz) / 2, qx, qz, R, 0];
        // 두 접선이 만나지 않으면(차로 어긋남을 잇는 곳, 짧은 연결로) 예전에는 두 점을 직선으로 이어 곡선 양 끝에서 차체가 20도까지
        // 한 번에 꺾였다(traffic-natural latAcc, 강남역). 고가 램프와 같이 두 접선을 다 지키는 3차 곡선으로 잇는다(속도 보정 없이).
        if (!ok && !deck) {
          const h = Mhypot(qx - ax, qz - az) * .5, c = ag.cv;
          c[2] = ax + tx*h; c[3] = az + tz*h; c[8] = 1;
          c[9] = qx - dx*h - c[2]; c[10] = qz - dz*h - c[3];
        }
        if (deck) {
          // Use both sampled lane tangents. Storing the second handle as a
          // delta lets the existing quadratic evaluator trace a cubic ramp.
          const h = Mhypot(qx - ax, qz - az) * .5, c = ag.cv;
          c[2] = ax + tx*h; c[3] = az + tz*h;
          c[8] = R / Mmax(R, h);
          const into = m[0] - e.L + R;
          if (into <= m[1] * dt) m[0] -= into*(1-c[8]);
          c[9] = qx - dx*h - c[2]; c[10] = qz - dz*h - c[3];
        }
        // 곡선의 가장 굽은 곳에서 횡가속 3.5 m/s²를 넘지 않는 속도(추정, 도심 교차로 회전에서 운전자가 받아들이는 횡가속 3~4 m/s², 아무리 급해도 시속 14 km까지는 낸다)를 재어 간선에 남긴다.
        // 다음 차부터는 곡선 앞에서 미리 줄인다(위 rem < 60). 예전에는 각도만 보아 반경 10 m 남짓한 연결로를 시속 50 km로 돌았다.
        if (!deck) { const c = ag.cv, k = cvBend(c); ag.cv[12] = k > 0 ? Mmax(4, Msqrt(3.5 / k)) : 99; (e.cvc ||= new Map()).set(n.id * 8 + ag.lane, [ag.cv[12], R]); }
      }
    }
    const cv = ag.cv;
    if (cv) {
      const t = cv[7] ? (cv[6] + m[0]) / (2 * cv[6]) : (m[0] - e.L + cv[6]) / (2 * cv[6]);
      if (t < 0 || t >= 1 || cv[7] && m[0] > cv[6]) ag.cv = null;
      else {
        const k = 1 - t;
        let gx = k * (cv[2] - cv[0]) + t * (cv[4] - cv[2]), gz = k * (cv[3] - cv[1]) + t * (cv[5] - cv[3]);
        x = k * k * cv[0] + 2 * t * k * cv[2] + t * t * cv[4]; z = k * k * cv[1] + 2 * t * k * cv[3] + t * t * cv[5];
        if (cv[8]) {
          // Quadratic with a moving middle control point. b is half
          // the derivative of a, matching gx and gz above.
          const a = 2*t*t*k, b = t*(2-3*t);
          x += a*cv[9]; z += a*cv[10];
          gx += b*cv[9]; gz += b*cv[10];
        }
        const gl = Mhypot(gx, gz) || 1;
        tx = gx / gl; tz = gz / gl;
        // A bus may enter its stop approach during this curve. Start its
        // sideways movement from the lane where the curve actually ends.
        ag.lo = cv[7] && e.fitted ? laneOffset(e, ag.lane, ag.wid, cv[6]) : lt; ag.lv = 0;
        // 급회전 도중 출구 청크가 로드되면 처음 잡은 차로 끝과 실제 연석이
        // 달라질 수 있다. 출구 쪽 절반에서 위치와 접선을 함께 보간한다.
        if (cv[7]) { /* 짧은 곡선도 맞춘다: 출구 차로 폭이 변하는 곳에서 곡선 끝에 0.4 m 옆으로 튀었다(홍대입구) */
          laneP(ag, e, cv[6], ag.lane);
          const dx = _lp[6] - cv[4], dz = _lp[7] - cv[5], u = 2 * t - 1;
          const f = u * u * (3 - 2 * u), df = 6 * u * (1 - u);
          x += dx * f; z += dz * f;
          const vx = gx + df * dx, vz = gz + df * dz, len = Mhypot(vx, vz) || 1;
          tx = vx / len; tz = vz / len;
        }
      }
    }
    m[4] = x; m[6] = z;
    // 꺾이는 점에서 차체 방향이 한 번에 돌지 않게 속도에 비례해 따라 돈다(유턴,재배치는 즉시).
    m[7] = tx; m[8] = tz;
    // 차로를 옮길 때는 옆으로 미끄러지지 않고 옮기는 쪽으로 차체를 튼다.
    const lv = dt && !cv && lo0 === lo0 ? Mmax(-2, Mmin(2, (ag.lo - lo0) / dt)) : 0, yw = Matan2(tx, tz) - Matan2(lv, Mmax(3, m[1])), dy = Matan2(Msin(yw - m[9]), Mcos(yw - m[9]));
    m[9] = dt && Mabs(dy) < 2 ? m[9] + dy * Mmin(1, dt * (2.5 + m[1] * 0.5)) : yw;
    let rise, y;
    if (e.ys) {
      // The worker emits the same profile for this deck and its mesh.
      // Sampling all nearby roads can pick a different ramp at a fork.
      y = _sampleOut[4];
      rise = _sampleOut[5] * 1.8;
    }
    else {
      const ax = x + tx * 1.8, az = z + tz * 1.8;
      if (sampleTerrainPair && !e.bridge && !((coll || streamer) && near)) {
        terrainPair[0] = x; terrainPair[1] = z; terrainPair[2] = ax; terrainPair[3] = az; sampleTerrainPair(terrainPair);
        const l = roadLift(e); terrainPair[0] += l; terrainPair[1] += l;
      } else {
        const ref = ag._u ? Infinity : (m[5] || Infinity);
        if (ag._u && (!streamer?.isChunkLoaded || streamer.isChunkLoaded(Mfloor(x / 500), Mfloor(z / 500)))) ag._u = false;
        // 250m 밖 차는 1m 움직일 때마다 노면을 다시 잰다(그 사이 높이 차는 수 cm, 화면에서 1화소 아래)
        if (dt && ag._fd && ag._hE === e && ag._hK === streamer?.committedCount && (x - ag._hx) ** 2 + (z - ag._hz) ** 2 < 1) { terrainPair[0] = ag._h0; terrainPair[1] = ag._h1; }
        else {
          terrainPair[0] = surfY(e, x, z, ref, tx, tz, cx, cz);
          terrainPair[1] = surfY(e, ax, az, terrainPair[0], tx, tz, cx + tx * 1.8, cz + tz * 1.8);
          ag._hE = e; ag._hK = streamer?.committedCount; ag._hx = x; ag._hz = z; ag._h0 = terrainPair[0]; ag._h1 = terrainPair[1];
        }
      }
      y = terrainPair[0];
    }
    // Match incoming and outgoing surfaces on both sides of a deck seam.
    const surface = y;
    if (dt && Number.isFinite(m[5])) {
      const ramp = e.ys || ag.nf === e && ag.nx?.ys || e === ag.rampExit && m[0] < 12;
      const mx = ramp ? dt * (1 + m[1] * .2) : 0.25 + m[1] * dt * 0.4;
      y = m[5] + Mmax(-mx, Mmin(mx, y - m[5]));
    }
    m[5] = y;
    if (!e.ys) rise = terrainPair[1] - y;
    rise = Mmax(-0.6, Mmin(0.6, rise));
    if (m[11] !== rise) { m[11] = rise; m[10] = -Matan2(rise, 1.8); }
    // 차체 기울기(가까운 차만): 제동하면 앞이 숙고 출발하면 뒤가 앉으며, 굽은 길에서는 바깥쪽으로 기운다.
    if (dt) {
      let w = m[9] - ag.py; w -= Mround(w / 6.2832) * 6.2832;
      const nr = near && !ag._fd, ax = nr && ag.pv === ag.pv ? (m[1] - ag.pv) / dt : 0, k = Mmin(1, dt * 6);
      w = nr && w === w ? m[1] * w / dt : 0; ag.pv = m[1]; ag.py = m[9];
      ag.sa += (Mmax(-0.5, Mmin(0.5, w * (ag.im.wB || 2.7) / Mmax(4, m[1] * m[1]))) - ag.sa) * k;
      ag.bp += (Mmax(-0.03, Mmin(0.03, -ax * 0.005)) - ag.bp) * k; ag.br += (Mmax(-0.035, Mmin(0.035, w * 0.008)) - ag.br) * k;
      if (Mabs(ag.bp) < 1e-4) ag.bp = 0; if (Mabs(ag.br) < 1e-4) ag.br = 0;
    }
    writeInstanceMatrix(ag);
    if (dt && !m[1] && !ag.cv && Mabs(lt - ag.lo) < 1e-4 && Mabs(dy) < 1e-4 && y === surface) { ag._pz = m[0]; ag._pE = e; ag._pL = ag.lane; ag._pH = ag.hl; ag._pN = ag.nx; ag._pC = e.crA; ag._pK = streamer?.committedCount; }
  }

  // 플레이어 차와 AI 차의 충돌: 서로 겹치면 플레이어 차를 밀어내고 속도를 잃게 한다. AI 차는 잠시 서서 경적을 울린다.
  let ramCd = 0, settle = false, pursueY = 0;
  // Keep the two decks of an interchange separate. Probe only on contact,
  // using the same solid walls as the walking controller.
  const probe = { x: 0, z: 0 };
  function clearApproach(m) {
    if (!coll?.push) return true;
    for (let i = 1; i < 10; i++) {
      probe.x = m[4] + (pursueX - m[4]) * i / 10;
      probe.z = m[6] + (pursueZ - m[6]) * i / 10;
      if (coll.push(probe, .29, m[5] + (pursueY - m[5]) * i / 10 + .5)) return false;
    }
    return true;
  }
  function collidePlayerCar(ag, car) {
    const m = ag.motion, c = car.pos, tx = m[7], tz = m[8];
    if (Mabs(c.y - m[5]) > 2.5) return;
    const dx = c.x - m[4], dz = c.z - m[6], along = dx * tx + dz * tz, side = dx * tz - dz * tx, rp = 1.05;
    const pa = ag.len * 0.5 + rp + 0.9 - Mabs(along), ps = ag.wid * 0.5 + rp - Mabs(side);
    if (pa <= 0 || ps <= 0) return;
    let nx, nz, pen;
    if (pa < ps) { const sg = along >= 0 ? 1 : -1; nx = tx * sg; nz = tz * sg; pen = pa; }
    else { const sg = side >= 0 ? 1 : -1; nx = tz * sg; nz = -tx * sg; pen = ps; }
    c.x += nx * pen; c.z += nz * pen;
    const fx = -Msin(car.yaw), fz = -Mcos(car.yaw), vn = (fx * nx + fz * nz) * car.speed, imp = Mabs(car.speed - m[1] * (fx * tx + fz * tz));
    if (vn < 0) car.speed *= imp > 7 ? -0.25 : 0.55;
    car.onHit?.(imp, -nx, -nz);
    if (imp > 3) {
      m[2] = Mmax(m[2], 1.6 + Mmin(3, imp * 0.15)); m[1] = 0;
      if (along < 0 && pa < ps) m[0] = Mmin(ag.edge.L, m[0] + Mmin(1.5, imp * 0.08)); // 뒤에서 받히면 앞으로 밀림
      if (ramCd <= 0) {
        ramCd = 1.2; honk(4);
        if (ag.police) wanted.add(imp > 8 ? 2 : 1, lifeText('rCop'));
      }
    }
  }

  // 골목 주차(public/data/parking, scripts/bake-alley-parking.mjs), 서울 밖 갓길 주차(parking-kr, bake-regional-parking.mjs)와 공사장 차량(public/data/site-veh, scripts/bake-site-vehicles.mjs, 같은 형식), 택시 승강장,밤 배달 오토바이(rest-veh, bake-rest-vehicles.mjs): 30m 움직일 때마다 2km 타일에서 차종별로 가까운 자리 PK_N대를 세운다.
  // 카메라 뒤쪽 자리는 4배 멀게 쳐서 바뀌는 차는 주로 뒤에서 빠지고 앞 먼 곳에서 생긴다(눈앞에서 사라지지 않게).
  // [BLDG-B] tiles start with 'ALPK' (u32 LE 0x4b504c41, first byte 65); the old check wanted first byte 80 and dropped every tile
  function refreshParked(px, pz) {
    // KR-only parking surveys, depots and synthetic apartment/school lots.
    if (inNorth(px, pz)) {
      if (parked.length) {
        for (const im of pkIM) if (im) {
          for (let i = im.pk0; i < im.instanceMatrix.count; i++) setM(im, i, 0, -9999, 0, 0, 0, _zeroScale);
          im.instanceMatrix.needsUpdate = true;
        }
        parked.length = 0; pkX = NaN; taxiRk?.set([]);
      }
      return;
    }
    // 타일 목록(data/parked-tiles.json)에 있는 타일만 받는다(없는 타일 404 방지).
    if (pkL === undefined) { pkL = null; fetch(assetUrl('data/parked-tiles.json')).then(r => r.json()).then(j => { pkL = {}; for (const d in j) pkL[d] = new Set(j[d].split(',')); pkX = NaN; }).catch(() => {}); }
    // 밤이 되거나 끝나면 다시 고른다(배달 오토바이 무리는 밤에만)
    // [BLDG-A] V48 hour band (regional only): hagwon evening (Monday to Saturday 17:00 to 22:00, estimated) and school buses parked when no
    //   school run is on (traffic-ext/school-runs.js schoolTime 0), plus the drawn yard count; the hour is the game's (__game.hour, else rush hour)
    const g = globalThis.__game, hr = g?.hour ?? rushH, wd = Number.isInteger(g?.weekday) ? g.weekday : srM?.weekday ? srM.weekday() : new Date(Date.now() + 324e5).getUTCDay();
    if (krN && !pkHGP) pkHGP = fetch(assetUrl('data/hagwon-hubs.bin')).then(r => (r.ok ? r.arrayBuffer() : null)).then(b => {
      if (!b || b.byteLength < 8) return; const v = new DataView(b); if (v.getUint32(0, true) !== 0x57474148) return; const G = new Map();
      for (let i = 0, n = v.getUint32(4, true); i < n; i++) { const o = 8 + i * 9, x = v.getInt32(o, true), z = v.getInt32(o + 4, true), k = Mfloor(x / 1000) + ',' + Mfloor(z / 1000); (G.get(k) || G.set(k, []).get(k)).push([x, z]); }
      pkHG = G; pkX = NaN;
    }).catch(() => {});
    const nowT = performance.now(); if (krN && nowT - pkYT > 2000) { pkYT = nowT; pkYM = scene?.getObjectByName('school-yards') || null; }
    const eve = krN && wd >= 1 && wd <= 6 && hr >= 17 && hr < (RX?.acadEnd?.(px, pz, manifest.origin) ?? 22), sOff = krN && !(srM?.schoolTime(hr, wd) > 0), kB = (eve ? 1 : 0) + (sOff ? 2 : 0) + (pkYM?.count | 0) * 4 + (krN ? Mfloor(hr) % 24 | 0 : 0) * 1e7;
    if (!pkL || Mhypot(px - pkX, pz - pkZ) < 30 && pkN === (pkN = uNight.value > 0.5) && pkAV === (pkAV = scene?.userData?.aptStallsV | 0) && pkKB === (pkKB = kB) && pkRL === (pkRL = krN && RST ? scene?.userData?.restLots?.size | 0 : -1)) return;
    pkKB = kB;
    pkX = px; pkZ = pz;
    const best = PK_K.map(() => []);
    // [BLDG-B] regional roadside spots (parking-kr) keep 10 m from junctions of the live regional graph (no parking within 5 m of an
    // intersection, plus half a car): cars turning onto the road swing wide over the shoulder there and drove through parked cars
    // (Daegu Banwoldang). Junction = a regional node with 3 or more outgoing edges; re-run after every regional rebuild (pkX = NaN).
    const JN = [];
    if (krN) {
      const seen = new Set();
      eachNear(edgeBuckets, Mfloor(px / 250), Mfloor(pz / 250), id => {
        const e = edges[id];
        if (id < E0 || e.dead) return;
        for (const n of [e.u, e.v]) if (!seen.has(n)) { seen.add(n); const N = nodes[n]; if (N?.[3].length >= 3) JN.push(N[0], N[1]); }
      }, 1);
    }
    const nearJn = (x, z) => { for (let i = 0; i < JN.length; i += 2) if ((JN[i] - x) ** 2 + (JN[i + 1] - z) ** 2 < 100) return true; return false; };
    // 타일 한 변: 골목 주차 2km, 나머지 6km(파일 수 줄임), 좌표 단위는 한 변/40000(0.05m, 0.15m)
    // [BLDG-A] share-veh (V34): car-share stalls in regional KTX station lots; the kind byte's top bit (0x80) marks a share car (generic livery)
    // [BLDG-A] V70 term-veh: taxi ranks at intercity terminals with no named stop (Busan Seobu), kind 9 like rest-veh
    // [BLDG-A] V78 depot-veh-2: more regional bus depots (scripts/bake-bus-depots-2.mjs), kind 14 at night like depot-veh; entry flag c[8]
    for (const D of ['parking', 'parking-kr', 'site-veh', 'rest-veh', 'tour-veh', 'share-veh', 'site-big', 'depot-veh', 'term-veh', 'depot-veh-2']) for (let T = D == 'parking' ? 2000 : 6000, q = T / 4e4, X = Mfloor((px - 200) / T); X <= Mfloor((px + 200) / T); X++) for (let Z = Mfloor((pz - 200) / T); Z <= Mfloor((pz + 200) / T); Z++) {
      const k = D + X + ',' + Z, t = pkT.get(k);
      if (t === undefined && pkL[D]?.has(X + '_' + Z)) { pkT.set(k, null); fetch(assetUrl(`data/${D}/p_${X}_${Z}.bin`)).then(r => (r.ok ? r.arrayBuffer() : null)).then(b => { pkT.set(k, b && b.byteLength >= 8 && new DataView(b).getUint32(0, true) === 0x4b504c41 && new DataView(b)); pkX = NaN; }).catch(() => {}); }
      if (!t) continue;
      for (let i = 0, n = t.getUint32(4, true); i < n; i++) {
        const o = 8 + i * 6, x = X * T + t.getUint16(o, true) * q, z = Z * T + t.getUint16(o + 2, true) * q, d = (x - px) ** 2 + (z - pz) ** 2, kb = t.getUint8(o + 5) & 127;
        // [BLDG-A] V48 in the evening 30 % of roadside car spots within 150 m of a hagwon hub hold a yellow hagwon van (kind 15) instead
        const kj = eve && D === 'parking-kr' && kb < 6 && hagwonNear(x, z) && hashSeed(Mround(x * 4) + 11, Mround(z * 4)) < 0.3 ? 15 : kb;
        if (d < 28900 && !(D === 'parking-kr' && nearJn(x, z)) && (!CF || D === 'parking' || CF.parkOk(x, z)) && !((D === 'parking' || D === 'parking-kr') && pkClr(x, z)) && !pkBed(x, z) && (kb === 11 ? !pkN : kb === 10 || kb === 14 ? pkN : true)) best[kj]?.push([unseen(x, z, px, pz) ? d * 4 : d, x, z, t.getUint8(o + 4) * Math.PI / 128, undefined, t.getUint8(o + 5) >> 7, undefined, D === 'parking-kr', D === 'depot-veh-2']);
      }
    }
    // [BLDG-A] regional apartment complex stalls (public/props/apt-grounds.js scene.userData.aptStalls, procedural estimate): a stable
    // per-stall hash keeps 85 % filled at night and 35 % by day (estimated: residents home at night), kinds by a second hash (sedan 30 %,
    // large sedan, SUV, mid SUV, small car 15 % each, van 10 %), placed head-in at the stall's asphalt top. Same slots as roadside spots,
    // plus PK_A more per car kind while stalls are handed over (desktop 12, low spec 0): a big complex has 150+ stalls within 60 m.
    const AS = krN ? scene?.userData?.aptStalls : null; pkAN = pkAP = 0;
    if (AS) for (const arr of AS.values()) for (const s of arr) {
      // [BLDG-A] V70 terminal coach bays (block-yards '#bays', k 11): a coach stands in a bay by a stable per-bay hash under TERM_BAY[hour]
      if ((s.x - px) ** 2 + (s.z - pz) ** 2 < 28900 && pkBed(s.x, s.z)) continue;
      // [BLDG-A] V92 the same for the harbour truck lanes (k 6, 10) and taxi ranks (k 9), by their own hour share (STALL_Q)
      const sq = STALL_Q[s.k];
      if (sq) { const d = (s.x - px) ** 2 + (s.z - pz) ** 2; if (d < 28900 && hashSeed(Mround(s.x * 4) + 5, Mround(s.z * 4) + 9) < sq[Mfloor(hr) % 24 | 0]) best[s.k].push([unseen(s.x, s.z, px, pz) ? d * 4 : d, s.x, s.z, s.yaw, s.y]); continue; }
      const d = (s.x - px) ** 2 + (s.z - pz) ** 2; if (d >= 28900 || pkClr(s.x, s.z) || hashSeed(Mround(s.x * 4), Mround(s.z * 4)) >= (pkN ? 0.85 : 0.35)) continue;
      const u = hashSeed(Mround(s.z * 4) + 7, Mround(s.x * 4) + 3), j = u < 0.3 ? 0 : u < 0.45 ? 1 : u < 0.6 ? 2 : u < 0.75 ? 3 : u < 0.9 ? 4 : 5;
      best[j].push([unseen(s.x, s.z, px, pz) ? d * 4 : d, s.x, s.z, s.yaw, s.y]); pkAN++;
    }
    // [BLDG-A] V62 regional roadside spots now stand beyond the pavement (bake-regional-parking.mjs), some in an apartment yard: a spot
    //   within 2.4 m of any stall drawn there (filled or not) is left out, so it never overlaps the stall's car
    if (AS) {
      const G = new Map(), ck = (x, z) => Mfloor(x / 4) + ',' + Mfloor(z / 4);
      for (const arr of AS.values()) for (const s of arr) if ((s.x - px) ** 2 + (s.z - pz) ** 2 < 32400) { const k = ck(s.x, s.z); (G.get(k) || G.set(k, []).get(k)).push(s); }
      const onStall = (x, z) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const s of G.get((Mfloor(x / 4) + a) + ',' + (Mfloor(z / 4) + b)) || []) if ((s.x - x) ** 2 + (s.z - z) ** 2 < 5.76) return true; return false; };
      if (G.size) for (let j = 0; j < best.length; j++) best[j] = best[j].filter(c => !(c[7] && onStall(c[1], c[2])));
    }
    // [BLDG-A] V48 two yellow school buses (city bus mesh, kind 14 slots, flag 2 = school livery) on each regional school yard within 170 m
    //   when no school run is on: end to end in the 3 m strip between the yard plate's long edge and the track (public/props/school-yards.js:
    //   outer lane line 3 m in), side and heading by a hash of the yard; height = the plate top (box centre + half height). Estimated.
    if (sOff && pkYM?.isInstancedMesh) {
      const M = pkYM.instanceMatrix.array, C = pkYM.instanceColor?.array;
      for (let i = 0; i < pkYM.count; i++) {
        const o = i * 16, sx = Mhypot(M[o], M[o + 1], M[o + 2]), sz = Mhypot(M[o + 8], M[o + 9], M[o + 10]);
        if (sx < 49 || sx > 81 || sz < 27 || sz > 41 || C && !(C[i * 3] > C[i * 3 + 2] * 2)) continue;
        const cx = M[o + 12], cz = M[o + 14]; if ((cx - px) ** 2 + (cz - pz) ** 2 > 40000) continue;
        const ux = M[o] / sx, uz = M[o + 2] / sx, top = M[o + 13] + Mhypot(M[o + 4], M[o + 5], M[o + 6]) / 2, hs = hashSeed(Mround(cx), Mround(cz)), sd = hs < 0.5 ? 1 : -1, q = sd * (sz / 2 - 1.5);
        for (const p of [-6.9, 6.9]) {
          const x = cx + ux * p - uz * q, z = cz + uz * p + ux * q, d = (x - px) ** 2 + (z - pz) ** 2;
          if (d < 28900) best[14].push([unseen(x, z, px, pz) ? d * 4 : d, x, z, Matan2(ux, uz) + (hs * 4 % 1 < 0.5 ? 0 : Math.PI), top, 2]);
        }
      }
    }
    // [BLDG-B] rest area traffic: the actors of the rest area lots within 220 m (traffic-ext/rest-stops.js) take parked slots first
    if (krN && RST) for (const a of RST.want(scene?.userData?.restLots, px, pz, simTime, hr === hr ? hr : 12)) best[a.j]?.push([-1, a.x, a.z, a.yaw, undefined, 0, a]);
    // [BLDG-A] V56 station and market lot actors (traffic-ext/lot-gates.js) within 260 m take parked slots first too
    // [BLDG-A] V58 plus the drawn fuel forecourts (traffic-ext/fuel-stations.js api.drawn, both station sets): cars pulling in to the pumps
    if (krN && LG) { const g = globalThis.__game; LG.setFuel([...(g?.fuelStations?.drawn?.() || []), ...(g?.fuelStationsOsm?.drawn?.() || [])]); }
    if (krN && LG) for (const a of LG.want(px, pz, simTime, hr === hr ? hr : 12)) best[a.j]?.push([-1, a.x, a.z, a.yaw, undefined, 0, a]);
    parked.length = 0;
    best.forEach((a, j) => {
      const im = pkIM[j]; if (!im) return;
      a.sort((p, q) => p[0] - q[0]);
      const lim = PK_N + (j <= 5 || j === 9 ? PK_A : 0) + (j === 14 ? PK_DEPOT : 0), use = j === 14 && a.some(c => c[8]) || AS?.size && j <= 5 || krN && j === 9 ? lim : PK_N;
      for (let i = 0; i < lim; i++) {
        const c = i < use ? a[i] : null;
        // [BLDG-A] share car (V34): generic livery [white, stripe, pattern 6] (traffic-meta shareLivery) by stall position; a slot that held one
        // gets its own colour back (only those: other code paints some slots, e.g. regional taxi colours by city)
        const sh = c?.[5] === 1 && TM.shareLivery, ci = (im.pk0 + i) * 3, C = im.instanceColor.array, was = im.pkS?.[i];
        if (sh) { packLiv(im, im.pk0 + i, [...TM.shareLivery[(Mround(c[1]) + Mround(c[2])) & 1], 6]); im.instanceColor.needsUpdate = true; (im.pkS ||= new Uint8Array(lim))[i] = 1; }
        else if (was) { im.pkS[i] = 0; C[ci] = im.pkC[ci]; C[ci + 1] = im.pkC[ci + 1]; C[ci + 2] = im.pkC[ci + 2]; im.instanceColor.needsUpdate = true; }
        if (!c) { setM(im, im.pk0 + i, 0, -9999, 0, 0, 0, _zeroScale); continue; }
        // [BLDG-B] a rest area actor: bound to this slot, posed every frame by restPose
        if (c[6]) { const a = c[6]; a.im = im; a.i = im.pk0 + i; parked.push(a.pk ||= { motion: new Float64Array(14), len: j === 11 ? 12.4 : j === 7 ? 8.4 : j === 6 ? 5.1 : j === 4 ? 3.6 : 4.7, wid: j === 11 ? 2.5 : j === 7 ? 2.4 : 1.85, edge: PKE, model: im.name }); restPose(a); continue; }
        // [BLDG-A] V46 depot buses in the city's livery (a third reversed, like the running buses); the generic set before the regional plan
        // [BLDG-B] parked buses are empty: livery pattern + 16 keeps the windows dark at night; school buses + 32 blank the LED sign
        //   (scripts/patches/parked-bus-dark.mjs)
        if (j === 14) { const L = c[5] === 2 ? SCHOOL_LIV : krBL || LIV.generic[i % LIV.generic.length], F = c[5] === 2 ? 48 : 16; packLiv(im, im.pk0 + i, i % 3 || c[5] === 2 ? [L[0], L[1], L[2] + F] : [L[1], L[0], L[2] + F]); im.instanceColor.needsUpdate = true; }
        const [, x, z, yaw, ay] = c, r = ay === undefined ? coll?.roadAt?.(x, z, heightAt(x, z) + 1.5) : 0, y = ay ?? (r > -1e8 ? r : heightAt(x, z)), m = new Float64Array(14);
        m[4] = x; m[5] = y; m[6] = z; m[7] = Msin(yaw); m[8] = Mcos(yaw); m[9] = yaw;
        setM(im, im.pk0 + i, x, y, z, 0, yaw); if (ay !== undefined && j <= 5) pkAP++;
        parked.push({ motion: m, len: j === 11 || j === 14 ? 12.4 : j === 12 || j === 13 ? 9.8 : j === 7 ? 8.4 : j === 8 ? 4.6 : j === 6 ? 5.1 : j === 4 ? 3.6 : j > 9 ? 2 : 4.7, wid: j === 11 || j === 12 || j === 14 ? 2.5 : j === 13 ? 5.2 : j > 9 ? 0.8 : j > 6 && j < 9 ? 2.4 : 1.85, edge: PKE, model: im.name });
      }
      im.instanceMatrix.needsUpdate = true;
    });
    if (krN && RX?.createTaxiRanks) (taxiRk ||= RX.createTaxiRanks()).set(best[9].slice(0, PK_N + PK_A), rkCtx);
    else if (taxiRk) taxiRk.set([]);
  }

  // [BLDG-A] V52 tpFresh: 2 after initSpawn (start, teleport), counted down by each update; while above 0 the update takes off agents
  //   that initSpawn placed before their off state was known (a teleport into a regional night put every car on the road, 2.5 times
  //   the night density, the off ones near the player lingering for a minute)
  // [BLDG-A] V53 vanEve: evening home-delivery weight near Busan and Daegu homes (traffic-ext/freight.js homeAt), 0 elsewhere
  let respawnBudget = 0, rushH = NaN, cyc = null, cycS = null, cycSP = null, tpFresh = 0, vanEve = 0, vanWas = 0;
  const entryKey = (e, lane) => e.id * 8 + (e.ys && e.ow || e.kr && !e.ow && e.w >= 10 ? lane : 0);
  const sirs = [], entS = new Map(), entV = new Map(), circulating = new Set();
  function update(dt, playerPos, playerCarPos, npc) {
    curbBudget = 40;
    uNight.value = todN(); uVSnow.value = vSnowOf();
    if (playerPos) setFarLod(st?.mode === 'fly' && playerPos.y - heightAt(playerPos.x, playerPos.z) > 60, playerPos.x, playerPos.z);
    if (!edges.length || !playerPos || (st?.mode === 'fly' && st.flyVel?.lengthSq?.() > 784)) {
      wanted.interrupt();
      return playerPos && syncHi(playerPos.x, playerPos.z);
    }
    simTime += dt; ramCd -= dt; if (npc) npc.pedGo = pedGo; if (tpFresh) tpFresh--;
    const px = playerPos.x, py = playerPos.y, pz = playerPos.z;
    const north = inNorth(px, pz);
    pursueX = px; pursueZ = pz;
    refreshViaducts(px, pz);
    const cc = lightTag();
    if ((lightRefreshT += dt) >= 0.25 || uNight.value !== lastLightNight) {
      if (lightRefreshT >= 0.25) lightRefreshT = 0;
      nightFlash = RX?.flashOn?.(globalThis.__game?.hour ?? globalThis.__game?.clockH?.()) ? 1 : 0;
      const fk = nightFlash && `${perfN.graph},${edges.length},${lights.length},${realSignalsLoaded}`; // 길이나 신호가 바뀌면 교차로를 다시 고름
      if (fk && flT !== fk) { flT = fk; RX.flashLights(edges, lights); }
      // [BLDG-B] the regional graph checks chunk commits itself (its own cheap guard): a real-signal tile landing near Seoul calls
      // refreshNearbyLights, which took the commit tag, so the chunks committed meanwhile never built a regional graph
      // (Gwangmyeong station 2026-12-13: no regional edges, 0 cars)
      const g0 = perfN.graph;
      refreshRegional(px, pz, npc);
      if (perfN.graph !== g0 || !(Mhypot(px - lastLightPx, pz - lastLightPz) <= 100) || cc !== lastLightCommit) {
        lastLightPx = px; lastLightPz = pz; refreshNearbyLights(px, pz); refreshViaducts(px, pz, 1);
      }
      if (krN && (scene?.userData?.xsV | 0) !== krV) regionalBuses();
      updateLightColors();
    }
    for (let i = 0; i < obUsed.length; i++) obUsed[i].length = 0;
    obUsed.length = 0; OBH.fill(0); obN = 0;
    if (obGrid.size > 4000) obGrid.clear();
    const lvl = wanted.level, drive = st?.mode === 'drive' && playerCarPos && !st.car?.raceLock, car = drive ? st.car : null;
    refreshParked(px, pz);
    if (car) for (const q of parked) if ((q.motion[4] - px) ** 2 + (q.motion[6] - pz) ** 2 < 64) collidePlayerCar(q, car);
    sirs.length = 0; entS.clear(); entV.clear(); circulating.clear();
    for (let i = 0; i < agents.length; i++) {
      const ag = agents[i];
      if (!ag.active || !ag.edge) continue;
      if (ag.sr || ag.pursuit) sirs.push(ag);
      // 진입 차량은 약 2초 안에 합류점에 닿을 회전 차량에 양보한다.
      if (ag.edge.ring) markCirculating(ag, circulating);
      if (ag.edge.kr) rush.note(ag, simTime, jamP);
      const key = entryKey(ag.edge, ag.lane), rs = ag.motion[0] - ag.len * 0.5; if (!(entS.get(key) <= rs)) { entS.set(key, rs); entV.set(key, ag.motion[2] > 0 ? 0 : ag.motion[1]); }
      if (ag !== ridingAgent) addOb(ag.motion[4], ag.motion[5], ag.motion[6], 0, 0, ag);
    }
    if (npc) for (const list of [npc.active, npc.crowd, npc.ambOb]) if (list) for (let i = 0; i < list.length; i++) {
      const a = list[i];
      if (!a || a.ab || !(Mabs(a.x - px) < 450 && Mabs(a.z - pz) < 450)) continue;
      // 걷는 속도는 지난 프레임 위치와의 차이로 잰다(앞길로 걸어오는 사람을 차가 미리 본다).
      const fresh = simTime - a._obT < 0.25 && dt > 0, vx = fresh ? (a.x - a._obX) / dt : 0, vz = fresh ? (a.z - a._obZ) / dt : 0;
      a._obT = simTime; a._obX = a.x; a._obZ = a.z;
      addOb(a.x, a.y ?? py, a.z, 0.45, coll?.sidewalkAt?.(a.x, a.z) > -1e8 ? 4 : 1, a, vx, vz);
    }
    // [BLDG-B] regional taxi ranks (traffic-ext/regional.js createTaxiRanks), after the citizens are in the grid
    if (taxiRk && krN) { rkPX = px; rkPZ = pz; taxiRk.frame(dt, simTime, rkCtx); }
    // [BLDG-B] regional rest area traffic (traffic-ext/rest-stops.js): cars and coaches in and out of the lots, trucks overnight
    if (krN && !tollLoad) tollLoad = Promise.all([
      import(/* @vite-ignore */ rxUrl.replace('regional.js', 'toll-plazas.js')),
      fetch(assetUrl('data/korea-highway.json')).then(r => r.ok ? r.json() : null)
    ]).then(([m, data]) => {
      if (data?.tolls?.length && data.cities?.length) tolls = m.createTollPlazas({ THREE, scene, heightAt, coll, lowSpec }, data);
    }).catch(() => {});
    tolls?.update(krN, px, pz, simTime);
    if (krN && !rstP) rstP = import(/* @vite-ignore */ rxUrl.replace('regional.js', 'rest-stops.js')).then(m => { RST = m.createRestStops(); pkX = NaN; }, () => {});
    if (RST && krN) { const g = globalThis.__game?.hour; rsPX = px; rsPZ = pz; RST.frame(dt, simTime, g ?? (rushH === rushH ? rushH : 12), rsCtx); }
    // [BLDG-A] V56 station and market lot traffic (traffic-ext/lot-gates.js): cars in and out of the lot gates; the movers on the kerb
    //   lane go into the obstacle grid (kind 1, three points along the body) so the traffic behind slows and waits
    if (krN && !lgP) lgP = Promise.all([import(/* @vite-ignore */ rxUrl.replace('regional.js', 'lot-gates.js')), fetch(assetUrl('data/lot-gates.json')).then(r => (r.ok ? r.json() : null))]).then(([m, d]) => { if (d?.lots?.length) { LG = m.createLotGates(d, { THREE, scene: root, heightAt }); pkX = NaN; } }, () => {});
    if (LG && krN) {
      const g = globalThis.__game?.hour; lgPX = px; lgPZ = pz; LG.frame(dt, simTime, g ?? (rushH === rushH ? rushH : 12), lgCtx);
      for (const a of LG.onRoad()) { const y = a.pk?.motion[5] ?? py, fx = Msin(a.yaw), fz = Mcos(a.yaw); for (const t of [-1.6, 0, 1.6]) addOb(a.x + fx * t, y, a.z + fz * t, 1, 1, a); }
    }
    // [BLDG-A] level crossing warning (props-ext/level-crossings.js via the trains): cars wait short of the track (Road Traffic Act art. 24), no horn, no recycle
    //   an open crossing (RS): every car stops once short of it and looks (art. 24 (1)), then goes on for RS_GO s; lights-on runs do not
    if (krN) { const A = scene?.userData?.trainsApi?.(); for (const p of A?.shut?.() || []) addOb(p[0], p[1], p[2], 4, 1, RL); for (const p of A?.open?.() || []) addOb(p[0], p[1], p[2], 4, 1, RS); }
    if (!ridingAgent) {
      if (car) addOb(playerCarPos.x, playerCarPos.y, playerCarPos.z, 2.2, 3, null);
      else if (st?.mode !== 'fly') addOb(px, py, pz, 0.5, 2, null);
    }
    if (car && !apP) apLoad();
    if (APM?.on) { if (car) APM.update(dt); else APM.set(false); } else APM?.idle();
    respawnBudget = 6;
    pursueY = py;
    settle = !!lvl && (drive ? Mabs(car.speed) < 1.6 && !car.raceMode : st?.mode === 'walk' && st.onGround !== false && !st.seat && !ridingAgent);
    let stopped = null, nearestStop = 9, chaseD = Infinity;
    // 시간대별 교통량: 밤에는 승용차 58%, 낮에는 84%, 출퇴근(아침,노을)에는 전부. 끄는 차는 멀리 있을 때만 사라진다.
    let dn = TM.todDens?.[globalThis.__game?.env?.tod] ?? 1;
    // [BLDG-B] Seoul on Saturdays, Sundays and public holidays: the same weekend road curve as the regional cities (RX.RUSH_SHARE_WE,
    //   estimated) over the weekday one at this hour scales the time of day density (quiet weekend mornings, fuller afternoons)
    if (!krN && RX?.weekdayNow) { const wd = RX.weekdayNow(); if (wd === 0 || wd === 6) { const H = globalThis.__game?.hour ?? globalThis.__game?.clockH?.() ?? RX.TOD_HOUR?.[globalThis.__game?.env?.tod] ?? 12.5; dn *= RX.rushDensity(H, wd) / Mmax(0.05, RX.rushDensity(H)); } }
    // 서울 시각: 조명 시간대 값(todDens: 밤 .58은 20시부터 새벽까지, 아침 1은 6시부터 10시까지 하나)을 게임 시각(__game.hour, 없으면 게임
    //   시계)으로 나눔: 지방과 같은 시간 곡선(RX.rushDensity, 추정)의 그 시간대 대표 시각(TOD_HOUR) 대비 비를 곱하고 1을 넘지 않음. 새벽 3시는
    //   밤 9시보다 훨씬 한산, 아침 6시는 8시보다 한산. 지방처럼 늦은 밤 택시, 화물 몫(nightShare)도 씀
    sNight = false;
    const tod0 = globalThis.__game?.env?.tod, sH = globalThis.__game?.hour ?? globalThis.__game?.clockH?.();
    if (!krN && RX?.rushDensity && Number.isFinite(sH) && RX.TOD_HOUR?.[tod0] != null) { dn = Mmin(1, dn * RX.rushDensity(sH) / Mmax(0.05, RX.rushDensity(RX.TOD_HOUR[tod0]))); sNight = true; }
    // 서울 수능일 아침: 10시 출근으로 늦은 출근 흐름 (regional.js suneungH, 추정)
    if (!krN && RX?.suneungDay?.()) { const H = globalThis.__game?.hour ?? globalThis.__game?.clockH?.() ?? RX.TOD_HOUR?.[globalThis.__game?.env?.tod] ?? 12.5; dn *= RX.rushDensity(H, 3, true) / Mmax(0.05, RX.rushDensity(H, 3, false)); }
    // [BLDG-B] regional cities: density by in-game hour (traffic-ext/regional.js rushDensity): __game.hour (debug override), else the
    // citizens' life clock, else the hour of the lighting preset
    const wd = krN ? RX?.weekdayNow?.() : undefined;
    if (north) { rushH = trafficHour(npc); dn = rushH >= 6 && rushH < 21 ? .18 : .06; }
    else if (krN && RX?.rushDensity) { rushH = trafficHour(npc); dn = RX.rushDensity(rushH, wd);
      if (tolls) dn = tolls.adjustDensity(dn, rushH, wd);
    }
    // [BLDG-B] Seollal and Chuseok holidays: emptier city roads (traffic-ext/regional.js lunarRoads, estimated)
    if (!north && RX?.lunarRoads) dn *= RX.lunarRoads(krN > 0);
    // 눈 오는 날 통행량이 준다 (regional.js snowRoads: 평일 0.942, 주말 0.887)
    if (!north && RX?.snowRoads) dn *= RX.snowRoads();
    // 여름 휴가 절정에는 시내 교통량이 준다 (regional.js summerRoads 0.94, 서울시 2018)
    if (!north && RX?.summerRoads) dn *= RX.summerRoads();
    if (!north && RX?.planRoads) dn *= RX.planRoads(); // 미세먼지 비상저감조치 날 (regional.js planRoads)
    // 실황이 없으면 평년 날씨의 길 상태(W.climRoad: 평년 비 뒤 젖은 길, 영하면 얼어붙음, 쌓인 눈)
    { const W = globalThis.__game?.weather; const L = W?.climRoad || (W?.liveOn ? W.liveData : null); wetK = RX?.wetSpeed ? RX.wetSpeed(W?.mode, L, !!W?.foggy) : 1; brK = RX?.bridgeSpeed ? RX.bridgeSpeed(W?.mode, L, !!W?.foggy) : wetK; /* 다리 위 먼저 어는 길 */ /* 안개도(fogSpeed) */ hdK = wetK >= 1 ? 1 : wetK > .5 ? 1 / 1.5 : 1 / 3; hbK = brK >= 1 ? 1 : brK > .5 ? 1 / 1.5 : 1 / 3; }
    // [BLDG-A] V36 regional night buses: 23:00 to 05:00 only the night lines (krNR) and RX.NIGHT_BUS_N buses run
    nbOn = krN > 0 && !!krNR?.size && !!RX?.nightBus?.(rushH);
    // line numbers follow the service: buses already on a night line when it starts or ends, or when the night lines are planned again
    // the bus the player rides keeps its label (the boarding toast and the ride card name it)
    if (nbOn !== nbWas) { nbWas = nbOn; for (const a of agents) if (a.isBus && a.active && a.edge && a !== ridingAgent) busLine(a, a.edge); }
    // Update once per service change, including the half-hour start and
    // weekend overrides. Don't turn off a nearby bus just for its slot ID.
    const limit = !north && krN && !nbOn && rushH === rushH && RX?.setDayRoster ? RX.busesOut(busN,rushH,wd,plK**.5) : -1;
    const period = krN && rushH === rushH ? Mfloor(rushH) * 10 + (wd ?? 0) : -1;
    if (limit !== dayLimit || krN && period !== bhWas) {
      if (limit >= 0 && limit !== dayLimit) RX.setDayRoster(cityBuses,limit,ridingAgent,a =>
        (a.motion[4]-px)**2 + (a.motion[6]-pz)**2 <= 40000 || !canRetire(a,px,pz));
      dayLimit = limit;
      bhWas = period;
      for (const a of cityBuses) if (a.active && a.edge?.kr && a !== ridingAgent) busLine(a,a.edge);
    }
    // [BLDG-B] Friday and Saturday nights in the regional downtowns: every taxi runs (traffic-ext/nightlife.js via regional.js nightTaxi)
    // 비 오는 날 다니는 택시가 조금 준다 (regional.js taxiWx s, 서울 택시 리포트)
    const dnT = north ? dn * .3 : (krN && RX?.nightTaxi ? Mmax(dn, RX.nightTaxi(px, pz, rushH, manifest.origin)) : dn) * (RX?.taxiWx ? RX.taxiWx(wd).s : 1) * (krN && RX?.taxiSido ? RX.taxiSido(px, pz, manifest.origin) : 1);
    // [BLDG-A] V52 regional night mix (traffic-ext/regional.js nightShare): taxis and trucks run in larger shares, private cars in a smaller one.
    //   dnW = share / dn divides the agent's hash in the off test below (hash / w > dn is hash > share; a taxi on a Friday or
    //   Saturday nightlife night compares with dnT, so the two taxi boosts multiply)
    const dnW = k => ((krN || sNight) && RX?.nightShare && dn > 0 ? RX.nightShare(k, dn, !krN) / dn : 1) * (krN && FX?.vanW ? FX.vanW(k, rushH) : 1);
    // [BLDG-A] V53 evening parcel rounds: box vans and 1 t trucks run in vanW times their share near Busan and Daegu homes (dnW)
    vanEve = !north && krN && FX?.homeAt ? Mmax(FX.homeAt(rushH), FX.moveAt?.(rushH) || 0) : 0; // and moving-day trucks by day (freight.js moveAt)
    // [BLDG-A] V65 when the evening rounds start (or the home data arrives after a teleport, which placed every car before FX loaded),
    //   the box vans and 1 t trucks out of view are placed again, so most of them start on a residential street near homes (spawnAgent)
    if (vanEve > 0 && !(vanWas > 0)) for (let i = 0; i < agents.length; i++) { const a = agents[i]; if ((a.kind === 'kcar_box' || a.kind === 'truck') && !a.fz && a !== ridingAgent && (!a.active || unseen(a.motion[4], a.motion[6], px, pz))) spawnAgent(a, px, pz, i + 1 + Mfloor(simTime)); }
    vanWas = vanEve;
    // [BLDG-B] congestion level of the hour for the junction zones (advanceAgentSpeed)
    jamL = !north && krN && RX?.jamLevel ? RX.jamLevel(rushH, wd) : 0;
    jamP = jamL > 0.3 && RX.jamZone(px, pz, manifest.origin) > 0;
    jamA = jamL > 0.3 && krJA.length > 0 && !!RX.artCity?.(px, pz, manifest.origin);
    jamR = jamL > 0.3 && krJR.some(e => Mabs(e.mx - px) < RX.RAMP_NEAR && Mabs(e.mz - pz) < RX.RAMP_NEAR);
    // [BLDG-B] the flight level near an airport (0 elsewhere)
    airL = krAP.length && RX.airportNear?.(px, pz, manifest.origin) ? RX.airLevel(rushH) : 0;
    // [BLDG-B] riverside cyclists in regional cities (traffic-ext/cyclists.js, loaded on first use)
    if (krN && RX?.cyclists) (cyc ||= RX.cyclists({ THREE, scene, heightAt, unseen, lowSpec, graph, origin: manifest.origin })).update(dt, px, pz, rushH, simTime);
    // 서울 자전거: 한강공원 자전거길(OSM 길)과 길 자전거(서울 몫), 지방과 같은 모형과 규칙, 게임 시각 (traffic-ext/cyclists-city.js seoulCyclists)
    if (!krN && !cycSP) cycSP = import(/* @vite-ignore */ rxUrl.replace('regional.js', 'cyclists-city.js')).then(m => { if (!disposed) cycS = m.seoulCyclists({ THREE, scene, heightAt, unseen, lowSpec, graph, origin: manifest.origin }); }, () => {});
    if (cycS) { if (krN) { if (cycS.stats.riding || cycS.stats.city.riding) cycS.update(dt, 1e9, 1e9, 12, simTime); } else cycS.update(dt, px, pz, trafficHour(npc), simTime); }
    // [BLDG-A] regional freight zones (traffic-ext/freight.js: container trucks Busan ports to the Gyeongbu, mixers and dumps near sites)
    if (krN && !fxP) fxP = import(/* @vite-ignore */ rxUrl.replace('regional.js', 'freight.js')).then(m => { FX = m.createFreight({ assetUrl, origin: manifest.origin, region: (la, lo) => streamer?.korea?.detectRegion?.(la, lo) }); }, () => {});
    const siteKeys = pkL?.['site-veh'] ?? null;
    FX?.update(px, pz, siteKeys);
    // 서울 도로 공사(지방과 같은 규칙: 공사장 옆 큰길 바깥 차로 막기, 평일 낮, 비 눈 쉼, 겨울 굴착 금지): 공사장 자리는 같은 site-veh 타일
    if (!krN && !fxsP && manifest?.origin) fxsP = import(/* @vite-ignore */ rxUrl.replace('regional.js', 'freight.js')).then(m => { FXs = m.createFreight({ assetUrl, origin: manifest.origin, region: () => null }); }, () => {});
    if (!krN) FXs?.update(px, pz, siteKeys);
    const fxW = krN ? FX : FXs;
    if (fxW && !rwP) rwP = import(/* @vite-ignore */ rxUrl.replace('regional.js', 'roadworks.js')).then(m => { RW = m.createRoadworks({ THREE, scene }); }, () => {});
    if (RW && fxW) { rwX = px; rwZ = pz; RW.update(dt, px, pz, rushH === rushH ? rushH : trafficHour(npc), fxW.sites, rwCtx); }
    if (!srP) srP = import(/* @vite-ignore */ rxUrl.replace('regional.js', 'school-runs.js')).then(m => { SR = m.createSchoolRuns(); srM = m; }, () => {});
    if (SR) { srX = px; srZ = pz; SR.update(dt, simTime, px, pz, rushH === rushH ? rushH : trafficHour(npc), srCtx); } /* 서울은 어린이보호구역 학교 */
    // 서울도 같은 쓸기, 제설(눈), 물청소(폭염) 차(서울시 도로 청소 차량 운영, 시각과 몫은 지방과 같은 추정)
    if (!nsP) nsP = import(/* @vite-ignore */ rxUrl.replace('regional.js', 'night-services.js')).then(m => { NS = m.createNightServices({ THREE, scene }); }, () => {});
    if (NS) { nsX = px; nsZ = pz; NS.update(dt, simTime, px, pz, rushH === rushH ? rushH : trafficHour(npc), nsCtx); } /* 서울은 rushH가 없어 게임 시각 */
    // [BLDG-B] intercity express coach routes on the expressways (traffic-ext/intercity.js); due starts once a frame
    if (krN && !icP) icP = import(/* @vite-ignore */ rxUrl.replace('regional.js', 'intercity.js')).then(m => { IC = m.createIntercity({ origin: manifest.origin }); if (krN) regionalBuses(); }, () => {});
    icDue = krN && IC ? IC.due(simTime, rushH === rushH ? rushH : globalThis.__game?.hour ?? 12) : null;
    if (krN && !tbP) tbP = import(/* @vite-ignore */ rxUrl.replace('regional.js', 'terminals.js')).then(m => { TB = m.createTerminals(); if (krN) regionalBuses(); }, () => {});
    if (TB) { if (krN) TB.update(simTime, rushH, px, pz, scene); else if (scene?.userData?.tb?.length) scene.userData.tb = []; }
    // [BLDG-A] regional emergency runs (traffic-ext/emergency.js): a fire station or emergency hospital near the player sends one of the
    // ambulance or fire engine agents out with lights now and then
    if (krN && !emP) emP = import(/* @vite-ignore */ rxUrl.replace('regional.js', 'emergency.js')).then(m => { EM = m.createEmergency({ assetUrl }); }, () => {});
    // 서울도 같은 출동 규칙(거점은 서울 소방서, 119안전센터: emergency.js seoulBases)
    if (!krN && !emsP && manifest?.origin) emsP = import(/* @vite-ignore */ rxUrl.replace('regional.js', 'emergency.js')).then(m => { EMs = m.createEmergency({ assetUrl, bases: Promise.resolve().then(() => fetch(assetUrl('data/seoul-emergency.json'))).then(r => (r.ok ? r.json() : null)).then(j => m.seoulBases(j, manifest.origin)) }); }, () => {});
    const emW = north ? null : krN ? EM : EMs, emR = emW?.due(simTime, px, pz);
    if (emR) emW.done(emR, launchEmg(emR, px, pz));
    // 서울 밤 버스: 막차 뒤 1~4시에는 심야버스 몫(약 2%)만 (regional.js seoulBusShare). 게임 시각은 __game.hour, 없으면 게임 시계
    // 일 없이 다니는 순찰차는 절반, 구급차, 소방차는 4분의 1만(예전: 늘 다 다녀 도심 500 m 안 61대 가운데 경찰차 4대, 6.5 %; 실제 순찰차는
    //   도로 위 차의 1 % 아래, 추정. 순찰차는 단속 놀이 때문에 절반 남김). 쫓는 경찰차와 출동 중인 차는 그대로
    // 지방 자리 몫: 길이 적은 시골일수록 차가 적다 (regional.js placeK, 2초마다). 시간표 고속버스와 구역 차(fz)는 빼고, 시골 오토바이는 차와 같이(차 가운데 몫은 그대로)
    if (north || !krN) plK = 1; else if (RX?.placeK && (plT -= dt) <= 0) { plT = 2; plK = RX.placeK(edges, px, pz, manifest.origin); }
    const sBus = !krN && RX?.seoulBusShare ? RX.seoulBusShare(globalThis.__game?.hour ?? globalThis.__game?.clockH?.()) : 1;
    for (let i = 0; i < agents.length; i++) {
      const ag = agents[i], m = ag.motion, d2 = (m[4] - px) ** 2 + (m[6] - pz) ** 2;
      const edge = ag.active ? ag.edge : null;
      ag.honkCd -= dt;
      const wasPursuit = ag.pursuit;
      ag.pursuit = ag.police && lvl > 0 && (lvl >= 2 || (ag.slot & 1) === 0);
      const far = ag.isBus || ag.hw ? 490000 : ag.pursuit || ag.run ? 810000 : 302500;
      // Only visual traffic in KP. No KR fleet, service timetables or district densities.
      ag.off = north ? ag.c0 || ag.hw || ag.isBus || ag.ic || ag.fz || ag.emg || ag.police && !ag.pursuit ||
        (!ag.pursuit && (ag.slot * .618 + ag.kind.length * .37) % 1 > (ag.kind === 'taxi' ? dnT : dn))
        : ag.c0 || sBus < 1 && ag.isBus && !krN && ag !== ridingAgent && !ag.c0 && ((ag.slot * 0.6180339887 + 0.29) % 1) >= sBus || ag.fz && ag.fz !== 'sweep' && !FX?.on(ag.fz, px, pz, rushH, ag.slot) || ag.fz === 'school' && !SR?.on() || ag.kind === 'garbage' && krN > 0 && !NS?.on('garbage') || ag.fz === 'sweep' && !NS?.on('sweep') || ag.hw && !ag.ic && krN > 0 && TB && !TB.on() || ag.ic && !(krN > 0 && IC?.any()) || ag.isBus && krN > 0 && !krR.length || ag.isBus && nbOn && ag.bi >= RX.NIGHT_BUS_N || ag.isBus && dayLimit >= 0 && ag.dayOff || !ag.isBus && !ag.ic && !ag.police && !ag.emg && !(krN > 0 && (ag.kind === 'garbage' || ag.fz === 'sweep')) && Mmin(0.9999, ((ag.slot * 0.618 + ag.kind.length * 0.37) % 1) / dnW(ag.kind)) % 1 > (ag.kind === 'taxi' ? dnT : dn) * (ag.hw || ag.fz && ag.fz !== 'rural' ? 1 : plK) || (ag.police && !ag.pursuit || ag.emg && !ag.sr) && (ag.slot * 0.618 + 0.41) % 1 > plK * (ag.police ? 0.5 : 0.25);
      // [BLDG-B] intercity coaches: not thinned by the traffic level (!ag.ic above: the timetable sets them; gpu-a shots-1213-j 1 by Daejeon,
      // slot 5 was off by the level hash all day). One that turns back (heading against its heading when it came in: a U-turn where the
      // loaded graph ends; by Daejeon one coach went to and fro on an 845 m edge for 7 min and held its slot) is retired out of view
      if (ag.ic && ag.active && !ag.respawn && m[1] > 3) {
        if (ag.icN !== ag.spawnN) { ag.icN = ag.spawnN; ag.icHx = m[7]; ag.icHz = m[8]; } else if (m[7] * ag.icHx + m[8] * ag.icHz < -0.5) ag.respawn = 1;
      }
      if (ag.off && !ag.active) continue;
      // [BLDG-A] V36: a night bus still on a day line moves onto a night line when out of sight (respawn: night-line spawn edge, route pick)
      // an off bus near the player goes too (off agents otherwise leave only beyond 200 m)
      if (nbOn && ag.isBus && ag.active && ag.edge?.kr && (ag.off || !krNR.has(ag.krt)) && !ag.respawn) ag.respawn = 1;
      // [BLDG-B] a regional bus out of service (the evening timetable thins the fleet) 200 m or more away (the off distance above) goes
      //   back even in view: off buses left only out of view, and one standing in an evening queue on a Dunsan arterial 247 to 261 m away
      //   stayed in service at 21:30
      if (ag.isBus && ag.off && ag.active && ag.edge?.kr && !ag.respawn && d2 > 40000) ag.respawn = 2;
      // [BLDG-B] rush hour queues: with the player near a congestion zone, a car 150 m away off the zone's core approaches is sent back
      // (when out of view) about once a JAM_RECYCLE s at full level, and starts in a queue (pickSpawnEdge, regional.js)
      if ((jamP || jamA || jamR) && ag.active && !ag.respawn && !ag.isBus && !ag.hw && !ag.police && !ag.emg && !ag.fz && (!ag.edge?.jc || !ag.edge?.jb && !ag.run && !ag.hl && !ag.sr && ag.bx>=0 &&
          m[1]>2 && (m[4]-px)*m[7]+(m[6]-pz)*m[8]>0 && ag.edge.L - m[0] > stopRem(ag.edge)+ag.len) && !ag.edge?.ju && !ag.edge?.ja && !ag.edge?.jr && d2 > 22500 && simTime > (ag.jrT || 0) && (ag.bx < 0 || ag.edge?.el !== ag.bx && ag.motion[0] > (lights[ag.bx]?.[7]||0) + ag.len)) {
        ag.jrT = simTime + RX.JAM_RECYCLE * 0.5; if (jamP && canRetire(ag,px,pz) || hashSeed(ag.slot, Mfloor(simTime)) < jamL * 0.5) ag.respawn = ag.jrF = 1;
      }
      // 3은 운전 가능한 차로 즉시 교체된 원본 인스턴스다.
      const retire = ag.respawn || ag.blockRecycle;
      // 심야 운행이 끝난 차가 다른 차량에 막혀 신호 한 주기 넘게 멈췄으면
      // 150 m 안쪽에서도 회수한다. 30 m 이내와 화면 안(inShot)은 보호한다.
      const nightOff = ag.off && ag.edge?.kr && dn < .3 &&
        (d2 > 22500 || d2 > 900 && ag._who === 0 && ag.blockT > CYCLE_DIAG);
      if (!ag.active || !ag.edge || tpFresh && ag.off || ag.respawn === 3 || d2 > 810000 ||
          (d2 > far || nightOff || retire > 1 || (ag.off && (d2 > 40000 || ag.isBus && ag.edge?.kr) || retire) && unseen(m[4], m[6], px, pz) ||
           ag.pursuit && !wasPursuit && d2 > 360000) && !inShot(ag)) {
        if (ag !== ridingAgent) {
          // [BLDG-B] an agent whose spawn found no edge (e.g. a regional express coach far from any expressway) waits 1 s before the next
          // try: it retried every frame, each try a spawn edge search, and used up the frame's respawn budget (perf guard 1212)
          if (!ag.active && ag.spT > simTime) continue;
          if (respawnBudget-- > 0) { spawnAgent(ag, px, pz, i + 1 + Mfloor(simTime), ag.pursuit ? PURSUIT_R : undefined); if (!ag.active) ag.spT = simTime + (ag.fz ? 6 : 1); }
          else if (ag.active) { dropHail(ag); ag.active = false; ag.edge = null; writeInstanceMatrix(ag); }
          continue;
        }
      }
      if (!ag.active || !ag.edge) continue;
      // A port truck can spawn before its route data arrives and wait at a light for a full cycle.
      if (ag.fz === 'port' && !ag.pT && FX?.stats.portTerminals) FX.portTrip(ag, m[4], m[6], m[7], m[8]);
      m[3] = Mmax(0, m[3] - dt);
      if (m[2] > 0) {
        // A pause invalidates the old passing gap. Ease back from the actual stop.
        if (ag.swT > 0) { ag.swT = ag.stuckT = 0; ag.shiftE = ag.edge; }
        if (ag.isBus) stepBusDoors(ag, dt, simTime);
        else m[2] = Mmax(0, m[2] - dt);
        m[1] = 0; if (!m[2]) ag.sig = 0;
        writeInstanceMatrix(ag);
      }
      else {
        const e = edge;
        advanceAgentSpeed(ag, e, dt);
        if (m[0] >= e.L) {
          const next = ag.nf === e && ag.nx ? ag.nx : chooseNextEdge(ag, e);
          ag.nf = null;
          if (!next) { if (canRetire(ag, px, pz)) spawnAgent(ag, px, pz, i + Mfloor(simTime * 7)); else m[0] = e.L, m[1] = 0, ag.respawn = 1; continue; }
          // [BLDG-A] a rural motorbike about to leave the village roads (no c4 road goes on) is placed again on one when out of view
          if (ag.fz === 'rural' && next.c < 4 && canRetire(ag, px, pz)) { spawnAgent(ag, px, pz, i + Mfloor(simTime * 7)); continue; }
          // [BLDG-A] a meal-time delivery bike leaving the restaurant streets (next road not within 400 m of a food hub) starts again near one when out of view
          // [BLDG-A] V53 by evening a road near a home cell is a delivery road too (traffic-ext/freight.js mealRoad)
          if (ag.fz === 'meal' && !(FX?.mealRoad ? FX.mealRoad(next.mx, next.mz) : FX?.nearHub(next.mx, next.mz, 400)) && canRetire(ag, px, pz)) { spawnAgent(ag, px, pz, i + Mfloor(simTime * 7)); continue; }
          // [BLDG-A] V42 a downtown tow truck or enforcement car about to leave the downtown streets (a c0/c1 road, or 400 m from a restaurant hub) starts again downtown when out of view
          if (ag.fz === 'down' && (next.c < 2 || !FX?.nearHub(next.mx, next.mz, 400)) && canRetire(ag, px, pz)) { spawnAgent(ag, px, pz, i + Mfloor(simTime * 7)); continue; }
          // [BLDG-A] V51 a container truck about to leave the regional c 0..2 roads of the port corridors starts again in them when out of view
          if (ag.fz === 'port' && !FX?.edgeOk('port', next) && canRetire(ag, px, pz)) { spawnAgent(ag, px, pz, i + Mfloor(simTime * 7)); continue; }
          if (ag.turn && !ag.pursuit && !ag.sr && next.v !== e.u && laneCount(e) > 1) tlS[0]++, tlS[1] += !laneFits(e, ag.turn, ag.lane, laneCount(e));
          if (ag.hl?.a) ag.hl.s -= e.L;
          if (ag.isBus) ag.servedStop = false;
          ag.rampExit = e.ys && next;
          m[0] = Mmax(0, m[0] - e.L); ag.edge = next; const pl = ag.lane; ag.lane = pickLane(ag, next, 1, e); if (next.rw) RW.spawn(ag, next, m[0], pl); ag.pt = ag.turn; ag.rtW = ag.turn = 0; if (ag.cv) ag.cv[7] = 1;
        }
        ag._fd = d2 > 62500; updateAgentPose(ag, d2 < 810000, dt);
      }
      if (ag.isBus) displays.update(ag.bi, shNo(ag), shName(ag));
      if (ag.pursuit && ag.active && !ag.off && Mabs(m[5] - py) < 2.4) {
        const d = Mhypot(m[4] - px, m[6] - pz);
        chaseD = Mmin(chaseD, d);
        if (settle && m[1] < .6 && m[2] <= 0 && d < 9 && (d < nearestStop || ag === wanted.patrol) &&
            (!stopped || stopped !== wanted.patrol) && clearApproach(m)) {
          stopped = ag; nearestStop = d;
        }
      }
      const sv = (ag.sig && simTime * 1.5 % 1 < 0.5 ? ag.sig : 0) + (ag.brk || m[2] > 0 && ag.sig !== 3 ? 4 : 0) + (ag.sr || ag.pursuit ? (simTime * 3 % 1 < 0.5 ? 8 : 16) : 0);
      // 소수부 = 바퀴 위상(간 거리 / 바퀴 둘레)
      if (m[1] > 0) ag.wp = ((ag.wp || 0) + m[1] * dt / (6.283 * (ag.im.hi?.[1].wR || ag.im.wR))) % 1;
      // 소수부: 바퀴 회전(64단계) + 앞바퀴 조향(32단계, 0.5rad까지).
      const sw = sv + (Mfloor((ag.wp || 0) * 64) + (Mround(ag.sa * 30) + 16) / 32) / 64;
      if (ag.im.sigA[ag.slot] !== sw) ag.im.sigA[ag.slot] = sw, ag.im.sigU = 1;
      if (car && d2 < 64 && ag !== ridingAgent) collidePlayerCar(ag, car);
      if (ag === ridingAgent && st) { st.pos.set(m[4], m[5] + 1.1, m[6]); st.yaw = m[9]; st.vy = 0; st.onGround = true; }
    }
    for (const im of meshList) if (im.sigU) im.sigU = 0, im.geometry.attributes.aSig.needsUpdate = true;
    // [BLDG-B] regional buses at a stop: kerb-side doorways (traffic-ext/regional.js busDoors)
    RX?.busDoors(THREE, scene, agents, simTime);
    if (wanted.tick(dt, chaseD < 120, stopped) && car) {
      APM?.set(false);
      car.speed = 0;
    }
    breakables.update(dt, px, pz);
    for (const im of meshList) im.instanceMatrix.needsUpdate = true;
    syncHi(px, pz);
    if (uNight.value > .05 && !beamsP) beamsP = import(/* @vite-ignore */ rxUrl.replace('regional.js', 'headlamps.js')).then(m => { if (!disposed) beams = m.headlamps(THREE, root, lowSpec, uNight, TM.roadLens, InstancedBufferAttribute); }, () => {});
    beams?.update(agents, px, pz);
    // 추운 날 배기 김(traffic-ext/exhaust.js, 기온은 게임 시각 기온)
    const xT = globalThis.__game?.weather?.liveData?.tempC;
    if (xT < 6 && !lowSpec && !xhP) xhP = import(/* @vite-ignore */ rxUrl.replace('regional.js', 'exhaust.js')).then(m => { if (!disposed) xh = m.exhaust(THREE, root, lowSpec, uNight); }, () => {});
    xh?.update(dt, agents, px, pz, xT);
    const wq = wheelQ.pop(); if (wq) { wq.hi[1] = wq.hiIM.material = wheelMat(glbVehMat, wq.hi[0], wq.name); warmHidden(wq.hiIM); }
  }

  // 자동 주행(Z): 경로,차로 계획,속도 계획(IDM),조향은 번들 밖 public/traffic-ext/autopilot.js. 여기서는 그래프와 신호,장애물 격자만 빌려 준다.
  // chooseNextEdge용 가짜 차(AG)는 목적지 없이 도로를 따라 돌 때 다음 길을 고른다.
  const AG = { motion: new Float64Array(14), slot: 999, len: 4.6, wid: 1.9 };
  let APM = null, apP = null;
  let apEid = -1e6;
  const apHP = { x: 0, y: 0, z: 0 }, apPO = { kind: 0, pk: 1, x: 0, y: 0, z: 0, ref: null };
  const apX = {
    THREE, fleetRoot: () => globalThis.__game?.fleet?.root,
    mkEdge: (c, w, pts) => mkEdge(--apEid, -1, -1, c, w, Float32Array.from(pts)), ways: (x, z, r) => streamer?.roadWaysAround ? streamer.roadWaysAround(x, z, r) : [],
    hit: (x, z, y, r) => (apHP.x = x, apHP.z = z, !!coll?.push?.(apHP, r, y)), road: (x, z) => !coll?.kindAt || coll.kindAt(x, z) === 1,
    st, get edges() { return edges; }, get nodes() { return nodes; }, get lights() { return lights; },
    spec: id => FleetSpecs[id], tb: () => graph.tb, toast: (k, o) => onToast?.(lifeText(k, o)),
    edgesNear: (x, z, f, r) => eachNear(edgeBuckets, Mfloor(x / 250), Mfloor(z / 250), f, r),
    next: e => (AG.motion[5] = st?.car?.pos?.y || 0, chooseNextEdge(AG, e)), turnOf, laneCount, sample: sampleEdgeAt, inBox, stopRem,
    laneOff: (e, l, w, s) => {
      e.cr || e.ys || curbOf(e);
      const A = e.crA, raw = e.crRaw;
      if (!raw) return laneOffset(e, l, w, s);
      e.crA = raw; const v = laneOffset(e, l, w, s); e.crA = A; return v;
    },
    sig: (L, ea) => signalPhaseState(L, simTime, ea, _sigOut).veh,
    flash: L => nightFlash && L?.fl ? 1 : 0,
    crossClear: (L, ea) => signalPhaseState(L, simTime, 1 - ea, _sigOut).veh === SIGNAL_VEH.RED && !_sigOut.ped && !phaseFlash,
    obs: (x, z, r, f) => {
      for (let i = Mfloor((x - r) / OB); i <= Mfloor((x + r) / OB); i++) for (let j = Mfloor((z - r) / OB); j <= Mfloor((z + r) / OB); j++) for (const o of obAt(obKey(i, j)) || []) f(o);
      // 골목,갓길 주차 차량(장애물 격자에 없다)도 멈춘 차로 본다
      for (const q of parked) { const m = q.motion; if ((m[4] - x) ** 2 + (m[6] - z) ** 2 < r * r) { apPO.x = m[4]; apPO.z = m[6]; apPO.y = m[5]; apPO.ref = q; f(apPO); } }
    },
  };
  const apLoad = () => apP ??= import(/* @vite-ignore */ rxUrl.replace('regional.js', 'autopilot.js')).then(m => { APM = m.createAutopilot(apX); }, () => {});
  function autopilot(on, gx, gz) {
    if (APM) return APM.set(on, gx, gz);
    if (on === false) return false;
    apLoad().then(() => APM?.set(true, gx, gz));
    return true;
  }

  if (st?.pos) initSpawn(st.pos.x, st.pos.z);

  // [BLDG-A] V41 shot helper (gpu-a): the nearest active ambulance or fire engine (or police car) to the player runs with its light bar on
  // (or off). Idle emergency vehicles drive with the bar dark (spawn lights 30 %, regional runs every 3 to 5 min from a base 120 to 850 m
  // away), so a night shot of a random ambulance mostly finds it dark. Off turns off the nearest lit one. Returns { kind, d } or null.
  // [BLDG-A] V64 off undoes the last on of that kind first (another one on a call of its own can be nearer by then)
  const srOn = {};
  function siren(kind = 'ambulance', on = true) {
    let best = null, bd = Infinity;
    const was = srOn[kind];
    if (!on && was?.sr && was.active && was.kind === kind) { srOn[kind] = null; was.sr = false; return { kind, d: Mround(Mhypot(was.motion[4] - st.pos.x, was.motion[6] - st.pos.z)) }; }
    for (const ag of agents) if (ag.kind === kind && ag.active && ag !== ridingAgent && st && (on || ag.sr)) { const d = Mhypot(ag.motion[4] - st.pos.x, ag.motion[6] - st.pos.z); if (d < bd) { bd = d; best = ag; } }
    // 쉬는 차가 다 꺼져 있으면(일 없이 다니는 몫) 하나를 플레이어 근처 안 보이는 길에 내보낸다
    if (!best && on && st) { const ag = agents.find(a => a.kind === kind && !a.active && a !== ridingAgent); if (ag) { ag.sr = true; ag.off = false; if (spawnAgent(ag, st.pos.x, st.pos.z, 1 + Mfloor(simTime)) !== false && ag.active) { best = ag; bd = Mhypot(ag.motion[4] - st.pos.x, ag.motion[6] - st.pos.z); } else ag.sr = false; } }
    if (!best) return null;
    best.sr = !!on; srOn[kind] = on ? best : null; if (on) barNow(best);
    return { kind, d: Mround(bd) };
  }
  return {
    siren,
    root, graph, agents, parked, wanted, update, pedLight, pedGo, get restStops() { return RST; }, get lotGates() { return LG; }, autopilot, get autopiloting() { return !!APM?.on; }, get apm() { return APM; }, breakables, setBreakableLayers: l => breakables.setLayers(l), nearestBus, toggleBusRide, readySignals, readySignalGlb, readyBusStops, readyRoadNames, readyIntersections,
    onTeleport(pos) { wanted.interrupt(); ridingAgent = null; lastLightPx = NaN; pkSX = pos.x; pkSZ = pos.z; pkX = NaN; refreshRegional(pos.x, pos.z); initSpawn(pos.x, pos.z); },
    // 간선 끝 신호의 차량 신호값(SIGNAL_VEH), 신호 없으면 -1, 화살표가 있으면 음수 아닌 값에 +2
    tlS,
    vehOf(e) { const L = lights[e?.el]; return L ? signalPhaseState(L, simTime, e.ea, _sigOut).veh + ((L[6] ?? 1) & 1) * 2 : -1; },
    setSimTime(t) { simTime = Number(t) || 0; uNight.value = todN(); updateLightColors(); return simTime; },
    getSignalState() {
      const heads = [];
      for (let i = 0; i < activeHeadCount; i++) {
        const L = headL[i], ax = headA[i], p4 = i * 4, ph = signalPhaseState(L, simTime, ax, { veh: 1, ped: 0 }), rs = rnHead[i] ? [rnHead[i].ko, rnHead[i].en] : roadSigns[headSign[i]];
        heads.push({ x: headPose[p4], y: headPose[p4 + 1], z: headPose[p4 + 2], yaw: headPose[p4 + 3], ax, veh: ph.veh, ped: ph.ped, flags: L[6], offset: L[4], cx: L[0], cz: L[1], roadIdx: headSign[i], roadKo: rs?.[0] || '', roadEn: rs?.[1] || '', roadNums: rnHead[i]?.nums || null, plate: !headHide[i] });
      }
      return { simTime, totalSignals: lights.length, realSignalsLoaded, activeHeads: activeHeadCount, glbSignalReady, heads };
    },
    get cityBuses() { return cityBuses; },
    // seq, i, e, s, loop: the regional route order (planRegionalBuses), the bus's place in it, its edge and distance along it, where the route
    // goes on after its last edge (journey/bus-ride-core.js lists the next stops from these; null seq off regional routes)
    get busTrip() { return ridingAgent ? busTrip : null; },
    get riding() { const a = ridingAgent, r = a?.edge?.kr ? a.kro || krR[a.krt] : null; return a ? { lineNo: a.lineNo, lineName: a.lineName, showNo: shNo(a), showName: shName(a), seq: r?.seq || null, i: a.kri, e: a.edge, s: a.motion[0], loop: r?.loop | 0 } : null; },
    get roadworks() { return RW; }, get schoolRuns() { return SR; }, get nightServices() { return NS; }, get exhaust() { return xh; }, get terminals() { return TB; }, get regional() { return krN > 0; },
    // [BLDG-A] regional freight zones (traffic-ext/freight.js), null until loaded: tests read zone state (meal hubs, rural)
    get freightZones() { return FX; },
    stats() {
      let activeBuses = 0, activeCars = 0, onViaduct = 0;
      for (const a of agents) if (a.active) { a.isBus ? activeBuses++ : activeCars++; if (a.edge?.ys) onViaduct++; }
      return {
        nodes: nodes.length, edges: edges.length, viaductEdges: vEdges.length, onViaduct,
        hanBridgeEdges: edges.filter(e => e.bridge).length, hanMaskedEdges: graph.maskedHanEdges,
        lights: lights.length, realSignalsLoaded, activeHeads: activeHeadCount, activeLights: activeHeadCount >> 1, busStops: busStops.length, realBusStops, regionalBus: krB && { routes: krR.length, numbered: krR.filter(r => r.est === 1).length, stops: krB.stops, estStops: krB.est | 0, edges: krB.edges, ms: +krB.ms.toFixed(1) }, cyclists: cyc?.stats || null, cyclistsSeoul: cycS?.stats || null, rush: krN && !inNorth(krX, krZ) && RX?.rushDensity ? { hour: rushH, density: RX.rushDensity(rushH) } : null, taxiRanks: taxiRk && { ranks: taxiRk.ranks.length, ...taxiRk.stats }, regionalCoach: krCo && { terminals: krCo.terminals, routes: krCo.routes, viaX: krCo.viaX, names: krCo.names }, restStops: RST && { ...RST.stats, lots: RST.lots.size, bound: [...RST.lots.values()].reduce((t, L) => t + L.A.filter(a => a.im).length, 0), shown: [...RST.lots.values()].reduce((t, L) => t + L.A.filter(a => a.im && a.show).length, 0) }, lotGates: LG && { ...LG.stats, bound: [...LG.lots.values()].reduce((t, L) => t + L.A.filter(a => a.im).length, 0), shown: [...LG.lots.values()].reduce((t, L) => t + L.A.filter(a => a.im && a.show).length, 0) }, intercity: IC && { ...IC.stats, here: IC.dirs.filter(d => d.entry).map(d => d.f + '-' + d.t), coaches: agents.filter(a => a.ic && a.active).length },
        aptParking: { candidates: pkAN, placed: pkAP },
        activeBuses, activeCars, riding: !!ridingAgent, emergency: (krN ? EM : EMs)?.stats || null, roadworks: RW?.stats || null, schoolRuns: SR?.stats || null, onRamps: krJR.length, schoolZones: { cells: szG.size, edges: szN }, nightServices: NS?.stats || null, terminals: TB?.stats || null, coachPlan: krCo && { terminals: krCo.terminals, routes: krCo.routes, viaX: krCo.viaX, names: krCo.names, miss: (krCo.miss || []).slice(0, 8) }, perf: { ...perfN },
      };
    },
    dispose() {
      HD?.dispose();
      disposed = true; beams?.dispose(); ridingAgent = null; scene.remove(root); scene.onBeforeRender = sceneBR; siren(); breakables.dispose(); cyc?.dispose(); cycS?.dispose(); xh?.dispose(); RW?.dispose(); LG?.dispose?.(); SR?.dispose(); NS?.dispose(); TB?.dispose(scene);
      const ms = [...meshList, poleMesh, lampMesh, signMesh];
      if (riders) { riders.dispose(); riders.geometry.dispose(); riders.material.dispose(); }
      for (const o of [...ms, ...new Set([...ms.map(m => m.geometry), ...meshList.flatMap(m => [m.lo?.[0], m.hi?.[0], m.hi?.[1], m.hiIM, m.rIM, m.rIM?.geometry, m.rIM?.material]).filter(Boolean)]), poleR, busG, trafficMat, signalPoleMat, lampMat, glbLensMat, signMat, signTex]) o.dispose();
      displays.tex.dispose();
      glbVehMat?.dispose();
    },
  };
}
