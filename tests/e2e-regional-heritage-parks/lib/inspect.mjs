// Opaque-box binary GLB inspector, geospatial helpers, 2D collision area &
// player-radius walkability evaluator, and forbidden-punctuation scanner.

import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { validateBytes } from 'gltf-validator';
import {
  KINDS,
  ALLOWED_EXT,
  BROKEN_EXT,
  BRAND_HINT,
  STORE_HINT,
  parseGlb,
  inspectGlb,
  checkGlbStats,
  checkManifestDoc,
  words,
} from '../../../public/contribute/asset-checks.mjs';

export {
  KINDS,
  ALLOWED_EXT,
  BROKEN_EXT,
  BRAND_HINT,
  STORE_HINT,
  parseGlb,
  inspectGlb,
  checkGlbStats,
  checkManifestDoc,
  words,
};

const GLOW_NAME_RE = /emissive|glow/i;
const NON_GLOW_ROLE_RE = /^(?:water|panel|matte|roof|wall|stone)$/i;

function bucketRoleToken(name) {
  const parts = String(name || '').trim().split(/[_\-\s]+/).filter(Boolean);
  while (parts.length > 0 && /^\d+$/.test(parts[parts.length - 1])) {
    parts.pop();
  }
  if (parts.length === 0) return '';
  return parts[parts.length - 1].replace(/(?:material|mat)$/i, '').toLowerCase();
}
const FORBIDDEN_PUNCT_RE = /[\u2014\u2013\u00b7]/g;
const FORBIDDEN_JSON_ESCAPE_RE = /\\u(?:2014|2013|00b7)/gi;

const SKIP_SCAN_DIRS = new Set(['.git', 'node_modules', 'dist']);
const TEXT_SCAN_EXTS = new Set([
  '.html', '.js', '.mjs', '.cjs', '.json', '.md',
  '.yml', '.yaml', '.css', '.txt', '.py', '.ps1', '.sh', '.svg',
]);

/**
 * Inspects a binary hero GLB file using asset-checks.mjs, gltf-validator,
 * and direct glTF 2.0 JSON chunk parsing matching src/landmarks/index.js.
 */
