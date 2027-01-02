// 서울시 버스 노선,배차 기반 AI 시내버스 + 도로 그래프 기반 AI 차량 및 신호등 연동
import { Mmin, Mmax, Mabs, Mfloor, Mround, Mceil, Msin, Mcos, Matan2, Msqrt, PI } from './math.js';
import { ploughPaths } from '../road-snow.js';
import { alleyTurnEntry } from './alley-entry.js';
import { uploadPrefix } from '../instance-prefix.js';
import { CELL_SIZE as OB, createObstacleGrid } from './obstacles.js';
import { parkingPlane } from './parking-plane.js';
import { busDisplay } from './bus-display.js';
import { matchingBusLanes } from './bus-lanes.js';
import { BOARD_RADIUS, WAVE_RADIUS, canWaveToBus, waveToBus, stepBusDoors, frameBusExit } from './bus-call.js';
import * as THREE from '../three-ns.js';
import { InstancedBufferAttribute } from 'three';
import { finishCar, fleetTurn, carWet, carSnow } from '../fleet/exterior.js';
import { parkedGeometry, packTraffic, nearFiles, readPack, loadTrafficPack as _loadTrafficPack } from '../fleet/models.js';
export { setFleetSpecs } from '../fleet/specs.js';
import { setTrafficMeta, getTrafficMeta, patchShader, colorPart, dressRoad, postFoot } from '../props/streetlights.js';
import { key as cellKey } from '../props/streetlight-placement.js';
export { createStreetlights } from '../props/streetlights.js';
export { createBusStops } from '../props/bus-stops.js';
import { bridgeSurfaceAt } from '../han-geo.js';
import { loadGlbGeometries } from '../glb-lite.js';
import { warmHidden } from '../zero-hitch.js';
import { assetUrl, fmt, segProj } from '../streamer.js';
import { seoulStopSurvey } from './seoul-stops.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { parseRoadNames, pickRoadName, pickRoadAhead, signNumbers } from './road-names.js';
import { CHUNK_SIZE } from '../chunk-format.js';
import { wanted, honk, lifeText } from './street-life.js';
import { FleetSpecs } from '../fleet/specs.js';
import { hypot as Mhypot } from '../hyp.js';
import { runAll, work } from '../frame-work.js';
export { wanted } from './street-life.js';

import {
  buildRoadGraph, roadGraphSteps, corridorOffset, eachNear, forkLane, hashSeed, markCirculating, mkEdge,
  ringSpeed, sampleEdgeAt, bendSpeeds, turnOf, viaductEdges,
} from './road-graph.js';
import {
  CYCLE_STD, CYCLE_DIAG, SIGNAL_FLAG, SIGNAL_PED, SIGNAL_VEH, nightFlash, flashing, phaseFlash, phaseLeft, leftArrow, placeIntersectionHeads, redLeft, throughEnd,
  setNightFlash, signalFooting, signalPhaseState,
} from './signals.js';
import { buildRoadSignAtlas, paintRoadTile } from './road-signs.js';
import { laneCount, laneMin, laneOffset, laneRight, ownOff } from './lanes.js';
import { hullFit, oncePerView, shadowHulls } from './shadow-hulls.js';
import { createRoadClosureController } from './road-closures.js';

export { buildRoadGraph, markCirculating, turnOf, viaductEdges };
export { SIGNAL_FLAG, SIGNAL_VEH, signalFooting, signalPhaseState };
export { SIGNAL_PED, signalFlash } from './signals.js';

// Fetch physics in parallel with the traffic pack, before the first drive.
let impactModule;
function trafficExt(file) {
  const url = typeof document !== 'undefined' && document.baseURI
    ? new URL('traffic-ext/' + file, document.baseURI)
    : new URL(['..', '..', 'public', 'traffic-ext', file].join('/'), import.meta.url);
  return import(/* @vite-ignore */ url.href);
}

// 20차: 이름판 떼기, 고르기, 칸 그리기와 바퀴 축 찾기는 번들 밖 traffic-ext/sign-wheel.js (만들 때와 새 이름판을 그릴 때만).
//   브라우저는 교통 팩과 함께 받고, node 시험은 같은 파일을 바로 부른다 (require(esm))
let swM = null, SW = null;
if (!import.meta.env?.PROD && globalThis.process?.getBuiltinModule && import.meta.url.startsWith('file:')) swM = process.getBuiltinModule('node:module').createRequire(import.meta.url)('../../public/traffic-ext/sign-wheel.js');
const sw = () => SW ||= swM.default({ segProj });
export const stripSignBlade = geo => sw().stripSignBlade(geo);
export const pickRoadSignIdx = (x, z, yaw, signs = getTrafficMeta().roadSigns) => sw().pickRoadSignIdx(x, z, yaw, signs);
const drawRoadSignCell = (...a) => sw().drawRoadSignCell(...a);

export const loadTrafficPack = async url => {
  const [r, m, impacts] = await Promise.all([
    _loadTrafficPack(url),
    fetch(assetUrl('data/traffic-meta.json')).then(x => (x.ok ? x.json() : null)).catch(() => null),
    trafficExt('impacts.js'),
    swM || trafficExt('sign-wheel.js').then(x => { swM = x; }),
  ]);
  impactModule = impacts;
  if (m) setTrafficMeta(m);
  return r;
};

let SEOUL_BUS_LINES = { blue: [], green: [] };

const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _pos = new THREE.Vector3();
const _scale = new THREE.Vector3(1, 1, 1), _tilt = new THREE.Vector3(1, 1, 1), _zeroScale = new THREE.Vector3(0, 0, 0);
const _euler = new THREE.Euler(0, 0, 0, 'YXZ'), _col = new THREE.Color(), _sigCol = new THREE.Color(), _lvC = new THREE.Color();
// [BLDG-A] 버스 도색 칸 색: 채널마다 2 + 몸(0~255) + 띠(0~255)/256, 파랑 정수부에 무늬 x 256(셰이더 veh가 풂, scripts/patches/bus-livery.mjs)
const packLiv = (im, i, [body, band, pat]) => {
  _col.setHex(body); _lvC.setHex(band); const q = v => Mmin(255, Mmax(0, Mround(v * 255)));
  im.setColorAt(i, _col.setRGB(2 + q(_col.r) + q(_lvC.r) / 256, 2 + q(_col.g) + q(_lvC.g) / 256, 2 + 256 * pat + q(_col.b) + q(_lvC.b) / 256));
};
const TOD_N = { night: 1, sunset: 0.6, morning: 0.15, noon: 0 };

function boxParts(specs) {
  const parts = [];
  for (const [w, h, d, x, y, z, hex, sym] of specs) {
    _col.setHex(hex);
    for (const s of sym ? [-1, 1] : [1]) parts.push(colorPart(new THREE.BoxGeometry(w, h, d), x * s, y, z, [_col.r, _col.g, _col.b]));
  }
  const geo = mergeGeometries(parts, false);
  for (const p of parts) p.dispose();
  geo.computeBoundingSphere();
  return geo;
}

const buildTrafficPoleGeometry = () => boxParts(getTrafficMeta().trafficPoleSpecs || [[0.22, 5.7, 0.22, 0, 2.85, 0, 0x2b313a]]);

