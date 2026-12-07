// 서울시 버스 노선·배차 기반 AI 시내버스 + 도로 그래프 기반 AI 차량 및 신호등 연동 (T23)
// Copy-First: yj-yu/gwanak-rpg 플릿(src/fleet/models.js parkedGeometry) 계승 + InstancedMesh 7 Draw Calls + Zero-GC 핫루프
import * as THREE from '../three-ns.js';
import { parkedGeometry } from '../fleet/models.js';
export { createStreetlights } from '../props/streetlights.js';
export { createBusStops } from '../props/bus-stops.js';
import { inHanBridgeWaterCorridor, bridgeSurfaceAt } from '../han-geo.js';
import { loadGlbGeometries } from '../glb-lite.js';
import { assetUrl } from '../streamer.js';

// [SENTINEL-10] 교량 상판 판정 횡여유: 차선 오프셋(최대 3.1m)을 감안해 상판 반폭 + 1.5m 이내만 상판 주행 인정
const BRIDGE_LAT_TOL = 1.5;
// 한강 수면 회랑을 지나는 간선: 수면 위 모든 샘플이 지형 접합 상판 위면 유지(고도 연동), 아니면 제거(물 위 주행 마스킹)
function classifyHanEdge(pts) {
  let crosses = false;
  for (let i = 0; i + 3 < pts.length; i += 2) {
    const ax = pts[i], az = pts[i + 1], bx = pts[i + 2], bz = pts[i + 3];
    const m = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 10));
    for (let k = 0; k <= m; k++) {
      const x = ax + (bx - ax) * k / m, z = az + (bz - az) * k / m;
      if (!inHanBridgeWaterCorridor(x, z)) continue;
      crosses = true;
      if (bridgeSurfaceAt(x, z, BRIDGE_LAT_TOL) === null) return 'mask';
    }
  }
  return crosses ? 'bridge' : 'land';
}

const SEOUL_BUS_LINES = {
  blue: [
    { no: '150', name: '도봉산↔시흥대로', headwayMin: 6 },
    { no: '501', name: '서울대↔종로2가', headwayMin: 7 },
    { no: '506', name: '서림동↔을지로', headwayMin: 8 },
    { no: '461', name: '장지↔여의도', headwayMin: 9 },
    { no: '152', name: '수유↔경인교대', headwayMin: 7 },
    { no: '740', name: '덕은↔삼성역', headwayMin: 8 },
  ],
  green: [
    { no: '5511', name: '서울대↔중앙대', headwayMin: 5 },
    { no: '5513', name: '서울대↔신림', headwayMin: 6 },
    { no: '5515', name: '대학동↔신림역', headwayMin: 7 },
    { no: '6515', name: '양천↔경인교대', headwayMin: 6 },
    { no: '5528', name: '가산↔사당', headwayMin: 8 },
    { no: '5516', name: '사당↔신림', headwayMin: 7 },
  ],
};

const CAR_PALETTE = [0xf4f6f8, 0xcbd5e1, 0x64748b, 0x334155, 0x1e3a8a, 0x991b1b, 0x0f766e, 0xe2e8f0];

// Zero-GC 사전 할당 스크래치 객체
const _m4 = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _pos = new THREE.Vector3();
const _scale = new THREE.Vector3(1, 1, 1);
const _zeroScale = new THREE.Vector3(0, 0, 0);
const _euler = new THREE.Euler(0, 0, 0, 'YXZ');
const _col = new THREE.Color();
const _dimBulb = new THREE.Color(0x1e242c);
const _redBulb = new THREE.Color(0xff3b30);
const _amberBulb = new THREE.Color(0xffb703);
const _greenBulb = new THREE.Color(0x22c55e);

