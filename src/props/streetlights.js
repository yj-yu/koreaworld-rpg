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
const key = (i, j) => i * 100003 + j;

// 점-세그먼트 거리 → [거리, 세그먼트 길이²]
function segD(x, z, s) {
  const dx = s.bx - s.ax, dz = s.bz - s.az, L2 = dx * dx + dz * dz;
  const t = L2 ? Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / L2)) : 0;
  return [Math.hypot(x - s.ax - t * dx, z - s.az - t * dz), L2, dx, dz];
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
export function placeStreetlights({ roads, cx, cz, R, maxCount, heightAt, coverAt, isBlocked }) {
  const grid = new Map(), lamps = [];
  const reach = R + 60;
  for (const { c, w, pts } of roads) {
    if (c > 7) continue;
    const margin = w / 2 + CROSS;
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i];
      const x0 = Math.min(ax, bx) - margin, z0 = Math.min(az, bz) - margin;
      const x1 = Math.max(ax, bx) + margin, z1 = Math.max(az, bz) + margin;
      if (x0 > cx + reach || x1 < cx - reach || z0 > cz + reach || z1 < cz - reach) continue;
      const segment = { w, ax, az, bx, bz };
      for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) {
        for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) {
          const id = key(i, j);
          const bucket = grid.get(id);
          if (bucket) bucket.push(segment);
          else grid.set(id, [segment]);
        }
      }
    }
  }
  const clear = (x, z, tx, tz) => {
    for (const s of grid.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) || []) {
      const [d, L2, dx, dz] = segD(x, z, s), hw = s.w / 2;
      if (d < hw + PAD || (d < hw + CROSS && L2 > 1 && Math.abs(dx * tx + dz * tz) / Math.sqrt(L2) < 0.866)) return false;
    }
    return true;
  };
  const crowded = (x, z) => lamps.some(p => (p.x - x) ** 2 + (p.z - z) ** 2 < GAP * GAP);
  for (const { c, w, pts, bridge } of roads) {
    if (bridge || (c !== 1 && c !== 2)) continue;
    const sp = SPACING[c], off = w / 2 + CURB;
    let s = 0, next = sp / 2;
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i];
      const L = Math.hypot(bx - ax, bz - az);
      if (L < 1e-3) continue;
      const tx = (bx - ax) / L, tz = (bz - az) / L;
      for (; next <= s + L; next += sp) {
        const px = ax + tx * (next - s), pz = az + tz * (next - s);
        for (const side of c === 1 ? [1, -1] : [Math.round(next / sp) & 1 ? 1 : -1]) {
          const rx = tz * side, rz = -tx * side;
          const x = px - rx * off, z = pz - rz * off;
          if ((x - cx) ** 2 + (z - cz) ** 2 > R * R || !clear(x, z, tx, tz) || coverAt(x, z) === 3 || crowded(x, z) ||
              isBlocked(x, z, BASE_RADIUS) ||
              isBlocked(x + rx * ARM / 2, z + rz * ARM / 2, ARM_REACH) ||
              isBlocked(x + rx * ARM, z + rz * ARM, HEAD_RADIUS)) {
            continue;
          }
          const p = { x, z, y: heightAt(x, z) + (c === 1 ? 0.44 : 0.42), yaw: Math.atan2(-rz, rx) };
          lamps.push(p);
          if (lamps.length >= maxCount) return lamps;
        }
      }
      s += L;
    }
  }
  return lamps;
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
    if (!streamer.hasTerrainAt(x, z) ||
        landmarks.some(l => inHeroLandmarkExclusion(l, x, z, clearance)) ||
        campuses.some(poly => pointInPoly(x, z, poly)) ||
        gates.some(g => Math.abs(x - g.x) < 14 && Math.abs(z - g.z) < 6)) return true;
    probe.x = x;
    probe.z = z;
    return !!coll.push(probe, Math.max(0.45, clearance));
  };

  function rebuild(x, z) {
    const lamps = placeStreetlights({
      roads: [...streamer.roadWaysAround(x, z, radius + 60)], cx: x, cz: z, R: radius,
      maxCount, heightAt, coverAt, isBlocked,
    });
    lamps.forEach((p, i) => {
      poles.setMatrixAt(i, matrix.makeRotationY(p.yaw).setPosition(p.x, p.y, p.z));
    });
    poles.count = lamps.length;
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
