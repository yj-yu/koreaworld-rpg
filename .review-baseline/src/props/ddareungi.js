// R06 따릉이(서울 공공자전거) 대여소 — 지하철역 출구 50곳 · 한강공원 진입로 보도 스냅, 추가 Draw Call ≤ 2
//  1) racks : 거치대(은회색 몸체 + 녹색 캡 + 잠금 암 + 상태 LED) + 대여소 표지(녹색 패널) — R04 aType/aPart 퇴화 삼각형 분기 1 Draw Call
//  2) bikes : 녹색 자전거(스텝스루 프레임 · 24" 바퀴 + 절차 스포크 · 녹색 펜더/체인가드/앞 바구니 · 전조등/후미 반사기) 1 Draw Call
// 노을/야간: 거치대 LED · 표지 패널 · 전조등/반사기 발광(R04 재귀반사 kind 1 공유). 외부 텍스처/GLB 0 B, 그림자 투사 0.
// 형상 치수는 공공자전거 일반형(바퀴 24", 전장 ~1.75m) 참고 예시값. 배치는 ./ddareungi-placement.js (three.js 비의존).
import * as THREE from '../three-ns.js';
import { buildMaterial } from './sidewalk-props.js';
import { makeBlocker, instanced, typeAttribute, commit, disposeAll, glowStep, rebuildGate, makeParts, facilityAvoid } from './prop-kit.js';
import { HANGANG_GATES, REAR_WHEEL, FRONT_WHEEL, placeDdareungi } from './ddareungi-placement.js';

export { placeDdareungi };

// aKind: 0 도장 금속 · 1 발광(LED/패널/등) · 2 바구니 망(절개) · 5 고무/수지(무광) · 6 스포크 휠(방사 절개)
const K = { metal: 0, glow: 1, mesh: 2, rubber: 5, spokes: 6 };
const MAX = { docks: 420, bikes: 420, signs: 60 };
const GREEN = [0.05, 0.42, 0.2], SILVER = [0.72, 0.74, 0.74], BLACK = [0.03, 0.03, 0.03];
const EXT = {
  color: 'if(isKind(6.)>.5){vec2 w=vPropUv-.5;float r=length(w);if(r>.07&&fract(atan(w.y,w.x)*5.73)>.16)discard;}',
  pbr: 'if(vKind>4.5){metalnessFactor=isKind(6.);roughnessFactor=.88-.6*isKind(6.);}',
};

// XY 평면 두 점을 잇는 관(프레임 튜브)
const tube = (add, ax, ay, bx, by, r, rgb, z = 0) => {
  const g = new THREE.CylinderGeometry(r, r, Math.hypot(bx - ax, by - ay), 6).rotateZ(Math.atan2(by - ay, bx - ax) - Math.PI / 2);
  add(g, (ax + bx) / 2, (ay + by) / 2, z, rgb);
};

