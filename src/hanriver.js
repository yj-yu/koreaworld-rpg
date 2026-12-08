// 한강 본류 실시간 물결 셰이더 + 서울 한강 교량 27개 3D (주간 3 · 노을/야간 4 Draw Calls)
// [SENTINEL-10] 교량은 src/han-bridge-data.js 지형 접합 프로파일(시점램프→수평상판→종점램프)로 스윕 생성
import * as THREE from './three-ns.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

import { HAN_RIVER_SPINE, HAN_BRIDGES } from './han-bridges-src.js';
import { HAN_BRIDGE_PROFILES, deckYAt } from './han-geo.js';

export { HAN_RIVER_SPINE, HAN_BRIDGES };

// [R09] 물결: 2방향 정현파 해석 기울기 · Schlick 프레넬 · 태양/달 글린트 · 씬 Fog 연동.
// 노을/야간: 교량 LED 라인(uB: 상판 수면 구간 축·반폭·수면 위 높이·색)을 물결 법선 반사 광선과 상판 외측 수직면의
// 교차 높이로 평가 → 잔물결에 끊겨 늘어지는 실제 반사 띠. 추가 Draw Call 0 (기존 수면 셰이더 내부).
// (GLSL은 번들 예산 때문에 압축 표기)
function createWaterMaterial(bridgeLights) {
  // 상판당 vec4 ×3. 반사원이 없을 때도 GLSL 배열 크기는 양수여야 한다.
  if (!bridgeLights.length) bridgeLights.push(...new Float32Array(12));
  return new THREE.ShaderMaterial({
    defines: { NB: bridgeLights.length / 12 },
    uniforms: {
      uT: { value: 0 },
      uN: { value: 0 },
      uB: { value: bridgeLights },
      uL: { value: new THREE.Vector3(0.3, 0.7, 0.5).normalize() },
      uP: { value: WATER_TOD.noon.colors },
      fogColor: { value: new THREE.Color() },
      fogNear: { value: 1 },
      fogFar: { value: 2000 },
      fogDensity: { value: 0.00025 },
    },
    fog: true,
    vertexShader: `varying vec3 vW;
#include <fog_pars_vertex>
void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vec4 mvPosition=viewMatrix*w;gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`,
    fragmentShader: `uniform float uT,uN;uniform vec4 uB[NB*3];uniform vec3 uL,uP[4];varying vec3 vW;
#include <fog_pars_fragment>
vec2 wv(vec2 p,vec2 d,float f,float s,float a){return d*a*f*cos(dot(p,d)*f+uT*s);}
void main(){vec2 p=vW.xz;
vec2 g=wv(p,vec2(.8,.6),.06,1.1,.9)+wv(p,vec2(-.42,.91),.09,1.4,.55);
vec3 N=normalize(vec3(-g.x,1.,-g.y)),V=normalize(cameraPosition-vW),R=reflect(-V,N);
float F=.02+.98*pow(1.-max(dot(N,V),0.),5.);
vec3 L=normalize(vec3(uL.x,max(uL.y,.12),uL.z));float h=max(dot(N,normalize(L+V)),0.);
vec3 c=mix(mix(uP[0],uP[1],.22+g.x*2.),uP[2],clamp(F*1.6,0.,.82))+uP[3]*pow(h,220.)*1.6;
if(uN>.01){vec3 l=vec3(0);for(int i=0;i<NB;i++){vec4 a=uB[i*3],b=uB[i*3+1];
vec2 d=p-a.xy,n=vec2(-a.w,a.z);float o=dot(d,n),r=dot(R.xz,n);
if(abs(o)<=b.y||abs(r)<.0001||r*o>=0.)continue;
float t=(sign(o)*b.y-o)/r,s=dot(d,a.zw)+t*dot(R.xz,a.zw);
if(abs(s)>b.x||t>2000.)continue;
float e=(R.y*t-b.z)/(.3+t*.01);
l+=uB[i*3+2].rgb*exp(-e*e)*(1.-smoothstep(1500.,2000.,t))/(1.+t*.0015);}
c+=uN*l*(.35+.65*F);}
gl_FragColor=vec4(c,.96);
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}`,
    transparent: true,
    depthWrite: true,
  });
}

