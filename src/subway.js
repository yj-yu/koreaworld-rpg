// 서울 도시철도 1~9호선 + 신분당선 50개 주요역 네트워크 & S-Map 지하 승강장 Cutaway 투시 (T18 + T24)
// 극한 최적화: 지상 출구 캐노피·노선 폴대 전체 단 2 Draw Calls (InstancedMesh) + 지하 투시 승강장 3 Draw Calls (비활성 시 0)
import * as THREE from './three-ns.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SEOUL_ORIGIN } from './districts.js';

export const SEOUL_METRO_LINES = {
  '1': { id: '1', name: '1호선', color: '#0052A4' },
  '2': { id: '2', name: '2호선', color: '#00A84D' },
  '3': { id: '3', name: '3호선', color: '#EF7C1C' },
  '4': { id: '4', name: '4호선', color: '#00A4E3' },
  '5': { id: '5', name: '5호선', color: '#996CAC' },
  '6': { id: '6', name: '6호선', color: '#CD7C2F' },
  '7': { id: '7', name: '7호선', color: '#747F00' },
  '8': { id: '8', name: '8호선', color: '#E6186C' },
  '9': { id: '9', name: '9호선', color: '#BDB092' },
  '신분당': { id: '신분당', name: '신분당선', color: '#D4003B' },
};

// 서울 25개 자치구 전역을 커버하는 50개 핵심 역 (실제 WGS84 좌표 · 심도 m · 환승 노선)
export const SEOUL_STATIONS_RAW = [
  { id: 'seoul-stn', name: '서울역', gu: '중구', lat: 37.5547, lon: 126.9707, lines: ['1', '4'], depth: 16 },
  { id: 'city-hall', name: '시청', gu: '중구', lat: 37.5657, lon: 126.9771, lines: ['1', '2'], depth: 14 },
  { id: 'gwanghwamun', name: '광화문', gu: '종로구', lat: 37.5716, lon: 126.9766, lines: ['5'], depth: 24 },
  { id: 'jongno3', name: '종로3가', gu: '종로구', lat: 37.5704, lon: 126.9921, lines: ['1', '3', '5'], depth: 22 },
  { id: 'ddp', name: '동대문역사문화공원', gu: '중구', lat: 37.5651, lon: 127.0079, lines: ['2', '4', '5'], depth: 25 },
  { id: 'myeongdong', name: '명동', gu: '중구', lat: 37.5610, lon: 126.9864, lines: ['4'], depth: 18 },
  { id: 'yongsan', name: '용산', gu: '용산구', lat: 37.5299, lon: 126.9646, lines: ['1', '4'], depth: 12 },
  { id: 'itaewon', name: '이태원', gu: '용산구', lat: 37.5345, lon: 126.9946, lines: ['6'], depth: 26 },
  { id: 'noryangjin', name: '노량진', gu: '동작구', lat: 37.5142, lon: 126.9424, lines: ['1', '9'], depth: 15 },
  { id: 'yeouido', name: '여의도', gu: '영등포구', lat: 37.5216, lon: 126.9242, lines: ['5', '9'], depth: 28 },
  { id: 'dangsan', name: '당산', gu: '영등포구', lat: 37.5343, lon: 126.9023, lines: ['2', '9'], depth: 20 },
  { id: 'ydp-office', name: '영등포구청', gu: '영등포구', lat: 37.5249, lon: 126.8960, lines: ['2', '5'], depth: 21 },
  { id: 'hongik', name: '홍대입구', gu: '마포구', lat: 37.5572, lon: 126.9245, lines: ['2'], depth: 18 },
  { id: 'hapjeong', name: '합정', gu: '마포구', lat: 37.5495, lon: 126.9138, lines: ['2', '6'], depth: 22 },
  { id: 'dmc', name: '디지털미디어시티', gu: '마포구', lat: 37.5766, lon: 126.9009, lines: ['6'], depth: 17 },
  { id: 'sinchon', name: '신촌', gu: '서대문구', lat: 37.5551, lon: 126.9368, lines: ['2'], depth: 15 },
  { id: 'dongnimmun', name: '독립문', gu: '서대문구', lat: 37.5746, lon: 126.9579, lines: ['3'], depth: 19 },
  { id: 'yeonsinnae', name: '연신내', gu: '은평구', lat: 37.6190, lon: 126.9210, lines: ['3', '6'], depth: 20 },
  { id: 'bulgwang', name: '불광', gu: '은평구', lat: 37.6105, lon: 126.9298, lines: ['3', '6'], depth: 18 },
  { id: 'sungshin', name: '성신여대입구', gu: '성북구', lat: 37.5927, lon: 127.0165, lines: ['4'], depth: 19 },
  { id: 'gireum', name: '길음', gu: '성북구', lat: 37.6034, lon: 127.0250, lines: ['4'], depth: 17 },
  { id: 'suyu', name: '수유', gu: '강북구', lat: 37.6380, lon: 127.0257, lines: ['4'], depth: 16 },
  { id: 'changdong', name: '창동', gu: '도봉구', lat: 37.6532, lon: 127.0477, lines: ['1', '4'], depth: 12 },
  { id: 'nowon', name: '노원', gu: '노원구', lat: 37.6552, lon: 127.0614, lines: ['4', '7'], depth: 20 },
  { id: 'taereung', name: '태릉입구', gu: '노원구', lat: 37.6179, lon: 127.0751, lines: ['6', '7'], depth: 23 },
  { id: 'junghwa', name: '중화', gu: '중랑구', lat: 37.6025, lon: 127.0793, lines: ['7'], depth: 21 },
  { id: 'cheongnyangni', name: '청량리', gu: '동대문구', lat: 37.5802, lon: 127.0468, lines: ['1'], depth: 15 },
  { id: 'hoegi', name: '회기', gu: '동대문구', lat: 37.5898, lon: 127.0576, lines: ['1'], depth: 12 },
  { id: 'wangsimni', name: '왕십리', gu: '성동구', lat: 37.5615, lon: 127.0377, lines: ['2', '5'], depth: 24 },
  { id: 'seongsu', name: '성수', gu: '성동구', lat: 37.5446, lon: 127.0560, lines: ['2'], depth: 12 },
  { id: 'konkuk', name: '건대입구', gu: '광진구', lat: 37.5404, lon: 127.0692, lines: ['2', '7'], depth: 20 },
  { id: 'childrens-park', name: '어린이대공원', gu: '광진구', lat: 37.5480, lon: 127.0746, lines: ['7'], depth: 22 },
  { id: 'cheonho', name: '천호', gu: '강동구', lat: 37.5384, lon: 127.1238, lines: ['5', '8'], depth: 24 },
  { id: 'olympic-park', name: '올림픽공원', gu: '송파구', lat: 37.5161, lon: 127.1308, lines: ['5', '9'], depth: 22 },
  { id: 'jamsil', name: '잠실', gu: '송파구', lat: 37.5133, lon: 127.1001, lines: ['2', '8'], depth: 19 },
  { id: 'sports-complex', name: '종합운동장', gu: '송파구', lat: 37.5110, lon: 127.0736, lines: ['2', '9'], depth: 25 },
  { id: 'samseong', name: '삼성', gu: '강남구', lat: 37.5088, lon: 127.0632, lines: ['2'], depth: 18 },
  { id: 'seolleung', name: '선릉', gu: '강남구', lat: 37.5045, lon: 127.0490, lines: ['2'], depth: 18 },
  { id: 'gangnam', name: '강남', gu: '강남구', lat: 37.4979, lon: 127.0276, lines: ['2', '신분당'], depth: 26 },
  { id: 'gyodae', name: '교대', gu: '서초구', lat: 37.4934, lon: 127.0141, lines: ['2', '3'], depth: 21 },
  { id: 'express-bus', name: '고속터미널', gu: '서초구', lat: 37.5049, lon: 127.0049, lines: ['3', '7', '9'], depth: 29 },
  { id: 'yangjae', name: '양재', gu: '서초구', lat: 37.4841, lon: 127.0344, lines: ['3', '신분당'], depth: 22 },
  { id: 'sadang', name: '사당', gu: '동작구', lat: 37.4766, lon: 126.9817, lines: ['2', '4'], depth: 20 },
  { id: 'snu-stn', name: '서울대입구', gu: '관악구', lat: 37.4812, lon: 126.9527, lines: ['2'], depth: 17 },
  { id: 'sillim', name: '신림', gu: '관악구', lat: 37.4842, lon: 126.9297, lines: ['2'], depth: 16 },
  { id: 'gasan', name: '가산디지털단지', gu: '금천구', lat: 37.4811, lon: 126.8826, lines: ['1', '7'], depth: 23 },
  { id: 'guro-digital', name: '구로디지털단지', gu: '구로구', lat: 37.4853, lon: 126.9016, lines: ['2'], depth: 13 },
  { id: 'mokdong', name: '목동', gu: '양천구', lat: 37.5261, lon: 126.8649, lines: ['5'], depth: 22 },
  { id: 'magongnaru', name: '마곡나루', gu: '강서구', lat: 37.5673, lon: 126.8273, lines: ['9'], depth: 24 },
  { id: 'gimpo-airport', name: '김포공항', gu: '강서구', lat: 37.5624, lon: 126.8013, lines: ['5', '9'], depth: 27 },
];