function hashSeed(a, b) {
  let h = Math.imul((a * 73856093) ^ (b * 19349663), 2654435761);
  h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

function buildSeoulBusGeometry(isGreen) {
  const geo = parkedGeometry('shuttle').clone();
  const col = geo.attributes.color;
  if (col) {
    const target = new THREE.Color(isGreen ? 0x16803d : 0x1d4ed8);
    for (let i = 0; i < col.count; i++) {
      const r = col.getX(i), g = col.getY(i), b = col.getZ(i);
      // shuttle 원본 하단 파랑(0x304d8e) 패널만 서울 간선 블루 / 지선 그린으로 치환
      if (b > r * 2.2 && b > g * 1.45) {
        col.setXYZ(i, target.r, target.g, target.b);
      }
    }
    col.needsUpdate = true;
  }
  geo.computeBoundingSphere();
  return geo;
}

function buildTrafficPoleGeometry() {
  const parts = [];
  const pushBox = (w, h, d, x, y, z, hex) => {
    const g = new THREE.BoxGeometry(w, h, d);
    g.translate(x, y, z);
    const nonIdx = g.index ? g.toNonIndexed() : g;
    if (g.index) g.dispose();
    const n = nonIdx.attributes.position.count;
    const arr = new Float32Array(n * 3);
    _col.setHex(hex);
    for (let i = 0; i < n; i++) {
      arr[i * 3] = _col.r; arr[i * 3 + 1] = _col.g; arr[i * 3 + 2] = _col.b;
    }
    nonIdx.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    nonIdx.deleteAttribute('uv');
    parts.push(nonIdx);
  };

  pushBox(0.22, 5.7, 0.22, 0, 2.85, 0, 0x2b313a);      // 지주 기둥
  pushBox(0.38, 0.35, 0.38, 0, 0.18, 0, 0x475569);    // 기단 칼라
  pushBox(3.7, 0.16, 0.16, 1.75, 5.45, 0, 0x333a45);  // 캔틸레버 암 (+X 방향)
  pushBox(1.55, 0.48, 0.28, 2.35, 5.45, -0.04, 0x181c22); // 3색 신호등 하우징 (-Z 전면)

  let total = 0;
  for (const p of parts) total += p.attributes.position.count;
  const pos = new Float32Array(total * 3);
  const nor = new Float32Array(total * 3);
  const col = new Float32Array(total * 3);
  let off = 0;
  for (const p of parts) {
    pos.set(p.attributes.position.array, off);
    nor.set(p.attributes.normal.array, off);
    col.set(p.attributes.color.array, off);
    off += p.attributes.position.array.length;
    p.dispose();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeBoundingSphere();
  return geo;
}

// ── 도로 그래프 · 교차로 신호 · 버스 정류장 추출 ──────────────────────
export function buildRoadGraph(mapRoads, places, zones) {
  const roads = [];
  for (const r of mapRoads || []) {
    const c = r[0], w = r[1];
    if (c > 4 || c === 8 || r.length < 6) continue;
    roads.push({ c, w, pts: r });
  }

  // 1) 4m 격자 기반 공유 정점 탐지 (도로 간 교차점 분할용)
  const cellTouch = new Map();
  const cellKey = (ix, iz) => ix * 100003 + iz;
  for (let ri = 0; ri < roads.length; ri++) {
    const P = roads[ri].pts;
    const seen = new Set();
    for (let i = 2; i + 1 < P.length; i += 2) {
      const k = cellKey(Math.round(P[i] / 4), Math.round(P[i + 1] / 4));
      if (!seen.has(k)) {
        seen.add(k);
        cellTouch.set(k, (cellTouch.get(k) || 0) + 1);
      }
    }
  }

  const nodes = [];
  const nodeGrid = new Map();
  const findOrCreateNode = (x, z, cls) => {
    const gx = Math.round(x / 5), gz = Math.round(z / 5);
    let bestId = -1, bestD2 = 49; // 반경 7m 이내 스냅
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        const bucket = nodeGrid.get(cellKey(gx + dx, gz + dz));
        if (!bucket) continue;
        for (const id of bucket) {
          const nd = nodes[id];
          const d2 = (nd.x - x) ** 2 + (nd.z - z) ** 2;
          if (d2 < bestD2) { bestD2 = d2; bestId = id; }
        }
      }
    }
    if (bestId >= 0) {
      if (cls < nodes[bestId].minCls) nodes[bestId].minCls = cls;
      return bestId;
    }
    const id = nodes.length;
    nodes.push({ id, x, z, minCls: cls, outEdges: [], inEdges: [], lightId: -1 });
    const k = cellKey(gx, gz);
    let b = nodeGrid.get(k);
    if (!b) nodeGrid.set(k, b = []);
    b.push(id);
    return id;
  };

  const edges = [];
  let maskedHanEdges = 0;
  const pushDirectedEdge = (u, v, cls, width, arr) => {
    if (u === v || arr.length < 4) return;
    const nPts = arr.length >> 1;
    const pts = new Float32Array(arr);
    const cumLen = new Float32Array(nPts);
    let totalLen = 0;
    for (let i = 1; i < nPts; i++) {
      totalLen += Math.hypot(pts[i * 2] - pts[(i - 1) * 2], pts[i * 2 + 1] - pts[(i - 1) * 2 + 1]);
      cumLen[i] = totalLen;
    }
    if (totalLen < 6) return;
    const hanCls = classifyHanEdge(pts);
    if (hanCls === 'mask') { maskedHanEdges++; return; }
    const dx0 = pts[2] - pts[0], dz0 = pts[3] - pts[1];
    const l0 = Math.hypot(dx0, dz0) || 1;
    const dx1 = pts[arr.length - 2] - pts[arr.length - 4];
    const dz1 = pts[arr.length - 1] - pts[arr.length - 3];
    const l1 = Math.hypot(dx1, dz1) || 1;
    const edge = {
      id: edges.length,
      u, v, cls, width, pts, cumLen, totalLen,
      dx0: dx0 / l0, dz0: dz0 / l0,
      dx1: dx1 / l1, dz1: dz1 / l1,
      busOk: cls <= 2,
      bridge: hanCls === 'bridge',
      endLight: -1,
      endAxis: 0,
      stopS: -1,
      stopName: '',
    };
    edges.push(edge);
    nodes[u].outEdges.push(edge.id);
    nodes[v].inEdges.push(edge.id);
  };

  // 2) 교차점에서 폴리라인 분할하여 연결된 양방향 유향 그래프 구성
  for (const r of roads) {
    const P = r.pts;
    let run = [P[2], P[3]];
    let startNode = findOrCreateNode(P[2], P[3], r.c);
    for (let i = 4; i + 1 < P.length; i += 2) {
      const x = P[i], z = P[i + 1];
      run.push(x, z);
      const isLast = i + 2 >= P.length;
      const k = cellKey(Math.round(x / 4), Math.round(z / 4));
      if (isLast || (cellTouch.get(k) || 0) >= 2) {
        const endNode = findOrCreateNode(x, z, r.c);
        pushDirectedEdge(startNode, endNode, r.c, r.w, run);
        const rev = [];
        for (let q = run.length - 2; q >= 0; q -= 2) rev.push(run[q], run[q + 1]);
        pushDirectedEdge(endNode, startNode, r.c, r.w, rev);
        startNode = endNode;
        run = [x, z];
      }
    }
  }

  // 3) 주요 간선·보조도로 교차로 탐지 및 38m 클러스터링 (단일 연동 신호기, 캠퍼스 내부 제외)
  const zonePolys = (zones || []).filter(z => z.poly?.length >= 6).map(z => {
    const P = z.poly;
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (let i = 0; i < P.length; i += 2) {
      if (P[i] < x0) x0 = P[i]; if (P[i] > x1) x1 = P[i];
      if (P[i + 1] < z0) z0 = P[i + 1]; if (P[i + 1] > z1) z1 = P[i + 1];
    }
    return { P, x0, z0, x1, z1 };
  });
  const inCampusInterior = (x, z) => {
    for (const zp of zonePolys) {
      if (x < zp.x0 || x > zp.x1 || z < zp.z0 || z > zp.z1) continue;
      const P = zp.P;
      let inside = false;
      for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) {
        if ((P[i + 1] > z) !== (P[j + 1] > z) && x < ((P[j] - P[i]) * (z - P[i + 1])) / ((P[j + 1] - P[i + 1]) || 1e-9) + P[i]) inside = !inside;
      }
      if (!inside) continue;
      let minD2 = Infinity;
      for (let i = 0; i < P.length; i += 2) {
        const j = (i + 2) % P.length, dx = P[j] - P[i], dz = P[j + 1] - P[i + 1], L = dx * dx + dz * dz;
        const t = L ? Math.max(0, Math.min(1, ((x - P[i]) * dx + (z - P[i + 1]) * dz) / L)) : 0;
        const d2 = (x - P[i] - t * dx) ** 2 + (z - P[i + 1] - t * dz) ** 2;
        if (d2 < minD2) minD2 = d2;
      }
      if (minD2 > 900) return true;
    }
    return false;
  };

  const candNodes = [];
  for (const nd of nodes) {
    if (nd.minCls > 2 || nd.outEdges.length < 3 || inCampusInterior(nd.x, nd.z)) continue;
    // 교차 각도 확인 (단순 굽은 길 제외)
    let minDot = 1;
    const e0 = edges[nd.outEdges[0]];
    for (let i = 1; i < nd.outEdges.length; i++) {
      const ei = edges[nd.outEdges[i]];
      const dot = Math.abs(e0.dx0 * ei.dx0 + e0.dz0 * ei.dz0);
      if (dot < minDot) minDot = dot;
    }
    if (minDot < 0.72) candNodes.push(nd);
  }

  // 40m 공간 해시 그리드로 인접 노드 클러스터링 (O(N²) → O(N))
  const lights = [];
  const usedNode = new Uint8Array(nodes.length);
  const LCELL = 40;
  const candGrid = new Map();
  for (const nd of candNodes) {
    const k = cellKey(Math.floor(nd.x / LCELL), Math.floor(nd.z / LCELL));
    let arr = candGrid.get(k);
    if (!arr) candGrid.set(k, arr = []);
    arr.push(nd);
  }
  for (const nd of candNodes) {
    if (usedNode[nd.id]) continue;
    let sx = nd.x, sz = nd.z, cnt = 1;
    usedNode[nd.id] = 1;
    const cluster = [nd];
    const gx = Math.floor(nd.x / LCELL), gz = Math.floor(nd.z / LCELL);
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        const list = candGrid.get(cellKey(gx + dx, gz + dz));
        if (!list) continue;
        for (const other of list) {
          if (usedNode[other.id]) continue;
          const ox = other.x - nd.x, oz = other.z - nd.z;
          if (ox * ox + oz * oz < 1444) { // 38^2
            usedNode[other.id] = 1;
            cluster.push(other);
            sx += other.x; sz += other.z; cnt++;
          }
        }
      }
    }
    const cx = sx / cnt, cz = sz / cnt;
    const eRef = edges[nd.outEdges[0]];
    const axisAngle = Math.atan2(eRef.dx0, eRef.dz0);
    let maxW = 8;
    for (const cnd of cluster) {
      for (const eid of cnd.outEdges) if (edges[eid].width > maxW) maxW = edges[eid].width;
      for (const eid of cnd.inEdges) if (edges[eid].width > maxW) maxW = edges[eid].width;
    }
    const lid = lights.length;
    lights.push({
      id: lid,
      x: cx,
      z: cz,
      halfW: maxW * 0.5,
      axisAngle,
      axX: Math.sin(axisAngle),
      axZ: Math.cos(axisAngle),
      cycle: 28,
      phaseOffset: hashSeed(Math.round(cx), Math.round(cz)) * 28,
      lastState0: -1,
      heads: [],
    });
    for (const cnd of cluster) cnd.lightId = lid;
  }

  // 신호등 지주 차도 침범 방지용 100m 도로 세그먼트 그리드 -> 교차로별 안전 보도 좌표 사전 산출
  const PCELL = 100;
  const poleRoadBuckets = new Map();
  for (let ri = 0; ri < roads.length; ri++) {
    const P = roads[ri].pts;
    for (let i = 2; i + 3 < P.length; i += 2) {
      const gx0 = Math.floor((Math.min(P[i], P[i + 2]) - 24) / PCELL);
      const gx1 = Math.floor((Math.max(P[i], P[i + 2]) + 24) / PCELL);
      const gz0 = Math.floor((Math.min(P[i + 1], P[i + 3]) - 24) / PCELL);
      const gz1 = Math.floor((Math.max(P[i + 1], P[i + 3]) + 24) / PCELL);
      for (let gx = gx0; gx <= gx1; gx++) {
        for (let gz = gz0; gz <= gz1; gz++) {
          const k = cellKey(gx, gz);
          let arr = poleRoadBuckets.get(k);
          if (!arr) poleRoadBuckets.set(k, arr = []);
          arr.push(ri, i);
        }
      }
    }
  }
  const isSidewalkClear = (px, pz) => {
    const gx = Math.floor(px / PCELL), gz = Math.floor(pz / PCELL);
    const arr = poleRoadBuckets.get(cellKey(gx, gz));
    if (!arr) return true;
    for (let q = 0; q < arr.length; q += 2) {
      const r = roads[arr[q]];
      const idx = arr[q + 1];
      const P = r.pts;
      const ax = P[idx], az = P[idx + 1], bx = P[idx + 2], bz = P[idx + 3];
      const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz;
      const t = L2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / L2)) : 0;
      const d = Math.hypot(px - (ax + t * dx), pz - (az + t * dz));
      if (d < r.w * 0.5 + 1.35) return false;
    }
    return true;
  };
  const ALONG_STEPS = [0, 3.5, 7.0, 11.5];
  const SIDE_STEPS = [0, 3.5, 7.0, 10.5, 14.5];
  for (const L of lights) {
    const baseAlong = Math.max(10.5, L.halfW + 2.2);
    const baseSide = Math.max(7.2, L.halfW * 0.72 + 2.0);
    for (let ax = 0; ax < 2; ax++) {
      let placed = null;
      for (const flip of [0, Math.PI]) {
        const ang = L.axisAngle + ax * (Math.PI * 0.5) + flip;
        const fx = Math.sin(ang), fz = Math.cos(ang);
        const rx = -fz, rz = fx;
        for (const da of ALONG_STEPS) {
          const along = baseAlong + da;
          if (along > 32) break;
          for (const ds of SIDE_STEPS) {
            const side = baseSide + ds;
            if (side > 28) break;
            const mx = L.x + fx * along + rx * side;
            const mz = L.z + fz * along + rz * side;
            if (Math.hypot(mx - L.x, mz - L.z) > 36) continue;
            if (isSidewalkClear(mx, mz)) {
              placed = { axis: ax, x: mx, z: mz, yaw: Math.atan2(fx, fz) };
              break;
            }
          }
          if (placed) break;
        }
        if (placed) break;
      }
      if (placed) L.heads.push(placed);
    }
  }

  // 진입 간선에 신호등 축(0 = 주축, 1 = 교차축) 매핑
  for (const e of edges) {
    const vNode = nodes[e.v];
    if (vNode.lightId >= 0) {
      const L = lights[vNode.lightId];
      const dot = Math.abs(e.dx1 * L.axX + e.dz1 * L.axZ);
      e.endLight = L.id;
      e.endAxis = dot >= 0.65 ? 0 : 1;
    }
  }

  // 지역별 간선/전체 간선 공간 버킷 (정류장 매칭 + 리프레시 O(1) 스폰 공용)
  const BUCKET = 250;
  const edgeBuckets = new Map();
  for (const e of edges) {
    const mx = (e.pts[0] + e.pts[e.pts.length - 2]) * 0.5;
    const mz = (e.pts[1] + e.pts[e.pts.length - 1]) * 0.5;
    const k = cellKey(Math.floor(mx / BUCKET), Math.floor(mz / BUCKET));
    let arr = edgeBuckets.get(k);
    if (!arr) edgeBuckets.set(k, arr = []);
    arr.push(e.id);
  }

  // 4) 지하철역·주요 지점 주변 간선 도로에 시내버스 정류장 배치 (3×3 인접 버킷만 스캔)
  const busStops = [];
  const stationPlaces = (places || []).filter(p => p.kind === 'station' || p.kind === 'gu');
  for (const st of stationPlaces) {
    let bestEdge = null, bestS = 0, bestD = 95;
    const bx0 = Math.floor(st.x / BUCKET), bz0 = Math.floor(st.z / BUCKET);
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        const list = edgeBuckets.get(cellKey(bx0 + dx, bz0 + dz));
        if (!list) continue;
        for (const eid of list) {
          const e = edges[eid];
          if (!e.busOk || e.totalLen < 35) continue;
          const P = e.pts;
          for (let i = 0; i + 3 < P.length; i += 2) {
            const ax = P[i], az = P[i + 1], bx = P[i + 2], bz = P[i + 3];
            const ex = bx - ax, ez = bz - az, L2 = ex * ex + ez * ez;
            const t = Math.max(0, Math.min(1, L2 ? ((st.x - ax) * ex + (st.z - az) * ez) / L2 : 0));
            const px = ax + t * ex, pz = az + t * ez;
            const d = Math.hypot(px - st.x, pz - st.z);
            if (d < bestD) {
              bestD = d;
              bestEdge = e;
              bestS = e.cumLen[i >> 1] + Math.sqrt(L2) * t;
            }
          }
        }
      }
    }
    if (bestEdge && bestEdge.stopS < 0) {
      bestEdge.stopS = Math.min(bestEdge.totalLen - 18, Math.max(18, bestS));
      bestEdge.stopName = st.kind === 'station' ? `${st.name}역 정류소` : `${st.name} 정류소`;
      busStops.push({ name: bestEdge.stopName, edgeId: bestEdge.id, x: st.x, z: st.z });
    }
  }

  return { nodes, edges, lights, busStops, edgeBuckets, BUCKET, cellKey, maskedHanEdges };
}

