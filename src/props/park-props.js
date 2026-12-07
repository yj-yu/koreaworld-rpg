// R05 서울 주요 공원 조경 소품 팩 — 여의도·서울숲·올림픽·보라매·어린이대공원·북서울꿈의숲 내부 한정, 추가 Draw Call ≤ 3
//  1) pavilions : 사모정 정자(화강석 기단·계단 + 원기둥 4 + 마루 + 3면 평난간 + 창방·단청 띠 + 곡선 처마 사모지붕 + 절병통)
//  2) lamps     : 공원등(콘크리트 기초 + 흑회색 테이퍼 폴 + 장식 칼라 + 유백 글로브 + 갓) — 노을/야간 글로브 점등
//  3) furniture : 2인 등받이 벤치(주철 프레임 + 목재 살) + 공원 안내판(쌍기둥 + 지도면) — R04 와 같은 aType/aPart
//                 퇴화 삼각형 분기로 한 InstancedMesh · 한 Draw Call
// 외부 텍스처/GLB 0 B (기와 골·단청·목리·화강석·안내지도는 절차 셰이더). 공원 외곽선 = public/data/seoul-parks.json(OSM ODbL, 지연 fetch — JS 번들 0 B).
// 배치는 ./park-props-placement.js (three.js 비의존). 그림자 투사는 끄고(추가 섀도 패스 Draw Call 0) 정자 마루·기둥 하부에
// 처마 그늘 톤을 정점색으로 구워 넣는다.
import * as THREE from '../three-ns.js';
import { InstancedBufferAttribute } from 'three';
import { pointInPoly, assetUrl } from '../streamer.js';
import { SEOUL_HERO_LANDMARKS, heroLandmarkExclusion, inHeroLandmarkExclusion, TIME_MACHINE_RECONSTRUCTIONS } from '../districts.js';
import { makeParts, buildMaterial } from './sidewalk-props.js';
import { localParks, placeParkProps, proceduralTrunks, PAVILION_HALF, PAVILION_EAVE } from './park-props-placement.js';

export { placeParkProps };

// 노을 = 점등 직후(감광), 야간 = 정격
const TOD_GLOW = { sunset: 0.55, night: 1 };
// 부재 종류(aKind, R04 와 공유 번호): 0 도장 금속, 1 공원등 글로브(발광), 2 평난간 살대(절개), 5 목재(결), 6 기와(골), 7 단청 띠, 8 안내 지도면, 9 화강석
const K = { paint: 0, globe: 1, lattice: 2, wood: 5, tile: 6, dancheong: 7, map: 8, granite: 9 };
const MAX = { pavilions: 40, lamps: 700, furniture: 640 };
const MAX_SIGNS = 120;

// box([w, h, d], x, y, z, rgb, kind, part) / cyl([rTop, rBottom, h, seg], …) — add() 축약
const boxer = add => (a, ...r) => add(new THREE.BoxGeometry(...a), ...r);
const cyler = add => (a, ...r) => add(new THREE.CylinderGeometry(...a), ...r);

// 곡선 처마 사모지붕 — half = 처마 끝 반폭, rise = 용마루(꼭지) 높이, 추녀 솟음 = 모서리일수록 처마가 들림
function roofSurface(half, rise, lift, down) {
  const g = new THREE.PlaneGeometry(half * 2, half * 2, 20, 20).rotateX(down ? Math.PI / 2 : -Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    const m = Math.max(Math.abs(x), Math.abs(z)) / half, c = Math.min(Math.abs(x), Math.abs(z)) / half;
    // 오목한 지붕면(현수 곡선 근사) + 모서리 추녀 솟음
    const y = rise * (1 - m) ** 1.35 + lift * m ** 3 * (0.35 + 0.65 * c * c);
    p.setY(i, y - (down ? 0.1 : 0));
  }
  g.computeVertexNormals();
  return g;
}

