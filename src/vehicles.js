// 서울 멀티모달 탈것 플릿 (T22): 아이오닉5 민트/코랄 택시 · 간선버스(402/152) · 오픈카 · 배달 스쿠터 · 한강 경비행기 · 119 구조헬기
// 극한 최적화: mergeGeometries 정적 병합 + 공용 1장 LED 캔버스 아틀라스 + 바퀴 InstancedMesh → 활성 탈것 Draw Calls <= 4, 프레임당 할당 0
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const VEHICLE_KINDS = ['taxi', 'bus', 'roadster', 'scooter', 'plane', 'heli'];

export const VEHICLE_SPECS = {
  taxi: {
    id: 'taxi', key: '1', name: '서울 아이오닉5 민트·코랄 택시', badge: '🚕 아이오닉 택시',
    isAir: false, acc: 13.5, brk: 24, maxSpeed: 38, boostMax: 52, reverseMax: 11,
    turnRate: 1.05, wheelbase: 2.95, halfTrack: 0.86, wheelR: 0.36, radius: 1.65, camDist: 10.5, camH: 1.85,
  },
  bus: {
    id: 'bus', key: '2', name: '서울 간선 파란버스 (402·152번)', badge: '🚌 간선버스 402',
    isAir: false, acc: 7.2, brk: 18, maxSpeed: 27, boostMax: 36, reverseMax: 7,
    turnRate: 0.72, wheelbase: 5.2, halfTrack: 1.12, wheelR: 0.50, radius: 2.25, camDist: 16.5, camH: 2.8,
  },
  roadster: {
    id: 'roadster', key: '3', name: '서울 GT 스포츠 오픈카', badge: '🏎️ 스포츠 오픈카',
    isAir: false, acc: 18.5, brk: 28, maxSpeed: 48, boostMax: 68, reverseMax: 13,
    turnRate: 1.28, wheelbase: 2.58, halfTrack: 0.88, wheelR: 0.34, radius: 1.58, camDist: 9.5, camH: 1.55,
  },
  scooter: {
    id: 'scooter', key: '4', name: '배달서울 민트 스쿠터', badge: '🛵 배달 스쿠터',
    isAir: false, acc: 14.5, brk: 25, maxSpeed: 30, boostMax: 41, reverseMax: 5,
    turnRate: 1.55, wheelbase: 1.38, halfTrack: 0.0, wheelR: 0.25, radius: 0.85, camDist: 7.2, camH: 1.45,
  },
  plane: {
    id: 'plane', key: '5', name: '한강 관광 경비행기 (HL-SEOUL)', badge: '🛩️ 한강 경비행기',
    isAir: true, acc: 16.0, brk: 14, maxSpeed: 68, boostMax: 96, takeoffSpeed: 16.5,
    radius: 2.4, camDist: 15.5, camH: 2.1,
  },
  heli: {
    id: 'heli', key: '6', name: '서울 119 특수구조단 헬리콥터', badge: '🚁 119 구조헬기',
    isAir: true, acc: 18.0, brk: 16, maxSpeed: 50, boostMax: 74,
    radius: 2.4, camDist: 16.0, camH: 2.4,
  },
};

// 모듈 스코프 재사용 수학 객체 (프레임당 GC 0 보장)
const _m4 = new THREE.Matrix4();
const _q1 = new THREE.Quaternion();
const _q2 = new THREE.Quaternion();
const _euler = new THREE.Euler(0, 0, 0, 'YXZ');
const _vPos = new THREE.Vector3();
const _vScale = new THREE.Vector3(1, 1, 1);
const _yAxis = new THREE.Vector3(0, 1, 0);
const _xAxis = new THREE.Vector3(1, 0, 0);
const _tmpCol = new THREE.Color();
const _windTmp = { x: 0, y: 0, z: 0 };

function prepGeo(raw, hex, uRect = null) {
  const g = raw.index ? raw.toNonIndexed() : raw;
  if (g !== raw) raw.dispose();
  const count = g.attributes.position.count;
  _tmpCol.setHex(hex, THREE.SRGBColorSpace);
  const col = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    col[i * 3] = _tmpCol.r;
    col[i * 3 + 1] = _tmpCol.g;
    col[i * 3 + 2] = _tmpCol.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));

  const uv = g.attributes.uv;
  if (uv && uRect) {
    const [x0, y0, x1, y1] = uRect;
    const u0 = x0 / 512, u1 = x1 / 512;
    const v0 = 1 - y1 / 256, v1 = 1 - y0 / 256;
    for (let i = 0; i < uv.count; i++) {
      const ou = uv.getX(i), ov = uv.getY(i);
      uv.setXY(i, u0 + ou * (u1 - u0), v0 + ov * (v1 - v0));
    }
    uv.needsUpdate = true;
  }
  return g;
}

function addBox(list, w, h, d, x, y, z, hex, rx = 0, ry = 0, rz = 0, uRect = null) {
  const g = prepGeo(new THREE.BoxGeometry(w, h, d), hex, uRect);
  if (rx) g.rotateX(rx);
  if (ry) g.rotateY(ry);
  if (rz) g.rotateZ(rz);
  g.translate(x, y, z);
  list.push(g);
}

function addCyl(list, rt, rb, h, seg, x, y, z, hex, rx = 0, ry = 0, rz = 0, uRect = null) {
  const g = prepGeo(new THREE.CylinderGeometry(rt, rb, h, seg), hex, uRect);
  if (rx) g.rotateX(rx);
  if (ry) g.rotateY(ry);
  if (rz) g.rotateZ(rz);
  g.translate(x, y, z);
  list.push(g);
}

function mergeAndDispose(list) {
  const merged = mergeGeometries(list, false);
  for (const g of list) g.dispose();
  merged.computeBoundingSphere();
  return merged;
}