// 로컬 +X = 앞, y=0 = 보도 상면
function buildBikeGeometry() {
  const { add, merge } = makeParts();
  for (const x of [REAR_WHEEL, FRONT_WHEEL]) {
    add(new THREE.TorusGeometry(0.305, 0.028, 6, 20), x, 0.33, 0, BLACK, K.rubber);                    // 타이어
    add(new THREE.TorusGeometry(0.275, 0.012, 4, 20), x, 0.33, 0, SILVER);                              // 림
    for (const ry of [0, Math.PI]) add(new THREE.CircleGeometry(0.27, 20).rotateY(ry), x, 0.33, 0, SILVER, K.spokes);
    add(new THREE.CylinderGeometry(0.035, 0.035, 0.12, 8).rotateX(Math.PI / 2), x, 0.33, 0, SILVER);  // 허브(드럼)
    add(new THREE.TorusGeometry(0.36, 0.022, 4, 10, Math.PI * 0.82).rotateZ(x < 0 ? Math.PI * 0.3 : -0.25), x, 0.33, 0, GREEN);  // 펜더
  }
  // 스텝스루 프레임(낮은 다운튜브) · 시트튜브 · 체인/시트스테이 · 포크 · 헤드
  tube(add, 0.42, 0.84, 0.16, 0.4, 0.03, SILVER);
  tube(add, 0.16, 0.4, 0, 0.32, 0.03, SILVER);
  tube(add, 0, 0.32, -0.15, 0.86, 0.025, SILVER);
  for (const z of [-0.05, 0.05]) {
    tube(add, 0, 0.32, -0.52, 0.33, 0.012, SILVER, z);
    tube(add, -0.13, 0.78, -0.52, 0.33, 0.012, SILVER, z);
    tube(add, 0.42, 0.84, 0.55, 0.33, 0.014, SILVER, z);
  }
  tube(add, 0.4, 0.8, 0.37, 1.0, 0.032, GREEN);
  tube(add, 0.37, 1.0, 0.28, 1.06, 0.018, SILVER);
  add(new THREE.CylinderGeometry(0.012, 0.012, 0.56, 6).rotateX(Math.PI / 2), 0.28, 1.06, 0, SILVER); // 핸들바
  for (const z of [-0.25, 0.25]) add(new THREE.CylinderGeometry(0.018, 0.018, 0.1, 6).rotateX(Math.PI / 2), 0.28, 1.06, z, BLACK, K.rubber);
  tube(add, -0.15, 0.86, -0.18, 0.96, 0.014, SILVER);
  add(new THREE.BoxGeometry(0.26, 0.06, 0.15), -0.19, 0.99, 0, BLACK, K.rubber);                       // 안장
  add(new THREE.BoxGeometry(0.58, 0.12, 0.015).rotateZ(0.02), -0.25, 0.36, 0.07, GREEN);             // 체인가드
  add(new THREE.CylinderGeometry(0.1, 0.1, 0.012, 14).rotateX(Math.PI / 2), 0, 0.32, 0.06, SILVER);   // 체인링
  for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.09, 0.02, 0.1), s * 0.15, 0.32 - s * 0.1, s * 0.14, BLACK, K.rubber);  // 페달
  // 앞 바구니(녹색 망) + 전조등 · 후미 반사기
  add(new THREE.BoxGeometry(0.34, 0.24, 0.36), 0.6, 0.98, 0, GREEN, K.mesh);
  add(new THREE.BoxGeometry(0.36, 0.03, 0.38), 0.6, 0.86, 0, GREEN);
  add(new THREE.BoxGeometry(0.03, 0.06, 0.09), 0.79, 0.82, 0, [1, 0.96, 0.85], K.glow);
  add(new THREE.BoxGeometry(0.02, 0.05, 0.08), -0.82, 0.56, 0, [0.9, 0.05, 0.03], K.glow);
  return merge();
}

// part 0 = 거치대(로컬 +X = 자전거 쪽), part 1 = 대여소 표지(쌍면 녹색 패널)
function buildRackGeometry() {
  const { add, merge } = makeParts();
  const grey = [0.5, 0.52, 0.52];
  add(new THREE.BoxGeometry(0.34, 0.04, 0.3), 0.04, 0.02, 0, grey);
  add(new THREE.BoxGeometry(0.14, 1.05, 0.2), 0, (0.8 - 0.25) / 2, 0, SILVER);       // 몸체(−0.25m 매립)
  add(new THREE.BoxGeometry(0.16, 0.07, 0.22), 0, 0.82, 0, GREEN);                    // 녹색 캡
  add(new THREE.BoxGeometry(0.26, 0.09, 0.1), 0.17, 0.62, 0, grey);                   // 잠금 암
  add(new THREE.BoxGeometry(0.012, 0.05, 0.08), 0.075, 0.72, 0, [0.15, 1, 0.35], K.glow);  // 상태 LED
  add(new THREE.CylinderGeometry(0.045, 0.05, 2.9, 8), 0, 1.15, 0, grey, K.metal, 1);  // 표지 폴(−0.3m 매립)
  add(new THREE.BoxGeometry(0.62, 0.46, 0.05), 0, 2.4, 0, GREEN, K.glow, 1);
  add(new THREE.BoxGeometry(0.5, 0.07, 0.06), 0, 2.28, 0, [0.95, 0.97, 0.95], K.glow, 1);
  add(new THREE.BoxGeometry(0.66, 0.04, 0.08), 0, 2.65, 0, grey, K.metal, 1);
  return merge();
}