// 로컬 y=0 = 기단 하단 지반(발자국 최저점), +Z = 정면(산책로 쪽)
function buildPavilionGeometry() {
  const { add, merge } = makeParts(), box = boxer(add), cyl = cyler(add);
  const granite = [0.62, 0.6, 0.56], column = [0.42, 0.16, 0.1], shadeCol = [0.3, 0.12, 0.08];
  const floor = [0.36, 0.25, 0.16], beam = [0.4, 0.17, 0.11], tile = [0.2, 0.21, 0.23], rafter = [0.16, 0.34, 0.29];
  const B = PAVILION_HALF, TOP = 0.45;
  // 화강석 기단(−1.0m 매립 스커트로 경사 흡수) + 정면 2단 계단
  box([B * 2, TOP + 1.0, B * 2], 0, (TOP - 1.0) / 2, 0, granite, K.granite);
  box([1.4, 0.3 + 1.0, 0.36], 0, (0.3 - 1.0) / 2, B + 0.18, granite, K.granite);
  box([1.4, 0.15 + 1.0, 0.36], 0, (0.15 - 1.0) / 2, B + 0.54, granite, K.granite);
  // 주초석 + 원기둥 4 (처마 그늘로 하부가 어두움 → 기둥 상부 밝은 톤, 하부 그늘 톤을 두 토막으로)
  const C = 1.85, COL_TOP = 3.05;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    cyl([0.2, 0.22, 0.14, 8], sx * C, TOP + 0.07, sz * C, granite, K.granite);
    cyl([0.13, 0.14, 0.9, 10], sx * C, TOP + 0.14 + 0.45, sz * C, shadeCol, K.wood);
    cyl([0.125, 0.13, COL_TOP - TOP - 1.04, 10], sx * C, (TOP + 1.04 + COL_TOP) / 2, sz * C, column, K.wood);
  }
  // 우물마루(목재 결) — 기단 위 0.5m, 귀틀로 둘러싼 마루 하부
  const FL = TOP + 0.5;
  box([C * 2 + 0.3, 0.1, C * 2 + 0.3], 0, FL, 0, floor, K.wood);
  box([C * 2 + 0.36, 0.5, C * 2 + 0.36], 0, TOP + 0.25, 0, shadeCol, K.wood);   // 마루 귀틀(하부 그늘 톤)
  // 3면 평난간(정면 개방): 돌란대 + 살대 면(절개 셰이더)
  const RH = FL + 0.62;
  for (const [w, d, x, z] of [[C * 2, 0.08, 0, -C], [0.08, C * 2, C, 0], [0.08, C * 2, -C, 0]]) {
    box([w, 0.07, d], x, RH, z, beam, K.wood);
    box([w, 0.05, d], x, FL + 0.1, z, beam, K.wood);
    box([w < 0.1 ? 0.02 : w, 0.5, d < 0.1 ? 0.02 : d], x, FL + 0.36, z, beam, K.lattice);
  }
  // 정면 좌우 짧은 난간(가운데 1.6m 출입구)
  for (const sx of [-1, 1]) {
    box([C - 0.8, 0.07, 0.08], sx * (C + 0.8) / 2, RH, C, beam, K.wood);
    box([C - 0.8, 0.5, 0.02], sx * (C + 0.8) / 2, FL + 0.36, C, beam, K.lattice);
  }
  // 창방(도리 받침) + 단청 띠
  for (const [w, d, x, z] of [[C * 2 + 0.3, 0.22, 0, C], [C * 2 + 0.3, 0.22, 0, -C], [0.22, C * 2 + 0.3, C, 0], [0.22, C * 2 + 0.3, -C, 0]]) {
    box([w, 0.26, d], x, COL_TOP + 0.13, z, beam, K.wood);
    box([w + 0.02, 0.2, d + 0.02], x, COL_TOP - 0.1, z, rafter, K.dancheong);
  }
  // 곡선 처마 사모지붕: 상면(기와 골) + 하면(뇌록 서까래 반자)
  const EAVE = COL_TOP + 0.26;
  add(roofSurface(PAVILION_EAVE, 1.9, 0.38, false), 0, EAVE + 0.12, 0, tile, K.tile);
  add(roofSurface(PAVILION_EAVE, 1.9, 0.38, true), 0, EAVE + 0.12, 0, rafter, K.dancheong);
  // 절병통(꼭지 장식)
  cyl([0.1, 0.2, 0.22, 8], 0, EAVE + 2.1, 0, tile, K.paint);
  add(new THREE.SphereGeometry(0.16, 10, 6), 0, EAVE + 2.32, 0, tile, K.paint);
  add(new THREE.ConeGeometry(0.08, 0.3, 8), 0, EAVE + 2.6, 0, tile, K.paint);
  return merge();
}

