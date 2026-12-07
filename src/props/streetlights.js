// Procedural sidewalk lights on detailed Near roads.
import * as THREE from '../three-ns.js';
import { pointInPoly } from '../streamer.js';
import { SEOUL_HERO_LANDMARKS, heroLandmarkExclusion, inHeroLandmarkExclusion, TIME_MACHINE_RECONSTRUCTIONS } from '../districts.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const POLE_H = 10, ARM = 2.2, CURB = 0.9, PAD = 0.5, CROSS = 3.5, GAP = 12, CELL = 16;
const BASE_DEPTH = 0.6, BASE_RADIUS = 0.18;
const ARM_REACH = Math.hypot(ARM / 2, 0.06), HEAD_RADIUS = Math.hypot(0.33, 0.15);
const SPACING = [0, 32, 36];
const TOD_GLOW = { sunset: 0.6, night: 1 };
// 렌즈 식별: 청백 확산판만 b−r ≥ 0.08 (나머지 부재 b−r ≤ 0.04) → 셰이더가 vColor 로 발광 마스크 판정
const LENS = [0.84, 0.9, 0.97];
function streetlightScratch() {
  return { grid: [], segments: [], lamps: [] };
}

function clearRoad(x, z, tx, tz, bucket) {
  if (!bucket) return true;
  for (let i = 0; i < bucket.count; i++) {
    const s = bucket.segments[i];
    const { ax, az, dx, dz, lengthSquared, width } = s;
    const xOffset = x - ax, zOffset = z - az;
    const t = lengthSquared ? Math.max(0, Math.min(1, (xOffset * dx + zOffset * dz) / lengthSquared)) : 0;
    const rx = xOffset - t * dx, rz = zOffset - t * dz;
    const distanceSquared = rx * rx + rz * rz;
    const edge = width / 2 + PAD, crossing = width / 2 + CROSS;
    if (distanceSquared < edge * edge ||
        (distanceSquared < crossing * crossing && lengthSquared > 1 &&
         Math.abs(dx * tx + dz * tz) / Math.sqrt(lengthSquared) < 0.866)) return false;
  }
  return true;
}

// 로컬 +X = 차도 방향, y=0 = 지반
function buildPoleGeometry() {
  const steel = [0.33, 0.35, 0.37], dark = [0.18, 0.19, 0.2];
  const parts = [];
  const add = (g, x, y, rgb) => {
    g.translate(x, y, 0);
    g.deleteAttribute('uv');
    const n = g.attributes.position.count, col = new Float32Array(n * 3);
    for (let i = 0; i < n * 3; i++) col[i] = rgb[i % 3];
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    parts.push(g);
  };
  // Embed the base where junctions interrupt the raised sidewalk ribbon.
  const steelBase = new THREE.CylinderGeometry(0.07, BASE_RADIUS, POLE_H + 0.3 + BASE_DEPTH, 6);
  add(steelBase, 0, (POLE_H + 0.3 - BASE_DEPTH) / 2, steel);
  add(new THREE.BoxGeometry(ARM, 0.12, 0.12), ARM / 2, POLE_H, steel);
  add(new THREE.BoxGeometry(0.66, 0.13, 0.3), ARM, POLE_H, dark);
  add(new THREE.BoxGeometry(0.58, 0.03, 0.24), ARM, POLE_H - 0.07, LENS);
  const merged = mergeGeometries(parts, false);
  parts.forEach(g => g.dispose());
  return merged;
}

// Road polylines and widths come from the rendered Near chunks.
export function placeStreetlights(options) {
  const scratch = streetlightScratch();
  const count = collectStreetlights(options, scratch);
  scratch.lamps.length = count;
  return scratch.lamps;
}