export async function inspectHeroGlb(glbPath) {
  if (!existsSync(glbPath)) {
    throw new Error(`GLB not found: ${glbPath}`);
  }
  const buf = readFileSync(glbPath);
  const { json } = parseGlb(buf);
  const stats = inspectGlb(buf);
  const assetChecks = checkGlbStats(stats, 'landmark', path.basename(glbPath));
  const valReport = await validateBytes(new Uint8Array(buf));

  const min = stats.min;
  const max = stats.max;
  const spanX = Number.isFinite(min[0]) && Number.isFinite(max[0]) ? max[0] - min[0] : 0;
  const spanY = Number.isFinite(min[1]) && Number.isFinite(max[1]) ? max[1] - min[1] : 0;
  const spanZ = Number.isFinite(min[2]) && Number.isFinite(max[2]) ? max[2] - min[2] : 0;
  const maxExtent = Math.max(spanX, spanY, spanZ);

  const rawMaterials = Array.isArray(json.materials) ? json.materials : [];
  const rawMeshes = Array.isArray(json.meshes) ? json.meshes : [];
  const rawNodes = Array.isArray(json.nodes) ? json.nodes : [];

  const materials = rawMaterials.map((m, index) => {
    const pbr = m?.pbrMetallicRoughness || {};
    const em = Array.isArray(m?.emissiveFactor) ? m.emissiveFactor : [0, 0, 0];
    const emissiveSum = (em[0] || 0) + (em[1] || 0) + (em[2] || 0);
    return {
      index,
      name: m?.name || '',
      roughnessFactor: typeof pbr.roughnessFactor === 'number' ? pbr.roughnessFactor : 1.0,
      metallicFactor: typeof pbr.metallicFactor === 'number' ? pbr.metallicFactor : 1.0,
      emissiveFactor: [em[0] || 0, em[1] || 0, em[2] || 0],
      emissiveSum,
      doubleSided: Boolean(m?.doubleSided),
    };
  });

  // Walk reachable nodes from default scene (matching src/landmarks/index.js)
  const visitedNodeIndices = new Set();
  const sceneIdx = json.scene ?? 0;
  const roots = json.scenes?.[sceneIdx]?.nodes || [];
  const walkNode = idx => {
    if (visitedNodeIndices.has(idx)) return;
    visitedNodeIndices.add(idx);
    const node = rawNodes[idx];
    if (node && Array.isArray(node.children)) {
      for (const ch of node.children) walkNode(ch);
    }
  };
  for (const r of roots) walkNode(r);

  const nodes = [];
  const glowMeshes = [];
  const unexpectedEmissive = [];
  const glowMatIndices = new Set();
  const nonGlowMatIndices = new Set();

  for (const nIdx of visitedNodeIndices) {
    const node = rawNodes[nIdx];
    if (!node) continue;
    const nodeName = node.name || '';
    const nodeInfo = { index: nIdx, name: nodeName, mesh: node.mesh ?? null, primitives: [] };
    if (node.mesh !== undefined && rawMeshes[node.mesh]) {
      const mesh = rawMeshes[node.mesh];
      const meshName = mesh.name || '';
      const prims = Array.isArray(mesh.primitives) ? mesh.primitives : [];
      for (let pIdx = 0; pIdx < prims.length; pIdx++) {
        const prim = prims[pIdx];
        const matIdx = prim.material;
        const mat = matIdx !== undefined ? materials[matIdx] : null;
        const matName = mat ? mat.name : '';
        const hasEm = mat ? mat.emissiveSum > 0.01 : false;

        // Mirror Three.js GLTFLoader (GLTFLoader.js:4041,4062-4075,4507-4511)
        // and src/landmarks/index.js:1479-1492 glow detection contract:
        // single-primitive meshes inherit node.name; multi-primitive meshes keep mesh.name on child THREE.Mesh objects.
        const effectiveObjName = prims.length > 1 ? meshName : (nodeName || meshName);
        const nameIsGlow = GLOW_NAME_RE.test(effectiveObjName) || GLOW_NAME_RE.test(matName);
        const isGlow = nameIsGlow || hasEm;

        const objRole = bucketRoleToken(effectiveObjName);
        const matRole = bucketRoleToken(matName);
        const roleIsNonGlow = NON_GLOW_ROLE_RE.test(objRole) || NON_GLOW_ROLE_RE.test(matRole);
        if ((hasEm && (!nameIsGlow || roleIsNonGlow)) || (nameIsGlow && roleIsNonGlow)) {
          unexpectedEmissive.push({
            nodeIndex: nIdx,
            nodeName,
            meshName,
            effectiveObjName,
            materialIndex: matIdx ?? null,
            materialName: matName,
            emissiveSum: mat ? mat.emissiveSum : 0,
          });
        }

        nodeInfo.primitives.push({
          primitiveIndex: pIdx,
          meshName,
          effectiveObjName,
          materialIndex: matIdx ?? null,
          materialName: matName,
          isGlow,
        });

        if (isGlow) {
          glowMeshes.push({
            nodeIndex: nIdx,
            nodeName,
            meshName,
            effectiveObjName,
            materialIndex: matIdx ?? null,
            materialName: matName,
          });
          if (matIdx !== undefined) glowMatIndices.add(matIdx);
        } else {
          if (matIdx !== undefined) nonGlowMatIndices.add(matIdx);
        }
      }
    }
    nodes.push(nodeInfo);
  }

  const glowMaterials = materials.filter(m => glowMatIndices.has(m.index));
  const nonGlowMaterials = materials.filter(m => nonGlowMatIndices.has(m.index) && !glowMatIndices.has(m.index));

  // Water bucket detection: requires genuine multi-bucket non-glow separation
  // with both glossy water (roughness <= 0.45) and matte structure (roughness >= 0.5)
  const hasGlossyNonGlow = nonGlowMaterials.some(m => m.roughnessFactor <= 0.45);
  const hasMatteNonGlow = nonGlowMaterials.some(m => m.roughnessFactor >= 0.5);
  const hasWaterBucket = hasGlossyNonGlow && hasMatteNonGlow;

  const hasExternalUri =
    (Array.isArray(json.images) && json.images.some(img => typeof img?.uri === 'string' && img.uri.length > 0)) ||
    (Array.isArray(json.buffers) && json.buffers.some(b => typeof b?.uri === 'string' && b.uri.length > 0));

  const valIssues = valReport?.issues || { numErrors: 0, numWarnings: 0, messages: [] };

  return {
    path: glbPath,
    bytes: stats.bytes,
    triangles: stats.tris,
    drawCalls: stats.drawCalls,
    textures: stats.textures,
    ext: stats.ext,
    min,
    max,
    bounds: {
      minX: min[0],
      minY: min[1],
      minZ: min[2],
      maxX: max[0],
      maxY: max[1],
      maxZ: max[2],
      spanX,
      spanY,
      spanZ,
    },
    spanX,
    spanY,
    spanZ,
    maxExtent,
    materials,
    nodes,
    meshes: rawMeshes.map((m, i) => ({ index: i, name: m?.name || '', primitiveCount: m?.primitives?.length || 0 })),
    names: stats.names,
    meta: stats.meta,
    glowMaterials,
    glowMeshes,
    nonGlowMaterials,
    unexpectedEmissive,
    hasWaterBucket,
    hasExternalUri,
    assetChecks,
    validatorErrors: valIssues.numErrors ?? 0,
    validatorWarnings: valIssues.numWarnings ?? 0,
    validatorMessages: Array.isArray(valIssues.messages) ? valIssues.messages : [],
  };
}