// 로컬 y=0 = 지반, 폴 4.0m + 글로브
function buildLampGeometry() {
  const { add, merge } = makeParts(), cyl = cyler(add);
  const pole = [0.12, 0.13, 0.13], concrete = [0.55, 0.54, 0.52], glass = [0.98, 0.86, 0.68];   // 유백 글로브(3000K 난백 발광색 겸용)
  cyl([0.2, 0.24, 0.55, 10], 0, (0.15 - 0.4) / 2, 0, concrete, K.granite);   // 기초(−0.4m 매립)
  cyl([0.11, 0.13, 0.5, 10], 0, 0.15 + 0.25, 0, pole);                       // 베이스 커버
  cyl([0.05, 0.075, 3.4, 10], 0, 0.65 + 1.7, 0, pole);                       // 테이퍼 폴
  add(new THREE.TorusGeometry(0.075, 0.02, 6, 12).rotateX(Math.PI / 2), 0, 2.2, 0, pole);              // 장식 칼라
  cyl([0.09, 0.06, 0.16, 10], 0, 4.08, 0, pole);                             // 글로브 받침
  add(new THREE.SphereGeometry(0.23, 14, 10), 0, 4.36, 0, glass, K.globe);                             // 유백 글로브
  add(new THREE.ConeGeometry(0.28, 0.16, 12, 1, true), 0, 4.62, 0, pole);                              // 갓
  return merge();
}

// part 0 = 2인 등받이 벤치(+Z = 앉는 면), part 1 = 공원 안내판(+Z = 판면)
function buildFurnitureGeometry() {
  const { add, merge } = makeParts(), box = boxer(add);
  const iron = [0.1, 0.11, 0.1], wood = [0.48, 0.31, 0.18];
  // 벤치: 주철 측판(다리 + 팔걸이) × 2 + 좌판 살 5 + 등판 살 3
  for (const sx of [-0.82, 0.82]) {
    box([0.06, 0.42 + 0.15, 0.06], sx, (0.42 - 0.15) / 2, 0.18, iron);
    box([0.06, 0.42 + 0.15, 0.06], sx, (0.42 - 0.15) / 2, -0.18, iron);
    box([0.06, 0.06, 0.48], sx, 0.42, 0, iron);
    add(new THREE.BoxGeometry(0.06, 0.48, 0.06).rotateX(-0.22), sx, 0.68, -0.24, iron);
    box([0.06, 0.05, 0.46], sx, 0.64, 0.02, iron);                     // 팔걸이
    box([0.06, 0.2, 0.05], sx, 0.54, 0.22, iron);
  }
  for (let i = 0; i < 5; i++) box([1.76, 0.035, 0.072], 0, 0.46, -0.17 + i * 0.085, wood, K.wood);
  for (let i = 0; i < 3; i++) {
    add(new THREE.BoxGeometry(1.76, 0.085, 0.03).rotateX(-0.22), 0, 0.6 + i * 0.11, -0.23 - i * 0.025, wood, K.wood);
  }
  // 안내판: 쌍기둥(−0.3m 매립) + 판 테두리 + 지도면 + 상부 갓
  const frame = [0.24, 0.19, 0.15], post = [0.2, 0.2, 0.19];
  for (const sx of [-0.62, 0.62]) box([0.09, 2.3, 0.09], sx, (2.0 - 0.3) / 2, 0, post, K.paint, 1);
  box([1.34, 0.94, 0.07], 0, 1.45, 0, frame, K.wood, 1);
  add(new THREE.PlaneGeometry(1.22, 0.82), 0, 1.45, 0.036, [0.86, 0.84, 0.76], K.map, 1);
  box([1.48, 0.05, 0.22], 0, 1.95, 0, post, K.paint, 1);
  box([0.5, 0.06, 0.06], 0, 0.5, 0, post, K.paint, 1);
  return merge();
}