// 노선별 다이어그램 연결 순서 (SVG 노선도 렌더링용)
const LINE_ROUTES = {
  '1': ['창동', '회기', '청량리', '종로3가', '시청', '서울역', '용산', '노량진', '가산디지털단지'],
  '2': ['시청', '동대문역사문화공원', '왕십리', '성수', '건대입구', '잠실', '종합운동장', '삼성', '선릉', '강남', '교대', '사당', '서울대입구', '신림', '구로디지털단지', '영등포구청', '당산', '합정', '홍대입구', '신촌', '시청'],
  '3': ['연신내', '불광', '독립문', '종로3가', '고속터미널', '교대', '양재'],
  '4': ['창동', '노원', '수유', '길음', '성신여대입구', '동대문역사문화공원', '명동', '서울역', '용산', '사당'],
  '5': ['김포공항', '목동', '영등포구청', '여의도', '광화문', '종로3가', '동대문역사문화공원', '왕십리', '천호', '올림픽공원'],
  '6': ['연신내', '불광', '디지털미디어시티', '합정', '이태원', '태릉입구'],
  '7': ['노원', '태릉입구', '중화', '어린이대공원', '건대입구', '고속터미널', '가산디지털단지'],
  '8': ['천호', '잠실'],
  '9': ['김포공항', '마곡나루', '당산', '여의도', '노량진', '고속터미널', '종합운동장', '올림픽공원'],
  '신분당': ['강남', '양재'],
};

const CHOSEONG = ['ㄱ','ㄲ','ㄴ','ㄷ','ㄸ','ㄹ','ㅁ','ㅂ','ㅃ','ㅅ','ㅆ','ㅇ','ㅈ','ㅉ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'];
function toChoseong(str) {
  let out = '';
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i) - 0xac00;
    out += (code >= 0 && code < 11172) ? CHOSEONG[(code / 588) | 0] : str[i];
  }
  return out;
}

function matchKorean(target, q) {
  if (!q) return true;
  const s = q.trim().toLowerCase();
  if (!s) return true;
  const t = target.toLowerCase();
  return t.includes(s) || toChoseong(t).includes(s);
}

// 모듈 스코프 재사용 변환 객체 (Zero per-frame GC)
const _m4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _pos = new THREE.Vector3();
const _scale = new THREE.Vector3(1, 1, 1);
const _col = new THREE.Color();

