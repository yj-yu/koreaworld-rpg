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
import { assetUrl, pointInPoly, fmt, segProj } from '../streamer.js';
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

function classifyHanEdge(pts) {
  let cr = 0;
  for (let i = 0; i + 3 < pts.length; i += 2) {
    const ax = pts[i], az = pts[i + 1], dx = pts[i + 2] - ax, dz = pts[i + 3] - az, m = Mmax(1, Mceil(Mhypot(dx, dz) / 10));
    for (let k = 0; k <= m; k++) {
      const x = ax + dx * k / m, z = az + dz * k / m;
      if (!inHanBridgeWaterCorridor(x, z)) continue;
      cr = 1;
      if (bridgeSurfaceAt(x, z, BRIDGE_LAT_TOL) === null) return 2;
    }
  }
  return cr;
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

function mkEdge(id, u, v, c, w, pts, ys) {
  const n = pts.length >> 1, cumLen = new Float32Array(n);
  let L = 0;
  for (let i = 1; i < n; i++) cumLen[i] = (L += Mhypot(pts[i * 2] - pts[i * 2 - 2], pts[i * 2 + 1] - pts[i * 2 - 1]));
  if (L < (ys ? 12 : 6)) return null;
  const k = n * 2, l0 = cumLen[1] || 1, l1 = L - cumLen[n - 2] || 1;
  return {
    id, u, v, c, w, pts, ys, cumLen, L, mx: (pts[0] + pts[k - 2]) * 0.5, mz: (pts[1] + pts[k - 1]) * 0.5,
    dx0: (pts[2] - pts[0]) / l0, dz0: (pts[3] - pts[1]) / l0, dx1: (pts[k - 2] - pts[k - 4]) / l1, dz1: (pts[k - 1] - pts[k - 3]) / l1,
    b: c <= 2 && (!ys || w >= 6.5), bridge: false, el: -1, ea: 0, stopS: -1, sn: '',
  };
}

export function buildRoadGraph(mapRoads, places, zones) {
  const roads = [], cellTouch = new Map(), nodes = [], nodeGrid = new Map(), edges = [];
  const pushMap = (m, k, ...v) => { let a = m.get(k); if (!a) m.set(k, a = []); a.push(...v); };
  const kF = (x, z, s) => cellKey(Mfloor(x / s), Mfloor(z / s)), k4 = (x, z) => cellKey(Mround(x / 4), Mround(z / 4));
  for (const r of mapRoads || []) if (r[0] <= 4 && r.length >= 6) {
    roads.push(r);
    const seen = new Set();
    for (let i = 2; i + 1 < r.length; i += 2) { const k = k4(r[i], r[i + 1]); if (!seen.has(k)) { seen.add(k); cellTouch.set(k, (cellTouch.get(k) || 0) + 1); } }
  }
  const nodeAt = (x, z, cls) => {
    const gx = Mround(x / 5), gz = Mround(z / 5);
    let bi = -1, bd = 49;
    eachNear(nodeGrid, gx, gz, id => { const n = nodes[id], d = (n[0] - x) ** 2 + (n[1] - z) ** 2; if (d < bd) { bd = d; bi = id; } });
    if (bi >= 0) { nodes[bi][2] = Mmin(nodes[bi][2], cls); return bi; }
    const id = nodes.length;
    nodes.push([x, z, cls, [], -1, id]);
    pushMap(nodeGrid, cellKey(gx, gz), id);
    return id;
  };
  let maskedHanEdges = 0;
  const pushPair = (u, v, cls, w, arr) => {
    if (u === v || arr.length < 4) return;
    const pts = new Float32Array(arr), e0 = mkEdge(edges.length, u, v, cls, w, pts);
    if (!e0) return;
    const h = classifyHanEdge(pts);
    if (h === 2) { maskedHanEdges += 2; return; }
    const n = arr.length, rev = new Float32Array(n);
    for (let i = 0; i < n; i += 2) { rev[n - 2 - i] = arr[i]; rev[n - 1 - i] = arr[i + 1]; }
    for (const e of [e0, mkEdge(edges.length + 1, v, u, cls, w, rev)]) { e.bridge = h === 1; edges.push(e); nodes[e.u][3].push(e.id); }
  };
  for (const P of roads) {
    let run = [P[2], P[3]], u = nodeAt(P[2], P[3], P[0]);
    for (let i = 4; i + 1 < P.length; i += 2) {
      const x = P[i], z = P[i + 1];
      run.push(x, z);
      if (i + 2 >= P.length || (cellTouch.get(k4(x, z)) || 0) >= 2) {
        const v = nodeAt(x, z, P[0]);
        pushPair(u, v, P[0], P[1], run);
        u = v; run = [x, z];
      }
    }
  }
  const inCampus = (x, z) => (zones || []).some(({ poly: P }) => {
    if (!P || P.length < 6 || !pointInPoly(x, z, P)) return false;
    for (let i = 0; i < P.length; i += 2) if (segProj(x, z, P[i], P[i + 1], P[(i + 2) % P.length], P[(i + 3) % P.length])[3] <= 900) return false;
    return true;
  });
  const candNodes = [], candGrid = new Map();
  for (const n of nodes) {
    if (n[2] > 2 || n[3].length < 3 || inCampus(n[0], n[1])) continue;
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
  const clear = (px, pz) => {
    const a = poleB.get(kF(px, pz, 100));
    if (!a) return true;
    for (let q = 0; q < a.length; q += 2) { const P = roads[a[q]], i = a[q + 1]; if (segProj(px, pz, P[i], P[i + 1], P[i + 2], P[i + 3])[3] < (P[1] * 0.5 + 1.35) ** 2) return false; }
    return true;
  };
  for (const nd of candNodes) {
    if (used[nd[5]]) continue;
    let sx = nd[0], sz = nd[1], cnt = 1, maxW = 8; used[nd[5]] = 1;
    const cl = [nd];
    eachNear(candGrid, Mfloor(nd[0] / 40), Mfloor(nd[1] / 40), o => {
      if (!used[o[5]] && (o[0] - nd[0]) ** 2 + (o[1] - nd[1]) ** 2 < 1444) { used[o[5]] = 1; cl.push(o); sx += o[0]; sz += o[1]; cnt++; }
    });
    const cx = sx / cnt, cz = sz / cnt, e0 = edges[nd[3][0]], ang0 = Matan2(e0.dx0, e0.dz0), lid = lights.length;
    for (const c of cl) { c[4] = lid; for (const eid of c[3]) maxW = Mmax(maxW, edges[eid].w); }
    const hw = maxW * 0.5, bA = Mmax(10.5, hw + 2.2), bS = Mmax(7.2, hw * 0.72 + 2), heads = [];
    for (let ax = 0; ax < 2; ax++) find: for (const fl of [0, PI]) {
      const ang = ang0 + ax * (PI * 0.5) + fl, fx = Msin(ang), fz = Mcos(ang);
      for (const da of [0, 3.5, 7, 11.5]) for (const ds of [0, 3.5, 7, 10.5, 14.5]) {
        const a = bA + da, s = bS + ds, mx = cx + fx * a - fz * s, mz = cz + fz * a + fx * s;
        if (a <= 32 && s <= 28 && Mhypot(a, s) <= 36 && clear(mx, mz)) { heads.push([ax, mx, mz, ang]); break find; }
      }
    }
    lights.push([cx, cz, Msin(ang0), Mcos(ang0), hashSeed(Mround(cx), Mround(cz)) * 28, heads]);
  }
  const BUCKET = 250, edgeBuckets = new Map(), busStops = [];
  for (const e of edges) {
    const lid = nodes[e.v][4];
    if (lid >= 0) { const L = lights[lid]; e.el = lid; e.ea = Mabs(e.dx1 * L[2] + e.dz1 * L[3]) >= 0.65 ? 0 : 1; }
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
  return { nodes, edges, lights, busStops, edgeBuckets, maskedHanEdges };
}

// motion[0..13]: 0:distance 1:speed 2:dwell 3:stopCooldown 4:x 5:y 6:z 7:tx 8:tz 9:yaw 10:pitch 11:pitchRise 12:matrixPitch 13:matrixYaw
function sampleEdgeAt(e, motion, out) {
  const s = motion[0], P = e.pts, C = e.cumLen, clamped = Mmax(0, Mmin(e.L, s));
  let idx = 0;
  for (let i = 1; i < C.length; i++) { idx = i - 1; if (C[i] >= clamped) break; }
  const s0 = C[idx], seg = Mmax(0.01, C[idx + 1] - s0), t = (clamped - s0) / seg;
  const ax = P[idx * 2], az = P[idx * 2 + 1], bx = P[idx * 2 + 2], bz = P[idx * 2 + 3];
  out[0] = ax + (bx - ax) * t; out[1] = az + (bz - az) * t; out[2] = (bx - ax) / seg; out[3] = (bz - az) / seg;
  if (e.ys) { out[4] = e.ys[idx] + (e.ys[idx + 1] - e.ys[idx]) * t; out[5] = (e.ys[idx + 1] - e.ys[idx]) / seg; }
}

function signalPhaseState(L, t, ax) {
  const v = ((t + L[4]) % 28 + (ax ? 14 : 0)) % 28;
  return v < 10.5 ? 0 : v < 13.2 ? 1 : 2;
}

export function createTrafficManager({ scene, manifest, heightAt, sampleTerrainPair, coverAt, streamer, coll, st, onToast, onRideChange, busLines }) {
  if (busLines) SEOUL_BUS_LINES = busLines;
  const TM = getTrafficMeta(), graph = buildRoadGraph(manifest?.mapRoads, manifest?.places, manifest?.zones);
  const { nodes, edges, lights, busStops, edgeBuckets } = graph, ROAD_SURF_Y = TM.roadY || [];
  const motionFields = Object.fromEntries((TM.motion || []).map((name, i) => [name, { enumerable: true, get() { return this.motion[i]; }, set(v) { this.motion[i] = v; } }]));
  const _bulbs = (TM.bulbs || [0x1e242c, 0xff3b30, 0xffb703, 0x22c55e]).map(c => new THREE.Color(c));
  const roadLift = e => (e && !e.bridge ? (ROAD_SURF_Y[e.c] ?? 0.1) : 0);
  const surfY = (e, x, z, r = Infinity, tx = 0, tz = 0, cx = x, cz = z) => {
    const gh = heightAt(x, z), f = r < 1e8;
    let y = e?.bridge ? bridgeSurfaceAt(x, z, 4.7, f ? r + 2.8 : Infinity) : null;
    if (y !== null) return y;
    y = streamer?.deckHeightAt?.(cx, cz, r, 2.8, tx, tz, f && r > gh + 2 ? 7 : 1.5);
    if (y > -1e8) return y;
    y = coll?.roadAt(x, z, f ? r + 2.4 : gh + 1.5, r);
    if (!(y > -1e8)) y = gh + roadLift(e);
    return coverAt?.(x, z) === 3 && y < 5.05 ? 5.05 : y;
  };
  const vEdges = [];
  let lastVC = -1;
  const refreshViaducts = (px, pz, force) => {
    const cc = streamer?.committedCount ?? 0, had = vEdges.length;
    if (!streamer?.roadWaysAround || (!force && cc === lastVC)) return;
    lastVC = cc; vEdges.length = 0;
    for (const s of streamer.roadWaysAround(px, pz, 550)) if (s.ys && s.c <= 4 && s.w >= 4.5) for (let rev = 0; rev < 2; rev++) {
      const n = s.pts.length, pts = new Float32Array(n * 2), ys = new Float32Array(n);
      for (let i = 0; i < n; i++) { const k = rev ? n - 1 - i : i; pts[i * 2] = s.pts[k][0]; pts[i * 2 + 1] = s.pts[k][1]; ys[i] = s.ys[k]; }
      const e = mkEdge(-1 - vEdges.length, -1, -1, s.c, s.w, pts, ys);
      if (e) vEdges.push(e);
    }
    if (!force && !had && vEdges.length) for (let i = 1; i < agents.length; i += 2) if (agents[i] !== ridingAgent && !agents[i].edge?.ys) spawnAgent(agents[i], px, pz, i + 1);
  };
  const root = Object.assign(new THREE.Group(), { name: 'seoul-ai-traffic' });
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
  const busG = buildSeoulBusGeometry(), lampMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const signalPoleMat = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.42, roughness: 0.4, envMapIntensity: 1.15 });
  const glbLensMat = new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true });
  glbLensMat.onBeforeCompile = s => { if (TM.lensVert) ps(s, [['common', TM.lensVert[0]], ['begin_vertex', TM.lensVert[1]]], [['common', TM.lensFrag[0]], ['color_fragment', TM.lensFrag[1]]]); };

  const makeIM = (g, m, n, name, recv) => {
    const im = Object.assign(new THREE.InstancedMesh(g, m, n), { name, frustumCulled: false, castShadow: false });
    if (recv) im.receiveShadow = true;
    root.add(im); return im;
  };
  let glbSignalReady = false, disposed = false;
  const CAR_PALETTE = TM.carPalette || [0xf4f6f8], meshList = [], agents = [];
  for (const [k, cnt, isBus, busCat] of TM.agentSpec || []) {
    const [, cm, cc] = (TM.cars || []).find(x => x[0] === k) || [];
    const im = makeIM(isBus ? busG : parkedGeometry(cm, cc).clone(), trafficMat, cnt, 'traffic-' + k, 1);
    meshList.push(im);
    if (k !== 'taxi') {
      for (let i = 0, off = k === 'suv' ? 3 : 0; i < cnt; i++) im.setColorAt(i, _col.setHex(isBus ? (busCat === 'green' ? (i < 5 ? 0x249642 : 0xf0b200) : (i < 4 ? 0x1d56c4 : 0xd92b2b)) : CAR_PALETTE[(i + off) % CAR_PALETTE.length]));
      im.instanceColor.needsUpdate = true;
    }
    const routePool = busCat ? SEOUL_BUS_LINES[busCat] : null;
    for (let i = 0; i < cnt; i++) {
      const r = routePool?.[i % routePool.length], motion = new Float64Array(14);
      motion[8] = 1; motion[11] = motion[12] = motion[13] = NaN;
      const ag = { kind: k, slot: i, im, isBus, lineNo: r?.no || '', lineName: r?.name || '', headwayMin: r?.headwayMin || 0, edge: null, maxSpeed: isBus ? 11.5 : 13 + (i % 4) * 1.4, active: false };
      Object.defineProperty(ag, 'motion', { value: motion });
      Object.defineProperties(ag, motionFields);
      agents.push(ag);
    }
  }

  const MAX_HEADS = 40, poleMesh = makeIM(buildTrafficPoleGeometry(), signalPoleMat, MAX_HEADS, 'traffic-light-poles'), lampMesh = makeIM(new THREE.BoxGeometry(0.28, 0.26, 0.3), lampMat, MAX_HEADS * 3, 'traffic-light-lamps');
  poleMesh.count = lampMesh.count = 0;
  for (let i = 0; i < MAX_HEADS * 3; i++) lampMesh.setColorAt(i, _bulbs[0]);
  lampMesh.instanceColor.needsUpdate = true;

  loadGlbGeometries(assetUrl('models/seoul-signal.glb')).then(glb => {
    if (disposed || !glb?.Structure || !glb?.Lenses) return glb && Object.values(glb).forEach(g => g.dispose());
    poleMesh.geometry.dispose(); lampMesh.geometry.dispose();
    poleMesh.geometry = glb.Structure; lampMesh.geometry = glb.Lenses;
    lampMesh.material = glbLensMat; glbSignalReady = true;
    if (Number.isFinite(lastLightPx)) { refreshNearbyLights(lastLightPx, lastLightPz); updateLightColors(); }
  }).catch(() => {});

  const _candEdges = [], _sampleOut = new Float64Array(6), terrainPair = new Float64Array(4), headL = [], headA = new Uint8Array(MAX_HEADS);
  let simTime = 0, ridingAgent = null, lightRefreshT = 0, lastLightPx = NaN, lastLightPz = NaN, activeHeadCount = 0;
  const setM = (im, i, x, y, z, p = 0, yaw = 0, sc = _scale) => im.setMatrixAt(i, _m4.compose(_pos.set(x, y, z), _q.setFromEuler(_euler.set(p, yaw, 0)), sc));

  function pickSpawnEdge(px, pz, wantBus, salt) {
    _candEdges.length = 0;
    const d2 = e => (e.mx - px) ** 2 + (e.mz - pz) ** 2;
    if (vEdges.length && (salt & 1)) for (const e of vEdges) if ((!wantBus || e.b) && d2(e) >= 400 && d2(e) <= 230400) _candEdges.push(e);
    if (!_candEdges.length && edges.length) {
      const scan = fn => eachNear(edgeBuckets, Mfloor(px / 250), Mfloor(pz / 250), id => { const e = edges[id]; if (fn(e)) _candEdges.push(e); }, 4);
      scan(e => (!wantBus || e.b) && e.L >= 22 && d2(e) >= 5625 && d2(e) <= 1102500 && (e.bridge || coverAt?.(e.mx, e.mz) !== 3));
      if (!_candEdges.length && wantBus) scan(e => e.c <= 3 && e.L >= 20);
    }
    return _candEdges.length ? _candEdges[Mfloor(hashSeed(Mround(px) + salt * 97, Mround(pz) + salt * 53) * _candEdges.length)] : null;
  }

  function spawnAgent(ag, px, pz, salt) {
    const e = pickSpawnEdge(px, pz, ag.isBus, salt);
    if (!e) { ag.active = false; ag.edge = null; return writeInstanceMatrix(ag); }
    const m = ag.motion;
    ag.edge = e; ag.active = true; ag._u = !e.ys;
    m[0] = e.L * (0.15 + 0.65 * hashSeed(salt, e.id)); m[1] = ag.maxSpeed * 0.6; m[2] = 0; m[3] = 5; m[11] = NaN;
    updateAgentPose(ag, 1);
  }

  function chooseNextEdge(ag, cur) {
    const m = ag.motion, n = cur.pts.length, ex = cur.pts[n - 2], ez = cur.pts[n - 1], ey = cur.ys ? cur.ys[cur.ys.length - 1] : m[5];
    let best = null, bs = -Infinity;
    const tryC = (c, maxD, minDot, cy, maxDy) => {
      if (c === cur || (ag.isBus && !c.b)) return;
      const d = Mhypot(c.pts[0] - ex, c.pts[1] - ez), dot = cur.dx1 * c.dx0 + cur.dz1 * c.dz0, sc = dot - d * 0.08;
      if (d < maxD && dot > minDot && Mabs(cy - ey) <= maxDy && sc > bs) { bs = sc; best = c; }
    };
    if (cur.ys || (vEdges.length && !ag._u && m[5] > heightAt(ex, ez) + 1.8)) {
      for (const c of vEdges) tryC(c, 8, cur.ys ? 0.2 : 0.55, c.ys[0], 1.6);
      if (best || cur.ys) {
        if (!best) eachNear(edgeBuckets, Mfloor(ex / 250), Mfloor(ez / 250), id => { const c = edges[id]; tryC(c, 15, 0.35, surfY(c, c.pts[0], c.pts[1], ey, c.dx0, c.dz0), 2.2); });
        return best;
      }
    }
    const nd = nodes[cur.v];
    if (!nd?.[3].length) return null;
    for (const eid of nd[3]) {
      const c = edges[eid];
      if (c.v === cur.u && nd[3].length > 1) continue;
      let sc = cur.dx1 * c.dx0 + cur.dz1 * c.dz0 + (ag.isBus ? (c.b ? 1.8 : -1.5) : c.c <= 3 ? 0.35 : 0) + (hashSeed(c.id, ag.slot + Mfloor(simTime)) - 0.5) * 0.55;
      if (!ag._u && streamer?.deckHeightAt && Mabs(surfY(c, c.pts[0] + c.dx0 * 6, c.pts[1] + c.dz0 * 6, Infinity, c.dx0, c.dz0) - m[5]) > 2.8) sc -= 10;
      if (sc > bs) { bs = sc; best = c; }
    }
    return best;
  }

  function refreshNearbyLights(px, pz) {
    activeHeadCount = 0;
    for (let i = 0, count = 0; i < lights.length && count < 20; i++) {
      const L = lights[i], hs = L[5];
      if (!hs.length || Mhypot(L[0] - px, L[1] - pz) > 600) continue;
      for (let hi = 0; hi < hs.length && activeHeadCount < MAX_HEADS; hi++) {
        const [ax, mx, mz, yaw] = hs[hi], my = heightAt(mx, mz), h = activeHeadCount++;
        headL[h] = L; headA[h] = ax; setM(poleMesh, h, mx, my, mz, 0, yaw);
        if (glbSignalReady) lampMesh.setMatrixAt(h, _m4);
        else for (let b = 0, cY = Mcos(yaw), sY = Msin(yaw); b < 3; b++) { const lx = 1.95 + b * 0.4; setM(lampMesh, h * 3 + b, mx + lx * cY - 0.16 * sY, my + 5.45, mz - lx * sY - 0.16 * cY, 0, yaw); }
      }
      count++;
    }
    poleMesh.count = activeHeadCount; lampMesh.count = glbSignalReady ? activeHeadCount : activeHeadCount * 3;
    poleMesh.instanceMatrix.needsUpdate = lampMesh.instanceMatrix.needsUpdate = true;
  }

  function updateLightColors() {
    if (!activeHeadCount) return;
    for (let i = 0; i < activeHeadCount; i++) {
      const c = signalPhaseState(headL[i], simTime, headA[i]);
      if (glbSignalReady) lampMesh.setColorAt(i, _phases[c]);
      else for (let b = 0; b < 3; b++) lampMesh.setColorAt(i * 3 + b, _bulbs[c === 2 - b ? b + 1 : 0]);
    }
    lampMesh.instanceColor.needsUpdate = true;
  }

  function writeInstanceMatrix(ag) {
    const im = ag.im, m = ag.motion;
    if (!ag.active) { m[12] = m[13] = NaN; return setM(im, ag.slot, 0, -9999, 0, 0, 0, _zeroScale); }
    if (m[10] === m[12] && m[9] === m[13]) { const o = ag.slot * 16 + 12, a = im.instanceMatrix.array; a[o] = m[4]; a[o + 1] = m[5]; a[o + 2] = m[6]; return; }
    m[12] = m[10]; m[13] = m[9]; setM(im, ag.slot, m[4], m[5], m[6], m[10], m[9]);
  }

  function initSpawn(px, pz) {
    refreshViaducts(px, pz, 1);
    for (let i = 0; i < agents.length; i++) spawnAgent(agents[i], px, pz, i + 1);
    for (const im of meshList) im.instanceMatrix.needsUpdate = true;
    refreshNearbyLights(px, pz); updateLightColors();
  }

  function nearestBus(pos, maxDist = 200) {
    let best = null, bd = maxDist;
    for (const ag of agents) if (ag.active && ag.isBus) {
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
      st.pos.set(gx, ag.edge?.ys ? m[5] : surfY(ag.edge, gx, gz, m[5], m[7], m[8]), gz); st.vy = 0; st.onGround = true;
      onRideChange?.(false); if (!forceOff) onToast?.(fmt(T.alight, { no: ag.lineNo }));
      return false;
    }
    if (forceOff || st.mode !== 'walk') return false;
    const hit = nearestBus(st.pos, 16);
    if (!hit) { const far = nearestBus(st.pos, 600); onToast?.(far ? fmt(T.near, { no: far.lineNo, name: far.lineName, dist: Mround(far.dist), hw: far.headwayMin }) : T.none); return false; }
    ridingAgent = hit.agent; onRideChange?.(true); onToast?.(fmt(T.board, { no: ridingAgent.lineNo, name: ridingAgent.lineName }));
    return true;
  }

  const obstacleSpeed = (m, ox, oy, oz, r, sp) => {
    if (oy !== undefined && Mabs(oy - m[5]) > 3.5) return sp;
    const dx = ox - m[4], dz = oz - m[6], d = Mhypot(dx, dz);
    return d < r && d > 0.1 && (dx * m[7] + dz * m[8]) / d > 0.65 ? Mmin(sp, d < 6.5 ? 0 : (d - 5) * 1.1) : sp;
  };

  const edgeAgents = new Map(), edgeLists = [];
  function addEdgeAgent(edge, index) {
    let list = edgeAgents.get(edge);
    if (!list) {
      const slot = edgeAgents.size;
      list = edgeLists[slot] ||= [];
      list.length = 0;
      edgeAgents.set(edge, list);
    }
    let end = list.length;
    while (end > 0 && list[end - 1] > index) { list[end] = list[end - 1]; end--; }
    list[end] = index;
  }

  function advanceAgentSpeed(ag, e, dt, px, py, pz, pc) {
    const m = ag.motion;
    let sp = ag.maxSpeed;
    if (ag.isBus && e.stopS > 0 && m[3] <= 0) {
      const s = e.stopS - m[0];
      if (s >= 0 && s < 18) { if (s < 1.8) { m[2] = 3; m[3] = 28; m[1] = sp = 0; if (ag === ridingAgent) onToast?.(fmt(T.stop, { stop: e.sn, no: ag.lineNo })); } else sp = Mmin(sp, Mmax(2.5, s * 0.6)); }
    }
    if (e.el >= 0) { const rem = e.L - m[0]; if (rem > 5 && rem < 28 && signalPhaseState(lights[e.el], simTime, e.ea) !== 0) sp = rem <= 11.2 ? 0 : Mmin(sp, (rem - 10) * 0.68); }
    if (ag !== ridingAgent) { sp = obstacleSpeed(m, px, py, pz, 13, sp); if (pc) sp = obstacleSpeed(m, pc.x, pc.y, pc.z, 14, sp); }
    for (const index of edgeAgents.get(e) || []) {
      const o = agents[index];
      if (o === ag || !o.active || o.edge !== e) continue;
      const g = o.motion[0] - m[0], mg = ag.isBus || o.isBus ? 14.5 : 10.5;
      if (g > 0 && g < mg + 8) sp = g < mg ? 0 : Mmin(sp, o.motion[1]);
    }
    m[1] += (sp - m[1]) * Mmin(1, dt * (sp < m[1] ? 12 : 5.5));
    if (m[1] < 0.05 && sp === 0) m[1] = 0;
    m[0] += m[1] * dt;
  }

  function updateAgentPose(ag, near = false) {
    const m = ag.motion, e = ag.edge;
    sampleEdgeAt(e, m, _sampleOut);
    const lo = Mmin(3.1, Mmax(0.8, e.w * (e.ys && e.w < 9 ? 0.15 : 0.22))), tx = _sampleOut[2], tz = _sampleOut[3];
    const cx = _sampleOut[0], cz = _sampleOut[1], x = m[4] = cx - tz * lo, z = m[6] = cz + tx * lo;
    if (m[7] !== tx || m[8] !== tz) { m[7] = tx; m[8] = tz; m[9] = Matan2(tx, tz); }
    let rise;
    if (e.ys) { m[5] = _sampleOut[4]; rise = _sampleOut[5] * 1.8; }
    else {
      const ax = x + tx * 1.8, az = z + tz * 1.8;
      if (sampleTerrainPair && !e.bridge && !((coll || streamer) && near)) {
        terrainPair[0] = x; terrainPair[1] = z; terrainPair[2] = ax; terrainPair[3] = az; sampleTerrainPair(terrainPair);
        const l = roadLift(e); terrainPair[0] += l; terrainPair[1] += l;
      } else {
        const ref = ag._u ? Infinity : (m[5] || Infinity);
        if (ag._u && (!streamer?.isChunkLoaded || streamer.isChunkLoaded(Mfloor(x / 500), Mfloor(z / 500)))) ag._u = false;
        terrainPair[0] = surfY(e, x, z, ref, tx, tz, cx, cz);
        terrainPair[1] = surfY(e, ax, az, terrainPair[0], tx, tz, cx + tx * 1.8, cz + tz * 1.8);
      }
      m[5] = terrainPair[0]; rise = terrainPair[1] - m[5];
    }
    rise = Mmax(-0.6, Mmin(0.6, rise));
    if (m[11] !== rise) { m[11] = rise; m[10] = -Matan2(rise, 1.8); }
    writeInstanceMatrix(ag);
  }

  function update(dt, playerPos, playerCarPos) {
    uNight.value = todN();
    if (!edges.length || !playerPos || (st?.mode === 'fly' && st.flyVel?.lengthSq?.() > 784)) return;
    simTime += dt;
    const px = playerPos.x, py = playerPos.y, pz = playerPos.z;
    refreshViaducts(px, pz);
    if ((lightRefreshT += dt) >= 0.25) {
      lightRefreshT = 0;
      if (!(Mhypot(px - lastLightPx, pz - lastLightPz) <= 120)) { lastLightPx = px; lastLightPz = pz; refreshNearbyLights(px, pz); refreshViaducts(px, pz, 1); }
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
          continue;
        }
      }
      if (!ag.active || !ag.edge) continue;
      m[3] = Mmax(0, m[3] - dt);
      if (m[2] > 0) { m[2] = Mmax(0, m[2] - dt); m[1] = 0; writeInstanceMatrix(ag); }
      else {
        const e = edge;
        advanceAgentSpeed(ag, e, dt, px, py, pz, playerCarPos);
        if (m[0] >= e.L) {
          const next = chooseNextEdge(ag, e);
          if (!next) { spawnAgent(ag, px, pz, i + Mfloor(simTime * 7)); if (ag.edge && ag.edge !== e) addEdgeAgent(ag.edge, i); continue; }
          m[0] = Mmax(0, m[0] - e.L); ag.edge = next;
        }
        if (ag.edge !== e) addEdgeAgent(ag.edge, i);
        updateAgentPose(ag, d2 < 810000);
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
      let activeBuses = 0, activeCars = 0, onViaduct = 0;
      for (const a of agents) if (a.active) { a.isBus ? activeBuses++ : activeCars++; if (a.edge?.ys) onViaduct++; }
      return {
        nodes: nodes.length, edges: edges.length, viaductEdges: vEdges.length, onViaduct,
        hanBridgeEdges: edges.filter(e => e.bridge).length, hanMaskedEdges: graph.maskedHanEdges,
        lights: lights.length, activeLights: activeHeadCount >> 1, busStops: busStops.length,
        activeBuses, activeCars, riding: !!ridingAgent,
      };
    },
    dispose() {
      disposed = true; ridingAgent = null; scene.remove(root);
      const ms = [...meshList, poleMesh, lampMesh];
      for (const o of [...ms, ...new Set(ms.map(m => m.geometry)), trafficMat, signalPoleMat, lampMat, glbLensMat]) o.dispose();
    },
  };
}