// R04 buildMaterial 확장(kind 0 금속 도장 · 1 재귀반사 → 글로브 발광 · 2 살대 절개 공유) + R05 kind 5~9 분기:
// 목재 결 · 기와 골/단 줄눈 · 단청(뇌록+주홍·감청 머리초) · 안내지도(녹색 머리띠·잔디/숲·연못·산책로·현위치 적점) · 화강석 반점
const EXT = {
  color: `vec3 r5c=diffuseColor.rgb,r5p=vPropPos;
if(isKind(5.0)>.5)r5c*=.9+.1*sin(r5p.y*140.0+r5p.z*84.0+sin(r5p.x*9.0));
if(isKind(6.0)>.5)r5c*=.72+.4*smoothstep(.35,.5,abs(fract((abs(r5p.x)>abs(r5p.z)?r5p.z:r5p.x)*4.2)-.5))-.18*step(.9,fract(max(abs(r5p.x),abs(r5p.z))*3.4));
if(isKind(7.0)>.5){float t=fract((r5p.x+r5p.z)*1.6);r5c=t<.12?vec3(.55,.12,.08):t<.2?vec3(.9,.82,.55):t<.3?vec3(.1,.2,.42):r5c;}
if(isKind(8.0)>.5){
vec2 u=vPropUv;
float n=sin(u.x*9.0+u.y*7.0)*cos(u.y*8.0);
r5c=mix(r5c,vec3(.33,.52,.32),smoothstep(.15,.65,n));
r5c=mix(r5c,vec3(.5,.7,.82),step(length((u-vec2(.68,.38))*vec2(1.5,1.0)),.12));
r5c=mix(r5c,vec3(.93,.86,.7),step(abs(u.y-.45-.18*sin(u.x*6.5)),.012));
r5c=mix(r5c,vec3(.85,.12,.1),step(length((u-vec2(.3,.47))*vec2(1.5,1.0)),.022));
r5c=mix(r5c,vec3(.08,.32,.22),step(.84,u.y));
}
if(isKind(9.0)>.5)r5c*=.86+.22*fract(sin(dot(floor(r5p*40.0),vec3(12.9,78.2,34.6)))*43758.5);
diffuseColor.rgb=r5c;`,
  pbr: `if(vKind>4.5){metalnessFactor=0.;roughnessFactor=.9-.55*isKind(8.)-.2*(isKind(5.)+isKind(7.));}`,
  emissive: `totalEmissiveRadiance+=uGlow*(1.6*vColor.rgb*isKind(1.0)+.25*r5c*isKind(8.0));`,
};

