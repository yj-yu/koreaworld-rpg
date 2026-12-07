// Push 7 + Push 9 + Push 10: 서울 옥상 + 건물 입면 + 도로 레이싱 인프라(문형 표지판·갈매기 표지판·가드레일/시선유도봉) 통합 인스턴서
import * as THREE from '../three-ns.js';
import { assetUrl, pointInPoly } from '../streamer.js';
import { loadGlbGeometries } from '../glb-lite.js';
import { SEOUL_HERO_LANDMARKS, heroLandmarkExclusion, inHeroLandmarkExclusion } from '../districts.js';

const FILES = 'roof-helipad,roof-hvac-tower,roof-crown-frame,apt-gable-crown,building-glass-canopy,commercial-awning,hanok-gate,highway-gantry,curve-chevron,road-delineator'.split(',');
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
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vLY;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLY=position.y;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uN;varying float vLY;')
      .replace('#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\nvec3 c=vColor.rgb;float s=clamp((c.b-c.r)*6.,0.,1.),e=.15+1.65*uN;roughnessFactor=.8-.6*s;metalnessFactor=.1+.5*s;float sg=step(6.2,vLY),wS=step(.75,min(c.r,min(c.g,c.b))),gS=step(.08,c.g)*step(c.r,.03),bS=step(.3,c.b)*step(c.r,.05),aS=step(.45,c.r)*step(.12,c.g)*step(c.b,.05),fy=clamp((vLY-6.25)/2.55,0.,1.),fl=.62+.52*pow(fy,1.25),sM=sg*min(1.,wS+gS+bS+aS),cM=step(.8,vLY)*step(vLY,2.2)*step(.75,c.r)*step(.38,c.g)*step(c.b,.025),dM=step(.7,vLY)*step(vLY,1.6)*step(.75,c.r)*step(.06,c.g)*step(c.g,.22)*step(c.b,.02);totalEmissiveRadiance+=(vec3(4.8,.2,.1)*step(.6,c.r-max(c.g,c.b))+vec3(.2,2.,.5)*step(.5,c.g-max(c.r,c.b))+vec3(2.8,2.,1.)*step(.9,min(c.r,c.g))*step(c.b,.7))*e+(c*fl*mix(vec3(1.85,1.95,1.8),vec3(1.25,1.22,1.12),wS)*mix(vec3(1.),vec3(1.06,1.03,.94),fy)*sM+c*(.72*cM+.58*dM))*uN;');
  };

  const meshes = Array(FILES.length).fill(null);
  let ready = 0, disposed = 0, lastC = -1, lastX = 1e9, lastZ = 1e9, dtSum = 9;
  const m4 = new THREE.Matrix4(), scl = new THREE.Vector3();

  const readyPromise = Promise.all(FILES.map((f, i) => loadGlbGeometries(assetUrl(`models/${f}.glb`)).then(l => {
    const g = l && Object.values(l)[0];
    if (!g) return;
    if (disposed) return g.dispose();
    const im = new THREE.InstancedMesh(g, mat, 200);
    im.count = 0; im.frustumCulled = true; im.visible = false;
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

    const allSegs = streamer.roadSegsAround?.(px, pz, 460, 5) || [];
    const clearOfRoads = (x, z, pad, skip = null) => {
      if (coll.roofAt(x, z, 1e9) > -1e8) return 0;
      for (let i = 0; i < allSegs.length; i++) {
        const s = allSegs[i];
        if (s === skip || Math.abs((s.ax + s.bx) * .5 - x) > 90 || Math.abs((s.az + s.bz) * .5 - z) > 90) continue;
        if (rd(x, z, s) < pad) return 0;
      }
      return 1;
    };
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

    // Push 10: Highway Gantries (7), Curve Chevrons (8) & W-Beam Guardrail/Delineators (9)
    const gantries = [], chevs = [], rails = [];
    const farFrom = (arr, x, z, r2) => !arr.some(([ax, az]) => (ax - x) ** 2 + (az - z) ** 2 < r2);
    for (const w of streamer.roadWaysAround?.(px, pz, 380) || []) {
      if (w.bridge || w.c > 3 || w.w < 7 || !w.pts || w.pts.length < 2) continue;
      const P = w.pts, hw = w.w * .5;
      if (w.w >= 16 && meshes[7]?.count < 200) {
        for (let i = 0; i + 1 < P.length; i++) {
          const [ax, az] = P[i], [bx, bz] = P[i + 1], dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz);
          if (L < 38) continue;
          const mx = (ax + bx) * .5, mz = (az + bz) * .5;
          if ((mx - px) ** 2 + (mz - pz) ** 2 > 380 * 380 || !farFrom(gantries, mx, mz, 260 * 260)) continue;
          if (lms.some(l => inHeroLandmarkExclusion(l, mx, mz, 12)) || zones.some(p => pointInPoly(mx, mz, p))) continue;
          const tx = dx / L, tz = dz / L, nx = tz, nz = -tx, leg = hw + 1.2;
          const l1x = mx + nx * leg, l1z = mz + nz * leg, l2x = mx - nx * leg, l2z = mz - nz * leg;
          if (!clearOfRoads(l1x, l1z, .65) || !clearOfRoads(l2x, l2z, .65)) continue;
          let crossHit = 0;
          for (let j = 0; j < allSegs.length; j++) {
            const o = allSegs[j], odx = o.bx - o.ax, odz = o.bz - o.az, oL = Math.hypot(odx, odz) || 1;
            if (Math.abs((o.ax + o.bx) * .5 - mx) < 48 && Math.abs((o.az + o.bz) * .5 - mz) < 48
              && Math.abs((tx * odx + tz * odz) / oL) < .72 && segD(mx, mz, o.ax, o.az, o.bx, o.bz) < o.w * .5 + 11) { crossHit = 1; break; }
          }
          if (crossHit) continue;
          const gy = Math.min(heightAt(mx, mz), heightAt(l1x, l1z), heightAt(l2x, l2z));
          put(7, mx, gy, mz, Math.atan2(tx, tz), (w.w + 2.4) / 21, 1, 1);
          gantries.push([mx, mz]);
        }
      }
      for (let i = 1; i + 1 < P.length; i++) {
        const [x0, z0] = P[i - 1], [x1, z1] = P[i], [x2, z2] = P[i + 1];
        if ((x1 - px) ** 2 + (z1 - pz) ** 2 > 240 * 240) continue;
        const aX = x1 - x0, aZ = z1 - z0, bX = x2 - x1, bZ = z2 - z1, lA = Math.hypot(aX, aZ), lB = Math.hypot(bX, bZ);
        if (lA < 4 || lB < 4) continue;
        let ux = aX / lA, uz = aZ / lA, vx = bX / lB, vz = bZ / lB;
        const deg = Math.acos(clamp(ux * vx + uz * vz, -1, 1)) * 57.2958;
        if (deg < (w.w >= 10 ? 12 : 20) || deg > 85) continue;
        let cr = ux * vz - uz * vx;
        if (cr > 0) { const tx = ux, tz = uz; ux = -vx; uz = -vz; vx = -tx; vz = -tz; cr = -cr; }
        let ox = -(uz + vz), oz = ux + vx;
        const oL = Math.hypot(ox, oz) || 1;
        ox /= oL; oz /= oL;
        const cx = x1 + ox * (hw + 1.0), cz = z1 + oz * (hw + 1.0);
        if (meshes[8]?.count < 200 && farFrom(chevs, cx, cz, 12 * 12) && clearOfRoads(cx, cz, .65)) {
          put(8, cx, heightAt(cx, cz), cz, Math.atan2(ux * .78 + vx * .22, uz * .78 + vz * .22));
          chevs.push([cx, cz]);
        }
        if (w.w >= 10 && meshes[9]?.count < 200 && lB >= 6.5) {
          const mx = (x1 + x2) * .5, mz = (z1 + z2) * .5, bx = (x2 - x1) / lB, bz = (z2 - z1) / lB;
          let rx = -bz, rz = bx;
          if (rx * ox + rz * oz < 0) { rx = -rx; rz = -rz; }
          const gx = mx + rx * (hw + .85), gz = mz + rz * (hw + .85);
          if (farFrom(rails, gx, gz, 6.4 * 6.4)
            && clearOfRoads(gx, gz, .55) && clearOfRoads(gx - bx * 2.8, gz - bz * 2.8, .55) && clearOfRoads(gx + bx * 2.8, gz + bz * 2.8, .55)) {
            const gy = Math.min(heightAt(gx, gz), heightAt(gx - bx * 2.8, gz - bz * 2.8), heightAt(gx + bx * 2.8, gz + bz * 2.8));
            put(9, gx, gy, gz, Math.atan2(-rx, -rz));
            rails.push([gx, gz]);
          }
        }
      }
    }

    meshes.forEach(m => { if (m) { m.instanceMatrix.needsUpdate = true; if (m.count) m.computeBoundingSphere(); } });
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