export function createDdareungi({
  scene, manifest, heightAt, coverAt, streamer, coll, isLowSpec,
  streetlights = null, busStops = null, sidewalkProps = null, getHubs = () => null,
}) {
  const { lat, lon, kx, kz } = manifest.origin;
  const gates = HANGANG_GATES.map(([la, lo]) => ({ x: (lo - lon) * kx, z: (lat - la) * kz, snap: 250 }));
  const uGlow = { value: 0 };
  const mat = buildMaterial(uGlow, EXT);
  const geos = [buildRackGeometry(), buildBikeGeometry()];
  const racks = instanced(scene, geos[0], mat, MAX.docks + MAX.signs, 'ddareungi-racks');
  const bikes = instanced(scene, geos[1], mat, MAX.bikes, 'ddareungi-bikes');
  const typeAttr = typeAttribute(geos[0], MAX.docks + MAX.signs);
  const matrix = new THREE.Matrix4(), tilt = new THREE.Matrix4();
  const gate = rebuildGate(isLowSpec, [200, 340], 90, 1.5);
  const isBlocked = makeBlocker(manifest, streamer, coll, 0.3);
  let placed = { docks: [], bikes: [], signs: [], stations: 0 }, disposed = false;

  // R04 소품(볼라드·소화전·가로수 보호판·방호울타리) 발자국 회피
  function propAvoid() {
    const p = sidewalkProps?.placed, out = [];
    if (!p) return out;
    for (const b of p.bollards) out.push({ x: b.x, z: b.z, r: 0.2 });
    for (const h of p.hydrants) out.push({ x: h.x, z: h.z, r: 0.35 });
    for (const t of p.trees) out.push({ x: t.x, z: t.z, r: 0.9 });
    for (const f of p.fences) {
      const ux = Math.cos(f.yaw), uz = -Math.sin(f.yaw);
      for (let u = -f.len / 2; u <= f.len / 2 + 0.01; u += 0.5) out.push({ x: f.x + ux * u, z: f.z + uz * u, r: 0.1 });
    }
    return out;
  }

  function rebuild(x, z, radius, hubs) {
    const anchors = [...gates];
    for (const h of hubs) if (Number.isFinite(h.exitX) && Number.isFinite(h.exitZ)) anchors.push({ x: h.exitX, z: h.exitZ, snap: 60 });
    placed = placeDdareungi({
      roads: streamer.roadWaysAround(x, z, radius + 260), anchors, cx: x, cz: z, R: radius,
      heightAt, coverAt, isBlocked, avoid: [...facilityAvoid(streetlights, busStops, hubs), ...propAvoid()], max: MAX,
    });
    let n = 0;
    for (const [list, type] of [[placed.docks, 0], [placed.signs, 1]]) {
      for (const p of list) {
        racks.setMatrixAt(n, matrix.makeRotationY(p.yaw).setPosition(p.x, p.y, p.z));
        typeAttr.array[n++] = type;
      }
    }
    placed.bikes.forEach((p, i) => bikes.setMatrixAt(i,
      matrix.makeRotationY(p.yaw).multiply(tilt.makeRotationZ(p.pitch)).setPosition(p.x, p.y, p.z)));
    racks.count = n;
    bikes.count = placed.bikes.length;
    typeAttr.needsUpdate = true;
    commit([racks, bikes]);
  }

  function update(dt, p, tod) {
    if (disposed || !p) return;
    const hubs = getHubs() || [];
    const keys = [streamer.committedCount, streetlights?.version, busStops?.stops, sidewalkProps?.version];
    for (const h of hubs) keys.push(h.exitX, h.exitZ, h.totemX, h.totemZ);
    const r = gate.tick(dt, p, keys);
    if (r) rebuild(p.x, p.z, r, hubs);
    glowStep(uGlow, tod, dt);
  }

  return {
    racks, bikes, update,
    get placed() { return placed; },
    get glow() { return uGlow.value; },
    dispose() {
      if (disposed) return;
      disposed = true;
      disposeAll(scene, [racks, bikes], [...geos, mat]);
      placed = { docks: [], bikes: [], signs: [], stations: 0 };
    },
  };
}