function collectStreetlights({ roads, cx, cz, R, maxCount, heightAt, coverAt, isBlocked }, { grid, segments, lamps }) {
  const minX = Math.floor((cx - R) / CELL), maxX = Math.floor((cx + R) / CELL);
  const minZ = Math.floor((cz - R) / CELL), maxZ = Math.floor((cz + R) / CELL);
  const stride = maxZ - minZ + 1;
  for (let i = 0; i < grid.length; i++) if (grid[i]) grid[i].count = 0;
  let segmentCount = 0, lampCount = 0;
  const reach = R + 60;
  for (const { c, w, pts } of roads) {
    if (c > 7) continue;
    const margin = w / 2 + CROSS;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      const ax = a[0], az = a[1], bx = b[0], bz = b[1];
      const x0 = Math.min(ax, bx) - margin, z0 = Math.min(az, bz) - margin;
      const x1 = Math.max(ax, bx) + margin, z1 = Math.max(az, bz) + margin;
      if (x0 > cx + reach || x1 < cx - reach || z0 > cz + reach || z1 < cz - reach) continue;
      const startX = Math.max(minX, Math.floor(x0 / CELL)), endX = Math.min(maxX, Math.floor(x1 / CELL));
      const startZ = Math.max(minZ, Math.floor(z0 / CELL)), endZ = Math.min(maxZ, Math.floor(z1 / CELL));
      if (startX > endX || startZ > endZ) continue;
      const dx = bx - ax, dz = bz - az;
      const segment = segments[segmentCount] ?? (segments[segmentCount] = { ax: 0, az: 0, dx: 0, dz: 0, lengthSquared: 0, width: 0 });
      segmentCount++;
      segment.ax = ax; segment.az = az; segment.dx = dx; segment.dz = dz;
      segment.lengthSquared = dx * dx + dz * dz;
      segment.width = w;
      for (let x = startX; x <= endX; x++) {
        for (let z = startZ; z <= endZ; z++) {
          const id = (x - minX) * stride + z - minZ;
          const bucket = grid[id] ?? (grid[id] = { segments: [], count: 0 });
          bucket.segments[bucket.count++] = segment;
        }
      }
    }
  }
  for (const { c, w, pts, bridge } of roads) {
    if (bridge || (c !== 1 && c !== 2)) continue;
    const sp = SPACING[c], off = w / 2 + CURB;
    let s = 0, next = sp / 2;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      const ax = a[0], az = a[1], bx = b[0], bz = b[1];
      const L = Math.hypot(bx - ax, bz - az);
      if (L < 1e-3) continue;
      const tx = (bx - ax) / L, tz = (bz - az) / L;
      for (; next <= s + L; next += sp) {
        const px = ax + tx * (next - s), pz = az + tz * (next - s);
        const firstSide = c === 1 || (Math.round(next / sp) & 1) ? 1 : -1;
        for (let i = 0; i < (c === 1 ? 2 : 1); i++) {
          const side = i === 0 ? firstSide : -firstSide;
          const rx = tz * side, rz = -tx * side;
          const x = px - rx * off, z = pz - rz * off;
          if ((x - cx) ** 2 + (z - cz) ** 2 > R * R) continue;
          const cell = (Math.floor(x / CELL) - minX) * stride + Math.floor(z / CELL) - minZ;
          if (!clearRoad(x, z, tx, tz, grid[cell]) || coverAt(x, z) === 3) continue;
          let crowded = false;
          for (let j = 0; j < lampCount; j++) {
            const lamp = lamps[j];
            const dx = lamp.x - x, dz = lamp.z - z;
            if (dx * dx + dz * dz < GAP * GAP) { crowded = true; break; }
          }
          if (crowded || isBlocked(x, z, BASE_RADIUS) ||
              isBlocked(x + rx * ARM / 2, z + rz * ARM / 2, ARM_REACH) ||
              isBlocked(x + rx * ARM, z + rz * ARM, HEAD_RADIUS)) {
            continue;
          }
          const lamp = lamps[lampCount] ?? (lamps[lampCount] = { x: 0, z: 0, y: 0, yaw: 0 });
          lamp.x = x; lamp.z = z;
          lamp.y = heightAt(x, z) + (c === 1 ? 0.44 : 0.42);
          lamp.yaw = Math.atan2(-rz, rx);
          if (++lampCount >= maxCount) return lampCount;
        }
      }
      s += L;
    }
  }
  return lampCount;
}

