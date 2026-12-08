// R03 서울 버스정류장 쉘터 + BIS 안내판 — traffic busStops(53) 연동 보도 정렬, 추가 Draw Call ≤ 2
//  1) shelters : 기둥·캔틸레버 지붕·강화유리 후면/측면·벤치·시티라이트 광고판·BIS LED·정류소 표지 폴 병합 InstancedMesh
//                (aKind 정점 속성으로 유리 반사 / 캐노피 LED / BIS 앰버 도트 / 백라이트 패널 발광을 단일 머티리얼에서 분기)
//  2) pools    : 캐노피 하부 조명이 보도에 떨어지는 광원 풀(가산 혼합, DEM 경사 정렬) — 노을/야간에만 visible
// 외부 텍스처/GLB 0 B. 배치는 ./bus-stop-placement.js (three.js 비의존).
import * as THREE from '../three-ns.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SHELTER_LEN, SHELTER_DEPTH, SIGN_DX, SIGN_DV, SIDEWALK_LIFT, stopAnchors, placeBusStops } from './bus-stop-placement.js';
import { createPropBlocker, createTiltPool, stepTodGlow, makePoolMesh } from './streetlights.js';

export { stopAnchors, placeBusStops };

const CANOPY_LED = [1.0, 0.9, 0.78];
const K = { frame: 0, glass: 1, led: 2, bis: 3, panel: 4 };
const POOL_SCALE = [SHELTER_LEN * 0.45, SHELTER_DEPTH * 0.4];
const POOL_PTS = [-1, 0, 1].flatMap(u => [-1, 0, 1].map(v => [u, v]));

// 로컬 +X = 버스 진행 방향, −Z = 차도(승차면), +Z = 후면(건물 쪽), y=0 = 보도 상면
function buildShelterGeometry() {
  const frame = [0.2, 0.21, 0.23], steel = [0.58, 0.6, 0.62], glass = [0.42, 0.5, 0.52];
  const roof = [0.15, 0.16, 0.18], navy = [0.04, 0.16, 0.42], white = [0.9, 0.91, 0.9];
  const parts = [];
  const add = (g, x, y, z, rgb, kind = K.frame) => {
    g.translate(x, y, z);
    const n = g.attributes.position.count, col = new Float32Array(n * 3), kd = new Float32Array(n).fill(kind);
    for (let i = 0; i < n * 3; i++) col[i] = rgb[i % 3];
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('aKind', new THREE.BufferAttribute(kd, 1));
    parts.push(g);
  };
  const box = (w, h, d, x, y, z, rgb, k = K.frame) => add(new THREE.BoxGeometry(w, h, d), x, y, z, rgb, k);
  const H = 2.62, back = SHELTER_DEPTH / 2 - 0.12, front = -SHELTER_DEPTH / 2;
  for (const x of [-3.55, -1.2, 1.2, 3.55]) box(0.1, H + 0.45, 0.1, x, (H - 0.45) / 2, back, frame);
  add(new THREE.BoxGeometry(SHELTER_LEN + 0.3, 0.12, SHELTER_DEPTH + 0.35).rotateX(-0.05), 0, H + 0.05, -0.1, roof);
  box(SHELTER_LEN + 0.3, 0.24, 0.05, 0, H + 0.02, front - 0.3, navy);
  box(2.6, 0.13, 0.02, 0, H + 0.02, front - 0.335, white, K.panel);
  for (const z of [-0.45, 0.25]) box(SHELTER_LEN - 0.6, 0.025, 0.09, 0, H - 0.03, z, CANOPY_LED, K.led);
  box(SHELTER_LEN - 0.2, 1.05, 0.025, 0, 0.72, back, glass, K.glass);
  box(SHELTER_LEN - 0.2, 0.95, 0.025, 0, 1.86, back, glass, K.glass);
  box(SHELTER_LEN - 0.2, 0.06, 0.06, 0, 1.3, back, frame);
  box(SHELTER_LEN - 0.2, 0.06, 0.06, 0, 2.36, back, frame);
  box(0.025, 1.95, SHELTER_DEPTH * 0.62, 3.55, 1.27, back - SHELTER_DEPTH * 0.31, glass, K.glass);
  box(0.2, 2.0, 1.28, -3.68, 1.12, back - 0.62, frame);
  box(0.22, 1.72, 1.06, -3.68, 1.16, back - 0.62, white, K.panel);
  box(3.4, 0.05, 0.4, 0.3, 0.46, back - 0.32, steel);
  box(3.4, 0.3, 0.04, 0.3, 0.72, back - 0.1, steel);
  for (const x of [-1.3, 0.3, 1.9]) box(0.05, 0.46, 0.34, x, 0.22, back - 0.3, frame);
  box(1.7, 0.46, 0.14, 0.6, 2.18, front + 0.38, frame);
  box(1.56, 0.34, 0.16, 0.6, 2.18, front + 0.38, [0.03, 0.025, 0.02], K.bis);
  for (const x of [0.0, 1.2]) box(0.03, 0.3, 0.03, x, 2.52, front + 0.38, frame);
  const sx = SIGN_DX, sz = front + SIGN_DV;
  add(new THREE.CylinderGeometry(0.045, 0.055, 3.4, 8), sx, 1.25, sz, steel);
  box(0.62, 0.62, 0.05, sx, 2.92, sz, navy);
  box(0.5, 0.16, 0.06, sx, 3.04, sz, white, K.panel);
  box(0.62, 0.36, 0.12, sx, 2.28, sz, frame);
  box(0.54, 0.26, 0.13, sx, 2.28, sz, [0.03, 0.025, 0.02], K.bis);
  const merged = mergeGeometries(parts, false);
  parts.forEach(g => g.dispose());
  return merged;
}

