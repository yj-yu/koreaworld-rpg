// 서울시 버스 노선·배차 기반 AI 시내버스 + 도로 그래프 기반 AI 차량 및 신호등 연동 (T23)
import * as THREE from '../three-ns.js';
import { parkedGeometry, loadTrafficPack as _loadTrafficPack } from '../fleet/models.js';
export { setFleetSpecs } from '../fleet/specs.js';
import { setTrafficMeta, getTrafficMeta, patchShader, colorPart } from '../props/streetlights.js';
import { key as cellKey } from '../props/streetlight-placement.js';
export { createStreetlights } from '../props/streetlights.js';
export { createBusStops } from '../props/bus-stops.js';
import { inHanBridgeWaterCorridor, bridgeSurfaceAt } from '../han-geo.js';
import { loadGlbGeometries } from '../glb-lite.js';
import { assetUrl, pointInPoly } from '../streamer.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const loadTrafficPack = async url => {
  const [r, m] = await Promise.all([
    _loadTrafficPack(url),
    fetch(assetUrl('data/traffic-meta.json')).then(x => (x.ok ? x.json() : null)).catch(() => null),
  ]);
  if (m) setTrafficMeta(m);
  return r;
};

const { min: Mmin, max: Mmax, abs: Mabs, hypot: Mhypot, floor: Mfloor, round: Mround, ceil: Mceil, sin: Msin, cos: Mcos, atan2: Matan2, sqrt: Msqrt, PI } = Math;
const BRIDGE_LAT_TOL = 1.5;
const fmt = (s, v) => (s || '').replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');

function ptSegD(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz;
  const t = L2 ? Mmax(0, Mmin(1, ((px - ax) * dx + (pz - az) * dz) / L2)) : 0;
  return [Mhypot(px - ax - t * dx, pz - az - t * dz), L2, t];
}

function classifyHanEdge(pts) {
  let crosses = false;
  for (let i = 0; i + 3 < pts.length; i += 2) {
    const ax = pts[i], az = pts[i + 1], bx = pts[i + 2], bz = pts[i + 3];
    const m = Mmax(1, Mceil(Mhypot(bx - ax, bz - az) / 10));
    for (let k = 0; k <= m; k++) {
      const x = ax + (bx - ax) * k / m, z = az + (bz - az) * k / m;
      if (!inHanBridgeWaterCorridor(x, z)) continue;
      crosses = true;
      if (bridgeSurfaceAt(x, z, BRIDGE_LAT_TOL) === null) return 'mask';
    }
  }
  return crosses ? 'bridge' : 'land';
}

let SEOUL_BUS_LINES = { blue: [], green: [] };

const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _pos = new THREE.Vector3();
const _scale = new THREE.Vector3(1, 1, 1), _zeroScale = new THREE.Vector3(0, 0, 0);
const _euler = new THREE.Euler(0, 0, 0, 'YXZ'), _col = new THREE.Color();
const _phases = [0, 0.5, 1].map(r => new THREE.Color(r, 0, 0));

function hashSeed(a, b) {
  let h = Math.imul((a * 73856093) ^ (b * 19349663), 2654435761);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}

function buildSeoulBusGeometry(isGreen) {
  const geo = parkedGeometry('shuttle').clone(), col = geo.attributes.color;
  if (col) {
    _col.setHex(isGreen ? 0x16803d : 0x1d4ed8);
    for (let i = 0; i < col.count; i++) {
      const r = col.getX(i), g = col.getY(i), b = col.getZ(i);
      if (b > r * 2.2 && b > g * 1.45) col.setXYZ(i, _col.r, _col.g, _col.b);
    }
    col.needsUpdate = true;
  }
  geo.computeBoundingSphere();
  return geo;
}

function buildTrafficPoleGeometry() {
  const specs = getTrafficMeta().trafficPoleSpecs || [[0.22, 5.7, 0.22, 0, 2.85, 0, 0x2b313a]];
  const parts = specs.map(([w, h, d, x, y, z, hex]) => { _col.setHex(hex); return colorPart(new THREE.BoxGeometry(w, h, d), x, y, z, [_col.r, _col.g, _col.b]); });
  const geo = mergeGeometries(parts, false);
  parts.forEach(p => p.dispose());
  geo.computeBoundingSphere();
  return geo;
}