// Two roads that join without lights: whoever already has its body in the other's lane goes, and the other lets it in. Right of way by
// time alone led through a car that was still nosing in (Yeongdeungpo rotary, 3 m deep). With both bodies in, the car with the freer lane
// goes, so never both and never neither. 1: ag goes, -1: o goes, 0: neither body is in the way yet.
export function joinTurn(ag, o) {
  const e = ag.edge, f = o.edge, m = ag.motion, q = o.motion;
  if (!e || !f || e === f || !(e.el < 0) || f.v !== e.v || !ag.nx || ag.nx !== o.nx || e.ring || f.ring) return 0;
  const cr = Math.abs(m[7] * q[8] - m[8] * q[7]), dot = Math.abs(m[7] * q[7] + m[8] * q[8]);
  if (cr <= .3) return 0;
  const dx = q[4] - m[4], dz = q[6] - m[6];
  // how far the other body reaches into this lane, 25 cm margin
  const mine = (ag.wid + dot * o.wid + cr * o.len) * .5 + .25 - Math.abs(dx * m[8] - dz * m[7]);
  const his = (o.wid + dot * ag.wid + cr * ag.len) * .5 + .25 - Math.abs(dx * q[8] - dz * q[7]);
  if (mine <= 0 && his <= 0) return 0;
  return Math.abs(mine - his) > 1e-6 ? mine < his ? 1 : -1 : ag.order < o.order ? 1 : -1;
}
// Seconds a ring of waiting cars stands before one of them goes (estimate).
const RING_WAIT = 3;
// After 15 s in a ring a car makes do with 3 cm less room every second, 1.5 m at most, at walking pace (estimates).
const SQUEEZE_AFTER = 15, SQUEEZE_RATE = .03, SQUEEZE_MAX = 1.5, RING_CREEP = 1.4;
export const ringSqueeze = (ag, o, now) => ag.goT > now - 1 && ag.goQ === o ? ag.goS : Math.min(SQUEEZE_MAX, Math.max(0, (ag.blockT - SQUEEZE_AFTER) * SQUEEZE_RATE));
// Does the chain of standing cars that starts at `o` end at `ag` again? Only one car of such a ring goes at a time: the one that can
// use the turn notes it in goT, and keeps it past the car it gave way to (goQ) while that one stands.
export function waitRing(ag, o, now) {
  const mine = ag.goT > now - 1;
  if (mine && ag.goQ === o) return true;
  if (!mine && !(ag.blockT > RING_WAIT)) return false;
  for (let q = o, i = 0; i < 12; i++) {
    if (!q?.active || !(q.motion?.[1] < .3) || q.goT > now - 1) return false;
    if ((q = q._who === 0 ? q._wr : q._who < 0 && q.gw) === ag) return true;
  }
  return false;
}
// On a short bend the projected bumpers can block one another even though
// the bodies are clear. The player must be stopped for this particular car.
// Allow 0.25 m/s after 4 s, retaining 45 cm between the circles enclosing
// both bodies at any heading (estimates). Other stops still take precedence.
const TURN_CRAWL = .25;
export function turnCrawlSpeed(ag, ap, speed, vehicle, dx, dz, dot) {
  if (!(dot < -.5) || !ag.cv?.[7] || !ap?.on || ap.rv || ap.kt || !(Mabs(speed) < .1) ||
      ap.lsR !== ag || !(ap.lsT > 4) || ap.why?.[3]?.ref !== ag ||
      !(vehicle?.length > 0 && vehicle.width > 0 && ag.len > 0 && ag.wid > 0)) return 0;
  const room = Mhypot(dx, dz) - (Mhypot(ag.len, ag.wid) + Mhypot(vehicle.length, vehicle.width)) * .5;
  return Mmin(TURN_CRAWL, Mmax(0, room - .45));
}
// 겹친 두 차 중 ag가 상대를 무시하고 가도 되는가. 상대가 ag 뒤 간선에 있으면 간다. 같은 간선이면 칸,순번으로 한 대만.
// 상대가 ag 다음 간선에 있으면 선다. 둘 다 같은 노드에서 갈라지면 더 나간 차, 같은 노드로 모이면 끝에 가까운 차가 간다(둘 다 서는 교착 방지).
export function overlapGo(ag, o, oe = o.edge) {
  const me = ag.edge, tie = ag.slot < o.slot || ag.slot === o.slot && ag.order < o.order;
  if (!oe || oe === me) return tie;
  if (oe.v === me.u) return true;
  if (oe.u === me.v) return false;
  const d = oe.u === me.u ? ag.motion[0] - o.motion[0] : oe.v === me.v ? (oe.L - o.motion[0]) - (me.L - ag.motion[0]) : 0;
  return d > .05 || d >= -.05 && tie;
}
// Near the end of a bridge the ground and the last deck sample can
// both be off grade. Only allow surfaces close to the estimated ramp.
export function bridgeExitHeight(exit, x, z, coll) {
  const d = Mhypot(x - exit[0], z - exit[1]);
  if (d >= exit[2]) return null;
  const ref = exit[3] + (exit[4] - exit[3]) * d / exit[2];
  const road = coll?.roadAt(x, z, ref + .8, ref);
  return Mabs(road - ref) < .8 ? road : ref;
}
// At a mapped merge a vehicle can be outside the forward cone until the
// last second. Only pace cars whose chosen lanes converge on the same lane.
// Front-to-back order is along the exit. Resolve a tie the same way on both
// approaches. Distances and the 3 m/s² comfortable deceleration are estimates.
export function mappedMergeSpeed(ag, other, dx, dz) {
  const e = ag.edge, f = other.edge, next = ag.nx;
  if (e === f || !next || ag.nf !== e || other.nf !== f || other.nx !== next) return Infinity;
  const a = e.laneRoutes?.[ag.lane], b = f?.laneRoutes?.[other.lane];
  if (a?.[0] !== next || b?.[0] !== next) return Infinity;
  // A2 can reduce the lane count beyond a taper. Clamp as in pickLane.
  const last = laneCount(next) - 1;
  if (Mmin(last, a[1]) !== Mmin(last, b[1])) return Infinity;
  const ahead = dx * next.dx0 + dz * next.dz0, m = ag.motion;
  if (ahead < -1 || (ahead <= 1 && ag.order <= other.order) ||
      ahead >= (ag.len + other.len) * .5 + 1.6 + m[1] / 1.15) return Infinity;
  const space = e.L - m[0] - ag.len * 1.5 - other.len - 3;
  // Speed approaches the target at 12/s. Limit only this advance warning.
  // The forward collision and emergency stop checks still run below.
  return Mmax(m[1] - 3 / 12, Msqrt(6 * Mmax(0, space)));
}
export const createTrafficManager = opt => runAll(trafficSteps(opt));
// The same manager a piece at a time. Every yield is a place where a frame may be drawn: nothing calls the manager before it is returned.
export function* trafficSteps({ scene, manifest, heightAt, surfaceAt, sampleTerrainPair, coverAt, streamer, coll, st, onToast, onRideChange, busLines, isLowSpec }) {
  if (busLines) SEOUL_BUS_LINES = busLines;
  if (onToast) wanted.setToast(onToast);
  const lowSpec = !!isLowSpec?.();
  // roof lines beside each drawn vehicle, for the mirror image on glass and paint (traffic-ext/car-cabin.js)
  const street = !lowSpec && coll?.roofAt ? sw().street(coll, () => streamer?.committedCount) : null;
  const TM = getTrafficMeta(), graph = yield* roadGraphSteps(manifest?.mapRoads, manifest?.places, manifest?.zones, manifest?.mapOW, manifest?.mapW, manifest);
  yield;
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
    // A cold start has no previous height. Keep known parallel streets
    // on the ground and let fitted decks reacquire their own surface.
    const exit = e?.deckLanes != null && manifest?.bridgeExits?.[e.ri];
    if (exit && (y = bridgeExitHeight(exit, x, z, coll)) !== null) return y;
    if (e?.deckLanes === 0) {
      const road = coll?.roadAt(x, z, gh + 1.5, gh);
      return road > gh - 1.5 ? road : gh + roadLift(e);
    }
    y = streamer?.deckHeightAt?.(cx, cz, e?.deckLanes ? Infinity : r, 2.8, tx, tz, f && r > gh + 2 ? 7 : 1.5, e?.deckLanes && e.fitLanes && coll);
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
    for (const s of streamer.roadWaysAround(px, pz, 550)) if (s.ys && !krW.has(s) && s.c <= 4 && s.w >= 4.5) {
      let list = decks.get(s);
      if (!list) {
        list = viaductEdges(s, deckId, manifest?.deckSections, manifest?.routedDecks);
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
        if (a.hl || a.run || a.home || a.sch || a.ns || a.off || u < before || u >= deckShare(px, pz)) continue;
      }
      spawnAgent(a, px, pz, i + 1);
    }
  };
  const root = Object.assign(new THREE.Group(), { name: 'seoul-ai-traffic' });
  scene.add(root);
  // [BLDG-A] the drawn instances (rIM, poleR) are culled against the camera that renders: update runs before the camera follows the player, and a
  // camera placed by a tool (gpu-a 1212-c: 10 to 22 m behind an ambulance 300 m from the player) rendered the list culled for the player's view,
  // so the ambulance was never drawn. The scene hook runs inside renderer.render after the camera matrix update and before buffers upload.
  let syX = NaN, syZ = NaN, viewTime = -1;
  const sceneBR = scene.onBeforeRender;
  // The render picks the drawn cars, so update leaves it alone (viewStep) unless nothing has been rendered since the last one.
  let viewStep = -1;
  const pick = oncePerView(view => { viewStep = stepN; syncHi(syX, syZ, view); });
  // The WebGPU build calls this one alone before it draws the sun's boxes.
  scene.onSunView = c => { if (!disposed && c?.isCamera && Number.isFinite(syX)) pick(c); };
  const sunView = scene.onSunView;
  scene.onBeforeRender = function (r, s, c, ...a) {
    sunView(c);
    return sceneBR.call(this, r, s, c, ...a);
  };

  // 비,눈이 오면 낮에도 전조등,미등을 켠다.
  // 낮에도 비, 눈, 안개(실황 날씨 코드 45, 48)면 전조등 켬 (도로교통법 제37조 1항 2호: 안개가 끼거나 비 또는 눈이 올 때)
  const todN = (g = globalThis.__game) => Mmax(TOD_N[g?.env?.tod] ?? +(scene?.fog?.color?.r < 0.15), g?.env?.dark || 0, /rain|snow/.test(g?.weather?.mode) || g?.weather?.foggy ? 0.3 : 0), uNight = { value: todN() };
  // 차 위 눈(0~1): 어디에 얼마나 남는지는 셰이더(scripts/patches/car-coat.mjs snow), 저사양은 위를 보는 면만 하얗게
  const vSnowOf = (W = globalThis.__game?.weather) => Mmin(1, +(W?.lying ?? Mmax(+W?.snow || 0, +W?.snowCover || 0)) || 0), uVSnow = carSnow;
  const VSNOW_F = '#ifndef CAR_CABIN\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.9,.92),uVSnow*.75*smoothstep(.55,.9,dot(normal,normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz))));\n#endif';
  const ps = (s, v, f) => { s.vertexShader = patchShader(s.vertexShader, v); s.fragmentShader = patchShader(s.fragmentShader, f); };
  const inc = a => a.map(([k, b]) => [k, `#include <${k}>\n${b}`]);
  const displays = busDisplay((TM.agentSpec || []).reduce((n, a) => n + (a[4] ? a[3] : 0), 0));
  // 버스 문짝 접기(traffic-ext/bus-doors.js). 셰이더가 준비되기 전에 대신 그리는 재질에서도 문이 열려야 한다
  const uBusDoor = { value: new Float32Array(12) };
  const busLeaf = s => { const L = TM.busLeaf; if (L) s.uniforms.uBusDoor = uBusDoor, s.vertexShader = patchShader(s.vertexShader, inc([['common', L[0]], ['beginnormal_vertex', L[1]], ['begin_vertex', L[2]]])); };
  const trafficMat = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.17, roughness: 0.43, side: THREE.DoubleSide });
  // 차량 셰이더(전조등,미등,버스 LED,방향지시등,제동등)는 traffic-meta.json veh에 둔다(JS 용량). aSig: 1 왼쪽, 2 오른쪽 깜빡이, 4 제동.
  trafficMat.onBeforeCompile = s => {
    s.uniforms.uNight = uNight; s.uniforms.uVSnow = uVSnow; s.uniforms.uWet = carWet;
    s.uniforms.uBusText = { value: displays.tex };
    s.uniforms.uBusRows = { value: [0, 0] };
    const V = TM.veh;
    if (s.defines?.TGLB) busLeaf(s);
    ps(s, inc([['common', V[0]], ['color_vertex', V[1]]]), inc([['common', V[2]], ['emissivemap_fragment', V[3]], ['lights_fragment_maps', TM.vehGlass || '']]).concat([['lights_fragment_begin', V[6] || '#include <lights_fragment_begin>']])); // V[6]: scripts/patches/car-coat.mjs
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + VSNOW_F + '\n').replace('void main', '#ifndef CAR_CABIN\nuniform float uVSnow;\n#endif\nvoid main');
    s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + V[5]).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + V[4] + '\n#ifndef TGLB\ntransformed*=1.-aHid;\n#endif').replace('void main', '#ifndef TGLB\nattribute float aHid;\n#endif\nvoid main');
    streamer?.lampBody?.(s);
  };
  // 바퀴 굴림, 등, 실내를 차종마다 넣은 재질: traffic-ext/sign-wheel.js
  const wheelMat = (base, g, name, far) => Object.assign(finishCar(sw().wheelMat(base, g, name, TM, lowSpec, far), g, name), { plain: plainMat });
  // 위 셰이더가 컴파일 중이거나 기기에서 실패하면 zero-hitch.js가 대신 그리는 단순한 재질. 차가 그림자만 남기고 사라지지 않게 한다.
  const plainMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  plainMat.onBeforeCompile = s => { busLeaf(s); s.vertexShader = s.vertexShader.replace('#include <color_vertex>', `#include <color_vertex>
#ifdef USE_INSTANCING_COLOR
vec3 tint=instanceColor;if(tint.r>1.5){tint-=2.;tint.b=mod(tint.b,256.);tint=floor(tint)/255.;}
vColor.xyz=abs(color.xyz);if(color.b>0.&&min(vColor.r,min(vColor.g,vColor.b))>.4)vColor.xyz*=tint;
#endif`); };
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const signalPoleMat = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.42, roughness: 0.4, envMapIntensity: 1.15 });
  signalPoleMat.onBeforeCompile = postFoot; signalPoleMat.customProgramCacheKey = () => 'signal-pole-foot';
  const glbLensMat = new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true });
  glbLensMat.onBeforeCompile = s => { if (TM.lensVert) ps(s, [['common', TM.lensVert[0]], ['begin_vertex', TM.lensVert[1]]], [['common', TM.lensFrag[0]], ['color_fragment', TM.lensFrag[1]]]); };

  const makeIM = (g, m, n, name, recv) => {
    const im = Object.assign(new THREE.InstancedMesh(g, m, n), { name, frustumCulled: false, sigA: undefined, sigU: 0, hidA: undefined, rIM: undefined, form: undefined, hiIM: undefined, hi: undefined, lo: undefined, fi: undefined, riderSlots: undefined, dent: undefined, fit: undefined, fitR: undefined, wR: undefined, wB: undefined, wear: undefined, unseated: undefined, vehicleModel: undefined, pk0: undefined, pkC: undefined, pkS: undefined }); // every later field now: one hidden class (see the agents below)
    if (recv) { im.receiveShadow = true; im.setColorAt(0, _col.setHex(0xffffff)); } // a vehicle has a colour from the start: without one the driver builds a second car shader first (16 s), never drawn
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
  let RST = null, rstP = null, pkRL = -1, rsPX = 0, rsPZ = 0, PS = null, psP = null; /* PS: 주차 자리 모으기(traffic-ext/parked-spots.js) */
  // [BLDG-A] V56 station and market lot traffic (public/traffic-ext/lot-gates.js + data/lot-gates.json, lazy), the player position it last saw
  let LG = null, lgP = null, lgPX = 0, lgPZ = 0;
  const SCHOOL_LIV = [0xf5c400, 0x2b2e33, 1];
  const hagwonNear = (x, z) => { if (!pkHG) return false; const X = Mfloor(x / 1000), Z = Mfloor(z / 1000); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const h of pkHG.get((X + a) + ',' + (Z + b)) || []) if ((h[0] - x) ** 2 + (h[1] - z) ** 2 < 22500) return true; return false; };
  let busOrd = 0, riderCap = 0;
  const WHOLE = new Set(['slot', 'order', 'bi', 'kI', 'ci', 'rsv', 'icK', 'sig', 'turn', 'pt', 'blockRecycle', 'headwayMin', 'spF']); // agent fields that never hold a fraction
  const icLate = [], copLate = [], xLate = [], WS = TM.wanted || {}, aid = [], AID = TM.dispatchFleet || {}; // aid: 출동할 때만 agents에 들어오는 예비 차 (traffic-ext/dispatch.js)
  const TR_X = { taxi: 5.5, sedan: 5.5, hatch: 5.5, sedan_l: 5.5, suv: 5.5, suv_mid: 5.5, kcar_box: 5.5, ev: 5.5, truck: 4.4, delivery: 3.3, moto: 3.3, meal: 3.3 };
  const LOW_X = .4; // share of the extra slots a low spec device (every phone below High) can run
  const detail = globalThis.__koopDetail;
  for (const [k, model, fin, baseCount, isBus, busCat, pal0, vmax] of TM.agentSpec || []) {
    yield;
    // Seoul and the cities carry far more cars at midday than the base fleet (Gangnam-daero about 160k a day, MOLIT/KOTI 2017; the base
    // fleet showed about a tenth of that): extra slots of the private kinds (TR_X, not on low spec) run only while the traffic's own time
    // a frame has room (trK, traffic-ext/regional.js extraShare), so a slow machine keeps the base fleet, and while
    // the cars round the player do not crawl (traffic-ext/ahead.js fill)
    const base0 = detail && !isBus ? detail.count(k,baseCount) : baseCount, xK = isBus ? 0 : TR_X[k], cnt = xK ? Mround(base0 * (lowSpec ? 1 + (xK - 1) * LOW_X : xK)) : base0;
    // first extra slot: low spec has always run half of the base fleet, so its other half counts as extra too
    const half = Mmax(Mmin(1, base0), Mceil(base0 * .5)), from = xK ? lowSpec ? half : base0 : cnt;
    // [BLDG-A] regional freight kinds: zone and size from TM.freightSpec (scripts/patches/freight-agents.mjs)
    const fx = TM.freightSpec?.[k];
    // [BLDG-A] car kinds 0..5 carry PK_A more parked slots, used only where regional apartment stalls are handed over (refreshParked);
    // taxis (9) too, used in regional cities, where a big station's ranks and a nearby terminal hold 15 to 25 rank taxis (V30)
    // [BLDG-A] V78 city buses (14) carry PK_DEPOT more, used only where a filled depot (depot-veh-2) is in range (refreshParked)
    // 수배 때만 나오는 예비 순찰차(traffic-meta wanted.reserve): 같은 메시의 뒤 칸, 다른 차의 번호를 밀지 않게 맨 뒤 agents에 붙인다
    const cop = k === 'police' ? WS.reserve | 0 : k === 'swat' ? WS.swatReserve | 0 : 0, rsv = cop + Mmax(0, (AID[k] | 0) - cnt - cop); // 경찰특공대 장갑차는 예비 칸만 있어 수배 때만 나온다. AID: 이 종류의 차가 한꺼번에 나올 수 있는 수
    const pk = PK_K.indexOf(k), tot = cnt + rsv + (pk < 0 ? 0 : PK_N + (pk <= 5 || pk === 9 ? PK_A : 0) + (pk === 14 ? PK_DEPOT : 0));
    const im = makeIM(parkedGeometry(model, fin), trafficMat, tot, 'traffic-' + k, 1);
    im.geometry.setAttribute('aSig', new InstancedBufferAttribute(im.sigA = new Float32Array(tot).fill(16 / 2048), 1));
    im.geometry.setAttribute('aHid', new InstancedBufferAttribute(im.hidA = new Float32Array(tot), 1));
    const cap = isBus || !lowSpec || xK ? cnt : half, pal = pal0 === 'body' ? CAR_PALETTE : pal0;
    im.riderSlots = model === 'scooter_125' ? cap : 0;
    im.fit = hullFit(im.geometry); if (im.riderSlots) im.fitR = hullFit(im.geometry, true);
    riderCap += im.riderSlots;
    im.count = pk < 0 && !rsv ? cap : tot; // 세워 둔 차는 cnt 뒤 칸이다. 저사양에서 cap까지만 세면 그늘과 충돌만 남고 차가 안 보였다. 쉬는 칸은 크기 0이라 그리지 않는다
    if (pk >= 0) { im.vehicleModel = model; pkIM[pk] = im; im.pk0 = cnt; for (let i = cap; i < tot; i++) setM(im, i, 0, -9999, 0, 0, 0, _zeroScale); }
    if (rsv) for (let i = cap; i < tot; i++) setM(im, i, 0, -9999, 0, 0, 0, _zeroScale);
    yield;
    // 그리는 것은 im.rIM(같은 정점 버퍼 공유): 매 프레임 살아 있고 시야(여유 각) 안이며 고정밀로 옮겨지지 않은 차만 앞에서부터 채운다.
    // im은 차 칸별 자료(행렬, 색, aSig)로만 쓰고 그리지 않는다(빈 칸, 뒤쪽 차의 삼각형을 그리지 않음, DC 같음).
    const rg = new THREE.BufferGeometry(), lo = (g, tag) => {
      const sigA = new Float32Array(tot);
      g.setAttribute('aPool', new InstancedBufferAttribute(new Int16Array(tot * 4), 4)).setAttribute('aSig', new InstancedBufferAttribute(sigA, 1));
      return Object.assign(makeIM(g, wheelMat(trafficMat, g, im.name, tag === '-far'), tot, im.name + tag, 1), { sigA, count: 0 });
    };
    for (const n in im.geometry.attributes) if (n !== 'aSig' && n !== 'aHid') rg.setAttribute(n, im.geometry.attributes[n]);
    rg.setIndex(im.geometry.index);
    if (isBus) rg.busRows = [busOrd, cnt];
    im.rIM = lo(rg, '-lo'); im.wR = im.rIM.material.wR; im.wB = im.rIM.material.wB; im.visible = false;
    // 먼 차: 같은 모델에서 1픽셀이 안 되는 굴곡과 안 보이는 속만 뺀 형상(교통 팩 "~far"). 색, 신호, 바퀴 축은 가까운 차와 같은 자료를 쓴다.
    // 일반 형상("~std"): 25 ~ 60 m, 화질이 낮음이면 가까이에서도 쓴다.
    for (const q of ['far', 'std']) {
      yield;
      const fg = parkedGeometry(model, (fin ?? 'default') + '~' + q, true);
      if (fg) fg.busRows = rg.busRows, fg.cabOf = rg, // 거리 단계가 바뀌어도 같은 차에는 같은 사람이 탄다(sign-wheel.js uCab)
        im.rIM[q] = lo(fg, '-' + q);
    }
    meshList.push(im);
    // 색 없는 차종도 흰색 instanceColor를 둔다: 같은 재질을 쓰는 메시끼리 셰이더 조건이 달라 매 그리기마다 프로그램을 다시 고르던 것(프레임당 할당)을 막음. 흰색이라 화면은 같다.
    // 시내버스 색은 노선 종류를 따른다: 파랑 간선, 빨강 광역, 초록 지선(carjack/street-traffic.js catOf와 같은 칸 나눔).
    for (let i = 0; i < tot; i++) im.setColorAt(i, _col.setHex(isBus ? (busCat === 'green' ? 0x37932b : i < 4 ? 0x165cc7 : 0xd42930) : pal ? pal[(i * 3 + k.length) % pal.length] : 0xffffff));
    // [BLDG-A] 고속,시외 코치: 일반 투톤(위 흰색, 아래 짙은 색, 추정), traffic-meta busLivery.coach
    if (k === 'coach' && TM.busLivery?.coach) for (let i = 0; i < tot; i++) packLiv(im, i, [...TM.busLivery.coach[i % TM.busLivery.coach.length], 5]);
    // [BLDG-A] V42 kind liveries [body, stripe, pattern] per slot (traffic-meta kindLivery: parking enforcement cars, white with a blue side stripe)
    const kL = TM.kindLivery?.[k]; if (kL) for (let i = 0; i < tot; i++) packLiv(im, i, kL[i % kL.length]);
    // [BLDG-A] parked slot colours kept to restore a slot after a share car (V34, livery packed per slot in refreshParked)
    if (pk >= 0) im.pkC = im.instanceColor.array.slice();
    im.instanceColor.needsUpdate = true; im.rIM.setColorAt(0, _col.setHex(0xffffff));
    const routePool = busCat ? SEOUL_BUS_LINES[busCat] : null, fs = FleetSpecs[model], hw = k === 'coach', len = fx?.len || (hw ? 12 : isBus ? 11 : fs?.length || 4.7), wid = fx?.wid || (isBus || hw ? 2.5 : fs?.width || 1.85);
    // The first round (i = -1) builds a trial agent that is thrown away. V8 replaces an object's hidden class when a field that held only
    //   whole numbers gets its first fraction, and the agents made before that ended up in other classes or as slow dictionaries, so the
    //   property reads of the per-car code missed their inline caches (40 % of the traffic time). The trial agent takes the fractions first.
    for (let i = agents.length ? 0 : -1; i < cnt + rsv; i++) {
      const r = routePool?.[i % routePool.length], motion = new Float64Array(14);
      // [BLDG-A] bi: order among the city bus agents (V36 night service keeps the first RX.NIGHT_BUS_N)
      if (isBus && i >= 0) busOrd++;
      motion[8] = 1; motion[11] = motion[12] = motion[13] = NaN;
      const ag = {
        // Stable per slot. Only the density and service thresholds change each frame.
        densityRoll: (i * .618 + k.length * .37) % 1,
        serviceRoll: isBus ? (i * .6180339887 + .29) % 1 : (i * .618 + .41) % 1,
        kind: k, model, slot: i, order: agents.length, im, isBus, bi: isBus ? busOrd - 1 : -1, lineNo: r?.no || '', lineName: r?.name || '', headwayMin: r?.headwayMin || 0, l0: r || null, edge: null,
        maxSpeed: NaN, active: false, off: i >= cap, c0: i >= cap && i < cnt, xtra: i >= from && i < cnt ? ((i - from) * .7548776662 + k.length * .1) % 1 + 1e-6 : 0, police: k === 'police' || k === 'swat', hw, fz: fx?.z || 0, emg: k === 'ambulance' || k === 'firetruck' || k === 'policecoach', len: NaN, wid: NaN,
        lane: 0, otT: 0, otL: 0, otE: null, shut: null, shiftE: null, rampExit: null, lo: NaN, sa: 0, bp: 0, br: 0, _br: 0, bq: 0, bs: 0, pv: NaN, py: NaN, blockT: 0, goT: -9, goS: 0, yT: -9, yS: 0, blockRecycle: 0, spF: 0, honkCd: 0, ease: 999, shy: 0, lamp: 0, pursuit: false, swT: 0, stuckT: 0, sig: 0, sigT: 0, rtW: 0, rtH: null, turn: 0, pt: 0, cv: null, jq: null, brk: false,
        rsv: i >= cnt ? 1 : 0, ci: -1, cuT: 0, uT: 0, rb: 0, // 수배: 예비 순찰차, 추격 차례, 다시 합류할 수 있는 시각, 차단선에 서 있을 시각
        jrT: 0, jrF: 0, // [BLDG-B] rush hour recycle time and queue start flag (declared here so the agents keep one shape)
        // [BLDG-B] intercity express coach (traffic-ext/intercity.js): coach slots 4 and up run only the estimated routes between the metro
        //   cities on the expressways; icK route direction, icX / icZ its destination city (steering at junctions)
        ic: hw && i >= 4, icK: -1, icX: 0, icZ: 0,
        kI: i, // index within its kind (agentSpec row)
        xo: false, // [BLDG-B] expressway-only car (regional.js hwK band above the place share): starts on and keeps to the expressway
        // per-frame numbers written later, declared as numbers so every agent keeps one shape and the writes stay unboxed (NaN reads like the unset value there)
        lv: 0, _hs: 0, _gx: NaN, _gz: NaN, _gw: NaN, _sx: 0, _sy: 0, _sz: 0, _sw: 0, _rx: 0, _ry: 0, _rz: 0, _rw: 0, _pz: NaN, _pL: NaN, _pK: NaN, _hx: NaN, _hz: NaN, _h0: NaN, _h1: NaN, _hK: NaN, _whoV: NaN, rlT: NaN, rlW: NaN, gwT: 0, startWait: NaN, wx: NaN, wz: NaN, bkT: NaN, sdC: NaN, sdL: NaN, sdT: NaN,
        em: null, hz: null, quiet: false, // 부름을 받고 가는 구급차, 소방차 (traffic-ext/dispatch.js), 사이렌 소리를 끔
        way: null, _leaf: false, // 정류장에서 부른 버스가 갈 길 (bus-boarding.js), 문짝을 접어 그리는 중 (bus-doors.js)
        wp: 0, rw: 0, hc: 0, hold: false, // only read as (x || 0), !x or x > n, so 0 reads like the unset value
      };
      // maxSpeed, len and wid are whole numbers for the buses (made first) and fractions for later kinds. Declared as NaN and set here, the fields are doubles
      //   from the start; set in the literal, the first fraction replaced the hidden class and the 12 buses fell back to dictionary objects (measured)
      ag.maxSpeed = (vmax || 13) + (isBus ? 0 : ((i * 7) % 5) * 0.6); ag.len = len; ag.wid = wid;
      Object.defineProperty(ag, 'motion', { value: motion });
      Object.defineProperties(ag, motionFields);
      // every field that is first written later (here, traffic-ext, carjack, news) is added now in one fixed order, so all agents share one hidden class and the
      //   per-car property reads stay monomorphic; undefined reads exactly like a missing field. Added by assignment because an object literal of 128 or more
      //   properties starts in dictionary mode.
      ag.rankFare = false;
      ag.hl = ag.run = ag.sch = ag.ns = ag.pT = ag.ru = ag.rh = ag.rhT = ag.rhX = ag.rhG = ag.gvW = ag.gvT = ag.mw = ag.part = ag.leader = ag._whoV = ag._u = ag.spawnN = ag.sr = ag.wild = ag.respawn = ag.bx = ag.bt = ag.jrG = ag._le = ag._hE = ag.nf = ag.nx = ag.n2 = ag.n2e = ag.n3 = ag.n3e = ag._who = ag._fd = ag._wr = ag.bxE = ag.releasePair = ag.sdR = ag.goR = ag.goQ = ag.gw = ag.gwE =
        ag.fe = ag._pE = ag._pH = ag._pN = ag._pC = ag.rc = ag.rc0 = ag.doorAt = ag.waitUntil = ag.servedStop = ag.showNo = ag.showName = ag.spT = ag.pk = ag.kb = ag.kri = ag.kro = ag.krt = ag.rkE = ag.rkS = ag.rent = ag.pN =
        ag.icHx = ag.icHz = ag.icN = ag.icS = ag._whoH = ag._srN = ag._srT = ag._rs = ag._gd = ag._gn = ag._ckT = ag._ckZ = ag._rwL = ag._rwP = ag._rwS = ag._rwT = ag._rwZ = ag._ms0 = ag._b = ag._ut = ag._rtX =
        ag._rtZ = ag._c0 = ag._c0d = ag._dw = ag._bs = ag._ls = ag.reck = ag.skid = ag.condition = ag.draped = ag.towed = ag.fr = ag.pull = ag.box = ag.bump = ag.homeEdge = ag.byHome = ag._ps = ag.hz = ag.yard = ag.held = ag.home = ag.veil = undefined;
      if (i < 0) { for (const k in ag) if (typeof ag[k] === 'number' && !WHOLE.has(k)) ag[k] = .5; continue; }
      // [BLDG-B] the intercity coaches go after all other agents, so no other agent's index (spawn salts, hashes) moves
      // extra slots go last so the base fleet keeps its order (spawn salts, pickers) whether or not they run
      (ag.ic ? icLate : i >= cnt + cop ? aid : ag.rsv ? copLate : ag.xtra ? xLate : agents).push(ag);
    }
  }
  agents.push(...icLate, ...copLate, ...xLate);
  for (let i = agents.length - xLate.length; i < agents.length; i++) agents[i].order = i; // unique tie-break order for the extra slots
  aid.forEach((a, i) => { a.order = agents.length + i; });
  // 추격 차례: 일반 순찰차(저사양에서 빠진 칸 제외) 다음 예비 순찰차. ★마다 앞에서 wanted.units[★]대가 쫓는다
  const cops = agents.filter(a => a.police && !a.c0);
  cops.forEach(a => { a.ci = cops.filter(b => b.kind === a.kind).indexOf(a); }); // 특공대는 따로 센다(wanted.swat)
  // 운전자만 묶어 인스턴스로 그린다. 배달통 색이 옷에 섞이지 않고, 주차와 탈취에는 빈 차체만 남는다.
  // 이전 교통 팩은 지방 오토바이에 운전자가 붙어 있고 별도 운전자 모델이 없다.
  const riderGeo = riderCap && parkedGeometry('scooter_125', 'rider', true);
  const riders = riderGeo && makeIM(riderGeo, trafficMat.clone(), riderCap, 'scooter-riders', 1), riderF = riders && parkedGeometry('scooter_125', 'rider~far', true);
  if (riderF) riders.far = Object.assign(makeIM(riderF, riders.material, riderCap, 'scooter-riders-far', 1), { count: 0 });
  // Each slot wears its own jacket, trousers and helmet: three 24 bit colours in the instance colour (rider.*.glsl, traffic-meta rider.wear)
  const RD = riders && TM.rider;
  if (RD) {
    riders.material.onBeforeCompile = s => { s.uniforms.uNight = uNight; ps(s, inc([['common', RD.glsl[0]], ['color_vertex', RD.glsl[1]]]), inc([['common', RD.glsl[2]], ['emissivemap_fragment', RD.glsl[3]]])); };
    for (const b of [riders, riders.far]) b?.setColorAt(0, _col.setHex(0));
    for (const im of meshList) if (im.riderSlots) im.wear = RD.wear[im.name.slice(8)] || RD.wear.moto;
  }
  const MAX_HEADS = 120;
  const hulls = shadowHulls(meshList.reduce((n, im) => n + im.instanceMatrix.count, 0), MAX_HEADS), sun = scene.children.find(o => o.isDirectionalLight);
  root.add(hulls.mesh);
  if (riders) riders.count = 0;
  // [BLDG-B] city bus agents (bi 0 .. busN - 1): the regional day service preserves nearby trips when thinning
  const cityBuses = agents.filter(a => a.isBus && !a.c0), busN = cityBuses.length;
  // 고속버스 차량: 실제 고속, 시외, 공항버스 노선(bus-service.js)이 둘레에 있으면 노선버스로 다니고, 없으면 예전의 추정 운행(terminals.js, intercity.js)을 한다
  const coaches = agents.filter(a => a.kind === 'coach'); let allBuses = cityBuses, coachOn = false;
  const busFleet = () => coachOn ? allBuses : cityBuses;
  // 실제 노선 자료는 서는 곳 둘레만 잇는다. 서지 않고 고속도로를 지나가는 버스는 지방 고속도로 곁에서 여전히 추정 운행(intercity.js, kI 4부터)이 맡는다
  const coachMode = () => {
    coachOn = !!BS?.coach; let turned = false; const through = krN && IC?.any();
    for (const a of coaches) {
      const bus = coachOn && !(a.kI >= 4 && through); if (!!a.isBus === bus || a === ridingAgent) continue;
      turned = true; a.isBus = bus; a.hw = !bus; a.ic = !bus && a.kI >= 4; a.servedStop = false; a.maxSpeed = bus ? 26 : 22 + a.kI % 5 * .6; if (a.active) a.respawn ||= 1;
    }
    if (turned) allBuses = [...cityBuses, ...coaches.filter(a => a.isBus)];
  };

  // 신호등 기둥(약 1,300 삼각형)도 차처럼 poleMesh는 자료(충돌용 행렬), 그리는 것은 시야 안 기둥만 채우는 poleR('-lo', 같은 정점 버퍼).
  const poleMesh = makeIM(buildTrafficPoleGeometry(), signalPoleMat, MAX_HEADS, 'traffic-light-poles'), lampMesh = makeIM(new THREE.BoxGeometry(0.28, 0.26, 0.3), lampMat, MAX_HEADS * 3, 'traffic-light-lamps');
  let lampR, polesSent = 0, armScale; // armScale: length of a mast arm (app-ext/road-models.js), in the x scale of the instance
  const poleR = makeIM(poleMesh.geometry, signalPoleMat, MAX_HEADS, 'traffic-light-poles-lo'); poleR.count = 0; poleMesh.visible = false;
  const signTex = buildRoadSignAtlas(lowSpec);
  const signGeo = new THREE.BoxGeometry(1.96, 0.57, 0.04).translate(1.62, 5.26, 0);
  const extraSigns = new Int16Array(MAX_HEADS);
  const MAX_SIGN = MAX_HEADS + 48, signCells = new Float32Array(MAX_SIGN * 2), signCellAttr = new InstancedBufferAttribute(signCells, 2);
  signGeo.setAttribute('aSignCell', signCellAttr);
  const signMat = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.34, metalness: 0.12 });
  signMat.onBeforeCompile = s => {
    s.uniforms.uNight = uNight;
    if (TM.signVert) ps(s, [['common', TM.signVert[0]], ['uv_vertex', TM.signVert[1]]], [['common', TM.signFrag[0]], ['map_fragment', TM.signFrag[1]], ['emissivemap_fragment', TM.signFrag[2]]]);
  };
  const signMesh = makeIM(signGeo, signMat, MAX_SIGN, 'traffic-road-signs');
  // Upload only a changed plate. The compact sheet has the same 64 addresses and the same lettering.
  const sQ = signTex.userData.q, plateW = signTex.image.width / 4, plateH = signTex.image.height / 16;
  const paintPlate = (cx, c, v) => paintRoadTile(cx, v, drawRoadSignCell);
  let sCv;
  // drawn: what each cell shows. sent: the card's copy. pack: writes a cell into its packed form on phones (lib/tex-pack.js), 1 while that is made
  const drawn = new Map(); let sent = null, pack;
  signMesh.onBeforeRender = r => {
    if (!sQ || pack === 1) return;
    const own = r.properties.get(signTex);
    let w = own.__webglTexture;
    if (sent && w !== sent) { sent = null; pack = undefined; for (const [c, v] of drawn) if (!sQ.has(c)) sQ.set(c, v); } // the graphics context was lost, and the names with it
    if (!sQ.size) {
      if (pack === undefined && r.texPack?.cells) { pack = 1; r.texPack.cells(signTex, plateW, plateH).then(f => { pack = f; if (f) sent = own.__webglTexture; }, () => { pack = null; }); }
      return;
    }
    const first = !w;
    if (first) { r.initTexture(signTex); w = r.properties.get(signTex).__webglTexture; if (!w) return; }
    sCv ||= Object.assign(document.createElement('canvas'), { width: plateW, height: plateH });
    const gl = r.getContext(), cx = sCv.getContext('2d');
    r.state.bindTexture(3553, w); r.state.pixelStorei(37440, true); r.state.pixelStorei(37441, false);
    // 한 프레임에 칸 1개만(칸 하나에 휴대폰에서 2~3 ms, 새 이름이 몰려도 글자 그리기, 업로드, 밉맵을 여러 프레임에 나눈다). 처음 한 번은 64칸 모두
    let n = 0;
    for (const [c, v] of sQ) {
      if (!first && n++) break;
      sQ.delete(c);
      const x = (c & 3) * plateW, y = (15 - (c >> 2)) * plateH;
      paintPlate(cx, c, v);
      drawn.set(c, v);
      if (pack) { if (!pack(sCv, x, y)) return void signTex.dispose(); } else gl.texSubImage2D(3553, 0, x, y, 6408, 5121, sCv);
    }
    if (!pack) gl.generateMipmap(3553);
    sent = w;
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
  function requestTiles(px, pz, tile, keys, loaded, request) {
    const x1 = Mfloor((px + 700) / tile), z0 = Mfloor((pz - 700) / tile), z1 = Mfloor((pz + 700) / tile);
    for (let x = Mfloor((px - 700) / tile); x <= x1; x++) for (let z = z0; z <= z1; z++) {
      const k = `${x}_${z}`;
      if (keys.has(k) && !loaded.has(k)) request(k);
    }
  }
  function ensureIx(px, pz) {
    if (ixIdx) requestTiles(px, pz, ixIdx.T, ixIdx.has, ixIdx.got, k => {
      ixIdx.got.add(k);
      fetch(assetUrl('data/ix/i_' + k + '.json')).then(r => r.json()).then(ixAdd, () => ixIdx.got.delete(k));
    });
  }
  const ixAt = (x, z, maxD = 50) => {
    let best = null, bd = maxD;
    for (let gx = Mfloor((x - maxD) / 100); gx <= Mfloor((x + maxD) / 100); gx++) for (let gz = Mfloor((z - maxD) / 100); gz <= Mfloor((z + maxD) / 100); gz++) for (const r of ixGrid.get(gx * 65536 + gz) || []) { const d = Math.hypot(r[2] - x, r[3] - z); if (d < bd) { bd = d; best = r; } }
    return best;
  };
  // Outside Seoul the names come from traffic-ext/junction-names, loaded when the first light there is drawn
  let JN = null, jnAsked = false;
  const regionalIx = (x, z) => {
    if (manifest.chunks?.[`${Mfloor(x / CHUNK_SIZE)},${Mfloor(z / CHUNK_SIZE)}`]) return null;
    if (!jnAsked) {
      jnAsked = true;
      const get = f => fetch(assetUrl('data/junction-names/' + f)).then(r => { if (!r.ok) throw Error(`${f} ${r.status}`); return r.json(); });
      const redraw = () => { lastLightCommit = -2; };
      trafficExt('junction-names/index.js').then(m => { JN = m.createJunctionNames(get, redraw); redraw(); }, () => { jnAsked = false; });
    }
    return JN?.at(x, z);
  };
  const _plM = new THREE.Matrix4(), _plT = new THREE.Matrix4().makeTranslation(1.62, 4.66, 0).multiply(new THREE.Matrix4().makeScale(.8, .72, 1)).multiply(new THREE.Matrix4().makeTranslation(-1.62, -5.26, 0));
  // 실제 도로명판: road-names.bin 을 받으면 칸을 동적으로 배정(같은 도로명,번호는 칸 공유), 없으면 기존 64개 간선도로 표로 대체
  // 2km 타일(public/data/road-names/rn_{tx}_{tz}.bin)을 신호등 반경(650m) 안만 받아 씁니다
  let roadNames = null, rnIdx = null, rnId = 0;
  const rnIds = new WeakMap(); // name tile -> its number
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
    if (rnIdx) requestTiles(px, pz, rnIdx.tile, rnIdx.has, rnTiles, k => {
      rnTiles.set(k, null);
      fetch(assetUrl(`data/road-names/rn_${k}.bin`)).then(r => (r.ok ? r.arrayBuffer() : null)).then(ab => {
        const R = ab ? parseRoadNames(ab) : null;
        if (!R) return;
        rnTiles.set(k, R);
        if (rnTiles.size > 6) for (const key of rnTiles.keys()) { if (rnTiles.size <= 6) break; /* 650 m touch at most four 2 km tiles */ if (key !== k) rnTiles.delete(key); }
        if (Number.isFinite(lastLightPx)) { lastLightCommit = -2; refreshNearbyLights(lastLightPx, lastLightPz); updateLightColors(); }
      }).catch(() => rnTiles.delete(k));
    });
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
  const headL = new Array(MAX_HEADS), headA = new Uint8Array(MAX_HEADS), headHide = new Uint8Array(MAX_HEADS), headPose = new Float32Array(MAX_HEADS * 4), headArm = new Float32Array(MAX_HEADS).fill(1), _armS = new THREE.Vector3();
  const _sigOut = { veh: 1, ped: 0 }, _probe = { x: 0, z: 0 }, _nearLights = [];
  let leftCar = null; // the player's car once the player has driven it (update)
  let flT = '', simTime = 0, ridingAgent = null, busTrip = null, lightRefreshT = 0, lastLightPx = NaN, lastLightPz = NaN, lastLightCommit = -1, lastLightNight = -1, activeHeadCount = 0, realSignalsLoaded = 0;

  const readySignalGlb = loadGlbGeometries(assetUrl('models/seoul-signal.glb')).then(glb => {
    if (disposed || !glb?.Structure || !glb?.Lenses) return glb && Object.values(glb).forEach(g => g.dispose()), false;
    poleMesh.geometry.dispose(); lampMesh.geometry.dispose();
    stripSignBlade(glb.Structure);
    poleR.geometry = poleMesh.geometry = glb.Structure;
    // The GLB stores a whole head in the post's local space. Keep the source
    // slots for impacts and share the visible matrices, including fallen posts.
    lampR = makeIM(glb.Lenses, glbLensMat, 0, 'traffic-light-lamps-lo');
    lampR.instanceMatrix = poleR.instanceMatrix;
    lampR.setColorAt(0, _bulbs[0]);
    lampMesh.visible = false;
    poleR.userData.arm = f => { armScale = f; treeHeads = []; lastLightCommit = -3; };
    dressRoad(scene, poleR, 'signal'); dressRoad(scene, lampR, 'count');
    glbSignalReady = true;
    if (Number.isFinite(lastLightPx)) { refreshNearbyLights(lastLightPx, lastLightPz); updateLightColors(); }
    return true;
  }).catch(() => false);
  // 고정밀 차종의 바퀴 찾기는 불러온 직후 한꺼번에 하지 않고 프레임마다 한 차종씩(끊김 방지)
  let glbVehMat, farLod = false; const wheelQ = [];
  // 거리 LOD (2026-12-11): 차 1대 GLB가 8천~1만6천 삼각형이라 전부 고정밀로 그리면 지상 장면 삼각형의 절반(약 170만)이었다.
  // PC는 차종별로 12칸, 저사양은 청색/녹색 노선이 고정밀 버스 한 메시(2칸, 최대 1 draw call)를 공유한다.
  // 원거리 목록에서는 고정밀로 그린 칸을 뺀다. 60 m 넘게 날면 고정밀은 0대.
  const HI_N = lowSpec ? 2 : 12;
  let busBatch;
  const setFarLod = (f, x, z) => { if (f !== farLod) { farLod = f; syncHi(x, z); } };
  // 길거리 차는 가까이서도 traffic-pack(운전용 모델과 같은 설계)으로 그린다. 가까운 고정밀 GLB는 버스만 (2026-12-19)
  // 디테일 버전(seoul-bus-fine.glb, im.fi)은 저사양에서 받지 않고, 중화질 이상에서 25 m 안에만 그린다. 60 m 밖은 "~far"
  for (const f of lowSpec ? ['bus'] : ['bus', 'bus-fine']) loadGlbGeometries(assetUrl(`models/seoul-${f}.glb`)).then(g => {
    if (disposed) return;
    if (!glbVehMat) glbVehMat = trafficMat.clone(), glbVehMat.defines.TGLB = 1, glbVehMat.onBeforeCompile = trafficMat.onBeforeCompile;
    for (const im of meshList) {
      const n = g[im.name.slice(8).replace(/.+Bus/, 'bus')]; if (!n) continue;
      if (lowSpec && !im.rIM.geometry.busRows) continue;
      im.lo = [im.geometry, im.material];
      if (busBatch) { im.hi = busBatch.hi; im.hiIM = busBatch.hiIM; continue; }
      const q = lowSpec ? n : n.clone(), sa = new Float32Array(HI_N), h = makeIM(q, glbVehMat, HI_N, im.name + '-hi', 1);
      q.busRows = lowSpec ? [0, busN] : im.rIM.geometry.busRows;
      if (lowSpec) busBatch = im;
      q.setAttribute('aPool', new InstancedBufferAttribute(new Int16Array(HI_N * 4), 4));
      q.setAttribute('aSig', new InstancedBufferAttribute(sa, 1)); h.count = 0; h.sigA = sa;
      h.setColorAt(0, _col.setHex(0xffffff));
      const o = f[3] ? im.fi = { name: im.name } : im;
      o.hi = [q, h.material]; o.hiIM = h;
      wheelQ.push(o);
    }
  }).catch(() => {});
  // aSig에는 칸 번호 x 32를 더해 넘긴다(앞 5비트 = 깜빡이,브레이크,경광등). 셰이더 vP.w = floor(aSig / 32)로 차마다 무늬가 칸을 따라간다.
  // 시야 검사: 카메라 절두체를 구(반경 12 m + 거리의 25 %, 약 14도 여유)로 본다. 카메라가 빨리 돌아도 가장자리 차가 늦게 나타나지 않게.
  const _fr = new THREE.Frustum(), _fm = new THREE.Matrix4(), _sp = new THREE.Sphere();
  // 시점과 플레이어의 위치는 다르다. 재배치 후보만 마지막 카메라로 검사한다.
  // 멀리 날아가도 풀을 소진하지 않도록 900m 밖은 회수한다.
  const inShot = a => {
    const m = a.motion;
    return simTime - viewTime < .5 && _fr.intersectsSphere(_sp.set(_pos.set(m[4], m[5] + 1, m[6]), a.len * .5 + 2));
  };
  // Out of the last picture with 12 m to spare: a car steps every turn again before it shows at the edge. No picture (tests): all seen.
  const hidden = a => {
    const m = a.motion;
    return simTime - viewTime < .5 && !_fr.intersectsSphere(_sp.set(_pos.set(m[4], m[5] + 1, m[6]), a.len * .5 + 12));
  };
  const canRetire = (a, x, z) => unseen(a.motion[4], a.motion[6], x, z) && !inShot(a);
  // 차 한 대(칸 i)의 행렬, 색, 신호를 그리는 배치 m의 e번째에 적는다.
  const put = (m, e, M, C, i, sig) => {
    const T = m.instanceMatrix.array, K = m.instanceColor?.array;
    for (let k = 0; k < 16; k++) T[e * 16 + k] = M[i * 16 + k];
    if (C && K) for (let k = 0; k < 3; k++) K[e * 3 + k] = C[i * 3 + k];
    m.sigA[e] = sig;
  };
  function publishCars(mesh, count) {
    mesh.count = count;
    beams?.paint?.(mesh, count, uploadPrefix);
    street?.(mesh, count, uploadPrefix);
    uploadPrefix(mesh.instanceMatrix, count);
    uploadPrefix(mesh.geometry.attributes.aSig, count);
    if (mesh.instanceColor) uploadPrefix(mesh.instanceColor, count);
  }
  function syncHi(cx, cz, cam = globalThis.__game?.camera) {
    syX = cx; syZ = cz;
    if (cam) viewTime = simTime, _fr.setFromProjectionMatrix(_fm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const vx = cam ? cam.matrixWorld.elements[12] : cx, vz = cam ? cam.matrixWorld.elements[14] : cz;
    const cast = hulls.begin(sun, cam);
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
    if (riders) { riders.count = 0; if (riders.far) riders.far.count = 0; }
    // 시야각 60도에서 25 m까지 디테일, 60 m까지 일반, 그 밖은 먼 형상. 당겨 찍으면(좁은 시야각) 그만큼 멀어진다. 저화질(그림자 끔)은 디테일을 쓰지 않는다.
    const farD = (cam ? cam.projectionMatrix.elements[5] * 34.6 : 60) ** 2, midD = sun && !sun.castShadow ? 0 : farD / 5.76;
    impacts?.dents?.begin(publishCars, midD > 0);
    for (const im of meshList) {
      const winter = im.winter;
      winter?.fleet.begin();
      const h = im.hiIM, r = im.rIM, S = r.std, w = r.far, M = im.instanceMatrix.array, C = im.instanceColor?.array;
      const slots = riders && r.visible ? im.riderSlots : 0;
      if (C) for (const m of [r, S, w]) if (m && !m.instanceColor) m.setColorAt(0, _col.setHex(0xffffff));
      const cabin = busTrip?.cabinInside && ridingAgent?.im === im ? ridingAgent.slot : -1;
      const F = im.fi?.hiIM; let j = lowSpec && h ? h.count : 0, k = 0, n = 0, f = 0, s = 0;
      for (let i = 0; i < im.count; i++) {
        const o = i * 16, live = M[o] * M[o] + M[o + 2] * M[o + 2] > 1e-6;
        if (!live) continue;
        // A bus behind the camera can shade the road ahead. The sun
        // picks from the source slots before we cull the colour pass.
        const X = im.form?.[i], snow = winter?.slots[i];
        if (cast && hulls.covers(M, o)) {
          const fit = snow ? winter.fleet.fit : X ? X.fit : i < slots && !im.unseated?.has(i) ? im.fitR : im.fit;
          hulls.add(M, o, fit);
        }
        if (cam && !_fr.intersectsSphere(_sp.set(_pos.set(M[o + 12], M[o + 13], M[o + 14]), 12 + 0.25 * Mhypot(M[o + 12] - vx, M[o + 14] - vz)))) continue;
        const e = (M[o + 12] - vx) ** 2 + (M[o + 14] - vz) ** 2;
        if (snow) {
          if (i !== cabin) winter.fleet.add(snow, M, i, e, midD, farD);
          continue;
        }
        if (im.dent && !X && e < farD * 2 && im.dent(im, i, M, C, im.sigA[i] + 32 * i)) continue; // dented by a crash: traffic-ext/street-dents.js draws it alone
        if (i === cabin) continue; // the player is inside: traffic-ext/bus-cabin.js draws it
        if (X) { BF.add(X, M, C, i, im.sigA[i] + 32 * (i + (r.geometry.busRows?.[0] || 0)), e, midD, farD); continue; }
        // 상세 모델이 비동기 셰이더 준비로 숨겨진 동안은 기존 모델을 계속 그린다.
        const near = !im.unseated?.has(i) && h?.visible && h.material.wR && !farLod && (lowSpec
          ? first?.im === im && first.slot === i || second?.im === im && second.slot === i
          : e < farD);
        if (near && F?.visible && F.material.wR && e < midD && k < HI_N) put(F, k++, M, C, i, im.sigA[i] + 32 * i);
        else if (near && j < HI_N) {
          put(h, j++, M, C, i, im.sigA[i] + 32 * (i + (lowSpec ? r.geometry.busRows[0] : 0)));
        } else {
          const q = w && e > farD, t = S && e >= midD;
          // 원래 칸 i로 주차 차량을 뺀다. 정차 중에도 경사와 기울기는 차체와 같아야 한다.
          if (i < slots && !im.unseated?.has(i)) {
            im.getMatrixAt(i, _m4);
            if (!riders.seat?.(im, i, _m4)) { // seat: 실사풍 인물이 대신 탄다(traffic-ext/scooter-people.js)
              const b = q && riders.far || riders, c = im.wear?.[i % im.wear.length];
              if (c) b.setColorAt(b.count, _col.setRGB(c[0], c[1], c[2]));
              b.setMatrixAt(b.count++, _m4);
            }
          }
          put(q ? w : t ? S : r, q ? f++ : t ? s++ : n++, M, C, i, im.sigA[i] + 32 * i);
        }
      }
      publishCars(r, n);
      if (S) publishCars(S, s);
      if (w) publishCars(w, f);
      if (h && (j || h.count)) publishCars(h, j);
      if (F) publishCars(F, k);
    }
    BF?.publish(publishCars);
    for (const b of [riders, riders?.far]) if (b) { uploadPrefix(b.instanceMatrix, b.count); if (b.instanceColor) uploadPrefix(b.instanceColor, b.count); }
    const PM = poleMesh.instanceMatrix.array, QM = poleR.instanceMatrix.array;
    const phases = lampMesh.instanceColor.array, drawn = lampR?.instanceColor.array;
    let n = 0, fresh = false, changed = false; // phases can change even for the same posts
    for (let i = 0; i < poleMesh.count; i++) {
      const o = i * 16;
      if (cast && hulls.covers(PM, o)) hulls.post(PM, o, armScale && headArm[i]);
      if (cam) {
        // Three metres up the shaft, also when a collision has tipped it over.
        const x = PM[o + 12], z = PM[o + 14];
        _pos.set(x + 3 * PM[o + 4], PM[o + 13] + 3 * PM[o + 5], z + 3 * PM[o + 6]);
        if (!_fr.intersectsSphere(_sp.set(_pos, 9 + 6 * (headArm[i] - 1) + 0.15 * Mhypot(x - vx, z - vz)))) continue;
      }
      for (let k = 0; k < 16; k++) if (QM[n * 16 + k] !== PM[o + k]) { QM[n * 16 + k] = PM[o + k]; fresh = true; }
      if (drawn) for (let k = 0; k < 3; k++) if (drawn[n * 3 + k] !== phases[i * 3 + k]) {
        drawn[n * 3 + k] = phases[i * 3 + k]; changed = true;
      }
      n++;
    }
    if (lampR) {
      if (changed || n > lampR.count) uploadPrefix(lampR.instanceColor, n);
      lampR.count = n;
    }
    uploadPrefix(hulls.mesh.instanceMatrix, hulls.end());
    poleR.count = n; if (fresh || n > polesSent) { uploadPrefix(poleR.instanceMatrix, n); polesSent = n; }
  }

  // [BLDG-B] regional graph helpers live outside the bundle (public/traffic-ext/regional.js, totalJS budget); loaded with the signals
  // [BLDG-A] V64 CF: car-free downtown streets (traffic-ext/car-free.js): their regional edges are flagged e.cf (no car spawns on one or
  //   turns into one; buses keep their routes), no parked cars on them. The graph itself is built as before (same edges and ids)
  let plK = 1, plT = 0, hwKv = 0, exK = 1, exS = 1, spX = 0, spZ = 0; /* 지방 자리 몫(regional.js placeK), 고속도로 몫(hwK), 추가 차의 자리 몫(extraK), 줄이 안 빠질 때 줄이는 몫(exS) */
  // trK: share of the extra slots (TR_X) in service, from this module's own update time (trMs, EMA; traffic-ext/regional.js extraShare)
  let AH = null, ahP = null, ahOn = false; // roads ahead of the camera (traffic-ext/ahead.js), ahOn: in use here (Seoul and the regional cities)
  // nap: frames a car that nobody can tell apart sleeps through (standing with no lamp blinking, or out of sight), napT: the time it owes
  const nap = new Uint8Array(2048), napT = new Float32Array(2048), stood = new Float32Array(2048), roll = new Uint8Array(2048); // stood: s a car has not moved, roll: frames left before its next full step (coast)
  let trK = 0, trF = null, trMs = 0, xSp = false, stepN = 0, dtA = 1 / 30, nearN = 1, hideN = 1, farN = 1, restN = 1, lostN = 1, n0 = 0;
  let devK = 1, devF = null; /* 기기 성능 몫(regional.js devTraffic, 단순화) */
  let rush, RX = null, CF = null, FX = null, fxP = null, EM = null, emP = null, EMs = null, emsP = null, wetK = 1, brK = 1, hdK = 1, hbK = 1, jamL = 0, jamK = 0, jamP = false, jamA = false, jamR = false, _jamSp = 0, _jamF = 0, airL = 0;
  let beams, beamsP;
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
  psP = trafficExt('parked-spots.js').then(m => { PS = m; pkX = NaN; }, () => { psP = null; });
  let DR = null;
  let JM = null, regionPlan = null;
  const jmP = trafficExt('junctions.js').then(m => { JM = m.createJunctions({ agents, edges, edgeBuckets, eachNear, laneCount, laneOffset, pickLane, sampleEdgeAt, turnOf }); }, () => {});
  let RU = null, MW = null; // 급한 차의 운전: 출동, 이송, 연행, 견인 (ag.ru)
  trafficExt('rush.js').then(m => { RU = m.createRush({ sample: sampleEdgeAt, laneMin, laneRight, obAt, OB, st, agents }); }, () => {});
  trafficExt('make-way.js').then(m => { MW = m.createMakeWay({ laneMin, laneRight, obs: apX.obs, light: i => lights[i] }); }, () => {}); // 사이렌에 길 터 주기 (ag.mw)
  let LC = null; // 직진 차가 줄이 짧은 차로를 고른다
  trafficExt('lane-choice.js').then(m => { LC = m.createLaneChoice({ agents, laneCount, laneOffset }); }, () => {});
  let SP = null; // 줄이 긴 쪽에 초록불을 더 준다
  trafficExt('signal-split.js').then(m => { SP = m.createSplit({ agents, lights, laneCount }); }, () => {});
  const drP = trafficExt('driving.js').then(m => { DR = m.createDriving(agents); }, () => {});
  const rxM = trafficExt('regional.js').then(m => m.fuseBusStops ? m : trafficExt('regional.js?q=1'));
  const readySignals = Promise.all([Promise.all([fetch(assetUrl('data/seoul-signals.bin'))
    .then(r => (r.ok ? r.arrayBuffer() : null)), rxM])
    .then(async ([ab, m]) => {
      if (disposed || !ab) return 0;
      if (m.deckSteps) await work.run(m.deckSteps(edges));
      if (disposed) return 0;
      const n = m.fuseSignals(m.parseSeoulSignals(ab), { lights, edges, nodes, edgeBuckets, corridorOffset, SIGNAL_FLAG });
      const plan = await trafficExt('signal-plan.js').catch(() => null); // 배분과 연동(추정). 없으면 예전 신호 그대로
      if (plan && !disposed) { await work.run(plan.planSignals(graph, inBox)); regionPlan = plan.createRegionPlan?.(); }
      if (n) { realSignalsLoaded = n; if (Number.isFinite(lastLightPx)) { refreshNearbyLights(lastLightPx, lastLightPz); updateLightColors(); } }
      return n;
    })
    .catch(() => 0), rxM.then(m => {
      rush = m.createQueues({ graph, arm, pickLane, buildRoadGraph, hashSeed, agents, laneCount, laneOffset, stopRem, turnOf, usesKerbLane, laneFits, chooseNextEdge, signalPhaseState, throughEnd, unseen, corridorOffset, getData: (f, signal) => fetch(assetUrl(f), { signal }).then(r => !r.ok ? null : f.endsWith('.json') ? r.json() : r.arrayBuffer()) });
      RX = m;
    }, () => {}),
    drP, jmP, trafficExt('car-free.js').then(m => m.loadCarFree()).then(c => { CF = c; }, () => {})]).then(([v]) => v);
  // 서울 밖(전국 청크): 근경 청크 도로(주소 도로 + OSM 골목)로 같은 규칙의 그래프를 만들어 서울 그래프 뒤에 붙인다. 신호는 간선(c 1, 2)
  // 교차로에 추정(서울 같은 실제 신호 자료 없음), 일방은 OSM 표시(roadSegs o)와 나란한 짝 선 추정. 버스는 서울 노선뿐이라 붙이지 않는다.
  // 900 m 움직이거나 도로가 15 % 넘게 늘면 다시 만들고, 옛 간선은 dead로 남겨 그 위 차는 끝에서 가까운 새 간선으로 넘어간다.
  const E0 = edges.length, N0 = nodes.length, KB = new Set();
  let krCc = -1, krCt = 0, krArr = -9, slicedGame = 0, L0 = -1, krX = NaN, krZ = NaN, krN = 0, krC = -1, kqX = NaN, kqZ = NaN, krF = 0, krR = [], krV = -1, krLiv = '', krW = new Set();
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
  // 실제 노선 버스 (번들 밖 traffic-ext/bus-service.js): 자료가 있는 곳에서는 추정 노선 대신 시간표대로 다닌다. bsV: 마지막으로 놓은 자료의 판
  let BS = null, bsV = 0, BF = null; // BF: 광역, 2층, 마을버스 모델(traffic-ext/bus-forms.js)
  trafficExt('bus-service.js').then(m => { if (!disposed && manifest?.origin) BS = m.createBusService({ origin: manifest.origin, get: (u, init) => fetch(assetUrl(u), init).then(r => r.ok ? r.json() : null) }); }, () => {});
  // 버스가 길 e에서 설 자리. 실제 노선이 서지 않는 정류장은 지나간다
  const busStop = (ag, e) => BS?.on && !BS.calls(ag, e) ? 0 : e.stopS;
  const stopOn = (ag, e) => ag.isBus ? busStop(ag, e) : ag.hw && !ag.ic ? e.ts : 0;
  const regionalBuses = () => {
    perfN.buses++; bsV = BS?.ver;
    const ud = scene?.userData, xs = krN ? ud?.xs : null, t0 = performance.now();
    krV = ud?.xsV | 0;
    if (inNorth(krX, krZ)) {
      krR = []; krCS = []; krNR = krB = krCo = null; BS?.clear();
      if (ud?.xsE?.length) { ud.xsE = []; ud.xsEV++; }
      taxiColours('');
      return;
    }
    // [BLDG-B] estimated stops on main roads the stop data leaves bare (regional.js estArterialStops): routes run over them, and
    // public/props/rural-stops.js draws them (scene.userData.xsE, xsEV) as a slim shelter or a stop sign pole
    //   (only those on a planned route: regional.js estRouted)
    BS?.load(krX, krZ);
    const real = krN && BS && RX ? BS.plan(graph, E0, edges.length, krX, krZ, 1500, () => RX.planRegionalBuses(graph, E0, null)) : null;
    coachMode();
    let xe = !real && RX?.estArterialStops && xs ? RX.estArterialStops(graph, E0, xs) : [];
    const o = real || (RX ? RX.planRegionalBuses(graph, E0, xs && [...xs, ...xe], ridingAgent) : { routes: [], stops: 0, edges: 0 });
    if (xe.length) xe = RX.estRouted(graph, xe);
    if (ud && (xe.length || ud.xsE?.length)) { ud.xsE = xe; ud.xsEV = (ud.xsEV | 0) + 1; }
    BF?.expect(krR = o.routes); krB = { ...o, est: xe.length, ms: performance.now() - t0 };
    // [BLDG-A] V36 night lines among the planned routes (traffic-ext/regional.js nightRoutes)
    krNR = !real && RX?.nightRoutes ? RX.nightRoutes(krR, krX, krZ) : null; nbWas = null;
    // [BLDG-C] a re-plan makes new route objects in a new order, and buses kept their old index (ag.krt): they read another route's order
    // (the bus ride card lost its next stops for ~15 s) and the relabel below renamed the bus the player rode. Re-pick each regional bus's
    // route on its edge, the route with its shown name first (gpu-a shots-1213-l)
    // The bus the player rides keeps the route object it boarded (ag.kro) until a route with its label covers its edge again, so it
    // does not wander off route for a while (the card had no next stops for ~15 s)
    for (const a of agents) if (a.isBus && a.active && a.edge?.kr && !a.edge.dead) rebindBus(a);
    // [BLDG-B] the regional intercity terminals (traffic-ext/terminals.js) join the stops the coach planner reads, first, so their loops win
    const oc = RX?.planRegionalCoaches?.(graph, E0, coachOn ? [] : TB && krN ? [...TB.stops(manifest.origin), ...(xs || [])] : xs, krX, krZ); krCS = oc?.spawn || []; krCo = oc;
    TB?.plan(edges, E0, coachOn ? BS.bays() : null);
    IC?.plan(edges, E0); coachMode();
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
    for (const a of agents) if (a.isBus && a.kind !== 'coach') {
      if (!busCol.has(a)) busCol.set(a, a.im.getColorAt(a.slot, _col).getHex());
      if (key) packLiv(a.im, a.slot, a.slot % 3 ? L : [L[1], L[0], L[2]]); else a.im.setColorAt(a.slot, _col.setHex(busCol.get(a)));
      a.im.instanceColor.needsUpdate = true; BF?.paint(a);
    }
  };
  let krB = null, krCS = [], krJC = [], krJB = [], krJA = [], krJR = [], krAP = [], krCo = null, krNR = null, nbOn = false, nbWas = null, bhWas = -1, dayLimit = -1, sNight = false;
  let HD;
  readySignals.then(() => {
    L0 = lights.length; lastLightCommit = -2;
    trafficExt('hd-traffic.js').then(m => {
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
    const late = rush?.late?.(); // 늦게 온 실측 신호 묶음
    if (L0 < 0 || !RX || !streamer?.roadWaysAround || cc === krC && !late && Mhypot(px - kqX, pz - kqZ) < 100) return;
    // In the first 6 s after a game teleport the city's chunks land a few at a time and each landing rebuilt the whole graph
    // (20 to 70 ms each, Gwangju 2026-12-18). Once a first graph exists, wait until no chunk has landed for 0.6 s.
    if (cc !== krCc) { krCc = cc; krCt = simTime; }
    if (slicedGame && krN && simTime < krArr + 6 && simTime - krCt < .6) return;
    krC = cc; kqX = px; kqZ = pz;
    let seoul = 0;
    eachNear(edgeBuckets, Mfloor(px / 250), Mfloor(pz / 250), id => { if (id < E0) seoul = 1; }, 6);
    const W = seoul ? [] : [...streamer.roadWaysAround(px, pz, 1200)].filter(s => s.c <= 4 && (!s.ys || s.bridge && s.f<128) && s.pts.length > 1), n = W.length;
    const wait = !seoul && rush.ready?.(px, pz, simTime) === false; // 실측 신호 묶음(signal-survey/packs.js): 길이 오기 전에 미리 청하고 잠깐 기다린다
    // [BLDG-B] rebuild on road turnover, not only growth: near chunks unloading and loading within 900 m can keep the count equal or smaller
    // (reviewer 1211 item 2). Ways are the streamer's per-chunk road objects, so a set of the last build's ways tells added and removed ones.
    let add = 0;
    for (const s of W) add += !krW.has(s);
    if (n ? !late && Mhypot(px - krX, pz - krZ) < 900 && add + krW.size - (n - add) <= krN * 0.15 + 4 : edges.length === E0) return;
    if (n && wait) { krC = -1; return; }
    const k0 = krN;
    perfN.graph++;
    FX?.portFld.clear(); // Rebuilt graphs can reuse both node IDs and edge counts.
    krX = px; krZ = pz; krN = n; krW = new Set(W); plT = 0;
    // A car can finish a retired edge. Drop its queue flag with the signal so rush.note never reads lights[-1].
    for (let i = E0; i < edges.length; i++) Object.assign(edges[i], { dead: 1, u: N0, v: N0, el: -1, jc: 0, ms: null });
    for (const k of KB) { const a = edgeBuckets.get(k).filter(id => id < E0); a.length ? edgeBuckets.set(k, a) : edgeBuckets.delete(k); }
    rush.retire?.(); KB.clear(); edges.length = E0; nodes.length = N0; lights.length = L0; krJC.length = krJB.length = krJA.length = krJR.length = krAP.length = 0;
    nodes.push([0, 0, 9, [], -1, N0]);
    LY?.clear();
    if (!n) return regionalBuses();
    const E1 = edges.length;
    rush.attach(W, manifest.origin, CF, KB, krJC, krJA, krJR, krJB);
    regionPlan?.(graph, inBox, E1);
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
      const be = RX.remapRoad(graph, E1, a, BS?.on);
      dropHail(a); a.nf = a.nx = a.n2 = a.n2e = a.rc = null; a.turn = 0;
      if (be) {
        // Keep the lane through streaming, clamping to the rebuilt road.
        a.lane = pickLane(a, be, 1); a.edge = be;
        if (a.isBus && be.kr) rebindBus(a);
      } else a.respawn = 1;
    }
    if (!k0 || simTime < krF) {
      if (!k0) krF = simTime + 6;
      const pick = a => a !== ridingAgent && (!k0 || !a.active || a.edge?.dead);
      // A second town can load within the six-second fill window. Keep remapped traffic,
      // but let setOff apply the new town's density before reusing any extra slots.
      for (const a of agents) if (a.xtra && pick(a)) a.off = true;
      anyView = true;
      spawnAll(px, pz, pick);
      anyView = false;
    }
  };
  // 서울 골목(번들 밖 traffic-ext/alleys.js): 위 그래프에는 큰길뿐이라 플레이어 둘레의 골목 길을 따로 만들어 잇는다. 골목 간선에는 e.ly가 있다.
  let LY = null;
  const nearRoads = (x, z, fn, r) => { eachNear(edgeBuckets, Mfloor(x / 250), Mfloor(z / 250), id => fn(edges[id]), r); LY?.near(x, z, fn, r); };
  if (streamer?.roadWaysAround) readySignals.then(() => trafficExt('alleys.js')).then(m => {
    if (!disposed) LY = m.createAlleys({ edges, nodes, lights, edgeBuckets, streamer, mkEdge, sample: sampleEdgeAt, laneCount, laneOffset, laneRight, hash: hashSeed, agents, aid, st, stopRem, turnOf, next: chooseNextEdge, asset: assetUrl, now: () => simTime, runs: () => DP?.runs, turns: () => DP?.turns, trip: () => APM?.on && APM.AP });
  }, () => {});
  const seoulStops = seoulStopSurvey(graph, assetUrl, rxM, () => disposed);
  seoulStops.approach(st?.pos);

  // 오픈월드식 스폰 고리: 승용차는 플레이어 60~420m(버스 700m) 안의 도로에만 둔다. 카메라 앞 220m 안에는 새로 나타나지 않게 한다.
  // [BLDG-B] BUS_RK: regional city buses start within 450 m (not 700 m; they still go back to the pool beyond 700 m). The 12 buses spread
  // over 12 estimated routes and a 700 m ring passed a given downtown shelter once in 6 min or less (Daejeon Dunsan 1, Gwangju 0;
  // tests/korea-bus-shelters.mjs); started nearer, 5 to 7 pass. (Sending them back beyond 450 m too gave more, but every return is an
  // edge change off the route order that tests/korea-regional-bus-stops.mjs counts.)
  // 서울 가까운 자리 (추정, 단순화): 서울 승용차가 다시 나타날 때 NEAR_P 몫은 고리 안쪽 NEAR_R m까지만 고르고, 화면 밖에서
  //   FAR_SEOUL(m 제곱) 넘게 멀어지면 되돌린다 (지방과 북쪽은 FAR_KR). 차 수와 고리(60 ~ 420 m)는 그대로다.
  //   예전에는 차의 절반이 300 ~ 550 m 밖 신호에 서 있어, 강남대로 한낮 200 m 안에 8대뿐이었다 (tests/seoul-near-ring.mjs에 잰 값).
  //   화면 안의 차는 되돌리지 않고(inShot), 카메라 앞 220 m 안에는 새로 나타나지 않는 규칙은 그대로다
  //   nearSp: 달리던 차가 되돌아올 때만 켠다. 도착(순간이동, spawnAll)은 예전처럼 온 고리에서 골라 먼 큰길에도 차가 선다
  const NEAR_P = .6, NEAR_R = 300, FAR_SEOUL = 470 ** 2, FAR_KR = 302500;
  let nearSp = 0;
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
  const tight = e => e.kr && !e.ow && e.w < 4.2; // two cars cannot pass
  const back = e => e.kr && (e.c > 3 || !e.ow && e.w < 6.5); // a back street: extra cars mostly keep to the main roads (estimate)
  function pickSpawnEdge(px, pz, wantBus, salt, ring = wantBus ? (krN && krR.length ? BUS_RK : BUS_R) : SPAWN_R, hw, zn) {
    _candEdges.length = 0;
    const local = !krN && !wantBus && !hw && !zn && ring === SPAWN_R;
    const lo2 = ring[0] ** 2, hi2 = (local && nearSp && hashSeed(salt, 47) < NEAR_P ? NEAR_R : ring[1]) ** 2, ca = (st?.camYaw ?? (st?.yaw ?? 0) - PI) + PI, fx = Msin(ca), fz = Mcos(ca);
    // A long arterial can extend into the ring even when its midpoint is outside.
    // Use the same seeded chainage as placement. Half the arc length bounds
    // distance to the midpoint of the chord, even for a winding polyline.
    let d2, inside = 0, mass = 0, inner;
    const ok = (e, merge = null) => {
      let dx = (merge ? merge[0] : e.mx) - px, dz = (merge ? merge[1] : e.mz) - pz;
      if (!merge && (local || e.rw && !wantBus && !hw && !zn)) {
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
      // the queue starts at the merge end (tailOf), so test that point: after the carriageway rebuild some ramps run 1 km and more,
      // and their midpoint is out of the spawn ring while their merge is in it
      for (const e of krJR) if (!e.dead && ok(e, nodes[e.v])) _candEdges.push(e);
      if (_candEdges.length) { _jamSp = 1; return _candEdges[Mfloor(hashSeed(Mround(px) + salt * 83, Mround(pz) + salt * 67) * _candEdges.length)]; }
    }
    // [BLDG-B] near an airport a share of the respawns starts on its approach roads (regional.js AIR_SPAWN x the flight level airL)
    if (airL > 0 && !wantBus && !hw && !zn && krAP.length && hashSeed(salt, 43) < airL * RX.AIR_SPAWN) {
      for (const e of krAP) if (!e.dead && ok(e)) _candEdges.push(e);
      if (_candEdges.length) return _candEdges[Mfloor(hashSeed(Mround(px) + salt * 79, Mround(pz) + salt * 71) * _candEdges.length)];
    }
    // [BLDG-B] regional coaches start on their terminal loops (planRegionalCoaches spawn edges) when one is out of view
    if (hw && krCS.length) { for (const e of krCS) if (!e.dead && ok(e)) _candEdges.push(e); if (_candEdges.length) return _candEdges[Mfloor(hashSeed(Mround(px) + salt * 97, Mround(pz) + salt * 53) * _candEdges.length)]; }
    if (local && !anyView && LY) { const e = LY.spawn(salt, ok); if (e) return e; }
    if (vEdges.length && local) {
      const weight = deckShare(px, pz), u = deckSeed(px, pz, salt);
      if (u < weight) {
        let sum = 0;
        for (const e of vEdges) if (e.vm && ok(e)) { _candEdges.push(e); sum += e.vm; }
        let pick = sum * (u / weight);
        for (const e of _candEdges) if ((pick -= e.vm) < 0) return e;
      }
    } else if (vEdges.length && (salt & 1)) for (const e of vEdges) if ((!wantBus || e.b) && !(hw && e.c) && (!zn || (zn === 'xo' ? e.kr && !e.c : zn === 'sweep' ? onNetwork(e) : FX?.edgeOk(zn, e))) && ok(e)) _candEdges.push(e);
    if (!_candEdges.length && edges.length) {
      const r = Mceil(ring[1] / 250);
      const scan = fn => eachNear(edgeBuckets, Mfloor(px / 250), Mfloor(pz / 250), id => {
        const e = edges[id];
        if (!fn(e)) return;
        let k = e.kr && !e.c && !wantBus && !hw && !zn && RX?.HW_SPAWN ? Mmax(2, Mround(e.L / 1000 * RX.HW_SPAWN)) : 1 + (e.c <= 2 && !wantBus);
        // extra Seoul slots start where the traffic is: by carriageway area (width x length up to 200 m), so a 10 lane avenue outweighs
        //   an alley about 17 to 1 (one sample per edge let the many side streets take most of them, off the big roads the player sees)
        //   and eight times more often ahead of the camera on a link that drives towards it, so they come into view: the base fleet is
        //   spread round the player and at a junction most of it queued behind the view (Gangnam Station north view, 2026-12-22: about
        //   140 of 155 cars within 400 m were behind the camera)
        //   (extra cars use the whole ring, not NEAR_R: the links ahead that feed the view start 220 m out, past most of NEAR_R's cone)
        // In the regional cities too. None starts in a two-way alley with no room to pass: they met head on there and stood (Seomyeon).
        if (xSp && krN && tight(e)) k = 0;
        else if (xSp && (local || krN && e.c && !wantBus && !hw && !zn)) {
          const a = nodes[e.u], b = nodes[e.v], ahead = (e.mx - px) * fx + (e.mz - pz) * fz > 0;
          k = Mmax(1, Mround(e.w * Mmin(e.L, 200) / (back(e) ? 1600 : 400))) * (ahead && a && b && (b[0] - px) ** 2 + (b[1] - pz) ** 2 < (a[0] - px) ** 2 + (a[1] - pz) ** 2 ? 8 : 1);
        }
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
      scan(e => (!wantBus || e.b) && !(hw && e.c) && (!zn || (zn === 'xo' ? e.kr && !e.c : zn === 'sweep' ? onNetwork(e) : FX?.edgeOk(zn, e))) && e.L >= 22 && ok(e) && (e.bridge || coverAt?.(e.mx, e.mz) !== 3));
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
    // Prefer a nearby arterial on snow duty. Keep the normal visibility and
    // clearance checks, and retain a fallback for places with only local roads.
    if (zn === 'sweep' && NS?.plowing) {
      let count = 0, rank = 0;
      for (const e of _candEdges) {
        if (e.cf || e.ys || e.dead || !onNetwork(e) || e.c < 1 || e.c > 2) continue;
        const score = (e.mx-px)**2 + (e.mz-pz)**2 < 180**2 ? 2 : 1;
        if (score > rank) { count = 0; rank = score; }
        if (score === rank) _candEdges[count++] = e;
      }
      if (count) _candEdges.length = count;
    }
    // A short exit ramp can still be tagged as expressway. Prefer through
    // links for Seoul coaches. Streamed decks may lack a graph node.
    // Keep the original pool if no through link is known.
    if (hw && !krN) {
      let w = 0;
      for (const e of _candEdges) if (!e.cf && nodes[e.v]?.[3].some(id => {
        const f = edges[id];
        return f && !f.c && !f.cf && !f.dead && f.v !== e.u;
      })) _candEdges[w++] = e;
      if (w) _candEdges.length = w;
    }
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
  const triedCurbs = new Set(), curbSamples = [];
  let curbBudget = 0;
  const curbOf = e => {
    if (e.cr || e.ys || !coll?.hasRoad || curbBudget <= 0 || triedCurbs.has(e)) return;
    triedCurbs.add(e);
    // A long bridge can leave the loaded area halfway across. Check the
    // entire edge before scanning its width, reusing the sampled normals.
    const N = Mmax(1, Mceil(e.L / 15));
    for (let k = 0; k <= N; k++) {
      // 교차로 끝 12m는 옆길 보도가 걸리므로 안쪽 값을 쓴다.
      const p = curbSamples[k] ||= new Float64Array(4);
      p[0] = e.L > 30 ? Mmax(12, Mmin(e.L - 12, e.L * k / N)) : e.L * 0.5;
      sampleEdgeAt(e, p, p);
      if (!coll.hasRoad(Mfloor(p[0] / 500), Mfloor(p[1] / 500)) || coll.roadReady?.(p[0], p[1], e.w * 0.5 + 40) === false) return;
    }
    const R = new Float32Array(N + 1), Lf = new Float32Array(N + 1);
    const paint = !e.bridge && !e.ow && !e.sep && e.w >= 10.5 && e.L >= 30 ? {code:0} : null;
    let code = 0, samples = 0;
    for (let k = 0; k <= N; k++) {
      const p = curbSamples[k], x = p[0], z = p[1], tx = p[2], tz = p[3];
      // 가로로 0.5m씩 훑어 보도가 아닌 도로면(차도) 구간을 찾고, 선에 가장 가까운 구간의 양 끝을 연석으로 본다.
      // Sample the pavement of this approach. A sidewalk under a deck
      // and a ramp crossing overhead are on other levels.
      const W = e.w * 0.5 + 10, level = surfY(e, x, z, Infinity, tx, tz);
      let best = null, bd = 1e9, a0 = NaN, near2 = -1, bR = null, bL = 0, onC = 0;
      if (paint) paint.code = 0;
      for (let o = -W; o <= W + 1e-6; o += 0.5) {
        const px = x - tz * o, pz = z + tx * o, kd = coll.kindAt(px, pz, e.bridge, level, paint && Mabs(o)<.25 ? paint : null), sw = kd > 1, cw = kd === 1;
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
      if (paint?.code > 0) {
        code = !code || code === paint.code ? paint.code : -1;
        samples++;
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
    // A kerb on a parallel carriageway can be closer to a sample than
    // its own kerb, especially beside a traffic island. Repair invalid
    // cross sections as a pair, using both sides of the same neighbours.
    // Only a separately mapped direction is expected to straddle its axis.
    for (let i = 0, a = -1; i <= R.length; i++) {
      if (i < R.length && (R[i]+Lf[i] < 2.45 || (e.ow || e.sep) &&
          (R[i] < -.5 || Lf[i] < -.5 || R[i]+Lf[i] < Mmin(e.w*.55, 7)))) continue;
      if (i > a+1) {
        const b = i < R.length ? i : a, p = a < 0 ? b : a;
        for (let k = a+1; k < i; k++) {
          const t = (k-a)/(i-a);
          R[k] = b < 0 ? e.w*.5 : R[p]*(1-t)+R[b]*t;
          Lf[k] = b < 0 ? e.w*.5 : Lf[p]*(1-t)+Lf[b]*t;
        }
      }
      a = i;
    }
    curbBudget -= N;
    const med = a => Array.from(a).sort((p, q) => p - q)[a.length >> 1];
    e.crA = R; e.clA = Lf; e.cr = med(R); e.cl = med(Lf);
    // Same width and lane count as hd-paint. Only a plain two-way
    // road with one painted divider per side has an unambiguous slot.
    const span = Mfloor(code/16)*.1-.5;
    const lanes = (code-Mfloor(code))*32 || Mfloor(span/3.15+.35);
    e.hdDivider = samples >= 2 && !(code&15) && lanes === 2 ? span*.5 : 0;
  };
  const tlS = [0, 0];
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
    const path = keep && from?.laneRoutes?.[ag.lane];
    if (path && path[0] === e) return Mmin(n - 1, path[1]);
    if (keep && from?.krMerge===e) return n-1;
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
      ag.icK = d.k; ag.icX = d.to[0]; ag.icZ = d.to[1]; ag.icS = IC.entryS ?? 2;
      return e;
    }
    return null;
  };
  const congestion = (ag, e) => e.jw && jamL && !ag.pursuit && !ag.sr ? e.jw * jamL : 0;
  // 이륜차(배달, 시골 오토바이: scooter_125)는 고속도로에 못 들어간다(도로교통법 제63조)
  const noHw = (ag, e) => e.kr && !e.c && (ag.xtra && ag.kind !== 'truck' && ag.kind !== 'kcar_box' || ag.kind === 'delivery' || ag.kind === 'meal' || ag.kind === 'moto' || ag.kind === 'post');
  function spawnAgent(ag, px, pz, salt, ring, tries = 4, at = null, rankDeparture = false) {
    if (ag.skid || ag.condition != null) impacts?.forget(ag);
    if (ag.isBus) { ag.way = ag.doorAt = null; ag.waitUntil = 0; ag.servedStop = false; }
    dropHail(ag); ag.run = null; ag.sch = null; ag.ns = null; ag.pT = null; ag.ru = ag.wild = false; ag.rh = ag.mw = null; ag.rb = ag.fr = ag.pull = ag.box = 0; perfN.spawns++; ag._hs = 0; ag._gx = NaN; if ((xSp = ag.xtra > 0)) nearSp = 0;
    _jamF = ag.jrF; ag.jrF = 0;
    // [BLDG-A] V53 evening parcel rounds near Busan and Daegu homes: most box vans and 1 t trucks start on a residential street (zone 'home')
    const hs = vanEve > 0 && !ag.fz && (ag.kind === 'kcar_box' || ag.kind === 'truck') && hashSeed(salt, 11) < 0.9 * vanEve;
    let ah = null; // a start far ahead in the picture (ahead.js)
    const bs = !at && ag.isBus && !ag.off && BS?.on ? BS.start(ag, anyView, (x, z) => unseen(x, z, px, pz)) : null, e = at ? at[0] : ag.off || !bs && ag.isBus && BS?.on ? null : bs ? bs.e : ag.ic ? icStart(ag, px, pz) : (ah = ahOn && !anyView && !ring && !ag.xo && !ag.isBus && !ag.hw && !ag.fz && !ag.emg && !ag.police ? AH.pick(salt) : null) || (hs && !ag.xo && pickSpawnEdge(px, pz, false, salt, ring, false, 'home')) || pickSpawnEdge(px, pz, ag.isBus, salt, ring, ag.hw, ag.xo ? 'xo' : ag.fz);
    if (!e || !tries && noHw(ag, e)) { ag.active = false; ag.edge = null; return writeInstanceMatrix(ag); }
    // A through truck should not start in a two-way alley too narrow for a
    // passing car. Keep home delivery rounds and the rural fallback.
    const single = e.kr && !e.ow && ag.kind==='truck' && !ag.fz && !hs && e.w<ag.wid+PCB.wid+.6;
    if (tries && !at && (e.ly && !LY.fits(ag) || tries>2 && single || e.forkFrom != null && e.el >= 0 && edges[e.forkFrom].el === e.el || noHw(ag, e) || tries > 2 && (ag.police || ag.emg) && e.kr && !e.c))
      return spawnAgent(ag, px, pz, salt + 17, ring, tries - 1);
    const m = ag.motion;
    if (ag.isBus) { if (e.kr && !bs) { ag.krt = krPick(e, ag); ag.kri = krR[ag.krt]?.seq?.indexOf(e) ?? -1; } busLine(ag, e); }
    // [BLDG-A] V51 container truck trip from where it is placed, the way its road points
    if (ag.fz === 'port') { const k = e.pts.length; FX?.portTrip?.(ag, e.mx, e.mz, e.pts[k - 2] - e.pts[0], e.pts[k - 1] - e.pts[1]); }
    // [BLDG-B] a private car respawning in a rental-car zone (regional.js rentalShare) takes a rental body colour, given back when it
    //   respawns as an own car (rc0: its palette colour)
    if (RENT_K.has(ag.kind) && RX?.rentalShare) { const w = e.kr && hashSeed(salt, 47) < RX.rentalShare(e.mx, e.mz, manifest.origin); if (w || ag.rc0 != null) { if (ag.rc0 == null) ag.rc0 = ag.im.getColorAt(ag.slot, _col).getHex(); ag.im.setColorAt(ag.slot, _col.setHex(w ? RX.RENT_COLS[Mfloor(hashSeed(salt, 53) * RX.RENT_COLS.length)] : ag.rc0)); ag.im.instanceColor.needsUpdate = true; ag.rent = w ? 1 : 0; if (!w) ag.rc0 = null; } }
    ag.gwE = null; ag.gwT = 0; ag.towed = false;
    ag.edge = e; ag.active = true; ag._u = !e.ys; ag.spawnN = (ag.spawnN || 0) + 1; ag.lane = pickLane(ag, e); ag.rtW = ag.turn = ag.pt = ag.sig = 0; ag.cv = ag.jq = ag.hl = ag.shiftE = ag.rampExit = ag.rtH = null; ag.sr = ag.emg && !anyView && hashSeed(salt, 7) < 0.3; ag.lo = NaN; ag.sa = ag.bp = ag.br = 0; ag.pv = ag.py = NaN; ag.swT = ag.stuckT = ag.blockT = ag.respawn = ag.blockRecycle = 0; ag.bx = -1; ag.bt = 1e9;
    if (ag.isBus) BF?.dress(ag, !e.kr);
    if (ag.sr) barNow(ag);
    m[0] = ah ? AH.place(e, salt) : spawnS(e, salt, !ag.isBus && !ag.hw && !ag.fz); if (m[0] < 0) ah = null, m[0] = spawnS(e, salt, true); m[1] = ag.maxSpeed * 0.6; m[2] = 0;
    // Loop coaches can start a block short of their terminal. Count down only after a call.
    m[3] = ag.hw && !ag.ic ? 0 : 5; m[11] = NaN;
    const jq = _jamSp && !at && (e.el >= 0 || e.jr) && !inBox(e);
    _jamSp = 0; ag.jrG = null;
    if (e.kr && !ag.isBus) { ag.nf = ag.rc = ag.n2e = ag.nx = ag.otE = null; ag.sigT = ag.rw = ag.otT = 0; }
    // Start regional service on approach. A new bus has no previous stop to cool down from.
    if (bs) { m[0] = bs.s; ag.servedStop = e.stopS > 0 && m[0] > e.stopS; }
    if (ag.isBus && (e.kr || bs) && !at) {
      m[3] = 0;
      if (e.stopS > 0 && !bs) {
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
    if ((ag.hw || ag.kind === 'coach') && e.c) m[1] = Mmin(m[1], 14);
    // [BLDG-B] a car placed on an expressway joins the flow near its speed: 0.6 x the 13 m/s car base speed is 28 km/h, and each such
    //   start in the middle of 100 km/h traffic set off a stop-and-go wave (Gyeongbu near Cheonan, edge mean 46 km/h)
    if (e.kr && !e.c && !ag.ic && (!ag.isBus || ag.kind === 'coach') && e.vl > 0) m[1] = Mmax(m[1], (ag.len >= 6 || ag.kind === 'truck' ? Mmin(e.vl, 80 / 3.6) : e.vl) * 0.85); /* 대형 화물 80 km/h(street-traffic HEAVY) */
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
    // A long link can put a coach beside the player despite its distant
    // midpoint. Check the actual spawn, except for explicit departures
    // and traffic on a different level.
    let blocked = !at && Mabs(m[4] - px) < 10 && Mabs(m[6] - pz) < 10 &&
      Mabs(m[5] - (st?.pos?.y ?? m[5])) < 3.5;
    if (!blocked && (!krN || ah) && !at && !ring && !ag.isBus && !ag.hw && !ag.fz) {
      const d = (m[4] - px) ** 2 + (m[6] - pz) ** 2;
      blocked = ah ? !AH.fits(m[4], m[6]) : d < SPAWN_R[0] ** 2 || d > SPAWN_R[1] ** 2 || !anyView && inShot(ag);
      if (ah && !blocked) AH.took();
    }
    // 다른 차와 겹치는 자리에는 나타나지 않는다.
    if (!blocked) for (const o of agents) if (o !== ag && o.active && o.edge && !(jq && (o.edge === qe && (o.lane !== ag.lane || o.motion[0] - o.len * 0.5 > m[0]) ||
        ((qe !== e && o.edge === e) || (qe === e && o.edge === e.jup)) && e.jup?.el < 0 && e.jup.dx1 * e.dx0 + e.jup.dz1 * e.dz0 > .96 &&
        Mhypot(o.motion[4]-m[4],o.motion[6]-m[6]) > (o.len+ag.len)*.5)) && Mabs(o.motion[4] - m[4]) < 10 && Mabs(o.motion[6] - m[6]) < 10 && (!o.edge.ys && !e.ys || Mabs(o.motion[5] - m[5]) < 3.5)) {
      if (jq && rush.opposite(qe, ag, o)) continue;
      // A rank departure replaces an existing parked taxi at the kerb. A car
      // in the next carriageway can be inside the 10 m box without touching it.
      if (rankDeparture && Mhypot(o.motion[4] - m[4], o.motion[6] - m[6]) >
          (Mhypot(o.len, o.wid) + Mhypot(ag.len, ag.wid)) * .5 + 1.5) continue;
      blocked = true; break;
    }
    // [BLDG-B] on an expressway a car appears only with a following gap to the cars in its lane (1.5 s at the speed it starts with, or
    //   at the speed of the car behind): a car put 10 m ahead of a car at 100 km/h made it brake hard and set off a stop-and-go wave
    if (!blocked && !at && e.kr && !e.c) for (const o of agents) if (o !== ag && o.active && o.edge === e && o.lane === ag.lane) {
      const ds = o.motion[0] - m[0], need = (o.len + ag.len) * 0.5 + 1.5 * (ds > 0 ? m[1] : o.motion[1]);
      if (Mabs(ds) < need) { blocked = true; break; }
    }
    if (blocked) {
      if (tries && !at && !ag.ic) { ag.jrF = _jamF; return spawnAgent(ag, px, pz, salt + 17, ring, tries - 1); }
      ag.active = false; ag.edge = null; ag.jrF=_jamF; writeInstanceMatrix(ag); return false;
    }
    ag.rankFare = rankDeparture;
    if (rankDeparture) ag.xo = false;
    // A busy lane may have rejected this exact departure. Only consume
    // its timetable slot after a collision-free start.
    if (ag.ic && !at) {
      const i=icDue.findIndex(d=>d.k===ag.icK);
      IC.took(ag.icK);
      icDue.splice(i,1);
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
  // School runs, night services and roadworks query the same active graph.
  const onNetwork = e => !!e.kr === !!krN;
  function edgesNear(x, z, r) {
    const out = [];
    eachNear(edgeBuckets, Mfloor(x / 250), Mfloor(z / 250), id => {
      const e = edges[id];
      if (e && onNetwork(e)) out.push(e);
    }, Mceil(r / 250));
    return out;
  }
  const serviceLane = (e, l, s) => laneOffset(e, l, 1.9, s);
  function servicePoint(e, s, offset) {
    _lp[0] = s;
    sampleEdgeAt(e, _lp, _lp);
    return [_lp[0] - _lp[3] * offset, _lp[1] + _lp[2] * offset];
  }
  const srCtx = {
    get scene() { return scene; },
    edgesNear, ok: onNetwork, get minC() { return krN ? 2 : 1; },
    // 서울 학교: 어린이보호구역 사각형(학교 면 + 18 m)에서 학교 면, 1.5 km 안
    get yards() { return krN ? null : () => szA.filter(q => Mabs(q[0] - srX) < 1500 && Mabs(q[1] - srZ) < 1500).map(q => ({ x: q[0], z: q[1], ux: q[2], uz: q[3], Lx: Mmax(10, 2 * q[4] - 36), D: Mmax(10, 2 * q[5] - 36) })); },
    laneCount, laneOff: serviceLane,
    at: servicePoint,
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
  let xh = null, xhP = null, sp = null, spP = null;
  let NS = null, nsP = null, nsX = 0, nsZ = 0;
  const nsCtx = {
    edgesNear, ok: onNetwork, get noGarbage() { return !krN; }, /* 서울(지방 도로망 없음): 서울 길에서 쓸기, 제설, 물청소 차만(쓰레기차는 street-traffic) */
    unseen: (x, z) => unseen(x, z, nsX, nsZ), get agents() { return agents; },
    place: (ag, e, s) => { if (!freeAt(e, s, ag.len) || spawnAgent(ag, nsX, nsZ, 1, null, 0, [e, s]) === false) return false; ag.motion[1] = 2; ag.kb = 0; return true; },
  };
  const rwCtx = {
    edgesNear, ok: onNetwork, /* 서울 길도(지방 도로망이 없을 때) */
    out: e => (nodes[e.v]?.[3] || []).map(id => edges[id]).filter(Boolean), laneCount, laneOff: serviceLane, kerbOff: (e, s) => laneRight(e, s),
    at: servicePoint,
    yAt: (e, x, z) => surfY(e, x, z), agentsOn: e => agents.filter(a => a.active && a.edge === e), unseen: (x, z) => unseen(x, z, rwX, rwZ),
    toast: m => onToast?.(m), drive: () => st?.mode === 'drive', get dispatch() { return DP; },
    stopLines: P => stopLines(P), sig: (L, ax, ahead = 0) => signalPhaseState(L, simTime + ahead, ax, _sigOut).veh, flash: L => flashing(L), // red-light-cam.js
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
    const ag = agents.find(a => a.kind === 'taxi' && !a.c0 && !a.em && a !== ridingAgent && (!a.active || (a.motion[4] - rkPX) ** 2 + (a.motion[6] - rkPZ) ** 2 > 40000 && canRetire(a, rkPX, rkPZ)));
    return !!ag && spawnAgent(ag, rkPX, rkPZ, 1, null, 0, [be, bs], true) !== false;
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
    const ag = agents.find(a => a.kind === r.kind && !a.rsv && a !== ridingAgent && !a.sr && (!a.active || (a.motion[4] - px) ** 2 + (a.motion[6] - pz) ** 2 > 40000 && canRetire(a, px, pz)));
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
      let ag = agents.find(a => a.kind === 'taxi' && a.active && a.edge === be && !a.hl && !a.em && a !== ridingAgent && a.motion[0] < bs - 25 && a.motion[0] > bs - 200);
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
        const fr = at && agents.find(a => a.kind === 'taxi' && !a.off && !a.em && a !== ridingAgent && (!a.active || (a.motion[4] - rkPX) ** 2 + (a.motion[6] - rkPZ) ** 2 > 40000 && canRetire(a, rkPX, rkPZ)));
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
      let b = null, bd = r * r;
      visitObstacles(x, z, r, o => {
        const a = o.ref, d = (o.x - x) ** 2 + (o.z - z) ** 2;
        if (o.kind === 4 && a?.isCrowd && !a._rd && !a.ab && !a.st && !(a.wt > 0) && !a.hl && d < bd) { bd = d; b = a; }
      });
      return b;
    },
    setSlot: (i, x, z, yaw, show) => {
      const im = pkIM[9]; if (!im) return;
      if (!show) setM(im, im.pk0 + i, 0, -9999, 0, 0, 0, _zeroScale);
      else { const h = heightAt(x, z), r = coll?.roadAt?.(x, z, h + 1.5); setM(im, im.pk0 + i, x, r > -1e8 ? r : h, z, 0, yaw); }
      im.instanceMatrix.needsUpdate = true;
    },
  };
  let taxiRk = null;
  // [BLDG-B] pose a rest area actor's parked slot (hidden while away): road height on the road edge, lot asphalt top (+0.1 m) in the lot;
  // its parked entry moves with it (player car collisions)
  const restPose = a => {
    const im = a.im, m = a.pk?.motion; if (!im || a.pk?.skid) return;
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
    const out = [], r2 = r * r;
    visitObstacles(x, z, r, o => {
      if (o.kind || (o.x - x) ** 2 + (o.z - z) ** 2 > r2) return;
      const m = o.ref.motion; out.push({ x: m[4], z: m[6], yaw: Matan2(m[7], m[8]), speed: m[1], len: o.ref.len, wid: o.ref.wid });
    });
    return out;
  } };

  // [BLDG-A] rural motorbikes (fz 'rural', public/traffic-ext/freight.js) keep to village roads (c4) like coaches keep to c0: other roads only when no c4 road goes on
  // [BLDG-B] the estimated route a regional bus runs: of the routes through edge e (e.nbs), the one with fewest buses (ties by bus slot).
  // A bus took e.rt, the first route planned through the edge, at spawn and whenever it was off its route, so the first routes drew
  // every bus and a later route sharing their streets ran none (Ulsan 시청앞, route 9: no bus in 6 min; tests/korea-bus-shelters.mjs).
  // bus line number and name of its route (V36: N / 심야 on a night line during night service)
  function busLine(ag, e) { const rb = e.kr || BS?.on, r = rb ? krR[ag.krt] : ag.l0, nl = e.kr && nbOn && krNR?.has(ag.krt) ? RX.nightLine(r) : r; ag.lineNo = nl?.no || ''; ag.lineName = nl?.name || ''; ag.headwayMin = e.kr && !nbOn && !r?.real && RX?.busHeadway ? RX.busHeadway(r?.headwayMin || 0, rushH, RX.weekdayNow?.(), plK**.5) : r?.headwayMin || 0;
    // [BLDG-A] V38 player-facing label (regional: no estimate words; Seoul: none, so the shown label is lineNo / lineName, which street-traffic may renumber)
    const sh = rb && RX?.routeShow ? (nl !== r ? RX.nightShow(r) : RX.routeShow(r)) : null; ag.showNo = sh?.no; ag.showName = sh?.name;
  }
  const shNo = ag => ag.showNo ?? ag.lineNo, shName = ag => ag.showName ?? ag.lineName, bT = (k, ag) => T[ag.kind === 'coach' ? k + 'C' : shNo(ag) ? k : k + 'E'] || T[k]; /* 번호 없는(노선 추정) 버스의 알림 */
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
    const k = BS?.on ? BS.find(a, a.edge) : krSame(a.edge, a);
    a.krt = k ?? (BS?.on ? -1 : krPick(a.edge, a)); // -1: 이 둘레의 노선이 아니다. 안 보일 때 거둔다
    const route = krR[a.krt];
    if (!BS?.on || k == null) a.kri = route?.seq?.indexOf(a.edge) ?? -1;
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
  function routeSuccessor(route, ag, cur, ok) {
    const seq = route?.seq;
    if (!seq) return;
    let i = seq[ag.kri] === cur ? ag.kri : seq.indexOf(cur, Mmax(0, ag.kri ?? 0));
    if (i < 0) i = seq.indexOf(cur);
    if (i < 0) return;
    if (cur === ag.edge) ag.kri = i;
    const next = seq[i + 1 < seq.length ? i + 1 : route.loop | 0];
    if (next && !next.dead && (!ok || ok(next))) return next;
  }
  function chooseNextEdge(ag, cur, ok) {
    // 쫓는 순찰차: 플레이어가 그 갈림길에서 간 길
    if (ag.pursuit && PU) { const t = PU.next(cur); if (t && (!ok || ok(t))) return t; }
    if (ag.way) { const t = ag.way.get(cur); if (t && !t.dead && (!ok || ok(t))) return t; } // 정류장으로 부른 버스 (traffic-ext/bus-boarding.js)
    if (ag.sch) { const nx = SR.next(ag, cur); if (nx && (!ok || ok(nx))) return nx; }
    if (ag.ns && NS) { const nx = NS.next(ag, cur, (nodes[cur.v]?.[3] || []).map(id => edges[id])); if (nx && (!ok || ok(nx))) return nx; }
    // [BLDG-B] regional bus: next edge of its estimated route (planRegionalBuses e.nbs), so it calls at the route's stops in order
    if (ag.hw && !ag.ic && cur.hn && !cur.hn.dead && (!ok || ok(cur.hn))) return cur.hn;
    // 회전 차로에 못 들어가 노선을 벗어난 실제 노선 버스는 다음 정류장으로 돌아간다
    if (ag.isBus && BS?.on) { const nx = BS.back(ag, cur); if (nx && (!ok || ok(nx))) return nx; }
    // the ridden bus on the route it boarded (kept through a re-plan, see regionalBuses), back on the planned routes once one with its label covers cur
    if (ag.isBus && ag.kro && ag === ridingAgent) {
      const k = BS?.on ? null : krSame(cur, ag);
      if (BS?.on) ag.kro = krR[ag.krt] || ag.kro;
      if (k != null && krR[k] !== ag.kro && krR[k].seq?.includes(cur)) { ag.kro = krR[k]; ag.krt = k; ag.kri = -1; }
      const planned = routeSuccessor(ag.kro, ag, cur, ok);
      if (planned) return planned;
    }
    if (ag.isBus && cur.nbs) {
      if (!(ag.krt in cur.nbs) && !BS?.on) { ag.krt = krSame(cur, ag) ?? krPick(cur, ag); ag.kri = -1; }
      // the route's own order (planRegionalBuses seq): the next place of cur in it from where the bus is (ag.kri, its current edge),
      // then the edge after it; after the last edge the route goes on at its loop start
      const planned = routeSuccessor(krR[ag.krt], ag, cur, ok);
      if (planned) return planned;
      const nx = cur.nbs[ag.krt]; if (nx && !nx.dead && (!ok || ok(nx))) return nx;
    }
    const by = cur.ly ? LY.next(ag, cur, ok) : LY?.turn(ag, cur, ok);
    if (by || cur.ly && !cur.dead) return by;
    const next = cur.laneRoutes?.[ag.lane]?.[0];
    if (next && !next.dead && (!ok || ok(next))) return next;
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
    if (!cur.kr && (cur.ys || vEdges.length && !ag._u && m[5] > heightAt(ex, ez) + 1.8)) {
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
    // route field of a container truck's trip: the best exit's metres to go, so the others score by how much longer they are
    const pF = pT ? FX.portField(pT, edges, nodes) : null;
    let pMin = Infinity, pFw = Infinity; if (pF) for (const eid of nd[3]) { const c = edges[eid], f = pF.get(c.v); if (f != null && c.kr && c.c <= 2 && !c.cf) { pMin = Mmin(pMin, f + c.L); if (c.v !== cur.u) pFw = Mmin(pFw, f + c.L); } }
    // a truck heading away from its target turns back at a junction (3 or more arms) when every way on is 100 m longer (a U-turn costs about that much time)
    const pTurn = pMin < Infinity && pFw - pMin > 100 && nd[3].length >= 3;
    for (const eid of nd[3]) {
      const c = edges[eid];
      if (portMax >= 0 && (!c.kr || c.c > portMax) ||
          c.v === cur.u && nOpen > 1 && !ag.pursuit && (portMax < 0 || portForward) && !pTurn ||
          ok && !ok(c) || c.cf && !cur.cf && !ag.isBus || nOpen > 1 && (noHw(ag, c) || !c.kr && !nodes[c.v]?.[3].length)) continue; // 서울: 끝이 끊긴 조각(교차로 안)으로도 돌지 않는다: 그 끝에 선 차가 뒤의 큰길을 막았다 (영등포)
      // Following the tangent indefinitely can trap a vehicle inside a ring.
      let sc = (cur.ring ? 0 : cur.dx1*c.dx0 + cur.dz1*c.dz0) + (ag.isBus ? (c.b ? 1.8 : -1.5) : ag.hw || ag.xo ? (c.c ? -2 : 2) : ag.fz === 'rural' ? (c.c >= 4 ? 2 : -2) : c.c <= 3 ? 0.35 : 0) + (hashSeed(c.krSeed ?? c.id, ag.slot + Mfloor(simTime)) - 0.5) * 0.55;
      // Avoid turning straight back into the other half of the same residential cul-de-sac.
      // A genuine delivery, bus stop or pursuit may still call there.
      if (cur.kr && c.c>=3 && nOpen>1 && nodes[cur.u][3].length===1 && !ag.isBus && !ag.pursuit && !ag.sr && !ag.fz &&
          !nodes[c.v]?.[3].some(id=>edges[id].v!==c.u && !edges[id].dead && !edges[id].cf)) sc -= 2;
      // Where the village road ends, a rural motorbike takes the street that meets one again, and never a cul-de-sac if another way is open.
      if (ag.fz === 'rural' && c.c < 4) {
        let on = -2; for (const id of nodes[c.v]?.[3] || []) { const n = edges[id]; if (n.v !== c.u && !n.cf) on = Mmax(on, n.c >= 4 ? 1 : 0); }
        sc += on;
      }
      // A village road that goes on comes before one that soon ends: the rider would go round the same few streets.
      // It rides in the kerb lane, and a short wide street has no room to reach the lane for a left turn.
      if (ag.fz === 'rural') {
        if (c.c >= 4 && !nodes[c.v]?.[3].some(id => { const n = edges[id]; return n.c >= 4 && n.v !== c.u && !n.cf; })) sc -= .6;
        if (cur.L < 60 && !laneFits(cur, turnOf(cur, c), laneCount(cur) - 1, laneCount(cur))) sc--;
      }
      // A mapped street that ends with no way on: an unseen bus is recycled there, a bus with the player inside would wait for ever.
      if (ag === ridingAgent && !nodes[c.v]?.[3].length) sc -= 4;
      // [BLDG-B] intercity coach: the edge heading most towards its destination city
      if (ag.ic) { const k = c.pts.length, hx = c.pts[k - 2] - c.pts[0], hz = c.pts[k - 1] - c.pts[1], tx = ag.icX - c.pts[0], tz = ag.icZ - c.pts[1]; sc += 1.5 * (hx * tx + hz * tz) / ((Mhypot(hx, hz) || 1) * (Mhypot(tx, tz) || 1)); }
      // Prefer local delivery streets at junctions, but keep the only exit usable.
      if (ag.fz === 'meal' && c.kr) {
        if (c.c < 2 || c.c > 4) sc -= 3;
        else if (FX?.mealRoad?.(c.mx, c.mz)) sc += 0.6;
      }
      // A concrete mixer keeps to the c 2..4 streets round its building site.
      if (ag.fz === 'site' && FX && !FX.edgeOk('site', c)) sc -= 3;
      // [BLDG-A] V53 evening parcel rounds: a box van or 1 t truck near Busan and Daegu homes leans to the residential streets
      if (vanEve > 0 && (ag.kind === 'kcar_box' || ag.kind === 'truck') && c.kr) { if (c.c >= 3 && FX?.nearHome?.(c.mx, c.mz, 150)) sc += 2 * vanEve; else if (c.c <= 2 && cur.kr && cur.c >= 3 && FX?.nearHome?.(cur.mx, cur.mz, 150)) sc -= vanEve; }
      // [BLDG-A] V51 container truck: keeps to regional c 0..2 roads and takes the edge heading most towards its trip target
      if (ag.fz === 'port') {
        sc += c.kr && c.c <= (pT ? 2 : 0) ? 1 : -4; /* 항만 밖은 고속도로 화물(freight.js haulOn) */
        if (pT && pMin < Infinity) { const f = pF.get(c.v); sc -= f == null ? 6 : Mmin(6, (f + c.L - pMin) / 60); }
        else if (pT) { const k = c.pts.length, hx = c.pts[k - 2] - c.pts[0], hz = c.pts[k - 1] - c.pts[1], tx = pT[0] - c.pts[0], tz = pT[1] - c.pts[1]; sc += 1.5 * (hx * tx + hz * tz) / ((Mhypot(hx, hz) || 1) * (Mhypot(tx, tz) || 1)); }
      }
      if (ag.xtra && back(c)) sc -= tight(c) ? 1.6 : 1.2; // else they filled up, side streets stood (Bucheon) and a patrol car took 280 s for 400 m (Uijeongbu)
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
  const lightTag = () => (streamer?.committedCount ?? 0) + (scene.userData.marketFloorTurn ?? 0) * 1e6 + (streamer?.korea?.nameRev ?? 0) * 1e9;
  let treeHeads = [];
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

    // Local road segment grid for 0-intrusion shoulder snapping, built when the first pole of this refresh is placed (often there is none)
    let localGrid;
    const segGrid = () => {
      localGrid = new Map();
      const localSegs = streamer?.roadSegsAround?.(px, pz, 680, 4) || [];
      for (let i = 0; i < localSegs.length; i++) {
        const s = localSegs[i];
        const gx0 = Mfloor((Mmin(s.ax, s.bx) - 24) / 80), gx1 = Mfloor((Mmax(s.ax, s.bx) + 24) / 80);
        const gz0 = Mfloor((Mmin(s.az, s.bz) - 24) / 80), gz1 = Mfloor((Mmax(s.az, s.bz) + 24) / 80);
        for (let gx = gx0; gx <= gx1; gx++) for (let gz = gz0; gz <= gz1; gz++) {
          const k = cellKey(gx, gz); let a = localGrid.get(k); if (!a) localGrid.set(k, a = []); a.push(s);
        }
      }
    };
    const clearPole = (mx, mz) => {
      if (coverAt?.(mx, mz) === 3 || globalThis.__marketFloor?.(mx, mz, 0)) return false; // no post in the lane of a covered market (markets/floor.js)
      if (graph.clearRoad && !graph.clearRoad(mx, mz)) return false;
      if (!localGrid) segGrid();
      const segs = localGrid.get(cellKey(Mfloor(mx / 80), Mfloor(mz / 80)));
      if (segs) for (let i = 0; i < segs.length; i++) {
        const s = segs[i];
        if (segProj(mx, mz, s.ax, s.az, s.bx, s.bz)[3] < (s.w * 0.5 + 1.05) ** 2) return false;
      }
      if (coll?.push) { _probe.x = mx; _probe.z = mz; if (coll.push(_probe, 0.55)) return false; }
      if (coll?.kindAt?.(mx, mz) === 1) return false; // asphalt as drawn: the lines above only know the middle of each road
      // The yellow guide strip lies 2.2 to 2.5 m behind the kerb (public/app-ext/keep-clear.js): no post on it, its foot is .3 m wide
      return !(Mabs((coll?.walkEdge?.(mx, mz) ?? 9) - 2.35) < .35);
    };

    let late = false;
    for (let i = 0; i < _nearLights.length && activeHeadCount < MAX_HEADS; i++) {
      const L = _nearLights[i][1];
      // 한 번에 몇 곳만 다시 배치하고 나머지는 다음 갱신(0.25초 뒤)으로 미뤄 프레임 끊김을 막는다.
      // 도로 칸이 아직 다 안 된 곳도 미룬다. 먼저 물으면 타일 하나를 그 자리에서 다 만든다(10~28 ms).
      if ((!L[5] || L[8] !== commitTag) && budget-- > 0 && !(late ||= coll?.warmAt?.(L[0], L[1], .5) === false)) {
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
        // nothing. In Seoul too the plate stays hidden until the name tile is in: the nearest of the 64 arterials at any distance put
        // 서초대로 in Suyu (before that Daegu Beomeo showed 남부순환로)
        const reg = !manifest.chunks?.[`${Mfloor(mx / CHUNK_SIZE)},${Mfloor(mz / CHUNK_SIZE)}`];
        //   With no named road across the arm, the road ahead (road-names.js pickRoadAhead, a forward-direction plate)
        const kR = reg ? streamer?.korea?.roadNamesAt?.(mx, mz) : rnAt(mx, mz);
        // The search is kept with the junction until the head or the name tile changes. It remembers the number of the tile, not the tile:
        // the junctions of a whole city used to keep every name tile ever visited in memory
        const id = kR ? rnIds.get(kR) || (rnIds.set(kR, ++rnId), rnId) : 0;
        let q = (L.rn ||= [])[hi];
        if (!q || q[0] !== id || q[1] !== mx || q[2] !== mz || q[3] !== yaw) q = L.rn[hi] = [id, mx, mz, yaw, pickRoadName(kR, mx, mz, yaw) || pickRoadAhead(kR, mx, mz, yaw)];
        const rn = q[4], hide = !rn;
        if (rn) {
          const nums = !reg && kR.numbers ? signNumbers(rn) : null;
          rnHead[h] = { ko: rn.ko, en: rn.en, nums, key: rn.ko + (nums ? '|' + nums.join('|') : '') };
          if (reg) rnReg = true;
        } else rnHead[h] = null;
        const p4 = h * 4; headPose[p4] = mx; headPose[p4 + 1] = my; headPose[p4 + 2] = mz; headPose[p4 + 3] = yaw;
        setM(poleMesh, h, mx, my, mz, 0, yaw, armScale ? _armS.set(headArm[h] = armScale(L, mx, mz, yaw), 1, 1) : _scale);
        if (glbSignalReady) lampMesh.setMatrixAt(h, _m4);
        _m4.compose(_pos, _q, _scale);
        headHide[h] = hide ? 1 : 0;
        signMesh.setMatrixAt(h, hide ? _plM.makeScale(0, 0, 0) : _m4);
        if (!glbSignalReady) for (let b = 0, cY = Mcos(yaw), sY = Msin(yaw); b < 3; b++) { const lx = 1.95 + b * 0.4; setM(lampMesh, h * 3 + b, mx + lx * cY - 0.16 * sY, my + 5.45, mz - lx * sY - 0.16 * cY, 0, yaw); }
      }
    }
    lastLightCommit = budget < 0 || late ? -3 : commitTag;
    extraSigns.fill(-1);
    plateN = 0;
    if (ixGrid) for (let h = 0, last = null; h < activeHeadCount && plateN < 48; h++) {
      const L = headL[h];
      if (L === last) continue;
      last = L;
      const r = ixAt(L[0], L[1]) || regionalIx(L[0], L[1]);
      if (!r) continue;
      const i = activeHeadCount + plateN++, p4 = h * 4;
      rnHead[i] = { ko: r[0], en: r[1], nums: false, key: 'X|' + r[0] };
      _m4.compose(_pos.set(headPose[p4], headPose[p4 + 1], headPose[p4 + 2]), _q.setFromEuler(_euler.set(0, headPose[p4 + 3], 0)), _scale);
      extraSigns[h] = i;
      signMesh.setMatrixAt(i, _plM.multiplyMatrices(_m4, _plT));
    }
    if (roadNames || plateN || rnReg) { assignRoadCells(); if (rnMore) lastLightCommit = -3; }
    let moved = activeHeadCount !== treeHeads.length / 2;
    for (let i = 0; i < activeHeadCount && !moved; i++) moved = headPose[i * 4] !== treeHeads[i * 2] || headPose[i * 4 + 2] !== treeHeads[i * 2 + 1];
    if (moved) {
      treeHeads = Array.from({ length: activeHeadCount * 2 }, (_, i) => headPose[(i >> 1) * 4 + (i & 1) * 2]);
      // the head at the end of its arm as well as the post
      streamer?.setTreeSignals?.(Array.from({ length: activeHeadCount * 2 }, (_, i) => { const h = i >> 1, a = (i & 1) * (5 * headArm[h] - 1); return { x: treeHeads[h * 2] + a * Mcos(headPose[h * 4 + 3]), z: treeHeads[h * 2 + 1] - a * Msin(headPose[h * 4 + 3]) }; }));
    }
    poleMesh.count = activeHeadCount; signMesh.count = activeHeadCount + plateN; lampMesh.count = glbSignalReady ? activeHeadCount : activeHeadCount * 3;
    poleMesh.instanceMatrix.needsUpdate = lampMesh.instanceMatrix.needsUpdate = signMesh.instanceMatrix.needsUpdate = signCellAttr.needsUpdate = true;
  }

  // Older light arrays without flags have a walk lamp, as in signalPhaseState.
  const hasWalk = L => L[6] == null || (L[6] & SIGNAL_FLAG.PED_LIGHT);
  // Walk light and its seconds in one number: k x (value + 2 x seconds)
  const walkCode = (L, ax, k) => {
    if (!hasWalk(L)) return k * SIGNAL_PED.BLINK_OFF;
    const { ped } = signalPhaseState(L, simTime, ax, _sigOut);
    return k * (ped + 2 * Math.ceil(phaseLeft || (ped ? 0 : redLeft(L, simTime, ax))));
  };
  function updateLightColors() {
    if (!activeHeadCount) return;
    const nt = uNight.value;
    lastLightNight = nt;
    for (let i = 0; i < activeHeadCount; i++) {
      const w2 = walkCode(headL[i], 1 - headA[i], 2), ph = signalPhaseState(headL[i], simTime, headA[i], _sigOut), r = flashing(headL[i]) ? simTime % 1 < 0.5 ? ph.veh ? 1 : 0.5 : 2 : ph.veh; // 점멸: 0.5초 켜짐(황 또는 적), 0.5초 꺼짐(2)
      if (glbSignalReady) lampMesh.setColorAt(i, _sigCol.setRGB(r, walkCode(headL[i], headA[i], 1) + 128 * w2, nt));
      else {
        const c = r > 1.5 ? -1 : r < 0.45 ? 0 : r < 0.65 ? 1 : 2;
        for (let b = 0; b < 3; b++) lampMesh.setColorAt(i * 3 + b, _bulbs[c === 2 - b ? b + 1 : 0]);
      }
    }
    lampMesh.instanceColor.needsUpdate = true;
  }

  function writeInstanceMatrix(ag) {
    const im = ag.im, m = ag.motion;
    if (!ag.active || ag.veil) { m[12] = m[13] = NaN; return setM(im, ag.slot, 0, -9999, 0, 0, 0, _zeroScale); }
    const p = m[10] + ag.bp;
    if (p === m[12] && m[9] === m[13] && ag.br === ag._br) { const o = ag.slot * 16 + 12, a = im.instanceMatrix.array; a[o] = m[4]; a[o + 1] = m[5]; a[o + 2] = m[6]; return; }
    m[12] = p; m[13] = m[9]; ag._br = ag.br;
    // The tilt of the body also rides in the x and y scale (1 mm on a car at most), so the shader can keep the wheels on the road (veh.4.glsl).
    if (!im.riderSlots) _tilt.set(1 + ag.bp * 0.01, 1 + ag.br * 0.01, 1);
    setM(im, ag.slot, m[4], m[5], m[6], p, m[9], im.riderSlots ? _scale : _tilt, ag.br);
  }

  // Spawning every slot at once took 10 to 25 ms on a regional teleport, on top of the graph build (smooth-play thread, 2026-12-18:
  // one 93 ms task headless, 125 to 220 ms on a Mac). A sliced teleport (onTeleport(pos, 1), the game's own teleport) queues the
  // slots instead and update() spawns them in order with the same salts, about 4 ms a frame; a later full spawn replaces the queue.
  let spQ = null, spSlice = 0;
  function spawnAll(px, pz, pick) {
    if (spSlice || slicedGame) { spQ = { px, pz, i: 0, pick }; return; }
    for (let i = 0; i < agents.length; i++) if (!pick || pick(agents[i])) spawnAgent(agents[i], px, pz, i + 1);
  }
  function spawnSlice() {
    const q = spQ, t0 = performance.now();
    anyView = true;
    while (q.i < agents.length && performance.now() - t0 < 4) { const i = q.i++, a = agents[i]; if (!q.pick || q.pick(a)) spawnAgent(a, q.px, q.pz, i + 1); }
    anyView = false;
    if (q.i >= agents.length && spQ === q) spQ = null;
    for (const im of meshList) im.instanceMatrix.needsUpdate = true;
  }
  const initSpawn = (px, pz) => runAll(initSteps(px, pz));
  function* initSteps(px, pz) {
    refreshViaducts(px, pz, 1);
    yield;
    anyView = true;
    // A full teleport respawns every slot. Only this visit's accepted
    // positions should reserve space, not the outgoing traffic snapshot.
    if (!krN) for (const a of agents) a.active = false;
    if (spSlice || slicedGame) spawnAll(px, pz, null);
    else for (let i = 0; i < agents.length; i++) { if (!(i & 7)) yield; spawnAgent(agents[i], px, pz, i + 1); }
    anyView = false; tpFresh = 2;
    for (const im of meshList) im.instanceMatrix.needsUpdate = true;
    lastLightPx = px; lastLightPz = pz;
    refreshNearbyLights(px, pz, 24); updateLightColors();
  }

  function nearestBus(pos, maxDist = 200) {
    let best = null, bd = maxDist;
    for (const ag of agents) if (ag.active && ag.isBus && !ag.skid && ag.condition !== 0) {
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
        onToast?.(fmt(shNo(bus) ? '🚌 {no}번 기사님이 기다려요. 가까이 가서 탑승하세요.' : '🚌 시내버스 기사님이 기다려요. 가까이 가서 탑승하세요.', { no: shNo(bus) }));
      };
    }
    return best;
  }

  const T = TM.toast || {};
  // 정류장에서 기다리고, 열린 문으로 걸어 타고 내리기: 번들 밖 모듈. 화면이 없는 시험은 아래의 바로 타기를 쓴다.
  let BB = null, DP = null;
  if (typeof document !== 'undefined') {
    const c = { THREE, scene, st, fleet: busFleet, uBusDoor, unseen, inShot, spawnAgent, busLine, nearestBus, frameBusExit, sample: sampleEdgeAt, no: shNo, name: shName, fmt, toast: onToast, text: bT, texts: T,
      // Local tiles can be ready even without a connected timetabled pass.
      fareAreaAt: stop => BS?.fareAreaAt?.(stop), regionalStop: edge => krB?.fareStops?.get(edge),
      eachNear: (x, z, fn, r) => eachNear(edgeBuckets, Mfloor(x / 250), Mfloor(z / 250), id => fn(edges[id]), r), banned: (a, b) => graph.tb?.has(a.id * 1048576 + b.id),
      now: () => simTime, night: () => uNight.value, routes: () => krR, service: () => BS?.on ? BS : null, rider: () => ridingAgent, trip: () => busTrip, ride: rideBus, drop: () => toggleBusRide(true) };
    trafficExt('bus-boarding.js').then(m => { if (!disposed) BB = m.createBusBoarding(c); }, () => {});
    // 신고를 받고 오는 구급차와 소방차 (번들 밖)
    trafficExt('dispatch.js').then(m => {
      if (!disposed) DP = m.createDispatch({ ...c, off: a => kerbSide(a.edge, a.motion[0], a.len) - a.wid * .5 - .3 - a.lo, agents, obs: apX.obs, laneOffset, laneCount, laneMin, laneRight, coll, lowSpec, aid, canRetire, barNow, veil: (ag, on) => { ag.veil = on; writeInstanceMatrix(ag); ag.im.instanceMatrix.needsUpdate = true; }, ground: heightAt, surf: (x, z, y) => surfaceAt ? surfaceAt(x, z, y, 3.2) : heightAt(x, z), suit: (ag, kind) => !!BF?.hire(ag, kind),
        edges: () => edges, nearAll: nearRoads, get alleys() { return LY; }, banned: (a, b) => (a.ly || b.ly) && !LY?.joins(a, b) || graph.tb?.has(a.id * 1048576 + (b.ly?.of || b).id), light: (e, x) => signalPhaseState(lights[e.el], simTime, x ? 1 - e.ea : e.ea, _sigOut).veh, lamp: e => lights[e.el], asset: assetUrl, hide: ag => { dropHail(ag); ag.active = false; ag.edge = ag.yard = null; writeInstanceMatrix(ag); ag.im.instanceMatrix.needsUpdate = true; }, draw: writeInstanceMatrix,
        ready: () => edges.length && !inNorth(pursueX, pursueZ), closed: () => disposed, pursuit: () => PU, bases: () => (krN ? EM : EMs)?.bases });
    }, () => {});
  }
  function rideBus(ag) {
    ridingAgent = ag;
    busTrip = { bus: ag, spawn: ag.spawnN, stops: 0, gate: 0, x: -.75, z: 4.28, start: { x: -.75, z: 4.28 } }; // 앞문 안쪽 자리(차체 기준, 왼쪽이 x+)
    if (ag.waitUntil) ag.waitUntil = -1;
    ag.kro = ag.edge?.kr || BS?.on ? krR[ag.krt] || null : null; onRideChange?.(true); onToast?.(fmt(bT('board', ag), { no: shNo(ag), name: shName(ag) }));
    return true;
  }
  function toggleBusRide(forceOff = false) {
    if (!st) return false;
    if (BB && !forceOff) return BB.press();
    if (ridingAgent) {
      const ag = ridingAgent, m = ag.motion; ridingAgent = null; ag.kro = null;
      const gx = m[4] - m[8] * 2.5, gz = m[6] + m[7] * 2.5;
      st.pos.set(gx, ag.edge?.ys ? m[5] : surfY(ag.edge, gx, gz, m[5], m[7], m[8]), gz); st.vy = 0; st.onGround = true;
      if (!forceOff) frameBusExit(st, ag, globalThis.__game?.busStops?.stops);
      onRideChange?.(false); if (!forceOff) onToast?.(fmt(bT('alight', ag), { no: shNo(ag) }));
      return false;
    }
    if (forceOff || st.mode !== 'walk') return false;
    const hit = nearestBus(st.pos, 600);
    if (!hit || hit.dist >= BOARD_RADIUS) {
      if (hit?.wave) hit.wave();
      else onToast?.(hit ? fmt(T[hit.showNo ? 'near' : 'nearE'] || T.near, { no: hit.showNo, name: hit.showName, dist: Mround(hit.dist), hw: hit.headwayMin }) : T.none);
      return false;
    }
    return rideBus(hit.agent);
  }

  // 앞을 막는 것들(다른 차, 보행자, 플레이어, 플레이어 차)을 10m 격자에 넣고, 차마다 진행 방향 부채꼴 안만 본다.
  // 공사로 막은 길가 차로(합류 구간 30 m 앞부터 끝 10 m 뒤까지)에는 차를 대지 않는다. 택배 트럭이 라바콘 안 굴착기 자리에 섰다(대구).
  const inWorks = (e, s) => { const z = e.rw?.z; if (!z) return false; const S = e.rw.o + s; return S > z.s0 - 30 && S < z.s3 + 10; };
  const RL = { rl: 1 }, RS = { rl: 2 }, RS_STOP = 1.5, RS_GO = 10;
  const { at: obAt, occupied: obRow, add: addOb, walkers: addWalkers, waitFor, clear: clearObstacles, visit: visitObstacles } = createObstacleGrid();
  let pursueX = 0, pursueZ = 0;
  // kind: 0 AI 차, 1 차도 위 보행자, 2 걷는 플레이어, 3 플레이어 차, 4 인도 위 보행자(차를 막지 않는다)
  // 같은 쪽으로 가는 플레이어 차보다 이 차가 앞서 있으면(합류,나란히 달리다 앞선 차) 플레이어 차 때문에 서지 않는다(서로 기다리는 교착 방지).
  const aheadOfPlayer = (x, z, tx, tz) => { const c = st?.car; if (!c) return false; const fx = -Msin(c.yaw), fz = -Mcos(c.yaw); return fx * tx + fz * tz > 0.3 && (x - c.pos.x) * fx + (z - c.pos.z) * fz > 0; };
  // When a lane ends, the player can be outside the current lane but
  // directly in the path of the merging car. Check the destination lane
  // before crossing the join and while moving across to its centre.
  function playerInMerge(ag, o, along, lim) {
    if (ag.swT > 0 || ag.turn || ag.cv) return false;
    const m = ag.motion, e = ag.edge, s = m[0] + along;
    if (s > e.L) {
      const n = ag.nx;
      if (!n || ag.nf !== e || s-e.L > n.L || ag.lane < laneCount(n) ||
          e.dx1 * n.dx0 + e.dz1 * n.dz0 < .97) return false;
      laneP(ag, n, s-e.L, pickLane(ag, n, 1));
    } else {
      const target = ownOff(ag, e, s);
      if (Mabs(target - ag.lo) < ag.wid * .5) return false;
      laneP(ag, e, s, ag.lane, target);
    }
    return _lp[2] * m[7] + _lp[3] * m[8] > .92 &&
      Mabs((o.z - _lp[7]) * _lp[2] - (o.x - _lp[6]) * _lp[3]) < lim;
  }
  // 골목: 마주 선 차를 뚫고 가지 않는다. 보통은 한 대가 물러나 비켜 준다(alleys.js giveWay). 물러날 데도 없으면 30초(추정) 뒤 그 차 옆만 천천히 스쳐 가는 단순화
  const tightAlley = (a, b) => !!a.edge.ly && a.sq !== b && !(a.blockT > 30 && (a.sq = b));
  const noseToNose = (a, b, along, lat) => {
    const m = a.motion, q = b.motion, dot = q[7] * m[7] + q[8] * m[8], cr = m[7] * q[8] - m[8] * q[7];
    return dot < -.5 && along - (a.len + b.len) * .5 < .3 + m[1] * m[1] * .15 && lat < (a.wid - dot * b.wid + Mabs(cr) * b.len) * .5;
  };
  function aheadLimit(ag, sp) {
    if (ag.ru) return RU.ahead(ag, sp);
    const dG = DR && !jamK && !ag.sr && !ag.pursuit ? DR.of(ag).gap : 1; // 운전자마다 다른 차간 거리
    const m = ag.motion, x = m[4], z = m[6], y = m[5], tx = m[7], tz = m[8], hw = ag.edge?.kr && !ag.edge.c, look = Mmin(hw ? 60 : 42, 7 + m[1] * (hw ? 1.6 : 2.2) + ag.len * 0.5); /* 고속도로는 HW_GAP_K 간격만큼 멀리. 도심도 3 m/s²로 앞차 속도까지 줄일 거리만큼 본다 */
    // A slowing right turn still needs to see traffic coming from the side.
    // Keep the full search radius through the 25 m merge check below.
    const mergingRight = ag.turn === 2 && ag.edge?.ow && ag.edge.el < 0 && ag.nx?.sep && ag.edge.L - m[0] < 25;
    const cx = Mfloor((x + tx * look * 0.5) / OB), cz = Mfloor((z + tz * look * 0.5) / OB), rr = look > 34 || mergingRight ? 3 : look > 14 ? 2 : 1;
    const join = ag.edge?.laneRoutes && ag.nf === ag.edge && ag.edge.L - m[0] < 50;
    let who = -1, whoV = 0, ring = null;
    const give = JM ? JM(ag, sp, simTime) : sp; // public/traffic-ext/junctions.js
    if (give < sp) { sp = give; who = 0; whoV = 9; }
    // 급각 갈림길에서 맞은편 차가 내 정지선 앞을 지나는 출구로 돌아 나가는 중이고 분기점에 더 가까우면 멀리서도 미리 양보한다.
    // 시선이 닿는 거리(저속에서 20 m 안팎)에서야 알아채면 둘 다 상자 안에 들어와 코를 맞대고 섰다(왕십리, 버스와 해치백).
    const fx = ag.edge?.forkExit, rem = fx != null && ag.nf === ag.edge && !ag.cv ? ag.edge.L - m[0] : 0;
    if (rem > ag.edge?.sr * .5 && rem < ag.edge.sr + 30) for (const o of agents) {
      const e = o.edge, q = o.motion;
      if (!o.active || !e || e === ag.edge || e.v !== ag.edge.v || o.nx?.id !== fx || o.nf !== e || o.bx < 0 || o.bx !== e.el || e.L - q[0] >= rem || q[1] < .3) continue;
      const free = rem - ag.len * .5 - ag.edge.sr * .75, cap = Msqrt(5 * Mmax(0, free));
      // 이미 그 앞에 설 수 없으면 먼저 들어온 차로서 그대로 빠져나간다. 출구 자리에 서면 나오는 차와 모서리가 닿는다
      if (free > m[1] * m[1] * .1 - .5 && cap < sp) { sp = cap; who = 0; whoV = 9; ag._wr = o; }
    }
    // Visit the same cells in increasing z, including across zero and word boundaries.
    const z0 = cz - rr, width = 2 * rr + 1;
    for (let gx = cx - rr; gx <= cx + rr; gx++) for (let bits = obRow(gx, z0, width); bits; bits &= bits - 1) {
      const gz = z0 + 31 - Math.clz32(bits & -bits);
      const arr = obAt(gx, gz);
      if (!arr) continue;
      for (let i = 0; i < arr.length; i++) {
        const o = arr[i];
        // 걸어가는 플레이어(kind 2)를 못 본 운전자(ag.reck, public/carjack/carjack.js rollReck)는 서지 않는다
        if (o.ref === ag || o.kind > 3 || o.kind === 2 && ag.reck || Mabs(o.y - y) > 3.5 || o.ref === RS && (ag.rlT > simTime || ag.sr) || o.kind === 3 && ramK && ag.pursuit) continue;
        const dx = o.x - x, dz = o.z - z;
        let along = dx * tx + dz * tz;
        const lat = Mabs(dx * tz - dz * tx);
        if (join && !o.kind && o.ref.edge?.laneRoutes) {
          const cap = mappedMergeSpeed(ag, o.ref, dx, dz);
          if (cap < sp) { sp = cap; who = 0; whoV = 9; ag._wr = o.ref; }
        }
        // A bend or an unfinished lane change can hide a lead car outside
        // the forward cone. Keep the queue ordered along the shared lane.
        // 앞에서 내 차로로 들어오기 시작한 차도 앞차다. 옆에 있다고 지나치면 그 차 옆구리로 들어간다.
        if (!jamK && !o.kind && o.ref.shiftE === ag.edge && o.ref.edge === ag.edge && o.ref.lane === ag.lane) {
          const space = o.ref.motion[0] - m[0] - (ag.len + o.ref.len) * .5 - 1.6;
          if (space > -1.6 && space < sp) { const cap = Mmax(0, space, Mmin(sp, o.ref.motion[1] + space * .5)); if (cap < sp) { sp = cap; who = 0; whoV = 9; ag._wr = o.ref; } }
        }
        // Just past a junction nx is still the road the car is on: without the second test it waited for the car behind it, for good (Seomyeon).
        if (jamK && !o.kind && !ag.cv?.[7] && (ag.edge.ju && ag.edge.el < 0 && ag.nx === o.ref.edge && o.ref.edge !== ag.edge && !ag.turn && ag.lane === o.ref.lane ||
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
            // The through car stands behind this turning car, which waits for it (Yeongdeungpo rotary, over 4 minutes): the one in front goes.
            if (joinTurn(ag, o.ref) > 0) continue;
            if (om[1] < .3 && along < 0 && waitRing(ag, o.ref, simTime)) ring = o.ref;
            else if (cap < sp) { sp = cap; who = 0; whoV = 9; ag._wr = o.ref; }
            continue;
          }
        }
        // 신호 없는 짧은 길이라 차로를 옮길 틈 없이 안쪽 차로에서 오른쪽으로 도는 차: 옆에서 나란히 곧게 달리는 차를 먼저 보내고 그 뒤로 돈다
        if (!o.kind && ag.turn === 2 && ag.edge.el < 0 && ag.edge.L < 60 && o.ref.edge === ag.edge && o.ref.lane > ag.lane && !o.ref.turn && m[1] > 3 && o.ref.motion[1] > 3 && ag.edge.L - m[0] < 32) {
          const q = o.ref.motion, g = q[0] - m[0], n = (ag.len + o.ref.len) * .5 + .5;
          if (g < n && g > -n - 2 - Mmax(0, q[1] - m[1]) * 2) { const cap = Mmax(3, q[1] - 5); if (cap < sp) { sp = cap; who = 0; whoV = q[1]; ag._wr = o.ref; } }
        }
        // 플레이어 차는 원(반지름 2.2)이 아니라 차체 직사각형을 이 차 진행 방향에 비춰 본 반폭,반길이로 잰다(옆에 나란히 선 내 차를 앞길 막는 차로 보고 서로 기다렸다).
        let pR = o.r, pL = o.r, pDot = 0;
        if (o.kind === 3) {
          const pf = -Msin(st.car.yaw), pz = -Mcos(st.car.yaw);
          pDot = pf * tx + pz * tz;
          const cs = Mabs(pDot), sn = Mabs(pf * tz - pz * tx);
          pR = sn * PCB.len * .5 + cs * PCB.wid * .5;
          pL = cs * PCB.len * .5 + sn * PCB.wid * .5;
        }
        // 차도 위 보행자는 횡단 중 한 걸음 더 움직일 수 있어 차체 옆 1.5m를 비운다(추정).
        const lim = ag.wid * 0.5 + (o.kind === 0 ? o.ref.wid * 0.5 + 0.35 : o.kind === 3 ? pR + 0.35 : o.kind === 1 ? (ag.isBus && o.ref?.activity === 'commute_transit' && Mabs(ag.edge?.stopS - m[0]) < 25 ? .45 : 1.5) : o.r + 0.55); // 정류장에 줄 선 사람 옆으로는 바짝 댄다
        // 나란히 도는 두 차로가 좁아지면 옆으로 다가오는 앞쪽 차에게 미리(1초 앞을 보고, 추정) 조금 늦춰 자리를 내준다.
        // 옆 여유 안에 들어온 뒤에야 서면 두 차 사이가 0에서 9 cm만 남았다(왕십리 갈림길).
        if (!o.kind && ag.cv && o.ref.cv && o.ref.edge === ag.edge && o.ref.motion[0] > m[0] && lat > lim && lat < lim + 1.2) {
          if (ag.sdR !== o.ref) { ag.sdR = o.ref; ag.sdC = 0; }
          else if (simTime > ag.sdT) ag.sdC = (ag.sdL - lat) / (simTime - ag.sdT);
          ag.sdL = lat; ag.sdT = simTime;
          const cap = Mmax(1.5, o.ref.motion[1] - 1.5);
          if (ag.sdC > .3 && lat - ag.sdC < lim && cap < sp) { sp = cap; ag._wr = o.ref; }
        }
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
        // 한 노드에서 갈라지는(또는 모이는) 두 간선에서 겹치면 서로 앞차로 보고 둘 다 영영 섰다(광화문 노드 134): 갈라지면 더 나간 차, 모이면 끝에 가까운 차, 그 밖은 번호로 한 대만 간다.
        if (along <= 0.3) { const oe = o.ref?.edge; if (o.kind || along < -0.3 || lat > lim || o.ref.motion[7] * tx + o.ref.motion[8] * tz < 0.5 || overlapGo(ag, o.ref, oe)) continue; along = 0.31; }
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
          // 골목에서 비켜 줄 만한 데 선 차: 지금은 정면이어도 그 옆에 닿을 때는 내 자리가 오른쪽으로 벌어진다. 천천히 다가가며 비켜 간다
          // 거꾸로 지금은 비켜 있어도 그 옆에서 길이 좁아져 닿을 차 앞에서는 미리 선다
          if (dot < -.5 && ag.edge.ly?.rev && ag.edge.ly.rev === o.ref.edge && along - (ag.len + o.ref.len) * .5 > .5) {
            const need = (ag.wid + o.ref.wid) * .5, body = (ag.len + o.ref.len) * .5, room = ownOff(ag, ag.edge, ag.edge.L - om[0]) + o.ref.lo;
            if (room > need + .1) {
              if (lat < need + .05) sp = Mmin(sp, 1.8, along - (ag.len + o.ref.len) * .5 - .4);
              continue;
            }
            const cap = Msqrt(4 * Mmax(0, along - body - .8));
            if (room < need - .1 && lat >= need - .05 && cap < sp) { sp = cap; who = 0; whoV = 0; ag._wr = o.ref; continue; }
          }
          if (dot < -0.5 && !leaving && !crossing && !(ramp && Mabs(cr)>.5 && Mabs(o.y-y)<1.8) && lat > (ag.wid + o.ref.wid) * 0.5 - (tightAlley(ag, o.ref) ? -.05 : .4)) continue;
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
            const a = (dx * oz - dz * ox) / cr, b = (dx * tz - dz * tx) / cr, oe2 = o.ref.edge;
            // 들어간 순서는 같은 교차로끼리만 견준다. 앞 교차로에 일찍 들어갔던 버스가 다음 정지선에서 빨강을 기다리는데, 그 교차로를
            // 빠져나가던 택시가 먼저 온 차로 알고 상자 안에 서 있었다(서면). 아직 정지선 앞인 차보다 상자 안의 차가 먼저다.
            const bt = o.ref.bx >= 0 && ag.edge.el === o.ref.bx && ag.bx !== o.ref.bx ? 1e9 : ag.bt ?? 1e9, obt = ag.bx >= 0 && oe2?.el === ag.bx && o.ref.bx !== ag.bx ? 1e9 : o.ref.bt ?? 1e9;
            if (b < -o.ref.len * 0.5 - ag.wid || a > look + 4 || a < -ag.len) continue;
            const ta = a / Mmax(m[1], 1), tb = b / Mmax(om[1], 1);
            // 우선권이 있어도 출구에 정지한 차체가 내 경로를 가리면 기다린다.
            const side = (ag.wid + Mabs(dot) * o.ref.wid + Mabs(cr) * o.ref.len) * .5 + .25;
            // Exclude a waiting car only when its entire projected body clears this lane.
            if (ag.edge.ring && !om[1] && o.ref.edge?.v === ag.edge.v && !o.ref.edge.ring && lat > side) continue;
            // A car held at a line (red light, full box, full exit) will not take its turn yet, and what it waits for may be
            // this very car inside the junction: pass, unless its body is in the way (서울대입구, 14727 and 14723 froze for 100 s).
            if (ag.bx >= 0 && o.ref.hold && lat > side) continue;
            // Cars that wait for each other in a ring stand for good (Yeongdeungpo rotary: a bus gave way to an SUV whose queue
            // ended behind that bus). The first one whose lane is clear of the car it gives way to goes, the others keep waiting.
            // In a full junction no lane may be clear. Drivers then shuffle past each other or back up: simplified to a slow squeeze that
            // needs less room the longer the ring has stood (ringSqueeze), so at worst a corner is brushed instead of the junction staying shut.
            if (om[1] < .3 && lat > side - ringSqueeze(ag, o.ref, simTime) && waitRing(ag, o.ref, simTime)) {
              ring = o.ref; if (lat <= side) sp = Mmin(sp, RING_CREEP); continue;
            }
            const turn = joinTurn(ag, o.ref);
            if (turn > 0) continue;
            const stopped = turn < 0 || om[1] < 0.3 && lat < side && (tightAlley(ag, o.ref) || ag.edge.el >= 0 && ag.edge.el === oe2?.el && oe2.u === ag.edge.v);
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
            // A turn queue continues across the link boundary. If a
            // slow vehicle has claimed our next lane but hasn't moved
            // over yet, leave it room to pull away (up to 3 m/s, estimated).
            // It still holds once our nose is on the same link (a sedan that rolled 0.2 m further drove past the bus, Yeouido).
            const queued = (oe !== me ? ag.nf === me && ag.nx === oe : om[0] > m[0] && !(ag.swT > 0)) && dot >= .92 &&
              o.ref.shiftE === oe && o.ref.turn && oe?.el >= 0 && !(o.ref.swT > 0) && om[1] < 3 &&
              om[0] < o.ref.len * .5 + ag.len + 1.6 && along > (ag.len + o.ref.len) * .5 &&
              (oe !== me ? pickLane(ag, oe, 1) : ag.lane) === o.ref.lane;
            // A bus on its way to the kerb of its stop: whoever is on that kerb line ahead of it, on this road or the next, is the
            // vehicle ahead. The test below compares lane centres, and a kerb lies up to 4.85 m beside one (서울대입구, eastbound): the
            // bus behind saw the bus at the stop only from 12 m, stood within one frame from 9 m/s and sank up to 2 m into it.
            const ke = oe === me ? om[0] > m[0] && me : oe === ag.nx && ag.nf === me && oe, kS = ag.isBus && ke && dot >= .92 ? busStop(ag, ke) : 0;
            const kerb = kS > 0 && om[0] > kS - 40 && om[0] < kS + 8 && Mabs(kerbSide(ke, om[0], ag.len) - ag.wid * .5 - .3 - o.ref.lo) <= lim;
            // Where two lanes draw together, a faster car right beside us is gone before we could touch it. It has no gap to us yet, and
            // the rule below made a truck stop dead from 34 km/h for it. Sideways we gain 2.5 m/s² up to 2.2 m/s (updateAgentPose).
            // Not below 5 m/s, where waiting is no hard stop, nor at a fork or on a curve, where the bodies stand at an angle.
            const reach = (ag.len + o.ref.len) * .5, apart = Mmax(0, reach - along) / (om[1] - m[1]);
            if (!into && !queued && !kerb && m[1] > 5 && om[1] > m[1] && along < reach + 1.6 && o.ref.edge === ag.edge && dot >= .92 && !ag.edge.forkEnd && !ag.edge.forkStart && !ag.cv && !o.ref.cv &&
                apart * Mmin(2.2, Mabs(ag.lv || 0) + 1.25 * apart) < lat - lim) continue;
            if (!into && !queued && !kerb && (dot < .92 || o.ref.edge !== ag.edge || ag.swT > 0 ||
                ag.lane === o.ref.lane && (ag.pk === ag.edge) === (o.ref.pk === ag.edge) && (ag.turn || o.ref.turn || om[0] <= m[0] || Mabs(ag.lo - o.ref.lo) <= lim) ||
                Mabs(ownOff(ag, ag.edge, om[0]) - o.ref.lo) > lim)) continue;
          }
        } else if (o.kind === 1 && lat > lim && along > 0 && along < look + o.r && (dx * tz - dz * tx > 0 ? -1 : 1) * (o.vx * tz - o.vz * tx) * (m[1] < 2 ? along < ag.len * 0.5 + 6 ? 4 : 0 : Mmax(0, along - ag.len * 0.5) / m[1] + 1) > lat - lim) {
          // A moving car also keeps out of the path of a crossing walker who reaches its lane before it has passed plus 1 s
          // (a 서울대입구 bus at 41 km/h drove through a walker who stepped in from 4 m beside its lane, estimate).
          // 서 있거나 막 움직이려는 차는 내 앞길 쪽으로 걸어오는 차도 위 보행자가 4초 안에 닿을 거리면 출발하지 않는다(추정).
          // 가속이 실제만큼 느려지자 보행자가 다가오는 횡단보도로 출발했다가 그 위에 멈춰 섰다(서울대입구 우회전 차).
        } else if (along > look + o.r) continue;
        else if (o.kind === 3) {
          if (aheadOfPlayer(x, z, tx, tz) || pDot < -.5 && lat > ag.wid * .5 + pR - .4) continue;
          if ((lat > lim || ag.blockT > 5 && lat > ag.wid * .5 + 1.3) &&
              (pDot < .92 || !playerInMerge(ag, o, along, lim))) continue;
        } else if (lat > lim || o.kind === 1 && ag.em && ag.blockT > 6 && lat > ag.wid * .5 + .6 && !(Mhypot(o.vx, o.vz) > .2)) continue; // 손님을 태운 택시: 차로 옆에서 차가 지나가기를 기다리는 사람과 서로 100초를 기다렸다(강남). 0.6 m를 두고 천천히 지나간다(추정)
        // (마주 오는 플레이어 차가 옆 차로로 비켜 있으면 막힌 것으로 보지 않는다: 서서 기다리다 그쪽으로 비켜 가며 들이받았다.)
        // (플레이어 차 때문에 5초 넘게 섰는데 그 차가 내 앞길 정면이 아니라 옆으로 비켜 있으면 붙어서 지나간다. 서로 기다리는 고리를 푼다.)
        // [BLDG-B] tighter standing gap in a congestion zone at rush hour (regional.js JAM_GAP)
        const gap = along - ag.len * 0.5 - (o.kind === 0 ? o.ref.len * 0.5 : o.kind === 3 ? pL : o.r) - 1.6 + (jamK ? jamK * RX.JAM_GAP : 0);
        // 젖은 길은 앞차와 거리를 1.5배, 눈 20 mm나 얼음, 짙은 안개(wetSpeed 50/100)면 3배 둔다 (빗길 50% 더, 눈길과 빙판 3배 안전거리 권고, hdK, 추정)
        const gk = o.kind === 0 ? (hw && RX?.HW_GAP_K || 1.15) * dG * (ag.edge?.bridge ? hbK : ag.edge?.tun ? 1 : hdK) : 0.9;
        let lim2 = gap <= 0 ? 0 : Mmin(sp, gap * gk);
        if (o.kind === 3 && lim2 < TURN_CRAWL && sp > lim2 && APM?.on)
          lim2 = Mmax(lim2, Mmin(sp, turnCrawlSpeed(ag, APM.AP, st.car.speed, FleetSpecs[st.car.id], dx, dz, pDot)));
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
        // 먼저 가기로 한 차는 상대가 서서 기다리는 동안 순번을 지킨다(시속 7 km까지). 0.3 m/s를 넘자마자 순번을 잃으면
        // 움찔하고 서기를 되풀이해 주유소 앞 교차로가 4분 넘게 막혔다(부산 서면).
        if (o.kind === 0 && o.ref._wr === ag && o.ref._who === 0 && o.ref.motion[1] < .3 && m[1] < (ag.goR === o.ref ? 2 : .3) && (ag.slot < o.ref.slot || ag.slot === o.ref.slot && ag.order < o.ref.order) &&
            // 마주 선 차의 앞 범퍼가 멈출 거리와 30 cm 안(추정)이고 비켜 갈 폭이 없으면 순번이 앞서도 더 나가지 않는다(왕십리 갈림길, 버스와 1 cm 겹침)
            !((ag.edge.forkEnd || ag.edge.forkStart || tightAlley(ag, o.ref)) && noseToNose(ag, o.ref, along, lat))) { ag.goR = o.ref; continue; }
        if (lim2 < sp) {
          sp = lim2; who = o.kind; waitFor(ag, o);
          whoV = o.kind === 0 ? (o.ref.motion[2] > 0 ? 0 : 9) : o.kind === 1 ? (o.ref.kdT > 0 ? 0 : 9) : o.kind === 3 ? Mabs(st?.car?.speed || 0) : 0;
          if (o.kind === 3) ag._whoH = pDot < -.5; // 플레이어 차와 마주 봄
        }
      }
    }
    if (ring && sp > .5) { ag.goS = ringSqueeze(ag, ring, simTime); ag.goQ = ring; ag.goT = simTime; } // nothing else holds it: it takes the turn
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
    if (L.est && !clearing && d > 12 && d < 140 && sp > 2.8 && !nightFlash && !L.fx && !(L[6] & SIGNAL_FLAG.DIAGONAL)) {
      const s1 = L.s1 || 21, phase = (simTime+L[4]+(ea ? CYCLE_STD-s1 : 0))%CYCLE_STD;
      if (phase>=(ea ? CYCLE_STD-s1 : s1)) {
        const wait = CYCLE_STD-phase + (turn===1 && leftArrow(L, ea) ? L.s1 ? throughEnd(L, ea)+2.5 : 10.5 : 0);
        sp = Mmin(sp,Mmax(2.8,d / wait,v-.18));
      }
    }
    if (!(d > -1 && d < 60)) return sp;
    const s = signalPhaseState(L, simTime, ea, _sigOut).veh, arrow = turn >= 0 && turn !== 2 && leftArrow(L, ea);
    // A simultaneous phase switches from through-green directly to a red
    // main lens with a left arrow. Brake ahead of that change if we cannot
    // reach the stop line even under a normal acceleration of 2 m/s².
    if (L.est && arrow && turn===0 && s===SIGNAL_VEH.GREEN_LEFT && d>0 && d<v*v/5+1.5) {
      const remain=14.5-((simTime+L[4])%(L[6]&SIGNAL_FLAG.DIAGONAL?CYCLE_DIAG:CYCLE_STD)-ea*21);
      if (d>remain*(v+remain)) sp=Mmin(sp,Msqrt(5*Mmax(0,d-.3)));
    }
    if (L.s1 && arrow && turn === 1 && s === SIGNAL_VEH.RED_LEFT) return sp; // the arrow of a planned light comes on its own, after the yellow
    if (L.est && arrow && (glbSignalReady && s === SIGNAL_VEH.RED_LEFT && turn === 1 || s === SIGNAL_VEH.GREEN_LEFT && turn === 0 && !(L.left === simTime && L.wait & 1 << arm(L,e)))) return sp;
    return (s >= 0.45 || arrow && (turn === 1 ? s === 0 : s === 0.25)) && d > v * v / (s > 0.9 ? 24 : 12) - 1 ? Mmin(sp, d < 0.5 ? 0 : Msqrt(5 * d)) : sp;
  };
  // 적색 우회전의 틈: 보통은 교차 방향 차량 신호가 모두 닫혔을 때만 돈다. 자기 초록에 짧은 출구가 차 있어서 못 들어간 차(ag.rtH)는
  // 다음 주기를 또 기다리지 않고, 교차 방향 직진과 좌회전 화살표가 끝난 뒤(좌회전 뒤 적색, 황색. 보행 신호는 모두 적색) 출구로 들어오는 차가 없고
  // 출구 차로에 제 길이만큼 자리가 있으면 서행으로 들어간다(추정. 도로교통법 시행규칙 별표 2: 정지 후 다른 차마의 교통을 방해하지 않고 우회전).
  // 자리는 접근 도로 폭의 절반 밖에서 잰다. 그 안쪽에 꼬리가 남으면 직진 차로를 막는다.
  const rtGap = (ag, e, n, cs, out) => {
    if (cs === SIGNAL_VEH.RED) return true;
    if (ag.rtH !== e || cs < SIGNAL_VEH.YELLOW) return false;
    const tl = pickLane(ag, n, 1); let room = n.L - stopRem(n);
    for (const o of agents) {
      if (!o.active || o === ag) continue;
      const oe = o.edge, q = o.motion;
      if (oe === n) {
        if (q[1] > .5 && q[0] < out + 6) return false;
        if (o.lane === tl) room = Mmin(room, q[0] - o.len * .5 - 1.5);
      } else if (o.nx === n && oe !== e && (o.bx === oe.el || q[1] > .5 && oe.L - q[0] < stopRem(oe) + 12 + q[1] * 3)) return false;
    }
    return room - ag.len >= e.w * .5;
  };
  // 꼬리 물기 금지: 정지선 너머 교차로 출구 쪽에 서 있는 차가 차 한 대 길이 안에 있으면 초록이어도 정지선에서 기다린다.
  const boxFull = (ag, from, to) => {
    const m = ag.motion, tx = m[7], tz = m[8];
    for (let d = from; d <= to; d += OB) {
      const arr = obAt(Mfloor((m[4] + tx * d) / OB), Mfloor((m[6] + tz * d) / OB));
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
              (n.w+o.ref.len)*.5+1 && !(entries.get(entryKey(n,pickLane(ag,n,1)))?.rear < stopRem(ag.edge)+ag.len+1))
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
    // Choose the junction first. A neighbouring walk light can cover the
    // same point, but does not control a vehicle-only junction here.
    return best && hasWalk(best) ? best : null;
  };
  // [BLDG-B] ahead (s, default 0): the state that many seconds on; steady: only a steady walk light counts, not a flashing one
  // (phaseFlash). The citizens start a crossing only on pedGo(.., 0, 1) and pedGo(.., .5, 1): flashing stretches last
  // 2.5 s or more, so the walk light is then on for all of the next .5 s (public/npc/npc.js, tests/ped-walk-steady.mjs)
  // 야간 점멸 교차로(L.fl, nightFlash)는 보행등이 꺼져 신호 없는 건널목처럼 건넌다
  const pedGo = (x, z, dx, dz, ahead = 0, steady = 0) => {
    const L = pedLight(x, z);
    return !L || flashing(L) || signalPhaseState(L, simTime + ahead, Mabs(dx * L[2] + dz * L[3]) >= (L.est ? Math.SQRT1_2 : .65) * Mhypot(dx,dz) ? 0 : 1, _sigOut).ped > 0.9 && !(steady && phaseFlash);
  };
  // The lamp in the ground at a crossing (props-ext/road-covers.js) shows what the walk light over it shows: 0 dark, 1 red, 2 green.
  const pedLamp = (x, z, dx, dz) => {
    const L = pedLight(x, z);
    if (!L || flashing(L)) return 0;
    const p = signalPhaseState(L, simTime, Mabs(dx * L[2] + dz * L[3]) >= (L.est ? Math.SQRT1_2 : .65) * Mhypot(dx, dz) ? 0 : 1, _sigOut).ped;
    return p > .9 ? 2 : p > .1 ? 0 : 1;
  };
  // 빈 택시: 앞 오른쪽 인도에서 손 흔드는 시민을 보면 깜빡이 켜고 연석에 붙여 서고, 그 사람이 걸어와 타면 떠난다.
  function hail(ag, e, sp, dt) {
    const m = ag.motion, h = ag.hl, x = m[4], z = m[6], tx = m[7], tz = m[8];
    // 고속도로, 도시고속도로(c0)에서는 정차 금지 (도로교통법 제64조): 손님 태우기, 짐 내리기로 세우지 않는다
    if (!h && (!e.c || e.jr)) return sp; // 도시고속도로 진입로(e.jr)도 같다: 연결로에는 설 곳이 없다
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
        // The extra ones do not unload where the cars behind must pass over the centre line: with more traffic they met the oncoming cars head on (Uijeongbu).
        if (ag.xtra && e.kr && !e.ow && e.w < 8) return sp;
        if (e.L - m[0] > 75 && !inWorks(e, m[0] + 25) && hashSeed(ag.slot * 13, Mfloor(simTime / 2)) < 0.06) ag.hl = { a: null, s: m[0] + 25, t: 0 }; return sp; }
      const ca = lw ? Mmin(28, (e.L - m[0]) / 2 + 3) : 26, c0 = laneRight(e, m[0] + ca) + 2 + 3 * lw, gx = Mfloor((x + tx * ca - tz * c0) / OB), gz = Mfloor((z + tz * ca + tx * c0) / OB);
      // the wider reach looks over 5 x 5 cells
      const gn = lw ? 5 : 3, go = gn >> 1;
      for (let i = 0; i < gn * gn; i++) for (const o of obAt(gx + i % gn - go, gz + ((i / gn) | 0) - go) || []) {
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
    const D = globalThis.__koopStreetDents, al = D?.wait?.(ag) || 0; // 뒷문 (traffic-ext/street-dents.js)
    if (!a.st) a.st = { x: x + tx * al - tz * (ag.wid * 0.5 + 0.7), z: z + tz * al + tx * (ag.wid * 0.5 + 0.7), y: a.y, yaw: 0, s: 1, tx: 1 }, a.wt = 10;
    if (al ? D.board(ag, a, h, dt) : Mhypot(a.x - a.st.x, a.z - a.st.z) < 0.5) { a.ab = 1; a.wt = 0; a.st = 0; h.t = 11; }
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
  // A turning body follows a fixed curve and cannot pull out of it. A taxi stopped on the last metres of its turn behind a garbage truck
  // was taken to be beside the truck and drove through it (Seomyeon). Once it stands nearly straight, the curve ends where the body
  // really is, and it swings out from there. Before that it waits.
  function leaveCurve(ag) {
    if (!ag.cv) return true;
    const m = ag.motion, e = ag.edge;
    if (!ag.cv[7] || e.ys) return false;
    sampleEdgeAt(e, m, _sampleOut);
    const [cx, cz, tx, tz] = _sampleOut, dx = m[4] - cx, dz = m[6] - cz, s = m[0] + dx * tx + dz * tz;
    if (m[7] * tx + m[8] * tz < .97 || s < 0) return false;
    m[0] = s; ag.lo = dz * tx - dx * tz; ag.lv = 0; ag.cv = null;
    return true;
  }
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
    for (let i = 0; i < 9; i++) for (const o of obAt(Mfloor(x / OB) + i % 3 - 1, Mfloor(z / OB) + ((i / 3) | 0) - 1) || []) {
      const q = !o.kind && o.ref; if (!q || q === ag || q.edge !== ag.edge) continue;
      const g = m[0] - q.motion[0]; if (g > 0 && g < (ag.len + q.len) * .5 + .6 && q.lo < ag.lo - .3 && q.lo > gl) return false;
    }
    for (let d = 0; d <= 40; d += OB) for (const o of obAt(Mfloor((x + tx * d) / OB), Mfloor((z + tz * d) / OB)) || []) {
      if (o.kind === 3 ? -Msin(st.car.yaw) * tx - Mcos(st.car.yaw) * tz > -0.5 : o.kind !== 0 || o.ref === ag || o.ref.motion[7] * tx + o.ref.motion[8] * tz > -0.5) continue;
      const dx = o.x - x, dz = o.z - z, a = dx * tx + dz * tz, l = dz * tx - dx * tz;
      if (a > (ag.edge.ly && !o.kind ? (ag.len + o.ref.len) * -.5 : 0) && a < 45 && l < -1 && l > -6) return false; // 골목에서는 바로 옆에 선 맞은편 차도 본다
    }
    return true;
  }
  function laneFree(ag, e, lane) {
    const m = ag.motion, x = m[4], z = m[6], tx = m[7], tz = m[8], t = laneOffset(e, lane, ag.wid, m[0]) - ag.lo;
    for (let i = 0; i < 9; i++) for (const o of obAt(Mfloor(x / OB) + i % 3 - 1, Mfloor(z / OB) + ((i / 3) | 0) - 1) || []) {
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
  const KNOT = 3; // s, estimated: as long as drivers take to wave each other through
  const knotted = (ag, o) => { for (let i = 0; o && i < 5; i++) { if (o.motion[1] > .3 || o._who !== 0) return false; if (o._wr === ag) return true; o = o._wr; } return false; };
  function advanceAgentSpeed(ag, e, dt) {
    const m = ag.motion, ru = ag.ru = !!RU && !ag.pursuit && !!ag.sr && !ag.skid;
    let sp = ag.pursuit ? pSpeed : ru ? RU.top(ag, e) : ag.sr ? 17 : ag.maxSpeed * (DR && ag !== ridingAgent && !ag.emg ? DR.of(ag).pace : 1);
    // [BLDG-B] coaches keep their 22 m/s for expressways (c 0); on city roads (terminal loops) 14 m/s
    if ((ag.hw || ag.kind === 'coach') && e.c) sp = Mmin(sp, 14);
    if (e.ring) sp = Mmin(sp, ringSpeed(e));
    if (ag.cv?.[11]) sp = Mmin(sp, 3.5); /* 유턴 곡선을 도는 중 */
    else if (ag.cv?.[12]) sp = Mmin(sp, Mmax(ag.cv[12] * (ru ? 1.35 : 1), m[1] - .3)); /* 처음 도는 곡선: 곡선 안에서는 3.6 m/s²까지만 줄인다(아래 12/s 추종) */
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
    const sS = stopOn(ag, e);
    const bayCap = ag.kind === 'coach' && !ag.ic && TB && sS > 0 && m[3] <= 0 && m[0] <= sS && m[0] > sS - 40
      ? TB.approach(ag, e) : Infinity;
    // The approach to a stop: 1.5 m/s2 (estimate, what a city bus brakes at in service) from as far as its speed needs, 40 m from
    // 40 km/h. It used to start 18 m out at 0.6 /s of the distance, about 6 m/s2 at first (median of the hardest 0.3 s before a call).
    // A stop on the next road is braked for from this one: 1,531 of the 4,174 stops lie within 42 m of where their road begins.
    let halt = Infinity; // the speed towards its stop, which passing someone at the kerb (4 m/s below) must not raise
    if ((ag.isBus || ag.hw) && ag.nf === e && ag.nx && !(sS > 0 && !ag.servedStop && m[0] <= sS)) {
      const sN = stopOn(ag, ag.nx);
      if (sN > 0) {
        // A bell or a call at this particular stop clears the cooldown on entry.
        // At an 18 m stop that is too late to begin braking.
        const call = BB?.call;
        if (m[3] <= 0 || ag === ridingAgent && busTrip?.bell ||
            call?.bus === ag && call.spawn === ag.spawnN && call.e === ag.nx) {
          sp = Mmin(sp, halt = Msqrt(.04 + 3 * (e.L - m[0] + sN - 1.8)));
        }
      }
    }
    // One stop per directed edge. A bus can be boxed in at the kerb
    // longer than the cooldown, even after closing its doors.
    if (sS > 0 && m[3] <= 0 && bayCap === Infinity && !ag.servedStop) {
      const s = sS - m[0];
      // A bus was held at 9 km/h until 1.8 m short of its stop and then stood within one frame. It now rolls out over the last two
      // metres at 1.5 m/s2 (the rate the approach below already asks for at that speed, estimate) and stands at walking pace.
      // One that is still fast this close (its stop has only just become due) brakes first and calls when it has slowed down.
      if (s >= .6 && s < 1.8 && m[1] > .5) sp = halt = 0; else
      if (s >= 0 && s < 1.8) {
        if (ag.isBus) { ag.doorAt = simTime; ag.servedStop = true; }
        m[2] = RX ? (e.kr && TB && (ag.hw || ag.kind === 'coach' && TB.on() && TB.bays.has(e)) ? TB.dwell(ag, e, simTime, ag.isBus && BS?.at(ag, e)) : RX.busDwell(ag, e)) : 3;
        m[2] += globalThis.__game?.weather?.winter?.delay(ag,true) || 0;
        m[3] = e.kr ? m[2] + 4 : 28;
        m[1] = sp = 0;
        if (ag === ridingAgent) {
          busTrip.stops++;
          onToast?.(fmt(bT('stop', ag), { stop: e.sn, no: shNo(ag) }));
        }
      } else if (s >= 1.8) {
        // A stop that falls due (the 28 s since the last call run out) when the bus can no longer stand even at 3 m/s2 is passed, as it
        // was a moment earlier. It stood on the brake for it: 9 m/s to 0 within a bus length. Not the bus the player rides or has called.
        if (ag.isBus && m[1] * m[1] > 1.04 + 6 * (s - 1.8) && ag !== ridingAgent && !ag.way) ag.servedStop = true;
        else sp = Mmin(sp, halt = Msqrt(.04 + 3 * (s - 1.8)));
      }
    }
    // 교차로 회전: 다음 간선을 미리 골라 꺾이는 각도만큼 진입 전에 줄인다(직진 18, 직각 5m/s).
    const rem = e.L - m[0], hl = ag.len * 0.5, v = m[1];
    ag.gw = null; // the car whose tail keeps this one out of the next road (see waitRing)
    // 다음 길은 150m 앞에서 미리 골라(회전 차로로 옮길 거리 확보) 깜빡이와 차로 변경을 일찍 시작한다.
    if (e.laneRoutes && !ag.isBus && !ag.pursuit && !ag.cv && ag.nf === e &&
        ag.nx !== e.laneRoutes[ag.lane]?.[0]) ag.nf = ag.n2e = null;
    if (!ag.pursuit && ag.nf !== e && rem < 150) { ag.nf = e; ag.nx = ag.n2e === e && ag.n2 ? ag.n2 : chooseNextEdge(ag, e); ag.n2 = ag.nx?.L < 60 ? ag.n3e === ag.nx && ag.n3 || chooseNextEdge(ag, ag.nx) : null; /* 60 m 안 다음 간선이면 그다음 회전과 신호도 미리 본다 */ ag.n2e = ag.nx; ag.turn = turnOf(e, ag.nx);
      // 넓은 교차로는 노드 둘(사이에 짧은 간선)로 그려져 좌회전이 두 칸에 걸친다: 짧은 간선 다음 회전이 이 길 기준으로도 같은 쪽이면 미리 그 회전 차로로 간다.
      if (!ag.turn && ag.n2 && ag.nx.L < 35) { const t2 = turnOf(e, ag.n2); if (t2 && turnOf(ag.nx, ag.n2) === t2) ag.turn = t2; }
      // A driver already on the median side of an unlit feeder should
      // plan the protected left before driving past a full through queue.
      const to=ag.nx;
      if (jamP && !ag.lane && !ag.turn && !ag.isBus && !ag.sr && !ag.fz && !ag.police && !ag.emg &&
          to?.jb && e===to.jup && e.el<0 && laneCount(to)>=3 && (lights[to.el][6]&1) && !ag.n2)
        ag.n2=chooseNextEdge(ag,to,c=>c.v!==to.u && turnOf(to,c)===1 && !graph.tb?.has(to.id*1048576+c.id));
    }
    // 정지선 12m(서울의 60m보다 짧은 신호 길은 32m) 앞까지 회전 차로(좌회전 1차로, 우회전 끝 차로)에 못 들어갔으면 지금 차로에서 갈 수 있는 길로 바꾼다.
    if (ag.turn && rem < (e.L < 60 && e.el >= 0 && !krN ? 32 : 12) && ag.rc !== e && ag.nf === e && ag.nx?.v !== e.u && !ag.pursuit && !ag.sr && !(ag.isBus && (BS?.keeps(ag, e) || e.L < 60 && e.nbs && ag.krt in e.nbs))) { // 노선버스는 차로를 옮길 틈이 없는 짧은 길에서는 노선대로 돈다
      ag.rc = e;
      const n = laneCount(e);
      if (!laneFits(e, ag.turn, ag.lane, n)) { const alt = chooseNextEdge(ag, e, c => laneFits(e, turnOf(e, c), ag.lane, n)); if (alt) ag.nx = alt, ag.n2 = alt.L < 60 ? chooseNextEdge(ag, alt) : null, ag.n2e = alt, ag.turn = turnOf(e, alt); }
    }
    if (rem < (ru ? 110 : 60) && !ag.pursuit) { // 급한 차(ag.ru): 모퉁이를 늦게 줄이고 빠르게 돈다
      const dest = ag.nx, wv = ru ? 1.35 : 1, wb = ru ? 11 : 5;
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
        const vb = (5 + 13 * Mmax(0, dot) ** 3) * wv;
        const vc = dot < -.9 && !e.ring ? 2.5 : dot > .985 ? 99 : dot > .94 ? vb + (dot - .94) / .045 * (30 - vb) : vb;
        sp = Mmin(sp, Msqrt(vc * vc + wb * Mmax(0, rem - (vc < 3 ? 8 : 3))));
        // 다음 간선이 짧으면 그 끝의 회전도 지금부터 줄인다: 예전에는 34 m 간선에 들어서는 순간 끝 회전 속도로 급제동했다(신촌).
        const n2 = ag.n2e === dest && ag.n2;
        if (n2 && n2 !== e && dest.L < 60 && !(n2.v === dest.u && n2.u === dest.v)) {
          const d2 = Mmin(dest.dx1 * n2.dx0 + dest.dz1 * n2.dz0, dest.L < 20 && !dest.ring ? e.dx1 * n2.dx0 + e.dz1 * n2.dz0 : 1), v2 = d2 > .985 ? 99 : (5 + 13 * Mmax(0, d2) ** 3) * wv;
          if (v2 < 30) sp = Mmin(sp, Msqrt(v2 * v2 + wb * Mmax(0, rem + dest.L - 3)));
          // Two short links in a row (7 m and 10 m between the halves of a divided road) hid the corner behind them until the bus was
          // on it at 40 km/h. Settle that turn too and slow down for it. The last metres of a link can already point into the turn,
          // so the angle counts from this road.
          if (dest.L + n2.L < 45) {
            if (ag.n3e !== n2) { ag.n3e = n2; ag.n3 = chooseNextEdge(ag, n2); }
            const n3 = ag.n3, d3 = n3 && !dest.ring && !n2.ring ? Mmin(n2.dx1 * n3.dx0 + n2.dz1 * n3.dz0, e.dx1 * n3.dx0 + e.dz1 * n3.dz0) : 1, v3 = 5 + 13 * Mmax(0, d3) ** 3;
            if (d3 < .94) sp = Mmin(sp, Msqrt(v3 * v3 + 5 * Mmax(0, rem + dest.L + n2.L - 3)));
          }
        }
        const cc = !ag.cv && e.cvc?.get(dest.id * 8 + ag.lane);
        if (cc && cc[0] < 30) sp = Mmin(sp, Msqrt((cc[0] * wv) ** 2 + wb * Mmax(0, rem - cc[1])));
      }
      // 다음 길 입구에 다른 차 꽁무니가 걸려 있으면(합류 지점) 들어가지 않고 이 길 끝에서 기다린다(차가 겹쳐 쌓이지 않음).
      const gate = dest && (rem < 40 || 3 * (rem - hl - .5) < sp * sp) && entryAhead(ag, e, dest, hl + 1); // 멀면 아직 아무 영향이 없다
      // At a merge without lights the car at the entrance may itself stand for our nose, which already crosses its path. Then we go first.
      // Inside a junction with lights the same knot (it waits for us, straight or through others, and we for it) never opened: at Gangnam
      //   Station one turning pair closed all four roads for good. After KNOT s we go, and keep going until this road's end.
      if (ag.bx >= 0 && gate && gate.rear < hl + 1 && ag.gwE !== e && (ag.gwT = v < .3 && knotted(ag, gate.ref) ? ag.gwT + dt : 0) > KNOT) ag.gwE = e;
      if (gate && !ru && gate.rear < hl + 1 && ag.gwE !== e && !((ag.bx < 0 || gate.ref.ru) && gate.speed < .3 && gate.ref._wr === ag && !gate.ref._who)) {
        // On a wide corner the turning bus has already passed the entrance
        // in world space. The next car at the line is waiting for its tail.
        const clear = e.kr && ag.turn && ag.cv &&
          (m[4] - dest.pts[0]) * dest.dx0 + (m[6] - dest.pts[1]) * dest.dz0 > hl + 1;
        // 입구에 걸린 차가 달리고 있으면 그 속도만큼은 따라 들어간다(둘 다 같은 감속도로 서면 닿지 않는 속도).
        // 예전에는 앞차가 교차점을 지나는 순간마다 뒤차가 정지 곡선으로 급히 줄였다가 0.3초 뒤 다시 급가속했다(서울대입구 3분 783회).
        if (!clear) { const lead = gate.speed || 0; sp = Mmin(sp, Msqrt(lead * lead + 3 * Mmax(0, rem - hl - 0.5))); if (sp < .3) ag.gw = gate.ref; }
      }
    }
    // A sharp bend inside this road (road-graph.js bendSpeeds): slow down for it like for a turn, and keep that speed until the tail is round.
    // Before, a lane that turned 40 degrees at one point was taken at 40 km/h, the body swinging round in a quarter of a second.
    if (!ag.pursuit) { const bv = bendSpeeds(e); if (bv) for (let i = 0; i < bv.length; i += 2) { const d = bv[i] - m[0]; if (d > -hl - 2 && d < 70 && bv[i + 1] < sp) sp = Mmin(sp, Msqrt((bv[i + 1] * (ag.wild ? 1.35 : 1)) ** 2 + (ag.wild ? 11 : 5) * Mmax(0, d - 3))); } }
    // 교차로를 빠져나가면(신호 중심에서 멀어지면) 진입 순번을 지운다.
    // 회전할 쪽 차로로 미리 옮긴다: 깜빡이를 1.2초 켠 뒤 한 차로씩. 회전 35m 앞부터 회전 쪽 깜빡이.
    ag.sig = ag.part = 0; let over = false; // over: 정지선을 조금 넘어 자리를 낸다 (급한 차가 바로 뒤에서 막혔을 때만. 달려오는 중이거나 마주 오면 넘지 않는다)
    if (!ag.pursuit) {
      // 사이렌 켠 긴급차가 오면 깜빡이를 켜고 옆으로 붙어 천천히 간다: public/traffic-ext/make-way.js
      const n = laneCount(e), w = MW && !ag.sr ? MW.of(ag, e, n, sirs, v, dt) : null, o = ag._who === 0 && ag._wr, om = o && o.motion;
      // 앞차가 한참 느리거나(버스, 쓰레기차) 길가에 서 있으면 2초 뒤 옆 차로로 앞지른다.
      ag.otT = o && !ag.turn && n > 1 && rem > 50 && o.lane === ag.lane && (om[2] > 0 || jamK < .3 && om[1] > 1 && om[1] < ag.maxSpeed * 0.55) ? ag.otT + dt : Mmax(0, ag.otT - dt * 0.5);
      if (ag.otT > 2 && ag.otE !== e) ag.otE = e, ag.otL = ag.lane > 0 ? ag.lane - 1 : ag.lane + 1, ag.otT = 0;
      if (ag.otE === e && (ag.turn || ag.lane === ag.otL || rem < 30)) ag.otE = null;
      // 분리도로 합류는 먼저 오른쪽 빈틈을 찾고, 진입 때까지 확보한 차로를 유지한다.
      const follow = ag.nx && (ag.turn === 1 && wideLeft(e, ag.nx) || ag.turn === 2 && ag.nx.ow && rightBend(e, ag.nx));
      // 줄에 서 있거나 천천히 가던 차는 차로를 옮기지 못한다: 급한 차가 지나갈 쪽에서 양옆으로 벌어지고, 맨 앞차는 정지선을 조금 넘어 자리를 낸다
      if (w) { ag.part = w.side; over = w.over; if (w.cap < sp) sp = w.cap; }
      let idle = false; // 꼭 옮길 까닭은 없고 줄이 짧아서 옮긴다: 틈이 넉넉할 때만
      let want = ag.em?.on === e && ag.em.lane >= 0 ? ag.em.lane : ag.shut === e ? ag.otL : w && (ag.part || w.want !== ag.lane) ? w.want : ag.hl?.a ? n - 1 : follow ? ag.lane : ag.turn === 2 ? n - 1 : ag.turn === 1 ? 0 : ag.isBus || ag.kind === 'truck' || ag.fz ? n - 1 : ag.otE === e ? ag.otL : !ag.lane && e.kr && !e.c && n > 1 ? 1 : LC && n > 1 && e.c && !e.kr && !forked(e.u) && !forked(e.v) && !(ag.nx && forked(ag.nx.v)) && !ag.sr && rem > 12 && ag.lane % 1 === 0 ? (idle = true, LC.want(ag, e, n, rem, simTime)) : ag.lane; /* 고속도로 1차로는 앞지른 뒤 비움 */
      if (e.rw) want = RW.want(ag, e, m[0], want);
      // 신호 교차로 정지선 앞 30 m는 진로변경 제한선(실선) 구간이라 옮기지 않는다(짧은 간선에서 회전 차로로 가야 하는 차만 12 m까지).
      // 깜빡이는 옮기기 전 30 m(시행령 별표 2) 또는 1.5~3초, 교차로 60 m 안은 1.2초.
      if (want !== ag.lane && rem > (e.el >= 0 && (e.L > 90 || !ag.turn) && !w ? 30 : 12) && ag.lane % 1 === 0) {
        ag.sig = want > ag.lane ? 2 : 1;
        // A signal can outlast the approach. The curve already ends in
        // a fixed lane. Keep that lane until we arrive, then check its
        // neighbour from the actual exit position before moving across.
        if ((ag.sigT += dt) > (rem < 60 || w || ag.hl?.a ? 1.2 : Mmin(3, Mmax(1.5, 30 / Mmax(v, 1)))) &&
            (!jamK || m[1] > .5 || w || ag.otE === e || ag.hl?.a || e.rw) &&
            !ag.cv && (!ag.shiftE && !e.afterFit && !e.ring && !jamK || Mabs(laneOffset(e, ag.lane, ag.wid, m[0]) - ag.lo) < 1.2) &&
            (!idle || LC.room(ag, e, want)) && laneFree(ag, e, ag.lane + (want > ag.lane ? 1 : -1))) {
          ag.lane += want > ag.lane ? 1 : -1;
          ag.shiftE = e;
          ag.sigT = 0;
        }
      }
      else { ag.sigT = 0; if (rem < 35 && ag.turn) ag.sig = ag.turn; }
    }
    if (m[0] < 8 && ag.pt) ag.sig = ag.pt;
    if (ag.mw) { if (ag.part) ag.sig = ag.part < 0 ? 1 : 2; else ag.sig = MW.sig(ag, dt) || ag.sig; }
    if (e.hd || ag.nx?.hd) { const pk0 = ag.pk; sp = HD.speed(ag, e, sp);
      // 포켓 차로가 연석 한계에 눌려 1차로와 차 한 대 폭도 안 떨어지면(지도선과 차도가 어긋난 곳) 들어가지 않는다: 1차로 차와 나란히 겹친다(신촌 9460).
      if (ag.pk === e && pk0 !== e) for (const q of [m[0], Mmax(m[0], e.L - 8)]) if (Mmax(laneMin(e, ag.wid, q), ownOff(ag, e, q)) > laneOffset(e, 0, ag.wid, q) - ag.wid - 0.4) { ag.pk = null; break; } }
    if (ag.bx >= 0) {
      const L = lights[ag.bx];
      // On a long approach the stop line can lie outside the junction radius.
      // Keep the first arrival time while the bumper is past that same line.
      const committed = ag.bxE === e && e.el === ag.bx && m[0] + hl > e.L - stopRem(e);
      if (!L || !committed && Mhypot(m[4] - L[0], m[6] - L[1]) > Mmax(26, L[7] + 10)) ag.bx = -1, ag.bt = 1e9;
    }
    if (!ag.pursuit) {
      // 이 간선 끝의 신호, 또는 짧은 간선이라 정지선이 다음 간선(30m 안 짧은 간선 뒤면 그다음 간선)에 걸린 신호
      for (let pass = 0; pass < 3; pass++) { const x = pass ? (rem < 60 ? pass > 1 ? ag.nx && ag.n2 : ag.nx : null) : e, base = pass ? e.L + (pass > 1 && x ? ag.nx.L : 0) : 0; if (x && x.el >= 0 && !inBox(x)) {
        // 정지선을 통과한 뒤 같은 교차로 안의 짧은 연결로에 중복된 신호로 다시 세우지 않는다.
        // 다음 교차로, 또는 아직 정지선을 지나지 않은 차량은 계속 검사한다.
        if (pass && e.sep && x.sep && x.el === e.el && ag.bx === e.el && x.L <= Mmax(26, lights[x.el][7] + 10)) continue;
        // 왕복 차도가 갈라진 큰 사거리는 상자 안에서 연결로를 두셋 지난다. 좌회전 차가 두 번째 연결로에서 교차 방향 적색을 다시 만나
        // 상자 한가운데 섰고, 그 차가 다음 초록까지 네 방향을 모두 막았다(잠실, 강남).
        // 상자 밖에서 시작하는 연결로는 새 진입로다: 제 정지선을 지킨다(왕십리 급각 갈림길).
        if (ag.bx === x.el && ag.bxE && ag.bxE !== x && x.L <= Mmax(26, lights[x.el][7] + 10) && Mhypot(x.pts[0] - lights[x.el][0], x.pts[1] - lights[x.el][1]) < Mmax(26, lights[x.el][7])) continue;
        // 앞 간선에서 이 신호의 정지선을 이미 넘었으면 교차로 안 간선에서 같은 신호로 다시 서지 않는다(부산 서면: 경찰차가 상자 한가운데 24초 섬).
        if (!pass && ag.bx === x.el && ag.bxE && ag.bxE !== e && ag.bxE.v === e.u) continue;
        // 다른 신호의 정지선을 넘어 그 교차로 상자 안에 있으면, 상자 안에 그려진 다음 신호의 정지선에서 서지 않고 빠져나간다.
        if (!pass && ag.bx >= 0 && ag.bx !== x.el && lights[ag.bx] && Mhypot(m[4] - lights[ag.bx][0], m[6] - lights[ag.bx][1]) < lights[ag.bx][7] - 6) continue;
        const d = base + x.L - stopRem(x) - m[0] - hl, sp0 = sp;
        // 정지선이 뒤로 옮겨지면(정밀도로지도 정지선을 늦게 읽음) 옛 선에 서 있던 차가 새 선을 넘은 채 적색을 만난다.
        // 그 차를 교차로에 들어선 것으로 보지 않고 그 자리에서 녹색을 기다린다(적색 우회전은 아래 규칙대로).
        // 달리던 차도 남은 14 m 안에 6 m/s²로 설 수 있으면 선다(교차로 상자에 들어가지 않는다).
        if (!base && d < 0 && d > -14 && ag.bx !== x.el && v * v < 12 * (d + 14) && ag.turn !== 2 && !ag.sr && !flashing(lights[x.el]) && // 적색 점멸은 일시정지 뒤 진행(아래 fr)
            signalPhaseState(lights[x.el], simTime, x.ea, _sigOut).veh === SIGNAL_VEH.RED) { sp = over && d > -4 ? Mmin(sp, 1.4) : 0; continue; }
        if (!base && d < 0 && ag.bx !== x.el) {
          if (x.jc && !ag.turn) x.zip = ag.lane;
          ag.bx = x.el; ag.bxE = e;
          ag.bt = simTime + ag.slot * 1e-4;
          ag.releasePair = jamP && x.jc && !ag.turn && rush.fitsPair(ag, x, jamK);
        }
        // 정차 완료는 이 간선을 떠날 때까지 유지한다. 출발 직후 속도가 올라도 다시 1.5초씩 멈추지 않는다.
        // 적색 우회전은 교차 방향 차량과 양쪽 횡단보도(점멸 포함)에 양보하고 약 15km/h로 서행한다(추정).
        const nd = nodes[e.v] || nodes[e.ly?.of?.v], n = ag.nx; // 골목 들머리(alleys.js)는 어귀에서 끝나 교차로 자리가 없다: 본디 큰길의 끝을 쓴다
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
          rtGap(ag, e, n, signalPhaseState(lights[x.el], simTime, 1 - x.ea, _sigOut).veh, lights[x.el][7]) && !_sigOut.ped &&
          !pedGo(nd[0], nd[1], -n.dz0, n.dx0) && !phaseFlash;
        // 적색 점멸: 정지선 앞에서 1.5초 선 뒤 서행으로 지나감(추정)
        const fr = !rt && !base && flashing(lights[x.el]) && ownS === SIGNAL_VEH.RED && d < 3 && (ag.rtW > 1.5 || (v > 0.3 ? (ag.rtW = 0) : (ag.rtW += dt) > 1.5));
        if (!ru && (rt || fr)) sp = Mmin(sp, fr ? 5.5 : 4.17);
        else {
          // 짧은 연결로에서는 앞 간선에서 이미 정지선을 만난다. 현재 경로의 출구까지 확정된 경우 회전 신호를 따른다.
          const exit = pass === 1 && ag.nf === e && ag.n2e === x && ag.n2?.u === x.v ? ag.n2 : null;
          const turn = base ? exit && exit.v !== x.u ? turnOf(x, exit) : -1 : n?.v === e.u && !(x.kr && leftArrow(lights[x.el], x.ea)) ? -1 : ag.turn;
          const c = over && d < 1 && d > -4 ? Mmin(sp, 1.4) : redCap(sp, over && d > 0 ? d + 4 : d, lights[x.el], x.ea, v, turn, x, ag.releasePair && ag.bx >= 0 && ag.bx !== x.el);
          sp = c < sp && ru ? Mmin(sp, RU.red(ag, lights[x.el], d)) : ag.sr && c < sp ? Mmin(sp, 7) : c;
        }
        if (sp === sp0 && !ag.sr && d > -1 && d < 25) {
          const full = !base && d >= 0 && n?.t === simTime && n.tail & 1 << pickLane(ag,n,1);
          if (full && ag.turn === 2 && d < 3) ag.rtH = e;
          if (full || boxFull(ag, d + hl + 2, d + hl + stopRem(x) * 2 + ag.len + 4)) sp = Mmin(sp, d < 0.5 ? 0 : Msqrt(5 * d));
        }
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
    if ((ag.kind === 'taxi' || ag.kind === 'truck' || ag.kind === 'delivery' || ag.kind === 'meal' || ag.kind === 'post') && ag !== ridingAgent && !ag.em) sp = hail(ag, e, sp, dt);
    if (e.rw) sp = RW.speed(ag, e, m[0], sp, dt);
    if (ag.sch) sp = SR.speed(ag, e, m[0], sp, simTime);
    if (ag.ns && NS) sp = NS.speed(ag, e, m[0], sp, dt, simTime);
    if (ag.em || ag.home) sp = DP.speed(ag, e, m[0], sp);
    if (e.ly) sp = LY.speed(ag, e, sp);
    if (ag === ridingAgent && busTrip.halt) sp = Mmin(sp, m[1] < 1 ? 0 : m[1] - .5), ag.sig = 3; // somebody has hit the driver (traffic-ext/bus-cabin.js): 6 m/s2, a full brake with people standing (estimate)
    const winter = globalThis.__game?.weather?.winter;
    if (winter?.stranded(ag)) sp = 0;
    ag.hold = sp < .3 && m[1] < .3;
    sp = aheadLimit(ag, Mmin(sp, ag.ease)); // ease, shy, lamp: courtesy between drivers (traffic-ext/manners.js)
    if (MW && sirs.length && e.el >= 0 && !ag.sr && !ag.pursuit) sp = MW.cross(ag, e, sp, sirs, dt);
    if (ag.part) sp = MW.creep(ag, sp, dt);
    if (sirs.length && RU && !ag.sr && !ag.pursuit) sp = RU.mind(ag, sp, sirs);
    if (detail) sp = detail.approach(ag, sp);
    // 서 있던 차는 출발할 수 있게 돼도 0.5~1.1초 뒤에 움직인다(신호가 바뀌면 앞차부터 차례로 출발).
    // A low sedan lets the next driver see the queue move beyond it.
    // Behind a tall or box-bodied vehicle, wait for the normal bumper gap.
    const screened = ag._who===0 && (ag.lane===laneCount(e)-1 || !ag._wr?.model?.startsWith('sedan'));
    if (jamK>.3 && screened && m[1]<.1 && !ag.rw && !ag.sr && !ag.pursuit &&
        ag._wr?.motion?.[1]>.1 && sp<jamK * RX.JAM_GAP * 1.15 * hdK) sp=0;
    if (m[1] < .3 && sp > (jamK && ag._who === 0 ? .1 : 1) && !ag.sr && !ag.pursuit) {
      if (!ag.rw) ag.startWait = (winter?.delay(ag,false)||0) + .5 + ag.slot % 4 * .2 + (jamK && ag._who === 0 ? jamK * RX.JAM_START * (screened ? 1 : .5) : 0)
            + (jamK>.3 && (ag.isBus || ag.kind==='truck') ? .5 : 0);
      if ((ag.rw = (ag.rw || 0) + dt) < ag.startWait) sp = 0;
    } else if (m[1]>=.3 || jamK>.3 && sp<=.1) ag.rw=0;
    // 멈춰 있는 장애물(사고 차, 쓰러진 사람, 서 있는 플레이어 차)은 안쪽(중앙선 쪽)으로 비켜 지나간다.
    // 쫓는 순찰차는 신호 대기 줄이나 막힌 차 뒤에서도 1.2초 뒤 중앙선 쪽으로 비켜 지나간다(긴급 자동차 통행, 도로교통법 제29조. 서 있는 플레이어 차는 체포하러 선다)
    const hot = ag.pursuit || ag.em && ag.sr, pPass = hot && ag._who === 0; // 사이렌 켠 구급차, 소방차도 같다
    ag.stuckT = sp < 0.5 && ag._who >= 0 && (ag._whoV < 0.8 || pPass) ? (ag.stuckT || 0) + dt : 0;
    // 플레이어 차(3)는 신호 대기 줄에 선 것일 수 있어 8초(자동 주행 중이면 비키지 않음, 마주 보고 섰으면 3초), 비켜 갈 반대쪽에 마주 오는 차가 있으면 기다린다.
    const atRu = !ru && ag._who === 0 && ag._wr?.ru; if (atRu && ag.swT > 0) ag.swT = 0; // 급한 차 옆을 비집고 돌아 나가지 않는다
    if (!ru && !atRu && ag.stuckT > (pPass ? 1.2 : ag._who === 2 ? 3 : ag._who === 3 ? (APM?.on && !ag._whoH ? 1e9 : ag._whoH ? 3 : 8) : 1.4) && ag.swT <= 0 && (!ag.pursuit || pPass) && oncomingFree(ag) && leaveCurve(ag)) {
      ag.swT = 4.5;
      ag.stuckT = 0;
    }
    if (ag.swT > 0) {
      ag.swT -= dt;
      // 추월 시간이 끝나도 원래 차로가 차 있으면 빈틈이 생길 때까지 복귀를 미룬다.
      if (ag.swT <= 0 && ag.lane > 0 && !laneFree(ag, e, ag.lane)) ag.swT = 0.25;
      // A new lane target can be to our left. Only count actual leftward clearance.
      const out = !ag.cv && laneOffset(e, ag.lane, ag.wid, m[0]) - ag.lo > 1.6;
      // 비켜 나온 자리에 또 서 있는 차(학교 앞에 이중으로 선 차)는 지나갈 장애물이 아니라 앞차다: 그 뒤에 선다(korea-school-runs. 믹서가 4 m/s로 뚫고 지나갔다)
      const w = ag._wr, ahead = out && ag._who === 0 && w?.edge === e && Mabs(w.lo - ag.lo) < (w.wid + ag.wid) * .5 + .3;
      if (!ahead && !ag.cv) sp = Mmin(Mmax(sp, ag._who >= 0 && (ag._whoV < 0.8 || pPass) && !(ag._who === 3 && ag._whoH) ? (out ? hot ? 7 : 4 : 0.35) : sp), ag.pursuit ? 11 : 7, halt);
    }
    // 차끼리는 절대 겹치지 않는다. 오래 막힌 차(교착)는 플레이어에게서 멀면 다른 곳에 다시 나타난다.
    // 서로 막는 고리(막은 차도 차에 막혀 있음)는 번호 큰 차를 치우고, 그냥 오래 막힌 차는 멀리 있을 때만 치운다.
    ag.blockRecycle = 0;
    if (sp < 0.3 && ag._who === 0) {
      const w = ag._wr, d2 = (m[4] - pursueX) ** 2 + (m[6] - pursueZ) ** 2;
      // [BLDG-A] a loop through a car held by the junction box or entry gate (its blockT stays 0) is cleared after 90 s (over 1.5 of the longest signal cycle, CYCLE_DIAG 55 s)
      // even near the player: Seomyeon 02:00 had a car 53 m away waiting 383 s behind a bus that waited for the box that car was in
      const inJamQ = jamL > 0.3 && (e.jc || e.ju || e.ja || e.jr) && w && (w.edge === e && w.motion[0] > m[0] || w.edge?.u === e.v);
      if ((ag.blockT += dt) > 8 && (!inJamQ && (w?.blockT > 8 && (ag.slot > w.slot || w.blockT > ag.blockT + 4) || ag.blockT > 14 && d2 > 6400) || ag.blockT > (ag.xtra ? 45 : 90) && w && w.motion[1] < 0.3)) ag.blockRecycle = ag.blockT > 45 ? 2 : 1;
    }
    else if (sp < 0.3 && ag._who === 1 && ag._wr === RS) { if ((ag.rlW = (ag.rlW || 0) + dt) > RS_STOP) { ag.rlT = simTime + RS_GO; ag.rlW = 0; } ag.blockT = 0; }
    else if (sp < 0.3 && ag._who >= 1 && !ag._wr?.rl) {
      ag.blockT += dt;
      // 내 차 뒤에 섰어도 앞 신호가 빨강이나 노랑이면 재촉하지 않는다. 초록으로 바뀐 뒤 저마다 참을 만큼 참고 누른다
      const mine = ag._who === 3, L = mine && lights[e.el];
      if (L && e.L - m[0] < 90 && signalPhaseState(L, simTime, e.ea, _sigOut).veh >= .45) ag.blockT = 0;
      // 사람이나 플레이어 때문에 서 있으면 경적
      if (ag.blockT > (ag._who === 1 ? 3.5 : mine && DR ? DR.of(ag).patience * .6 : 1.2) && ag.honkCd <= 0 && !ag.isBus) {
        ag.honkCd = 5 + (ag.slot % 4); honk(Mhypot(m[4] - pursueX, m[6] - pursueZ), m[4], m[6]);
      }
    } else ag.blockT = 0;
    if (DR && sp < .3 && ag._who === 0 && !ag.isBus) DR.dawdle(ag, dt, jamK, honk, pursueX, pursueZ);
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
    // 제동등: 속도는 목표를 초당 12배로 따라가므로 감속도는 12 x 차이다. 1.3 m/s²부터 켜고(UN R13-H가 회생제동에 점등을 요구하는 값)
    // 0.7 아래로 0.25초 이어지면 끈다. 멈추기 직전(1 m/s 미만)에는 천천히 줄어도 켠 채 둔다. 정지선까지 기어가는 동안(목표 2 m/s 미만, 추정)에도 발이 브레이크에 있다. 예전 문턱(0.4 m/s 차이)은 4.8 m/s²라서 보통 제동에는 등이 켜지지 않았다.
    const slow = 12 * (m[1] - sp);
    // Below 0: the foot has just left the pedal of a car creeping off (under 1 m/s). Going back to it takes .25 s (estimate), so the lamps do not blink.
    if (ag.bkT < 0 && m[1] < 1) ag.bkT = Mmin(0, ag.bkT + dt);
    else {
      const lit = ag.brk;
      ag.bkT = slow > 1.3 ? .25 : ag.bkT > 0 ? slow > (m[1] < 1 ? sp < 2 ? -24 : 0 : .7) ? ag.bkT : ag.bkT - dt : 0;
      ag.brk = ag.bkT > 0 || m[1] < 0.3;
      if (lit && !ag.brk && m[1] < 1) ag.bkT = -.25;
    }
    // Limit only the speed the driver could achieve. Traffic lights, starting
    // delay, braking and the vehicle ahead have already set the demand.
    const grip = winter?.climb?.(ag, sp, dt) ?? Infinity;
    const dv = (sp - m[1]) * Mmin(1, dt * (sp < m[1] ? 12 : 5.5));
    // 가속은 차종의 발진 가속도(launchAcc, 추정)까지만. 제동은 겹침을 막는 안전 장치라 그대로 둔다.
    // 예전에는 목표 속도를 0.18초 시정수로 따라가 신호가 바뀌면 정지 상태에서 0.5초 만에 시속 47 km가 됐다.
    const la = ru ? ag.len > 6.5 ? 2.8 : 4.5 : jamK > .3 && !ag.sr && !ag.pursuit ? ag.isBus || ag.kind === 'truck' ? 1.2 : 2 : launchAcc(ag);
    m[1] = DR && !ag.pursuit && !ag.sr ? DR.pedal(ag, sp, dt, la) : m[1] + Mmin(dv, dt * la); // 페달과 운전자 성향: 번들 밖 traffic-ext/driving.js
    if (m[1] > grip) m[1] = grip;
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
    if (ru && sp < .1 && m[1] < .1) m[0] -= RU.back(ag, e, dt); else { if (ag.rhG) ag.rhG = 0; if (!ru && RU && (ag.gvW || ag._who === 0 && ag._wr?.ru)) RU.give(ag, dt); } // 막혔으면 조금 물러나 옆으로 빠질 자리를 만든다
  }

  // 길가에 붙어 설 때의 연석선: 차체 앞, 가운데, 뒤와 앞뒤 15 m(연석 측정 간격)에서 가장 좁은 값.
  // 골목 어귀에서는 연석선이 골목 안으로 물러나 있어, 그 값만 쓰면 버스가 골목 입구로 들어가 모퉁이 보도에 걸쳐 섰다(노원).
  const kerbSide = (e, s, len) => Mmin(laneRight(e, s - len * 0.5), laneRight(e, s), laneRight(e, s + len * 0.5), laneRight(e, Mmax(0, s - 15)), laneRight(e, Mmin(e.L, s + 15)));
  function recordTurn(ag, e, n, start = ag.cv[6]) {
    const c = ag.cv, k = cvBend(c);
    c[12] = k > 0 ? Mmax(4, Msqrt(3.5 / k)) : 99;
    (e.cvc ||= new Map()).set(n.id * 8 + ag.lane, [c[12], start]);
  }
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
  // The body on its springs: it dives when braking, squats when pulling away, leans out of a bend and rocks once or twice after a stop.
  // Estimates by size: 3.7 degrees a g of dive and 5 of roll at 1.4 Hz for a car, softer and slower for a bus or a lorry. An uneven road
  // adds up to 0.1 degree, tied to the distance driven.
  function springBody(ag, ax, w, dt) {
    const m = ag.motion, big = ag.len > 6.5, q = big ? 6.5 : 9, c = 2 * q * (big ? 0.28 : 0.34), h = dt * 0.5;
    const g = Mmin(1, m[1] / 9) * (big ? 0.0016 : 0.0013), s = m[0] + ag.slot * 7.3;
    const p = Mmax(-0.035, Mmin(0.035, -ax * (big ? 0.0045 : 0.0065))) + g * (Msin(s * 0.7) + 0.6 * Msin(s * 1.9));
    const r = Mmax(-0.045, Mmin(0.045, w * (big ? 0.013 : 0.0088))) + g * (Msin(s * 0.53 + 2) + 0.6 * Msin(s * 1.6));
    for (let i = 0; i < 2; i++) { // two half steps keep it stable down to 7 frames a second
      ag.bq += ((p - ag.bp) * q * q - c * ag.bq) * h; ag.bp += ag.bq * h;
      ag.bs += ((r - ag.br) * q * q - c * ag.bs) * h; ag.br += ag.bs * h;
    }
    if (!m[1] && Mabs(ag.bp) + Mabs(ag.br) < 3e-4 && Mabs(ag.bq) + Mabs(ag.bs) < 2e-3) ag.bp = ag.br = ag.bq = ag.bs = 0;
  }
  function updateAgentPose(ag, near = false, dt = 0) {
    const m = ag.motion, e = ag.edge;
    // 멈춘 차: 지난 프레임에 자리,차로,방향,높이가 다 맞춰졌고 바뀐 입력이 없으면 그대로 둔다(신호 대기 줄의 차가 많다)
    if (dt && !m[1] && ag._pz === m[0] && ag._pE === e && ag._pL === ag.lane && ag._pH === ag.hl && ag._pN === ag.nx && ag._pC === e.crA && ag._pK === streamer?.committedCount && !ag.cv && !(ag.swT > 0) && !ag.part && !ag.bp && !ag.br) return;
    ag._pz = NaN;
    sampleEdgeAt(e, m, _sampleOut);
    if (near && !e.cr) curbOf(e);
    // 버스는 정류장 40m 앞부터 연석 쪽으로 붙어 선다.
    const sK = ag.isBus ? busStop(ag, e) : ag.hw && !ag.ic ? e.ts : 0, l0 = sK > 0 && m[0] > sK - 40 && m[0] < sK + 8 || ag.kb > simTime || ag.hl && ag.hl.s - m[0] < (ag.wild ? 75 : 40) ? kerbSide(e, m[0], ag.len) - ag.wid * 0.5 - 0.3 : ownOff(ag, e, m[0]);
    let lt = ag.swT > 0 && !ag.cv ? Mmin(l0, Mmax(laneMin(e, ag.wid, m[0]), l0 - 2.8)) : l0;
    if (ag.part && !ag.cv) lt = MW.place(ag, e, lt, laneCount(e));
    // Include a driver's usual offset and lean in the clearance beside a passing taxi.
    if (near && !ag.ru && DR && (m[1] > 3 || ag.shy) && !ag.turn && !ag.cv) lt += DR.side(ag, e, m[0], laneCount, laneOffset); // 차로 안에서 늘 조금 왼쪽이나 오른쪽에 치우쳐 달린다
    if (sirs.length && RU && dt && !ag.sr && ag.lo === ag.lo) lt = RU.hold(ag, lt, sirs);
    const ru = ag.ru && dt > 0 && !ag.cv && ag.lo === ag.lo;
    if (ru) lt = RU.steer(ag, e, dt, ag.em?.on === e && ag.em.lane >= 0 ? laneOffset(e, ag.em.lane, ag.wid, m[0]) : lt, ag.kb > simTime || ag.hl && ag.hl.s - m[0] < (ag.wild ? 75 : 40) || ag.em?.on === e && ag.em.left < 45);
    // 맨 안쪽 차로에서, 또는 왼쪽으로 옮겨 가다가 마주 오는 차와 닿을 자리면 오른쪽으로 비켜 준다(차로 중심에서 0.7 m까지, 추정).
    // 마주 보는 두 길의 차로 중심은 따로 구해서 좁은 곳에서는 서로 겹친다. 신촌에서 두 차가 정면으로 겹친 채 섰고, 서면에서는
    // 맞은편에서 좌회전을 기다리는 버스 때문에 교차로를 막 빠져나가던 택시가 상자 안에 섰다.
    if (near && !ag.ru && dt && !ag.cv && !(ag.swT > 0) && m[1] > 0 && (!ag.lane || lt < ag.lo - .02)) {
      const ix = Mfloor((m[4] + m[7] * 8) / OB), iz = Mfloor((m[6] + m[8] * 8) / OB), ux = _sampleOut[2], uz = _sampleOut[3];
      let clear = -Infinity;
      for (let i = 0; i < 9; i++) for (const o of obAt(ix + i % 3 - 1, iz + ((i / 3) | 0) - 1) || []) {
        const q = !o.kind && o.ref, b = q?.motion;
        if (!q || q === ag || q.edge === e || b[7] * ux + b[8] * uz > -.9 || Mabs(o.y - m[5]) > 2) continue;
        const dx = o.x - m[4], dz = o.z - m[6], side = dx * uz - dz * ux;
        if (side > 0 && dx * ux + dz * uz > -(ag.len + q.len) * .5) clear = Mmax(clear, ag.lo - side + (ag.wid + q.wid) * .5 + .3);
      }
      if (clear > lt) lt = Mmin(clear, Mmax(lt, Mmin(l0 + .7, laneRight(e, m[0]) - ag.wid * .5 - .3)));
    }
    // Hold clearance beside timed kerb stops and slow queues until the rear has passed.
    if (near && !ag.ru && dt && !ag.cv && lt > ag.lo && m[1] > 0) {
      const ix = Mfloor(m[4] / OB), iz = Mfloor(m[6] / OB);
      for (let i = 0; i < 9; i++) for (const o of obAt(ix + i % 3 - 1, iz + ((i / 3) | 0) - 1) || []) {
        const q = !o.kind && o.ref;
        if (!q || q === ag || q.edge !== e || q.lo <= ag.lo ||
            !(q.motion[2] > 0 || q.motion[1] < 2) ||
            Mabs(m[0] - q.motion[0]) >= (ag.len + q.len) * .5 + .3) continue;
        // At a narrowing fork, the two lane normals can differ even on the
        // same edge. Once past the queue's nose, allow a step only if both
        // bodies stay separate on the queued vehicle's transverse axis.
        const b = q.motion;
        if (e.forkEnd && !q.cv && b[2] <= 0 && ag.lane + 1 < q.lane && m[0] - b[0] > q.len * .5) {
          const dot = _sampleOut[2] * b[7] + _sampleOut[3] * b[8];
          const cross = Mabs(_sampleOut[2] * b[8] - _sampleOut[3] * b[7]);
          const side = (b[6] - _sampleOut[1]) * b[7] - (b[4] - _sampleOut[0]) * b[8];
          if (dot > .92 && side - (ag.lo + 2.2 * dt) * dot > (q.wid + ag.wid * dot + ag.len * cross) * .5 + .2) continue;
        }
        lt = Mmin(lt, Mmax(ag.lo, q.lo - (q.wid + ag.wid) * .5 - .2));
      }
    }
    // 합류 직전까지 차로를 옮기고 있다면 횡속도를 제한하고 현재 위치에서 회전을 시작한다.
    const merging = ag.turn === 2 && ag.nx?.sep && rightBend(e, ag.nx);
    const lo0 = ag.lo, sameEdge = ag._le === e;
    // Do not snap across most of a lane while pulling out or returning.
    if (ag.ru || ag.swT > 0 || ag.otE === e && ag.lane === ag.otL) ag.shiftE = e;
    else if (ag.shiftE && (!dt || ag.shiftE !== e || Mabs(lt - ag.lo) <= 1.2)) ag.shiftE = null;
    // 승객에게 접근하는 택시는 목표 차로가 멀어도 아래의 횡속도 제한으로만 옮긴다.
    if (!Number.isFinite(ag.lo) || !dt || e.ys && !e.ow) { ag.lo = lt; ag.lv = 0; }
    // 곧게 이어지는 두 길의 차로 중심이 옆으로 어긋나면(지도선 위치, 폭 차이) 예전에는 10 m 남짓한 S자 곡선(jm)으로 옮겨
    // 시속 50 km에서 횡가속이 30 m/s²까지 튀었다(traffic-natural, 서울대입구 14717). 이제 길이 바뀌는 순간 지금 차체 자리를
    // 새 길 기준 옆 위치로 다시 재고, 아래 횡속도 제한(최대 2.2 m/s, 2.5 m/s²)으로 천천히 차로 중심에 붙는다.
    else if (ag._le !== e && ag._le?.v === e.u && !ag.cv && m[0] < 3 && m[7] * _sampleOut[2] + m[8] * _sampleOut[3] > .97) {
      const l = -(m[4] - _sampleOut[0]) * _sampleOut[3] + (m[6] - _sampleOut[1]) * _sampleOut[2];
      if (Mabs(l - ag.lo) > .2 && (ag.ru || Mabs(l - ag.lo) < 3)) ag.lo = l;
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
      const b = Mmin(1.8, Mmin(0.3, m[1] * 0.3) + m[1] * 0.35), vm = ru ? RU.swing(m[1]) : ag.part && b < .5 ? Mmax(.3, m[1] * .7) : ag.swT > 0 ? 1.2 : far ? Mmax(b, Mmin(2.2, m[1] * 0.2)) : b, err = lt - ag.lo, AL = ru ? 5 : ag.hl?.a ? 4 : ag.swT > 0 ? 3 : far ? 2.5 : 2; // 연석 한계는 아래 줄이 지키므로 멀리 벗어나도 초속 2.2 m까지만 옆으로
      const want = Math.sign(err) * Mmin(vm, Msqrt(1.6 * AL * Mabs(err)));
      let lv = ag.lv || 0; lv += Mmax(-AL * dt, Mmin(AL * dt, want - lv));
      const step = lv * dt;
      if (err > 0 ? step >= err : err < 0 ? step <= err : true) { ag.lo = lt; ag.lv = 0; } else { ag.lo += step; ag.lv = lv; }
    }
    // 길이 바뀐 직후 4 m 안에서는 연석 한계로 한 프레임에 0.35 m까지만 당긴다: 좁아지는 다음 길로 넘어가며 옆으로 1 m 넘게 건너뛰던 것 (traffic-smooth)
    { const lm = laneMin(e, ag.wid, m[0]), hm = laneRight(e, m[0]) - ag.wid * 0.5 - 0.3; if (lm <= hm) { const c = Mmax(lm, Mmin(hm, ag.lo)) - ag.lo; const r = e.ly ? dt * 3 : .35; if (e.ly && ag.cv && m[0] < e.L / 2) { ag.lo = laneOffset(e, ag.lane, ag.wid, m[0]); ag.lv = 0; } else ag.lo += (m[0] < 4 || e.ly) && dt ? Mmax(-r, Mmin(r, c)) : c; } }
    let tx = _sampleOut[2], tz = _sampleOut[3];
    const cx = _sampleOut[0], cz = _sampleOut[1];
    let lo = ag.lo;
    let x = cx - tz * lo, z = cz + tx * lo;
    // 교차로 회전: 진입 차로 R m 앞에서 나갈 차로 R m 뒤까지 2차 베지어 곡선으로 돈다(모서리에서 꺾이지 않음).
    const n = ag.nx;
    if (!ag.cv && dt && n && ag.nf === e && e.kr && (e.circle || n.circle) && RX && !e.ys && !n.ys) {
      if (e.L - m[0] < 17 && (ag.cv = RX.ringTurn(ag, e, n, laneP, _lp, pickLane, laneCount, dt)))
        recordTurn(ag, e, n);
    } else if (!ag.cv && dt && n && ag.nf === e) {
      const deck = e.ys || n.ys, bend = deck || n.ring;
      const dot = e.dx1 * n.dx0 + e.dz1 * n.dz0;
      // 급각 우회전에서 두 바깥 차로의 교점은 도로 중심선의 교점보다 앞에 있다.
      // 차로를 바꾸는 순간 뒤차 쪽으로 건너뛰지 않도록 회전 구간을 늘린다.
      const tight = dot <= -.5 && dot > -.8 && e.ow && n.sep && ag.turn === 2 && !e.ring && !n.ring && e.L >= 40 && n.L >= 40;
      // 거의 직진이어도 분리도로에서 양방향 도로로 나가면 차로 중심이 옆으로 이동한다.
      // Surveyed lane centres may move sideways even when both axes line up.
      const routed = e.laneRoutes?.[ag.lane]?.[0] === n;
      let join = ag.ru && dot >= .97 && !deck ? false : routed || deck || dot >= .97 && (e.forkEnd || e.taperEnd || n.forkStart || e.fitted || n.fitted || e.jc && e.w !== n.w || e.ju && n.jc && dot < .9999 || e.slipRight != null && (e.slipRight === n.id || n.slipLimit));
      // A long bus needs room for the tail to clear the through lane
      // before it finishes a shallow turn onto a one-way branch.
      // Also allow that clearance entering a surveyed U-turn from a
      // divided approach. The return merge keeps its normal radius.
      let R = Mmin(deck ? (dot > .97 ? 9 : 5) : tight || ag.turn === 1 && (wideLeft(e, n) || ag.isBus && e.sep && n.ow && e.fitted && n.fitted) ? 18 :
        ag.isBus && dot > .75 && n.ow && ag.turn === 2 ? 9 + ag.len * .5 : 9, e.L * 0.45, n.L * 0.45);
      if (e.ly || n.ly) R = Mmin(LY.bend(e, n, ag), e.L * .45, n.L * .45);
      // The intersection of two outside lanes can be well before the road node.
      // Keep both tangent handles forward, with room for the tail, and turn only
      // after the front bumper has crossed the line. Respect both short links.
      // 곧게 이어지며 옆으로 옮겨 가는 합류(join)는 속도에 맞춰 길게 옮긴다: 예전에는 시속 45 km에서도 18 m 안에서 3 m를 옮겨 횡가속이 16 m/s²였다(잠실 17824).
      // A shared map node can put the first tangent across several lanes.
      // Start the blend before the diverging ribbons, also for slow coaches.
      if (routed) R = Mmax(R, Mmin(20, e.L * .45, n.L * .45));
      else if (join && !deck && dot >= .97) R = Mmax(R, Mmin(m[1] * 1.6, e.L * .45, n.L * .45));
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
      // The way back need not be this road's own reverse: the two halves of a divided road end at one node and go on to different
      // ones (29 road ends in Seoul, 연세로 north of the Sinchon rotary among them). With no curve there a car was set 12 m to the
      // side and turned 161 degrees in one frame. The same U, as wide as the two lane ends lie apart.
      const back = dot < -.9 && !e.ring && !n.ring && !deck && !ag.pursuit;
      if (back) {
        let wide = laneOffset(e, ag.lane, ag.wid, e.L) + laneOffset(n, pickLane(ag, n, 1), ag.wid, 0);
        if (n.v !== e.u) { laneP(ag, e, e.L, ag.lane); const ex = _lp[6], ez = _lp[7]; laneP(ag, n, 0, pickLane(ag, n, 1)); wide = Mhypot(_lp[6] - ex, _lp[7] - ez); }
        const h = Mmax(3.6, wide * .667);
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
        // A late reroute shortens only the approach. Preserve the exit lane,
        // handle bounds and normal braking distance learned by following cars.
        const entry = sameEdge && e.ly && !deck ? alleyTurnEntry(_lp, m, e.L - m[0], R, dt) : R;
        if (entry === R) laneP(ag, e, e.L - R, ag.lane, deck || e.ly || ag.ru || e.ring || ag.shiftE || ag.pk === e || merging || e.fitted || e.afterFit || e.taperEnd || e.forkEnd || Mabs(lo - lt) > .1 ? lo : undefined); /* 옆으로 옮기던 중이면 지금 자리에서 시작(곡선 첫 프레임에 옆으로 건너뛰지 않게) */
        // A bend within R metres puts the endpoint on a different
        // tangent from the graph node. Use the sampled lane tangent.
        // The same where this road itself bends in its last R metres (sharp corners of a regional lane): the car is not yet on the
        // road's last piece, and a curve that started along that piece turned the body 50 degrees in the frame it began.
        const sb = entry < R || bend || e.fitted || e.kr === 1 && _lp[2] * e.dx1 + _lp[3] * e.dz1 < .995, ax = _lp[6], az = _lp[7], tx = sb ? _lp[2] : e.dx1, tz = sb ? _lp[3] : e.dz1;
        if (near && (deck || n.afterFit)) curbOf(n);
        // A short restored link limits the run-in. Where the kerb lane
        // ends, give the bus a body length on the far side for the tail
        // to clear, keeping the next junction's half of the road free.
        const exit = join && !deck && dot >= .97 && ag.isBus && R < ag.len && e.fitted && ag.lane >= laneCount(n)
          ? Mmax(R, Mmin(ag.len, n.L * .45)) : R;
        laneP(ag, n, exit, pickLane(ag, n, 1));
        const nb = bend || n.fitted || n.kr === 1 && _lp[2] * n.dx0 + _lp[3] * n.dz0 < .995, qx = _lp[6], qz = _lp[7], dx = nb ? _lp[2] : n.dx0, dz = nb ? _lp[3] : n.dz0, det = tx * dz - tz * dx;
        // 두 접선의 교점이 나갈 점보다 앞에 있으면(나갈 점에 뒤로 들어가는 곡선) 교점 대신 두 점의 가운데를 쓴다:
        // 곡선 끝에서 차가 뒤를 보다가 한 프레임에 170도 돌아섰다.
        const u = Mabs(det) > 0.05 ? ((qx - ax) * dz - (qz - az) * dx) / det : -1, ok = !join && u > 0 && u < 3 * R &&
          (qx - ax - tx * u) * dx + (qz - az - tz * u) * dz > 0 &&
          (!corner || (tx*(qz-az)-tz*(qx-ax))/det>0);
        ag.cv = [ax, az, ok ? ax + tx * u : (ax + qx) / 2, ok ? az + tz * u : (az + qz) / 2, qx, qz, entry, 0];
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
        if (exit > entry) ag.cv[13] = exit; // otherwise both sides use cv[6]
        if (!deck) recordTurn(ag, e, n, R);
      }
    }
    const cv = ag.cv;
    if (cv) {
      const exit = cv[13] || cv[6], span = cv[6] + exit + (cv[14] || 0);
      let t = (cv[7] ? cv[6] + m[0] : m[0] - e.L + cv[6]) / span;
      if (t < 0 || t >= 1) ag.cv = null;
      else {
        if (cv.distances) t = RX.ringTime(cv.distances, span, t);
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
        ag.lo = cv[7] && e.fitted ? laneOffset(e, ag.lane, ag.wid, exit) : lt; ag.lv = 0;
        // 급회전 도중 출구 청크가 로드되면 처음 잡은 차로 끝과 실제 연석이
        // 달라질 수 있다. 출구 쪽 절반에서 위치와 접선을 함께 보간한다.
        if (cv[7] && !cv[14]) { /* 짧은 곡선도 맞춘다: 출구 차로 폭이 변하는 곳에서 곡선 끝에 0.4 m 옆으로 튀었다(홍대입구) */
          laneP(ag, e, exit, ag.lane);
          const dx = _lp[6] - cv[4], dz = _lp[7] - cv[5], u = m[0] / exit;
          const f = u * u * (3 - 2 * u), df = 3 * u * (1 - u) * span / exit;
          x += dx * f; z += dz * f;
          const vx = gx + df * dx, vz = gz + df * dz, len = Mhypot(vx, vz) || 1;
          tx = vx / len; tz = vz / len;
        }
      }
    }
    // On tight alley bends a change in the sampled road normal can
    // move an offset lane sideways faster than the car can steer. Allow
    // the longitudinal step plus the existing 3 m/s lane correction.
    // Spawn and teleport poses use dt = 0 and must land immediately.
    if (sameEdge && e.ly && !cv && dt > 0) {
      const dx = x - m[4], dz = z - m[6], d2 = dx * dx + dz * dz;
      const reach = (m[1] + 3) * dt;
      if (d2 > reach * reach && d2 < 16) {
        const scale = reach / Msqrt(d2);
        x = m[4] + dx * scale;
        z = m[6] + dz * scale;
      }
    }
    m[4] = x; m[6] = z;
    // 꺾이는 점에서 차체 방향이 한 번에 돌지 않게 속도에 비례해 따라 돈다(유턴,재배치는 즉시).
    m[7] = tx; m[8] = tz;
    // 차로를 옮길 때는 옆으로 미끄러지지 않고 옮기는 쪽으로 차체를 튼다.
    const lv = dt && !cv && lo0 === lo0 ? Mmax(-2, Mmin(2, (ag.lo - lo0) / dt)) : 0, yw = Matan2(tx, tz) - Matan2(lv, Mmax(3, m[1])), dy = Matan2(Msin(yw - m[9]), Mcos(yw - m[9]));
    // The circular spline already limits angular speed. A second long
    // delay swings the rear axle over the island even on a clean line.
    const response = (cv?.distances || e.circle ? 6 : 2.5) + m[1] * .5;
    m[9] = dt && Mabs(dy) < 2 ? m[9] + dy * Mmin(1, dt * response) : yw;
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
    // Two-wheelers lean into the bend by atan(lateral acceleration / g), at most 34 degrees.
    if (dt) {
      let w = m[9] - ag.py; w -= Mround(w / 6.2832) * 6.2832;
      const nr = near && !ag._fd, ax = nr && ag.pv === ag.pv ? (m[1] - ag.pv) / dt : 0, k = Mmin(1, dt * 6);
      w = nr && w === w ? m[1] * w / dt : 0; ag.pv = m[1]; ag.py = m[9];
      ag.sa += (Mmax(-0.5, Mmin(0.5, w * (ag.im.wB || 2.7) / Mmax(4, m[1] * m[1]))) - ag.sa) * k;
      if (ag.im.riderSlots) {
        ag.bp += (Mmax(-0.03, Mmin(0.03, -ax * 0.005)) - ag.bp) * k; ag.br += (-Mmax(-0.6, Mmin(0.6, Matan2(w, 9.81))) - ag.br) * k;
        if (Mabs(ag.bp) < 1e-4) ag.bp = 0; if (Mabs(ag.br) < 1e-4) ag.br = 0;
      } else if (nr && dt < 0.15) springBody(ag, ax, w, dt); else ag.bp = ag.br = ag.bq = ag.bs = 0;
    }
    writeInstanceMatrix(ag);
    if (dt && !m[1] && !ag.cv && Mabs(lt - ag.lo) < 1e-4 && Mabs(dy) < 1e-4 && y === surface) { ag._pz = m[0]; ag._pE = e; ag._pL = ag.lane; ag._pH = ag.hl; ag._pN = ag.nx; ag._pC = e.crA; ag._pK = streamer?.committedCount; }
  }

  // 한 충돌에서 경적과 신고는 한 번만 처리한다.
  let ramCd = 0, settle = false, pursueY = 0;
  // 수배 추격(쫓는 길, 재합류, 돌아서기, 차단선, 헬기)은 번들 밖 traffic-ext/pursuit.js, 처음 수배될 때 받는다
  let PU = null, puP = null, pSpeed = 23, ramK = 0;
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
        for (const car of parked) impacts?.forget(car);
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
    // 20차: 주차 자리 모으기(길가 타일, 아파트 칸, 학교 버스, 휴게소와 역 배우, 훔친 자리)는 번들 밖 traffic-ext/parked-spots.js
    if (!PS) { psP ||= trafficExt('parked-spots.js').then(m => { PS = m; pkX = NaN; }, () => { psP = null; }); return; }
    const AS = krN ? scene?.userData?.aptStalls : null; pkAP = 0;
    const [best, an] = PS.parkedSpots({ PK_K, krN, eachNear, edgeBuckets, px, pz, edges, E0, nodes, pkT, pkL, assetUrl, dirty: () => { pkX = NaN; }, eve, hagwonNear, hashSeed, CF, pkClr, pkBed, pkN, unseen, scene, STALL_Q, hr, sOff, pkYM, RST, LG, simTime, parked }); pkAN = an;
    // Parking slots are repacked as tiles arrive. Follow the original bay,
    // never the instance index, when preserving displaced vehicles.
    const displaced = new Map();
    for (const q of parked) if (q.skid || q.condition != null) displaced.set(q.bay, q);
    // spots of parked cars the player stole (public/carjack/carjack.js takeParked: parked.gone, keys at 0.25 m) stay empty for the session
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
        // aSig 24 (both siren phases, never set by a moving car) marks a plain parked car: the veh shader keeps its lamps dark at night
        if (im.sigA[im.pk0 + i] !== (c && !c[6] ? 24 : 0) + 16 / 2048) { im.sigA[im.pk0 + i] = (c && !c[6] ? 24 : 0) + 16 / 2048; im.sigU = 1; }
        if (!c) { setM(im, im.pk0 + i, 0, -9999, 0, 0, 0, _zeroScale); continue; }
        // [BLDG-B] a rest area actor: bound to this slot, posed every frame by restPose
        if (c[6]) {
          const a = c[6];
          a.im = im; a.i = im.pk0 + i;
          a.pk ||= {
            motion: new Float64Array(14), edge: PKE, model: im.name,
            len: j === 11 ? 12.4 : j === 7 ? 8.4 : j === 6 ? 5.1 : j === 4 ? 3.6 : 4.7,
            wid: j === 11 ? 2.5 : j === 7 ? 2.4 : 1.85,
          };
          parked.push(a.pk);
          Object.assign(a.pk, { parked: true, im, slot: a.i, kind: PK_K[j], bay: a });
          displaced.delete(a);
          if (a.pk.skid) placeImpact(a.pk, 0, 0);
          else restPose(a);
          continue;
        }
        // [BLDG-A] V46 depot buses in the city's livery (a third reversed, like the running buses); the generic set before the regional plan
        // [BLDG-B] parked buses are empty: livery pattern + 16 keeps the windows dark at night; school buses + 32 blank the LED sign
        //   (scripts/patches/parked-bus-dark.mjs)
        if (j === 14) { const L = c[5] === 2 ? SCHOOL_LIV : krBL || LIV.generic[i % LIV.generic.length], F = c[5] === 2 ? 48 : 16; packLiv(im, im.pk0 + i, i % 3 || c[5] === 2 ? [L[0], L[1], L[2] + F] : [L[1], L[0], L[2] + F]); im.instanceColor.needsUpdate = true; }
        const [, x, z, yaw, ay] = c, r = ay === undefined ? coll?.roadAt?.(x, z, heightAt(x, z) + 1.5) : 0, y = ay ?? (r > -1e8 ? r : heightAt(x, z)), m = new Float64Array(14);
        m[4] = x; m[5] = y; m[6] = z; m[7] = Msin(yaw); m[8] = Mcos(yaw); m[9] = yaw;
        if (ay !== undefined && j <= 5) pkAP++;
        const bay = j + ':' + x + ':' + z, spec = FleetSpecs[im.vehicleModel];
        const vehicle = displaced.get(bay) || {
          bay, bayKey: Mround(x * 4) + ',' + Mround(z * 4), parked: true, motion: m, edge: PKE, kind: PK_K[j], model: im.name,
          len: j === 11 || j === 14 ? 12.4 : j === 12 || j === 13 ? 9.8 : j === 7 ? 8.4 : j === 8 ? 4.6 : spec?.length || 4.7,
          wid: j === 13 ? 5.2 : j === 11 || j === 12 || j === 14 ? 2.5 : j === 7 || j === 8 ? 2.4 : spec?.width || 1.85,
        };
        vehicle.im = im; vehicle.i = vehicle.slot = im.pk0 + i;
        // Authored lots supply their own level deck. Only draped roadside
        // bays need a fit, once on placement rather than on every render.
        vehicle.draped = ay === undefined;
        displaced.delete(bay);
        parked.push(vehicle);
        placeImpact(vehicle, 0, 0);
      }
      im.instanceMatrix.needsUpdate = true;
    });
    for (const q of displaced.values()) impacts?.forget(q);
    if (krN && RX?.createTaxiRanks) (taxiRk ||= RX.createTaxiRanks()).set(best[9].slice(0, PK_N + PK_A), rkCtx);
    else if (taxiRk) taxiRk.set([]);
  }

  // [BLDG-A] V52 tpFresh: 2 after initSpawn (start, teleport), counted down by each update; while above 0 the update takes off agents
  //   that initSpawn placed before their off state was known (a teleport into a regional night put every car on the road, 2.5 times
  //   the night density, the off ones near the player lingering for a minute)
  // [BLDG-A] V53 vanEve: evening home-delivery weight near Busan and Daegu homes (traffic-ext/freight.js homeAt), 0 elsewhere
  let tpQ = null, respawnBudget = 0, rushH = NaN, cyc = null, cycS = null, cycSP = null, tpFresh = 0, vanEve = 0, vanWas = 0;
  const separateEntries = e => e.ys && e.ow || e.kr && !e.ow && e.w >= 10;
  // 차로가 여럿인 서울 길. 같은 길에서 나란히 들어오는 차는 제 차로 앞차만 본다. 다른 길에서 돌아 들어온 차의 꽁무니는 어느 차로든 막힌 것으로 본다.
  // 예전에는 네 차로 길도 입구에 한 대만 걸리면 모든 차로가 기다려, 초록불에 한 줄로만 들어갔다(강남역).
  // 급각 갈림길은 뺀다: 맞은편 정지선에 선 차의 앞을 스치므로 한 대씩 나간다(왕십리).
  const forks = new Map(), forked = u => { let f = forks.get(u); if (f == null) forks.set(u, f = !!nodes[u]?.[3].some(id => edges[id].forkStart || edges[id].forkOuter)); return f; };
  // 나란히 들어가는 길의 차로 수(아니면 0). 차마다 매 프레임 묻기 때문에 1초쯤 기억한다(정밀도로지도가 붙으면 차로 수가 바뀐다)
  let abN = new Int8Array(4096), abT = new Float64Array(4096), minRear = new Float32Array(4096).fill(1e9); // minRear: 그 길에서 입구에 가장 가까운 꽁무니
  const abreast = e => {
    const i = e.id; if (i < 0 || e.kr || e.ys) return 0;
    if (i >= abT.length) { const N = new Int8Array(i * 2), T = new Float64Array(i * 2); N.set(abN); T.set(abT); abN = N; abT = T; const R = new Float32Array(i * 2).fill(1e9); R.set(minRear); minRear = R; }
    if (abT[i] > simTime && abT[i] < simTime + 2) return abN[i];
    abT[i] = simTime + 1; const n = laneCount(e); return abN[i] = n > 1 && !forked(e.u) ? n : 0;
  };
  const entryKey = (e, lane) => e.id * 8 + (separateEntries(e) || abreast(e) ? lane : 0);
  const entryAhead = (ag, e, dest, reach) => {
    if (minRear[dest.id] >= reach) return; // 입구가 비었다(대부분)
    const lanes = separateEntries(dest), n = lanes ? 0 : abreast(dest), own = entries.get(dest.id * 8 + (lanes || n ? pickLane(ag, dest, 1) : 0));
    let best = own;
    for (let l = 0; l < n; l++) { const q = entries.get(dest.id * 8 + l); if (q && q !== own && q.ref.fe !== e && !(best?.rear <= q.rear)) best = q; }
    return best;
  };
  const sirs = [], entries = new Map(), entryPool = [], circulating = new Set();
  function updTimed(dt, playerPos, playerCarPos, npc) {
    const t0 = performance.now(), r = update(dt, playerPos, playerCarPos, npc);
    trMs += (performance.now() - t0 - trMs) * .05;
    return r;
  }
  // What one update works out for all cars, in the order of update(). update was one function of 380 lines: the engine took over a second
  // to optimize it and threw all of it away whenever one rare branch ran for the first time, so it often ran unoptimized. Keep the parts apart.
  let north = false, lvl = 0, pQuota = 0, sQuota = 0, cu2 = 0, dn = 1, stopped = null, nearestStop = 9, chaseD = Infinity, prevKind, weight;
  // [BLDG-A] V52 regional night mix (traffic-ext/regional.js nightShare): taxis and trucks run in larger shares, private cars in a smaller one.
  //   dnW = share / dn divides the agent's hash in the off test below (hash / w > dn is hash > share; a taxi on a Friday or
  //   Saturday nightlife night compares with dnT, so the two taxi boosts multiply)
  const dnW = k => ((krN || sNight) && RX?.nightShare && dn > 0 ? RX.nightShare(k, dn, !krN) / dn : 1) * (krN && FX?.vanW ? FX.vanW(k, rushH) : 1);
  // Slots of the same kind are adjacent. Share the weight only within this tick.
  // [BLDG-B] place thinning; a car in the band between the place share and the expressway share (hwKv) runs as an expressway-only car
  function xoOff(ag, r, d, full) {
    if (full) { ag.xo = false; return r > d; }
    // A taxi leaving a rank has a local fare until its next spawn.
    const pl = ag.xtra ? exK : plK; // extra cars stay off the expressway: there they fell from 80 to 38 km/h (Gyeongbu at Cheonan)
    ag.xo = !ag.rankFare && !ag.xtra && hwKv > pl && r > d * pl && !ag.isBus && !ag.fz && ag.kind !== 'delivery' && ag.kind !== 'meal' && ag.kind !== 'moto' && ag.kind !== 'post';
    return r > d * (ag.xo ? hwKv : pl);
  }
  function densityWeight(kind) {
    if (kind !== prevKind) {
      prevKind = kind;
      weight = dnW(kind);
    }
    return weight;
  }
  // How full the roads are at this hour: sets dn (share of cars out), returns dnT (of taxis).
  function dayLevel(dt, px, pz, npc, tod0, sH) {
    // 시간대별 교통량: 밤에는 승용차 58%, 낮에는 84%, 출퇴근(아침,노을)에는 전부. 끄는 차는 멀리 있을 때만 사라진다.
    dn = TM.todDens?.[globalThis.__game?.env?.tod] ?? 1;
    // [BLDG-B] Seoul on Saturdays, Sundays and public holidays: the same weekend road curve as the regional cities (RX.RUSH_SHARE_WE,
    //   estimated) over the weekday one at this hour scales the time of day density (quiet weekend mornings, fuller afternoons)
    if (!krN && RX?.weekdayNow) { const wd = RX.weekdayNow(); if (wd === 0 || wd === 6) { const H = sH ?? RX.TOD_HOUR?.[tod0] ?? 12.5; dn *= RX.rushDensity(H, wd) / Mmax(0.05, RX.rushDensity(H)); } }
    // 서울 시각: 조명 시간대 값(todDens: 밤 .58은 20시부터 새벽까지, 아침 1은 6시부터 10시까지 하나)을 게임 시각(__game.hour, 없으면 게임
    //   시계)으로 나눔: 지방과 같은 시간 곡선(RX.rushDensity, 추정)의 그 시간대 대표 시각(TOD_HOUR) 대비 비를 곱하고 1을 넘지 않음. 새벽 3시는
    //   밤 9시보다 훨씬 한산, 아침 6시는 8시보다 한산. 지방처럼 늦은 밤 택시, 화물 몫(nightShare)도 씀
    sNight = false;
    if (!krN && RX?.rushDensity && Number.isFinite(sH) && RX.TOD_HOUR?.[tod0] != null) { dn = Mmin(1, dn * RX.rushDensity(sH) / Mmax(0.05, RX.rushDensity(RX.TOD_HOUR[tod0]))); sNight = true; }
    // 서울 수능일 아침: 10시 출근으로 늦은 출근 흐름 (regional.js suneungH, 추정)
    if (!krN && RX?.suneungDay?.()) { const H = sH ?? RX.TOD_HOUR?.[tod0] ?? 12.5; dn *= RX.rushDensity(H, 3, true) / Mmax(0.05, RX.rushDensity(H, 3, false)); }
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
    const limit = !north && krN && !nbOn && !BS?.on && rushH === rushH && RX?.setDayRoster ? RX.busesOut(busN,rushH,wd,plK**.5) : -1;
    const period = krN && rushH === rushH ? Mfloor(rushH) * 10 + (wd ?? 0) : -1;
    if (BS && !krN && !north) { const r = BS.city(graph, E0, px, pz); if (r) { BF?.expect(krR = r); coachMode(); if (BS.on) for (const a of busFleet()) if (a.active && a.edge && !a.edge.kr) rebindBus(a); } }
    if (BS && !north) BS.tick({ real: st.busReal, hour: rushH === rushH ? rushH : trafficHour(npc), days: RX?.busDays?.(), dt, x: px, z: pz, fleet: busFleet(), rider: ridingAgent, want: BB?.stop, spare: a => canRetire(a, px, pz) });
    if (limit !== dayLimit || krN && period !== bhWas) {
      if (limit >= 0 && limit !== dayLimit) RX.setDayRoster(cityBuses,limit,ridingAgent,a =>
        (a.motion[4]-px)**2 + (a.motion[6]-pz)**2 <= 40000 || !canRetire(a,px,pz));
      dayLimit = limit;
      bhWas = period;
      for (const a of cityBuses) if (a.active && a.edge?.kr && a !== ridingAgent) busLine(a,a.edge);
    }
    // [BLDG-B] Friday and Saturday nights in the regional downtowns: every taxi runs (traffic-ext/nightlife.js via regional.js nightTaxi)
    // 비 오는 날 다니는 택시가 조금 준다 (regional.js taxiWx s, 서울 택시 리포트)
    // 22차 비평: 기기에 맞춘 차 줄임('Fewer cars on the road (50% fewer)')은 소식이 아니라 알림 대신 설정의 그래픽 화질 줄에 조용히 적는다
    // Frames held back while another window is in use, and frames without a picture behind the big map (st.away, st.covered, src/main.js),
    // say nothing about the device: both shares stay as they are.
    if (!globalThis.__game?.st?.away && !globalThis.__game?.st?.covered) {
      devK = RX?.devTraffic ? (devF ||= RX.devTraffic(m => { const e = document.getElementById('pref-traffic'); if (e) { e.textContent = m; e.hidden = false; } }))(performance.now(), lowSpec, globalThis.__game?.st?.fpsCap) : 1;
      trK = RX?.extraShare ? (trF ||= RX.extraShare())(dt, trMs, devK, lowSpec, devF?.ema) : 0;
    }
    const dnT = north ? dn * .3 : (krN && RX?.nightTaxi ? Mmax(dn, RX.nightTaxi(px, pz, rushH, manifest.origin)) : dn) * (RX?.taxiWx ? RX.taxiWx(wd).s : 1) * (krN && RX?.taxiSido ? RX.taxiSido(px, pz, manifest.origin) : 1);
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
    jamR = jamL > 0.3 && krJR.some(e => !e.dead && Mabs(nodes[e.v][0] - px) < RX.RAMP_NEAR && Mabs(nodes[e.v][1] - pz) < RX.RAMP_NEAR);
    // [BLDG-B] the flight level near an airport (0 elsewhere)
    airL = krAP.length && RX.airportNear?.(px, pz, manifest.origin) ? RX.airLevel(rushH) : 0;
    return dnT;
  }
  function streetServices(dt, px, pz, npc) {
    // [BLDG-B] riverside cyclists in regional cities (traffic-ext/cyclists.js, loaded on first use)
    if (krN && RX?.cyclists) (cyc ||= RX.cyclists({ THREE, scene, heightAt, unseen, lowSpec, graph, origin: manifest.origin, stopRem, inBox, signalPhaseState, flashing })).update(dt, px, pz, rushH, simTime);
    // 서울 자전거: 한강공원 자전거길(OSM 길)과 길 자전거(서울 몫), 지방과 같은 모형과 규칙, 게임 시각 (traffic-ext/cyclists-city.js seoulCyclists)
    if (!krN && !cycSP) cycSP = trafficExt('cyclists-city.js').then(m => { if (!disposed) cycS = m.seoulCyclists({ THREE, scene, heightAt, unseen, lowSpec, graph, origin: manifest.origin }); }, () => {});
    if (cycS) { if (krN) { if (cycS.stats.riding || cycS.stats.city.riding) cycS.update(dt, 1e9, 1e9, 12, simTime); else cycS.rest?.(); } else cycS.update(dt, px, pz, trafficHour(npc), simTime); }
    // [BLDG-A] regional freight zones (traffic-ext/freight.js: container trucks Busan ports to the Gyeongbu, mixers and dumps near sites)
    if (krN && !fxP) fxP = trafficExt('freight.js').then(m => { FX = m.createFreight({ assetUrl, origin: manifest.origin, region: (la, lo) => streamer?.korea?.detectRegion?.(la, lo) }); }, () => {});
    const siteKeys = pkL?.['site-veh'] ?? null;
    FX?.update(px, pz, siteKeys);
    // 서울 도로 공사(지방과 같은 규칙: 공사장 옆 큰길 바깥 차로 막기, 평일 낮, 비 눈 쉼, 겨울 굴착 금지): 공사장 자리는 같은 site-veh 타일
    if (!krN && !fxsP && manifest?.origin) fxsP = trafficExt('freight.js').then(m => { FXs = m.createFreight({ assetUrl, origin: manifest.origin, region: () => null }); }, () => {});
    if (!krN) FXs?.update(px, pz, siteKeys);
    const fxW = krN ? FX : FXs;
    if (fxW && !rwP) rwP = trafficExt('roadworks.js').then(m => { RW = m.createRoadworks({ THREE, scene, assetUrl }); }, () => {});
    const serviceHour = rushH === rushH ? rushH : trafficHour(npc);
    if (RW && fxW) { rwX = px; rwZ = pz; RW.update(dt, px, pz, serviceHour, fxW.sites, rwCtx); }
    if (!srP) srP = trafficExt('school-runs.js').then(m => { SR = m.createSchoolRuns(); srM = m; }, () => {});
    if (SR) { srX = px; srZ = pz; SR.update(dt, simTime, px, pz, serviceHour, srCtx); } /* 서울은 어린이보호구역 학교 */
    // 서울도 같은 쓸기, 제설(눈), 물청소(폭염) 차(서울시 도로 청소 차량 운영, 시각과 몫은 지방과 같은 추정)
    if (!nsP) nsP = trafficExt('night-services.js').then(m => { NS = m.createNightServices({ THREE, scene, paths: ploughPaths.value }); }, () => {});
    if (NS) { nsX = px; nsZ = pz; NS.update(dt, simTime, px, pz, serviceHour, nsCtx); } /* 서울은 rushH가 없어 게임 시각 */
    // [BLDG-B] intercity express coach routes on the expressways (traffic-ext/intercity.js); due starts once a frame
    if (krN && !icP) icP = trafficExt('intercity.js').then(m => { IC = m.createIntercity({ origin: manifest.origin }); if (krN) regionalBuses(); }, () => {});
    icDue = krN && IC ? IC.due(simTime, rushH === rushH ? rushH : globalThis.__game?.hour ?? 12) : null;
    if (krN && !tbP) tbP = trafficExt('terminals.js').then(m => { TB = m.createTerminals(); if (krN) regionalBuses(); }, () => {});
    if (TB) { if (krN) TB.update(simTime, rushH, px, pz, scene); else if (scene?.userData?.tb?.length) scene.userData.tb = []; }
    // [BLDG-A] regional emergency runs (traffic-ext/emergency.js): a fire station or emergency hospital near the player sends one of the
    // ambulance or fire engine agents out with lights now and then
    if (krN && !emP) emP = trafficExt('emergency.js').then(m => { EM = m.createEmergency({ assetUrl }); }, () => {});
    // 서울도 같은 출동 규칙(거점은 서울 소방서, 119안전센터: emergency.js seoulBases)
    if (!krN && !emsP && manifest?.origin) emsP = trafficExt('emergency.js').then(m => { EMs = m.createEmergency({ assetUrl, bases: Promise.resolve().then(() => fetch(assetUrl('data/seoul-bases.json'))).then(r => (r.ok ? r.json() : null)).then(j => m.seoulBases(j, manifest.origin)) }); }, () => {});
    const emW = north ? null : krN ? EM : EMs, emR = emW?.due(simTime, px, pz);
    if (emR) emW.done(emR, launchEmg(emR, px, pz));
  }
  function setOff(ag, px, pz, dnT, sBus) {
    // extra slots out of service count as unused slots (c0), so school runs, taxi ranks and other pickers pass them by
    //   (in the regions the place decides as well, exK: all of them in a city, none in the countryside)
    if (ag.xtra) ag.c0 = north || !exK || ag.xtra > (AH ? Mmin(trK, AH.fill) : trK);
    ag.off = north ? ag.c0 || ag.hw || ag.isBus || ag.ic || ag.fz || ag.emg || ag.police && !ag.pursuit ||
      (!ag.pursuit && ag.densityRoll > (ag.kind === 'taxi' ? dnT : dn) * devK)
      : ag.c0 ||
        ag.rsv && !ag.pursuit && !ag.home ||
        sBus < 1 && ag.isBus && !krN && ag !== ridingAgent && ag.serviceRoll >= sBus ||
        ag.fz && ag.fz !== 'sweep' && !FX?.on(ag.fz, px, pz, rushH, ag.slot) ||
        ag.fz === 'school' && !SR?.on() ||
        ag.kind === 'garbage' && krN > 0 && !NS?.on('garbage') ||
        ag.fz === 'sweep' && !NS?.on('sweep') ||
        // [BLDG-B] terminal-loop coaches: away from any terminal bay in the regional graph only the first one roams the expressway
        //   (Gyeongbu 2015 count: buses 4.7 % of traffic; four free coaches on a few km of expressway made a third of it)
        ag.hw && !ag.ic && krN > 0 && TB && (!TB.on() || !TB.bays.size && ag.kI > 0) ||
        ag.ic && !(krN > 0 && IC?.any()) ||
        ag.isBus && krN > 0 && !krR.length ||
        ag.isBus && nbOn && ag.bi >= RX.NIGHT_BUS_N ||
        ag.isBus && dayLimit >= 0 && ag.dayOff ||
        !ag.isBus && !ag.ic && !ag.police && !ag.emg && !(krN > 0 && ag.kind === 'garbage' || ag.fz === 'sweep' && (krN > 0 || NS?.plowing)) && xoOff(ag, Mmin(0.9999, ag.densityRoll / densityWeight(ag.kind)) % 1, (ag.kind === 'taxi' ? dnT : dn) * devK, ag.hw || ag.fz && ag.fz !== 'rural') ||
        (ag.police && !ag.pursuit || ag.emg && !ag.sr) && ag.serviceRoll > plK * (ag.police ? 0.5 : 0.25);
  }
  // The car has come to the end of e: onto the next road, or (true) placed anew.
  function nextRoad(ag, e, i, px, pz) {
    const m = ag.motion;
    const next = ag.nf === e && ag.nx ? ag.nx : chooseNextEdge(ag, e);
    ag.nf = null;
    if (!next) { if (canRetire(ag, px, pz)) spawnAgent(ag, px, pz, i + Mfloor(simTime * 7)); else m[0] = e.L, m[1] = 0, ag.respawn = 1; return true; }
    // [BLDG-A] a rural motorbike about to leave the village roads (no c4 road goes on) is placed again on one when out of view
    if (ag.fz === 'rural' && next.c < 4 && canRetire(ag, px, pz)) { spawnAgent(ag, px, pz, i + Mfloor(simTime * 7)); return true; }
    // [BLDG-A] a meal-time delivery bike leaving the restaurant streets (next road not within 400 m of a food hub) starts again near one when out of view
    // [BLDG-A] V53 by evening a road near a home cell is a delivery road too (traffic-ext/freight.js mealRoad)
    if (ag.fz === 'meal' && !(FX?.mealRoad ? FX.mealRoad(next.mx, next.mz) : FX?.nearHub(next.mx, next.mz, 400)) && canRetire(ag, px, pz)) { spawnAgent(ag, px, pz, i + Mfloor(simTime * 7)); return true; }
    // [BLDG-A] V42 a downtown tow truck or enforcement car about to leave the downtown streets (a c0/c1 road, or 400 m from a restaurant hub) starts again downtown when out of view
    if (ag.fz === 'down' && !ag.em && (next.c < 2 || !FX?.nearHub(next.mx, next.mz, 400)) && canRetire(ag, px, pz)) { spawnAgent(ag, px, pz, i + Mfloor(simTime * 7)); return true; }
    // [BLDG-A] V51 a container truck about to leave the regional c 0..2 roads of the port corridors starts again in them when out of view
    if (ag.fz === 'port' && !FX?.edgeOk('port', next) && canRetire(ag, px, pz)) { spawnAgent(ag, px, pz, i + Mfloor(simTime * 7)); return true; }
    // A concrete mixer about to leave the streets round its site starts again on them when out of view, like the others above.
    if (ag.fz === 'site' && FX && !FX.edgeOk('site', next) && canRetire(ag, px, pz)) { spawnAgent(ag, px, pz, i + Mfloor(simTime * 7)); return true; }
    // [BLDG-B] an expressway-only car (xo) about to leave the expressway starts again on it when out of view
    if (ag.xo && (next.c || !next.kr) && canRetire(ag, px, pz)) { spawnAgent(ag, px, pz, i + Mfloor(simTime * 7)); return true; }
    if (ag.turn && !ag.pursuit && !ag.sr && next.v !== e.u && laneCount(e) > 1) tlS[0]++, tlS[1] += !laneFits(e, ag.turn, ag.lane, laneCount(e));
    if (ag.hl?.a) ag.hl.s -= e.L;
    if (ag.isBus) ag.servedStop = false;
    ag.rampExit = e.ys && next;
    m[0] = Mmax(0, m[0] - e.L); ag.edge = next; ag.fe = e; const pl = ag.lane; ag.lane = pickLane(ag, next, 1, e); if (next.rw) RW.spawn(ag, next, m[0], pl); ag.pt = ag.turn; ag.rtW = ag.turn = 0; ag.rtH = null;
    const c = ag.cv;
    if (c) {
      // A single steering curve can span a short intermediate arc. Fold it
      // into distance already travelled only on reaching the actual exit.
      if (c[7] && c[14]) { c[6] += c[14]; c[14] = 0; }
      c[7] = 1;
    }
  }
  function lampsAndWheels(ag, m, dt) {
    const hot = ag.sr && !ag.wild || ag.pursuit, sg = ag.hz ? 3 : ag.sig | ag.lamp & 3; // lamp: hazard blinks and headlight flashes of manners.js
    const sv = (sg && simTime * 1.5 % 1 < 0.5 ? sg : 0) + (ag.brk || m[2] > 0 && sg !== 3 ? 4 : 0) + (hot ? (simTime * 3 % 1 < 0.5 ? 8 : 16) : ag.lamp & 8);
    // 소수부 = 바퀴 위상(간 거리 / 바퀴 둘레). 굽은 길에서는 차로를 따라 잰 속도와 차체가 실제로 간 거리가 달라(회전에서 30%까지) 자리 변화로 잰다.
    let gone = Mhypot(m[4] - ag.wx, m[6] - ag.wz); if (!(gone < Mmax(m[1] * 2, 30) * dt + .02)) gone = m[1] * dt; // 처음이거나 다시 배치된 차
    ag.wx = m[4]; ag.wz = m[6];
    if (m[1] > 0) ag.wp = ((ag.wp || 0) + gone / (6.283 * (ag.im.hi?.[1].wR || ag.im.wR))) % 1;
    // 소수부: 바퀴 회전(64단계) + 앞바퀴 조향(32단계, 0.5rad까지).
    const sw = sv + (Mfloor((ag.wp || 0) * 64) + (Mround(ag.sa * 30) + 16) / 32) / 64;
    if (ag.im.sigA[ag.slot] !== sw) ag.im.sigA[ag.slot] = sw, ag.im.sigU = 1;
  }
  // An ordinary car between two full steps only rolls on: no service, retirement or driving checks (carTurn makes them at its next step).
  const coast = (ag, dt) => {
    const m = ag.motion;
    ag.honkCd -= dt; ag._hs += dt; m[3] = Mmax(0, m[3] - dt);
    glide(ag, dt); lampsAndWheels(ag, m, dt);
  };
  const plain = ag => !ag.isBus && !ag.hw && !ag.emg && !ag.police && !ag.em && !ag.hl && !ag.fz && !ag.ic && !ag.way && !ag.yard && !ag.fr && !ag.run && !ag.home && !ag.sch;
  function carTurn(ag, i, dt, px, py, pz, dnT, sBus, woke = false) {
    const m = ag.motion, d2 = (m[4] - px) ** 2 + (m[6] - pz) ** 2;
    const edge = ag.active ? ag.edge : null;
    if (ag.em && !ag.active) return; // 부름을 받고 아직 먼 데 있는 차 (dispatch.js run.away)
    ag.honkCd -= dt;
    const wasPursuit = ag.pursuit;
    ag.pursuit = ag.police && !ag.em && lvl > 0 && ag.ci >= 0 && ag.ci < (ag.kind === 'swat' ? sQuota : pQuota);
    const far = ag.isBus || ag.hw ? 490000 : ag.pursuit || ag.run || ag.home ? 810000 : !north && !krN ? FAR_SEOUL : FAR_KR;
    // Only visual traffic in KP. No KR fleet, service timetables or district densities.
    setOff(ag, px, pz, dnT, sBus);
    // [BLDG-B] intercity coaches: not thinned by the traffic level (!ag.ic above: the timetable sets them; gpu-a shots-1213-j 1 by Daejeon,
    // slot 5 was off by the level hash all day). One that turns back (heading against its heading when it came in: a U-turn where the
    // loaded graph ends; by Daejeon one coach went to and fro on an 845 m edge for 7 min and held its slot) is retired out of view
    if (ag.ic && ag.active && !ag.respawn && m[1] > 3) {
      if (ag.icN !== ag.spawnN) { ag.icN = ag.spawnN; ag.icHx = m[7]; ag.icHz = m[8]; } else if (m[7] * ag.icHx + m[8] * ag.icHz < -0.5) ag.respawn = 1;
    }
    if (ag.em || ag.yard) ag.off = false;
    if (ag.off && !ag.active) { if (hideN > 1 && i < 2048 && !ag.police && !ag.emg) nap[i] = 8, napT[i] = 0; return; } // an unused slot looks again after a moment
    // [BLDG-A] V36: a night bus still on a day line moves onto a night line when out of sight (respawn: night-line spawn edge, route pick)
    // an off bus near the player goes too (off agents otherwise leave only beyond 200 m)
    if (nbOn && ag.isBus && ag.active && ag.edge?.kr && (ag.off || !krNR.has(ag.krt)) && !ag.respawn) ag.respawn = 1;
    // [BLDG-B] a regional bus out of service (the evening timetable thins the fleet) 200 m or more away (the off distance above) goes
    //   back even in view: off buses left only out of view, and one standing in an evening queue on a Dunsan arterial 247 to 261 m away
    //   stayed in service at 21:30
    if (ag.isBus && ag.off && ag.active && ag.edge?.kr && !ag.respawn && d2 > 40000) ag.respawn = 2;
    // [BLDG-B] rush hour queues: with the player near a congestion zone, a car 150 m away off the zone's core approaches is sent back
    // (when out of view) about once a JAM_RECYCLE s at full level, and starts in a queue (pickSpawnEdge, regional.js)
    // Extra city traffic already starts on a red approach or feeds it by road. Recycling a moving
    // extra into a full queue could remove it on its first turn and keep it looking for space there.
    if ((jamP || jamA || jamR) && !(jamP && ag.xtra) && ag.active && !ag.respawn && !ag.isBus && !ag.hw && !ag.police && !ag.emg && !ag.fz && (!ag.edge?.jc || !ag.edge?.jb && !ag.run && !ag.home && !ag.hl && !ag.sr && ag.bx>=0 &&
        m[1]>2 && (m[4]-px)*m[7]+(m[6]-pz)*m[8]>0 && ag.edge.L - m[0] > stopRem(ag.edge)+ag.len) && !ag.edge?.ju && !ag.edge?.ja && !ag.edge?.jr && d2 > 22500 && simTime > (ag.jrT || 0) && (ag.bx < 0 || ag.edge?.el !== ag.bx && ag.motion[0] > (lights[ag.bx]?.[7]||0) + ag.len)) {
      ag.jrT = simTime + RX.JAM_RECYCLE * 0.5; if (jamP && canRetire(ag,px,pz) || hashSeed(ag.slot, Mfloor(simTime)) < jamL * 0.5) ag.respawn = ag.jrF = 1;
    }
    // 3은 운전 가능한 차로 즉시 교체된 원본 인스턴스다.
    // A routine off-camera request must not mask an existing deadlock.
    const retire = !ag.way && (ag.blockRecycle > 1 ? ag.blockRecycle : ag.respawn || ag.blockRecycle); // way: 정류장에서 기다리는 플레이어에게 가는 버스
    // 심야 운행이 끝난 차가 다른 차량에 막혀 신호 한 주기 넘게 멈췄으면
    // 150 m 안쪽에서도 회수한다. 30 m 이내와 화면 안(inShot)은 보호한다.
    const nightOff = ag.off && ag.edge?.kr && dn < .3 &&
      (d2 > 22500 || d2 > 900 && ag._who === 0 && ag.blockT > CYCLE_DIAG);
    if (!ag.active || !ag.edge || tpFresh && ag.off || ag.respawn === 3 || d2 > 810000 ||
        (d2 > far || nightOff || retire > 1 || (ag.off && (d2 > 40000 || ag.isBus && ag.edge?.kr) || retire) && unseen(m[4], m[6], px, pz) || ahOn && AH.gone(d2) && !ag.isBus && !ag.hw ||
         ag.pursuit && !wasPursuit && d2 > 360000 || ag.pursuit && !ag.rb && d2 > cu2 && ag.cuT < simTime && unseen(m[4], m[6], px, pz)) && (!inShot(ag) || ahOn && AH.gone(d2) && !ag.isBus && !ag.hw && !ag.pursuit && !ag.sr)) {
      if (ag !== ridingAgent) {
        // [BLDG-B] an agent whose spawn found no edge (e.g. a regional express coach far from any expressway) waits 1 s before the next
        // try, in the regional cities twice as long after each failure (16 s at most: full streets), afresh once the player is 150 m on: it retried every frame, each try a spawn edge search, and used up the frame's respawn budget (perf guard 1212)
        if (!ag.active && ag.spT > simTime) return;
        if (respawnBudget-- > 0) { nearSp = ag.spawnN > 0 ? 1 : 0; if (ag.pursuit && PU) PU.spawn(ag, px, pz, i + 1 + Mfloor(simTime)); else spawnAgent(ag, px, pz, i + 1 + Mfloor(simTime), ag.pursuit ? PURSUIT_R : undefined); nearSp = 0; if (ag.active) ag.spF = 0; else ag.spT = simTime + (ag.fz ? 6 : krN ? Mmin(16, 1 << ag.spF++) : 1); }
        else if (ag.active) { dropHail(ag); ag.active = false; ag.edge = null; writeInstanceMatrix(ag); }
        return;
      }
    }
    if (!ag.active || !ag.edge) return;
    if (ag.skid || ag.condition === 0) return;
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
    else if (ag.yard) DP.yard(ag, m, dt); // 소방서 앞마당을 드나드는 차
    else if (ag.fr && PU) PU.drive(ag, m, dt);
    else {
      const n = ag.pursuit || ag.sr || ag === ridingAgent ? 1 : stood[i] > 1 && !ag.isBus && !ag.hl ? restN : d2 > 900 && hidden(ag) ? (d2 > 62500 ? lostN : d2 > 8100 ? farN : hideN) : d2 > 22500 ? farN : d2 > 8100 ? hideN : nearN;
      ag._hs += dt;
      const go = woke || n < 2 || (stepN + i) % n === 0;
      const drawn = go && m[4] === ag._gx && m[6] === ag._gz && m[9] === ag._gw, qx = m[4], qy = m[5], qz = m[6], qw = m[9];
      if (drawn) { m[4] = ag._sx; m[5] = ag._sy; m[6] = ag._sz; m[9] = ag._sw; }
      if (!go) glide(ag, dt);
      else {
        const sdt = ag._hs, e = LY ? LY.step(ag, edge) : edge; ag._hs = 0; ag._sx = m[4]; ag._sy = m[5]; ag._sz = m[6]; ag._sw = m[9];
        advanceAgentSpeed(ag, e, sdt);
        if (m[0] >= e.L && nextRoad(ag, e, i, px, pz)) return;
        stood[i] = m[1] === 0 ? stood[i] + sdt : 0;
        ag._fd = d2 > 62500; updateAgentPose(ag, d2 < 810000, sdt);
        const rx = ag._rx, ry = ag._ry, rz = ag._rz, rw = ag._rw;
        if (nearN > 1 || hideN > 1) glideFrom(ag, sdt);
        ag._sx = m[4]; ag._sy = m[5]; ag._sz = m[6]; ag._sw = m[9]; ag._gx = NaN;
        const own = n > 1 && i < 2048 && !ag.respawn && plain(ag);
        if (own && n > 2 && (stood[i] > 1 && !ag.sig && !(ag.lamp & 3) || d2 > 14400 && nearN < hideN && hidden(ag))) { nap[i] = n - 1; napT[i] = 0; ag._sy = m[5]; }
        else if (drawn && n > 1) easeIn(ag, qx + rx * dt - m[4], qy + ry * dt - m[5], qz + rz * dt - m[6], qw + rw * dt - m[9], sdt, dt, n);
        if (own && !nap[i] && ag !== ridingAgent) roll[i] = n - 1;
      }
    }
    if (ag.isBus && ag.bi >= 0) displays.update(ag.bi, shNo(ag), shName(ag));
    if (ag.pursuit && ag.active && !ag.off && Mabs(m[5] - py) < 2.4) {
      const d = Mhypot(m[4] - px, m[6] - pz);
      chaseD = Mmin(chaseD, d);
      if (settle && !PU?.calm && !(ag.kind === 'swat' && st?.mode === 'drive') && m[1] < (PU?.pinned ? 5 : .6) && m[2] <= 0 && d < 9 && (d < nearestStop || ag === wanted.patrol) &&
          (!stopped || stopped !== wanted.patrol) && clearApproach(m)) {
        stopped = ag; nearestStop = d;
      }
    }
    lampsAndWheels(ag, m, dt);
    if (PU && ag.police && (ag.rb || ag.pursuit)) PU.turn(ag, m, px, pz, d2);
    if (ag === ridingAgent && st) { st.vy = 0; st.onGround = true; if (busTrip.cabin) busTrip.cabin(dt); else { st.pos.set(m[4], m[5] + 1.1, m[6]); st.yaw = m[9]; } }
  }
  function update(dt, playerPos, playerCarPos, npc) {
    if (playerPos) seoulStops.approach(playerPos);
    triedCurbs.clear(); // Retry missing chunks or cold collision grids on the next update.
    curbBudget = 40;
    uNight.value = todN(); uVSnow.value = vSnowOf();
    if (playerPos) setFarLod((st?.mode === 'fly' || st?.seat?.air) && playerPos.y - heightAt(playerPos.x, playerPos.z) > 60, playerPos.x, playerPos.z);
    // Flying past does not stop the city: at any speed the cars drive on. Only what is laid out around the player (signal heads,
    //   parked cars) waits above 216 km/h, where it would be built again several times a second. The road graph outside Seoul moves in long steps.
    const fly = st?.mode === 'fly', air2 = (fly ? st.flyVel : st?.seat?.air && st.seat.vel)?.lengthSq?.() || 0, hold = air2 > 3600;
    if (!edges.length || !playerPos || fly && air2 > 784) wanted.interrupt();
    if (!edges.length || !playerPos) { clearObstacles(); return playerPos && syncHi(playerPos.x, playerPos.z); }
    simTime += dt; SP?.update(simTime); ramCd -= dt; if (npc) npc.pedGo = pedGo; if (tpFresh) tpFresh--;
    detail?.frame(npc,dt,sampleEdgeAt,ownOff);
    const px = playerPos.x, py = playerPos.y, pz = playerPos.z;
    // a sliced teleport builds the new graph on the third frame after landing (not inside the teleport task, and not on the first
    // frame, which compiles shaders and wakes the crowd), then spawns in slices
    if (tpQ && tpQ.f-- <= 0) { const q = tpQ; tpQ = null; spSlice = 1; refreshRegional(q.x, q.z, npc); initSpawn(q.x, q.z); spSlice = 0; if (spQ) spawnSlice(); }
    else if (spQ) spawnSlice();
    north = inNorth(px, pz);
    pursueX = px; pursueZ = pz;
    refreshViaducts(px, pz);
    const tod0 = globalThis.__game?.env?.tod, sH = globalThis.__game?.hour ?? globalThis.__game?.clockH?.();
    const cc = lightTag();
    if ((lightRefreshT += dt) >= 0.25 || uNight.value !== lastLightNight) {
      if (lightRefreshT >= 0.25) lightRefreshT = 0;
      setNightFlash(RX?.flashOn?.(sH));
      const fk = nightFlash && `${perfN.graph},${edges.length},${lights.length},${realSignalsLoaded}`; // 길이나 신호가 바뀌면 교차로를 다시 고름
      if (fk && flT !== fk) { flT = fk; RX.flashLights(edges, lights); }
      // [BLDG-B] the regional graph checks chunk commits itself (its own cheap guard): a real-signal tile landing near Seoul calls
      // refreshNearbyLights, which took the commit tag, so the chunks committed meanwhile never built a regional graph
      // (Gwangmyeong station 2026-12-13: no regional edges, 0 cars)
      const g0 = perfN.graph;
      // Held for the whole flight, the graph stayed behind and the streets outside Seoul had no cars at all under a fast suit.
      // Low enough to see them, it moves along once per 500 m.
      if (!hold || !(Mhypot(px - krX, pz - krZ) <= 500) && py - heightAt(px, pz) < 400) refreshRegional(px, pz, npc);
      if (perfN.graph !== g0 || !hold && (!(Mhypot(px - lastLightPx, pz - lastLightPz) <= 100) || cc !== lastLightCommit)) {
        lastLightPx = px; lastLightPz = pz; refreshNearbyLights(px, pz); refreshViaducts(px, pz, 1);
      }
      if (krN && ((scene?.userData?.xsV | 0) !== krV || BS && BS.ver !== bsV)) regionalBuses();
      updateLightColors();
    }
    clearObstacles();
    lvl = wanted.level;
    const drive = st?.mode === 'drive' && playerCarPos && !st.car?.raceLock, car = drive ? st.car : null;
    if (!hold) refreshParked(px, pz);
    for (const q of entries.values()) minRear[q.id] = 1e9;
    sirs.length = 0; entries.clear(); circulating.clear();
    MW?.mine(st, sirs, dt);
    for (let i = 0; i < agents.length; i++) {
      const ag = agents[i];
      if (!ag.active || !ag.edge) continue;
      if (ag.sr && !ag.em?.flee || ag.pursuit) sirs.push(ag); // flee: 경찰을 피해 달아나는 차(public/jobs/police.js)
      // 진입 차량은 약 2초 안에 합류점에 닿을 회전 차량에 양보한다.
      if (ag.edge.ring) markCirculating(ag, circulating);
      if (ag.edge.kr) rush.note(ag, simTime, jamP);
      // Snapshot the nearest rear bumper and its speed before any vehicle advances.
      const m = ag.motion, rear = m[0] - ag.len * .5;
      if (rear < 60) { // 입구에서 더 먼 차는 들어오는 차를 막지 않는다
        const key = entryKey(ag.edge, ag.lane);
        let entry = entries.get(key);
        if (!entry) {
          entry = entryPool[entries.size] ??= { rear: 0, speed: 0, ref: null, id: 0 };
          entries.set(key, entry);
          entry.rear = Infinity;
          entry.id = ag.edge.id;
        }
        if (rear < minRear[entry.id]) minRear[entry.id] = rear;
        if (rear < entry.rear) {
          entry.rear = rear;
          entry.ref = ag;
          entry.speed = m[2] > 0 ? 0 : m[1];
        }
      }
      addOb(m[4], m[5], m[6], 0, 0, ag);
    }
    // Walking speed is the difference to the last frame, so that a car sees early who is about to cross its way.
    if (npc) for (const list of [npc.active, npc.crowd, npc.ambOb, npc.outOb]) if (list) addWalkers(list, px, py, pz, simTime, dt, coll);
    for (const q of globalThis.__koopCasualties?.list || []) if (q.who !== 'citizen' && q.who !== 'player') addOb(q.x, q.y, q.z, .8, 1, q); // life/casualties.js
    // [BLDG-B] regional taxi ranks (traffic-ext/regional.js createTaxiRanks), after the citizens are in the grid
    if (taxiRk && krN) { rkPX = px; rkPZ = pz; taxiRk.frame(dt, simTime, rkCtx); }
    // [BLDG-B] regional rest area traffic (traffic-ext/rest-stops.js): cars and coaches in and out of the lots, trucks overnight
    if (krN && !tollLoad) tollLoad = Promise.all([
      trafficExt('toll-plazas.js'),
      fetch(assetUrl('data/korea-highway.json')).then(r => r.ok ? r.json() : null),
      trafficExt('toll-gates/load.js').then(m => m.tollGates(assetUrl('data/toll-gates.bin'))).catch(() => null)
    ]).then(([m, data, gates]) => {
      if (data?.tolls?.length && data.cities?.length) tolls = m.createTollPlazas({ THREE, scene, heightAt, coll, lowSpec }, data, gates);
    }).catch(() => {});
    tolls?.update(krN, px, pz, simTime);
    if (krN && !rstP) rstP = trafficExt('rest-stops.js').then(m => { RST = m.createRestStops(); pkX = NaN; }, () => {});
    if (RST && krN) { const g = globalThis.__game?.hour; rsPX = px; rsPZ = pz; RST.frame(dt, simTime, g ?? (rushH === rushH ? rushH : 12), rsCtx); }
    // [BLDG-A] V56 station and market lot traffic (traffic-ext/lot-gates.js): cars in and out of the lot gates; the movers on the kerb
    //   lane go into the obstacle grid (kind 1, three points along the body) so the traffic behind slows and waits
    if (krN && !lgP) lgP = Promise.all([trafficExt('lot-gates.js'), fetch(assetUrl('data/lot-gates.json')).then(r => (r.ok ? r.json() : null))]).then(([m, d]) => { if (d?.lots?.length) { LG = m.createLotGates(d, { THREE, scene: root, heightAt }); pkX = NaN; } }, () => {});
    if (LG && krN) {
      const g = globalThis.__game?.hour; lgPX = px; lgPZ = pz; LG.frame(dt, simTime, g ?? (rushH === rushH ? rushH : 12), lgCtx);
      for (const a of LG.onRoad()) { const y = a.pk?.motion[5] ?? py, fx = Msin(a.yaw), fz = Mcos(a.yaw); for (const t of [-1.6, 0, 1.6]) addOb(a.x + fx * t, y, a.z + fz * t, 1, 1, a); }
    }
    // [BLDG-A] level crossing warning (props-ext/level-crossings.js via the trains): cars wait short of the track (Road Traffic Act art. 24), no horn, no recycle
    //   an open crossing (RS): every car stops once short of it and looks (art. 24 (1)), then goes on for RS_GO s; lights-on runs do not
    if (krN) { const A = scene?.userData?.trainsApi?.(); for (const p of A?.shut?.() || []) addOb(p[0], p[1], p[2], 4, 1, RL); for (const p of A?.open?.() || []) addOb(p[0], p[1], p[2], 4, 1, RS); }
    DP?.frame(dt, simTime, px, pz, addOb);
    if (krN || north) LY?.clear(); else LY?.frame(dt, px, pz);
    if (!ridingAgent) {
      if (car) addOb(playerCarPos.x, playerCarPos.y, playerCarPos.z, 2.2, 3, null);
      // Seated in a taxi, a patrol car or an ambulance, the player is part of that vehicle and not somebody standing in the road:
      // oncoming drivers squeezed past the "pedestrian" into the vehicle around them.
      else if (st?.mode !== 'fly' && !(st?.seat && agents.some(a => a.active && Mabs(a.motion[5] - py) < 3 && Mabs((px - a.motion[4]) * a.motion[7] + (pz - a.motion[6]) * a.motion[8]) < a.len * .5 && Mabs((px - a.motion[4]) * a.motion[8] - (pz - a.motion[6]) * a.motion[7]) < a.wid * .5))) addOb(px, py, pz, 0.5, 2, null);
    }
    // The car the player drove and got out of still stands in its lane. It stays the obstacle it was with the player aboard (kind 3),
    // so the cars behind wait and then pass it: they drove through it at 30 to 40 km/h. Not the car the game itself puts on the
    // centre line at the start, which nobody has driven: it would hold up its junction from the first frame. A wreck is closed
    // off and towed (traffic-ext/wrecks.js), a boat lies on the water, a towed or sunk car is far below the road.
    if (car) leftCar = car; else if (leftCar && leftCar === st.car && st.mode !== 'drive' && !leftCar.wrecked && !leftCar.boat) addOb(leftCar.pos.x, leftCar.pos.y, leftCar.pos.z, 2.2, 3, null);
    if (car && !apP) apLoad();
    if (APM?.on) { if (car) APM.update(dt); else APM.set(false); } else APM?.idle();
    respawnBudget = hold ? 2 : 6;
    pursueY = py;
    // 수배 단계별 대응(traffic-meta wanted): 쫓는 대수, 추격 속도, 들이받기, 차단선, 헬기
    pQuota = lvl && (lowSpec ? WS.unitsLow : WS.units)[lvl], sQuota = lvl && (lowSpec ? WS.swatLow : WS.swat)?.[lvl] || 0, cu2 = lvl && WS.rejoin[lvl] ** 2;
    pSpeed = WS.speed[lvl] || 23;
    ramK = PU?.ram && car && Mabs(car.speed) > 4;
    if (lvl && !puP) puP = trafficExt('pursuit.js').then(m => { if (!disposed) PU = m.createPursuit([THREE, scene, heightAt, coll, lowSpec, WS, edges, nodes, edgeBuckets, eachNear, segProj, sampleEdgeAt, laneOffset, laneCount, pickLane, spawnAgent, freeAt, unseen, inShot, canRetire, writeInstanceMatrix, updateAgentPose, cops, PURSUIT_R, lifeText, onToast, () => simTime, () => ridingAgent, apX.obs, impactOptions.surface, nearRoads, () => LY]); }, () => {});
    // 지나온 길, 차단선, 헬기. 헬기가 보는 동안은 수배가 줄지 않는다(traffic-ext/police-heli.js)
    const heliSees = PU ? PU.frame(dt, px, py, pz, lvl, car, uNight.value) : false;
    settle = !!lvl && (drive ? Mabs(car.speed) < (PU?.pinned ? 5 : 1.6) && !car.raceMode : st?.mode === 'walk' && st.onGround !== false && !st.seat && !ridingAgent);
    stopped = null; nearestStop = 9; chaseD = Infinity;
    const dnT = dayLevel(dt, px, pz, npc, tod0, sH);
    streetServices(dt, px, pz, npc);
    // 서울 밤 버스: 막차 뒤 1~4시에는 심야버스 몫(약 2%)만 (regional.js seoulBusShare). 게임 시각은 __game.hour, 없으면 게임 시계
    // 일 없이 다니는 순찰차는 절반, 구급차, 소방차는 4분의 1만(예전: 늘 다 다녀 도심 500 m 안 61대 가운데 경찰차 4대, 6.5 %; 실제 순찰차는
    //   도로 위 차의 1 % 아래, 추정. 순찰차는 단속 놀이 때문에 절반 남김). 쫓는 경찰차와 출동 중인 차는 그대로
    // 지방 자리 몫: 길이 적은 시골일수록 차가 적다 (regional.js placeK, 2초마다). 시간표 고속버스와 구역 차(fz)는 빼고, 시골 오토바이는 차와 같이(차 가운데 몫은 그대로)
    if (north || !krN) plK = exK = 1, hwKv = 0; else if (RX?.placeK && (plT -= dt) <= 0) { plT = 2; plK = RX.placeK(edges, px, pz, manifest.origin); hwKv = RX.hwK ? RX.hwK(edges, px, pz) : 0; 
      // fewer extra cars while some stand in a queue that does not move (a side street with no gap into the main road, Bucheon) or find no free road to start on
      let q = 0, w = 0; const on = Mhypot(px - spX, pz - spZ) > 150; if (on) { spX = px; spZ = pz; }
      for (const a of agents) { if (a.active && a.blockT > 40) q++; if (a.xtra && !a.active && !a.off && a.spF > 3) w++; if (on && a.spF) a.spF = a.spT = 0; }
      exS = q > 2 || w > 5 ? Mmax(w > 5 ? .1 : .4, exS - .1) : w > 2 ? exS : Mmin(1, exS + .02);
      exK = RX.extraK ? exS * RX.extraK(plK, RX.popKAt(px, pz, manifest.origin), jamL) : 0; }
    // Full steps run at 25 to 30 a second (the traffic tests' own step is 1/30 s), each car in its own turn; in between it rolls on
    //   (coast, glide). Rarer where nobody can tell: 15 to 20 over 90 m away, or over 30 m away and outside the picture; 10 over
    //   150 m away, or over 90 m and outside; 5 over 250 m and outside. A slow frame steps every car.
    stepN++; if (dt > 0) dtA += (Mmin(.1, dt) - dtA) * .1;
    hideN = Mmax(1, Mfloor(.0665 / dtA)); nearN = air2 > 784 ? hideN : Mmax(1, Mfloor(.0405 / dtA)); // from a fast flight no car is near for long
    // The two rarest and standing cars: not at 30 frames a second or less
    if (hideN > 1) farN = Mfloor(.1005 / dtA), restN = Mfloor(.134 / dtA), lostN = Mfloor(.2005 / dtA); else farN = lostN = hideN, restN = nearN;
    const sBus = !krN && !BS?.on && RX?.seoulBusShare ? RX.seoulBusShare(sH) : 1;
    if (!north) {
      if (!ahP) ahP = trafficExt('ahead.js').then(m => { if (!disposed) AH = m.createAhead({ agents, laneCount, least: .33, pose: sampleEdgeAt, seed: hashSeed, roomy: canRetire, shown: inShot, coverAt, near: (x, z, r, f) => eachNear(edgeBuckets, Mfloor(x / 250), Mfloor(z / 250), id => f(edges[id]), Mceil(r / 250)) }); }, () => {});
      ahOn = !!AH && exK > 0;
      if (ahOn) { AH.frame(dt, px, pz, simTime - viewTime < .5 ? globalThis.__game?.camera : null); const a = AH.recall(); if (a) a.respawn = 1; }
    } else ahOn = false;
    prevKind = undefined;
    if (tpFresh || n0 !== agents.length) nap.fill(0), roll.fill(0), n0 = agents.length;
    for (let i = 0; i < agents.length; i++) {
      const ag = agents[i];
      // While hitched, only the lift advances the car, even on coasting ticks.
      if (ag.towed) {
        roll[i] = nap[i] = napT[i] = 0;
        if (ag.active) lampsAndWheels(ag, ag.motion, dt);
        continue;
      }
      const calm = !ag.respawn && !ag.skid && !ag.pursuit && !ag.em; // taken, hit or called: awake at once
      if (roll[i]) {
        if (calm && ag.active && !(ag.motion[2] > 0) && ag !== ridingAgent && !ag.hl) { roll[i]--; coast(ag, dt); }
        else { roll[i] = 0; carTurn(ag, i, dt, px, py, pz, dnT, sBus); }
      }
      else if (!nap[i]) carTurn(ag, i, dt, px, py, pz, dnT, sBus);
      else if (--nap[i] && calm) napT[i] += dt;
      else { nap[i] = 0; carTurn(ag, i, dt + napT[i], px, py, pz, dnT, sBus, true); }
    }
    impacts?.update(car, dt);
    if (car) { playerPos.x = car.pos.x; playerPos.z = car.pos.z; }
    for (const im of meshList) if (im.sigU) im.sigU = 0, im.geometry.attributes.aSig.needsUpdate = true;
    // [BLDG-B] regional buses at a stop: kerb-side doorways (traffic-ext/regional.js busDoors)
    BB?.frame(dt);
    RX?.busDoors(THREE, scene, agents, simTime, busTrip?.cabinInside ? ridingAgent : null);
    if (wanted.tick(dt, (PU ? PU.sees : chaseD < 180) || heliSees, !car && PU?.foot ? PU.hold : stopped) && car) {
      APM?.set(false);
      car.speed = 0;
    }
    breakables?.update(dt, px, pz);
    for (const im of meshList) im.instanceMatrix.needsUpdate = true;
    syX = px; syZ = pz;
    if (viewStep !== stepN - 1) syncHi(px, pz);
    if (uNight.value > .05 && !beamsP) beamsP = trafficExt('headlamps.js').then(m => { if (!disposed) beams = m.headlamps(THREE, root, lowSpec, uNight, TM.roadLens, InstancedBufferAttribute, { edges, eachNear: (x, z, f, r) => eachNear(edgeBuckets, x, z, f, r), surfY, sampleEdgeAt, laneCount, laneOffset,
      clock: () => simTime, mode: () => nightFlash * 1e6 + lights.length,
      signal: e => { const L = lights[e.el], f = L?.[6] ?? 1; return !L || flashing(L) || inBox(e) ? null : [stopRem(e), f & 2 ? CYCLE_DIAG : CYCLE_STD, throughEnd(L, e.ea), L[4] - (L.s1 || 21) * e.ea]; } }); }, () => {});
    beams?.update(agents, px, pz, dt, dn);
    // 추운 날 배기 김(traffic-ext/exhaust.js, 기온은 게임 시각 기온)
    const xT = globalThis.__game?.weather?.liveData?.tempC;
    if (xT < 6 && !lowSpec && !xhP) xhP = trafficExt('exhaust.js').then(m => { if (!disposed) xh = m.exhaust(THREE, root, lowSpec, uNight); }, () => {});
    xh?.update(dt, agents, px, pz, xT);
    // wheel spray on a wet road (traffic-ext/wheel-spray.js): the road wetness while it rains and while it dries
    const sW = globalThis.__game?.weather, sK = sW && sW.mode !== 'snow' ? Mmax(sW.wet || 0, sW.wetCover || 0) : 0;
    if (sK > .05 && !lowSpec && !spP) spP = trafficExt('wheel-spray.js').then(m => { if (!disposed) sp = m.wheelSpray(THREE, root, lowSpec, uNight); }, () => {});
    sp?.update(dt, agents, px, pz, sK);
    const wq = wheelQ.pop(); if (wq) { wq.hi[1] = wq.hiIM.material = wheelMat(glbVehMat, wq.hi[0], wq.name); warmHidden(wq.hiIM); }
  }

  // 자동 주행(Z): 경로,차로 계획,속도 계획(IDM),조향은 번들 밖 public/traffic-ext/autopilot.js. 여기서는 그래프와 신호,장애물 격자만 빌려 준다.
  // chooseNextEdge용 가짜 차(AG)는 목적지 없이 도로를 따라 돌 때 다음 길을 고른다.
  const AG = { motion: new Float64Array(14), slot: 999, len: 4.6, wid: 1.9 };
  let APM = null, apP = null;
  const roadClosures = createRoadClosureController({ now: () => simTime });
  let APMStatus = null;
  let apEid = -1e6;
  const apHP = { x: 0, y: 0, z: 0 }, apPO = { kind: 0, pk: 1, x: 0, y: 0, z: 0, ref: null };
  const apX = { scene,
    busLanes: data => matchingBusLanes(manifest?.mapRoads, data, manifest?.mapOW, manifest?.mapW),
    THREE, fleetTurn, fleetRoot: () => globalThis.__game?.fleet?.root,
    mkEdge: (c, w, pts) => mkEdge(--apEid, -1, -1, c, w, Float32Array.from(pts)), ways: (x, z, r) => streamer?.roadWaysAround ? streamer.roadWaysAround(x, z, r) : [],
    hit: (x, z, y, r) => (apHP.x = x, apHP.z = z, !!coll?.push?.(apHP, r, y)), road: (x, z) => !coll?.kindAt || coll.kindAt(x, z) === 1,
    st, get edges() { return edges; }, get nodes() { return nodes; }, get lights() { return lights; },
    roadClosures: () => roadClosures, closureNow: () => simTime,
    spec: id => FleetSpecs[id], tb: () => graph.tb, toast: (k, o) => onToast?.(lifeText(k, o)),
    edgesNear: (x, z, f, r) => eachNear(edgeBuckets, Mfloor(x / 250), Mfloor(z / 250), f, r),
    next: e => (AG.motion[5] = st?.car?.pos?.y || 0, chooseNextEdge(AG, e)), turnOf, laneCount, pickLane, sample: sampleEdgeAt, inBox, stopRem,
    laneOff: (e, l, w, s) => {
      e.cr || e.ys || curbOf(e);
      const A = e.crA, raw = e.crRaw;
      if (!raw) return laneOffset(e, l, w, s);
      e.crA = raw; const v = laneOffset(e, l, w, s); e.crA = A; return v;
    },
    sig: (L, ea, ahead = 0) => signalPhaseState(L, simTime + ahead, ea, _sigOut).veh,
    arrow: leftArrow,
    flash: L => L && flashing(L) ? 1 : 0,
    crossClear: (L, ea) => signalPhaseState(L, simTime, 1 - ea, _sigOut).veh === SIGNAL_VEH.RED && !_sigOut.ped && !phaseFlash,
    obs: (x, z, r, f) => {
      visitObstacles(x, z, r, f);
      const bikes = krN ? cyc : cycS, y = st?.car?.pos?.y ?? st?.pos?.y ?? 0;
      bikes?.city?.obs?.(x, y, z, r, f);
      bikes?.inner?.obs?.(x, y, z, r, f);
      // 골목,갓길 주차 차량(장애물 격자에 없다)도 멈춘 차로 본다
      for (const q of parked) { const m = q.motion; if ((m[4] - x) ** 2 + (m[6] - z) ** 2 < r * r) { apPO.x = m[4]; apPO.z = m[6]; apPO.y = m[5]; apPO.ref = q; f(apPO); } }
    },
  };
  // Between two full steps a car keeps the motion of its last one (position and height), so it still moves every frame.
  // The step starts again from where the last step left it, so the driving rules never see the glide.
  function glideFrom(ag, sdt) {
    const m = ag.motion, v = m[1], dx = m[4] - ag._sx, dy = m[5] - ag._sy, dz = m[6] - ag._sz, d = v * sdt;
    if (v > 0 && Mabs(Mhypot(dx, dz) - d) < .04 + d * .1) { ag._rx = dx / sdt; ag._rz = dz / sdt; }
    else { ag._rx = m[7] * v; ag._rz = m[8] * v; } // a correction (kerb clamp, new edge) is not a speed
    ag._ry = v > 0 && Mabs(dy) < .25 * d ? dy / sdt : 0; ag._rw = 0; // the heading is never guessed ahead (a corner of the road line is one short turn): easeIn spreads it
  }
  // The new step is a little off the pose the glide has shown (o). Showing it at once would make the car hop, so the difference goes
  // away over the n frames until the next step, and never faster backwards than the car moves on: a stopping car does not roll back.
  function easeIn(ag, ox, oy, oz, ow, sdt, dt, n) {
    const m = ag.motion, al = ox * m[7] + oz * m[8];
    ow -= Mround(ow / 6.2832) * 6.2832;
    if (Mabs(ox) + Mabs(oz) + Mabs(oy) + Mabs(ow) < .002 || Mhypot(ox, oz) > .6 || Mabs(oy) > .3 || Mabs(ow) > 1.2) return;
    const keep = al > 0 ? al - Mmin(al, m[1] * sdt * .7) : 0, x = (ox - keep * m[7]) / n, z = (oz - keep * m[8]) / n, y = oy / n, w = ow / n;
    m[4] = ag._gx = m[4] + ox - x; m[5] += oy - y; m[6] = ag._gz = m[6] + oz - z; m[9] = ag._gw = m[9] + ow - w;
    ag._rx -= x / dt; ag._ry -= y / dt; ag._rz -= z / dt; ag._rw -= w / dt;
    writeInstanceMatrix(ag);
  }
  function glide(ag, dt) {
    const m = ag.motion;
    if (!(m[4] === ag._gx && m[6] === ag._gz) && !(m[4] === ag._sx && m[6] === ag._sz)) { // placed somewhere else since the last step (new spawn): that is the state now
      ag._sx = m[4]; ag._sy = m[5]; ag._sz = m[6]; ag._sw = m[9]; ag._rx = m[7] * m[1]; ag._rz = m[8] * m[1]; ag._ry = ag._rw = 0;
    }
    if (!(m[1] > 0)) return;
    m[4] = ag._gx = m[4] + ag._rx * dt; m[5] += ag._ry * dt; m[6] = ag._gz = m[6] + ag._rz * dt; m[9] = ag._gw = m[9] + ag._rw * dt;
    writeInstanceMatrix(ag);
  }
  function placeImpact(ag, pitch, roll) {
    const m = ag.motion;
    if (ag.veil) return writeInstanceMatrix(ag); // 몸을 따로 그리는 차
    m[12] = m[13] = NaN;
    if (ag.draped && !ag.skid?.height && !ag.skid?.tip) {
      const plane = parkingPlane(ag, heightAt, coll);
      if (plane) {
        setM(ag.im, ag.slot, m[4], m[5] + plane.lift, m[6], plane.pitch + pitch, m[9], _scale, plane.roll + roll);
        return;
      }
    }
    setM(ag.im, ag.slot, m[4], m[5] + (ag.skid?.tip ? .28*Math.abs(Math.sin(roll)) : 0), m[6], m[10] + pitch, m[9], _scale, roll);
  }
  const impactOptions = {
    specs: FleetSpecs, nearby: apX.obs, ramming: () => ramK,
    street: { THREE, scene, coll, st, poleMesh, lampMesh, signMesh, extraSigns, riderGeo,
      onCyclist: speed => { if (ramCd <= 0) { ramCd = 1.5; wanted.add(speed > 9 ? 2 : 1, lifeText('rPed')); } } },
    place: placeImpact,
    surface: (x, z, y) => surfaceAt ? surfaceAt(x, z, y, 3.2) : heightAt(x, z),
    blocked: (x, z, y, width) => apX.hit(x, z, y + .6, width * .48),
    lanePose(ag, advance) {
      const m = ag.motion, old = m.slice(4, 11);
      m[0] = Mmax(0, Mmin(ag.edge.L, m[0] + advance));
      updateAgentPose(ag, true);
      const target = { x: m[4], z: m[6], tx: m[7], tz: m[8], yaw: m[9], pitch: m[10] };
      m.set(old, 4);
      return target;
    },
    report(ag, closing) {
      if (ramCd > 0) return;
      ramCd = 1.2; honk(4);
      if (ag.police) wanted.add(closing > 8 ? 2 : 1, lifeText('rCop'));
    },
  };
  let impacts, breakables, pendingLayers;
  function setupImpacts(module) {
    if (disposed) return;
    impacts = module.createImpacts(impactOptions);
    breakables = module.createBreakables({ THREE, scene, st, onHit: spd => st?.car?.onHit?.(Math.min(6, spd * 0.3)) });
    if (pendingLayers) setBreakableLayers(pendingLayers);
  }
  function setBreakableLayers(layers) {
    if (!breakables) { pendingLayers = layers; return; }
    pendingLayers = null;
    breakables.setLayers(layers);
  }
  // Standalone traffic scenes can construct a manager without loading a pack.
  if (impactModule) setupImpacts(impactModule);
  const readyImpacts = impacts ? Promise.resolve() : trafficExt('impacts.js').then(setupImpacts);
  const apLoad = () => apP ??= trafficExt('autopilot.js').then(m => { APM = m.createAutopilot(apX); }, () => {});
  let apPending;
  function autopilot(on, gx, gz) {
    apPending = null;
    if (APM) return APM.set(on, gx, gz);
    if (on === false) return false;
    const ticket = apPending = {};
    apLoad().then(() => {
      if (ticket !== apPending) return;
      apPending = null;
      APM?.set(true, gx, gz);
    });
    return true;
  }

  yield;
  if (st?.pos) yield* initSteps(st.pos.x, st.pos.z);
  // Most kinds and levels are not drawn at any one time: every finished shape waits as the small numbers of its file (fleet/packed-shape.js)
  for (const m of [...meshList.flatMap(im => [im.rIM, im.rIM.far, im.rIM.std]), riders, riders?.far]) if (m) { packTraffic(m.geometry); yield; }
  trafficExt('bus-forms.js').then(m => { if (!disposed) BF = m.createBusForms({ THREE, buses: cityBuses, base: 11, makeIM, material: (g, name, far) => wheelMat(trafficMat, g, name, far), geo: f => readPack(assetUrl(`models/bus-forms/${f}.fmb`), false), pack: packTraffic, warm: warmHidden, hull: hullFit, packLiv, route: a => BS?.of(a), livery: () => krBL, spare: a => a !== ridingAgent && !(a.motion[2] > 0) && canRetire(a, syX, syZ) }); }, () => {});
  if (nearFiles()) trafficExt('near-cars.js').then(m => m.nearCars({ files: nearFiles(), read: f => readPack(assetUrl(`models/traffic-near/${f}.fmb`), false), specs: TM.agentSpec, meshList, makeIM, wheelMat: (g, name) => wheelMat(trafficMat, g, name), pack: packTraffic, warm: warmHidden, sun, gone: () => disposed }), () => {});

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
    siren, prepareAutopilot: apLoad, roadClosures,
    // A local map search may borrow an active tile. Search-only reads
    // never enter the simulation's cache or start a parking renderer.
    parkingTile(x, z) {
      const view = pkT.get('parking-std' + x + ',' + z);
      return view || pkL?.['parking-std']?.has(x + '_' + z);
    },
    root, graph, agents, parked, nextEdge: chooseNextEdge, get alleys() { return LY; }, wanted, wantedSpec: WS, get chase() { return PU?.chase; }, update: updTimed, readyImpacts, pedLight, pedGo, pedLamp, get ahead() { return AH; }, get restStops() { return RST; }, get lotGates() { return LG; }, autopilot, get autopiloting() { return !!apPending || !!APM?.on; }, get apm() { return APM; }, get breakables() { return breakables; }, setBreakableLayers, nearestBus, toggleBusRide, readySignals, readySignalGlb, get readyBusStops() { return seoulStops.load(); }, readyRoadNames, readyIntersections,
    onTeleport(pos, sliced) { seoulStops.approach(pos); wanted.interrupt(); ridingAgent = null; lastLightPx = NaN; pkSX = pos.x; pkSZ = pos.z; pkX = NaN; spQ = null; if (sliced) { tpQ = { x: pos.x, z: pos.z, f: 2 }; slicedGame = graph.sliced = 1; krArr = simTime; return; } refreshRegional(pos.x, pos.z); initSpawn(pos.x, pos.z); },
    // 간선 끝 신호의 차량 신호값(SIGNAL_VEH), 신호 없으면 -1, 화살표가 있으면 음수 아닌 값에 +2
    tlS,
    vehOf(e) { const L = lights[e?.el]; return L ? signalPhaseState(L, simTime, e.ea, _sigOut).veh + leftArrow(L, e.ea) * 2 : -1; },
    setSimTime(t) { simTime = Number(t) || 0; uNight.value = todN(); updateLightColors(); return simTime; },
    getSignalState() {
      const heads = [];
      for (let i = 0; i < activeHeadCount; i++) {
        const L = headL[i], ax = headA[i], p4 = i * 4, ph = signalPhaseState(L, simTime, ax, { veh: 1, ped: 0 }), rs = rnHead[i] ? [rnHead[i].ko, rnHead[i].en] : null;
        heads.push({ x: headPose[p4], y: headPose[p4 + 1], z: headPose[p4 + 2], yaw: headPose[p4 + 3], ax, veh: ph.veh, ped: hasWalk(L) ? ph.ped : SIGNAL_PED.BLINK_OFF, flags: L[6], offset: L[4], cx: L[0], cz: L[1], roadKo: rs?.[0] || '', roadEn: rs?.[1] || '', roadNums: rnHead[i]?.nums || null, plate: !headHide[i] });
      }
      return { simTime, totalSignals: lights.length, realSignalsLoaded, activeHeads: activeHeadCount, glbSignalReady, heads, junctions: rnHead.slice(activeHeadCount, activeHeadCount + plateN).map(r => r.ko) };
    },
    get cityBuses() { return busFleet(); }, get coaches() { return coaches; }, get coachLines() { return coachOn ? BS : null; },
    // seq, i, e, s, loop: the regional route order (planRegionalBuses), the bus's place in it, its edge and distance along it, where the route
    // goes on after its last edge (journey/bus-ride-core.js lists the next stops from these; null seq off regional routes)
    get busTrip() { return ridingAgent ? busTrip : null; }, get boarding() { return BB; }, get dispatch() { return DP; }, busDoor: ag => BB ? BB.open(ag) : 0, leaveBus: gate => !!BB?.leave(gate),
    get riding() { const a = ridingAgent, r = a?.edge?.kr || BS?.on ? a?.kro || krR[a?.krt] : null, w = a && BS?.on ? BS.ahead(a) : null; return a ? { lineNo: a.lineNo, lineName: a.lineName, showNo: shNo(a), showName: shName(a), coach: a.kind === 'coach' && a.isBus, seq: r?.seq || (w ? [] : null), calls: r?.real ? r.stop : null, ahead: w, i: a.kri, e: a.edge, s: a.motion[0], loop: r?.loop ?? 0 } : null; },
    get busService() { return BS; }, get roadworks() { return RW; }, get schoolRuns() { return SR; }, get nightServices() { return NS; }, get exhaust() { return xh; }, get spray() { return sp; }, get terminals() { return TB; }, get regional() { return krN > 0; },
    // [BLDG-A] regional freight zones (traffic-ext/freight.js), null until loaded: tests read zone state (meal hubs, rural)
    get freightZones() { return FX; },
    stats() {
      let activeBuses = 0, activeCars = 0, onViaduct = 0;
      for (const a of agents) if (a.active) { a.isBus ? activeBuses++ : activeCars++; if (a.edge?.ys) onViaduct++; }
      return {
        nodes: nodes.length, edges: edges.length, viaductEdges: vEdges.length, onViaduct,
        hanBridgeEdges: edges.filter(e => e.bridge).length, hanMaskedEdges: graph.maskedHanEdges,
        devK, lights: lights.length, realSignalsLoaded, activeHeads: activeHeadCount, activeLights: activeHeadCount >> 1, busStops: busStops.length, realBusStops: seoulStops.count, regionalBus: krB && { routes: krR.length, numbered: krR.filter(r => r.est === 1).length, stops: krB.stops, estStops: krB.est | 0, edges: krB.edges, ms: +krB.ms.toFixed(1), night: krNR ? [...krNR] : [] }, cyclists: cyc?.stats || null, cyclistsSeoul: cycS?.stats || null, rush: krN && !inNorth(krX, krZ) && RX?.rushDensity ? { hour: rushH, density: RX.rushDensity(rushH) } : null, taxiRanks: taxiRk && { ranks: taxiRk.ranks.length, ...taxiRk.stats }, regionalCoach: krCo && { terminals: krCo.terminals, routes: krCo.routes, viaX: krCo.viaX, names: krCo.names }, restStops: RST && { ...RST.stats, lots: RST.lots.size, bound: [...RST.lots.values()].reduce((t, L) => t + L.A.filter(a => a.im).length, 0), shown: [...RST.lots.values()].reduce((t, L) => t + L.A.filter(a => a.im && a.show).length, 0) }, lotGates: LG && { ...LG.stats, bound: [...LG.lots.values()].reduce((t, L) => t + L.A.filter(a => a.im).length, 0), shown: [...LG.lots.values()].reduce((t, L) => t + L.A.filter(a => a.im && a.show).length, 0) }, intercity: IC && { ...IC.stats, here: IC.dirs.filter(d => d.entry).map(d => d.f + '-' + d.t), coaches: agents.filter(a => a.ic && a.active).length },
        aptParking: { candidates: pkAN, placed: pkAP },
        activeBuses, activeCars, riding: !!ridingAgent, emergency: (krN ? EM : EMs)?.stats || null, roadworks: RW?.stats || null, schoolRuns: SR?.stats || null, onRamps: krJR.length, schoolZones: { cells: szG.size, edges: szN }, nightServices: NS?.stats || null, terminals: TB?.stats || null, coachPlan: krCo && { terminals: krCo.terminals, routes: krCo.routes, viaX: krCo.viaX, names: krCo.names, miss: (krCo.miss || []).slice(0, 8) }, perf: { ...perfN }, extra: trK, fill: ahOn ? AH.fill : 1, trafficMs: +trMs.toFixed(2),
      };
    },
    dispose() {
      clearObstacles();
    HD?.dispose();
      disposed = true; BS?.dispose?.(); BB?.dispose(); DP?.dispose(); beams?.dispose(); PU?.dispose(); ridingAgent = null; scene.remove(root); scene.onBeforeRender = sceneBR; siren(); breakables?.dispose(); impacts?.dispose(); cyc?.dispose(); cycS?.dispose(); xh?.dispose(); sp?.dispose(); RW?.dispose(); LG?.dispose?.(); SR?.dispose(); NS?.dispose(); TB?.dispose(scene);
      const ms = [...meshList, poleMesh, lampMesh, signMesh];
      if (lampR) ms.push(lampR);
      if (riders) { riders.far?.dispose(); riders.far?.geometry.dispose(); riders.dispose(); riders.geometry.dispose(); riders.material.dispose(); }
      hulls.dispose();
      for (const o of [...ms, ...new Set([...ms.map(m => m.geometry), ...meshList.flatMap(m => [m.lo?.[0], m.hi?.[0], m.hi?.[1], m.hiIM, m.fi?.hiIM, ...m.fi?.hi || [], m.rIM, m.rIM?.geometry, m.rIM?.material, ...[m.rIM?.far, m.rIM?.std].flatMap(q => [q, q?.geometry, q?.material])]).filter(Boolean)]), poleR, trafficMat, signalPoleMat, lampMat, glbLensMat, signMat, signTex]) o.dispose();
      displays.tex.dispose();
      glbVehMat?.dispose();
    },
  };
}
