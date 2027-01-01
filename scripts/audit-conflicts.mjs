// 25개 구 실청크(public/chunks/c_*.bin, 70만+ 동) 및 레거시 world.json 무충돌 감사기
// 점검: (1) 건물끼리 중심 중첩, (2) 차도(c<=4, 비고가) 1.5m 세그먼트 관통, (3) 4대 캠퍼스 침범, (4) 히어로 랜드마크 배제 반경 침범,
//       (5) [SENTINEL-11] 퇴화 슬리버(최소 폭<2.5m,면적<12㎡,두께<1.25m,고세장비) (6) HLOD 회전 사각형 정합
// 사용: node scripts/audit-conflicts.mjs [--fix] [--world-json]
import fs from 'node:fs';
import path from 'node:path';
import {
  CHUNK_SIZE, chunkCoords, chunkKey,
  encodeChunk, decodeChunk, encodeHLOD, decodeHLOD, HLOD_FLAG_YAW,
} from '../src/chunk-format.js';
import { sliverReason, minAreaRect, SLIVER_RULES } from '../src/footprint-metrics.js';
import { SEOUL_ORIGIN, SEOUL_HERO_LANDMARKS, inHeroLandmarkExclusion, overlapsHeroLandmark } from '../src/districts.js';
import { CONFLICT_CELL_M, conflictCellKey, heroConflictExclusions, indexConflictBounds, isAuditedRoad, isBridgeRoad } from './lib/conflict-geometry.mjs';
import { centresOverlap, carriageIndex, carriageFraction, isOnCarriageway, isHiddenFootprint, propHostTest } from './lib/carriageway-buildings.mjs';
import './lib/world-static.mjs'; // [JS-DIET] SEOUL_HERO_LANDMARKS ← public/data/world-static.json

const FIX = process.argv.includes('--fix');
const FORCE_WORLD_JSON = process.argv.includes('--world-json');
const CHUNKS_DIR = 'public/chunks';
const MANIFEST_PATH = path.join(CHUNKS_DIR, 'manifest.json');

const pip = (x, z, P) => {
  let c = false;
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) {
    const xi = P[i], zi = P[i + 1], xj = P[j], zj = P[j + 1];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / ((zj - zi) || 1e-9) + xi) c = !c;
  }
  return c;
};
const segDist = (px, pz, ax, az, bx, bz) => {
  const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz;
  const t = L ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / L)) : 0;
  return Math.hypot(px - ax - t * dx, pz - az - t * dz);
};
const polyEdgeDist = (px, pz, P) => {
  let best = Infinity;
  for (let i = 0; i < P.length; i += 2) {
    const j = (i + 2) % P.length;
    const d = segDist(px, pz, P[i], P[i + 1], P[j], P[j + 1]);
    if (d < best) best = d;
  }
  return best;
};
const area = P => {
  let s = 0;
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) {
    s += P[j] * P[i + 1] - P[i] * P[j + 1];
  }
  return Math.abs(s * 0.5);
};