export function createStreetlights({ scene, manifest, heightAt, coverAt, streamer, coll, isLowSpec }) {
  const maxCount = 600;
  const { lat, lon, kx, kz } = manifest.origin;
  const toX = value => (value - lon) * kx;
  const toZ = value => (lat - value) * kz;
  const landmarks = SEOUL_HERO_LANDMARKS.map(l => heroLandmarkExclusion(l, toX, toZ));
  const campuses = (manifest.zones || []).map(zone => zone.poly).filter(poly => poly?.length >= 6);
  const gates = TIME_MACHINE_RECONSTRUCTIONS.map(g => ({ x: toX(g.lon), z: toZ(g.lat) }));
  const geo = buildPoleGeometry();
  const uGlow = { value: 0 };
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.48, metalness: 0.55 });
  mat.onBeforeCompile = shader => {
    shader.uniforms.uGlow = uGlow;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uGlow;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(9.0, 7.38, 5.76) * step(0.08, vColor.b - vColor.r) * uGlow;');
  };

  const poles = new THREE.InstancedMesh(geo, mat, maxCount);
  poles.name = 'streetlights';
  poles.count = 0;
  poles.receiveShadow = true;
  poles.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(poles);

  const matrix = new THREE.Matrix4(), probe = { x: 0, z: 0 };
  let bx, bz, lastCommit;
  let sinceRebuild = Infinity, disposed = false, radius = 0;
  const isBlocked = (x, z, clearance) => {
    if (!streamer.hasTerrainAt(x, z)) return true;
    for (let i = 0; i < landmarks.length; i++) {
      if (inHeroLandmarkExclusion(landmarks[i], x, z, clearance)) return true;
    }
    for (let i = 0; i < campuses.length; i++) {
      if (pointInPoly(x, z, campuses[i])) return true;
    }
    for (let i = 0; i < gates.length; i++) {
      const g = gates[i];
      if (Math.abs(x - g.x) < 14 && Math.abs(z - g.z) < 6) return true;
    }
    probe.x = x;
    probe.z = z;
    return !!coll.push(probe, Math.max(0.45, clearance));
  };

  const scratch = streetlightScratch();
  const options = { roads: [], cx: 0, cz: 0, R: 0, maxCount, heightAt, coverAt, isBlocked };
  function rebuild(x, z) {
    const roads = options.roads;
    for (const road of streamer.roadWaysAround(x, z, radius + 60)) roads.push(road);
    options.cx = x; options.cz = z; options.R = radius;
    const count = collectStreetlights(options, scratch);
    roads.length = 0;
    for (let i = 0; i < count; i++) {
      const lamp = scratch.lamps[i];
      poles.setMatrixAt(i, matrix.makeRotationY(lamp.yaw).setPosition(lamp.x, lamp.y, lamp.z));
    }
    poles.count = count;
    poles.instanceMatrix.needsUpdate = true;
    poles.computeBoundingSphere();
    bx = x;
    bz = z;
  }

  function update(dt, p, tod) {
    if (disposed || !p) return;
    const lowSpec = isLowSpec();
    const nextRadius = lowSpec ? 280 : 420;
    const commit = streamer.committedCount;
    sinceRebuild += dt;
    if (nextRadius !== radius || !(Math.hypot(p.x - bx, p.z - bz) < 110) ||
        (commit !== lastCommit && sinceRebuild >= 0.5)) {
      lastCommit = commit;
      sinceRebuild = 0;
      radius = nextRadius;
      rebuild(p.x, p.z);
    }
    uGlow.value = TOD_GLOW[tod] || 0;
    poles.visible = poles.count > 0;
  }

  return {
    poles, update,
    dispose() {
      if (disposed) return;
      disposed = true;
      scene.remove(poles);
      poles.dispose();
      geo.dispose();
      mat.dispose();
      poles.count = 0;
      poles.visible = false;
    },
  };
}
