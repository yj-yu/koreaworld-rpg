// Push 7 + Push 9: 서울 옥상(헬리패드·HVAC·크라운·아파트 경사지붕) + 입면(오피스 유리 캐노피·상가 어닝·한옥 솟을대문) 통합 인스턴서
import * as THREE from '../three-ns.js';
import { assetUrl, pointInPoly } from '../streamer.js';
import { loadGlbGeometries } from '../glb-lite.js';
import { SEOUL_HERO_LANDMARKS, heroLandmarkExclusion, inHeroLandmarkExclusion } from '../districts.js';

const FILES = 'roof-helipad,roof-hvac-tower,roof-crown-frame,apt-gable-crown,building-glass-canopy,commercial-awning,hanok-gate'.split(',');
const FAC = [[4, 12, 2.7, 3.1, 28], [5, 8, 1.4, 2.5, 28], [6, 7, .9, 2.6, 99]];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const segD = (x, z, a, b, c, d) => {
  const dx = c - a, dz = d - b, L = dx * dx + dz * dz, t = L ? clamp(((x - a) * dx + (z - b) * dz) / L, 0, 1) : 0;
  return Math.hypot(x - a - t * dx, z - b - t * dz);
};
const inRect = (P, cx, cz, ux, uz, hx, hz, edge) => {
  if (!pointInPoly(cx, cz, P)) return 0;
  for (let k = 0; k < 4; k++) {
    const a = k & 1 ? hx : -hx, b = k & 2 ? hz : -hz;
    if (!pointInPoly(cx + a * ux - b * uz, cz + a * uz + b * ux, P)) return 0;
  }
  if (edge) for (let n = P.length >> 1, i = 0, j = n - 1; i < n; j = i++)
    if (segD(cx, cz, P[j * 2], P[j * 2 + 1], P[i * 2], P[i * 2 + 1]) < hx + .4) return 0;
  return 1;
};