function coloredBox(w, h, d, x, y, z, hex, rx = 0, ry = 0, rz = 0) {
  const raw = new THREE.BoxGeometry(w, h, d);
  const g = raw.index ? raw.toNonIndexed() : raw;
  if (g !== raw) raw.dispose();
  if (rx) g.rotateX(rx);
  if (ry) g.rotateY(ry);
  if (rz) g.rotateZ(rz);
  g.translate(x, y, z);
  const cnt = g.attributes.position.count;
  _col.setHex(hex, THREE.SRGBColorSpace);
  const arr = new Float32Array(cnt * 3);
  for (let i = 0; i < cnt; i++) {
    arr[i * 3] = _col.r; arr[i * 3 + 1] = _col.g; arr[i * 3 + 2] = _col.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
}

function buildCanopyGeometry() {
  const parts = [
    // 좌·우 화강암 연석 난간
    coloredBox(0.26, 0.95, 5.6, -1.72, 0.48, 0, 0x94a3b8),
    coloredBox(0.26, 0.95, 5.6, 1.72, 0.48, 0, 0x94a3b8),
    coloredBox(3.70, 0.95, 0.26, 0, 0.48, 2.68, 0x94a3b8),
    // 계단 내려가는 어두운 개구부 블록
    coloredBox(3.16, 0.14, 5.2, 0, 0.08, 0.05, 0x0f172a),
    // 서울교통공사 다크 차콜 철골 기둥 6개
    coloredBox(0.14, 2.55, 0.14, -1.72, 1.28, -2.55, 0x1e293b),
    coloredBox(0.14, 2.55, 0.14, 1.72, 1.28, -2.55, 0x1e293b),
    coloredBox(0.14, 2.55, 0.14, -1.72, 1.28, 0.0, 0x1e293b),
    coloredBox(0.14, 2.55, 0.14, 1.72, 1.28, 0.0, 0x1e293b),
    coloredBox(0.14, 2.40, 0.14, -1.72, 1.20, 2.55, 0x1e293b),
    coloredBox(0.14, 2.40, 0.14, 1.72, 1.20, 2.55, 0x1e293b),
    // 아치형 유리 지붕 + 전면 역명 헤더 바
    coloredBox(3.86, 0.16, 5.85, 0, 2.58, 0, 0x38bdf8),
    coloredBox(3.96, 0.34, 0.22, 0, 2.52, -2.86, 0x0f172a),
  ];
  const merged = mergeGeometries(parts, false);
  for (const p of parts) p.dispose();
  merged.computeBoundingSphere();
  return merged;
}

function buildTotemGeometry() {
  // 흰색/그레이 혼합을 써서 InstancedMesh instanceColor(노선 고유색)가 선명히 곱해지도록 구성
  const parts = [
    coloredBox(0.22, 3.8, 0.22, 0, 1.9, 0, 0xdbeafe),
    coloredBox(0.82, 0.82, 0.28, 0, 4.15, 0, 0xffffff),
    coloredBox(0.92, 0.22, 0.32, 0, 3.55, 0, 0xffffff),
  ];
  const merged = mergeGeometries(parts, false);
  for (const p of parts) p.dispose();
  merged.computeBoundingSphere();
  return merged;
}

function buildPlatformShellGeometry() {
  const parts = [
    // 지하 역사 바닥 및 궤도 도상 (폭 18m × 길이 48m)
    coloredBox(18.0, 0.4, 48.0, 0, -0.2, 0, 0x0f172a),
    coloredBox(18.0, 5.2, 0.35, -8.85, 2.6, 0, 0x1e293b), // 서측 벽 (낮은 단면 투시용 높이)
    coloredBox(0.35, 3.2, 48.0, -8.85, 1.6, 0, 0x1e293b),
    coloredBox(0.35, 3.2, 48.0, 8.85, 1.6, 0, 0x1e293b),
    // 상·하행 레일 4줄
    coloredBox(0.14, 0.14, 46.0, -5.8, 0.1, 0, 0x94a3b8),
    coloredBox(0.14, 0.14, 46.0, -4.3, 0.1, 0, 0x94a3b8),
    coloredBox(0.14, 0.14, 46.0, 4.3, 0.1, 0, 0x94a3b8),
    coloredBox(0.14, 0.14, 46.0, 5.8, 0.1, 0, 0x94a3b8),
    // 중앙 섬식 승강장 (폭 6.8m × 높이 1.1m × 길이 44m)
    coloredBox(6.8, 1.1, 44.0, 0, 0.55, 0, 0xe2e8f0),
    // 승강장 노란 안전 점자블록 2줄
    coloredBox(0.28, 0.04, 43.2, -3.05, 1.12, 0, 0xfacc15),
    coloredBox(0.28, 0.04, 43.2, 3.05, 1.12, 0, 0xfacc15),
    // PSD 스크린도어 프레임 (좌·우)
    coloredBox(0.12, 2.15, 42.0, -3.32, 2.18, 0, 0x7dd3fc),
    coloredBox(0.12, 2.15, 42.0, 3.32, 2.18, 0, 0x7dd3fc),
    // 중앙 대합실 계단 및 천장 조명 바
    coloredBox(2.6, 4.5, 6.5, 0, 3.2, 12.0, 0xcbd5e1, -0.45, 0, 0),
    coloredBox(1.2, 0.12, 38.0, 0, 4.6, 0, 0xfef3c7),
  ];
  const merged = mergeGeometries(parts, false);
  for (const p of parts) p.dispose();
  merged.computeBoundingSphere();
  return merged;
}

function buildSubwayTrainGeometry() {
  const parts = [];
  // 4량 편성 전동차 (총연장 약 31m, 각 차량 7.4m)
  for (let car = 0; car < 4; car++) {
    const cz = -11.7 + car * 7.8;
    parts.push(coloredBox(2.75, 2.85, 7.45, 0, 1.65, cz, 0xe5e7eb)); // 스테인리스 차체
    parts.push(coloredBox(2.81, 0.34, 7.47, 0, 1.85, cz, 0xffffff)); // 노선 띠 (재질/조명 틴트)
    parts.push(coloredBox(2.83, 0.68, 5.80, 0, 2.15, cz, 0xfef9c3)); // 밝은 객실 창문
    parts.push(coloredBox(2.40, 0.35, 6.80, 0, 0.32, cz, 0x1f2937)); // 대차 하부
  }
  // 전·후면 전조등
  parts.push(coloredBox(1.9, 0.22, 0.12, 0, 1.25, -15.48, 0xffffff));
  parts.push(coloredBox(1.9, 0.22, 0.12, 0, 1.25, 15.48, 0xff3b30));
  const merged = mergeGeometries(parts, false);
  for (const p of parts) p.dispose();
  merged.computeBoundingSphere();
  return merged;
}

const _yAxis = new THREE.Vector3(0, 1, 0);

function ptSegInfo(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az;
  const L = dx * dx + dz * dz;
  const t = L ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / L)) : 0;
  const cx = ax + t * dx, cz = az + t * dz;
  const len = Math.sqrt(L) || 1;
  return { d: Math.hypot(px - cx, pz - cz), cx, cz, dx: dx / len, dz: dz / len };
}

function pipFlat(x, z, P) {
  let c = false;
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) {
    const xi = P[i], zi = P[i + 1], xj = P[j], zj = P[j + 1];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / ((zj - zi) || 1e-9) + xi) c = !c;
  }
  return c;
}