export function buildRoadGraph(mapRoads, places, zones) {
  const roads = [];
  for (const r of mapRoads || []) if (r[0] <= 4 && r[0] !== 8 && r.length >= 6) roads.push({ c: r[0], w: r[1], pts: r });

  const cellTouch = new Map();
  const pushMap = (m, k, v) => { let a = m.get(k); if (!a) m.set(k, a = []); a.push(v); };

  for (const r of roads) {
    const P = r.pts, seen = new Set();
    for (let i = 2; i + 1 < P.length; i += 2) {
      const k = cellKey(Mround(P[i] / 4), Mround(P[i + 1] / 4));
      if (!seen.has(k)) { seen.add(k); cellTouch.set(k, (cellTouch.get(k) || 0) + 1); }
    }
  }

  const nodes = [], nodeGrid = new Map();
  const findOrCreateNode = (x, z, cls) => {
    const gx = Mround(x / 5), gz = Mround(z / 5);
    let bestId = -1, bestD2 = 49;
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      const bucket = nodeGrid.get(cellKey(gx + dx, gz + dz));
      if (!bucket) continue;
      for (const id of bucket) {
        const nd = nodes[id], d2 = (nd.x - x) ** 2 + (nd.z - z) ** 2;
        if (d2 < bestD2) { bestD2 = d2; bestId = id; }
      }
    }
    if (bestId >= 0) { if (cls < nodes[bestId].minCls) nodes[bestId].minCls = cls; return bestId; }
    const id = nodes.length;
    nodes.push({ id, x, z, minCls: cls, outEdges: [], inEdges: [], lightId: -1 });
    pushMap(nodeGrid, cellKey(gx, gz), id);
    return id;
  };

  const edges = [];
  let maskedHanEdges = 0;
  const pushDirectedEdge = (u, v, cls, width, arr) => {
    if (u === v || arr.length < 4) return;
    const nPts = arr.length >> 1, pts = new Float32Array(arr), cumLen = new Float32Array(nPts);
    let totalLen = 0;
    for (let i = 1; i < nPts; i++) {
      totalLen += Mhypot(pts[i * 2] - pts[(i - 1) * 2], pts[i * 2 + 1] - pts[(i - 1) * 2 + 1]);
      cumLen[i] = totalLen;
    }
    if (totalLen < 6) return;
    const hanCls = classifyHanEdge(pts);
    if (hanCls === 'mask') { maskedHanEdges++; return; }
    const dx0 = pts[2] - pts[0], dz0 = pts[3] - pts[1], l0 = Mhypot(dx0, dz0) || 1;
    const dx1 = pts[arr.length - 2] - pts[arr.length - 4], dz1 = pts[arr.length - 1] - pts[arr.length - 3], l1 = Mhypot(dx1, dz1) || 1;
    const edge = {
      id: edges.length, u, v, cls, width, pts, cumLen, totalLen,
      dx0: dx0 / l0, dz0: dz0 / l0, dx1: dx1 / l1, dz1: dz1 / l1,
      busOk: cls <= 2, bridge: hanCls === 'bridge', endLight: -1, endAxis: 0, stopS: -1, stopName: '',
    };
    edges.push(edge);
    nodes[u].outEdges.push(edge.id);
    nodes[v].inEdges.push(edge.id);
  };

  for (const r of roads) {
    const P = r.pts;
    let run = [P[2], P[3]], startNode = findOrCreateNode(P[2], P[3], r.c);
    for (let i = 4; i + 1 < P.length; i += 2) {
      const x = P[i], z = P[i + 1];
      run.push(x, z);
      if (i + 2 >= P.length || (cellTouch.get(cellKey(Mround(x / 4), Mround(z / 4))) || 0) >= 2) {
        const endNode = findOrCreateNode(x, z, r.c);
        pushDirectedEdge(startNode, endNode, r.c, r.w, run);
        const rev = [];
        for (let q = run.length - 2; q >= 0; q -= 2) rev.push(run[q], run[q + 1]);
        pushDirectedEdge(endNode, startNode, r.c, r.w, rev);
        startNode = endNode; run = [x, z];
      }
    }
  }

  const zonePolys = (zones || []).filter(z => z.poly?.length >= 6).map(z => {
    const P = z.poly;
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (let i = 0; i < P.length; i += 2) { x0 = Mmin(x0, P[i]); x1 = Mmax(x1, P[i]); z0 = Mmin(z0, P[i + 1]); z1 = Mmax(z1, P[i + 1]); }
    return { P, x0, z0, x1, z1 };
  });
  const inCampusInterior = (x, z) => {
    for (const { P, x0, z0, x1, z1 } of zonePolys) {
      if (x < x0 || x > x1 || z < z0 || z > z1 || !pointInPoly(x, z, P)) continue;
      let minD = Infinity;
      for (let i = 0; i < P.length; i += 2) {
        const j = (i + 2) % P.length, [d] = ptSegD(x, z, P[i], P[i + 1], P[j], P[j + 1]);
        if (d < minD) minD = d;
      }
      if (minD > 30) return true;
    }
    return false;
  };

  const candNodes = [];
  for (const nd of nodes) {
    if (nd.minCls > 2 || nd.outEdges.length < 3 || inCampusInterior(nd.x, nd.z)) continue;
    let minDot = 1, e0 = edges[nd.outEdges[0]];
    for (let i = 1; i < nd.outEdges.length; i++) {
      const ei = edges[nd.outEdges[i]];
      minDot = Mmin(minDot, Mabs(e0.dx0 * ei.dx0 + e0.dz0 * ei.dz0));
    }
    if (minDot < 0.72) candNodes.push(nd);
  }

  const lights = [], usedNode = new Uint8Array(nodes.length), candGrid = new Map();
  for (const nd of candNodes) pushMap(candGrid, cellKey(Mfloor(nd.x / 40), Mfloor(nd.z / 40)), nd);
  for (const nd of candNodes) {
    if (usedNode[nd.id]) continue;
    let sx = nd.x, sz = nd.z, cnt = 1;
    usedNode[nd.id] = 1;
    const cluster = [nd], gx = Mfloor(nd.x / 40), gz = Mfloor(nd.z / 40);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      for (const other of candGrid.get(cellKey(gx + dx, gz + dz)) || []) {
        if (!usedNode[other.id] && (other.x - nd.x) ** 2 + (other.z - nd.z) ** 2 < 1444) {
          usedNode[other.id] = 1; cluster.push(other); sx += other.x; sz += other.z; cnt++;
        }
      }
    }
    const cx = sx / cnt, cz = sz / cnt, eRef = edges[nd.outEdges[0]], axisAngle = Matan2(eRef.dx0, eRef.dz0);
    let maxW = 8;
    for (const cnd of cluster) for (const eid of [...cnd.outEdges, ...cnd.inEdges]) maxW = Mmax(maxW, edges[eid].width);
    const lid = lights.length;
    lights.push({ id: lid, x: cx, z: cz, halfW: maxW * 0.5, axisAngle, axX: Msin(axisAngle), axZ: Mcos(axisAngle), cycle: 28, phaseOffset: hashSeed(Mround(cx), Mround(cz)) * 28, lastState0: -1, heads: [] });
    for (const cnd of cluster) cnd.lightId = lid;
  }

  const poleRoadBuckets = new Map();
  for (let ri = 0; ri < roads.length; ri++) {
    const P = roads[ri].pts;
    for (let i = 2; i + 3 < P.length; i += 2) {
      const gx0 = Mfloor((Mmin(P[i], P[i + 2]) - 24) / 100), gx1 = Mfloor((Mmax(P[i], P[i + 2]) + 24) / 100);
      const gz0 = Mfloor((Mmin(P[i + 1], P[i + 3]) - 24) / 100), gz1 = Mfloor((Mmax(P[i + 1], P[i + 3]) + 24) / 100);
      for (let gx = gx0; gx <= gx1; gx++) for (let gz = gz0; gz <= gz1; gz++) {
        const k = cellKey(gx, gz);
        let arr = poleRoadBuckets.get(k);
        if (!arr) poleRoadBuckets.set(k, arr = []);
        arr.push(ri, i);
      }
    }
  }
  const isSidewalkClear = (px, pz) => {
    const arr = poleRoadBuckets.get(cellKey(Mfloor(px / 100), Mfloor(pz / 100)));
    if (!arr) return true;
    for (let q = 0; q < arr.length; q += 2) {
      const r = roads[arr[q]], idx = arr[q + 1], P = r.pts;
      if (ptSegD(px, pz, P[idx], P[idx + 1], P[idx + 2], P[idx + 3])[0] < r.w * 0.5 + 1.35) return false;
    }
    return true;
  };
  for (const L of lights) {
    const baseAlong = Mmax(10.5, L.halfW + 2.2), baseSide = Mmax(7.2, L.halfW * 0.72 + 2);
    for (let ax = 0; ax < 2; ax++) {
      let placed = null;
      for (const flip of [0, PI]) {
        const ang = L.axisAngle + ax * (PI * 0.5) + flip, fx = Msin(ang), fz = Mcos(ang), rx = -fz, rz = fx;
        for (const da of [0, 3.5, 7, 11.5]) {
          const along = baseAlong + da;
          if (along > 32) break;
          for (const ds of [0, 3.5, 7, 10.5, 14.5]) {
            const side = baseSide + ds;
            if (side > 28) break;
            const mx = L.x + fx * along + rx * side, mz = L.z + fz * along + rz * side;
            if (Mhypot(mx - L.x, mz - L.z) <= 36 && isSidewalkClear(mx, mz)) { placed = { axis: ax, x: mx, z: mz, yaw: Matan2(fx, fz) }; break; }
          }
          if (placed) break;
        }
        if (placed) break;
      }
      if (placed) L.heads.push(placed);
    }
  }

  for (const e of edges) {
    const vNode = nodes[e.v];
    if (vNode.lightId >= 0) {
      const L = lights[vNode.lightId];
      e.endLight = L.id;
      e.endAxis = Mabs(e.dx1 * L.axX + e.dz1 * L.axZ) >= 0.65 ? 0 : 1;
    }
  }

  const BUCKET = 250, edgeBuckets = new Map();
  for (const e of edges) {
    const mx = (e.pts[0] + e.pts[e.pts.length - 2]) * 0.5, mz = (e.pts[1] + e.pts[e.pts.length - 1]) * 0.5;
    pushMap(edgeBuckets, cellKey(Mfloor(mx / BUCKET), Mfloor(mz / BUCKET)), e.id);
  }

  const busStops = [];
  for (const st of (places || []).filter(p => p.kind === 'station' || p.kind === 'gu')) {
    let bestEdge = null, bestS = 0, bestD = 95;
    const bx0 = Mfloor(st.x / BUCKET), bz0 = Mfloor(st.z / BUCKET);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      for (const eid of edgeBuckets.get(cellKey(bx0 + dx, bz0 + dz)) || []) {
        const e = edges[eid];
        if (!e.busOk || e.totalLen < 35) continue;
        const P = e.pts;
        for (let i = 0; i + 3 < P.length; i += 2) {
          const [d, L2, t] = ptSegD(st.x, st.z, P[i], P[i + 1], P[i + 2], P[i + 3]);
          if (d < bestD) { bestD = d; bestEdge = e; bestS = e.cumLen[i >> 1] + Msqrt(L2) * t; }
        }
      }
    }
    if (bestEdge && bestEdge.stopS < 0) {
      bestEdge.stopS = Mmin(bestEdge.totalLen - 18, Mmax(18, bestS));
      bestEdge.stopName = `${st.name}${st.kind === 'station' ? '역' : ''} 정류소`;
      busStops.push({ name: bestEdge.stopName, edgeId: bestEdge.id, x: st.x, z: st.z });
    }
  }
  return { nodes, edges, lights, busStops, edgeBuckets, BUCKET, cellKey, maskedHanEdges };
}