// 6종 플릿 전체 공용 1장 LED/행선판/갓등 아틀라스 (512x256)
function createFleetSignTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const g = c.getContext('2d');

  g.fillStyle = '#090d16';
  g.fillRect(0, 0, 512, 256);

  // [0..256, 0..80] 서울 아이오닉 택시 '빈차' 루프 갓등
  g.fillStyle = '#182232';
  g.fillRect(4, 4, 248, 72);
  g.strokeStyle = '#5eead4';
  g.lineWidth = 4;
  g.strokeRect(8, 8, 240, 64);
  g.fillStyle = '#5eead4';
  g.font = '800 18px Pretendard, sans-serif';
  g.textAlign = 'center';
  g.fillText('서울개인 · TAXI', 128, 27);
  g.fillStyle = '#ff3b30';
  g.font = '900 34px Pretendard, sans-serif';
  g.fillText('빈  차', 128, 62);

  // [256..512, 0..80] 서울 간선버스 LED 행선판 (402 / 152)
  g.fillStyle = '#05070b';
  g.fillRect(258, 4, 250, 72);
  g.strokeStyle = '#1e3a8a';
  g.lineWidth = 3;
  g.strokeRect(260, 6, 246, 68);
  g.fillStyle = '#38bdf8';
  g.font = '900 32px Pretendard, monospace';
  g.textAlign = 'left';
  g.fillText('402', 268, 40);
  g.fillStyle = '#fbbf24';
  g.font = '800 20px Pretendard, sans-serif';
  g.fillText('광화문·강남역', 336, 38);
  g.fillStyle = '#4ade80';
  g.font = '700 16px Pretendard, sans-serif';
  g.fillText('152 경복궁·노량진·서울대', 268, 64);

  // [0..128, 80..150] 아이오닉 파라메트릭 픽셀 화이트 헤드램프
  g.fillStyle = '#0f172a';
  g.fillRect(0, 80, 128, 70);
  g.fillStyle = '#f8fafc';
  for (let x = 8; x < 120; x += 16) {
    for (let y = 92; y < 140; y += 16) g.fillRect(x, y, 11, 11);
  }

  // [128..256, 80..150] 아이오닉 파라메트릭 픽셀 레드 리어램프
  g.fillStyle = '#1a0505';
  g.fillRect(128, 80, 128, 70);
  g.fillStyle = '#ff2a1f';
  for (let x = 136; x < 248; x += 14) {
    for (let y = 94; y < 138; y += 14) g.fillRect(x, y, 10, 10);
  }

  // [256..512, 80..150] 서울 119 특수구조단 배지 & 경광등
  g.fillStyle = '#dc2626';
  g.fillRect(256, 80, 256, 70);
  g.fillStyle = '#ffffff';
  g.font = '900 28px Pretendard, sans-serif';
  g.textAlign = 'center';
  g.fillText('119 서울특수구조단', 384, 124);

  // [0..128, 150..256] 순백 LED 헤드라이트
  g.fillStyle = '#fffbe8';
  g.fillRect(0, 150, 128, 106);

  // [128..256, 150..256] 크림슨 브레이크/테일라이트
  g.fillStyle = '#ff1e1e';
  g.fillRect(128, 150, 128, 106);

  // [256..384, 150..256] 배달서울 민트 익스프레스
  g.fillStyle = '#2ac1bc';
  g.fillRect(256, 150, 128, 106);
  g.fillStyle = '#ffffff';
  g.font = '900 24px Pretendard, sans-serif';
  g.fillText('배달서울⚡', 320, 210);

  // [384..512, 150..256] 항공 등록기호 & 위치등(초록/앰버)
  g.fillStyle = '#1d4ed8';
  g.fillRect(384, 150, 128, 60);
  g.fillStyle = '#ffffff';
  g.font = '800 20px Pretendard, sans-serif';
  g.fillText('HL-SEOUL', 448, 188);
  g.fillStyle = '#22c55e';
  g.fillRect(384, 210, 64, 46);
  g.fillStyle = '#38bdf8';
  g.fillRect(448, 210, 64, 46);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

const UV_TAXI_CAP = [4, 4, 252, 76];
const UV_BUS_LED = [258, 4, 508, 76];
const UV_PIXEL_HEAD = [0, 80, 128, 150];
const UV_PIXEL_TAIL = [128, 80, 256, 150];
const UV_119_BADGE = [256, 80, 512, 150];
const UV_HEADLIGHT = [16, 166, 112, 240];
const UV_TAILLIGHT = [144, 166, 240, 240];
const UV_DELIVERY = [260, 156, 380, 250];
const UV_HL_SEOUL = [386, 152, 510, 208];
const UV_NAV_GREEN = [390, 214, 442, 252];
const UV_STROBE_BLUE = [454, 214, 506, 252];

function buildWheelInstanced(wheelGeo, wheelMat, offsets, radius, widthScale = 1) {
  const im = new THREE.InstancedMesh(wheelGeo, wheelMat, offsets.length);
  im.castShadow = false;
  im.userData.offsets = offsets;
  im.userData.radius = radius;
  im.userData.widthScale = widthScale;
  for (let i = 0; i < offsets.length; i++) {
    const [x, y, z] = offsets[i];
    _vPos.set(x, y, z);
    _q1.identity();
    _vScale.set(widthScale, radius, radius);
    _m4.compose(_vPos, _q1, _vScale);
    im.setMatrixAt(i, _m4);
  }
  im.instanceMatrix.needsUpdate = true;
  return im;
}

// 1) 서울 아이오닉5 민트/코랄 택시 (3 Draw Calls)
function buildTaxi(bodyMat, glowMat, wheelGeo, wheelMat) {
  const g = new THREE.Group();
  const body = [], glow = [];
  // 하부 클램셸 실버 가니쉬 + 서울 코랄/민트 투톤 차체
  addBox(body, 1.88, 0.22, 4.62, 0, 0.36, 0, 0x94a3b8);
  addBox(body, 1.89, 0.48, 4.58, 0, 0.68, 0, 0xe2725b); // 서울 코랄 테라코타
  addBox(body, 1.91, 0.09, 4.40, 0, 0.56, 0, 0x4fd1c5); // 아이오닉 민트 포인트 띠
  // 캐빈 유리하우스 & 루프
  addBox(body, 1.62, 0.50, 2.48, 0, 1.15, 0.16, 0x1e293b);
  addBox(body, 1.56, 0.08, 2.15, 0, 1.43, 0.20, 0xe2725b);
  // 갓등 받침대 & 사이드미러
  addBox(body, 0.72, 0.06, 0.34, 0, 1.49, -0.15, 0x111827);
  addBox(body, 0.18, 0.10, 0.14, -1.00, 0.96, -0.82, 0xe2725b);
  addBox(body, 0.18, 0.10, 0.14, 1.00, 0.96, -0.82, 0xe2725b);

  // 파라메트릭 픽셀 헤드램프 · 리어램프 · '빈차' 루프 갓등
  addBox(glow, 1.72, 0.14, 0.06, 0, 0.74, -2.30, 0xffffff, 0, 0, 0, UV_PIXEL_HEAD);
  addBox(glow, 1.74, 0.15, 0.06, 0, 0.80, 2.30, 0xffffff, 0, 0, 0, UV_PIXEL_TAIL);
  addBox(glow, 0.64, 0.24, 0.26, 0, 1.62, -0.15, 0xffffff, 0, 0, 0, UV_TAXI_CAP);

  const mBody = new THREE.Mesh(mergeAndDispose(body), bodyMat); mBody.castShadow = mBody.receiveShadow = true;
  const mGlow = new THREE.Mesh(mergeAndDispose(glow), glowMat);
  const wheels = buildWheelInstanced(wheelGeo, wheelMat, [
    [-0.88, 0.36, -1.48, 1], [0.88, 0.36, -1.48, 1],
    [-0.88, 0.36, 1.48, 0], [0.88, 0.36, 1.48, 0],
  ], 0.36, 1.0);
  g.add(mBody, mGlow, wheels);
  g.userData = { wheels };
  return g;
}

