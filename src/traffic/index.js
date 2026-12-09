// 서울시 버스 노선,배차 기반 AI 시내버스 + 도로 그래프 기반 AI 차량 및 신호등 연동 (T23)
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

const { min: Mmin, max: Mmax, abs: Mabs, hypot: Mhypot, floor: Mfloor, round: Mround, ceil: Mceil, sin: Msin, cos: Mcos, atan2: Matan2, PI } = Math;
const BRIDGE_LAT_TOL = 1.5;
const fmt = (s, v) => (s || '').replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');

function ptSegD(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz;
  const t = L2 ? Mmax(0, Mmin(1, ((px - ax) * dx + (pz - az) * dz) / L2)) : 0;
  return [Mhypot(px - ax - t * dx, pz - az - t * dz), t * Mhypot(dx, dz)];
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
const _phases = [0, 0.5, 1].map(r => new THREE.Color(r, 0, 0)), TOD_N = { night: 1, sunset: 0.6, morning: 0.15, noon: 0 };

function hashSeed(a, b) {
  let h = Math.imul((a * 73856093) ^ (b * 19349663), 2654435761);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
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
  return boxParts([
    [1.84, 0.3, 0.04, 0, 2.66, 4.9, 0x04f808],
    [0.46, 0.18, 0.05, 0.9, 0.78, 4.9, 0xd0e0f0, 1],
    [0.26, 0.58, 0.05, 1.04, 0.96, -4.93, 0xd02028, 1],
  ], geo);
}

const buildTrafficPoleGeometry = () => boxParts(getTrafficMeta().trafficPoleSpecs || [[0.22, 5.7, 0.22, 0, 2.85, 0, 0x2b313a]]);

export function buildRoadGraph(mapRoads, places, zones) {
  const roads = [];
  for (const r of mapRoads || []) if (r[0] <= 4 && r.length >= 6) roads.push({ c: r[0], w: r[1], pts: r });

  const cellTouch = new Map();
  const pushMap = (m, k, ...v) => { let a = m.get(k); if (!a) m.set(k, a = []); a.push(...v); };
  const k4 = (x, z) => cellKey(Mround(x / 4), Mround(z / 4));
  const kF = (x, z, s) => cellKey(Mfloor(x / s), Mfloor(z / s));

  for (const r of roads) {
    const P = r.pts, seen = new Set();
    for (let i = 2; i + 1 < P.length; i += 2) {
      const k = k4(P[i], P[i + 1]);
      if (!seen.has(k)) { seen.add(k); cellTouch.set(k, (cellTouch.get(k) || 0) + 1); }
    }
  }

  const nodes = [], nodeGrid = new Map();
  const findOrCreateNode = (x, z, cls) => {
    const gx = Mround(x / 5), gz = Mround(z / 5);
    let bestId = -1, bestD2 = 49;
    eachNear(nodeGrid, gx, gz, id => {
      const nd = nodes[id], d2 = (nd.x - x) ** 2 + (nd.z - z) ** 2;
      if (d2 < bestD2) { bestD2 = d2; bestId = id; }
    });
    if (bestId >= 0) { nodes[bestId].minCls = Mmin(nodes[bestId].minCls, cls); return bestId; }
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
    const n = arr.length, dx0 = pts[2] - pts[0], dz0 = pts[3] - pts[1], l0 = Mhypot(dx0, dz0) || 1;
    const dx1 = pts[n - 2] - pts[n - 4], dz1 = pts[n - 1] - pts[n - 3], l1 = Mhypot(dx1, dz1) || 1;
    const edge = {
      id: edges.length, u, v, cls, width, pts, cumLen, totalLen,
      mx: (pts[0] + pts[n - 2]) * 0.5, mz: (pts[1] + pts[n - 1]) * 0.5,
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
      if (i + 2 >= P.length || (cellTouch.get(k4(x, z)) || 0) >= 2) {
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
    return [P, x0, z0, x1, z1];
  });
  const inCampusInterior = (x, z) => zonePolys.some(([P, x0, z0, x1, z1]) => {
    if (x < x0 || x > x1 || z < z0 || z > z1 || !pointInPoly(x, z, P)) return false;
    for (let i = 0; i < P.length; i += 2) if (ptSegD(x, z, P[i], P[i + 1], P[(i + 2) % P.length], P[(i + 3) % P.length])[0] <= 30) return false;
    return true;
  });

  const candNodes = [], candGrid = new Map();
  for (const nd of nodes) {
    if (nd.minCls > 2 || nd.outEdges.length < 3 || inCampusInterior(nd.x, nd.z)) continue;
    let minDot = 1, e0 = edges[nd.outEdges[0]];
    for (let i = 1; i < nd.outEdges.length; i++) {
      const ei = edges[nd.outEdges[i]];
      minDot = Mmin(minDot, Mabs(e0.dx0 * ei.dx0 + e0.dz0 * ei.dz0));
    }
    if (minDot < 0.72) { candNodes.push(nd); pushMap(candGrid, kF(nd.x, nd.z, 40), nd); }
  }

  const lights = [], usedNode = new Uint8Array(nodes.length);
  for (const nd of candNodes) {
    if (usedNode[nd.id]) continue;
    let sx = nd.x, sz = nd.z, cnt = 1;
    usedNode[nd.id] = 1;
    const cluster = [nd];
    eachNear(candGrid, Mfloor(nd.x / 40), Mfloor(nd.z / 40), other => {
      if (!usedNode[other.id] && (other.x - nd.x) ** 2 + (other.z - nd.z) ** 2 < 1444) {
        usedNode[other.id] = 1; cluster.push(other); sx += other.x; sz += other.z; cnt++;
      }
    });
    const cx = sx / cnt, cz = sz / cnt, eRef = edges[nd.outEdges[0]], axisAngle = Matan2(eRef.dx0, eRef.dz0);
    let maxW = 8;
    for (const cnd of cluster) for (const eid of [...cnd.outEdges, ...cnd.inEdges]) maxW = Mmax(maxW, edges[eid].width);
    const lid = lights.length;
    lights.push({ id: lid, x: cx, z: cz, halfW: maxW * 0.5, axisAngle, axX: Msin(axisAngle), axZ: Mcos(axisAngle), cycle: 28, phaseOffset: hashSeed(Mround(cx), Mround(cz)) * 28, heads: [] });
    for (const cnd of cluster) cnd.lightId = lid;
  }

  const poleRoadBuckets = new Map();
  for (let ri = 0; ri < roads.length; ri++) {
    const P = roads[ri].pts;
    for (let i = 2; i + 3 < P.length; i += 2) {
      const gx0 = Mfloor((Mmin(P[i], P[i + 2]) - 24) / 100), gx1 = Mfloor((Mmax(P[i], P[i + 2]) + 24) / 100);
      const gz0 = Mfloor((Mmin(P[i + 1], P[i + 3]) - 24) / 100), gz1 = Mfloor((Mmax(P[i + 1], P[i + 3]) + 24) / 100);
      for (let gx = gx0; gx <= gx1; gx++) for (let gz = gz0; gz <= gz1; gz++) pushMap(poleRoadBuckets, cellKey(gx, gz), ri, i);
    }
  }
  const isSidewalkClear = (px, pz) => {
    const arr = poleRoadBuckets.get(kF(px, pz, 100));
    if (!arr) return true;
    for (let q = 0; q < arr.length; q += 2) {
      const r = roads[arr[q]], idx = arr[q + 1], P = r.pts;
      if (ptSegD(px, pz, P[idx], P[idx + 1], P[idx + 2], P[idx + 3])[0] < r.w * 0.5 + 1.35) return false;
    }
    return true;
  };
  for (const L of lights) {
    const baseAlong = Mmax(10.5, L.halfW + 2.2), baseSide = Mmax(7.2, L.halfW * 0.72 + 2);
    for (let ax = 0; ax < 2; ax++) find: {
      for (const flip of [0, PI]) {
        const ang = L.axisAngle + ax * (PI * 0.5) + flip, fx = Msin(ang), fz = Mcos(ang), rx = -fz, rz = fx;
        for (const da of [0, 3.5, 7, 11.5]) for (const ds of [0, 3.5, 7, 10.5, 14.5]) {
          const along = baseAlong + da, side = baseSide + ds;
          if (along > 32 || side > 28 || Mhypot(along, side) > 36) continue;
          const mx = L.x + fx * along + rx * side, mz = L.z + fz * along + rz * side;
          if (isSidewalkClear(mx, mz)) { L.heads.push({ axis: ax, x: mx, z: mz, yaw: Matan2(fx, fz) }); break find; }
        }
      }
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
  for (const e of edges) pushMap(edgeBuckets, kF(e.mx, e.mz, BUCKET), e.id);

  const busStops = [];
  for (const st of places || []) if (st.kind === 'station' || st.kind === 'gu') {
    let bestEdge = null, bestS = 0, bestD = 95;
    eachNear(edgeBuckets, Mfloor(st.x / BUCKET), Mfloor(st.z / BUCKET), eid => {
      const e = edges[eid];
      if (!e.busOk || e.totalLen < 35) return;
      const P = e.pts;
      for (let i = 0; i + 3 < P.length; i += 2) {
        const [d, ds] = ptSegD(st.x, st.z, P[i], P[i + 1], P[i + 2], P[i + 3]);
        if (d < bestD) { bestD = d; bestEdge = e; bestS = e.cumLen[i >> 1] + ds; }
      }
    });
    if (bestEdge && bestEdge.stopS < 0) {
      bestEdge.stopS = Mmin(bestEdge.totalLen - 18, Mmax(18, bestS));
      bestEdge.stopName = `${st.name}${st.kind === 'station' ? '역' : ''} 정류소`;
      busStops.push({ name: bestEdge.stopName, edgeId: bestEdge.id, x: st.x, z: st.z });
    }
  }
  return { nodes, edges, lights, busStops, edgeBuckets, BUCKET, cellKey, maskedHanEdges };
}

// motion[0..13]: 0:distance 1:speed 2:dwell 3:stopCooldown 4:x 5:y 6:z 7:tx 8:tz 9:yaw 10:pitch 11:pitchRise 12:matrixPitch 13:matrixYaw
function sampleEdgeAt(edge, motion, out) {
  const s = motion[0], P = edge.pts, C = edge.cumLen, clamped = s <= 0 ? 0 : s >= edge.totalLen ? edge.totalLen : s;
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

  const todN = () => TOD_N[globalThis.__game?.env?.tod] ?? +(scene?.fog?.color?.r < 0.15), uNight = { value: todN() };
  const ps = (s, v, f) => { s.vertexShader = patchShader(s.vertexShader, v); s.fragmentShader = patchShader(s.fragmentShader, f); };
  const inc = a => a.map(([k, b]) => [k, `#include <${k}>\n${b}`]);
  const trafficMat = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.17, roughness: 0.43, side: THREE.DoubleSide });
  trafficMat.onBeforeCompile = s => {
    const H = 'varying vec4 vP,vC;';
    s.uniforms.uNight = uNight;
    ps(s, inc([
      ['common', H],
      ['color_vertex', `vec3 p=position,c=color;vC=vec4(1,1,1,gl_InstanceID);
#ifdef USE_INSTANCING_COLOR
vC.rgb=instanceColor;
#endif
bool b=abs(p.x)>1.2||abs(p.z)>4.8;
float k=c.g>.8&&c.r<.05?5.:p.z<-2.&&c.r>c.g*3.&&c.b>c.g*.6?2.:p.z>2.2&&c.b>.62&&c.b>c.r*1.1?1.:b&&p.y>1.4&&c.b>.1&&c.g>c.r*1.7?3.:p.y>1.44&&abs(p.x)<.25&&c.r>c.b*1.8&&c.g>.4?4.:b&&p.y>2.7?6.:0.;
vP=vec4(p,k);if(k>.5)vColor.xyz=k==5.?vec3(.01):c;`],
    ]), inc([
      ['common', H + 'uniform float uNight;'],
      ['emissivemap_fragment', `vec3 p=vP.xyz;float k=vP.w,n=uNight,l=.12+3.2*n;
if(k>.5&&k<5.5){vec3 r=vec3(1,.04,.02),a=vec3(1,.74,.32);vec2 g=p.xy*26.,c=floor(g),q=floor(c*.5);
if(k>2.5&&k<3.5){bool s=abs(p.x)>1.2,w=abs(p.y-2.04)<.38&&(s?abs(p.z)<4.55&&fract(p.z*.58)>.15:abs(p.x)<1.08);
diffuseColor.rgb=w?diffuseColor.rgb*.35:vec3(p.y>2.44?.9:.07);
if(w)totalEmissiveRadiance+=a*max(n-.15,0.)*(s?.8:p.z>4.5?.14:.42);}
else totalEmissiveRadiance+=k>4.5?mix(a,vC.rgb*2.5+.15,step(p.x,-.28))*float(length(fract(g)-.5)<.4&&abs(p.x)<.84&&abs(p.y-2.66)<.105&&mod(c.x,4.)<3.&&fract(sin(q.x*12.+q.y*78.+vC.a)*4e4)>.3)*(.85+1.55*n):k>3.5?(abs(p.x)>.14?(mod(vC.a,2.)<.5?r:r.grb)*(.2+l*.8):a*l*(.35+.65*step(.018,abs(p.y-1.51)))):(k>1.5?r:vec3(1))*l;}`],
    ]));
  };
  const geometries = {
    bus: buildSeoulBusGeometry(),
    pole: buildTrafficPoleGeometry(), lamp: new THREE.BoxGeometry(0.28, 0.26, 0.3),
  };
  for (const [k, m, c] of TM.cars || []) geometries[k] = parkedGeometry(m, c).clone();
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const signalPoleMat = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.42, roughness: 0.4, envMapIntensity: 1.15 });
  const glbLensMat = new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true });
  glbLensMat.onBeforeCompile = s => {
    if (TM.lensVert) ps(s, [['common', TM.lensVert[0]], ['begin_vertex', TM.lensVert[1]]], [['common', TM.lensFrag[0]], ['color_fragment', TM.lensFrag[1]]]);
  };

  const makeIM = (g, m, n, name, recv) => {
    const im = new THREE.InstancedMesh(g, m, n);
    im.name = name; im.frustumCulled = im.castShadow = false; if (recv) im.receiveShadow = true;
    root.add(im); return im;
  };
  let glbSignalReady = false, disposed = false;
  const SPEC = TM.agentSpec || [], CAR_PALETTE = TM.carPalette || [0xf4f6f8];
  const meshes = {}, meshList = [], agents = [];
  for (const [k, cnt, isBus, busCat] of SPEC) {
    const im = makeIM(geometries[isBus ? 'bus' : k], trafficMat, cnt, 'traffic-' + k, 1);
    meshes[k] = im; meshList.push(im);
    if (k !== 'taxi') {
      const off = k === 'suv' ? 3 : 0;
      for (let i = 0; i < cnt; i++) im.setColorAt(i, _col.setHex(isBus ? (busCat === 'green' ? (i < 5 ? 0x249642 : 0xf0b200) : (i < 4 ? 0x1d56c4 : 0xd92b2b)) : CAR_PALETTE[(i + off) % CAR_PALETTE.length]));
      im.instanceColor.needsUpdate = true;
    }
    const routePool = busCat ? SEOUL_BUS_LINES[busCat] : null;
    for (let i = 0; i < cnt; i++) {
      const route = routePool?.[i % routePool.length], motion = new Float64Array(14);
      motion[8] = 1; motion[11] = motion[12] = motion[13] = NaN;
      const agent = { kind: k, slot: i, isBus, lineNo: route?.no || '', lineName: route?.name || '', headwayMin: route?.headwayMin || 0, edge: null, maxSpeed: isBus ? 11.5 : 13 + (i % 4) * 1.4, active: false };
      Object.defineProperty(agent, 'motion', { value: motion });
      Object.defineProperties(agent, motionFields);
      agents.push(agent);
    }
  }

  const MAX_HEADS = 40;
  const poleMesh = makeIM(geometries.pole, signalPoleMat, MAX_HEADS, 'traffic-light-poles');
  const lampMesh = makeIM(geometries.lamp, lampMat, MAX_HEADS * 3, 'traffic-light-lamps');
  poleMesh.count = lampMesh.count = 0;
  for (let i = 0; i < MAX_HEADS * 3; i++) lampMesh.setColorAt(i, _bulbs[0]);
  lampMesh.instanceColor.needsUpdate = true;

  loadGlbGeometries(assetUrl('models/seoul-signal.glb')).then(glb => {
    if (disposed || !glb?.Structure || !glb?.Lenses) { if (glb) Object.values(glb).forEach(g => g.dispose()); return; }
    geometries.pole.dispose(); geometries.lamp.dispose();
    poleMesh.geometry = geometries.pole = glb.Structure;
    lampMesh.geometry = geometries.lamp = glb.Lenses;
    lampMesh.material = glbLensMat; glbSignalReady = true;
    if (Number.isFinite(lastLightPx)) { refreshNearbyLights(lastLightPx, lastLightPz); updateLightColors(); }
  }).catch(() => {});

  const _candEdges = [], _sampleOut = new Float64Array(4), terrainPair = new Float64Array(4), headL = [], headA = new Uint8Array(MAX_HEADS);
  let simTime = 0, ridingAgent = null, lightRefreshT = 0, lastLightPx = NaN, lastLightPz = NaN, activeHeadCount = 0;

  const setM = (im, i, x, y, z, p = 0, yaw = 0, sc = _scale) => im.setMatrixAt(i, _m4.compose(_pos.set(x, y, z), _q.setFromEuler(_euler.set(p, yaw, 0)), sc));

  function pickSpawnEdge(px, pz, wantBus, salt) {
    if (!graph.edges.length) return null;
    _candEdges.length = 0;
    const gx = Mfloor(px / graph.BUCKET), gz = Mfloor(pz / graph.BUCKET);
    const scan = fn => eachNear(graph.edgeBuckets, gx, gz, id => { const e = graph.edges[id]; if (fn(e)) _candEdges.push(e); }, 4);
    scan(e => {
      if ((wantBus && !e.busOk) || e.totalLen < 22) return false;
      const d2 = (e.mx - px) ** 2 + (e.mz - pz) ** 2;
      return d2 >= 5625 && d2 <= 1102500;
    });
    if (!_candEdges.length && wantBus) scan(e => e.cls <= 3 && e.totalLen >= 20);
    if (!_candEdges.length) return null;
    return _candEdges[Mfloor(hashSeed(Mround(px) + salt * 97, Mround(pz) + salt * 53) * _candEdges.length) % _candEdges.length];
  }

  function placeOnEdge(e, m) {
    sampleEdgeAt(e, m, _sampleOut);
    const laneOff = Mmin(3.1, Mmax(1.2, e.width * 0.22)), tx = _sampleOut[2], tz = _sampleOut[3];
    m[4] = _sampleOut[0] - tz * laneOff; m[6] = _sampleOut[1] + tx * laneOff;
    if (!Object.is(m[7], tx) || !Object.is(m[8], tz)) { m[7] = tx; m[8] = tz; m[9] = Matan2(tx, tz); }
  }

  function spawnAgent(ag, px, pz, salt) {
    const e = pickSpawnEdge(px, pz, ag.isBus, salt);
    if (!e) { ag.active = false; ag.edge = null; return; }
    const m = ag.motion;
    ag.edge = e; ag.active = true;
    m[0] = e.totalLen * (0.15 + 0.65 * hashSeed(salt, e.id));
    m[1] = ag.maxSpeed * 0.6; m[2] = 0; m[3] = 5;
    placeOnEdge(e, m);
    m[5] = surfY(e, m[4], m[6]); m[10] = 0; m[11] = NaN;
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
      if (!L.heads.length || Mhypot(L.x - px, L.z - pz) > 600) continue;
      for (let hi = 0; hi < L.heads.length && activeHeadCount < MAX_HEADS; hi++) {
        const hd = L.heads[hi], mx = hd.x, mz = hd.z, my = heightAt(mx, mz), yaw = hd.yaw, headIdx = activeHeadCount++;
        headL[headIdx] = L; headA[headIdx] = hd.axis;
        setM(poleMesh, headIdx, mx, my, mz, 0, yaw);
        if (glbSignalReady) lampMesh.setMatrixAt(headIdx, _m4);
        else {
          const cY = Mcos(yaw), sY = Msin(yaw);
          for (let b = 0; b < 3; b++) {
            const lx = 1.95 + b * 0.4, lz = -0.16;
            setM(lampMesh, headIdx * 3 + b, mx + lx * cY + lz * sY, my + 5.45, mz - lx * sY + lz * cY, 0, yaw);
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
      const stCode = signalPhaseState(headL[i], simTime, headA[i]);
      if (glbSignalReady) lampMesh.setColorAt(i, _phases[stCode]);
      else for (let b = 0; b < 3; b++) lampMesh.setColorAt(i * 3 + b, _bulbs[stCode === 2 - b ? b + 1 : 0]);
    }
    lampMesh.instanceColor.needsUpdate = true;
  }

  function writeInstanceMatrix(ag) {
    const im = meshes[ag.kind], m = ag.motion;
    if (!ag.active) { m[12] = m[13] = NaN; return setM(im, ag.slot, 0, -9999, 0, 0, 0, _zeroScale); }
    const pitch = m[10], yaw = m[9];
    if (Object.is(pitch, m[12]) && Object.is(yaw, m[13])) {
      const o = ag.slot * 16 + 12, a = im.instanceMatrix.array;
      a[o] = m[4]; a[o + 1] = m[5]; a[o + 2] = m[6];
      return;
    }
    m[12] = pitch; m[13] = yaw;
    setM(im, ag.slot, m[4], m[5], m[6], pitch, yaw);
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
      const d = Mhypot(ag.motion[4] - pos.x, ag.motion[6] - pos.z);
      if (d < bd) { bd = d; best = { agent: ag, dist: d, lineNo: ag.lineNo, lineName: ag.lineName, headwayMin: ag.headwayMin }; }
    }
    return best;
  }

  const T = TM.toast || {};
  function toggleBusRide(forceOff = false) {
    if (!st) return false;
    if (ridingAgent) {
      const ag = ridingAgent, m = ag.motion; ridingAgent = null;
      const gx = m[4] - m[8] * 2.5, gz = m[6] + m[7] * 2.5;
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
    const dx = ox - m[4], dz = oz - m[6], dist = Mhypot(dx, dz);
    return dist < radius && dist > 0.1 && (dx * m[7] + dz * m[8]) / dist > 0.65 ? Mmin(targetSpeed, dist < 6.5 ? 0 : (dist - 5) * 1.1) : targetSpeed;
  }

  const edgeAgents = new Map(), edgeLists = [];
  function addEdgeAgent(edge, index) {
    let list = edgeAgents.get(edge);
    if (!list) {
      const slot = edgeAgents.size;
      list = edgeLists[slot] ||= [];
      list.length = 0;
      edgeAgents.set(edge, list);
    }
    // Preserve agent-array order even when an already-updated vehicle changes edges.
    let end = list.length;
    while (end > 0 && list[end - 1] > index) { list[end] = list[end - 1]; end--; }
    list[end] = index;
  }

  function advanceAgentSpeed(ag, e, dt, px, pz, playerCarPos) {
    const m = ag.motion;
    let targetSpd = ag.maxSpeed;
    if (ag.isBus && e.stopS > 0 && m[3] <= 0) {
      const toStop = e.stopS - m[0];
      if (toStop >= 0 && toStop < 18) {
        if (toStop < 1.8) { m[2] = 3; m[3] = 28; m[1] = targetSpd = 0; if (ag === ridingAgent) onToast?.(fmt(T.stop, { stop: e.stopName, no: ag.lineNo })); }
        else targetSpd = Mmin(targetSpd, Mmax(2.5, toStop * 0.6));
      }
    }
    if (e.endLight >= 0) {
      const rem = e.totalLen - m[0];
      if (rem > 5 && rem < 28 && signalPhaseState(graph.lights[e.endLight], simTime, e.endAxis) !== 0) {
        const sd = rem - 10;
        targetSpd = sd <= 1.2 ? 0 : Mmin(targetSpd, sd * 0.68);
      }
    }
    if (ag !== ridingAgent) {
      targetSpd = obstacleSpeed(m, px, pz, 13, targetSpd);
      if (playerCarPos) targetSpd = obstacleSpeed(m, playerCarPos.x, playerCarPos.z, 14, targetSpd);
    }
    for (const index of edgeAgents.get(e)) {
      const o = agents[index];
      if (o === ag || !o.active || o.edge !== e) continue;
      const gap = o.motion[0] - m[0], minGap = (ag.isBus || o.isBus) ? 14.5 : 10.5;
      if (gap > 0 && gap < minGap + 8) targetSpd = gap < minGap ? 0 : Mmin(targetSpd, o.motion[1]);
    }
    m[1] += (targetSpd - m[1]) * Mmin(1, dt * (targetSpd < m[1] ? 12 : 5.5));
    if (m[1] < 0.05 && targetSpd === 0) m[1] = 0;
    m[0] += m[1] * dt;
  }

  function updateAgentPose(ag, near = false) {
    const m = ag.motion, edge = ag.edge;
    placeOnEdge(edge, m);
    const x = m[4], z = m[6], aheadX = x + m[7] * 1.8, aheadZ = z + m[8] * 1.8;
    if (sampleTerrainPair && !edge.bridge && !(coll && near)) {
      terrainPair[0] = x; terrainPair[1] = z; terrainPair[2] = aheadX; terrainPair[3] = aheadZ;
      sampleTerrainPair(terrainPair);
      const lift = roadLift(edge); terrainPair[0] += lift; terrainPair[1] += lift;
    } else { terrainPair[0] = surfY(edge, x, z, m[5] || Infinity); terrainPair[1] = surfY(edge, aheadX, aheadZ, terrainPair[0]); }
    m[5] = terrainPair[0];
    const rise = terrainPair[1] - m[5];
    if (!Object.is(m[11], rise)) { m[11] = rise; m[10] = -Matan2(rise, 1.8); }
    writeInstanceMatrix(ag);
  }

  function update(dt, playerPos, playerCarPos) {
    uNight.value = todN();
    if (!graph.edges.length || !playerPos || (st?.mode === 'fly' && st.flyVel?.lengthSq?.() > 784)) return;
    simTime += dt;
    const px = playerPos.x, pz = playerPos.z;
    if ((lightRefreshT += dt) >= 0.25) {
      lightRefreshT = 0;
      if (!(Mhypot(px - lastLightPx, pz - lastLightPz) <= 120)) { lastLightPx = px; lastLightPz = pz; refreshNearbyLights(px, pz); }
      updateLightColors();
    }
    edgeAgents.clear();
    for (let i = 0; i < agents.length; i++) if (agents[i].active && agents[i].edge) addEdgeAgent(agents[i].edge, i);
    for (let i = 0; i < agents.length; i++) {
      const ag = agents[i], m = ag.motion, d2 = (m[4] - px) ** 2 + (m[6] - pz) ** 2;
      const edge = ag.active ? ag.edge : null;
      if (!ag.active || !ag.edge || d2 > 1822500) {
        if (ag !== ridingAgent) {
          spawnAgent(ag, px, pz, i + 1 + Mfloor(simTime));
          if (ag.edge && ag.edge !== edge) addEdgeAgent(ag.edge, i);
          writeInstanceMatrix(ag); continue;
        }
      }
      if (!ag.active || !ag.edge) continue;
      m[3] = Mmax(0, m[3] - dt);
      if (m[2] > 0) { m[2] = Mmax(0, m[2] - dt); m[1] = 0; writeInstanceMatrix(ag); }
      else {
        const e = edge;
        advanceAgentSpeed(ag, e, dt, px, pz, playerCarPos);
        if (m[0] >= e.totalLen) {
          const next = chooseNextEdge(ag, e);
          if (!next) spawnAgent(ag, px, pz, i + Mfloor(simTime * 7));
          else { m[0] = Mmax(0, m[0] - e.totalLen); ag.edge = next; }
        }
        if (!ag.edge) continue;
        // Later agents must see this agent on its new edge in the same frame.
        if (ag.edge !== e) addEdgeAgent(ag.edge, i);
        updateAgentPose(ag, d2 < 144400);
      }
      if (ag === ridingAgent && st) { st.pos.set(m[4], m[5] + 1.1, m[6]); st.yaw = m[9]; st.vy = 0; st.onGround = true; }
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
        hanBridgeEdges: graph.edges.filter(e => e.bridge).length, hanMaskedEdges: graph.maskedHanEdges,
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