const [DISTANCE, SPEED, DWELL, STOP_COOLDOWN, X, Y, Z, TX, TZ, YAW, PITCH, PITCH_RISE, MATRIX_PITCH, MATRIX_YAW] = Array.from({ length: 14 }, (_, i) => i);

function sampleEdgeAt(edge, motion, out) {
  const s = motion[DISTANCE], P = edge.pts, C = edge.cumLen, clamped = s <= 0 ? 0 : s >= edge.totalLen ? edge.totalLen : s;
  let idx = 0;
  for (let i = 1; i < C.length; i++) { idx = i - 1; if (C[i] >= clamped) break; }
  const s0 = C[idx], seg = Mmax(0.01, C[idx + 1] - s0), t = (clamped - s0) / seg;
  const ax = P[idx * 2], az = P[idx * 2 + 1], bx = P[idx * 2 + 2], bz = P[idx * 2 + 3];
  out[0] = ax + (bx - ax) * t; out[1] = az + (bz - az) * t; out[2] = (bx - ax) / seg; out[3] = (bz - az) / seg;
}

function signalPhaseState(light, simTime, axis) {
  const t = (simTime + light.phaseOffset) % light.cycle, local = axis === 0 ? t : (t + 14) % light.cycle;
  return local < 10.5 ? 0 : local < 13.2 ? 1 : 2;
}