/**
 * Spherical Earth Haversine distance in meters.
 */
export function haversineMeters(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const toRad = d => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
}

function rotateLocalPoint(lx, lz, ry) {
  if (!ry) return [lx, lz];
  const c = Math.cos(ry);
  const s = Math.sin(ry);
  // Matches src/landmarks/index.js rotPolyFootprint / localPolyFootprint
  return [lx * c + lz * s, -lx * s + lz * c];
}

function polygonArea2D(pts) {
  let sum = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x1, z1] = pts[i];
    const [x2, z2] = pts[(i + 1) % pts.length];
    sum += x1 * z2 - x2 * z1;
  }
  return Math.abs(sum) / 2;
}

function pointInPolygon(px, pz, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, zi] = pts[i];
    const [xj, zj] = pts[j];
    const intersect = ((zi > pz) !== (zj > pz)) &&
      (px < ((xj - xi) * (pz - zi)) / ((zj - zi) || 1e-12) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

function distSqPointToSegment(px, pz, ax, az, bx, bz) {
  const dx = bx - ax;
  const dz = bz - az;
  const lenSq = dx * dx + dz * dz;
  if (lenSq === 0) return (px - ax) ** 2 + (pz - az) ** 2;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / lenSq));
  const cx = ax + t * dx;
  const cz = az + t * dz;
  return (px - cx) ** 2 + (pz - cz) ** 2;
}

function circleHitsPolygon(px, pz, radius, poly) {
  if (px + radius < poly.x0 || px - radius > poly.x1 || pz + radius < poly.z0 || pz - radius > poly.z1) {
    return false;
  }
  if (pointInPolygon(px, pz, poly.pts)) return true;
  const rSq = radius * radius;
  const pts = poly.pts;
  for (let i = 0; i < pts.length; i++) {
    const [ax, az] = pts[i];
    const [bx, bz] = pts[(i + 1) % pts.length];
    if (distSqPointToSegment(px, pz, ax, az, bx, bz) < rSq) return true;
  }
  return false;
}