// 2) 서울 간선 파란버스 402 / 152번 (3 Draw Calls)
function buildBus(bodyMat, glowMat, wheelGeo, wheelMat) {
  const g = new THREE.Group();
  const body = [], glow = [];
  // 저상 간선버스 파란 차체 (#1d4ed8) + 다크 파노라마 창문 + 천장 CNG/배터리 포드
  addBox(body, 2.48, 1.25, 10.6, 0, 0.98, 0, 0x1d4ed8);
  addBox(body, 2.50, 0.18, 10.64, 0, 0.42, 0, 0x0f172a);
  addBox(body, 2.44, 1.08, 10.2, 0, 2.12, 0, 0x172554);
  addBox(body, 2.46, 0.22, 10.5, 0, 2.76, 0, 0x2563eb);
  addBox(body, 1.72, 0.26, 4.6, 0, 2.98, -0.4, 0xe2e8f0); // 루프 에어컨/배터리 페어링
  // 출입문 & 전면 와이드 윈드실드 프레임
  addBox(body, 0.05, 1.85, 1.15, 1.23, 1.38, -3.45, 0x0f172a);
  addBox(body, 0.05, 1.85, 1.25, 1.23, 1.38, 0.85, 0x0f172a);

  // 전면 · 측면 · 후면 LED 행선판 (402 / 152) + 헤드/테일램프
  addBox(glow, 1.86, 0.42, 0.06, 0, 2.58, -5.31, 0xffffff, 0, 0, 0, UV_BUS_LED);
  addBox(glow, 0.06, 0.34, 1.45, 1.24, 2.02, -2.15, 0xffffff, 0, 0, 0, UV_BUS_LED);
  addBox(glow, 1.25, 0.32, 0.06, 0, 2.52, 5.31, 0xffffff, 0, 0, 0, UV_BUS_LED);
  addBox(glow, 0.44, 0.20, 0.06, -0.92, 0.78, -5.32, 0xffffff, 0, 0, 0, UV_HEADLIGHT);
  addBox(glow, 0.44, 0.20, 0.06, 0.92, 0.78, -5.32, 0xffffff, 0, 0, 0, UV_HEADLIGHT);
  addBox(glow, 0.26, 0.68, 0.06, -1.04, 1.05, 5.32, 0xffffff, 0, 0, 0, UV_TAILLIGHT);
  addBox(glow, 0.26, 0.68, 0.06, 1.04, 1.05, 5.32, 0xffffff, 0, 0, 0, UV_TAILLIGHT);

  const mBody = new THREE.Mesh(mergeAndDispose(body), bodyMat); mBody.castShadow = mBody.receiveShadow = true;
  const mGlow = new THREE.Mesh(mergeAndDispose(glow), glowMat);
  const wheels = buildWheelInstanced(wheelGeo, wheelMat, [
    [-1.14, 0.50, -3.15, 1], [1.14, 0.50, -3.15, 1],
    [-1.14, 0.50, 2.05, 0], [1.14, 0.50, 2.05, 0],
    [-1.14, 0.50, 3.35, 0], [1.14, 0.50, 3.35, 0],
  ], 0.50, 1.25);
  g.add(mBody, mGlow, wheels);
  g.userData = { wheels };
  return g;
}

// 3) 스포츠 오픈카 (3 Draw Calls)
function buildRoadster(bodyMat, glowMat, wheelGeo, wheelMat) {
  const g = new THREE.Group();
  const body = [], glow = [];
  addBox(body, 1.94, 0.14, 4.46, 0, 0.26, 0, 0x18181b); // 카본 스플리터 & 디퓨저
  addBox(body, 1.92, 0.42, 4.38, 0, 0.52, 0, 0xdc2626); // 크림슨 바디
  addBox(body, 1.66, 0.18, 1.55, 0, 0.78, -1.12, 0xb91c1c); // 롱 후드
  addBox(body, 1.68, 0.22, 1.25, 0, 0.80, 1.42, 0xdc2626); // 리어 데크
  // 오픈 콕핏 인테리어 + 트윈 버킷시트 + 롤후프 + 리어 스포일러
  addBox(body, 1.44, 0.22, 1.32, 0, 0.62, 0.12, 0x1f2937);
  addBox(body, 0.48, 0.46, 0.34, -0.40, 0.82, 0.42, 0xb45309);
  addBox(body, 0.48, 0.46, 0.34, 0.40, 0.82, 0.42, 0xb45309);
  addBox(body, 0.30, 0.26, 0.08, -0.40, 1.06, 0.65, 0xe2e8f0);
  addBox(body, 0.30, 0.26, 0.08, 0.40, 1.06, 0.65, 0xe2e8f0);
  addBox(body, 1.58, 0.38, 0.08, 0, 0.94, -0.52, 0x334155, -0.58, 0, 0); // 경사 윈드실드
  addBox(body, 1.82, 0.06, 0.28, 0, 1.06, 1.98, 0x18181b); // 리어 GT 윙
  addBox(body, 0.08, 0.20, 0.18, -0.58, 0.94, 1.96, 0x18181b);
  addBox(body, 0.08, 0.20, 0.18, 0.58, 0.94, 1.96, 0x18181b);

  addBox(glow, 0.46, 0.09, 0.12, -0.66, 0.58, -2.18, 0xffffff, 0, 0, 0, UV_HEADLIGHT);
  addBox(glow, 0.46, 0.09, 0.12, 0.66, 0.58, -2.18, 0xffffff, 0, 0, 0, UV_HEADLIGHT);
  addBox(glow, 1.76, 0.10, 0.06, 0, 0.72, 2.20, 0xffffff, 0, 0, 0, UV_TAILLIGHT);

  const mBody = new THREE.Mesh(mergeAndDispose(body), bodyMat); mBody.castShadow = mBody.receiveShadow = true;
  const mGlow = new THREE.Mesh(mergeAndDispose(glow), glowMat);
  const wheels = buildWheelInstanced(wheelGeo, wheelMat, [
    [-0.90, 0.34, -1.29, 1], [0.90, 0.34, -1.29, 1],
    [-0.90, 0.34, 1.29, 0], [0.90, 0.34, 1.29, 0],
  ], 0.34, 1.15);
  g.add(mBody, mGlow, wheels);
  g.userData = { wheels };
  return g;
}