export function createRooftopProps({ scene, manifest, heightAt, streamer, coll, isLowSpec }) {
  const { lat, lon, kx, kz } = manifest.origin;
  const lms = SEOUL_HERO_LANDMARKS.map(l => heroLandmarkExclusion(l, v => (v - lon) * kx, v => (lat - v) * kz));
  const zones = (manifest.zones || []).map(z => z.poly).filter(p => p?.length > 5);

  const uN = { value: 0 };
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, envMapIntensity: .85 });
  mat.onBeforeCompile = sh => {
    sh.uniforms.uN = uN;
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uN;')
      .replace('#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\nvec3 c=vColor.rgb;float s=clamp((c.b-c.r)*6.,0.,1.),e=.15+1.65*uN;roughnessFactor=.8-.6*s;metalnessFactor=.1+.5*s;totalEmissiveRadiance+=(vec3(4.8,.2,.1)*step(.6,c.r-max(c.g,c.b))+vec3(.2,2.,.5)*step(.5,c.g-max(c.r,c.b))+vec3(2.8,2.,1.)*step(.9,min(c.r,c.g))*step(c.b,.7))*e;');
  };

  const meshes = Array(7).fill(null);
  let ready = 0, disposed = 0, lastC = -1, lastX = 1e9, lastZ = 1e9, dtSum = 9;
  const m4 = new THREE.Matrix4(), scl = new THREE.Vector3();

  const readyPromise = Promise.all(FILES.map((f, i) => loadGlbGeometries(assetUrl(`models/${f}.glb`)).then(l => {
    const g = l && Object.values(l)[0];
    if (!g) return;
    if (disposed) return g.dispose();
    const im = new THREE.InstancedMesh(g, mat, 200);
    im.count = 0; im.frustumCulled = im.visible = false;
    scene.add(meshes[i] = im);
  }, () => {}))).then(() => { ready = !disposed; lastC = -1; });

  const put = (i, x, y, z, yaw, sx = 1, sy = 1, sz = 1) => {
    const m = meshes[i];
    m && m.count < 200 && m.setMatrixAt(m.count++, m4.makeRotationY(yaw).scale(scl.set(sx, sy, sz)).setPosition(x, y, z));
  };

  function rebuild(px, pz) {
    if (!ready) return;
    meshes.forEach(m => m && (m.count = 0));
    const seen = new Set();
    const rd = (x, z, s) => segD(x, z, s.ax, s.az, s.bx, s.bz) - s.w * .5;

    const allSegs = streamer.roadSegsAround?.(px, pz, 290, 5) || [];
    const placeFacade = (P, n, cx, cz, [slot, minE, dep, hw, maxR]) => {
      if (!meshes[slot] || meshes[slot].count >= 200) return;
      const segs = [];
      for (let i = 0; i < allSegs.length; i++) {
        const s = allSegs[i];
        if (Math.abs((s.ax + s.bx) * .5 - cx) < 55 && Math.abs((s.az + s.bz) * .5 - cz) < 55) segs.push(s);
      }
      let best, bestSc = 1e9;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, ax = P[i * 2], az = P[i * 2 + 1], ex = P[j * 2] - ax, ez = P[j * 2 + 1] - az, L = Math.hypot(ex, ez);
        if (L < minE) continue;
        const mx = ax + ex * .5, mz = az + ez * .5;
        let nx = ez / L, nz = -ex / L;
        if (pointInPoly(mx + nx * .4, mz + nz * .4, P)) { nx = -nx; nz = -nz; }
        const fx = mx + nx * dep, fz = mz + nz * dep, wx = nz * hw, wz = nx * hw;
        let minR = 99;
        for (let k = -1; k <= 1; k++) if (coll.roofAt(fx - wx * k, fz + wz * k, 1e9) > -1e8) { minR = 1e9; break; }
        if (minR > maxR) continue;
        for (const s of segs) {
          const d0 = rd(mx, mz, s), d1 = rd(fx, fz, s);
          if (d0 < dep + .55 || d1 < .55 || rd(fx - wx, fz + wz, s) < .55 || rd(fx + wx, fz - wz, s) < .55) { minR = 1e9; break; }
          if (d1 < minR && d1 < d0) minR = d1;
        }
        const sc = minR < 28 ? minR : 40 - Math.min(L, 30);
        if (minR > maxR || sc >= bestSc) continue;
        const hL = heightAt(mx - wx, mz + wz), hR = heightAt(mx + wx, mz - wz);
        if (Math.abs(hL - hR) <= 1) { bestSc = sc; best = [mx, Math.min(heightAt(mx, mz), heightAt(fx, fz), hL, hR), mz, Math.atan2(nx, nz)]; }
      }
      best && put(slot, ...best);
    };

    for (const list of coll.byChunk.values()) for (const b of list) {
      const P = b.pts;
      if (b.tank || b.ledge || !P || P.length < 6 || Math.abs(P[0] - px) > 880 || Math.abs(P[1] - pz) > 880) continue;
      const n = P.length >> 1;
      let cx = 0, cz = 0, bestL = 0, ux = 1, uz = 0;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, x = P[i * 2], z = P[i * 2 + 1], ex = P[j * 2] - x, ez = P[j * 2 + 1] - z, L = Math.hypot(ex, ez);
        cx += x; cz += z;
        if (L > bestL) { bestL = L; ux = ex / L; uz = ez / L; }
      }
      cx /= n; cz /= n;
      const d = Math.hypot(cx - px, cz - pz);
      if (d > 850) continue;
      const bk = (cx | 0) * 1e5 + (cz | 0);
      if (seen.has(bk)) continue;
      seen.add(bk);
      if (lms.some(l => inHeroLandmarkExclusion(l, cx, cz, 8)) || zones.some(p => pointInPoly(cx, cz, p))) continue;

      const h = b.top - heightAt(cx, cz);
      if (h < 2.6) continue;
      const hv = Math.abs(Math.sin(cx + cz * 7) * 997) % 1;

      if (d < 260) {
        if (h >= 28 && !b.pil) placeFacade(P, n, cx, cz, FAC[0]);
        else if (h >= 8 && h <= 25 && !b.pil && hv < .65) placeFacade(P, n, cx, cz, FAC[1]);
        else if (h < 8 && hv < .62 && cx > -1200 && cx < 1700 && cz > -2500 && cz < -450) placeFacade(P, n, cx, cz, FAC[2]);
      }

      if (b.ridge || h < 22) continue;
      let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
      for (let i = 0; i < n; i++) {
        const u = P[i * 2] * ux + P[i * 2 + 1] * uz, v = -P[i * 2] * uz + P[i * 2 + 1] * ux;
        u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v);
      }
      let uS = u1 - u0, vS = v1 - v0;
      if (vS > uS) { [uS, vS] = [vS, uS]; [ux, uz] = [-uz, ux]; }
      const yaw = Math.atan2(-uz, ux);

      if (vS >= 10 && uS >= 18 && uS / vS >= 1.6 && h <= 92 && hv < .85) {
        const sX = clamp(uS * .032, .7, 2.2), sZ = clamp(vS * .064, .6, 1.5);
        if (inRect(P, cx, cz, ux, uz, 10 * sX, 5 * sZ, 0)) {
          put(3, cx, b.top, cz, yaw, sX, clamp(.85 + sZ * .2, .95, 1.22), sZ);
          continue;
        }
      }
      if (h < 34 || vS < 14) continue;
      const s = clamp(vS * .058, .85, 2.1);
      if (inRect(P, cx, cz, ux, uz, 5 * s, 5 * s, 1))
        put(((hv * 3 | 0) + (h >= 65 ? 2 : 0)) % 3,
          cx, b.top, cz, yaw + (hv * 4 | 0) * 1.57, s, clamp(.85 + s * .2, .95, 1.22), s);
    }

    meshes.forEach(m => m && (m.instanceMatrix.needsUpdate = true));
    lastX = px; lastZ = pz;
  }

  return {
    readyPromise,
    update(dt, p, tod) {
      if (!ready || !p) return;
      const low = isLowSpec?.();
      if (!low) {
        const c = streamer.committedCount;
        dtSum += dt;
        if (dtSum > .75 && (c !== lastC || Math.hypot(p.x - lastX, p.z - lastZ) > 140)) {
          lastC = c; dtSum = 0; rebuild(p.x, p.z);
        }
        uN.value = tod === 'night' ? 1 : tod === 'sunset' ? .65 : 0;
      }
      meshes.forEach(m => m && (m.visible = !low && m.count > 0));
    },
    stats() { const c = meshes.map(m => m?.count || 0); return { counts: c, total: c.reduce((a, b) => a + b) }; },
    dispose() {
      if (disposed) return;
      disposed = 1; ready = 0;
      meshes.forEach((m, i) => m && (scene.remove(m), m.geometry.dispose(), m.dispose(), meshes[i] = null));
      mat.dispose();
    },
  };
}