// [R09] 교량 야간 경관조명 팔레트 — 실측 색 근거 없음: 거리뷰·야경 사진 눈 대조 기반 연출 추정치(estimated)
// 키 = HAN_BRIDGES 인덱스(번들 예산상 한글 키 대신): 2 가양(냉백) 3 월드컵(청백) 5 양화(분홍) 14 한남(냉백)
// 15 동호(황색) 16 성수(청색 트러스) 19 잠실(민트) 21 올림픽(백색 주탑) · 13 반포 = 달빛무지개 분수 무지개 그라데이션
// 그 외(철교 포함) = 난백색 LED
const LED_TONE = { 2: 0x8fd0ff, 3: 0xb8e0ff, 5: 0xffb4de, 14: 0xeef2ff, 15: 0xffc640, 16: 0x3aa6ff, 19: 0x9ff0d8, 21: 0xfff0d0 };
const _lc = new THREE.Color();
const ledColor = (i, f) => i === 13 ? _lc.setHSL(f * 0.8, 0.95, 0.55) : _lc.setHex(LED_TONE[i] ?? 0xffd49a);

// 수면 TOD 색: 심수, 천수, 하늘 반사, 태양/달 글린트.
const palette = (emissive, reflection, ...hex) => ({
  emissive, reflection, colors: hex.flatMap(h => new THREE.Color(h).toArray()),
});
const WATER_TOD = {
  night: palette(0.95, 1, 0x071324, 0x102542, 0x1b3358, 0x7ca2e0),
  sunset: palette(0.45, 0.45, 0x1d2d45, 0x4a4350, 0xf2a06c, 0xff9c52),
  noon: palette(0.05, 0, 0x163c58, 0x286487, 0x9ec5e6, 0xfff1d6),
};