// 4) 서울 배달 스쿠터 + 민트/블루 배달통 (3 Draw Calls)
function buildScooter(bodyMat, glowMat, wheelGeo, wheelMat) {
  const g = new THREE.Group();
  const body = [], glow = [];
  // 스쿠터 플로어보드 · 프론트 페어링 · 핸들바 · 안장
  addBox(body, 0.42, 0.14, 1.20, 0, 0.30, 0.05, 0x1e293b);
  addBox(body, 0.46, 0.72, 0.38, 0, 0.68, -0.52, 0xf8fafc, 0.22, 0, 0);
  addBox(body, 0.38, 0.38, 0.05, 0, 1.16, -0.58, 0x93c5fd, -0.25, 0, 0); // 방풍 스크린
  addBox(body, 0.76, 0.06, 0.06, 0, 1.04, -0.44, 0x334155); // 핸들바
  addBox(body, 0.44, 0.32, 0.82, 0, 0.56, 0.36, 0x1e3a8a); // 리어 카울
  addBox(body, 0.38, 0.14, 0.72, 0, 0.76, 0.22, 0x111827); // 시트
  // 민트/블루 보온 배달통 ('배달서울')
  addBox(body, 0.56, 0.52, 0.52, 0, 1.06, 0.74, 0x2ac1bc);
  addBox(body, 0.58, 0.06, 0.54, 0, 1.33, 0.74, 0x0284c7);

  addBox(glow, 0.32, 0.14, 0.06, 0, 0.76, -0.73, 0xffffff, 0, 0, 0, UV_HEADLIGHT);
  addBox(glow, 0.28, 0.10, 0.06, 0, 0.64, 0.78, 0xffffff, 0, 0, 0, UV_TAILLIGHT);
  addBox(glow, 0.48, 0.36, 0.04, 0, 1.06, 1.01, 0xffffff, 0, 0, 0, UV_DELIVERY);
  addBox(glow, 0.04, 0.36, 0.44, -0.29, 1.06, 0.74, 0xffffff, 0, 0, 0, UV_DELIVERY);
  addBox(glow, 0.04, 0.36, 0.44, 0.29, 1.06, 0.74, 0xffffff, 0, 0, 0, UV_DELIVERY);

  const mBody = new THREE.Mesh(mergeAndDispose(body), bodyMat); mBody.castShadow = mBody.receiveShadow = true;
  const mGlow = new THREE.Mesh(mergeAndDispose(glow), glowMat);
  const wheels = buildWheelInstanced(wheelGeo, wheelMat, [
    [0, 0.25, -0.68, 1],
    [0, 0.25, 0.70, 0],
  ], 0.25, 0.55);
  g.add(mBody, mGlow, wheels);
  g.userData = { wheels, lean: true };
  return g;
}

// 5) 한강 관광 경비행기 (3 Draw Calls: 차체 1 + 항법등/배지 1 + 회전 프로펠러 1)
function buildPlane(bodyMat, glowMat) {
  const g = new THREE.Group();
  const body = [], glow = [], prop = [];
  // 동체 · 조종석 · 고익 주익(9.8m) · 날개 스트럿 · 미익 · 랜딩기어
  addBox(body, 1.18, 1.08, 3.8, 0, 1.18, -0.2, 0xf8fafc);
  addBox(body, 1.20, 0.16, 3.82, 0, 1.02, -0.2, 0x2563eb); // 서울 스카이블루 치트라인
  addBox(body, 1.08, 0.52, 1.65, 0, 1.56, -0.45, 0x1e293b); // 파노라마 캐빈 창
  addBox(body, 0.72, 0.68, 3.0, 0, 1.22, 2.9, 0xf8fafc, 0.06, 0, 0); // 테일 콘
  addBox(body, 9.80, 0.14, 1.38, 0, 1.92, -0.35, 0xf8fafc); // 주익
  addBox(body, 9.82, 0.05, 0.28, 0, 1.96, -0.92, 0xf97316); // 주익 리딩엣지 오렌지 띠
  addBox(body, 0.08, 1.05, 0.12, -1.65, 1.38, -0.35, 0x94a3b8, 0, 0, -0.78); // 좌측 스트럿
  addBox(body, 0.08, 1.05, 0.12, 1.65, 1.38, -0.35, 0x94a3b8, 0, 0, 0.78);   // 우측 스트럿
  addBox(body, 3.20, 0.10, 0.85, 0, 1.36, 4.05, 0xf8fafc); // 수평미익
  addBox(body, 0.12, 1.35, 1.10, 0, 1.96, 3.98, 0x2563eb, -0.22, 0, 0); // 수직미익
  // 랜딩기어 스트럿 & 타이어
  addBox(body, 0.10, 0.65, 0.10, 0, 0.48, -1.75, 0x475569);
  addBox(body, 1.85, 0.10, 0.14, 0, 0.45, -0.15, 0x475569);
  addCyl(body, 0.22, 0.22, 0.16, 10, 0, 0.22, -1.75, 0x111827, 0, 0, Math.PI / 2);
  addCyl(body, 0.25, 0.25, 0.18, 10, -0.96, 0.25, -0.15, 0x111827, 0, 0, Math.PI / 2);
  addCyl(body, 0.25, 0.25, 0.18, 10, 0.96, 0.25, -0.15, 0x111827, 0, 0, Math.PI / 2);

  // 항법등(좌 적색 / 우 녹색) · 착륙등 · HL-SEOUL 테일 배지
  addBox(glow, 0.36, 0.20, 0.08, 0, 1.12, -2.12, 0xffffff, 0, 0, 0, UV_HEADLIGHT);
  addBox(glow, 0.18, 0.16, 0.32, -4.92, 1.92, -0.35, 0xffffff, 0, 0, 0, UV_TAILLIGHT);
  addBox(glow, 0.18, 0.16, 0.32, 4.92, 1.92, -0.35, 0xffffff, 0, 0, 0, UV_NAV_GREEN);
  addBox(glow, 0.16, 0.36, 0.78, 0, 2.02, 4.02, 0xffffff, 0, 0, 0, UV_HL_SEOUL);

  // 프로펠러 + 스피너 (회전 중심: 0, 1.18, -2.22)
  addCyl(prop, 0.06, 0.24, 0.36, 10, 0, 0, -0.12, 0xe2e8f0, Math.PI / 2, 0, 0);
  addBox(prop, 1.92, 0.16, 0.04, 0, 0, 0, 0x1e293b);
  addBox(prop, 0.18, 0.16, 0.05, -0.88, 0, 0, 0xfacc15);
  addBox(prop, 0.18, 0.16, 0.05, 0.88, 0, 0, 0xfacc15);

  const mBody = new THREE.Mesh(mergeAndDispose(body), bodyMat); mBody.castShadow = mBody.receiveShadow = true;
  const mGlow = new THREE.Mesh(mergeAndDispose(glow), glowMat);
  const mProp = new THREE.Mesh(mergeAndDispose(prop), bodyMat);
  mProp.position.set(0, 1.18, -2.22);
  g.add(mBody, mGlow, mProp);
  g.userData = { prop: mProp };
  return g;
}

