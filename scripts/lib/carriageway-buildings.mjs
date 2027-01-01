// 차로 위 건물 판정 (scripts/audit-conflicts.mjs 3b, scripts/hide-carriageway-buildings.mjs 공용)
// 건물 내부 표본점 중 차로(c<=4, 비고가, 중심선에서 w/2 - MARGIN 안) 위에 있는 비율 f.
// 대상: 낮은 건물(h < LOW_H) f >= LOW_F, 그 밖 f >= ANY_F. 높은 건물 조각은 도로 폭 오차일 수 있어 보존.
// 근거: 2026-12-11 사용자 화면(가장자리 차로 위 벽돌 상자). 중심선 관통 검사만으로는 가장자리 차로를 놓쳤다.
import fs from 'node:fs';
import path from 'node:path';
import { CONFLICT_CELL_M as G, conflictCellKey as key, indexConflictBounds, isAuditedRoad, isBridgeRoad } from './conflict-geometry.mjs';

export const CW_RULES = { margin: 0.5, lowH: 15, lowF: 0.3, anyF: 0.6 };

const pip = (x, z, P) => {
  let c = false;
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) {
    const xi = P[i], zi = P[i + 1], xj = P[j], zj = P[j + 1];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / ((zj - zi) || 1e-9) + xi) c = !c;
  }
  return c;
};
const segDist = (px, pz, s) => {
  const dx = s.bx - s.ax, dz = s.bz - s.az, L = dx * dx + dz * dz;
  const t = L ? Math.max(0, Math.min(1, ((px - s.ax) * dx + (pz - s.az) * dz) / L)) : 0;
  return Math.hypot(px - s.ax - t * dx, pz - s.az - t * dz);
};

export const isHiddenFootprint = P => P.every((v, i) => v === P[i & 1]);
// A retired parcel has every vertex on exactly the same point. Its ID
// remains in the chunk for saves. A wall, however thin, is still audited.
export function centresOverlap(a, b) {
  return (pip(a.cx, a.cz, b.P) || pip(b.cx, b.cz, a.P)) &&
    !isHiddenFootprint(a.P) && !isHiddenFootprint(b.P);
}


// roadLists: 각 청크의 decodeChunk().roads 배열들
export function carriageIndex(roadLists) {
  const grid = new Map();
  for (const roads of roadLists) {
    for (const r of roads) {
      if (!isAuditedRoad(r) || isBridgeRoad(r)) continue;
      const P = r.pts, hw = r.w / 2;
      for (let k = 0; k + 3 < P.length; k += 2) {
        const s = { ax: P[k], az: P[k + 1], bx: P[k + 2], bz: P[k + 3], hw };
        s.x0 = Math.min(s.ax, s.bx) - hw; s.x1 = Math.max(s.ax, s.bx) + hw;
        s.z0 = Math.min(s.az, s.bz) - hw; s.z1 = Math.max(s.az, s.bz) + hw;
        indexConflictBounds(grid, s);
      }
    }
  }
  return grid;
}

// 반환: f(차로 위 비율) 또는 0
export function carriageFraction(grid, P) {
  if (isHiddenFootprint(P)) return 0;
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (let k = 0; k < P.length; k += 2) {
    if (P[k] < x0) x0 = P[k]; if (P[k] > x1) x1 = P[k];
    if (P[k + 1] < z0) z0 = P[k + 1]; if (P[k + 1] > z1) z1 = P[k + 1];
  }
  const st = Math.max(0.7, Math.min(3, Math.sqrt((x1 - x0) * (z1 - z0)) / 12));
  let n = 0, on = 0;
  for (let x = x0 + st / 2; x < x1; x += st) {
    for (let z = z0 + st / 2; z < z1; z += st) {
      if (!pip(x, z, P)) continue;
      n++;
      for (const s of grid.get(key(Math.floor(x / G), Math.floor(z / G))) || []) {
        if (segDist(x, z, s) < s.hw - CW_RULES.margin) { on++; break; }
      }
    }
  }
  return n ? on / n : 0;
}

export const isOnCarriageway = (f, h) => f >= CW_RULES.anyF || (h < CW_RULES.lowH && f >= CW_RULES.lowF);

// 손으로 둔 동네 소품(public/data/seoul-community-props.json, 벽걸이 포함)이 3 m 안에 붙은 건물은 실제 건물로 보고 둔다(익선동 골목 등)
export function propHostTest(root, O) {
  const cp = JSON.parse(fs.readFileSync(path.join(root, 'public/data/seoul-community-props.json'), 'utf8'));
  const grid = new Map(), PG = 30, pk = (x, z) => Math.floor(x / PG) * 100003 + Math.floor(z / PG);
  for (const site of cp) for (const v of Object.values(site)) {
    if (!Array.isArray(v)) continue;
    for (const e of v) {
      if (!Array.isArray(e) || typeof e[0] !== 'number' || typeof e[1] !== 'number' || Math.abs(e[0] - 37.5) > 1 || Math.abs(e[1] - 127) > 1) continue;
      const x = (e[1] - O.lon) * O.kx, z = -(e[0] - O.lat) * O.kz;
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const k = pk(x + i * PG, z + j * PG); (grid.get(k) || grid.set(k, []).get(k)).push([x, z]); }
    }
  }
  return P => {
    for (let k = 0; k < P.length; k += 2) {
      for (const [x, z] of grid.get(pk(P[k], P[k + 1])) || []) {
        if (pip(x, z, P)) return true;
        for (let i = 0, n = P.length / 2, j = n - 1; i < n; j = i++) {
          if (segDist(x, z, { ax: P[j * 2], az: P[j * 2 + 1], bx: P[i * 2], bz: P[i * 2 + 1] }) < 3) return true;
        }
      }
    }
    return false;
  };
}