export function createTrafficManager({ scene, manifest, heightAt, sampleTerrainPair, coll, st, onToast, onRideChange, busLines }) {
  if (busLines) SEOUL_BUS_LINES = busLines;
  const TM = getTrafficMeta();
  const motionFields = Object.fromEntries((TM.motion || []).map((name, i) => [name, { enumerable: true, get() { return this.motion[i]; }, set(v) { this.motion[i] = v; } }]));
  const _bulbs = (TM.bulbs || [0x1e242c, 0xff3b30, 0xffb703, 0x22c55e]).map(c => new THREE.Color(c));
  const graph = buildRoadGraph(manifest?.mapRoads, manifest?.places, manifest?.zones);
  const ROAD_SURF_Y = TM.roadY || [];
  const roadLift = e => (e && !e.bridge ? (ROAD_SURF_Y[e.cls] ?? 0.1) : 0);
  const surfY = (e, x, z, refY = Infinity) => {
    if (e?.bridge) return bridgeSurfaceAt(x, z, BRIDGE_LAT_TOL + 3.2) ?? heightAt(x, z);
    const rd = coll ? coll.roadAt(x, z, refY + 2.4) : -Infinity;
    return rd > -1e8 ? rd : heightAt(x, z) + roadLift(e);
  };
  const root = new THREE.Group();
  root.name = 'seoul-ai-traffic';
  scene.add(root);

  const trafficMat = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.17, roughness: 0.43, side: THREE.DoubleSide });
  const geometries = {
    blueBus: buildSeoulBusGeometry(false), greenBus: buildSeoulBusGeometry(true),
    pole: buildTrafficPoleGeometry(), lamp: new THREE.BoxGeometry(0.28, 0.26, 0.3),
  };
  for (const [k, m, c] of TM.cars || []) geometries[k] = parkedGeometry(m, c).clone();
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const signalPoleMat = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.42, roughness: 0.4, envMapIntensity: 1.15 });
  const glbLensMat = new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true });
  glbLensMat.onBeforeCompile = s => {
    if (!TM.lensVert) return;
    s.vertexShader = patchShader(s.vertexShader, [['common', TM.lensVert[0]], ['begin_vertex', TM.lensVert[1]]]);
    s.fragmentShader = patchShader(s.fragmentShader, [['common', TM.lensFrag[0]], ['color_fragment', TM.lensFrag[1]]]);
  };

  let glbSignalReady = false, disposed = false;
  const SPEC = TM.agentSpec || [], CAR_PALETTE = TM.carPalette || [0xf4f6f8];
  const meshes = {}, meshList = [], agents = [];
  for (const [k, cnt, isBus, busCat] of SPEC) {
    const im = new THREE.InstancedMesh(geometries[k], trafficMat, cnt);
    im.name = 'traffic-' + k; im.frustumCulled = im.castShadow = false; im.receiveShadow = true;
    root.add(im); meshes[k] = im; meshList.push(im);
    if (k === 'sedan' || k === 'suv') {
      const off = k === 'suv' ? 3 : 0;
      for (let i = 0; i < cnt; i++) im.setColorAt(i, _col.setHex(CAR_PALETTE[(i + off) % CAR_PALETTE.length]));
      im.instanceColor.needsUpdate = true;
    }
    const routePool = busCat ? SEOUL_BUS_LINES[busCat] : null;
    for (let i = 0; i < cnt; i++) {
      const route = routePool?.[i % routePool.length], motion = new Float64Array(14);
      motion[TZ] = 1; motion[PITCH_RISE] = motion[MATRIX_PITCH] = motion[MATRIX_YAW] = NaN;
      const agent = { kind: k, slot: i, isBus, lineNo: route?.no || '', lineName: route?.name || '', headwayMin: route?.headwayMin || 0, edge: null, maxSpeed: isBus ? 11.5 : 13 + (i % 4) * 1.4, active: false };
      Object.defineProperty(agent, 'motion', { value: motion });
      Object.defineProperties(agent, motionFields);
      agents.push(agent);
    }
  }

  const MAX_HEADS = 40;
  const poleMesh = new THREE.InstancedMesh(geometries.pole, signalPoleMat, MAX_HEADS);
  poleMesh.name = 'traffic-light-poles'; poleMesh.frustumCulled = false; poleMesh.count = 0;
  const lampMesh = new THREE.InstancedMesh(geometries.lamp, lampMat, MAX_HEADS * 3);
  lampMesh.name = 'traffic-light-lamps'; lampMesh.frustumCulled = false; lampMesh.count = 0;
  for (let i = 0; i < MAX_HEADS * 3; i++) lampMesh.setColorAt(i, _bulbs[0]);
  lampMesh.instanceColor.needsUpdate = true;
  root.add(poleMesh, lampMesh);

  loadGlbGeometries(assetUrl('models/seoul-signal.glb')).then(glb => {
    if (disposed || !glb?.Structure || !glb?.Lenses) { if (glb) Object.values(glb).forEach(g => g.dispose()); return; }
    geometries.pole.dispose(); geometries.lamp.dispose();
    poleMesh.geometry = geometries.pole = glb.Structure;
    lampMesh.geometry = geometries.lamp = glb.Lenses;
    lampMesh.material = glbLensMat; glbSignalReady = true;
    if (Number.isFinite(lastLightPx) && Number.isFinite(lastLightPz)) { refreshNearbyLights(lastLightPx, lastLightPz); updateLightColors(); }
  }).catch(() => {});

  const _candEdges = [], _sampleOut = new Float64Array(4), terrainPair = new Float64Array(4);
  let simTime = 0, ridingAgent = null, lightRefreshT = 0, lastLightPx = NaN, lastLightPz = NaN, activeHeadCount = 0;
  const activeHeads = Array.from({ length: MAX_HEADS }, () => ({ light: null, axis: 0 }));

  function pickSpawnEdge(px, pz, wantBus, salt) {
    if (!graph.edges.length) return null;
    _candEdges.length = 0;
    const gx = Mfloor(px / graph.BUCKET), gz = Mfloor(pz / graph.BUCKET);
    const scan = fn => {
      for (let dz = -4; dz <= 4; dz++) for (let dx = -4; dx <= 4; dx++) {
        for (const id of graph.edgeBuckets.get(graph.cellKey(gx + dx, gz + dz)) || []) {
          const e = graph.edges[id];
          if (fn(e)) _candEdges.push(e);
        }
      }
    };
    scan(e => {
      if ((wantBus && !e.busOk) || e.totalLen < 22) return false;
      const d2 = ((e.pts[0] + e.pts[e.pts.length - 2]) * 0.5 - px) ** 2 + ((e.pts[1] + e.pts[e.pts.length - 1]) * 0.5 - pz) ** 2;
      return d2 >= 5625 && d2 <= 1102500;
    });
    if (!_candEdges.length && wantBus) scan(e => e.cls <= 3 && e.totalLen >= 20);
    if (!_candEdges.length) return null;
    return _candEdges[Mfloor(hashSeed(Mround(px) + salt * 97, Mround(pz) + salt * 53) * _candEdges.length) % _candEdges.length];
  }

  function spawnAgent(ag, px, pz, salt) {
    const e = pickSpawnEdge(px, pz, ag.isBus, salt);
    if (!e) { ag.active = false; ag.edge = null; return; }
    const m = ag.motion;
    ag.edge = e; ag.active = true;
    m[DISTANCE] = e.totalLen * (0.15 + 0.65 * hashSeed(salt, e.id));
    m[SPEED] = ag.maxSpeed * 0.6; m[DWELL] = 0; m[STOP_COOLDOWN] = 5;
    sampleEdgeAt(e, m, _sampleOut);
    const laneOff = Mmin(3.1, Mmax(1.2, e.width * 0.22));
    m[X] = _sampleOut[0] - _sampleOut[3] * laneOff; m[Z] = _sampleOut[1] + _sampleOut[2] * laneOff;
    m[Y] = surfY(e, m[X], m[Z]); m[TX] = _sampleOut[2]; m[TZ] = _sampleOut[3];
    m[YAW] = Matan2(m[TX], m[TZ]); m[PITCH] = 0; m[PITCH_RISE] = NaN;
  }

  function chooseNextEdge(ag, cur) {
    const nd = graph.nodes[cur.v];
    if (!nd?.outEdges.length) return null;
    let best = null, bestScore = -Infinity;
    for (const eid of nd.outEdges) {
      const cand = graph.edges[eid];
      if (cand.v === cur.u && nd.outEdges.length > 1) continue;
      const score = cur.dx1 * cand.dx0 + cur.dz1 * cand.dz0 + (ag.isBus ? (cand.busOk ? 1.8 : -1.5) : cand.cls <= 3 ? 0.35 : 0) + (hashSeed(cand.id, ag.slot + Mfloor(simTime)) - 0.5) * 0.55;
      if (score > bestScore) { bestScore = score; best = cand; }
    }
    return best;
  }

  function refreshNearbyLights(px, pz) {
    activeHeadCount = 0;
    let count = 0;
    for (let i = 0; i < graph.lights.length && count < 20; i++) {
      const L = graph.lights[i];
      if (!L.heads.length || Mabs(L.x - px) > 600 || Mabs(L.z - pz) > 600 || Mhypot(L.x - px, L.z - pz) > 600) continue;
      for (let hi = 0; hi < L.heads.length && activeHeadCount < MAX_HEADS; hi++) {
        const hd = L.heads[hi], mx = hd.x, mz = hd.z, my = heightAt(mx, mz), yaw = hd.yaw, headIdx = activeHeadCount++;
        activeHeads[headIdx].light = L; activeHeads[headIdx].axis = hd.axis;
        _q.setFromEuler(_euler.set(0, yaw, 0));
        poleMesh.setMatrixAt(headIdx, _m4.compose(_pos.set(mx, my, mz), _q, _scale));
        if (glbSignalReady) lampMesh.setMatrixAt(headIdx, _m4);
        else {
          const cY = Mcos(yaw), sY = Msin(yaw);
          for (let b = 0; b < 3; b++) {
            const lx = 1.95 + b * 0.4, lz = -0.16;
            lampMesh.setMatrixAt(headIdx * 3 + b, _m4.compose(_pos.set(mx + lx * cY + lz * sY, my + 5.45, mz - lx * sY + lz * cY), _q, _scale));
          }
        }
      }
      count++;
    }
    poleMesh.count = activeHeadCount; lampMesh.count = glbSignalReady ? activeHeadCount : activeHeadCount * 3;
    poleMesh.instanceMatrix.needsUpdate = lampMesh.instanceMatrix.needsUpdate = true;
  }

  function updateLightColors() {
    if (!activeHeadCount) return;
    for (let i = 0; i < activeHeadCount; i++) {
      const h = activeHeads[i], stCode = signalPhaseState(h.light, simTime, h.axis);
      if (glbSignalReady) lampMesh.setColorAt(i, _phases[stCode]);
      else {
        lampMesh.setColorAt(i * 3, stCode === 2 ? _bulbs[1] : _bulbs[0]);
        lampMesh.setColorAt(i * 3 + 1, stCode === 1 ? _bulbs[2] : _bulbs[0]);
        lampMesh.setColorAt(i * 3 + 2, stCode === 0 ? _bulbs[3] : _bulbs[0]);
      }
    }
    if (lampMesh.instanceColor) lampMesh.instanceColor.needsUpdate = true;
  }

  function writeInstanceMatrix(ag) {
    const im = meshes[ag.kind], m = ag.motion;
    if (!ag.active) {
      m[MATRIX_PITCH] = m[MATRIX_YAW] = NaN;
      im.setMatrixAt(ag.slot, _m4.compose(_pos.set(0, -9999, 0), _q.identity(), _zeroScale));
      return;
    }
    const pitch = m[PITCH], yaw = m[YAW];
    if (Object.is(pitch, m[MATRIX_PITCH]) && Object.is(yaw, m[MATRIX_YAW])) {
      const o = ag.slot * 16 + 12, a = im.instanceMatrix.array;
      a[o] = m[X]; a[o + 1] = m[Y]; a[o + 2] = m[Z];
      return;
    }
    m[MATRIX_PITCH] = pitch; m[MATRIX_YAW] = yaw;
    _q.setFromEuler(_euler.set(pitch, yaw, 0));
    im.setMatrixAt(ag.slot, _m4.compose(_pos.set(m[X], m[Y], m[Z]), _q, _scale));
  }

  function initSpawn(px, pz) {
    for (let i = 0; i < agents.length; i++) { spawnAgent(agents[i], px, pz, i + 1); writeInstanceMatrix(agents[i]); }
    for (const im of meshList) im.instanceMatrix.needsUpdate = true;
    refreshNearbyLights(px, pz); updateLightColors();
  }

  function nearestBus(pos, maxDist = 200) {
    let best = null, bd = maxDist;
    for (const ag of agents) {
      if (!ag.active || !ag.isBus) continue;
      const d = Mhypot(ag.motion[X] - pos.x, ag.motion[Z] - pos.z);
      if (d < bd) { bd = d; best = { agent: ag, dist: d, lineNo: ag.lineNo, lineName: ag.lineName, headwayMin: ag.headwayMin }; }
    }
    return best;
  }

  function toggleBusRide(forceOff = false) {
    if (!st) return false;
    const T = TM.toast || {};
    if (ridingAgent) {
      const ag = ridingAgent, m = ag.motion; ridingAgent = null;
      const gx = m[X] - m[TZ] * 2.5, gz = m[Z] + m[TX] * 2.5;
      st.pos.set(gx, surfY(ag.edge, gx, gz), gz); st.vy = 0; st.onGround = true;
      onRideChange?.(false);
      if (!forceOff) onToast?.(fmt(T.alight, { no: ag.lineNo }));
      return false;
    }
    if (forceOff || st.mode !== 'walk') return false;
    const hit = nearestBus(st.pos, 16);
    if (!hit) {
      const far = nearestBus(st.pos, 600);
      onToast?.(far ? fmt(T.near, { no: far.lineNo, name: far.lineName, dist: Mround(far.dist), hw: far.headwayMin }) : T.none);
      return false;
    }
    ridingAgent = hit.agent; onRideChange?.(true);
    onToast?.(fmt(T.board, { no: ridingAgent.lineNo, name: ridingAgent.lineName }));
    return true;
  }

  function obstacleSpeed(m, ox, oz, radius, targetSpeed) {
    const dx = ox - m[X], dz = oz - m[Z], d2 = dx * dx + dz * dz;
    if (d2 >= radius * radius || d2 <= 0.01) return targetSpeed;
    const dist = Msqrt(d2);
    return (dx * m[TX] + dz * m[TZ]) / dist > 0.65 ? Mmin(targetSpeed, dist < 6.5 ? 0 : (dist - 5) * 1.1) : targetSpeed;
  }

  function advanceAgentSpeed(ag, e, i, dt, px, pz, playerCarPos) {
    const m = ag.motion;
    let targetSpd = ag.maxSpeed;
    if (ag.isBus && e.stopS > 0 && m[STOP_COOLDOWN] <= 0) {
      const toStop = e.stopS - m[DISTANCE];
      if (toStop >= 0 && toStop < 18) {
        if (toStop < 1.8) { m[DWELL] = 3; m[STOP_COOLDOWN] = 28; m[SPEED] = targetSpd = 0; if (ag === ridingAgent) onToast?.(fmt(TM.toast?.stop, { stop: e.stopName, no: ag.lineNo })); }
        else targetSpd = Mmin(targetSpd, Mmax(2.5, toStop * 0.6));
      }
    }
    if (e.endLight >= 0) {
      const rem = e.totalLen - m[DISTANCE];
      if (rem > 5 && rem < 28 && signalPhaseState(graph.lights[e.endLight], simTime, e.endAxis) !== 0) {
        const sd = rem - 10;
        targetSpd = sd <= 1.2 ? 0 : Mmin(targetSpd, sd * 0.68);
      }
    }
    if (ag !== ridingAgent) {
      targetSpd = obstacleSpeed(m, px, pz, 13, targetSpd);
      if (playerCarPos) targetSpd = obstacleSpeed(m, playerCarPos.x, playerCarPos.z, 14, targetSpd);
    }
    for (let j = 0; j < agents.length; j++) {
      if (i === j) continue;
      const o = agents[j];
      if (!o.active || o.edge !== e) continue;
      const gap = o.motion[DISTANCE] - m[DISTANCE], minGap = (ag.isBus || o.isBus) ? 14.5 : 10.5;
      if (gap > 0 && gap < minGap + 8) targetSpd = gap < minGap ? 0 : Mmin(targetSpd, o.motion[SPEED]);
    }
    m[SPEED] += (targetSpd - m[SPEED]) * Mmin(1, dt * (targetSpd < m[SPEED] ? 12 : 5.5));
    if (m[SPEED] < 0.05 && targetSpd === 0) m[SPEED] = 0;
    m[DISTANCE] += m[SPEED] * dt;
  }

  function updateAgentPose(ag, near = false) {
    const m = ag.motion, edge = ag.edge;
    sampleEdgeAt(edge, m, _sampleOut);
    const laneOff = Mmin(3.1, Mmax(1.2, edge.width * 0.22)), tx = _sampleOut[2], tz = _sampleOut[3];
    const x = _sampleOut[0] - tz * laneOff, z = _sampleOut[1] + tx * laneOff;
    m[X] = x; m[Z] = z;
    if (!Object.is(m[TX], tx) || !Object.is(m[TZ], tz)) { m[TX] = tx; m[TZ] = tz; m[YAW] = Matan2(tx, tz); }
    const aheadX = x + tx * 1.8, aheadZ = z + tz * 1.8;
    if (sampleTerrainPair && !edge.bridge && !(coll && near)) {
      terrainPair[0] = x; terrainPair[1] = z; terrainPair[2] = aheadX; terrainPair[3] = aheadZ;
      sampleTerrainPair(terrainPair);
      const lift = roadLift(edge); terrainPair[0] += lift; terrainPair[1] += lift;
    } else { terrainPair[0] = surfY(edge, x, z, m[Y] || Infinity); terrainPair[1] = surfY(edge, aheadX, aheadZ, terrainPair[0]); }
    m[Y] = terrainPair[0];
    const rise = terrainPair[1] - m[Y];
    if (!Object.is(m[PITCH_RISE], rise)) { m[PITCH_RISE] = rise; m[PITCH] = -Matan2(rise, 1.8); }
    writeInstanceMatrix(ag);
  }

  function update(dt, playerPos, playerCarPos) {
    if (!graph.edges.length || !playerPos || (st?.mode === 'fly' && st.flyVel?.lengthSq?.() > 784)) return;
    simTime += dt;
    const px = playerPos.x, pz = playerPos.z;
    if ((lightRefreshT += dt) >= 0.25) {
      lightRefreshT = 0;
      if (Number.isNaN(lastLightPx) || Mhypot(px - lastLightPx, pz - lastLightPz) > 120) { lastLightPx = px; lastLightPz = pz; refreshNearbyLights(px, pz); }
      updateLightColors();
    }
    for (let i = 0; i < agents.length; i++) {
      const ag = agents[i], m = ag.motion, d2 = (m[X] - px) ** 2 + (m[Z] - pz) ** 2;
      if (!ag.active || !ag.edge || d2 > 1822500) {
        if (ag !== ridingAgent) { spawnAgent(ag, px, pz, i + 1 + Mfloor(simTime)); writeInstanceMatrix(ag); continue; }
      }
      if (!ag.active || !ag.edge) continue;
      if (m[STOP_COOLDOWN] > 0) m[STOP_COOLDOWN] = Mmax(0, m[STOP_COOLDOWN] - dt);
      if (m[DWELL] > 0) {
        m[DWELL] = Mmax(0, m[DWELL] - dt); m[SPEED] = 0; writeInstanceMatrix(ag);
        if (ag === ridingAgent && st) { st.pos.set(m[X], m[Y] + 1.1, m[Z]); st.yaw = m[YAW]; }
        continue;
      }
      const e = ag.edge;
      advanceAgentSpeed(ag, e, i, dt, px, pz, playerCarPos);
      if (m[DISTANCE] >= e.totalLen) {
        const next = chooseNextEdge(ag, e);
        if (!next) spawnAgent(ag, px, pz, i + Mfloor(simTime * 7));
        else { m[DISTANCE] = Mmax(0, m[DISTANCE] - e.totalLen); ag.edge = next; }
      }
      if (!ag.edge) continue;
      updateAgentPose(ag, d2 < 144400);
      if (ag === ridingAgent && st) { st.pos.set(m[X], m[Y] + 1.1, m[Z]); st.yaw = m[YAW]; st.vy = 0; st.onGround = true; }
    }
    for (const im of meshList) im.instanceMatrix.needsUpdate = true;
  }

  if (st?.pos) initSpawn(st.pos.x, st.pos.z);

  return {
    root, graph, agents, update, nearestBus, toggleBusRide,
    onTeleport(pos) { ridingAgent = null; lastLightPx = NaN; initSpawn(pos.x, pos.z); },
    get riding() { return ridingAgent ? { lineNo: ridingAgent.lineNo, lineName: ridingAgent.lineName } : null; },
    stats() {
      let activeBuses = 0, activeCars = 0;
      for (const a of agents) if (a.active) a.isBus ? activeBuses++ : activeCars++;
      return {
        nodes: graph.nodes.length, edges: graph.edges.length,
        hanBridgeEdges: graph.edges.reduce((a, e) => a + (e.bridge ? 1 : 0), 0), hanMaskedEdges: graph.maskedHanEdges,
        lights: graph.lights.length, activeLights: activeHeadCount >> 1, busStops: graph.busStops.length,
        activeBuses, activeCars, riding: !!ridingAgent,
      };
    },
    dispose() {
      disposed = true; ridingAgent = null; scene.remove(root);
      for (const o of [...meshList, poleMesh, lampMesh, ...Object.values(geometries), trafficMat, signalPoleMat, lampMat, glbLensMat]) o.dispose();
    },
  };
}