function sampleEdgeAt(edge, motion, out) {
  const s = motion[DISTANCE];
  const P = edge.pts, C = edge.cumLen, n = C.length;
  const clamped = s <= 0 ? 0 : s >= edge.totalLen ? edge.totalLen : s;
  let idx = 0;
  for (let i = 1; i < n; i++) {
    if (C[i] >= clamped) { idx = i - 1; break; }
    idx = i - 1;
  }
  const s0 = C[idx], s1 = C[idx + 1];
  const seg = Math.max(0.01, s1 - s0);
  const t = (clamped - s0) / seg;
  const ax = P[idx * 2], az = P[idx * 2 + 1];
  const bx = P[(idx + 1) * 2], bz = P[(idx + 1) * 2 + 1];
  const tx = (bx - ax) / seg, tz = (bz - az) / seg;
  out[0] = ax + (bx - ax) * t;
  out[1] = az + (bz - az) * t;
  out[2] = tx;
  out[3] = tz;
}

// 28초 신호 주기: 0~10.5s 녹색(0), 10.5~13s 황색(1), 13~28s 적색(2)
function signalPhaseState(light, simTime, axis) {
  const t = (simTime + light.phaseOffset) % light.cycle;
  const local = axis === 0 ? t : (t + 14) % light.cycle;
  if (local < 10.5) return 0; // GREEN
  if (local < 13.2) return 1; // YELLOW
  return 2;                   // RED
}

