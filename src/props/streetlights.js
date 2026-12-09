// R02 서울 보도 가로등 + 야간 발광 — 상세 Near 간선도로 보도 스냅, 추가 Draw Call ≤ 2
import * as THREE from '../three-ns.js';
import { pointInPoly } from '../streamer.js';
import { SEOUL_HERO_LANDMARKS, heroLandmarkExclusion, inHeroLandmarkExclusion, TIME_MACHINE_RECONSTRUCTIONS } from '../districts.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createStreetlightPlacementScratch, placeStreetlights } from './streetlight-placement.js';

export { placeStreetlights };

const { abs: Mabs, max: Mmax, hypot: Mhypot, cos: Mcos, sin: Msin, exp: Mexp, PI } = Math;
const TOD_GLOW = { sunset: 0.6, night: 1 };
const POOL_EDGE = Array.from({ length: 8 }, (_, i) => [Mcos(i * PI / 4), Msin(i * PI / 4)]);

let TM = {};
export const setTrafficMeta = m => { if (m) TM = m; };
export const getTrafficMeta = () => TM;
export const patchShader = (s, pairs) => pairs.reduce((a, [k, v]) => a.replace(`#include <${k}>`, v), s);

export function colorPart(g, x, y, z, rgb, kind) {
  g.translate(x, y, z);
  if (kind === undefined) g.deleteAttribute('uv');
  const n = g.attributes.position.count, col = new Float32Array(n * 3);
  for (let i = 0; i < n * 3; i++) col[i] = rgb[i % 3];
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  if (kind !== undefined) g.setAttribute('aKind', new THREE.BufferAttribute(new Float32Array(n).fill(kind), 1));
  return g;
}