// 6) 서울 119 특수구조단 헬리콥터 (4 Draw Calls: 동체 1 + 경광등/배지 1 + 메인로터 1 + 테일로터 1)
function buildHeli(bodyMat, glowMat) {
  const g = new THREE.Group();
  const body = [], glow = [], mainR = [], tailR = [];
  // 스키드 착륙장치
  addCyl(body, 0.06, 0.06, 3.6, 8, -0.98, 0.12, -0.1, 0x334155, Math.PI / 2, 0, 0);
  addCyl(body, 0.06, 0.06, 3.6, 8, 0.98, 0.12, -0.1, 0x334155, Math.PI / 2, 0, 0);
  addBox(body, 2.02, 0.10, 0.10, 0, 0.42, -1.05, 0x475569);
  addBox(body, 2.02, 0.10, 0.10, 0, 0.42, 0.85, 0x475569);
  addBox(body, 0.10, 0.62, 0.10, -0.95, 0.38, -1.05, 0x475569);
  addBox(body, 0.10, 0.62, 0.10, 0.95, 0.38, -1.05, 0x475569);
  addBox(body, 0.10, 0.62, 0.10, -0.95, 0.38, 0.85, 0x475569);
  addBox(body, 0.10, 0.62, 0.10, 0.95, 0.38, 0.85, 0x475569);

  // 119 소방 레드/화이트 캐빈 · 엔진 카울링 · 우측 인명구조 호이스트 · 테일붐
  addBox(body, 1.86, 1.32, 3.85, 0, 1.32, -0.20, 0xdc2626);
  addBox(body, 1.88, 0.32, 3.87, 0, 1.24, -0.20, 0xffffff); // 화이트 구조대 띠
  addBox(body, 1.66, 0.92, 1.55, 0, 1.36, -1.78, 0x1e293b, 0.22, 0, 0); // 버블 조종석
  addBox(body, 1.22, 0.48, 2.35, 0, 2.18, 0.05, 0xf8fafc); // 트윈 터빈 하우징
  addCyl(body, 0.14, 0.14, 0.45, 10, 0, 2.56, -0.10, 0x334155); // 로터 마스트
  addBox(body, 0.55, 0.12, 0.18, 1.12, 1.98, 0.15, 0xfacc15); // 구조 호이스트 암
  addBox(body, 0.52, 0.48, 4.10, 0, 1.58, 3.65, 0xdc2626, 0.04, 0, 0); // 테일붐
  addBox(body, 1.90, 0.08, 0.52, 0, 1.62, 4.85, 0xffffff);
  addBox(body, 0.12, 1.48, 0.86, 0, 2.12, 5.55, 0xdc2626, -0.24, 0, 0);

  // 119 서울특수구조단 배지 + 서치라이트 + 적/청 경광등
  addBox(glow, 1.90, 0.34, 1.65, 0, 1.24, 0.15, 0xffffff, 0, 0, 0, UV_119_BADGE);
  addBox(glow, 0.42, 0.20, 0.20, 0, 0.68, -2.35, 0xffffff, 0, 0, 0, UV_HEADLIGHT);
  addBox(glow, 0.46, 0.16, 0.26, -0.42, 2.46, -0.82, 0xffffff, 0, 0, 0, UV_TAILLIGHT);
  addBox(glow, 0.46, 0.16, 0.26, 0.42, 2.46, -0.82, 0xffffff, 0, 0, 0, UV_STROBE_BLUE);

  // 4엽 메인 로터 (직경 9.2m)
  addCyl(mainR, 0.24, 0.24, 0.16, 10, 0, 0, 0, 0x1e293b);
  addBox(mainR, 9.20, 0.04, 0.30, 0, 0.02, 0, 0x1e293b);
  addBox(mainR, 0.30, 0.04, 9.20, 0, 0.02, 0, 0x1e293b);
  addBox(mainR, 0.38, 0.05, 0.30, -4.40, 0.02, 0, 0xfacc15);
  addBox(mainR, 0.38, 0.05, 0.30, 4.40, 0.02, 0, 0xfacc15);

  // 4엽 테일 로터
  addBox(tailR, 0.05, 1.65, 0.16, 0, 0, 0, 0x1e293b);
  addBox(tailR, 0.05, 0.16, 1.65, 0, 0, 0, 0xfacc15);

  const mBody = new THREE.Mesh(mergeAndDispose(body), bodyMat); mBody.castShadow = mBody.receiveShadow = true;
  const mGlow = new THREE.Mesh(mergeAndDispose(glow), glowMat);
  const mMain = new THREE.Mesh(mergeAndDispose(mainR), bodyMat);
  mMain.position.set(0, 2.76, -0.10);
  const mTail = new THREE.Mesh(mergeAndDispose(tailR), bodyMat);
  mTail.position.set(0.14, 2.28, 5.62);
  g.add(mBody, mGlow, mMain, mTail);
  g.userData = { mainRotor: mMain, tailRotor: mTail };
  return g;
}

function readInput(input) {
  let w = false, s = false, a = false, d = false, up = false, down = false, boost = false, hand = false;
  if (input && typeof input.has === 'function') {
    w = input.has('KeyW') || input.has('ArrowUp');
    s = input.has('KeyS') || input.has('ArrowDown');
    a = input.has('KeyA') || input.has('ArrowLeft');
    d = input.has('KeyD') || input.has('ArrowRight');
    up = input.has('Space');
    down = input.has('KeyC') || input.has('ControlLeft');
    boost = input.has('ShiftLeft') || input.has('ShiftRight');
    hand = up;
  } else if (input && typeof input === 'object') {
    w = !!input.fwd || !!input.w;
    s = !!input.brk || !!input.back || !!input.s;
    a = !!input.left || !!input.a || (input.steer > 0);
    d = !!input.right || !!input.d || (input.steer < 0);
    up = !!input.up || !!input.space;
    down = !!input.down;
    boost = !!input.boost || !!input.shift;
    hand = !!input.hand || up;
  }
  return { w, s, a, d, up, down, boost, hand };
}