// Keep simulation doubles unboxed and preserve the diagnostic agents API.
const AGENT_MOTION = ['s', 'speed', 'dwellT', 'stopCooldown', 'x', 'y', 'z', 'tx', 'tz', 'yaw', 'pitch'];
const [DISTANCE, SPEED, DWELL, STOP_COOLDOWN, X, Y, Z, TX, TZ, YAW, PITCH] = AGENT_MOTION.map((_, index) => index);
const PITCH_RISE = AGENT_MOTION.length;
const MATRIX_PITCH = PITCH_RISE + 1, MATRIX_YAW = MATRIX_PITCH + 1;
const motionFields = Object.fromEntries(AGENT_MOTION.map((name, index) => [name, {
  enumerable: true,
  get() { return this.motion[index]; },
  set(value) { this.motion[index] = value; },
}]));

export function createTrafficManager({ scene, manifest, heightAt, sampleTerrainPair, st, onToast, onRideChange }) {
  const graph = buildRoadGraph(manifest?.mapRoads, manifest?.places, manifest?.zones);
  // [SENTINEL-10] 교량 간선은 지형 접합 상판 고도, 그 외는 DEM 지형 고도
  const surfY = (e, x, z) => (e?.bridge ? (bridgeSurfaceAt(x, z, BRIDGE_LAT_TOL + 3.2) ?? heightAt(x, z)) : heightAt(x, z));
  const root = new THREE.Group();
  root.name = 'seoul-ai-traffic';
  scene.add(root);

  const trafficMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    metalness: 0.17,
    roughness: 0.43,
  });

  const geometries = {
    blueBus: buildSeoulBusGeometry(false),
    greenBus: buildSeoulBusGeometry(true),
    taxi: parkedGeometry('sonata', 0xf97316).clone(),
    sedan: parkedGeometry('avante', 0xf2f4f7).clone(),
    suv: parkedGeometry('tucson', 0xf2f4f7).clone(),
    pole: buildTrafficPoleGeometry(),
    lamp: new THREE.BoxGeometry(0.28, 0.26, 0.30),
  };

  const lampMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const signalPoleMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    metalness: 0.42,
    roughness: 0.40,
    envMapIntensity: 1.15,
  });
  const glbLensMat = new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true });
  glbLensMat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vSigUv;\nvarying vec3 vSigLed;\nvarying float vSigPhase;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvSigUv = uv;\nvSigLed = color.rgb;\n#ifdef USE_INSTANCING_COLOR\nvSigPhase = instanceColor.r;\n#else\nvSigPhase = 0.0;\n#endif'
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vSigUv;\nvarying vec3 vSigLed;\nvarying float vSigPhase;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float slot = floor(vSigUv.x * 6.0);
        float isRed = step(0.75, vSigPhase);
        float isAmb = step(0.25, vSigPhase) * (1.0 - isRed);
        float isGrn = 1.0 - step(0.25, vSigPhase);
        float lit = 0.0;
        if (slot < 0.5) lit = isRed;
        else if (slot < 1.5) lit = isAmb;
        else if (slot < 2.5) lit = 0.0;
        else if (slot < 3.5) lit = isGrn;
        else if (slot < 4.5) lit = 1.0 - isRed;
        else lit = isRed;
        float core = smoothstep(0.0, 0.85, vSigUv.y);
        vec3 offCol = vSigLed * mix(0.05, 0.11, core);
        vec3 onCol = vSigLed * mix(0.92, 2.10, core) + vec3(0.20) * (core * core);
        diffuseColor.rgb = mix(offCol, onCol, lit);`
      );
  };
  let glbSignalReady = false;
  let disposed = false;
  const _phaseGreen = new THREE.Color(0.0, 0.0, 0.0);
  const _phaseAmber = new THREE.Color(0.5, 0.0, 0.0);
  const _phaseRed   = new THREE.Color(1.0, 0.0, 0.0);

  const COUNTS = { blueBus: 6, greenBus: 6, taxi: 6, sedan: 8, suv: 6 };
  const meshes = {
    blueBus: new THREE.InstancedMesh(geometries.blueBus, trafficMat, COUNTS.blueBus),
    greenBus: new THREE.InstancedMesh(geometries.greenBus, trafficMat, COUNTS.greenBus),
    taxi: new THREE.InstancedMesh(geometries.taxi, trafficMat, COUNTS.taxi),
    sedan: new THREE.InstancedMesh(geometries.sedan, trafficMat, COUNTS.sedan),
    suv: new THREE.InstancedMesh(geometries.suv, trafficMat, COUNTS.suv),
  };
  const meshList = Object.values(meshes); // 고정 구성 → 매 프레임 Object.values 할당 제거

  for (const [k, im] of Object.entries(meshes)) {
    im.name = `traffic-${k}`;
    im.frustumCulled = false;
    im.castShadow = false;
    im.receiveShadow = true;
    root.add(im);
  }

  // 세단/SUV 개별 외장 도색 할당
  for (let i = 0; i < COUNTS.sedan; i++) {
    _col.setHex(CAR_PALETTE[i % CAR_PALETTE.length]);
    meshes.sedan.setColorAt(i, _col);
  }
  meshes.sedan.instanceColor.needsUpdate = true;
  for (let i = 0; i < COUNTS.suv; i++) {
    _col.setHex(CAR_PALETTE[(i + 3) % CAR_PALETTE.length]);
    meshes.suv.setColorAt(i, _col);
  }
  meshes.suv.instanceColor.needsUpdate = true;

  // 교차로 신호등 InstancedMesh (최대 20개 교차로 × 양방향 2주 = 40주, Blender 4.0 갠트리+6렌즈 업그레이드)
  const MAX_HEADS = 40;
  const poleMesh = new THREE.InstancedMesh(geometries.pole, signalPoleMat, MAX_HEADS);
  poleMesh.name = 'traffic-light-poles';
  poleMesh.frustumCulled = false;
  poleMesh.count = 0;
  root.add(poleMesh);

  const lampMesh = new THREE.InstancedMesh(geometries.lamp, lampMat, MAX_HEADS * 3);
  lampMesh.name = 'traffic-light-lamps';
  lampMesh.frustumCulled = false;
  for (let i = 0; i < MAX_HEADS * 3; i++) lampMesh.setColorAt(i, _dimBulb);
  lampMesh.instanceColor.needsUpdate = true;
  lampMesh.count = 0;
  root.add(lampMesh);

  loadGlbGeometries(assetUrl('models/seoul-signal.glb')).then((glb) => {
    if (disposed || !glb?.Structure || !glb?.Lenses) {
      if (glb) for (const g of Object.values(glb)) g.dispose();
      return;
    }
    const oldPole = geometries.pole;
    const oldLamp = geometries.lamp;
    geometries.pole = glb.Structure;
    geometries.lamp = glb.Lenses;
    poleMesh.geometry = glb.Structure;
    lampMesh.geometry = glb.Lenses;
    lampMesh.material = glbLensMat;
    glbSignalReady = true;
    oldPole.dispose();
    oldLamp.dispose();
    if (Number.isFinite(lastLightPx) && Number.isFinite(lastLightPz)) {
      refreshNearbyLights(lastLightPx, lastLightPz);
      updateLightColors();
    }
  }).catch(() => {});

  // 에이전트 풀 초기화 (프레임당 GC 할당 0건)
  const agents = [];
  const addGroupAgents = (kind, count, isBus, busCat) => {
    for (let i = 0; i < count; i++) {
      const routePool = busCat ? SEOUL_BUS_LINES[busCat] : null;
      const route = routePool ? routePool[i % routePool.length] : null;
      const motion = new Float64Array(MATRIX_YAW + 1);
      motion[TZ] = 1;
      motion[PITCH_RISE] = NaN;
      motion[MATRIX_PITCH] = NaN;
      motion[MATRIX_YAW] = NaN;
      const agent = {
        kind,
        slot: i,
        isBus,
        lineNo: route ? route.no : '',
        lineName: route ? route.name : '',
        headwayMin: route ? route.headwayMin : 0,
        edge: null,
        maxSpeed: isBus ? 11.5 : (13.0 + (i % 4) * 1.4),
        active: false,
      };
      Object.defineProperty(agent, 'motion', { value: motion });
      Object.defineProperties(agent, motionFields);
      agents.push(agent);
    }
  };
  addGroupAgents('blueBus', COUNTS.blueBus, true, 'blue');
  addGroupAgents('greenBus', COUNTS.greenBus, true, 'green');
  addGroupAgents('taxi', COUNTS.taxi, false, null);
  addGroupAgents('sedan', COUNTS.sedan, false, null);
  addGroupAgents('suv', COUNTS.suv, false, null);

  // 후보 도로 간선 검색 (스트리밍 버블 내부에서 무할당 샘플링)
  const _candEdges = [];
  const _sampleOut = new Float64Array(4);
  const terrainPair = new Float64Array(4);
  let simTime = 0;
  let ridingAgent = null;
  let lightRefreshT = 0;
  let lastLightPx = NaN, lastLightPz = NaN;
  const activeHeads = Array.from({ length: MAX_HEADS }, () => ({ light: null, axis: 0 }));
  let activeHeadCount = 0;

  function pickSpawnEdge(px, pz, wantBus, salt) {
    if (!graph.edges.length) return null;
    _candEdges.length = 0;
    const gx = Math.floor(px / graph.BUCKET);
    const gz = Math.floor(pz / graph.BUCKET);
    const span = 4; // ±1000m
    for (let dz = -span; dz <= span; dz++) {
      for (let dx = -span; dx <= span; dx++) {
        const list = graph.edgeBuckets.get(graph.cellKey(gx + dx, gz + dz));
        if (!list) continue;
        for (let i = 0; i < list.length; i++) {
          const e = graph.edges[list[i]];
          if (wantBus && !e.busOk) continue;
          if (e.totalLen < 22) continue;
          const mx = (e.pts[0] + e.pts[e.pts.length - 2]) * 0.5;
          const mz = (e.pts[1] + e.pts[e.pts.length - 1]) * 0.5;
          const dx = mx - px, dz = mz - pz;
          const distanceSquared = dx * dx + dz * dz;
          if (distanceSquared >= 75 * 75 && distanceSquared <= 1050 * 1050) _candEdges.push(e);
        }
      }
    }
    if (!_candEdges.length && wantBus) {
      // 버스 전용 간선이 드문 외곽은 보조도로(c<=3) 허용
      for (let dz = -span; dz <= span; dz++) {
        for (let dx = -span; dx <= span; dx++) {
          const list = graph.edgeBuckets.get(graph.cellKey(gx + dx, gz + dz));
          if (!list) continue;
          for (let i = 0; i < list.length; i++) {
            const e = graph.edges[list[i]];
            if (e.cls <= 3 && e.totalLen >= 20) _candEdges.push(e);
          }
        }
      }
    }
    if (!_candEdges.length) return null;
    const pick = Math.floor(hashSeed(Math.round(px) + salt * 97, Math.round(pz) + salt * 53) * _candEdges.length);
    return _candEdges[pick % _candEdges.length];
  }

  function spawnAgent(ag, px, pz, salt) {
    const e = pickSpawnEdge(px, pz, ag.isBus, salt);
    if (!e) { ag.active = false; ag.edge = null; return; }
    ag.edge = e;
    ag.motion[DISTANCE] = e.totalLen * (0.15 + 0.65 * hashSeed(salt, e.id));
    ag.motion[SPEED] = ag.maxSpeed * 0.6;
    ag.motion[DWELL] = 0;
    ag.motion[STOP_COOLDOWN] = 5;
    ag.active = true;
    sampleEdgeAt(e, ag.motion, _sampleOut);
    const laneOff = Math.min(3.1, Math.max(1.2, e.width * 0.22));
    ag.motion[X] = _sampleOut[0] - _sampleOut[3] * laneOff;
    ag.motion[Z] = _sampleOut[1] + _sampleOut[2] * laneOff;
    ag.motion[Y] = surfY(ag.edge, ag.motion[X], ag.motion[Z]);
    ag.motion[TX] = _sampleOut[2];
    ag.motion[TZ] = _sampleOut[3];
    ag.motion[YAW] = Math.atan2(ag.motion[TX], ag.motion[TZ]);
    ag.motion[PITCH] = 0;
    ag.motion[PITCH_RISE] = NaN;
  }

  function chooseNextEdge(ag, cur) {
    const nd = graph.nodes[cur.v];
    if (!nd || !nd.outEdges.length) return null;
    let best = null, bestScore = -Infinity;
    for (let i = 0; i < nd.outEdges.length; i++) {
      const cand = graph.edges[nd.outEdges[i]];
      if (cand.v === cur.u && nd.outEdges.length > 1) continue; // 막다른 길 외 유턴 방지
      const dot = cur.dx1 * cand.dx0 + cur.dz1 * cand.dz0;
      let score = dot;
      if (ag.isBus) score += cand.busOk ? 1.8 : -1.5;
      else if (cand.cls <= 3) score += 0.35;
      // 약간의 결정론적 분기
      score += (hashSeed(cand.id, ag.slot + Math.floor(simTime)) - 0.5) * 0.55;
      if (score > bestScore) { bestScore = score; best = cand; }
    }
    return best;
  }

  function refreshNearbyLights(px, pz) {
    activeHeadCount = 0;
    const maxR = 600;
    let count = 0;
    for (let i = 0; i < graph.lights.length && count < 20; i++) {
      const L = graph.lights[i];
      if (!L.heads.length) continue;
      if (Math.abs(L.x - px) > maxR || Math.abs(L.z - pz) > maxR) continue;
      if (Math.hypot(L.x - px, L.z - pz) > maxR) continue;
      // 사전 검증된 차도 외곽 보도 좌표 L.heads에 신호등 지주 배치 (Zero-GC)
      for (let hi = 0; hi < L.heads.length && activeHeadCount < MAX_HEADS; hi++) {
        const hd = L.heads[hi];
        const mx = hd.x;
        const mz = hd.z;
        const my = heightAt(mx, mz);
        const yaw = hd.yaw;
        const headIdx = activeHeadCount++;
        activeHeads[headIdx].light = L;
        activeHeads[headIdx].axis = hd.axis;

        _euler.set(0, yaw, 0);
        _q.setFromEuler(_euler);
        _pos.set(mx, my, mz);
        _m4.compose(_pos, _q, _scale);
        poleMesh.setMatrixAt(headIdx, _m4);

        if (glbSignalReady) {
          lampMesh.setMatrixAt(headIdx, _m4);
        } else {
          const cYaw = Math.cos(yaw), sYaw = Math.sin(yaw);
          for (let b = 0; b < 3; b++) {
            const lx = 1.95 + b * 0.40;
            const lz = -0.16;
            _pos.set(mx + lx * cYaw + lz * sYaw, my + 5.45, mz - lx * sYaw + lz * cYaw);
            _m4.compose(_pos, _q, _scale);
            lampMesh.setMatrixAt(headIdx * 3 + b, _m4);
          }
        }
      }
      count++;
    }
    poleMesh.count = activeHeadCount;
    poleMesh.instanceMatrix.needsUpdate = true;
    lampMesh.count = glbSignalReady ? activeHeadCount : activeHeadCount * 3;
    lampMesh.instanceMatrix.needsUpdate = true;
  }

  function updateLightColors() {
    if (!activeHeadCount) return;
    if (glbSignalReady) {
      for (let i = 0; i < activeHeadCount; i++) {
        const h = activeHeads[i];
        const stCode = signalPhaseState(h.light, simTime, h.axis);
        lampMesh.setColorAt(i, stCode === 2 ? _phaseRed : stCode === 1 ? _phaseAmber : _phaseGreen);
      }
    } else {
      for (let i = 0; i < activeHeadCount; i++) {
        const h = activeHeads[i];
        const stCode = signalPhaseState(h.light, simTime, h.axis);
        lampMesh.setColorAt(i * 3 + 0, stCode === 2 ? _redBulb : _dimBulb);
        lampMesh.setColorAt(i * 3 + 1, stCode === 1 ? _amberBulb : _dimBulb);
        lampMesh.setColorAt(i * 3 + 2, stCode === 0 ? _greenBulb : _dimBulb);
      }
    }
    if (lampMesh.instanceColor) lampMesh.instanceColor.needsUpdate = true;
  }

  function writeInstanceMatrix(ag) {
    const im = meshes[ag.kind];
    const motion = ag.motion;
    if (!ag.active) {
      motion[MATRIX_PITCH] = NaN;
      motion[MATRIX_YAW] = NaN;
      _pos.set(0, -9999, 0);
      _q.identity();
      _m4.compose(_pos, _q, _zeroScale);
      im.setMatrixAt(ag.slot, _m4);
      return;
    }
    const pitch = motion[PITCH], yaw = motion[YAW];
    if (Object.is(pitch, motion[MATRIX_PITCH]) && Object.is(yaw, motion[MATRIX_YAW])) {
      const offset = ag.slot * 16 + 12;
      const matrix = im.instanceMatrix.array;
      matrix[offset] = motion[X];
      matrix[offset + 1] = motion[Y];
      matrix[offset + 2] = motion[Z];
      return;
    }
    motion[MATRIX_PITCH] = pitch;
    motion[MATRIX_YAW] = yaw;
    _euler.set(pitch, yaw, 0);
    _q.setFromEuler(_euler);
    _pos.set(motion[X], motion[Y], motion[Z]);
    _m4.compose(_pos, _q, _scale);
    im.setMatrixAt(ag.slot, _m4);
  }

  function initSpawn(px, pz) {
    for (let i = 0; i < agents.length; i++) {
      spawnAgent(agents[i], px, pz, i + 1);
      writeInstanceMatrix(agents[i]);
    }
    for (let i = 0; i < meshList.length; i++) meshList[i].instanceMatrix.needsUpdate = true;
    refreshNearbyLights(px, pz);
    updateLightColors();
  }

  function nearestBus(pos, maxDist = 200) {
    let best = null, bd = maxDist;
    for (let i = 0; i < agents.length; i++) {
      const ag = agents[i];
      if (!ag.active || !ag.isBus) continue;
      const d = Math.hypot(ag.motion[X] - pos.x, ag.motion[Z] - pos.z);
      if (d < bd) { bd = d; best = { agent: ag, dist: d, lineNo: ag.lineNo, lineName: ag.lineName, headwayMin: ag.headwayMin }; }
    }
    return best;
  }

  function toggleBusRide(forceOff = false) {
    if (!st) return false;
    if (ridingAgent) {
      const ag = ridingAgent;
      ridingAgent = null;
      const gx = ag.motion[X] - ag.motion[TZ] * 2.5, gz = ag.motion[Z] + ag.motion[TX] * 2.5;
      st.pos.set(gx, surfY(ag.edge, gx, gz), gz);
      st.vy = 0;
      st.onGround = true;
      onRideChange?.(false);
      if (!forceOff) onToast?.(`🚶 ${ag.lineNo}번 버스에서 하차했어요`);
      return false;
    }
    if (forceOff || st.mode !== 'walk') return false;
    const hit = nearestBus(st.pos, 16);
    if (!hit) {
      const far = nearestBus(st.pos, 600);
      if (far) {
        onToast?.(`🚌 ${far.lineNo}번(${far.lineName}) ${Math.round(far.dist)}m 접근 중 · 배차 ${far.headwayMin}분 (가까이서 B 탑승)`);
      } else {
        onToast?.('🚌 주변에 운행 중인 시내버스가 없어요');
      }
      return false;
    }
    ridingAgent = hit.agent;
    onRideChange?.(true);
    onToast?.(`🚌 ${ridingAgent.lineNo}번 (${ridingAgent.lineName}) 시내버스 탑승! (B 하차)`);
    return true;
  }

  function obstacleSpeed(ag, ox, oz, radius, targetSpeed) {
    const dx = ox - ag.motion[X], dz = oz - ag.motion[Z];
    const distanceSquared = dx * dx + dz * dz;
    if (distanceSquared >= radius * radius || distanceSquared <= 0.01) return targetSpeed;
    const distance = Math.sqrt(distanceSquared);
    const forward = (dx * ag.motion[TX] + dz * ag.motion[TZ]) / distance;
    return forward > 0.65 ? Math.min(targetSpeed, distance < 6.5 ? 0 : (distance - 5) * 1.1) : targetSpeed;
  }

  function advanceAgentSpeed(ag, e, i, dt, px, pz, playerCarPos) {
    let targetSpd = ag.maxSpeed;

    // 1) 정류장 접근 정차 판정
    if (ag.isBus && e.stopS > 0 && ag.motion[STOP_COOLDOWN] <= 0) {
      const toStop = e.stopS - ag.motion[DISTANCE];
      if (toStop >= 0 && toStop < 18) {
        if (toStop < 1.8) {
          ag.motion[DWELL] = 3.0;
          ag.motion[STOP_COOLDOWN] = 28;
          ag.motion[SPEED] = 0;
          targetSpd = 0;
          if (ag === ridingAgent) onToast?.(`🚏 ${e.stopName} 정차 (${ag.lineNo}번)`);
        } else {
          targetSpd = Math.min(targetSpd, Math.max(2.5, toStop * 0.6));
        }
      }
    }

    // 2) 교차로 적색/황색 신호 정지선 준수
    if (e.endLight >= 0) {
      const rem = e.totalLen - ag.motion[DISTANCE];
      if (rem > 5 && rem < 28) {
        const stCode = signalPhaseState(graph.lights[e.endLight], simTime, e.endAxis);
        if (stCode !== 0) {
          const stopDist = rem - 10;
          if (stopDist <= 1.2) targetSpd = 0;
          else targetSpd = Math.min(targetSpd, stopDist * 0.68);
        }
      }
    }

    // 3) 전방 플레이어/차량 충돌 회피
    if (ag !== ridingAgent) {
      targetSpd = obstacleSpeed(ag, px, pz, 13, targetSpd);
      if (playerCarPos) targetSpd = obstacleSpeed(ag, playerCarPos.x, playerCarPos.z, 14, targetSpd);
    }

    // 4) 동일 간선 전방 AI 차량 추종 거리 유지
    for (let j = 0; j < agents.length; j++) {
      if (i === j) continue;
      const o = agents[j];
      if (!o.active || o.edge !== e) continue;
      const gap = o.motion[DISTANCE] - ag.motion[DISTANCE];
      const minGap = (ag.isBus || o.isBus) ? 14.5 : 10.5;
      if (gap > 0 && gap < minGap + 8) {
        if (gap < minGap) targetSpd = 0;
        else targetSpd = Math.min(targetSpd, o.motion[SPEED]);
      }
    }

    const accel = targetSpd < ag.motion[SPEED] ? 12 : 5.5;
    ag.motion[SPEED] += (targetSpd - ag.motion[SPEED]) * Math.min(1, dt * accel);
    if (ag.motion[SPEED] < 0.05 && targetSpd === 0) ag.motion[SPEED] = 0;
    ag.motion[DISTANCE] += ag.motion[SPEED] * dt;

  }

  function updateAgentPose(ag) {
    const motion = ag.motion;
    const edge = ag.edge;
    sampleEdgeAt(edge, motion, _sampleOut);
    const laneOff = Math.min(3.1, Math.max(1.2, edge.width * 0.22));
    const tx = _sampleOut[2], tz = _sampleOut[3];
    const x = _sampleOut[0] - tz * laneOff;
    const z = _sampleOut[1] + tx * laneOff;
    motion[X] = x;
    motion[Z] = z;
    if (!Object.is(motion[TX], tx) || !Object.is(motion[TZ], tz)) {
      motion[TX] = tx;
      motion[TZ] = tz;
      motion[YAW] = Math.atan2(tx, tz);
    }

    const aheadX = x + tx * 1.8, aheadZ = z + tz * 1.8;
    if (sampleTerrainPair && !edge.bridge) {
      terrainPair[0] = x; terrainPair[1] = z;
      terrainPair[2] = aheadX; terrainPair[3] = aheadZ;
      sampleTerrainPair(terrainPair);
    } else {
      terrainPair[0] = surfY(edge, x, z);
      terrainPair[1] = surfY(edge, aheadX, aheadZ);
    }
    const y = terrainPair[0];
    motion[Y] = y;
    const rise = terrainPair[1] - y;
    if (!Object.is(motion[PITCH_RISE], rise)) {
      motion[PITCH_RISE] = rise;
      motion[PITCH] = -Math.atan2(rise, 1.8);
    }
    writeInstanceMatrix(ag);

  }

  function update(dt, playerPos, playerCarPos) {
    if (!graph.edges.length || !playerPos) return;
    simTime += dt;
    const px = playerPos.x, pz = playerPos.z;

    if ((lightRefreshT += dt) >= 0.25) {
      lightRefreshT = 0;
      if (Number.isNaN(lastLightPx) || Math.hypot(px - lastLightPx, pz - lastLightPz) > 120) {
        lastLightPx = px; lastLightPz = pz;
        refreshNearbyLights(px, pz);
      }
      updateLightColors();
    }

    for (let i = 0; i < agents.length; i++) {
      const ag = agents[i];
      const dx = ag.motion[X] - px, dz = ag.motion[Z] - pz;
      if (!ag.active || !ag.edge || dx * dx + dz * dz > 1350 * 1350) {
        if (ag !== ridingAgent) {
          spawnAgent(ag, px, pz, i + 1 + Math.floor(simTime));
          writeInstanceMatrix(ag);
          continue;
        }
      }
      if (!ag.active || !ag.edge) continue;

      if (ag.motion[STOP_COOLDOWN] > 0) ag.motion[STOP_COOLDOWN] = Math.max(0, ag.motion[STOP_COOLDOWN] - dt);

      // 버스 정류장 정차 (3.0초)
      if (ag.motion[DWELL] > 0) {
        ag.motion[DWELL] = Math.max(0, ag.motion[DWELL] - dt);
        ag.motion[SPEED] = 0;
        writeInstanceMatrix(ag);
        if (ag === ridingAgent && st) {
          st.pos.set(ag.motion[X], ag.motion[Y] + 1.1, ag.motion[Z]);
          st.yaw = ag.motion[YAW];
        }
        continue;
      }

      const e = ag.edge;
      advanceAgentSpeed(ag, e, i, dt, px, pz, playerCarPos);

      if (ag.motion[DISTANCE] >= e.totalLen) {
        const next = chooseNextEdge(ag, e);
        if (!next) {
          spawnAgent(ag, px, pz, i + Math.floor(simTime * 7));
        } else {
          ag.motion[DISTANCE] = Math.max(0, ag.motion[DISTANCE] - e.totalLen);
          ag.edge = next;
        }
      }

      if (!ag.edge) continue;
      updateAgentPose(ag);

      if (ag === ridingAgent && st) {
        st.pos.set(ag.motion[X], ag.motion[Y] + 1.1, ag.motion[Z]);
        st.yaw = ag.motion[YAW];
        st.vy = 0;
        st.onGround = true;
      }
    }

    for (let i = 0; i < meshList.length; i++) meshList[i].instanceMatrix.needsUpdate = true;
  }

  if (st?.pos) initSpawn(st.pos.x, st.pos.z);

  return {
    root,
    graph,
    agents,
    update,
    nearestBus,
    toggleBusRide,
    onTeleport(pos) {
      if (ridingAgent) ridingAgent = null;
      lastLightPx = NaN;
      initSpawn(pos.x, pos.z);
    },
    get riding() { return ridingAgent ? { lineNo: ridingAgent.lineNo, lineName: ridingAgent.lineName } : null; },
    stats() {
      let activeBuses = 0, activeCars = 0;
      for (const a of agents) {
        if (!a.active) continue;
        if (a.isBus) activeBuses++;
        else activeCars++;
      }
      return {
        nodes: graph.nodes.length,
        edges: graph.edges.length,
        hanBridgeEdges: graph.edges.reduce((a, e) => a + (e.bridge ? 1 : 0), 0),
        hanMaskedEdges: graph.maskedHanEdges,
        lights: graph.lights.length,
        activeLights: activeHeadCount >> 1,
        busStops: graph.busStops.length,
        activeBuses,
        activeCars,
        riding: !!ridingAgent,
      };
    },
    dispose() {
      disposed = true;
      ridingAgent = null;
      scene.remove(root);
      for (const im of Object.values(meshes)) im.dispose();
      poleMesh.dispose();
      lampMesh.dispose();
      for (const g of Object.values(geometries)) g.dispose();
      trafficMat.dispose();
      signalPoleMat.dispose();
      lampMat.dispose();
      glbLensMat.dispose();
    },
  };
}