function parseCollToPolygons(coll, heroH, ryDefault = 0) {
  const errors = [];
  const polygons = [];
  let allAxisAlignedRects = true;
  const rects = [];

  if (!Number.isFinite(ryDefault)) {
    errors.push(`meta.ry must be finite, got ${ryDefault}`);
    return { errors, polygons, allAxisAlignedRects: false, rects };
  }

  if (!Array.isArray(coll) || coll.length < 1) {
    errors.push('coll must be a non-empty array');
    return { errors, polygons, allAxisAlignedRects: false, rects };
  }

  for (let i = 0; i < coll.length; i++) {
    const item = coll[i];
    if (Array.isArray(item)) {
      if (item.length < 4 || item.length > 6) {
        errors.push(`coll[${i}] tuple must have 4..6 elements`);
        continue;
      }
      const [x0, x1, z0, z1] = item;
      const h = item[4] !== undefined ? item[4] : heroH;
      const ry = item[5] !== undefined ? item[5] : ryDefault;
      if (![x0, x1, z0, z1, h, ry].every(Number.isFinite)) {
        errors.push(`coll[${i}] contains non-finite numbers`);
        continue;
      }
      if (!(x0 < x1 && z0 < z1)) {
        errors.push(`coll[${i}] invalid bounds: x0=${x0}, x1=${x1}, z0=${z0}, z1=${z1}`);
        continue;
      }
      if (!(h > 0)) {
        errors.push(`coll[${i}] height must be > 0, got ${h}`);
        continue;
      }
      // Express collision polygon in GLB-local frame (matching unrotated glbBounds)
      const relRy = ry - ryDefault;
      if (Math.abs(relRy) > 1e-9) {
        allAxisAlignedRects = false;
      } else {
        rects.push([x0, x1, z0, z1]);
      }
      const pts = [
        rotateLocalPoint(x0, z0, relRy),
        rotateLocalPoint(x1, z0, relRy),
        rotateLocalPoint(x1, z1, relRy),
        rotateLocalPoint(x0, z1, relRy),
      ];
      polygons.push({
        index: i,
        pts,
        h,
        ry,
        relRy,
        x0: Math.min(...pts.map(p => p[0])),
        x1: Math.max(...pts.map(p => p[0])),
        z0: Math.min(...pts.map(p => p[1])),
        z1: Math.max(...pts.map(p => p[1])),
      });
    } else if (item && typeof item === 'object' && Array.isArray(item.pts)) {
      allAxisAlignedRects = false;
      if (item.pts.length < 3) {
        errors.push(`coll[${i}].pts must have >= 3 vertices`);
        continue;
      }
      const h = item.h !== undefined ? item.h : heroH;
      const ry = item.ry !== undefined ? item.ry : ryDefault;
      if (!Number.isFinite(h) || !(h > 0)) {
        errors.push(`coll[${i}].h must be finite and > 0`);
        continue;
      }
      if (!Number.isFinite(ry)) {
        errors.push(`coll[${i}].ry must be finite`);
        continue;
      }
      const relRy = ry - ryDefault;
      let badPt = false;
      const pts = [];
      for (const p of item.pts) {
        if (!Array.isArray(p) || p.length < 2 || !Number.isFinite(p[0]) || !Number.isFinite(p[1])) {
          badPt = true;
          break;
        }
        pts.push(rotateLocalPoint(p[0], p[1], relRy));
      }
      if (badPt) {
        errors.push(`coll[${i}].pts contains invalid coordinates`);
        continue;
      }
      if (!(polygonArea2D(pts) > 0)) {
        errors.push(`coll[${i}].pts has zero area`);
        continue;
      }
      polygons.push({
        index: i,
        pts,
        h,
        ry,
        relRy,
        x0: Math.min(...pts.map(p => p[0])),
        x1: Math.max(...pts.map(p => p[0])),
        z0: Math.min(...pts.map(p => p[1])),
        z1: Math.max(...pts.map(p => p[1])),
      });
    } else {
      errors.push(`coll[${i}] must be a box tuple [x0,x1,z0,z1,h?,ry?] or polygon {pts,h?,ry?}`);
    }
  }

  return { errors, polygons, allAxisAlignedRects, rects };
}

function exactRectUnionArea(rects) {
  if (rects.length === 0) return 0;
  const xs = [...new Set(rects.flatMap(r => [r[0], r[1]]))].sort((a, b) => a - b);
  let total = 0;
  for (let i = 0; i < xs.length - 1; i++) {
    const x0 = xs[i];
    const x1 = xs[i + 1];
    const dx = x1 - x0;
    if (dx <= 0) continue;
    const intervals = [];
    for (const [rx0, rx1, rz0, rz1] of rects) {
      if (rx0 <= x0 && rx1 >= x1) intervals.push([rz0, rz1]);
    }
    if (intervals.length === 0) continue;
    intervals.sort((a, b) => a[0] - b[0]);
    let coveredZ = 0;
    let curStart = intervals[0][0];
    let curEnd = intervals[0][1];
    for (let j = 1; j < intervals.length; j++) {
      if (intervals[j][0] <= curEnd) {
        curEnd = Math.max(curEnd, intervals[j][1]);
      } else {
        coveredZ += curEnd - curStart;
        curStart = intervals[j][0];
        curEnd = intervals[j][1];
      }
    }
    coveredZ += curEnd - curStart;
    total += dx * coveredZ;
  }
  return total;
}