export function createSubwaySystem({
  scene,
  origin = SEOUL_ORIGIN,
  heightAt,
  sampleTerrainPair,
  mapRoads = null,
  streamer = null,
  onTeleport,
  onToast,
}) {
  let curOrigin = origin || SEOUL_ORIGIN;
  const root = new THREE.Group();
  root.name = 'seoul-metro-network';
  scene.add(root);

  const stations = SEOUL_STATIONS_RAW.map((s, index) => ({
    ...s,
    index,
    x: 0,
    y: 0,
    z: 0,
    exitX: 0,
    exitZ: 0,
    exitYaw: 0,
    totemX: 0,
    totemY: 0,
    totemZ: 0,
    spawnX: 0,
    spawnZ: 0,
    chunkSnapped: false,
    nearMapSegs: [],
    primaryColor: SEOUL_METRO_LINES[s.lines[0]]?.color || '#00A84D',
  }));

  // 1) 지상 출구 캐노피 + 노선 폴대 InstancedMesh (50개 역 합산 단 2 Draw Calls)
  const canopyGeo = buildCanopyGeometry();
  const canopyMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.42,
    metalness: 0.35,
  });
  const canopyMesh = new THREE.InstancedMesh(canopyGeo, canopyMat, stations.length);
  canopyMesh.frustumCulled = false;
  canopyMesh.castShadow = false;
  canopyMesh.receiveShadow = true;

  const totemGeo = buildTotemGeometry();
  const totemMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    emissive: new THREE.Color(0x223344),
    emissiveIntensity: 0.35,
    roughness: 0.3,
    metalness: 0.2,
  });
  const totemMesh = new THREE.InstancedMesh(totemGeo, totemMat, stations.length);
  totemMesh.frustumCulled = false;
  totemMesh.castShadow = false;

  root.add(canopyMesh, totemMesh);

  function indexMapRoadsForStations() {
    for (let i = 0; i < stations.length; i++) stations[i].nearMapSegs.length = 0;
    if (!mapRoads || !mapRoads.length) return;
    for (let rIdx = 0; rIdx < mapRoads.length; rIdx++) {
      const r = mapRoads[rIdx];
      const c = r[0], w = r[1];
      if (c > 4 || c === 8 || r.length < 6) continue;
      let rx0 = Infinity, rz0 = Infinity, rx1 = -Infinity, rz1 = -Infinity;
      for (let i = 2; i + 1 < r.length; i += 2) {
        const px = r[i], pz = r[i + 1];
        if (px < rx0) rx0 = px; if (px > rx1) rx1 = px;
        if (pz < rz0) rz0 = pz; if (pz > rz1) rz1 = pz;
      }
      for (let si = 0; si < stations.length; si++) {
        const st = stations[si];
        if (st.x < rx0 - 105 || st.x > rx1 + 105 || st.z < rz0 - 105 || st.z > rz1 + 105) continue;
        for (let i = 2; i + 3 < r.length; i += 2) {
          const ax = r[i], az = r[i + 1], bx = r[i + 2], bz = r[i + 3];
          if (Math.min(ax, bx) > st.x + 95 || Math.max(ax, bx) < st.x - 95 || Math.min(az, bz) > st.z + 95 || Math.max(az, bz) < st.z - 95) continue;
          st.nearMapSegs.push({ c, w, ax, az, bx, bz });
        }
      }
    }
  }

  function snapStationToSidewalk(st, useChunks = false) {
    const segs = st.nearMapSegs.slice();
    if (useChunks && streamer?.roadSegsAround) {
      const cSegs = streamer.roadSegsAround(st.x, st.z, 85, 5);
      for (let i = 0; i < cSegs.length; i++) segs.push(cSegs[i]);
    }

    if (!segs.length) {
      st.exitX = st.x + 5.0;
      st.exitZ = st.z + 3.0;
      st.exitYaw = 0;
      st.totemX = st.x + 2.4;
      st.totemZ = st.z - 0.4;
      st.spawnX = st.exitX;
      st.spawnZ = st.exitZ - 3.2;
      return;
    }

    const nearSegs = [];
    for (let i = 0; i < segs.length; i++) {
      const seg = segs[i];
      const q = ptSegInfo(st.x, st.z, seg.ax, seg.az, seg.bx, seg.bz);
      if (q.d < 75) nearSegs.push({ ...q, w: seg.w, c: seg.c });
    }
    nearSegs.sort((a, b) => a.d - b.d);

    const bldgs = [];
    if (useChunks && streamer?.collider?.byChunk) {
      const stx = Math.floor(st.x / 500), stz = Math.floor(st.z / 500);
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        const list = streamer.collider.byChunk.get((stx + dx) + ',' + (stz + dz));
        if (!list) continue;
        for (let i = 0; i < list.length; i++) {
          const b = list[i];
          if (b.x1 < st.x - 80 || b.x0 > st.x + 80 || b.z1 < st.z - 80 || b.z0 > st.z + 80) continue;
          bldgs.push(b);
        }
      }
    }

    const cands = [];
    const topN = Math.min(8, nearSegs.length);
    for (let i = 0; i < topN; i++) {
      const seg = nearSegs[i];
      const nx = -seg.dz, nz = seg.dx;
      const yaw = Math.atan2(seg.dx, seg.dz);
      for (const side of [1, -1]) {
        for (const extra of [2.5, 3.2, 4.2, 5.8]) {
          const off = seg.w * 0.5 + extra;
          for (const along of [0, 10, -10, 20, -20, 30, -30]) {
            cands.push({
              x: seg.cx + nx * side * off + seg.dx * along,
              z: seg.cz + nz * side * off + seg.dz * along,
              yaw,
            });
          }
        }
      }
    }
    const baseYaw = nearSegs[0] ? Math.atan2(nearSegs[0].dx, nearSegs[0].dz) : 0;
    for (let r = 8; r <= 48; r += 4) {
      for (let a = 0; a < 16; a++) {
        const th = (a * Math.PI) / 8;
        cands.push({ x: st.x + Math.cos(th) * r, z: st.z + Math.sin(th) * r, yaw: baseYaw });
      }
    }
    cands.sort((a, b) => Math.hypot(a.x - st.x, a.z - st.z) - Math.hypot(b.x - st.x, b.z - st.z));

    const isClear = (cx, cz, yaw) => {
      const dx = Math.sin(yaw), dz = Math.cos(yaw);
      const rx = Math.cos(yaw), rz = -Math.sin(yaw);
      const tx = cx - dx * 3.8, tz = cz - dz * 3.8;
      // 캐노피 중심·전후단·측단·노선 폴대가 모든 차도/중앙버스차로 바깥(반폭+2.1m 이상)인지 검사
      for (let i = 0; i < segs.length; i++) {
        const s = segs[i];
        const minC = s.w * 0.5 + 2.15;
        const minEdge = s.w * 0.5 + 0.55;
        if (ptSegInfo(cx, cz, s.ax, s.az, s.bx, s.bz).d < minC) return false;
        if (ptSegInfo(tx, tz, s.ax, s.az, s.bx, s.bz).d < s.w * 0.5 + 1.85) return false;
        if (ptSegInfo(cx + dx * 2.7, cz + dz * 2.7, s.ax, s.az, s.bx, s.bz).d < minC) return false;
        if (ptSegInfo(cx - dx * 2.7, cz - dz * 2.7, s.ax, s.az, s.bx, s.bz).d < minC) return false;
        if (ptSegInfo(cx + rx * 1.75, cz + rz * 1.75, s.ax, s.az, s.bx, s.bz).d < minEdge) return false;
        if (ptSegInfo(cx - rx * 1.75, cz - rz * 1.75, s.ax, s.az, s.bx, s.bz).d < minEdge) return false;
      }
      for (let i = 0; i < bldgs.length; i++) {
        const b = bldgs[i];
        if (cx < b.x0 - 4 || cx > b.x1 + 4 || cz < b.z0 - 4 || cz > b.z1 + 4) continue;
        const P = b.pts;
        if (pipFlat(cx, cz, P) || pipFlat(tx, tz, P)) return false;
        if (pipFlat(cx + rx * 1.6 + dx * 2.5, cz + rz * 1.6 + dz * 2.5, P)) return false;
        if (pipFlat(cx - rx * 1.6 + dx * 2.5, cz - rz * 1.6 + dz * 2.5, P)) return false;
        if (pipFlat(cx + rx * 1.6 - dx * 2.5, cz + rz * 1.6 - dz * 2.5, P)) return false;
        if (pipFlat(cx - rx * 1.6 - dx * 2.5, cz - rz * 1.6 - dz * 2.5, P)) return false;
        for (let k = 0; k < P.length; k += 2) {
          if (Math.hypot(cx - P[k], cz - P[k + 1]) < 1.9 || Math.hypot(tx - P[k], tz - P[k + 1]) < 1.2) return false;
        }
      }
      return true;
    };

    let best = null;
    for (let i = 0; i < cands.length; i++) {
      const c = cands[i];
      if (isClear(c.x, c.z, c.yaw)) { best = c; break; }
    }
    if (!best) best = cands[0] || { x: st.x + 5.0, z: st.z + 3.0, yaw: 0 };

    const dx = Math.sin(best.yaw), dz = Math.cos(best.yaw);
    st.exitX = best.x;
    st.exitZ = best.z;
    st.exitYaw = best.yaw;
    st.totemX = best.x - dx * 3.8;
    st.totemZ = best.z - dz * 3.8;
    st.spawnX = best.x - dx * 3.2;
    st.spawnZ = best.z - dz * 3.2;
  }

  function updateStationInstance(st) {
    _quat.setFromAxisAngle(_yAxis, st.exitYaw);
    _scale.set(1, 1, 1);
    _pos.set(st.exitX, st.y, st.exitZ);
    _m4.compose(_pos, _quat, _scale);
    canopyMesh.setMatrixAt(st.index, _m4);

    _pos.set(st.totemX, st.totemY, st.totemZ);
    _m4.compose(_pos, _quat, _scale);
    totemMesh.setMatrixAt(st.index, _m4);

    _col.setStyle(st.primaryColor, THREE.SRGBColorSpace);
    totemMesh.setColorAt(st.index, _col);
  }

  function projectAllStations(newOrigin = curOrigin) {
    curOrigin = newOrigin || SEOUL_ORIGIN;
    for (let i = 0; i < stations.length; i++) {
      const st = stations[i];
      st.x = (st.lon - curOrigin.lon) * curOrigin.kx;
      st.z = -(st.lat - curOrigin.lat) * curOrigin.kz;
      st.chunkSnapped = false;
    }
    indexMapRoadsForStations();
    for (let i = 0; i < stations.length; i++) {
      const st = stations[i];
      snapStationToSidewalk(st, false);
      st.y = heightAt ? heightAt(st.exitX, st.exitZ) : 0;
      st.totemY = heightAt ? heightAt(st.totemX, st.totemZ) : st.y;
      updateStationInstance(st);
    }
    canopyMesh.instanceMatrix.needsUpdate = true;
    totemMesh.instanceMatrix.needsUpdate = true;
    if (totemMesh.instanceColor) totemMesh.instanceColor.needsUpdate = true;
  }

  const stationHeights = new Float64Array(4);
  function refreshHeights() {
    let changed = false;
    for (let i = 0; i < stations.length; i++) {
      const st = stations[i];
      let resnapped = false;
      if (!st.chunkSnapped && streamer?.isChunkLoaded) {
        const tx = Math.floor(st.x / 500), tz = Math.floor(st.z / 500);
        if (streamer.isChunkLoaded(tx, tz)) {
          snapStationToSidewalk(st, true);
          st.chunkSnapped = true;
          resnapped = true;
        }
      }
      if (sampleTerrainPair) {
        stationHeights[0] = st.exitX; stationHeights[1] = st.exitZ;
        stationHeights[2] = st.totemX; stationHeights[3] = st.totemZ;
        sampleTerrainPair(stationHeights);
      } else {
        stationHeights[0] = heightAt ? heightAt(st.exitX, st.exitZ) : st.y;
        stationHeights[1] = heightAt ? heightAt(st.totemX, st.totemZ) : st.totemY;
      }
      const ny = stationHeights[0], nty = stationHeights[1];
      if (resnapped || Math.abs(ny - st.y) > 0.04 || Math.abs(nty - st.totemY) > 0.04) {
        st.y = ny;
        st.totemY = nty;
        updateStationInstance(st);
        changed = true;
      }
    }
    if (changed) {
      canopyMesh.instanceMatrix.needsUpdate = true;
      totemMesh.instanceMatrix.needsUpdate = true;
    }
    return changed;
  }

  projectAllStations(curOrigin);

  // 2) S-Map 지하 승강장 Cutaway 투시 디오라마 (활성 시 단 3 Draw Calls, 비활성 시 0)
  const platformGroup = new THREE.Group();
  platformGroup.name = 'subway-cutaway-platform';
  platformGroup.visible = false;

  const platformGeo = buildPlatformShellGeometry();
  const platformMat = new THREE.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.92,
    depthTest: false,
    depthWrite: false,
  });
  const platformShell = new THREE.Mesh(platformGeo, platformMat);
  platformShell.renderOrder = 6;

  const trainGeo = buildSubwayTrainGeometry();
  const trainMat = new THREE.MeshBasicMaterial({
    vertexColors: true,
    color: new THREE.Color(0xffffff),
    depthTest: false,
    depthWrite: false,
  });
  const trainMesh = new THREE.Mesh(trainGeo, trainMat);
  trainMesh.renderOrder = 7;
  trainMesh.position.set(-5.05, 0.15, -24);

  const bannerCanvas = document.createElement('canvas');
  bannerCanvas.width = 512; bannerCanvas.height = 128;
  const bannerCtx = bannerCanvas.getContext('2d');
  const bannerTex = new THREE.CanvasTexture(bannerCanvas);
  bannerTex.colorSpace = THREE.SRGBColorSpace;
  const bannerGeo = new THREE.PlaneGeometry(11.5, 2.85);
  const bannerMat = new THREE.MeshBasicMaterial({
    map: bannerTex,
    transparent: true,
    side: THREE.DoubleSide,
    depthTest: false,
    depthWrite: false,
  });
  // 양면 배너 뒷면 좌우 반전 방지 (SENTINEL-12): 뒷면(!gl_FrontFacing)에서 U 반전 샘플링, Draw Call 증가 0
  bannerMat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `#ifdef USE_MAP
        vec2 bannerUv = gl_FrontFacing ? vMapUv : vec2(1.0 - vMapUv.x, vMapUv.y);
        diffuseColor *= texture2D( map, bannerUv );
      #endif`
    );
  };
  bannerMat.customProgramCacheKey = () => 'subway-banner-unmirror';
  const bannerMesh = new THREE.Mesh(bannerGeo, bannerMat);
  bannerMesh.position.set(0, 5.2, 0);
  bannerMesh.renderOrder = 8;

  platformGroup.add(platformShell, trainMesh, bannerMesh);
  root.add(platformGroup);

  let cutawayOpen = false;
  let activeStation = stations.find(s => s.name === '서울대입구') || stations[0];
  let nearestStation = null;
  let nearestDist = Infinity;
  let trainTimer = 0;
  let heightTimer = 0;
  let modalOpen = false;
  let selectedLine = 'ALL';
  let searchQuery = '';

  function paintBanner(st) {
    const col = st.primaryColor;
    bannerCtx.clearRect(0, 0, 512, 128);
    bannerCtx.fillStyle = 'rgba(10, 15, 28, 0.94)';
    bannerCtx.beginPath();
    bannerCtx.roundRect(4, 4, 504, 120, 22);
    bannerCtx.fill();
    bannerCtx.lineWidth = 6;
    bannerCtx.strokeStyle = col;
    bannerCtx.stroke();

    // 노선 배지 원
    bannerCtx.fillStyle = col;
    bannerCtx.beginPath();
    bannerCtx.arc(58, 64, 34, 0, Math.PI * 2);
    bannerCtx.fill();
    bannerCtx.fillStyle = '#ffffff';
    bannerCtx.font = '900 24px Pretendard, sans-serif';
    bannerCtx.textAlign = 'center';
    bannerCtx.textBaseline = 'middle';
    bannerCtx.fillText(st.lines[0].length > 1 ? '신분당' : `${st.lines[0]}호선`, 58, 65);

    // 역명 & 심도 · 도착 안내
    bannerCtx.textAlign = 'left';
    bannerCtx.fillStyle = '#ffffff';
    bannerCtx.font = '900 34px Pretendard, sans-serif';
    bannerCtx.fillText(`${st.name}역`, 108, 46);
    bannerCtx.fillStyle = '#93c5fd';
    bannerCtx.font = '700 18px Pretendard, sans-serif';
    bannerCtx.fillText(`${st.gu} · 지하 ${st.depth}m 승강장 (S-Map 투시)`, 108, 80);
    bannerCtx.fillStyle = '#4ade80';
    bannerCtx.font = '700 16px Pretendard, sans-serif';
    bannerCtx.fillText('▶ 이번 열차 진입 중 · [U] 광역 노선도 빠른 환승', 108, 106);
    bannerTex.needsUpdate = true;
  }

  function toggleCutawayPlatform(forceOrStation = null) {
    if (forceOrStation && typeof forceOrStation === 'object' && forceOrStation.name) {
      activeStation = forceOrStation;
      cutawayOpen = true;
    } else if (typeof forceOrStation === 'boolean') {
      cutawayOpen = forceOrStation;
      if (cutawayOpen && nearestStation && nearestDist < 120) activeStation = nearestStation;
    } else {
      if (!cutawayOpen && nearestStation && nearestDist < 120) activeStation = nearestStation;
      cutawayOpen = !cutawayOpen;
    }

    platformGroup.visible = cutawayOpen;
    if (cutawayOpen && activeStation) {
      activeStation.y = heightAt ? heightAt(activeStation.x, activeStation.z) : activeStation.y;
      platformGroup.position.set(activeStation.x, activeStation.y - 9.2, activeStation.z);
      trainMat.color.setStyle(activeStation.primaryColor).lerp(_col.setHex(0xffffff), 0.62);
      trainTimer = 0;
      trainMesh.position.z = -32;
      paintBanner(activeStation);
      onToast?.(`🚇 [${activeStation.name}역] S-Map 지하 ${activeStation.depth}m 승강장 투시 ON`);
    } else if (!cutawayOpen) {
      onToast?.('🚇 지하 승강장 투시 OFF');
    }
    return cutawayOpen;
  }

  function getNearestStation(x, z, maxDist = Infinity) {
    let best = null, bd = maxDist;
    for (let i = 0; i < stations.length; i++) {
      const s = stations[i];
      const d0 = Math.hypot(s.x - x, s.z - z);
      const d1 = Math.hypot(s.exitX - x, s.exitZ - z);
      const d = d0 < d1 ? d0 : d1;
      if (d < bd) { bd = d; best = s; }
    }
    return best ? { station: best, dist: bd } : null;
  }

  // ── 동적 UI (인접 프롬프트 배지 + 인터랙티브 서울 지하철 노선도 모달) ──
  const styleEl = document.createElement('style');
  styleEl.textContent = `
    #seoul-metro-prompt {
      position: fixed; left: 50%; bottom: 96px; transform: translateX(-50%);
      padding: 8px 16px; border-radius: 999px; font-size: 13px; font-weight: 700;
      background: rgba(10, 16, 28, 0.88); color: #f8fafc;
      border: 1.5px solid rgba(56, 189, 248, 0.55); backdrop-filter: blur(10px);
      box-shadow: 0 6px 24px rgba(0,0,0,0.45); z-index: 7; display: none; cursor: pointer;
      white-space: nowrap; max-width: calc(100vw - 440px); overflow: hidden; text-overflow: ellipsis;
    }
    @media (max-height: 640px), (max-width: 1100px) {
      #seoul-metro-prompt { bottom: 86px; font-size: 12px; padding: 6px 13px; max-width: calc(100vw - 380px); }
    }
    #seoul-metro-modal {
      position: fixed; inset: 0; background: rgba(6, 10, 18, 0.84);
      backdrop-filter: blur(10px); z-index: 12; display: none;
      align-items: center; justify-content: center; padding: 18px;
    }
    .sm-card {
      width: min(1040px, 95vw); max-height: 88vh; display: flex; flex-direction: column;
      background: rgba(15, 23, 42, 0.95); border: 1px solid rgba(148, 163, 184, 0.24);
      border-radius: 18px; overflow: hidden; box-shadow: 0 20px 60px rgba(0,0,0,0.65);
    }
    .sm-head {
      padding: 14px 18px; display: flex; align-items: center; justify-content: space-between;
      border-bottom: 1px solid rgba(148,163,184,0.16); gap: 10px; flex-wrap: wrap;
    }
    .sm-title { font-size: 17px; font-weight: 800; color: #f8fafc; }
    .sm-lines {
      padding: 10px 18px; display: flex; gap: 6px; flex-wrap: wrap; align-items: center;
      border-bottom: 1px solid rgba(148,163,184,0.14); background: rgba(9, 14, 26, 0.55);
    }
    .sm-pill {
      all: unset; cursor: pointer; padding: 4px 11px; border-radius: 999px;
      font-size: 12px; font-weight: 800; color: #fff; opacity: 0.78; transition: transform .12s, opacity .12s;
    }
    .sm-pill:hover, .sm-pill.on { opacity: 1; transform: translateY(-1px); box-shadow: 0 0 0 2px #fff; }
    .sm-search {
      margin-left: auto; padding: 6px 12px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.2);
      background: rgba(15,23,42,0.9); color: #fff; font-size: 13px; min-width: 210px; outline: none;
    }
    .sm-body { display: grid; grid-template-columns: 1.15fr 1fr; min-height: 380px; overflow: hidden; }
    @media (max-width: 820px) { .sm-body { grid-template-columns: 1fr; } }
    .sm-svg-wrap { padding: 12px; background: #090e1a; display: flex; align-items: center; justify-content: center; border-right: 1px solid rgba(148,163,184,0.14); }
    .sm-list { overflow-y: auto; max-height: 62vh; padding: 10px 14px; display: flex; flex-direction: column; gap: 7px; }
    .sm-row {
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
      padding: 9px 12px; border-radius: 10px; background: rgba(30, 41, 59, 0.65);
      border: 1px solid rgba(148,163,184,0.14);
    }
    .sm-row:hover { background: rgba(51, 65, 85, 0.8); }
    .sm-btn {
      all: unset; cursor: pointer; padding: 5px 11px; border-radius: 7px;
      font-size: 12px; font-weight: 700; background: #2563eb; color: #fff; white-space: nowrap;
    }
    .sm-btn.sub { background: rgba(148, 163, 184, 0.22); color: #e2e8f0; }
    .sm-btn:hover { filter: brightness(1.12); }
  `;
  document.head.appendChild(styleEl);

  const promptEl = document.createElement('div');
  promptEl.id = 'seoul-metro-prompt';
  promptEl.onclick = () => toggleModal(true);
  document.body.appendChild(promptEl);
  promptEl.style.display = 'none';
  let promptStation = null, promptShown = false;

  const modalEl = document.createElement('div');
  modalEl.id = 'seoul-metro-modal';
  modalEl.innerHTML = `
    <div class="sm-card">
      <div class="sm-head">
        <div>
          <div class="sm-title">🚇 서울 도시철도 1~9호선 · 신분당선 광역 환승망</div>
          <div style="font-size:12px;color:#94a3b8;margin-top:2px;">서울 25개 자치구 전역 50개 핵심역 빠른 열차 이동 및 S-Map 지하 승강장 투시</div>
        </div>
        <div style="display:flex;gap:8px;">
          <button class="sm-btn sub" id="sm-cutaway-btn">🔍 현재역 승강장 투시</button>
          <button class="sm-btn sub" id="sm-close-btn">✕ 닫기 (U / Esc)</button>
        </div>
      </div>
      <div class="sm-lines" id="sm-lines"></div>
      <div class="sm-body">
        <div class="sm-svg-wrap"><svg id="sm-svg" viewBox="0 0 560 440" style="width:100%;max-height:56vh;"></svg></div>
        <div class="sm-list" id="sm-list"></div>
      </div>
    </div>
  `;
  document.body.appendChild(modalEl);

  const linesBar = modalEl.querySelector('#sm-lines');
  const svgEl = modalEl.querySelector('#sm-svg');
  const listEl = modalEl.querySelector('#sm-list');
  modalEl.querySelector('#sm-close-btn').onclick = () => toggleModal(false);
  modalEl.querySelector('#sm-cutaway-btn').onclick = () => {
    toggleModal(false);
    toggleCutawayPlatform(activeStation);
  };
  modalEl.addEventListener('click', e => { if (e.target === modalEl) toggleModal(false); });

  const searchInput = document.createElement('input');
  searchInput.className = 'sm-search';
  searchInput.placeholder = '역명·초성·자치구 검색 (예: ㄱㄴ, 광화문, 송파구)';
  searchInput.oninput = () => { searchQuery = searchInput.value; renderModalContent(); };

  function buildLinePills() {
    linesBar.innerHTML = '';
    const allBtn = document.createElement('button');
    allBtn.className = 'sm-pill' + (selectedLine === 'ALL' ? ' on' : '');
    allBtn.style.background = '#334155';
    allBtn.textContent = '전체 노선';
    allBtn.onclick = () => { selectedLine = 'ALL'; buildLinePills(); renderModalContent(); };
    linesBar.appendChild(allBtn);

    for (const ln of Object.values(SEOUL_METRO_LINES)) {
      const b = document.createElement('button');
      b.className = 'sm-pill' + (selectedLine === ln.id ? ' on' : '');
      b.style.background = ln.color;
      b.textContent = ln.name;
      b.onclick = () => { selectedLine = ln.id; buildLinePills(); renderModalContent(); };
      linesBar.appendChild(b);
    }
    linesBar.appendChild(searchInput);
  }

  function stationByName(name) {
    return stations.find(s => s.name === name || s.id === name);
  }

  function rideTo(target, showCutaway = false) {
    const st = typeof target === 'string' ? stationByName(target) : target;
    if (!st) return null;
    activeStation = st;
    st.y = heightAt ? heightAt(st.exitX, st.exitZ) : st.y;
    const lineInfo = SEOUL_METRO_LINES[st.lines[0]];
    onTeleport?.(st.spawnX, st.spawnZ, st);
    if (showCutaway) toggleCutawayPlatform(st);
    else if (cutawayOpen) {
      platformGroup.position.set(st.x, st.y - 9.2, st.z);
      paintBanner(st);
    }
    onToast?.(`🚇 ${lineInfo ? lineInfo.name : '지하철'} 열차 이동 → ${st.name}역 (${st.gu}) 도착!`);
    if (modalOpen) toggleModal(false);
    return st;
  }

  function renderModalContent() {
    // 위경도 투영 범위 -> SVG (560x440)
    const minLon = 126.785, maxLon = 127.150;
    const minLat = 37.462, maxLat = 37.672;
    const sx = lon => 28 + ((lon - minLon) / (maxLon - minLon)) * 504;
    const sy = lat => 412 - ((lat - minLat) / (maxLat - minLat)) * 384;

    let svgHtml = `
      <path d="M 15 ${sy(37.575)} Q 160 ${sy(37.530)} 275 ${sy(37.515)} T 545 ${sy(37.552)}"
        fill="none" stroke="rgba(56,189,248,0.18)" stroke-width="16" stroke-linecap="round"/>
    `;

    for (const [lid, names] of Object.entries(LINE_ROUTES)) {
      if (selectedLine !== 'ALL' && selectedLine !== lid) continue;
      const col = SEOUL_METRO_LINES[lid]?.color || '#fff';
      const pts = names.map(n => stationByName(n)).filter(Boolean).map(s => `${sx(s.lon).toFixed(1)},${sy(s.lat).toFixed(1)}`);
      if (pts.length >= 2) {
        svgHtml += `<polyline points="${pts.join(' ')}" fill="none" stroke="${col}" stroke-width="${selectedLine === lid ? 4.2 : 2.6}" stroke-linejoin="round" stroke-linecap="round" opacity="0.9"/>`;
      }
    }

    const filtered = stations.filter(s => {
      if (selectedLine !== 'ALL' && !s.lines.includes(selectedLine)) return false;
      return matchKorean(`${s.name}역 ${s.gu} ${s.lines.join(' ')}`, searchQuery);
    });

    const filteredSet = new Set(filtered.map(s => s.id));
    for (const s of stations) {
      const active = filteredSet.has(s.id);
      const isCur = nearestStation && nearestStation.id === s.id;
      const cx = sx(s.lon).toFixed(1), cy = sy(s.lat).toFixed(1);
      if (isCur) {
        svgHtml += `<circle cx="${cx}" cy="${cy}" r="9" fill="none" stroke="#facc15" stroke-width="2.5"/>`;
      }
      svgHtml += `<circle data-stn="${s.id}" cx="${cx}" cy="${cy}" r="${s.lines.length > 1 ? 5.2 : 3.8}"
        fill="${active ? '#ffffff' : '#334155'}" stroke="${s.primaryColor}" stroke-width="2.2"
        style="cursor:pointer;opacity:${active ? 1 : 0.25}"><title>${s.name}역 (${s.gu})</title></circle>`;
    }
    svgEl.innerHTML = svgHtml;
    svgEl.querySelectorAll('circle[data-stn]').forEach(el => {
      el.addEventListener('click', () => rideTo(el.getAttribute('data-stn')));
    });

    listEl.innerHTML = '';
    for (const s of filtered) {
      const row = document.createElement('div');
      row.className = 'sm-row';
      const badges = s.lines.map(l => {
        const c = SEOUL_METRO_LINES[l]?.color || '#64748b';
        return `<span style="display:inline-block;padding:1px 6px;border-radius:99px;background:${c};font-size:11px;font-weight:800;margin-right:4px;">${l === '신분당' ? '신분당' : l + '호선'}</span>`;
      }).join('');
      row.innerHTML = `
        <div>
          <div style="font-weight:800;font-size:14px;">${s.name}역 <span style="font-size:12px;color:#94a3b8;font-weight:600;">· ${s.gu}</span></div>
          <div style="margin-top:3px;">${badges}<span style="font-size:11px;color:#94a3b8;">심도 ${s.depth}m</span></div>
        </div>
        <div style="display:flex;gap:5px;">
          <button class="sm-btn sub" data-cut="${s.id}">투시</button>
          <button class="sm-btn" data-ride="${s.id}">탑승 이동</button>
        </div>
      `;
      row.querySelector('[data-cut]').onclick = () => { rideTo(s, true); };
      row.querySelector('[data-ride]').onclick = () => { rideTo(s, false); };
      listEl.appendChild(row);
    }
  }

  function toggleModal(force = null) {
    modalOpen = typeof force === 'boolean' ? force : !modalOpen;
    modalEl.style.display = modalOpen ? 'flex' : 'none';
    if (modalOpen) {
      document.exitPointerLock?.();
      buildLinePills();
      renderModalContent();
    }
    return modalOpen;
  }

  // 출구 반경 < 45m에서 [G] 입력 시 지하 승강장 투시 토글
  function interactAtEntrance(playerPos) {
    const near = getNearestStation(playerPos.x, playerPos.z, 45);
    if (!near) return false;
    toggleCutawayPlatform(near.station);
    return true;
  }

  function update(dt, playerPos, todId) {
    if ((heightTimer += dt) >= 0.45) {
      heightTimer = 0;
      refreshHeights();
    }

    if (todId) {
      totemMat.emissiveIntensity = todId === 'night' ? 0.95 : todId === 'sunset' ? 0.55 : 0.25;
    }

    if (playerPos) {
      let best = null, bestDistanceSquared = Infinity;
      for (let i = 0; i < stations.length; i++) {
        const s = stations[i];
        const dx = s.x - playerPos.x, dz = s.z - playerPos.z;
        const exitDx = s.exitX - playerPos.x, exitDz = s.exitZ - playerPos.z;
        const distanceSquared = Math.min(dx * dx + dz * dz, exitDx * exitDx + exitDz * exitDz);
        if (distanceSquared < bestDistanceSquared) { bestDistanceSquared = distanceSquared; best = s; }
      }
      nearestStation = best;
      nearestDist = Math.sqrt(bestDistanceSquared);

      if (best && bestDistanceSquared < 45 * 45 && !modalOpen) {
        // 역이 바뀔 때만 문자열 생성·DOM 쓰기 (45m 내 매 프레임 문자열 할당 제거)
        if (promptStation !== best) {
          promptStation = best;
          promptEl.textContent = `🚇 ${best.name}역 (${best.lines.map(l => l === '신분당' ? l : l + '호선').join('·')}) — [G] 지하 승강장 투시 · [U] 광역 노선도 환승`;
        }
        if (!promptShown) { promptShown = true; promptEl.style.display = 'block'; }
      } else if (promptShown) {
        promptShown = false;
        promptEl.style.display = 'none';
      }
    }

    if (cutawayOpen && activeStation) {
      // 전동차 진입 → 정차(승하차) → 출발 애니메이션 루프 (주기 11초)
      trainTimer = (trainTimer + dt) % 11.0;
      let tz = 0;
      if (trainTimer < 3.8) {
        const t = trainTimer / 3.8;
        const ease = 1 - (1 - t) * (1 - t);
        tz = -32 + ease * 32;
      } else if (trainTimer < 6.8) {
        tz = 0;
      } else {
        const t = (trainTimer - 6.8) / 4.2;
        tz = t * t * 34;
      }
      trainMesh.position.z = tz;
    }
  }

  function dispose() {
    scene.remove(root);
    canopyMesh.dispose();
    canopyGeo.dispose();
    canopyMat.dispose();
    totemMesh.dispose();
    totemGeo.dispose();
    totemMat.dispose();
    platformGeo.dispose();
    platformMat.dispose();
    trainGeo.dispose();
    trainMat.dispose();
    bannerGeo.dispose();
    bannerTex.dispose();
    bannerMat.dispose();
    promptEl.remove();
    modalEl.remove();
    styleEl.remove();
  }

  return {
    root,
    lines: SEOUL_METRO_LINES,
    stations,
    get modalOpen() { return modalOpen; },
    get cutawayOpen() { return cutawayOpen; },
    get activeStation() { return activeStation; },
    get nearestStation() { return nearestStation; },
    get nearestDist() { return nearestDist; },
    setOrigin: projectAllStations,
    refreshHeights,
    getNearestStation,
    interactAtEntrance,
    toggleCutawayPlatform,
    toggleModal,
    rideTo,
    update,
    dispose,
  };
}