export function makePoolMat(uGlow, rgb, fragBody) {
  return new THREE.ShaderMaterial({
    uniforms: { uGlow, uColor: { value: new THREE.Color().setRGB(rgb[0], rgb[1], rgb[2]) } },
    vertexShader: TM.poolVert || 'void main(){gl_Position=vec4(0.);}',
    fragmentShader: `uniform float uGlow;uniform vec3 uColor;varying vec2 vP;varying vec3 vW;void main(){${fragBody || 'discard;'}\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
}

function buildPoleGeometry() {
  if (!TM.poleParts) return new THREE.BoxGeometry(1, 1, 1);
  const C = TM.polePal;
  const parts = TM.poleParts.map(([cyl, a, b, c, d, x, y, z, ci]) =>
    colorPart(cyl ? new THREE.CylinderGeometry(a, b, c, d) : new THREE.BoxGeometry(a, b, c), x, y, z, C[ci]));
  const merged = mergeGeometries(parts, false);
  parts.forEach(g => g.dispose());
  return merged;
}

export function createPropBlocker({ manifest, streamer, coll }) {
  const { lat, lon, kx, kz } = manifest.origin;
  const toX = v => (v - lon) * kx, toZ = v => (lat - v) * kz;
  const lms = SEOUL_HERO_LANDMARKS.map(l => heroLandmarkExclusion(l, toX, toZ));
  const camps = (manifest.zones || []).map(z => z.poly).filter(p => p?.length >= 6);
  const gates = TIME_MACHINE_RECONSTRUCTIONS.map(g => ({ x: toX(g.lon), z: toZ(g.lat) }));
  const probe = { x: 0, z: 0 };
  return (x, z, c = 0.45) => {
    if (!streamer.hasTerrainAt(x, z) || lms.some(l => inHeroLandmarkExclusion(l, x, z, c)) ||
        camps.some(p => pointInPoly(x, z, p)) || gates.some(g => Mabs(x - g.x) < 14 && Mabs(z - g.z) < 6)) return true;
    probe.x = x; probe.z = z;
    return !!coll.push(probe, Mmax(0.45, c));
  };
}

export function createTiltPool({ streamer, heightAt, coverAt }) {
  const m = new THREE.Matrix4(), up = new THREE.Vector3(0, 1, 0), nrm = new THREE.Vector3();
  const pos = new THREE.Vector3(), scl = new THREE.Vector3(), smp = new THREE.Vector3();
  const qT = new THREE.Quaternion(), qY = new THREE.Quaternion(), q = new THREE.Quaternion();
  return (x, z, yaw, e, lift, rx, rz, pts, tol, dy = 0) => {
    if (!streamer.hasTerrainAt(x + e, z) || !streamer.hasTerrainAt(x - e, z) ||
        !streamer.hasTerrainAt(x, z + e) || !streamer.hasTerrainAt(x, z - e)) return null;
    nrm.set(-(heightAt(x + e, z) - heightAt(x - e, z)) / (2 * e), 1, -(heightAt(x, z + e) - heightAt(x, z - e)) / (2 * e)).normalize();
    qT.setFromUnitVectors(up, nrm); qY.setFromAxisAngle(up, yaw); q.multiplyQuaternions(qT, qY);
    pos.set(x, heightAt(x, z) + lift + dy, z);
    for (const [u, v] of pts) {
      smp.set(u * rx, 0, v * rz).applyQuaternion(q).add(pos);
      if (!streamer.hasTerrainAt(smp.x, smp.z) || coverAt(smp.x, smp.z) === 3 || Mabs(smp.y - lift - heightAt(smp.x, smp.z)) > tol) return null;
    }
    return m.compose(pos, q, scl.set(rx, 1, rz));
  };
}

export function stepTodGlow(uGlow, tod, dt) {
  const t = TOD_GLOW[tod] || 0;
  uGlow.value += (t - uGlow.value) * (1 - Mexp(-1.5 * dt));
  if (Mabs(t - uGlow.value) < 1e-3) uGlow.value = t;
}

export function makePoolMesh(maxCount, poolMat, name) {
  const g = new THREE.PlaneGeometry(2, 2).rotateX(-PI / 2);
  g.deleteAttribute('uv'); g.deleteAttribute('normal');
  const im = new THREE.InstancedMesh(g, poolMat, maxCount);
  im.name = name; im.count = 0; im.renderOrder = 2; im.visible = false;
  im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  return { poolGeo: g, pools: im };
}

export function createStreetlights({ scene, manifest, heightAt, coverAt, streamer, coll, isLowSpec }) {
  const maxCount = 600, geo = buildPoleGeometry(), uGlow = { value: 0 };
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.48, metalness: 0.55 });
  mat.onBeforeCompile = s => {
    s.uniforms.uGlow = uGlow;
    s.fragmentShader = patchShader(s.fragmentShader, [['common', '#include <common>\nuniform float uGlow;'], ['emissivemap_fragment', TM.poleEmissive || '#include <emissivemap_fragment>']]);
  };
  const poles = new THREE.InstancedMesh(geo, mat, maxCount);
  poles.name = 'streetlights'; poles.count = 0; poles.receiveShadow = true;
  poles.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const poolMat = makePoolMat(uGlow, TM.led || [1, 0.82, 0.64], TM.lightPoolFrag);
  const { poolGeo, pools } = makePoolMesh(maxCount, poolMat, 'streetlight-pools');
  pools.frustumCulled = true;
  scene.add(poles, pools);

  const matrix = new THREE.Matrix4(), placementScratch = createStreetlightPlacementScratch();
  const isBlocked = createPropBlocker({ manifest, streamer, coll }), tiltPool = createTiltPool({ streamer, heightAt, coverAt });
  let bx, bz, lastCommit, sinceRebuild = Infinity, disposed = false, radius = 0, placedLamps = [], version = 0;

  function rebuild(x, z) {
    const lamps = placeStreetlights({ roads: [...streamer.roadWaysAround(x, z, radius + 60)], cx: x, cz: z, R: radius, maxCount, heightAt, coverAt, isBlocked, requireSidewalk: true }, placementScratch);
    let poolCount = 0;
    lamps.forEach((p, i) => {
      poles.setMatrixAt(i, matrix.makeRotationY(p.yaw).setPosition(p.x, p.y, p.z));
      const [rx, rz, lift] = TM.pool?.[p.c] || [7.5, 10, 0.29], pm = tiltPool(p.hx, p.hz, p.yaw, 2.5, lift, rx, rz, POOL_EDGE, 0.16);
      if (pm) pools.setMatrixAt(poolCount++, pm);
    });
    poles.count = lamps.length; placedLamps = lamps; version++; pools.count = poolCount;
    poles.instanceMatrix.needsUpdate = pools.instanceMatrix.needsUpdate = true;
    poles.computeBoundingSphere(); pools.computeBoundingSphere();
    bx = x; bz = z;
  }

  function update(dt, p, tod) {
    if (disposed || !p) return;
    const nextRadius = isLowSpec() ? 280 : 420, commit = streamer.committedCount;
    sinceRebuild += dt;
    if (!streamer?.isFastFlight?.() && (nextRadius !== radius || !(Mhypot(p.x - bx, p.z - bz) < 110) || (commit !== lastCommit && sinceRebuild >= 0.5))) {
      lastCommit = commit; sinceRebuild = 0; radius = nextRadius; rebuild(p.x, p.z);
    }
    stepTodGlow(uGlow, tod, dt);
    poles.visible = poles.count > 0;
    pools.visible = pools.count > 0 && uGlow.value > 0.01;
  }

  return {
    poles, pools, update,
    get glow() { return uGlow.value; },
    get lamps() { return placedLamps; },
    get version() { return version; },
    dispose() {
      if (disposed) return;
      disposed = true; scene.remove(poles, pools);
      for (const o of [poles, pools, geo, poolGeo, mat, poolMat]) o.dispose();
      poles.count = pools.count = 0; poles.visible = pools.visible = false;
      placedLamps = []; version++;
    },
  };
}