async function auditChunks() {
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
  const origin = manifest.origin || SEOUL_ORIGIN;
  const chunkEntries = Object.entries(manifest.chunks || {});
  const decodedByKey = new Map();

  // 캠퍼스 경계 폴리곤 (manifest.zones + public/zones/*.json 폴백)
  const campusZones = [];
  for (const z of manifest.zones || []) {
    let poly = z.poly;
    if ((!poly || poly.length < 6) && fs.existsSync(path.join('public/zones', `${z.id}.json`))) {
      const doc = JSON.parse(fs.readFileSync(path.join('public/zones', `${z.id}.json`), 'utf8'));
      if (doc.origin && doc.poly?.length >= 6) {
        const [lon0, lat0] = doc.origin;
        const lkx = 111320 * Math.cos((lat0 * Math.PI) / 180), lkz = 111327.28;
        const ox = (lon0 - origin.lon) * origin.kx, oz = -(lat0 - origin.lat) * origin.kz;
        const sx = lkx / origin.kx, sz = lkz / origin.kz;
        poly = [];
        for (let i = 0; i < doc.poly.length; i += 2) poly.push(ox + doc.poly[i] * sx, oz + doc.poly[i + 1] * sz);
      }
    }
    if (!poly || poly.length < 6) continue;
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (let i = 0; i < poly.length; i += 2) {
      if (poly[i] < x0) x0 = poly[i]; if (poly[i] > x1) x1 = poly[i];
      if (poly[i + 1] < z0) z0 = poly[i + 1]; if (poly[i + 1] > z1) z1 = poly[i + 1];
    }
    campusZones.push({ id: z.id, name: z.name, poly, x0, z0, x1, z1 });
  }
  const inCampus = (x, z, edgePad = 0) => {
    for (const cz of campusZones) {
      if (x < cz.x0 || x > cz.x1 || z < cz.z0 || z > cz.z1) continue;
      if (pip(x, z, cz.poly)) {
        if (edgePad <= 0 || polyEdgeDist(x, z, cz.poly) > edgePad) return cz.id;
      }
    }
    return null;
  };

  // 히어로 랜드마크 배제 반경 (원 또는 회전 타원)
  const lmExclusions = heroConflictExclusions(origin, SEOUL_HERO_LANDMARKS);

  // 1) 모든 청크 디코딩 및 전역 30m 공간 해시 구축
  const G = CONFLICT_CELL_M;
  const grid = new Map();
  const gKey = conflictCellKey;

  const B = [];
  let totalRoads = 0;
  for (const [ck, meta] of chunkEntries) {
    const raw = fs.readFileSync(path.join(CHUNKS_DIR, meta.file));
    const dec = decodeChunk(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));
    decodedByKey.set(ck, { ck, meta, dec });
    totalRoads += dec.roads.length;
    for (let bi = 0; bi < dec.buildings.length; bi++) {
      const b = dec.buildings[bi];
      const P = b.pts;
      let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity, cx = 0, cz = 0;
      for (let k = 0; k < P.length; k += 2) {
        const px = P[k], pz = P[k + 1];
        if (px < x0) x0 = px; if (px > x1) x1 = px;
        if (pz < z0) z0 = pz; if (pz > z1) z1 = pz;
        cx += px; cz += pz;
      }
      const n = P.length / 2;
      const rec = { id: B.length, ck, bi, h: b.h, k: b.k, flags: b.flags, P, x0, z0, x1, z1, cx: cx / n, cz: cz / n, A: area(P) };
      B.push(rec);
      indexConflictBounds(grid, rec);
    }
  }

  // 2) 건물 간 중심 중첩 검사 (청크 내 + 청크 경계 교차)
  const bb = [];
  for (const a of B) {
    const seen = new Set();
    for (let i = Math.floor(a.x0 / G); i <= Math.floor(a.x1 / G); i++) {
      for (let j = Math.floor(a.z0 / G); j <= Math.floor(a.z1 / G); j++) {
        for (const o of grid.get(gKey(i, j)) || []) {
          if (o.id <= a.id || seen.has(o.id)) continue;
          seen.add(o.id);
          if (o.x1 < a.x0 || o.x0 > a.x1 || o.z1 < a.z0 || o.z0 > a.z1) continue;
          if (centresOverlap(a, o)) {
            bb.push({
              a: a.id, b: o.id,
              chunks: [a.ck, o.ck],
              at: [Math.round(a.cx), Math.round(a.cz)],
              areas: [Math.round(a.A), Math.round(o.A)],
            });
          }
        }
      }
    }
  }

  // 3) 차도(c<=4) 1.5m 세그먼트 샘플링 관통 검사
  const br = [];
  const hitRoadIds = new Set();
  for (const { ck, dec } of decodedByKey.values()) {
    for (let ri = 0; ri < dec.roads.length; ri++) {
      const r = dec.roads[ri];
      if (!isAuditedRoad(r)) continue;
      const isBridge = isBridgeRoad(r);
      const P = r.pts;
      for (let k = 0; k + 3 < P.length; k += 2) {
        const ax = P[k], az = P[k + 1], bx = P[k + 2], bz = P[k + 3];
        const rx0 = Math.min(ax, bx), rx1 = Math.max(ax, bx);
        const rz0 = Math.min(az, bz), rz1 = Math.max(az, bz);
        const L = Math.hypot(bx - ax, bz - az);
        const n = Math.max(1, Math.ceil(L / 1.5));
        const seen = new Set();
        for (let i = Math.floor(rx0 / G); i <= Math.floor(rx1 / G); i++) {
          for (let j = Math.floor(rz0 / G); j <= Math.floor(rz1 / G); j++) {
            for (const o of grid.get(gKey(i, j)) || []) {
              if (seen.has(o.id) || o.x1 < rx0 || o.x0 > rx1 || o.z1 < rz0 || o.z0 > rz1) continue;
              seen.add(o.id);
              if (o._hitKey === `${ck}:${ri}`) continue;
              for (let s = 0; s <= n; s++) {
                const x = ax + (bx - ax) * (s / n);
                const z = az + (bz - az) * (s / n);
                if (x < o.x0 || x > o.x1 || z < o.z0 || z > o.z1) continue;
                if (pip(x, z, o.P)) {
                  o._hitKey = `${ck}:${ri}`;
                  br.push({
                    building: o.id, chunk: o.ck, roadChunk: ck, roadIdx: ri,
                    cls: r.c, bridge: isBridge, at: [Math.round(x), Math.round(z)],
                  });
                  if (!isBridge) hitRoadIds.add(o.id);
                  break;
                }
              }
            }
          }
        }
      }
    }
  }
  const nonBridgeRoadConflicts = br.filter(x => !x.bridge).length;

  // 3b) 차로 위 건물: 중심선 관통(3)이 놓치는 가장자리 차로 위 상자. 규칙은 scripts/lib/carriageway-buildings.mjs,
  //     --fix 대신 scripts/hide-carriageway-buildings.mjs 가 건물 순번을 유지한 채 숨긴다.
  const cwGrid = carriageIndex([...decodedByKey.values()].map(d => d.dec.roads));
  const cw = [], hostsProp = propHostTest(process.cwd(), origin);
  for (const b of B) {
    const f = carriageFraction(cwGrid, b.P);
    if (f && isOnCarriageway(f, b.h) && !hostsProp(b.P)) cw.push({ building: b.id, chunk: b.ck, h: +b.h.toFixed(1), A: Math.round(b.A), f: +f.toFixed(2), at: [Math.round(b.cx), Math.round(b.cz)] });
  }

  // 4) 캠퍼스 침범 & 히어로 랜드마크 배제 반경 검사
  const bc = [];
  const lmc = [];
  for (const b of B) {
    // Same point-only records as the worker and the sliver check below.
    // Keep them in B so the building ids in reports and --fix stay stable.
    if (isHiddenFootprint(b.P)) continue;
    const czId = inCampus(b.cx, b.cz, 0);
    if (czId) bc.push({ building: b.id, chunk: b.ck, zone: czId, at: [Math.round(b.cx), Math.round(b.cz)] });
    for (const lm of lmExclusions) {
      if (overlapsHeroLandmark(lm, b.cx, b.cz, b.P, b.x0, b.z0, b.x1, b.z1)) {
        lmc.push({ building: b.id, chunk: b.ck, landmark: lm.id, at: [Math.round(b.cx), Math.round(b.cz)] });
        break;
      }
    }
  }

  // 4b) [SENTINEL-11] 퇴화 슬리버 (Overture/청크 경계 클리핑 파편: 종이장 벽판,바늘 기둥), 근거: 풋프린트 형상만으로 판정, 추정 보정 없이 제거 대상으로 분류
  const sl = [];
  const slByReason = {};
  for (const b of B) {
    // 역 출구로 바꾼 상자(scripts/build-station-exits.mjs): 꼭짓점을 한 점으로 모아 숨긴 것이라 파편이 아님
    if (isHiddenFootprint(b.P)) continue;
    const reason = sliverReason(b.P, b.h);
    if (!reason) continue;
    sl.push({ building: b.id, chunk: b.ck, reason, h: +b.h.toFixed(1), A: +b.A.toFixed(1), at: [Math.round(b.cx), Math.round(b.cz)] });
    slByReason[reason] = (slByReason[reason] || 0) + 1;
  }

  // 4c) HLOD 회전 사각형 플래그 (구형 축정렬 AABB 블록이면 --fix에서 재정합)
  let hlodNeedsOrient = false;
  if (manifest.hlod?.file && fs.existsSync(path.join('public', manifest.hlod.file))) {
    const hr = fs.readFileSync(path.join('public', manifest.hlod.file));
    hlodNeedsOrient = (hr.readUInt16LE(6) & HLOD_FLAG_YAW) === 0;
  }

  const rc = [];
  for (const { ck, dec } of decodedByKey.values()) {
    for (let ri = 0; ri < dec.roads.length; ri++) {
      const r = dec.roads[ri];
      for (let k = 0; k < r.pts.length; k += 2) {
        const czId = inCampus(r.pts[k], r.pts[k + 1], 0.25);
        if (czId) {
          rc.push({ chunk: ck, roadIdx: ri, cls: r.c, zone: czId });
          break;
        }
      }
    }
  }

  // 5) 고아 상가 간판 검사 (반경 16m 이내 건물 부재, 캠퍼스 내부, 랜드마크 배제 반경 내부)
  const orphanSignsByChunk = new Map();
  let totalSigns = 0, orphanSignCount = 0;
  for (const [ck, meta] of chunkEntries) {
    if (!meta.sFile) continue;
    const sPath = path.join(CHUNKS_DIR, meta.sFile);
    if (!fs.existsSync(sPath)) continue;
    const arr = JSON.parse(fs.readFileSync(sPath, 'utf8'));
    totalSigns += arr.length;
    const badIdx = new Set();
    for (let si = 0; si < arr.length; si++) {
      const [sx, sz] = arr[si];
      let bad = !!inCampus(sx, sz, 0);
      if (!bad) {
        for (const lm of lmExclusions) {
          if (inHeroLandmarkExclusion(lm, sx, sz)) { bad = true; break; }
        }
      }
      if (!bad) {
        let hasBldg = false;
        for (let i = Math.floor((sx - 14) / G); i <= Math.floor((sx + 14) / G) && !hasBldg; i++) {
          for (let j = Math.floor((sz - 14) / G); j <= Math.floor((sz + 14) / G); j++) {
            for (const o of grid.get(gKey(i, j)) || []) {
              if (sx < o.x0 - 12.5 || sx > o.x1 + 12.5 || sz < o.z0 - 12.5 || sz > o.z1 + 12.5) continue;
              if (pip(sx, sz, o.P)) { hasBldg = true; break; }
              const P = o.P;
              for (let k = 0, n = P.length >> 1, p = n - 1; k < n; p = k++) {
                const ax = P[p * 2], az = P[p * 2 + 1], bx = P[k * 2], bz = P[k * 2 + 1];
                const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1;
                const t = Math.max(0, Math.min(1, ((sx - ax) * dx + (sz - az) * dz) / L));
                if (Math.hypot(sx - ax - t * dx, sz - az - t * dz) <= 12.5) { hasBldg = true; break; }
              }
              if (hasBldg) break;
            }
            if (hasBldg) break;
          }
        }
        if (!hasBldg) bad = true;
      }
      if (bad) { badIdx.add(si); orphanSignCount++; }
    }
    if (badIdx.size) orphanSignsByChunk.set(ck, badIdx);
  }

  const out = {
    generated: new Date().toISOString(),
    source: CHUNKS_DIR,
    chunks: chunkEntries.length,
    buildings: B.length,
    roads: totalRoads,
    signs: totalSigns,
    buildingOverlap: bb.length,
    buildingOnRoad: br.length,
    buildingOnRoadNonBridge: nonBridgeRoadConflicts,
    buildingOnCarriageway: cw.length,
    campusBuildings: bc.length,
    campusRoads: rc.length,
    landmarkBuildings: lmc.length,
    orphanSigns: orphanSignCount,
    slivers: sl.length,
    sliversByReason: slByReason,
    sliverRules: SLIVER_RULES,
    hlodOriented: !hlodNeedsOrient,
  };
  console.log(out);
  fs.mkdirSync('audit', { recursive: true });
  fs.writeFileSync('audit/conflicts.json', JSON.stringify({
    ...out,
    list: {
      bb,
      br: br.slice(0, 500),
      brTruncated: br.length > 500 ? br.length - 500 : 0,
      bc,
      rc,
      lmc,
      cw: cw.slice(0, 500),
      slivers: sl.slice(0, 500),
      sliversTruncated: sl.length > 500 ? sl.length - 500 : 0,
    },
  }, null, 1));

  if (FIX && (bb.length > 0 || nonBridgeRoadConflicts > 0 || bc.length > 0 || rc.length > 0 || lmc.length > 0 || orphanSignCount > 0 || sl.length > 0 || hlodNeedsOrient)) {
    const dropIds = new Set();
    for (const x of bb) {
      const a = B[x.a], b = B[x.b];
      dropIds.add(a.A < b.A ? a.id : b.id);
    }
    for (const bid of hitRoadIds) dropIds.add(bid);
    for (const x of bc) dropIds.add(x.building);
    for (const x of lmc) dropIds.add(x.building);
    for (const x of sl) dropIds.add(x.building);

    const dropByChunk = new Map();
    const droppedRecords = [];
    for (const bid of dropIds) {
      const rec = B[bid];
      droppedRecords.push(rec);
      let s = dropByChunk.get(rec.ck);
      if (!s) dropByChunk.set(rec.ck, s = new Set());
      s.add(rec.bi);
    }

    const fixRoadChunkSet = new Set(rc.map(x => x.chunk));
    const dirtyChunks = new Set([...dropByChunk.keys(), ...fixRoadChunkSet]);

    for (const ck of dirtyChunks) {
      const { meta, dec } = decodedByKey.get(ck);
      const dropBi = dropByChunk.get(ck);
      const keptB = dropBi
        ? dec.buildings.filter((_, bi) => !dropBi.has(bi))
        : dec.buildings;

      let keptR = dec.roads;
      if (fixRoadChunkSet.has(ck)) {
        const nextR = [];
        for (const r of dec.roads) {
          let run = [];
          const flush = () => {
            if (run.length >= 4) nextR.push({ c: r.c, w: r.w, flags: r.flags, pts: run });
            run = [];
          };
          for (let k = 0; k < r.pts.length; k += 2) {
            const px = r.pts[k], pz = r.pts[k + 1];
            if (inCampus(px, pz, 0)) flush();
            else run.push(px, pz);
          }
          flush();
        }
        keptR = nextR;
      }

      const buf = encodeChunk(dec.tx, dec.tz, keptB, keptR);
      fs.writeFileSync(path.join(CHUNKS_DIR, meta.file), Buffer.from(buf));
      let maxH = 0;
      for (const b of keptB) if (b.h > maxH) maxH = b.h;
      manifest.chunks[ck] = {
        ...meta,
        bytes: buf.byteLength,
        b: keptB.length,
        r: keptR.length,
        maxH: Math.round(maxH),
      };
    }

    // HLOD 동기화: 삭제된 건물이 hlod.bin에 있으면 함께 제거
    if (manifest.hlod?.file && fs.existsSync(path.join('public', manifest.hlod.file))) {
      const hlodPath = path.join('public', manifest.hlod.file);
      const hRaw = fs.readFileSync(hlodPath);
      const hBlocks = decodeHLOD(hRaw.buffer.slice(hRaw.byteOffset, hRaw.byteOffset + hRaw.byteLength));
      const dropGrid = new Map();
      for (const d of droppedRecords) {
        const k = chunkKey(...chunkCoords(d.cx, d.cz));
        let arr = dropGrid.get(k);
        if (!arr) dropGrid.set(k, arr = []);
        arr.push(d);
      }
      const filtered = hBlocks.filter(hb => {
        const cands = dropGrid.get(chunkKey(...chunkCoords(hb.cx, hb.cz)));
        if (!cands) return true;
        for (const d of cands) {
          if (Math.hypot(hb.cx - d.cx, hb.cz - d.cz) < 1.0 && Math.abs(hb.h - d.h) < 0.2) return false;
        }
        return true;
      });
      // [SENTINEL-11] 잔존 블록을 원 건물 풋프린트의 회전 최소 외접 사각형으로 재정합 (축정렬 AABB 과대 프리즘 제거)
      let oriented = 0;
      const keptHlod = filtered.map(hb => {
        let best = null;
        for (let i = Math.floor((hb.cx - 2) / G); i <= Math.floor((hb.cx + 2) / G); i++) {
          for (let j = Math.floor((hb.cz - 2) / G); j <= Math.floor((hb.cz + 2) / G); j++) {
            for (const o of grid.get(gKey(i, j)) || []) {
              if (dropIds.has(o.id)) continue;
              const dd = Math.hypot(o.cx - hb.cx, o.cz - hb.cz);
              if (dd < 1.0 && Math.abs(o.h - hb.h) < 0.2 && (!best || dd < best.dd)) best = { dd, o };
            }
          }
        }
        if (!best) return { ...hb, yaw: hb.yaw || 0 };
        const r = minAreaRect(best.o.P);
        oriented++;
        return { ...hb, w: Math.max(4, Math.min(120, r.w)), d: Math.max(4, Math.min(120, r.d)), yaw: r.yaw };
      });
      if (keptHlod.length !== hBlocks.length || hlodNeedsOrient || oriented > 0) {
        const hBuf = encodeHLOD(keptHlod);
        fs.writeFileSync(hlodPath, Buffer.from(hBuf));
        manifest.hlod.blocks = keptHlod.length;
        manifest.hlod.bytes = hBuf.byteLength;
        manifest.stats.hlodBlocks = keptHlod.length;
        manifest.stats.hlodBytes = hBuf.byteLength;
        console.log(`fix: hlod ${hBlocks.length} -> ${keptHlod.length} blocks (oriented ${oriented})`);
      }
    }

    // 고아 상가 간판 정리 (dropIds 반영해 재검증 후 s_*.json & manifest 갱신)
    let removedSigns = 0;
    for (const [ck, meta] of chunkEntries) {
      if (!meta.sFile) continue;
      if (!orphanSignsByChunk.has(ck) && dropIds.size === 0) continue;
      const sPath = path.join(CHUNKS_DIR, meta.sFile);
      if (!fs.existsSync(sPath)) {
        delete manifest.chunks[ck].sFile;
        delete manifest.chunks[ck].s;
        continue;
      }
      const arr = JSON.parse(fs.readFileSync(sPath, 'utf8'));
      const kept = [];
      for (const s of arr) {
        const [sx, sz] = s;
        let bad = !!inCampus(sx, sz, 0);
        if (!bad) {
          for (const lm of lmExclusions) {
            if (inHeroLandmarkExclusion(lm, sx, sz)) { bad = true; break; }
          }
        }
        if (!bad) {
          let hasBldg = false;
          for (let i = Math.floor((sx - 14) / G); i <= Math.floor((sx + 14) / G) && !hasBldg; i++) {
            for (let j = Math.floor((sz - 14) / G); j <= Math.floor((sz + 14) / G); j++) {
              for (const o of grid.get(gKey(i, j)) || []) {
                if (dropIds.has(o.id)) continue;
                if (sx < o.x0 - 12.5 || sx > o.x1 + 12.5 || sz < o.z0 - 12.5 || sz > o.z1 + 12.5) continue;
                if (pip(sx, sz, o.P)) { hasBldg = true; break; }
                const P = o.P;
                for (let k = 0, n = P.length >> 1, p = n - 1; k < n; p = k++) {
                  const ax = P[p * 2], az = P[p * 2 + 1], bx = P[k * 2], bz = P[k * 2 + 1];
                  const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1;
                  const t = Math.max(0, Math.min(1, ((sx - ax) * dx + (sz - az) * dz) / L));
                  if (Math.hypot(sx - ax - t * dx, sz - az - t * dz) <= 12.5) { hasBldg = true; break; }
                }
                if (hasBldg) break;
              }
              if (hasBldg) break;
            }
          }
          if (!hasBldg) bad = true;
        }
        if (bad) removedSigns++;
        else kept.push(s);
      }
      if (kept.length !== arr.length) {
        if (kept.length > 0) {
          fs.writeFileSync(sPath, JSON.stringify(kept));
          manifest.chunks[ck].s = kept.length;
        } else {
          fs.unlinkSync(sPath);
          delete manifest.chunks[ck].sFile;
          delete manifest.chunks[ck].s;
        }
      }
    }

    // manifest 통계 재집계
    let sumB = 0, sumR = 0, sumBytes = 0, sumSigns = 0;
    for (const meta of Object.values(manifest.chunks)) {
      sumB += meta.b;
      sumR += meta.r;
      sumBytes += meta.bytes;
      sumSigns += meta.s || 0;
    }
    const spawn = (manifest.places || []).find(p => p.name === '서울대입구') || { x: 0, z: 0 };
    const [stx, stz] = chunkCoords(spawn.x, spawn.z);
    let init3x3 = 0;
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        const m = manifest.chunks[chunkKey(stx + dx, stz + dz)];
        if (m) init3x3 += m.bytes;
      }
    }
    manifest.stats.buildings = sumB;
    manifest.stats.roads = sumR;
    manifest.stats.signs = sumSigns;
    manifest.stats.totalChunkBytes = sumBytes;
    manifest.stats.initial3x3Bytes = init3x3;
    manifest.stats.initialBootBytes = init3x3 + (manifest.stats.initialTerrainBytes || 0) + (manifest.hlod?.bytes || 0);
    fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest));
    console.log(`fix: updated ${dirtyChunks.size} chunks, removed ${dropIds.size} buildings -> ${sumB.toLocaleString()} clean buildings, pruned ${removedSigns} orphan signs -> ${sumSigns.toLocaleString()} clean signs`);
  }

  const rev = 'seoul-' + (process.env.REV || 'local');
  const inv = [
    ...chunkEntries.map(([ck, meta]) => ({
      id: `chunk:${ck}`, kind: 'chunk', revision: rev,
      buildings: meta.b, roads: meta.r, maxH: meta.maxH,
      center_xz: [meta.tx * CHUNK_SIZE + CHUNK_SIZE * 0.5, meta.tz * CHUNK_SIZE + CHUNK_SIZE * 0.5],
    })),
    ...campusZones.map(z => ({ id: `campus:${z.id}`, kind: 'campus', revision: rev, name: z.name })),
    ...lmExclusions.map(l => ({ id: `landmark:${l.id}`, kind: 'landmark', revision: rev, center_xz: [Math.round(l.x), Math.round(l.z)] })),
  ];
  fs.writeFileSync('audit/inventory.json', JSON.stringify(inv));

  const hasConflict = bb.length > 0 || nonBridgeRoadConflicts > 0 || cw.length > 0 || bc.length > 0 || rc.length > 0 || lmc.length > 0 || orphanSignCount > 0 || sl.length > 0 || hlodNeedsOrient;
  if (!FIX && hasConflict) {
    console.error(
      `[FAIL] 25-gu chunk conflict audit failed: slivers=${sl.length}, hlodOriented=${!hlodNeedsOrient}, buildingOverlap=${bb.length}, ` +
      `buildingOnRoadNonBridge=${nonBridgeRoadConflicts}, buildingOnCarriageway=${cw.length}, campusBuildings=${bc.length}, ` +
      `campusRoads=${rc.length}, landmarkBuildings=${lmc.length}, orphanSigns=${orphanSignCount}`
    );
    if (cw.length) console.error('[FAIL] 차로 위 건물: node scripts/hide-carriageway-buildings.mjs 로 숨긴 뒤 다시 감사하세요');
    process.exit(1);
  }
}