function rasterPolygonUnionArea(polygons, x0, x1, z0, z1, gridN = 120) {
  if (polygons.length === 0 || !(x1 > x0) || !(z1 > z0)) return 0;
  const dx = (x1 - x0) / gridN;
  const dz = (z1 - z0) / gridN;
  let hits = 0;
  for (let ix = 0; ix < gridN; ix++) {
    const px = x0 + (ix + 0.5) * dx;
    for (let iz = 0; iz < gridN; iz++) {
      const pz = z0 + (iz + 0.5) * dz;
      for (const poly of polygons) {
        if (px >= poly.x0 && px <= poly.x1 && pz >= poly.z0 && pz <= poly.z1 && pointInPolygon(px, pz, poly.pts)) {
          hits++;
          break;
        }
      }
    }
  }
  return hits * dx * dz;
}

function clusterPolygonsByAabb(polygons) {
  const n = polygons.length;
  const parent = Array.from({ length: n }, (_, i) => i);
  const find = i => {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]];
      i = parent[i];
    }
    return i;
  };
  const union = (a, b) => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent[rb] = ra;
  };
  for (let i = 0; i < n; i++) {
    const a = polygons[i];
    for (let j = i + 1; j < n; j++) {
      const b = polygons[j];
      if (a.x0 <= b.x1 && a.x1 >= b.x0 && a.z0 <= b.z1 && a.z1 >= b.z0) {
        union(i, j);
      }
    }
  }
  const groups = new Map();
  for (let i = 0; i < n; i++) {
    const r = find(i);
    if (!groups.has(r)) groups.set(r, []);
    groups.get(r).push(polygons[i]);
  }
  return [...groups.values()];
}

/**
 * Validates meta.coll boxes/polygons and computes exact/clustered 2D union
 * collision area, GLB-clipped overlap area, and displaced box detection.
 */
export function validateCollBoxes(coll, heroH, glbBounds, ryDefault = 0) {
  const serializedBytes = Array.isArray(coll) ? JSON.stringify(coll).length : 0;
  const { errors, polygons, allAxisAlignedRects, rects } = parseCollToPolygons(coll, heroH, ryDefault);

  if (serializedBytes >= 1500) {
    errors.push(`serialized coll length ${serializedBytes} >= 1500`);
  }

  const footprintArea = glbBounds && glbBounds.spanX > 0 && glbBounds.spanZ > 0
    ? glbBounds.spanX * glbBounds.spanZ
    : 0;

  let collArea = 0;
  let clippedCollArea = 0;
  const displacedBoxes = [];

  if (polygons.length > 0) {
    if (allAxisAlignedRects) {
      collArea = exactRectUnionArea(rects);
      if (glbBounds) {
        const clipped = rects
          .map(([rx0, rx1, rz0, rz1]) => [
            Math.max(rx0, glbBounds.minX),
            Math.min(rx1, glbBounds.maxX),
            Math.max(rz0, glbBounds.minZ),
            Math.min(rz1, glbBounds.maxZ),
          ])
          .filter(([rx0, rx1, rz0, rz1]) => rx0 < rx1 && rz0 < rz1);
        clippedCollArea = exactRectUnionArea(clipped);
      }
    } else {
      if (polygons.length === 1) {
        collArea = polygonArea2D(polygons[0].pts);
      } else {
        const clusters = clusterPolygonsByAabb(polygons);
        for (const cluster of clusters) {
          if (cluster.length === 1) {
            collArea += polygonArea2D(cluster[0].pts);
          } else {
            const cx0 = Math.min(...cluster.map(p => p.x0));
            const cx1 = Math.max(...cluster.map(p => p.x1));
            const cz0 = Math.min(...cluster.map(p => p.z0));
            const cz1 = Math.max(...cluster.map(p => p.z1));
            const cw = cx1 - cx0;
            const ch = cz1 - cz0;
            const gridN = Math.min(360, Math.max(200, Math.ceil(Math.max(cw, ch) / 0.08)));
            collArea += rasterPolygonUnionArea(cluster, cx0, cx1, cz0, cz1, gridN);
          }
        }
      }
      if (glbBounds) {
        const ix0 = Math.max(glbBounds.minX, Math.min(...polygons.map(p => p.x0)));
        const ix1 = Math.min(glbBounds.maxX, Math.max(...polygons.map(p => p.x1)));
        const iz0 = Math.max(glbBounds.minZ, Math.min(...polygons.map(p => p.z0)));
        const iz1 = Math.min(glbBounds.maxZ, Math.max(...polygons.map(p => p.z1)));
        clippedCollArea = (ix1 > ix0 && iz1 > iz0)
          ? rasterPolygonUnionArea(polygons, ix0, ix1, iz0, iz1, 220)
          : 0;
      }
    }

    if (glbBounds) {
      const margin = 2.0;
      const bx0 = glbBounds.minX - margin;
      const bx1 = glbBounds.maxX + margin;
      const bz0 = glbBounds.minZ - margin;
      const bz1 = glbBounds.maxZ + margin;
      for (const poly of polygons) {
        const inside = poly.x0 >= bx0 && poly.x1 <= bx1 && poly.z0 >= bz0 && poly.z1 <= bz1;
        if (!inside) displacedBoxes.push(poly.index);
      }
    }
  }

  const collRatio = footprintArea > 0 ? collArea / footprintArea : Infinity;
  const clippedRatio = footprintArea > 0 ? clippedCollArea / footprintArea : Infinity;

  return {
    valid: errors.length === 0,
    errors,
    count: Array.isArray(coll) ? coll.length : 0,
    serializedBytes,
    collArea,
    clippedCollArea,
    footprintArea,
    collRatio,
    clippedRatio,
    displacedBoxes,
    polygons,
  };
}