function buildRiverGeometry(origin, waterY) {
  const toX = lon => (lon - origin.lon) * origin.kx;
  const toZ = lat => -(lat - origin.lat) * origin.kz;
  const pts = HAN_RIVER_SPINE.map(([lat, lon, w]) => [toX(lon), toZ(lat), w]);
  const pos = [], idx = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    let dx = b[0] - a[0], dz = b[1] - a[1];
    const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
    const nx = -dz, nz = dx, hw = pts[i][2] * 0.5;
    pos.push(pts[i][0] + nx * hw, waterY, pts[i][1] + nz * hw);
    pos.push(pts[i][0] - nx * hw, waterY, pts[i][1] - nz * hw);
    if (i > 0) {
      const k = i * 2;
      idx.push(k - 2, k, k - 1, k - 1, k, k + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g; // 법선 불필요(셰이더 수면 법선 +Y 해석), 경계구는 프러스텀 컬링 시 자동 계산
}

function addOrientedBox(list, cx, cy, cz, w, h, d, yaw) {
  const g = new THREE.BoxGeometry(w, h, d);
  g.rotateY(yaw);
  g.translate(cx, cy, cz);
  list.push(g);
}

// 교량 축(b.x1,z1 + u·s + n·lat)을 따라 상면 고도 knot [[s, yTop], ...]로 직사각 단면 스윕 (BoxGeometry와 병합 호환: position/normal/uv + index)
function sweepSection(list, b, knots, halfW, thick, latOff = 0) {
  const nx = -b.uz, nz = b.ux;
  const pos = [], nor = [], uv = [], idx = [];
  const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _n = new THREE.Vector3();
  const quad = (A, B, Cc, Dd, hint) => {
    _a.set(B[0] - A[0], B[1] - A[1], B[2] - A[2]);
    _b.set(Dd[0] - A[0], Dd[1] - A[1], Dd[2] - A[2]);
    _n.crossVectors(_a, _b).normalize();
    let q = [A, B, Cc, Dd];
    if (_n.x * hint[0] + _n.y * hint[1] + _n.z * hint[2] < 0) { q = [A, Dd, Cc, B]; _n.negate(); }
    const o = pos.length / 3;
    for (const v of q) { pos.push(v[0], v[1], v[2]); nor.push(_n.x, _n.y, _n.z); uv.push((v[0] + v[2]) * 0.05, v[1] * 0.05); }
    idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  };
  const corners = ([s, y]) => {
    const cx = b.x1 + b.ux * s + nx * latOff, cz = b.z1 + b.uz * s + nz * latOff;
    return {
      lt: [cx + nx * halfW, y, cz + nz * halfW], rt: [cx - nx * halfW, y, cz - nz * halfW],
      lb: [cx + nx * halfW, y - thick, cz + nz * halfW], rb: [cx - nx * halfW, y - thick, cz - nz * halfW],
    };
  };
  const K = knots.map(corners);
  for (let i = 0; i + 1 < K.length; i++) {
    const p = K[i], q = K[i + 1];
    quad(p.lt, q.lt, q.rt, p.rt, [0, 1, 0]);
    quad(p.lb, q.lb, q.rb, p.rb, [0, -1, 0]);
    quad(p.lt, q.lt, q.lb, p.lb, [nx, 0, nz]);
    quad(p.rt, q.rt, q.rb, p.rb, [-nx, 0, -nz]);
  }
  const s0 = K[0], s1 = K[K.length - 1];
  quad(s0.lt, s0.rt, s0.rb, s0.lb, [-b.ux, 0, -b.uz]);
  quad(s1.lt, s1.rt, s1.rb, s1.lb, [b.ux, 0, b.uz]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  list.push(g);
}

const deckKnots = d => {
  const k = [[d.sA, d.yA]];
  if (d.sa > d.sA + 0.1) k.push([d.sa, d.D]);
  if (d.sb > d.sa + 0.1) k.push([d.sb, d.D]);
  if (d.sB > d.sb + 0.1) k.push([d.sB, d.yB]);
  return k;
};

export function buildHanRiverSystem(scene, origin, waterY = 3.55) {
  const group = new THREE.Group();
  group.name = 'han-river-system';

  // [R09] 상판 외측 LED 띠 정점과 수면 반사 광원을 함께 생성
  const lp = [], lcol = [], bridgeLights = [];

  // 2) 서울 한강 교량 27개 통합 메쉬 (상판·램프·교각 1 Draw Call + 난간 조명·아치·주탑 1 Draw Call)
  //    ① 양단 램프: 10m DEM 접지점까지 5~13% 경사로 하강(언덕이면 사면 매입) → 공중 절단/언덕 단절 제거
  //    ③ 세빛섬 등 수상 랜드마크와 평면 이격(shift)은 오프라인 빌더에서 보정·검증
  const deckGeos = [];
  const accentGeos = [];

  HAN_BRIDGE_PROFILES.forEach((b, bi) => {
    const yaw = Math.atan2(b.ux, b.uz), nx = -b.uz, nz = b.ux;
    const at = s => [b.x1 + b.ux * s, b.z1 + b.uz * s];
    const U = b.decks[0];

    // 정점 [축거리 s, 횡 lat, y, 색 비율 f(반포 무지개)]
    const quad = (a, b1, c, d) => {
      for (const [s, lat, y, fraction] of [a, b1, c, a, c, d]) {
        const color = ledColor(bi, fraction);
        lp.push(b.x1 + b.ux * s + nx * lat, y, b.z1 + b.uz * s + nz * lat);
        lcol.push(color.r, color.g, color.b);
      }
    };

    for (const d of b.decks) {
      const knots = deckKnots(d), hw = d.w * 0.5 + 0.06, wet = d.D - waterY > 2;
      // [R09] 상판 외측 양면 LED 파사드 띠(상면 -0.25 ~ -0.8m, 반포만 40m 이하로 분할)
      for (let i = 1; i < knots.length; i++) {
        const [start, yStart] = knots[i - 1], [end, yEnd] = knots[i];
        const segments = bi === 13 ? Math.ceil((end - start) / 40) : 1;
        for (let j = 0; j < segments; j++) {
          const a = j / segments, c = (j + 1) / segments;
          const sa = start + (end - start) * a, sc = start + (end - start) * c;
          const ya = yStart + (yEnd - yStart) * a - 0.25, yc = yStart + (yEnd - yStart) * c - 0.25;
          const fa = (sa - d.sA) / (d.sB - d.sA), fc = (sc - d.sA) / (d.sB - d.sA);
          for (const lat of [-hw, hw]) {
            quad([sa, lat, ya, fa], [sc, lat, yc, fc],
              [sc, lat, yc - 0.55, fc], [sa, lat, ya - 0.55, fa]);
          }
        }
      }
      // [R09] 수면 반사용 라인 광원: (중심 x,z, 축 ux,uz) (반길이, 외측 반폭, 수면 위 띠 중심고, -) (대표색: 반포는 중간 비율)
      if (wet && d.sb - d.sa > 20) {
        const sm = (d.sa + d.sb) * 0.5, c = ledColor(bi, 0.5);
        bridgeLights.push(
          b.x1 + b.ux * sm, b.z1 + b.uz * sm, b.ux, b.uz,
          (d.sb - d.sa) * 0.5, hw, d.D - 0.52 - waterY, 0,
          c.r * 1.6, c.g * 1.6, c.b * 1.6, 0,
        );
      }
      // 상판 (상면 = 프로파일 고도, 차량 bridgeSurfaceAt과 동일)
      sweepSection(deckGeos, b, knots, d.w * 0.5, d.t);
      // 양측 방호 난간 + 야간 경관 조명 띠 (상판 위 0.9m, 노면은 비움)
      const rk = knots.map(([s, y]) => [s, y + 0.9]);
      sweepSection(accentGeos, b, rk, 0.3, 0.9, d.w * 0.5 - 0.3);
      sweepSection(accentGeos, b, rk, 0.3, 0.9, -(d.w * 0.5 - 0.3));

      // 교각: 수면·고수부지 구간 95m, 육상 램프 구간 40m 간격 (기초는 수면 아래 매입)
      const pierW = d.w * 0.65;
      const piers = [];
      for (let s = d.sa + 20; s < d.sb - 10; s += 95) piers.push(s);
      for (let s = d.sa - 40; s > d.sA + 12; s -= 40) piers.push(s);
      for (let s = d.sb + 40; s < d.sB - 12; s += 40) piers.push(s);
      for (const s of piers) {
        const top = deckYAt(d, s) - d.t;
        const bot = waterY - 2;
        if (top - bot < 1) continue;
        const [px, pz] = at(s);
        addOrientedBox(deckGeos, px, (top + bot) * 0.5, pz, pierW, top - bot, 4.5, yaw);
      }
    }

    // 상징 구조물 (사장교 주탑 / 아치 / 트러스) — 수면 구간 중앙 수평 상판 위
    const sm = (U.sa + U.sb) * 0.5, span = Math.max(60, U.sb - U.sa);
    const [mx, mz] = at(sm);
    const deckY = U.D;
    const w = b.w;
    if (b.style === 'cable') {
      // 올림픽대교·월드컵대교 주탑 실루엣
      addOrientedBox(accentGeos, mx, deckY + 34, mz, 5.5, 68, 5.5, yaw);
      addOrientedBox(accentGeos, mx, deckY + 52, mz, w * 0.9, 3.2, 4.0, yaw);
    } else if (b.style === 'arch') {
      // 방화·서강·한강·동작·성산대교 중앙 아치 실루엣
      const al = Math.min(220, span * 0.28), off = al * 0.43;
      addOrientedBox(accentGeos, mx, deckY + 18, mz, w * 0.92, 2.4, al, yaw);
      addOrientedBox(accentGeos, mx + b.ux * off, deckY + 9, mz + b.uz * off, w * 0.92, 18, 3.2, yaw);
      addOrientedBox(accentGeos, mx - b.ux * off, deckY + 9, mz - b.uz * off, w * 0.92, 18, 3.2, yaw);
    } else if (b.style === 'truss') {
      addOrientedBox(accentGeos, mx, deckY + 10, mz, w * 0.86, 1.6, span * 0.55, yaw);
    }
    // 주탑·아치·트러스 상징 구조물 야간 조명은 accentMat 발광(emissive 0.95)이 담당 → LED 중복 생략
  });

  const ledGeo = new THREE.BufferGeometry();
  ledGeo.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
  ledGeo.setAttribute('color', new THREE.Float32BufferAttribute(lcol, 3));
  const ledMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const ledMesh = new THREE.Mesh(ledGeo, ledMat);
  ledMesh.visible = false;
  group.add(ledMesh);

  // 1) 한강 본류 실시간 물결 셰이더 (1 Draw Call) + [R09] 교량 조명 수면 반사
  const waterMat = createWaterMaterial(bridgeLights);
  const riverMesh = new THREE.Mesh(buildRiverGeometry(origin, waterY), waterMat);
  riverMesh.renderOrder = 1;
  group.add(riverMesh);

  const deckMat = new THREE.MeshStandardMaterial({ color: 0x6f757c, roughness: 0.9, metalness: 0.08 });
  const accentMat = new THREE.MeshStandardMaterial({
    color: 0xd8dee6,
    emissive: new THREE.Color(0xffe0a6),
    emissiveIntensity: 0.05,
    roughness: 0.45,
    metalness: 0.3,
  });

  if (deckGeos.length) {
    const mergedDeck = mergeGeometries(deckGeos);
    for (const g of deckGeos) g.dispose();
    const m = new THREE.Mesh(mergedDeck, deckMat);
    m.receiveShadow = true;
    group.add(m);
  }
  if (accentGeos.length) {
    const mergedAccent = mergeGeometries(accentGeos);
    for (const g of accentGeos) g.dispose();
    const m = new THREE.Mesh(mergedAccent, accentMat);
    group.add(m);
  }

  scene.add(group);

  return {
    group,
    bridgeCount: HAN_BRIDGES.length,
    // LRU/씬 해제 경로: 병합 지오메트리 4종(수면·상판·강조·LED) + 재질 4종 VRAM 회수
    dispose() {
      group.traverse(o => { if (o.isMesh) o.geometry.dispose(); });
      waterMat.dispose(); deckMat.dispose(); accentMat.dispose(); ledMat.dispose();
      scene.remove(group);
    },
    update(elapsed, sunDir, todId) {
      const t = WATER_TOD[todId] ?? WATER_TOD.noon, u = waterMat.uniforms;
      u.uT.value = elapsed;
      if (sunDir) u.uL.value.copy(sunDir);
      ledMesh.visible = t.reflection > 0;
      ledMat.color.setScalar(t.reflection * 2.2);
      u.uN.value = t.reflection;
      u.uP.value = t.colors;
      accentMat.emissiveIntensity = t.emissive;
    },
  };
}
