// Push 7: 서울 고층 빌딩(h >= 34m) 옥상 헬리패드 · HVAC 냉각탑 · 건축 크라운 지연 로드 프롭 (최대 3 Draw Calls, 모바일 lowspec 0 DC)
import * as THREE from '../three-ns.js';
import { assetUrl, pointInPoly } from '../streamer.js';
import { loadGlbGeometries } from '../glb-lite.js';
import { SEOUL_HERO_LANDMARKS, heroLandmarkExclusion, inHeroLandmarkExclusion, TIME_MACHINE_RECONSTRUCTIONS } from '../districts.js';

const MODELS = ['models/roof-helipad.glb', 'models/roof-hvac-tower.glb', 'models/roof-crown-frame.glb'];
const MAX_PER_TYPE = 220;
const MIN_H = 34;
const MIN_SPAN = 14;
const MAX_RADIUS = 850;
const TOD_NIGHT = { sunset: 0.65, night: 1 };

function hash2(a, b) {
  let h = Math.imul((a * 73856093) ^ (b * 19349663), 2654435761);
  h ^= h >>> 13; h = Math.imul(h, 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function insideWithEdgeMargin(P, cx, cz, ux, uz, halfR) {
  const n = P.length >> 1;
  const vx = -uz, vz = ux;
  if (!pointInPoly(cx, cz, P)) return false;
  // 4 oriented corners must lie inside building polygon
  for (let sx = -1; sx <= 1; sx += 2) {
    for (let sz = -1; sz <= 1; sz += 2) {
      if (!pointInPoly(cx + (sx * ux + sz * vx) * halfR, cz + (sx * uz + sz * vz) * halfR, P)) return false;
    }
  }
  // Minimum edge clearance from centroid prevents overhangs on concave/L-shaped roofs
  const minD2 = (halfR + 0.5) * (halfR + 0.5);
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const ax = P[j * 2], az = P[j * 2 + 1], dx = P[i * 2] - ax, dz = P[i * 2 + 1] - az;
    const L = dx * dx + dz * dz;
    const t = L ? Math.max(0, Math.min(1, ((cx - ax) * dx + (cz - az) * dz) / L)) : 0;
    const ex = cx - ax - t * dx, ez = cz - az - t * dz;
    if (ex * ex + ez * ez < minD2) return false;
  }
  return true;
}

export function createRooftopProps({ scene, manifest, heightAt, streamer, coll, isLowSpec }) {
  const { lat, lon, kx, kz } = manifest.origin;
  const toX = v => (v - lon) * kx;
  const toZ = v => (lat - v) * kz;
  const landmarks = SEOUL_HERO_LANDMARKS.map(l => heroLandmarkExclusion(l, toX, toZ));
  const campuses = (manifest.zones || []).map(z => z.poly).filter(p => p?.length >= 6);
  const gates = TIME_MACHINE_RECONSTRUCTIONS.map(g => ({ x: toX(g.lon), z: toZ(g.lat) }));

  const uNight = { value: 0 };
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.52, metalness: 0.34, envMapIntensity: 0.85,
  });
  mat.customProgramCacheKey = () => 'seoul-rooftop-props-v1';
  mat.onBeforeCompile = shader => {
    shader.uniforms.uNight = uNight;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uNight;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  float bMask = step(0.65, vColor.r - max(vColor.g, vColor.b));
  float gMask = step(0.55, vColor.g - max(vColor.r, vColor.b));
  totalEmissiveRadiance += vec3(4.8, 0.18, 0.09) * bMask * (0.30 + 1.55 * uNight)
    + vec3(0.20, 2.2, 0.55) * gMask * (0.15 + 0.95 * uNight);`);
  };

  const meshes = [null, null, null];
  const geos = [null, null, null];
  const counts = [0, 0, 0];
  let ready = false, disposed = false, lowSpecOverride = null;
  let lastCommit = -1, lastX = 1e9, lastZ = 1e9, sinceRebuild = Infinity;

  const m4 = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const scl = new THREE.Vector3();
  const Y_AXIS = new THREE.Vector3(0, 1, 0);

  const readyPromise = Promise.all(
    MODELS.map(p => loadGlbGeometries(assetUrl(p)).catch(() => null))
  ).then(loaded => {
    if (disposed) {
      for (const glb of loaded) if (glb) for (const g of Object.values(glb)) g.dispose();
      return;
    }
    for (let i = 0; i < 3; i++) {
      const geo = loaded[i]?.Rooftop || (loaded[i] ? Object.values(loaded[i])[0] : null);
      if (!geo) continue;
      geos[i] = geo;
      const im = new THREE.InstancedMesh(geo, mat, MAX_PER_TYPE);
      im.name = `rooftop-prop-${i}`;
      im.count = 0;
      im.frustumCulled = false;
      im.castShadow = false;
      im.receiveShadow = false;
      im.visible = false;
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      scene.add(im);
      meshes[i] = im;
    }
    ready = true;
    lastCommit = -1; // force rebuild on next update
  });

  function isExcluded(cx, cz) {
    if (landmarks.some(l => inHeroLandmarkExclusion(l, cx, cz, 8))) return true;
    if (campuses.some(poly => pointInPoly(cx, cz, poly))) return true;
    if (gates.some(g => Math.abs(cx - g.x) < 16 && Math.abs(cz - g.z) < 10)) return true;
    return false;
  }

  function rebuild(px, pz) {
    if (!ready || disposed) return;
    counts[0] = counts[1] = counts[2] = 0;
    const seen = new Set();

    for (const list of coll.byChunk.values()) {
      for (let bi = 0; bi < list.length; bi++) {
        const b = list[bi];
        if (b.tank || b.ridge || !b.pts || b.pts.length < 6) continue;
        if (b.x1 - b.x0 < MIN_SPAN || b.z1 - b.z0 < MIN_SPAN) continue;

        const P = b.pts, n = P.length >> 1;
        let cx = 0, cz = 0;
        for (let i = 0; i < n; i++) { cx += P[i * 2]; cz += P[i * 2 + 1]; }
        cx /= n; cz /= n;

        const dx = cx - px, dz = cz - pz;
        if (dx * dx + dz * dz > MAX_RADIUS * MAX_RADIUS) continue;

        const h = b.top - heightAt(cx, cz);
        if (h < MIN_H) continue;

        const bk = Math.round(cx) * 65536 + Math.round(cz);
        if (seen.has(bk)) continue;
        seen.add(bk);
        if (isExcluded(cx, cz)) continue;

        // Principal axis from longest edge for flush alignment with building walls
        let bestL = 0, ux = 1, uz = 0;
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n;
          const ex = P[j * 2] - P[i * 2], ez = P[j * 2 + 1] - P[i * 2 + 1];
          const L = Math.hypot(ex, ez);
          if (L > bestL) { bestL = L; ux = ex / L; uz = ez / L; }
        }
        let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
        for (let i = 0; i < n; i++) {
          const x = P[i * 2], z = P[i * 2 + 1];
          const u = x * ux + z * uz, v = -x * uz + z * ux;
          if (u < u0) u0 = u; if (u > u1) u1 = u;
          if (v < v0) v0 = v; if (v > v1) v1 = v;
        }
        const minSpan = Math.min(u1 - u0, v1 - v0);
        if (minSpan < MIN_SPAN) continue;

        const sXZ = Math.min(2.1, Math.max(0.85, (minSpan * 0.58) / 10));
        if (!insideWithEdgeMargin(P, cx, cz, ux, uz, 5.1 * sXZ)) continue;

        const hv = hash2(Math.round(cx * 3), Math.round(cz * 3));
        const kind = h >= 65
          ? (hv < 0.40 ? 2 : hv < 0.78 ? 0 : 1)
          : (hv < 0.36 ? 0 : hv < 0.74 ? 1 : 2);
        const im = meshes[kind];
        if (!im || counts[kind] >= MAX_PER_TYPE) continue;

        const sY = Math.min(1.22, Math.max(0.95, 0.90 + sXZ * 0.14));
        const yaw = Math.atan2(-uz, ux) + (Math.floor(hv * 16) % 4) * (Math.PI * 0.5);
        pos.set(cx, b.top, cz);
        quat.setFromAxisAngle(Y_AXIS, yaw);
        scl.set(sXZ, sY, sXZ);
        m4.compose(pos, quat, scl);
        im.setMatrixAt(counts[kind]++, m4);
      }
    }

    for (let i = 0; i < 3; i++) {
      const im = meshes[i];
      if (!im) continue;
      im.count = counts[i];
      im.instanceMatrix.needsUpdate = true;
    }
    lastX = px; lastZ = pz;
  }

  function setLowSpec(flag) {
    lowSpecOverride = flag === null || flag === undefined ? null : !!flag;
    const hide = lowSpecOverride !== null ? lowSpecOverride : !!isLowSpec?.();
    for (let i = 0; i < 3; i++) {
      if (meshes[i]) meshes[i].visible = !hide && counts[i] > 0;
    }
  }

  function update(dt, p, tod) {
    if (disposed || !ready || !p) return;
    const low = lowSpecOverride !== null ? lowSpecOverride : !!isLowSpec?.();
    if (low) {
      for (let i = 0; i < 3; i++) if (meshes[i]) meshes[i].visible = false;
      return;
    }
    const commit = streamer.committedCount;
    sinceRebuild += dt;
    if (commit !== lastCommit || Math.hypot(p.x - lastX, p.z - lastZ) > 160 || sinceRebuild > 2.5) {
      if (commit !== lastCommit || sinceRebuild >= 0.25) {
        lastCommit = commit;
        sinceRebuild = 0;
        rebuild(p.x, p.z);
      }
    }
    uNight.value = TOD_NIGHT[tod] || 0;
    for (let i = 0; i < 3; i++) {
      if (meshes[i]) meshes[i].visible = counts[i] > 0;
    }
  }

  return {
    readyPromise,
    update,
    setLowSpec,
    stats: () => ({ helipads: counts[0], hvac: counts[1], crowns: counts[2], total: counts[0] + counts[1] + counts[2] }),
    dispose() {
      if (disposed) return;
      disposed = true;
      for (let i = 0; i < 3; i++) {
        if (meshes[i]) {
          scene.remove(meshes[i]);
          meshes[i].dispose();
          meshes[i] = null;
        }
        if (geos[i]) {
          geos[i].dispose();
          geos[i] = null;
        }
        counts[i] = 0;
      }
      mat.dispose();
    },
  };
}