/**
 * Samples a player-radius (0.36 m) walkability grid across the interior of
 * glbBounds to verify connected walkable open space exists around solid coll boxes.
 */
export function sampleWalkablePath(coll, ryDefault, glbBounds, playerRadius = 0.36, gridN = 40) {
  const { polygons, errors } = parseCollToPolygons(coll, 10, ryDefault ?? 0);
  if (errors.length > 0 || !glbBounds) {
    return {
      totalSamples: 0,
      freeSamples: 0,
      walkableFraction: 0,
      largestComponentSamples: 0,
      largestComponentFraction: 0,
    };
  }

  const margin = Math.min(playerRadius, Math.min(glbBounds.spanX, glbBounds.spanZ) * 0.1);
  const x0 = glbBounds.minX + margin;
  const x1 = glbBounds.maxX - margin;
  const z0 = glbBounds.minZ + margin;
  const z1 = glbBounds.maxZ - margin;
  if (!(x1 > x0) || !(z1 > z0)) {
    return {
      totalSamples: 0,
      freeSamples: 0,
      walkableFraction: 0,
      largestComponentSamples: 0,
      largestComponentFraction: 0,
    };
  }

  const freeGrid = new Uint8Array(gridN * gridN);
  let freeSamples = 0;
  for (let ix = 0; ix < gridN; ix++) {
    const px = x0 + ((ix + 0.5) / gridN) * (x1 - x0);
    for (let iz = 0; iz < gridN; iz++) {
      const pz = z0 + ((iz + 0.5) / gridN) * (z1 - z0);
      let blocked = false;
      for (const poly of polygons) {
        if (circleHitsPolygon(px, pz, playerRadius, poly)) {
          blocked = true;
          break;
        }
      }
      if (!blocked) {
        freeGrid[ix * gridN + iz] = 1;
        freeSamples++;
      }
    }
  }

  // BFS for largest 4-connected walkable region
  const visited = new Uint8Array(gridN * gridN);
  let largest = 0;
  const queue = new Int32Array(gridN * gridN);
  for (let idx = 0; idx < gridN * gridN; idx++) {
    if (!freeGrid[idx] || visited[idx]) continue;
    let head = 0;
    let tail = 0;
    queue[tail++] = idx;
    visited[idx] = 1;
    while (head < tail) {
      const cur = queue[head++];
      const cx = Math.floor(cur / gridN);
      const cz = cur % gridN;
      const neighbors = [
        cx > 0 ? (cx - 1) * gridN + cz : -1,
        cx + 1 < gridN ? (cx + 1) * gridN + cz : -1,
        cz > 0 ? cx * gridN + (cz - 1) : -1,
        cz + 1 < gridN ? cx * gridN + (cz + 1) : -1,
      ];
      for (const n of neighbors) {
        if (n >= 0 && freeGrid[n] && !visited[n]) {
          visited[n] = 1;
          queue[tail++] = n;
        }
      }
    }
    if (tail > largest) largest = tail;
  }

  const totalSamples = gridN * gridN;
  return {
    totalSamples,
    freeSamples,
    walkableFraction: freeSamples / totalSamples,
    largestComponentSamples: largest,
    largestComponentFraction: largest / totalSamples,
  };
}