export function createVehicleFleet({ scene, heightAt, collider, onToast, getWindVector }) {
  const root = new THREE.Group();
  root.name = 'seoul-vehicle-fleet';
  scene.add(root);

  const signTex = createFleetSignTexture();
  const bodyMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.38,
    metalness: 0.32,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    map: signTex,
    emissiveMap: signTex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.65,
    vertexColors: true,
    roughness: 0.25,
    metalness: 0.1,
  });

  // 공용 단위 바퀴 지오메트리 (반지름 1, 폭 0.28, X축 회전 기준)
  const wheelParts = [];
  addCyl(wheelParts, 1.0, 1.0, 0.28, 14, 0, 0, 0, 0x171717, 0, 0, Math.PI / 2);
  addCyl(wheelParts, 0.62, 0.62, 0.30, 10, 0, 0, 0, 0xcbd5e1, 0, 0, Math.PI / 2);
  addBox(wheelParts, 0.32, 1.05, 0.14, 0, 0, 0, 0x475569);
  const wheelGeo = mergeAndDispose(wheelParts);
  const wheelMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0.25 });

  const models = {
    taxi: buildTaxi(bodyMat, glowMat, wheelGeo, wheelMat),
    bus: buildBus(bodyMat, glowMat, wheelGeo, wheelMat),
    roadster: buildRoadster(bodyMat, glowMat, wheelGeo, wheelMat),
    scooter: buildScooter(bodyMat, glowMat, wheelGeo, wheelMat),
    plane: buildPlane(bodyMat, glowMat),
    heli: buildHeli(bodyMat, glowMat),
  };

  for (const k of VEHICLE_KINDS) {
    models[k].visible = false;
    root.add(models[k]);
  }

  let activeKind = 'taxi';
  models[activeKind].visible = true;
  let nightMode = false;
  let lastTod = '';

  const pose = {
    pos: new THREE.Vector3(0, 0, 0),
    vel: new THREE.Vector3(0, 0, 0),
    yaw: 0,
    pitch: 0,
    roll: 0,
    speed: 0,
    vy: 0,
    steer: 0,
    wheelSpin: 0,
    rotorAngle: 0,
    throttle: 0,
    airborne: false,
  };

  function setNight(isNight) {
    nightMode = !!isNight;
    glowMat.emissiveIntensity = nightMode ? 1.85 : 0.62;
  }

  function syncRootTransform() {
    root.position.copy(pose.pos);
    _euler.set(pose.pitch, pose.yaw, pose.roll, 'YXZ');
    root.quaternion.setFromEuler(_euler);
  }

  function updateWheelInstances(model, spin, steerAngle) {
    const im = model.userData.wheels;
    if (!im) return;
    const offsets = im.userData.offsets;
    const r = im.userData.radius;
    const ws = im.userData.widthScale;
    _q2.setFromAxisAngle(_xAxis, spin);
    for (let i = 0; i < offsets.length; i++) {
      const [ox, oy, oz, steerable] = offsets[i];
      _vPos.set(ox, oy, oz);
      if (steerable) {
        _q1.setFromAxisAngle(_yAxis, steerAngle);
        _q1.multiply(_q2);
      } else {
        _q1.copy(_q2);
      }
      _vScale.set(ws, r, r);
      _m4.compose(_vPos, _q1, _vScale);
      im.setMatrixAt(i, _m4);
    }
    im.instanceMatrix.needsUpdate = true;
  }

  let justPlaced = false;

  function placeAt(x, z, yaw = pose.yaw) {
    const gy = heightAt ? heightAt(x, z) : 0;
    pose.pos.set(x, gy, z);
    pose.vel.set(0, 0, 0);
    pose.yaw = yaw;
    pose.pitch = 0;
    pose.roll = 0;
    pose.speed = 0;
    pose.vy = 0;
    pose.steer = 0;
    pose.throttle = 0;
    pose.airborne = false;
    justPlaced = true;
    syncRootTransform();
  }

  function setKind(kind, silent = false) {
    if (!models[kind]) return activeKind;
    models[activeKind].visible = false;
    activeKind = kind;
    const nextModel = models[activeKind];
    nextModel.visible = true;
    const spec = VEHICLE_SPECS[activeKind];
    if (!spec.isAir) {
      const gy = heightAt ? heightAt(pose.pos.x, pose.pos.z) : 0;
      if (pose.pos.y <= gy + 2.5) pose.pos.y = gy;
      pose.airborne = false;
      pose.vy = 0;
      pose.pitch = 0;
      pose.roll = 0;
    }
    updateWheelInstances(nextModel, pose.wheelSpin, pose.steer * 0.65);
    syncRootTransform();
    if (!silent) onToast?.(`${spec.badge} — ${spec.name}`);
    return activeKind;
  }

  function cycleKind(silent = false) {
    const idx = (VEHICLE_KINDS.indexOf(activeKind) + 1) % VEHICLE_KINDS.length;
    return setKind(VEHICLE_KINDS[idx], silent);
  }

  function updateGround(dt, inp, spec, model) {
    const steerIn = (inp.a ? 1 : 0) - (inp.d ? 1 : 0);
    const fx = -Math.sin(pose.yaw), fz = -Math.cos(pose.yaw);
    const gy0 = heightAt ? heightAt(pose.pos.x, pose.pos.z) : 0;
    const slope = heightAt
      ? (heightAt(pose.pos.x + fx * 2, pose.pos.z + fz * 2) - heightAt(pose.pos.x - fx * 2, pose.pos.z - fz * 2)) * 0.25
      : 0;

    if (inp.w) pose.speed += (inp.boost ? spec.acc * 1.55 : spec.acc) * dt;
    if (inp.s) pose.speed -= (pose.speed > 0.3 ? spec.brk : spec.acc * 0.65) * dt;
    if (!inp.w && !inp.s) pose.speed *= Math.pow(0.58, dt);
    if (inp.hand) pose.speed *= Math.pow(0.16, dt);
    pose.speed -= slope * 9.8 * dt * 0.55;

    const topSpd = inp.boost ? spec.boostMax : spec.maxSpeed;
    pose.speed = Math.max(-spec.reverseMax, Math.min(topSpd, pose.speed));

    pose.steer += (steerIn * 0.58 - pose.steer) * Math.min(1, dt * 7);
    const turn = (pose.steer * spec.turnRate * pose.speed / 3.8)
      / (1 + Math.abs(pose.speed) / 28) * (inp.hand ? 1.55 : 1);
    pose.yaw += turn * dt;

    pose.pos.x += fx * pose.speed * dt;
    pose.pos.z += fz * pose.speed * dt;
    pose.vel.set(fx * pose.speed, 0, fz * pose.speed);

    if (collider) {
      const hit = collider.push(pose.pos, spec.radius, pose.pos.y + 0.65);
      if (hit) {
        const dot = fx * hit.nx + fz * hit.nz;
        if (dot < -0.3 && Math.abs(pose.speed) > 4) onToast?.('💥 충돌 주의!');
        pose.speed *= dot < -0.3 ? -0.22 : 0.88;
      }
    }

    if (heightAt) {
      const rx = Math.cos(pose.yaw), rz = -Math.sin(pose.yaw);
      const wb = spec.wheelbase * 0.5, ht = Math.max(0.45, spec.halfTrack);
      const hF = heightAt(pose.pos.x + fx * wb, pose.pos.z + fz * wb);
      const hB = heightAt(pose.pos.x - fx * wb, pose.pos.z - fz * wb);
      const hL = heightAt(pose.pos.x - rx * ht, pose.pos.z - rz * ht);
      const hR = heightAt(pose.pos.x + rx * ht, pose.pos.z + rz * ht);
      pose.pos.y = (hF + hB + hL + hR) * 0.25;
      pose.pitch = Math.atan2(hF - hB, spec.wheelbase);
      const terrainRoll = Math.atan2(hL - hR, ht * 2);
      const leanRoll = model.userData.lean ? -pose.steer * Math.min(1, Math.abs(pose.speed) / 16) * 0.48 : 0;
      pose.roll = terrainRoll + leanRoll;
    } else {
      pose.pos.y = gy0;
      pose.pitch = 0;
      pose.roll = 0;
    }

    pose.airborne = false;
    pose.wheelSpin -= (pose.speed * dt) / spec.wheelR;
    updateWheelInstances(model, pose.wheelSpin, pose.steer * 0.68);
  }

  function updatePlane(dt, inp, spec, model, wind) {
    const gy = heightAt ? heightAt(pose.pos.x, pose.pos.z) : 0;
    const onRunway = pose.pos.y <= gy + 0.25 && !pose.airborne;

    if (inp.w) pose.throttle = Math.min(1, pose.throttle + dt * 1.6);
    else if (inp.s) pose.throttle = Math.max(0, pose.throttle - dt * 1.2);
    else if (pose.airborne) pose.throttle = Math.max(0.45, pose.throttle - dt * 0.10);

    const maxSpd = inp.boost ? spec.boostMax : spec.maxSpeed;
    const targetSpd = pose.throttle * maxSpd;
    if (inp.w) {
      pose.speed = Math.min(maxSpd, pose.speed + spec.acc * (inp.boost ? 1.5 : 1.15) * dt);
    } else if (pose.airborne) {
      pose.speed += (targetSpd - pose.speed) * Math.min(1, dt * 1.6);
    } else if (inp.s && onRunway) {
      pose.speed = Math.max(-6, pose.speed - spec.brk * dt);
    } else {
      pose.speed *= Math.pow(0.75, dt);
    }

    const rollIn = (inp.a ? 1 : 0) - (inp.d ? 1 : 0);
    const pitchIn = (inp.up ? 1 : 0) - (inp.down ? 1 : 0);

    if (onRunway) {
      pose.yaw += rollIn * Math.min(1.2, Math.abs(pose.speed) * 0.08) * dt;
      const liftReady = pose.speed >= spec.takeoffSpeed || (inp.up && pose.speed >= 11.0);
      if (liftReady && (inp.up || pose.speed >= spec.takeoffSpeed + 3)) {
        pose.airborne = true;
        pose.vy = Math.max(4.2, (pose.speed - 9) * 0.42);
        pose.pos.y = gy + 0.45;
        pose.pitch = 0.26;
        onToast?.('🛫 한강 경비행기 이륙! (Space 상승 · C 하강 · A/D 선회)');
      } else {
        pose.pos.y = gy;
        pose.pitch += (0 - pose.pitch) * Math.min(1, dt * 6);
        pose.roll += (0 - pose.roll) * Math.min(1, dt * 8);
      }
    }

    if (pose.airborne) {
      const targetRoll = rollIn * 0.66;
      const targetPitch = pitchIn * 0.48;
      pose.roll += (targetRoll - pose.roll) * Math.min(1, dt * 3.8);
      pose.pitch += (targetPitch - pose.pitch) * Math.min(1, dt * 3.5);
      // 양력 기반 선회 및 상승/하강 물리
      pose.yaw += Math.sin(pose.roll) * 1.15 * dt;
      const liftRatio = Math.min(1.4, (pose.speed * pose.speed) / (spec.takeoffSpeed * spec.takeoffSpeed));
      const climbRate = Math.sin(pose.pitch) * Math.max(pose.speed, 16) + (liftRatio - 0.85) * 5.0 + (inp.up ? 4.0 : 0);
      pose.vy += (climbRate - pose.vy) * Math.min(1, dt * 4.0);
      pose.pos.y += (pose.vy + wind.y * 0.35) * dt;
    }

    const cp = Math.cos(pose.pitch);
    const fx = -Math.sin(pose.yaw) * cp, fz = -Math.cos(pose.yaw) * cp;
    pose.pos.x += (fx * pose.speed + (pose.airborne ? wind.x * 0.55 : 0)) * dt;
    pose.pos.z += (fz * pose.speed + (pose.airborne ? wind.z * 0.55 : 0)) * dt;
    pose.vel.set(fx * pose.speed, pose.vy, fz * pose.speed);

    const newGy = heightAt ? heightAt(pose.pos.x, pose.pos.z) : 0;
    if (pose.pos.y <= newGy + 0.08 && pose.vy <= 0) {
      pose.pos.y = newGy;
      if (pose.airborne && pose.vy < -0.5) onToast?.('🛬 활주로 착륙 완료');
      pose.airborne = false;
      pose.vy = 0;
      pose.roll *= 0.7;
      pose.pitch *= 0.7;
    }
    pose.pos.y = Math.min(2500, pose.pos.y);
    if (collider && pose.pos.y < 220) {
      const hit = collider.push(pose.pos, spec.radius, pose.pos.y + 0.8);
      if (hit && onRunway) pose.speed *= 0.82;
    }

    const propOmega = 14 + Math.abs(pose.speed) * 1.35 + pose.throttle * 28;
    pose.rotorAngle = (pose.rotorAngle + propOmega * dt) % (Math.PI * 200);
    if (model.userData.prop) model.userData.prop.rotation.z = pose.rotorAngle;
  }

  function updateHeli(dt, inp, spec, model, wind) {
    const gy = heightAt ? heightAt(pose.pos.x, pose.pos.z) : 0;
    const climbIn = (inp.up ? 1 : 0) - (inp.down ? 1 : 0);
    const fwdIn = (inp.w ? 1 : 0) - (inp.s ? 1 : 0);
    const yawIn = (inp.a ? 1 : 0) - (inp.d ? 1 : 0);
    const maxSpd = inp.boost ? spec.boostMax : spec.maxSpeed;

    if (climbIn > 0 && !pose.airborne) {
      pose.airborne = true;
      onToast?.('🚁 119 구조헬기 이륙 · 호버링 모드');
    }

    const targetVy = pose.airborne ? climbIn * (inp.boost ? 28 : 16) : 0;
    pose.vy += (targetVy - pose.vy) * Math.min(1, dt * 4.2);

    if (pose.airborne) {
      pose.yaw += yawIn * 1.55 * dt;
      const targetFwd = fwdIn * maxSpd;
      pose.speed += (targetFwd - pose.speed) * Math.min(1, dt * 2.6);
      // 전진 시 기수 숙임(Cyclic pitch) 및 선회 뱅크
      const wantPitch = -(pose.speed / maxSpd) * 0.26;
      const wantRoll = yawIn * 0.20;
      pose.pitch += (wantPitch - pose.pitch) * Math.min(1, dt * 4.5);
      pose.roll += (wantRoll - pose.roll) * Math.min(1, dt * 4.5);

      const fx = -Math.sin(pose.yaw), fz = -Math.cos(pose.yaw);
      pose.pos.x += (fx * pose.speed + wind.x * 0.35) * dt;
      pose.pos.z += (fz * pose.speed + wind.z * 0.35) * dt;
      pose.pos.y += (pose.vy + wind.y * 0.25) * dt;
      pose.vel.set(fx * pose.speed, pose.vy, fz * pose.speed);
    } else {
      pose.speed *= Math.pow(0.25, dt);
      pose.pitch += (0 - pose.pitch) * Math.min(1, dt * 6);
      pose.roll += (0 - pose.roll) * Math.min(1, dt * 6);
      pose.pos.y = gy;
      pose.vel.set(0, 0, 0);
    }

    const newGy = heightAt ? heightAt(pose.pos.x, pose.pos.z) : 0;
    if (pose.pos.y <= newGy + 0.05) {
      pose.pos.y = newGy;
      if (pose.airborne && climbIn < 0) {
        pose.airborne = false;
        pose.vy = 0;
        onToast?.('🚁 119 헬기 착륙 완료');
      } else if (pose.vy < 0) {
        pose.vy = 0;
      }
    }
    pose.pos.y = Math.min(2500, pose.pos.y);
    if (collider && pose.pos.y < 220) {
      collider.push(pose.pos, spec.radius, pose.pos.y + 0.8);
    }

    const omega = pose.airborne ? 28 : (inp.up || inp.w ? 18 : 6);
    pose.rotorAngle = (pose.rotorAngle + omega * dt) % (Math.PI * 200);
    if (model.userData.mainRotor) model.userData.mainRotor.rotation.y = pose.rotorAngle;
    if (model.userData.tailRotor) model.userData.tailRotor.rotation.x = pose.rotorAngle * 2.2;
  }

  function update(dt, input, state, todId, windOverride = null) {
    if (todId && todId !== lastTod) {
      lastTod = todId;
      setNight(todId === 'night' || todId === 'sunset');
    }

    // 외부 state.car와 위치 동기화 (탑승 직후 또는 텔레포트 대응)
    if (justPlaced) {
      justPlaced = false;
      if (state?.car) {
        state.car.pos.copy(pose.pos);
        state.car.yaw = pose.yaw;
      }
    } else if (state?.car && state.mode === 'drive') {
      if (pose.pos.distanceToSquared(state.car.pos) > 36) {
        pose.pos.copy(state.car.pos);
        pose.yaw = state.car.yaw;
      }
    } else if (state?.car && state.mode !== 'drive') {
      // 비탑승 주차 시 지면 유지 및 헬기 아이들 정지
      pose.pos.copy(state.car.pos);
      pose.yaw = state.car.yaw;
      syncRootTransform();
      return pose;
    }

    const inp = readInput(input);
    const spec = VEHICLE_SPECS[activeKind];
    const model = models[activeKind];

    _windTmp.x = 0; _windTmp.y = 0; _windTmp.z = 0;
    if (windOverride) {
      _windTmp.x = windOverride.x || 0;
      _windTmp.y = windOverride.y || 0;
      _windTmp.z = windOverride.z || 0;
    } else if (getWindVector && spec.isAir) {
      getWindVector(pose.pos.x, pose.pos.y, pose.pos.z, _windTmp);
    }

    if (activeKind === 'plane') updatePlane(dt, inp, spec, model, _windTmp);
    else if (activeKind === 'heli') updateHeli(dt, inp, spec, model, _windTmp);
    else updateGround(dt, inp, spec, model);

    syncRootTransform();

    if (state) {
      if (state.car) {
        state.car.pos.copy(pose.pos);
        state.car.yaw = pose.yaw;
        state.car.speed = pose.speed;
        state.car.steer = pose.steer;
      }
      if (state.mode === 'drive') {
        state.pos.copy(pose.pos);
        state.yaw = pose.yaw + Math.PI;
      }
    }
    return pose;
  }

  function dispose() {
    scene.remove(root);
    for (const k of VEHICLE_KINDS) {
      const m = models[k];
      m.traverse(o => {
        if (o.isInstancedMesh) o.dispose();
        if (o.geometry && o.geometry !== wheelGeo) o.geometry.dispose();
      });
    }
    wheelGeo.dispose();
    wheelMat.dispose();
    bodyMat.dispose();
    signTex.dispose();
    glowMat.dispose();
  }

  return {
    get activeKind() { return activeKind; },
    get activeSpec() { return VEHICLE_SPECS[activeKind]; },
    get mesh() { return root; },
    get pose() { return pose; },
    get isAirborne() { return pose.airborne; },
    get speedKmh() { return Math.round(Math.hypot(pose.vel.x, pose.vel.y, pose.vel.z) * 3.6); },
    kinds: VEHICLE_KINDS,
    specs: VEHICLE_SPECS,
    placeAt,
    setKind,
    cycleKind,
    cycleVehicle: cycleKind,
    setNight,
    update,
    dispose,
  };
}