function buildShelterMaterial(uGlow, uTime) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.45 });
  mat.onBeforeCompile = shader => {
    shader.uniforms.uGlow = uGlow;
    shader.uniforms.uTime = uTime;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aKind;varying float vKind;varying vec2 vBisUv;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvKind=aKind;vBisUv=uv;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uGlow,uTime;varying float vKind;varying vec2 vBisUv;float isKind(float k){return 1.-step(.5,abs(vKind-k));}float bisHash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.06,isKind(1.));')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=mix(metalnessFactor,.15,isKind(1.));')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\nif(isKind(3.)>.5){vec2 g=vec2(vBisUv.x*48.,vBisUv.y*8.),cell=floor(g);float d=1.-smoothstep(.22,.4,length(fract(g)-.5)),l=step(.5,cell.y)*step(cell.y,3.5)+step(4.5,cell.y)*step(cell.y,6.5),gp=step(4.5,mod(cell.x,6.)),lt=step(.42,bisHash(cell+floor(uTime*.25)*vec2(7.,3.)))*d*l*(1.-gp);totalEmissiveRadiance+=mix(vec3(1.,.18,.04),vec3(1.,.56,.06),step(4.5,cell.y))*lt*(1.1+1.6*uGlow);}totalEmissiveRadiance+=vec3(${CANOPY_LED.map(v => (v * 6).toFixed(2)).join(',')})*uGlow*isKind(2.)+vColor.rgb*(.08+1.35*uGlow)*isKind(4.);`);
  };
  return mat;
}

function buildPoolMaterial(uGlow) {
  return new THREE.ShaderMaterial({
    uniforms: { uGlow, uColor: { value: new THREE.Color().setRGB(CANOPY_LED[0], CANOPY_LED[1], CANOPY_LED[2]) } },
    vertexShader: 'varying vec2 vP;void main(){vP=position.xz;vec4 p=vec4(position,1.);\n#ifdef USE_INSTANCING\np=instanceMatrix*p;\n#endif\ngl_Position=projectionMatrix*modelViewMatrix*p;}',
    fragmentShader: 'uniform float uGlow;uniform vec3 uColor;varying vec2 vP;void main(){float f=(1.-smoothstep(.55,1.,abs(vP.x)))*(1.-smoothstep(.25,1.,abs(vP.y)));if(f<=0.)discard;gl_FragColor=vec4(uColor*(.3*uGlow*f),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
}

export function createBusStops({ scene, manifest, graph, heightAt, coverAt, streamer, coll, isLowSpec, streetlights = null }) {
  const anchors = stopAnchors(graph), maxCount = Math.max(1, anchors.length);
  const uGlow = { value: 0 }, uTime = { value: 0 };
  const geo = buildShelterGeometry(), mat = buildShelterMaterial(uGlow, uTime);
  const shelters = new THREE.InstancedMesh(geo, mat, maxCount);
  shelters.name = 'bus-stops'; shelters.count = 0; shelters.receiveShadow = true;
  shelters.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const poolMat = buildPoolMaterial(uGlow);
  const { poolGeo, pools } = makePoolMesh(maxCount, poolMat, 'bus-stop-pools');
  scene.add(shelters, pools);

  const matrix = new THREE.Matrix4();
  const isBlocked = createPropBlocker({ manifest, streamer, coll });
  const tiltPool = createTiltPool({ streamer, heightAt, coverAt });
  let bx, bz, lastCommit, lastLampVersion, placed = [], sinceRebuild = Infinity, disposed = false, radius = 0;

  function rebuild(x, z, lowSpec) {
    placed = placeBusStops({
      anchors, roads: streamer.roadWaysAround(x, z, radius + 60), cx: x, cz: z, R: radius,
      heightAt, coverAt, isBlocked, avoid: streetlights?.lamps || [],
    });
    let poolCount = 0;
    placed.forEach((p, i) => {
      shelters.setMatrixAt(i, matrix.makeRotationY(p.yaw).setPosition(p.x, p.y, p.z));
      const pm = lowSpec ? null : tiltPool(p.x, p.z, p.yaw, 1, SIDEWALK_LIFT[p.c], POOL_SCALE[0], POOL_SCALE[1], POOL_PTS, 0.08, 0.03);
      if (pm) pools.setMatrixAt(poolCount++, pm);
    });
    shelters.count = placed.length; pools.count = poolCount;
    shelters.instanceMatrix.needsUpdate = pools.instanceMatrix.needsUpdate = true;
    shelters.computeBoundingSphere(); pools.computeBoundingSphere();
    bx = x; bz = z;
  }

  function update(dt, p, tod) {
    if (disposed || !p) return;
    const lowSpec = isLowSpec(), nextRadius = lowSpec ? 280 : 420;
    const commit = streamer.committedCount, lampVersion = streetlights?.version;
    sinceRebuild += dt;
    if (nextRadius !== radius || !(Math.hypot(p.x - bx, p.z - bz) < 110) || lampVersion !== lastLampVersion || (commit !== lastCommit && sinceRebuild >= 0.5)) {
      lastCommit = commit; lastLampVersion = lampVersion; sinceRebuild = 0; radius = nextRadius;
      rebuild(p.x, p.z, lowSpec);
    }
    uTime.value += dt;
    stepTodGlow(uGlow, tod, dt);
    shelters.visible = shelters.count > 0;
    pools.visible = pools.count > 0 && uGlow.value > 0.01;
  }

  return {
    shelters, pools, update,
    get stops() { return placed; },
    get anchors() { return anchors.length; },
    get glow() { return uGlow.value; },
    dispose() {
      if (disposed) return;
      disposed = true;
      scene.remove(shelters, pools);
      shelters.dispose(); pools.dispose(); geo.dispose(); poolGeo.dispose(); mat.dispose(); poolMat.dispose();
      shelters.count = pools.count = 0; shelters.visible = pools.visible = false;
      placed = [];
    },
  };
}