/**
 * Finds forbidden punctuation (U+2014, U+2013, U+00B7) in text.
 */
export function findForbiddenPunctuation(text) {
  const s = String(text ?? '');
  const hits = [];
  FORBIDDEN_PUNCT_RE.lastIndex = 0;
  let m;
  while ((m = FORBIDDEN_PUNCT_RE.exec(s)) !== null) {
    hits.push({
      index: m.index,
      codePoint: 'U+' + m[0].charCodeAt(0).toString(16).toUpperCase().padStart(4, '0'),
    });
  }
  return hits;
}

/**
 * Finds forbidden punctuation (U+2014, U+2013, U+00B7) in JSON text, catching
 * both literal characters, JSON unicode escapes (\u2014/\u2013/\u00b7), and
 * decoded values from the parsed JSON object.
 */
export function findForbiddenPunctuationInJson(raw, parsed = undefined) {
  const hits = findForbiddenPunctuation(raw);
  const rawStr = String(raw ?? '');
  FORBIDDEN_JSON_ESCAPE_RE.lastIndex = 0;
  let m;
  while ((m = FORBIDDEN_JSON_ESCAPE_RE.exec(rawStr)) !== null) {
    hits.push({
      index: m.index,
      codePoint: 'U+' + m[0].slice(2).toUpperCase(),
    });
  }
  if (parsed !== undefined && parsed !== null) {
    const serialized = JSON.stringify(parsed);
    for (const h of findForbiddenPunctuation(serialized)) {
      hits.push(h);
    }
  }
  return hits;
}

/**
 * Scans either an explicit list of relative paths or walks rootDir recursively
 * for forbidden punctuation (U+2014, U+2013, U+00B7).
 */
export function scanDirForForbiddenPunctuation(rootDir, relPaths = null) {
  const offenders = [];

  const checkFile = (absPath, relPath) => {
    if (!existsSync(absPath)) return;
    let st;
    try {
      st = statSync(absPath);
    } catch {
      return;
    }
    if (!st.isFile()) return;
    const raw = readFileSync(absPath, 'utf8');
    let hits;
    if (path.extname(absPath).toLowerCase() === '.json') {
      let parsed;
      try {
        parsed = JSON.parse(raw);
      } catch {
        parsed = undefined;
      }
      hits = findForbiddenPunctuationInJson(raw, parsed);
    } else {
      hits = findForbiddenPunctuation(raw);
    }
    if (hits.length > 0) {
      offenders.push({ relPath, count: hits.length, firstCodePoint: hits[0].codePoint });
    }
  };

  if (Array.isArray(relPaths)) {
    for (const rel of relPaths) {
      checkFile(path.join(rootDir, rel), rel);
    }
    return offenders;
  }

  const walk = (dir, prefix) => {
    for (const ent of readdirSync(dir, { withFileTypes: true })) {
      if (ent.isDirectory()) {
        if (SKIP_SCAN_DIRS.has(ent.name)) continue;
        walk(path.join(dir, ent.name), prefix ? `${prefix}/${ent.name}` : ent.name);
      } else if (ent.isFile()) {
        const ext = path.extname(ent.name).toLowerCase();
        if (!TEXT_SCAN_EXTS.has(ext) && ent.name !== 'LICENSE') continue;
        const rel = prefix ? `${prefix}/${ent.name}` : ent.name;
        checkFile(path.join(dir, ent.name), rel);
      }
    }
  };

  walk(rootDir, '');
  return offenders;
}

/**
 * Recursively lists files matching a regex relative to dir (POSIX forward slashes).
 */
export function listFilesRel(dir, regex = null) {
  const out = [];
  if (!existsSync(dir)) return out;
  const walk = (cur, prefix) => {
    for (const ent of readdirSync(cur, { withFileTypes: true })) {
      const rel = prefix ? `${prefix}/${ent.name}` : ent.name;
      const full = path.join(cur, ent.name);
      if (ent.isDirectory()) {
        walk(full, rel);
      } else if (ent.isFile()) {
        if (!regex || regex.test(rel)) out.push(rel);
      }
    }
  };
  walk(dir, '');
  return out.sort();
}