// parkData = seoul-parks.json 의 parks 배열(테스트 주입용). 생략 시 public/data/seoul-parks.json 을 지연 fetch, 도착 전까지 소품 0개.
export function createParkProps({ scene, manifest, heightAt, coverAt, streamer, coll, isLowSpec, streetlights = null, parkData = null }) {
  const { lat, lon, kx, kz } = manifest.origin;
  const toX = value => (value - lon) * kx;
  const toZ = value => (lat - value) * kz;
  let parks = parkData ? localParks(parkData, manifest.origin) : [];
  const landmarks = SEOUL_HERO_LANDMARKS.map(l => heroLandmarkExclusion(l, toX, toZ));
  const campuses = (manifest.zones || []).map(zone => zone.poly).filter(poly => poly?.length >= 6);
  const gates = TIME_MACHINE_RECONSTRUCTIONS.map(g => ({ x: toX(g.lon), z: toZ(g.lat) }));
  const treeAt = proceduralTrunks(manifest.grid, coverAt);
  const uGlow = { value: 0 };
  const mat = buildMaterial(uGlow, EXT);
  const geos = [buildPavilionGeometry(), buildLampGeometry(), buildFurnitureGeometry()];
  const mk = (geo, cap, name) => {
    const m = new THREE.InstancedMesh(geo, mat, cap);
    m.name = name;
    m.count = 0;
    m.visible = false;
    m.receiveShadow = true;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(m);
    return m;
  };
  const pavilions = mk(geos[0], MAX.pavilions, 'park-pavilions');
  const lamps = mk(geos[1], MAX.lamps, 'park-lamps');
  const furniture = mk(geos[2], MAX.furniture, 'park-furniture');
  const typeAttr = new InstancedBufferAttribute(new Float32Array(MAX.furniture), 1);
  typeAttr.setUsage(THREE.DynamicDrawUsage);
  geos[2].setAttribute('aType', typeAttr);

  const matrix = new THREE.Matrix4(), probe = { x: 0, z: 0 };
  let bx, bz, lastCommit, lastLampVersion;
  let sinceRebuild = Infinity, disposed = false, radius = 0;
  let placed = { lamps: [], benches: [], signs: [], pavilions: [] };
  const isBlocked = (x, z) => {
    if (!streamer.hasTerrainAt(x, z) ||
        landmarks.some(l => inHeroLandmarkExclusion(l, x, z, 0.5)) ||
        campuses.some(poly => pointInPoly(x, z, poly)) ||
        gates.some(g => Math.abs(x - g.x) < 14 && Math.abs(z - g.z) < 6)) return true;
    probe.x = x;
    probe.z = z;
    return !!coll.push(probe, 0.3);
  };
  if (!parkData) {
    fetch(assetUrl('data/seoul-parks.json')).then(r => r.json()).then(d => {
      if (disposed) return;
      parks = localParks(d.parks, manifest.origin);
      bx = undefined;
    }).catch(() => {});
  }
  const nearPark = (x, z, r) => parks.some(p => x > p.x0 - r && x < p.x1 + r && z > p.z0 - r && z < p.z1 + r);

  function rebuild(x, z) {
    placed = nearPark(x, z, radius) ? placeParkProps({
      roads: streamer.roadWaysAround(x, z, radius + 40), parks, cx: x, cz: z, R: radius,
      heightAt, coverAt, isBlocked, treeAt,
      avoid: (streetlights?.lamps || []).map(l => ({ x: l.x, z: l.z, r: 0.3 })),
      max: { lamps: MAX.lamps, pavilions: MAX.pavilions, signs: MAX_SIGNS, benches: MAX.furniture - MAX_SIGNS },
    }) : { lamps: [], benches: [], signs: [], pavilions: [] };
    placed.pavilions.forEach((p, i) => pavilions.setMatrixAt(i, matrix.makeRotationY(p.yaw).setPosition(p.x, p.y, p.z)));
    placed.lamps.forEach((p, i) => lamps.setMatrixAt(i, matrix.makeRotationY(p.yaw).setPosition(p.x, p.y, p.z)));
    let n = 0;
    for (const [list, type] of [[placed.benches, 0], [placed.signs, 1]]) {
      for (const p of list) {
        furniture.setMatrixAt(n, matrix.makeRotationY(p.yaw).setPosition(p.x, p.y, p.z));
        typeAttr.array[n++] = type;
      }
    }
    pavilions.count = placed.pavilions.length;
    lamps.count = placed.lamps.length;
    furniture.count = n;
    typeAttr.needsUpdate = true;
    for (const m of [pavilions, lamps, furniture]) {
      m.instanceMatrix.needsUpdate = true;
      m.computeBoundingSphere();
      m.visible = m.count > 0;
    }
    bx = x;
    bz = z;
  }

  function update(dt, p, tod) {
    if (disposed || !p) return;
    const nextRadius = isLowSpec() ? 200 : 360;
    const commit = streamer.committedCount, lampVersion = streetlights?.version;
    sinceRebuild += dt;
    const moved = nextRadius !== radius || !(Math.hypot(p.x - bx, p.z - bz) < 90);
    const dirty = lampVersion !== lastLampVersion || commit !== lastCommit;
    if (moved || (dirty && sinceRebuild >= 1.5)) {
      lastCommit = commit;
      lastLampVersion = lampVersion;
      sinceRebuild = 0;
      radius = nextRadius;
      rebuild(p.x, p.z);
    }
    const target = TOD_GLOW[tod] || 0;
    uGlow.value += (target - uGlow.value) * (1 - Math.exp(-1.5 * dt));
    if (Math.abs(target - uGlow.value) < 1e-3) uGlow.value = target;
  }

  return {
    pavilions, lamps, furniture, update,
    get parks() { return parks; },
    get placed() { return placed; },
    get glow() { return uGlow.value; },
    dispose() {
      if (disposed) return;
      disposed = true;
      scene.remove(pavilions, lamps, furniture);
      for (const m of [pavilions, lamps, furniture]) {
        m.dispose();
        m.count = 0;
        m.visible = false;
      }
      geos.forEach(g => g.dispose());
      mat.dispose();
      placed = { lamps: [], benches: [], signs: [], pavilions: [] };
    },
  };
}