function auditLegacyWorldJson() {
  const WORLD_PATH = fs.existsSync('data/world.json') ? 'data/world.json' : 'public/data/world.json';
  if (!fs.existsSync(WORLD_PATH)) {
    console.error('Missing world.json (checked data/world.json and public/data/world.json)');
    process.exit(1);
  }
  const W = JSON.parse(fs.readFileSync(WORLD_PATH, 'utf8'));
  const B = W.b.map((a, i) => {
    const P = a.slice(2);
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity, cx = 0, cz = 0;
    for (let k = 0; k < P.length; k += 2) {
      x0 = Math.min(x0, P[k]); x1 = Math.max(x1, P[k]);
      z0 = Math.min(z0, P[k + 1]); z1 = Math.max(z1, P[k + 1]);
      cx += P[k]; cz += P[k + 1];
    }
    const n = P.length / 2;
    return { i, P, x0, z0, x1, z1, cx: cx / n, cz: cz / n, A: area(P), src: i < W.bml ? 'osm' : 'overture', h: a[0] };
  });
  const G = 25, grid = new Map(), key = (i, j) => i * 100003 + j;
  const add = (o, x0, z0, x1, z1) => { for (let i = Math.floor(x0 / G); i <= Math.floor(x1 / G); i++) for (let j = Math.floor(z0 / G); j <= Math.floor(z1 / G); j++) { const k = key(i, j); (grid.get(k) || grid.set(k, []).get(k)).push(o); } };
  const near = (x0, z0, x1, z1) => { const s = new Set(); for (let i = Math.floor(x0 / G); i <= Math.floor(x1 / G); i++) for (let j = Math.floor(z0 / G); j <= Math.floor(z1 / G); j++) for (const o of grid.get(key(i, j)) || []) s.add(o); return s; };
  for (const b of B) add(b, b.x0, b.z0, b.x1, b.z1);

  const probes = b => { const out = [[b.cx, b.cz]]; for (let k = 0; k < b.P.length; k += 2) { out.push([b.P[k], b.P[k + 1]]); const n = (k + 2) % b.P.length; out.push([(b.P[k] + b.P[n]) / 2, (b.P[k + 1] + b.P[n + 1]) / 2]); } return out; };
  const bb = [];
  for (const a of B) for (const o of near(a.x0, a.z0, a.x1, a.z1)) {
    if (o.i <= a.i || o.x1 < a.x0 || o.x0 > a.x1 || o.z1 < a.z0 || o.z0 > a.z1) continue;
    let inside = 0; for (const [x, z] of probes(a)) if (pip(x, z, o.P)) inside++;
    for (const [x, z] of probes(o)) if (pip(x, z, a.P)) inside++;
    if (inside >= 3 || pip(a.cx, a.cz, o.P) || pip(o.cx, o.cz, a.P)) bb.push({ a: a.i, b: o.i, src: a.src + '/' + o.src, at: [Math.round(a.cx), Math.round(a.cz)], areas: [Math.round(a.A), Math.round(o.A)] });
  }
  const roads = W.r.map((a, i) => ({ i, c: a[0], w: a[1], bridge: a[2] & 1, P: a.slice(3) }));
  const br = [];
  for (const r of roads) {
    if (r.c > 4) continue;
    for (let k = 0; k + 3 < r.P.length; k += 2) {
      const ax = r.P[k], az = r.P[k + 1], bx = r.P[k + 2], bz = r.P[k + 3], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / 1.5));
      for (const o of near(Math.min(ax, bx), Math.min(az, bz), Math.max(ax, bx), Math.max(az, bz))) {
        if (o._hitRoad === r.i) continue;
        for (let s = 0; s <= n; s++) { const x = ax + (bx - ax) * s / n, z = az + (bz - az) * s / n; if (x < o.x0 || x > o.x1 || z < o.z0 || z > o.z1) continue; if (pip(x, z, o.P)) { o._hitRoad = r.i; br.push({ building: o.i, src: o.src, road: r.i, cls: r.c, bridge: !!r.bridge, at: [Math.round(x), Math.round(z)] }); break; } }
      }
    }
  }
  const nonBridgeRoadConflicts = br.filter(x => !x.bridge).length;
  const poly = W.snu?.poly || [];
  const inCampus = (x, z) => poly.length && pip(x, z, poly);
  const bc = B.filter(b => inCampus(b.cx, b.cz)).map(b => b.i);
  const rc = roads.filter(r => { for (let k = 0; k < r.P.length; k += 2) if (inCampus(r.P[k], r.P[k + 1])) return true; return false; }).map(r => r.i);
  const out = { generated: new Date().toISOString(), source: WORLD_PATH, buildings: B.length, osm: W.bml, overture: B.length - W.bml, roads: roads.length,
    buildingOverlap: bb.length, buildingOnRoad: br.length, buildingOnRoadNonBridge: nonBridgeRoadConflicts,
    campusBuildings: bc.length, campusRoads: rc.length };
  console.log(out);
  fs.mkdirSync('audit', { recursive: true });
  fs.writeFileSync('audit/conflicts.json', JSON.stringify({ ...out, list: { bb, br, bc, rc } }, null, 1));
  const hasConflict = bb.length > 0 || nonBridgeRoadConflicts > 0 || bc.length > 0 || rc.length > 0;
  if (!FIX && hasConflict) process.exit(1);
}

if (!FORCE_WORLD_JSON && fs.existsSync(MANIFEST_PATH)) {
  await auditChunks();
} else {
  auditLegacyWorldJson();
}
