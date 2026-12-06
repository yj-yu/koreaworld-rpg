// 서울 25개 자치구 탐험 도감 · 아이오닉 택시 콜 · 한강 항공 촬영 · 한양도성 타임머신 퀘스트 (T25)
// 극한 최적화: 모든 활성 빛기둥·체크포인트 링 합산 단 2 Draw Calls (InstancedMesh) · 프레임당 할당 0 · univ.passport.v1 XP 동기화
import * as THREE from 'three';
import { SEOUL_DISTRICTS, SEOUL_HERO_LANDMARKS, SEOUL_ORIGIN } from './districts.js';

export const CODEX_STORAGE_KEY = 'seoulworld.codex.v1';
export const PASSPORT_STORAGE_KEY = 'univ.passport.v1';
export const WORLD_ID = 'seoulworld-rpg';

// 아이오닉5 택시 승객 콜 노선 (관악 근거리 콜 + 25개 구 횡단 콜)
export const TAXI_DISPATCH_ROUTES = [
  { id: 'tx-1', title: '관악 캠퍼스 출근 콜', fromName: '서울대입구역', fromLat: 37.4812, fromLon: 126.9527, toName: '신림역 사거리', toLat: 37.4842, toLon: 126.9297, limitSec: 150, fare: 6800, xp: 120 },
  { id: 'tx-2', title: '남부순환 환승 콜', fromName: '신림역', fromLat: 37.4842, fromLon: 126.9297, toName: '사당역 광장', toLat: 37.4766, toLon: 126.9817, limitSec: 180, fare: 9400, xp: 140 },
  { id: 'tx-3', title: '한강 횡단 여의도 비즈니스 콜', fromName: '사당역', fromLat: 37.4766, fromLon: 126.9817, toName: '여의도 금융가', toLat: 37.5216, toLon: 126.9242, limitSec: 240, fare: 14200, xp: 180 },
  { id: 'tx-4', title: '강남 테헤란로 심야 콜', fromName: '강남역', fromLat: 37.4979, fromLon: 127.0276, toName: '잠실 롯데월드타워', toLat: 37.5125, toLon: 127.1025, limitSec: 240, fare: 15600, xp: 190 },
  { id: 'tx-5', title: '도심 고궁 문화관광 콜', fromName: '서울역 광장', fromLat: 37.5547, fromLon: 126.9707, toName: '광화문 광장', toLat: 37.5716, toLon: 126.9766, limitSec: 160, fare: 7600, xp: 130 },
];

// 한강 · 랜드마크 항공 촬영 뷰포인트 미션
export const AERIAL_PHOTO_MISSIONS = [
  { id: 'air-1', title: '관악산 · 서울대 항공 파노라마', gu: '관악구', lat: 37.4635, lon: 126.9530, minAlt: 55, xp: 150, desc: '관악산 능선과 캠퍼스 전경이 한눈에 들어오는 상공 뷰포인트' },
  { id: 'air-2', title: '여의도 63빌딩 · 한강철교 상공', gu: '영등포구', lat: 37.5202, lon: 126.9398, minAlt: 80, xp: 160, desc: '한강 본류 물결과 여의도 스카이라인을 촬영하는 항공 포인트' },
  { id: 'air-3', title: '반포대교 · 세빛섬 수상 뷰', gu: '서초구', lat: 37.5128, lon: 126.9955, minAlt: 65, xp: 160, desc: '2층 잠수교와 반포 한강공원을 굽어보는 골든아워 명소' },
  { id: 'air-4', title: '남산서울타워 · 도심 스카이라인', gu: '용산구', lat: 37.5512, lon: 126.9882, minAlt: 60, xp: 170, desc: '남산 정상 상공에서 사대문 안과 한강을 아우르는 조망점' },
  { id: 'air-5', title: '잠실 롯데월드타워 초고층 뷰', gu: '송파구', lat: 37.5125, lon: 127.1025, minAlt: 110, xp: 200, desc: '대한민국 최고층 555m 랜드마크와 석촌호수 상공 촬영' },
];

// S-Map 특별 역사 퀘스트: 한양도성 · 육조거리 타임머신 (5단계 황금 빛기둥 투어)
export const HANYANG_TIMEMACHINE_STAGES = [
  {
    id: 'hy-1', step: 1, title: '숭례문 (남대문)', era: '1398 조선 태조 7년 · 국보', gu: '중구',
    lat: 37.5599, lon: 126.9753, xp: 100,
    story: '한양도성 정남쪽 정문(正門)으로 "예를 숭상한다"는 뜻을 담았습니다. 삼남 지방의 물자와 외국 사절이 도성으로 들어오던 첫 관문입니다.',
  },
  {
    id: 'hy-2', step: 2, title: '덕수궁 대한문 · 정동 근대길', era: '1897 대한제국 선포', gu: '중구',
    lat: 37.5658, lon: 126.9751, xp: 100,
    story: '고종 황제가 대한제국을 선포한 황궁 경운궁(덕수궁) 정문입니다. 석조전과 정동 외교단지가 어우러진 자주독립 근대사의 현장입니다.',
  },
  {
    id: 'hy-3', step: 3, title: '광화문 육조거리 (세종대로)', era: '1395 조선 국정 중심가', gu: '종로구',
    lat: 37.5725, lon: 126.9768, xp: 110,
    story: '경복궁 정문 앞 대로를 따라 의정부와 이·호·예·병·형·공 육조(六曹) 관아가 좌우로 늘어섰던 조선 왕조 행정의 심장부입니다.',
  },
  {
    id: 'hy-4', step: 4, title: '경복궁 광화문 · 근정전', era: '1395 조선 제1법궁', gu: '종로구',
    lat: 37.5759, lon: 126.9769, xp: 120,
    story: '북악산을 주산으로 삼아 창건된 조선 제일의 법궁입니다. 세종대왕의 한글 창제와 천문·과학 혁신이 꽃핀 역사 공간입니다.',
  },
  {
    id: 'hy-5', step: 5, title: '북악산 숙정문 · 한양도성 성곽', era: '1396 한양도성 백악구간', gu: '종로구',
    lat: 37.5956, lon: 126.9810, xp: 250,
    story: '내사산(백악·낙산·목멱·인왕) 능선 18.6km를 잇는 한양도성 북대문입니다. 600년 도성과 현대 서울 25개 자치구가 한눈에 펼쳐집니다!',
  },
];

const MAX_BEACONS = 4;
const _m4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _pos = new THREE.Vector3();
const _scale = new THREE.Vector3();
const _col = new THREE.Color();
const _yAxis = new THREE.Vector3(0, 1, 0);

function syncPassportXp(totalXp) {
  const cleanXp = Math.max(0, Math.floor(totalXp || 0));
  if (typeof window !== 'undefined' && window.Passport && typeof window.Passport.xp === 'function') {
    try { return window.Passport.xp(WORLD_ID, cleanXp); } catch {}
  }
  let p = null;
  try { p = JSON.parse(localStorage.getItem(PASSPORT_STORAGE_KEY) || 'null'); } catch {}
  if (!p || typeof p !== 'object') p = {};
  if (!p.id) p.id = Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  if (typeof p.name !== 'string') p.name = '';
  if (!p.color) p.color = '#3b82f6';
  if (!p.stamps || typeof p.stamps !== 'object') p.stamps = {};
  if (!p.xp || typeof p.xp !== 'object') p.xp = {};
  if (!p.since) p.since = Date.now();
  if (cleanXp > (p.xp[WORLD_ID] || 0)) p.xp[WORLD_ID] = cleanXp;
  try { localStorage.setItem(PASSPORT_STORAGE_KEY, JSON.stringify(p)); } catch {}
  const total = Object.values(p.xp).reduce((a, b) => a + (+b || 0), 0);
  return { ...p, total, level: 1 + Math.floor(Math.sqrt(total / 50)) };
}

function loadCodexState() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(CODEX_STORAGE_KEY) || 'null'); } catch {}
  if (!s || typeof s !== 'object') s = {};
  return {
    version: 1,
    xp: Number.isFinite(s.xp) ? s.xp : 0,
    districts: Array.isArray(s.districts) ? s.districts : [],
    landmarks: Array.isArray(s.landmarks) ? s.landmarks : [],
    photos: Array.isArray(s.photos) ? s.photos : [],
    taxiCompleted: Number.isFinite(s.taxiCompleted) ? s.taxiCompleted : 0,
    taxiEarnings: Number.isFinite(s.taxiEarnings) ? s.taxiEarnings : 0,
    taxiRouteIdx: Number.isFinite(s.taxiRouteIdx) ? s.taxiRouteIdx % TAXI_DISPATCH_ROUTES.length : 0,
    photoIdx: Number.isFinite(s.photoIdx) ? s.photoIdx % AERIAL_PHOTO_MISSIONS.length : 0,
    hanyangStep: Number.isFinite(s.hanyangStep) ? Math.min(HANYANG_TIMEMACHINE_STAGES.length, Math.max(0, s.hanyangStep)) : 0,
    titles: Array.isArray(s.titles) ? s.titles : [],
  };
}

export function createRpgQuests({
  scene,
  origin = SEOUL_ORIGIN,
  heightAt,
  onTeleport,
  onToast,
}) {
  let curOrigin = origin || SEOUL_ORIGIN;
  const codex = loadCodexState();
  const discoveredGuSet = new Set(codex.districts);
  const discoveredLmSet = new Set(codex.landmarks);
  const completedPhotoSet = new Set(codex.photos);

  let passportSummary = syncPassportXp(codex.xp);

  function saveCodex() {
    codex.districts = Array.from(discoveredGuSet);
    codex.landmarks = Array.from(discoveredLmSet);
    codex.photos = Array.from(completedPhotoSet);
    try { localStorage.setItem(CODEX_STORAGE_KEY, JSON.stringify(codex)); } catch {}
    passportSummary = syncPassportXp(codex.xp);
  }

  function awardXp(amount, reasonToast = '') {
    if (!Number.isFinite(amount) || amount <= 0) return;
    codex.xp += Math.round(amount);
    saveCodex();
    if (reasonToast) onToast?.(reasonToast);
    renderPanelIfNeeded(true);
  }

  // 좌표 변환 도우미 (할당 0)
  const toX = lon => (lon - curOrigin.lon) * curOrigin.kx;
  const toZ = lat => -(lat - curOrigin.lat) * curOrigin.kz;
  const toLat = z => curOrigin.lat - z / curOrigin.kz;
  const toLon = x => curOrigin.lon + x / curOrigin.kx;

  // 랜드마크 월드 좌표 캐시
  const landmarkTargets = SEOUL_HERO_LANDMARKS.map(lm => ({
    ...lm,
    x: toX(lm.lon),
    z: toZ(lm.lat),
  }));

  function reprojectTargets(newOrigin = curOrigin) {
    curOrigin = newOrigin || SEOUL_ORIGIN;
    for (const lm of landmarkTargets) {
      lm.x = toX(lm.lon);
      lm.z = toZ(lm.lat);
    }
    syncQuestCoordinates();
  }

  // ── 3D 퀘스트 빛기둥 & 타겟 링 (합산 단 2 Draw Calls!) ──────
  const root = new THREE.Group();
  root.name = 'seoul-rpg-beacons';
  scene.add(root);

  const pillarGeo = new THREE.CylinderGeometry(1.35, 2.2, 1, 14, 1, true);
  pillarGeo.translate(0, 0.5, 0);
  const pillarMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.34,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const pillarMesh = new THREE.InstancedMesh(pillarGeo, pillarMat, MAX_BEACONS);
  pillarMesh.frustumCulled = false;
  pillarMesh.castShadow = false;
  pillarMesh.renderOrder = 5;

  const ringGeo = new THREE.TorusGeometry(4.2, 0.28, 8, 28);
  ringGeo.rotateX(Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.86,
    depthWrite: false,
  });
  const ringMesh = new THREE.InstancedMesh(ringGeo, ringMat, MAX_BEACONS);
  ringMesh.frustumCulled = false;
  ringMesh.castShadow = false;
  ringMesh.renderOrder = 5;

  root.add(pillarMesh, ringMesh);

  function setBeaconSlot(slot, active, x, y, z, pillarH, ringScale, hexColor, rotY) {
    if (!active) {
      _pos.set(0, -9999, 0);
      _quat.identity();
      _scale.set(0, 0, 0);
      _m4.compose(_pos, _quat, _scale);
      pillarMesh.setMatrixAt(slot, _m4);
      ringMesh.setMatrixAt(slot, _m4);
      return;
    }
    _col.setHex(hexColor, THREE.SRGBColorSpace);
    pillarMesh.setColorAt(slot, _col);
    ringMesh.setColorAt(slot, _col);

    _quat.setFromAxisAngle(_yAxis, rotY);
    _pos.set(x, y, z);
    _scale.set(1, pillarH, 1);
    _m4.compose(_pos, _quat, _scale);
    pillarMesh.setMatrixAt(slot, _m4);

    _pos.set(x, y + 0.6, z);
    _scale.set(ringScale, ringScale, ringScale);
    _m4.compose(_pos, _quat, _scale);
    ringMesh.setMatrixAt(slot, _m4);
  }

  // ── 진행 중인 퀘스트 런타임 상태 ───────────────────────────
  const taxiJob = {
    active: true,
    phase: 'pickup', // 'pickup' | 'dropoff'
    timerSec: 150,
    x: 0, z: 0, y: 0,
  };
  const photoJob = {
    x: 0, z: 0, y: 0, targetY: 60,
  };
  const hanyangJob = {
    x: 0, z: 0, y: 0,
    lastStory: HANYANG_TIMEMACHINE_STAGES[0].story,
    lastTitle: HANYANG_TIMEMACHINE_STAGES[0].title,
  };

  function syncQuestCoordinates() {
    const route = TAXI_DISPATCH_ROUTES[codex.taxiRouteIdx % TAXI_DISPATCH_ROUTES.length];
    const tLat = taxiJob.phase === 'pickup' ? route.fromLat : route.toLat;
    const tLon = taxiJob.phase === 'pickup' ? route.fromLon : route.toLon;
    taxiJob.x = toX(tLon);
    taxiJob.z = toZ(tLat);
    taxiJob.y = heightAt ? heightAt(taxiJob.x, taxiJob.z) : 0;

    const pm = AERIAL_PHOTO_MISSIONS[codex.photoIdx % AERIAL_PHOTO_MISSIONS.length];
    photoJob.x = toX(pm.lon);
    photoJob.z = toZ(pm.lat);
    photoJob.y = heightAt ? heightAt(photoJob.x, photoJob.z) : 0;
    photoJob.targetY = photoJob.y + pm.minAlt;

    const hsIdx = Math.min(codex.hanyangStep, HANYANG_TIMEMACHINE_STAGES.length - 1);
    const hs = HANYANG_TIMEMACHINE_STAGES[hsIdx];
    hanyangJob.x = toX(hs.lon);
    hanyangJob.z = toZ(hs.lat);
    hanyangJob.y = heightAt ? heightAt(hanyangJob.x, hanyangJob.z) : 0;
    hanyangJob.lastTitle = hs.title;
    hanyangJob.lastStory = hs.story;
  }

  syncQuestCoordinates();

  let currentDistrict = null;
  let panelOpen = true;
  let activeTab = 'quests'; // 'quests' | 'codex'
  let checkTimer = 0;
  let animTime = 0;
  let uiDirty = true;
  let lastUiPaint = 0;
  let lastPlayerPos = { x: 0, y: 0, z: 0 };
  let lastVehicleKind = 'walk';

  function detectDistrict(lat, lon) {
    if (lat < 37.415 || lat > 37.715 || lon < 126.750 || lon > 127.200) return null;
    let best = null, bestD2 = Infinity;
    for (let i = 0; i < SEOUL_DISTRICTS.length; i++) {
      const d = SEOUL_DISTRICTS[i];
      const b = d.bbox;
      if (lat < b[0] || lon < b[1] || lat > b[2] || lon > b[3]) continue;
      const dy = (lat - d.lat) * 110950;
      const dx = (lon - d.lon) * 88300;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestD2) { bestD2 = d2; best = d; }
    }
    if (best) return best;
    // 경계 틈새 보정 (최근접 자치구 중심 6km 이내)
    for (let i = 0; i < SEOUL_DISTRICTS.length; i++) {
      const d = SEOUL_DISTRICTS[i];
      const dy = (lat - d.lat) * 110950;
      const dx = (lon - d.lon) * 88300;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestD2 && d2 < 36000000) { bestD2 = d2; best = d; }
    }
    return best;
  }

  function unlockDistrict(guObj) {
    if (!guObj || discoveredGuSet.has(guObj.name)) return false;
    discoveredGuSet.add(guObj.name);
    awardXp(50, `🏅 [서울 25구 도감] ${guObj.name} 발견! (+50 XP · ${discoveredGuSet.size}/25구)`);
    if (discoveredGuSet.size === 25 && !codex.titles.includes('서울 25구 마스터')) {
      codex.titles.push('서울 25구 마스터');
      awardXp(500, '👑 [업적 달성] 서울 25개 자치구 전역 정복! (+500 XP)');
    }
    return true;
  }

  function startTaxiJob(routeIdx = null) {
    if (typeof routeIdx === 'number') {
      codex.taxiRouteIdx = ((routeIdx % TAXI_DISPATCH_ROUTES.length) + TAXI_DISPATCH_ROUTES.length) % TAXI_DISPATCH_ROUTES.length;
    }
    const route = TAXI_DISPATCH_ROUTES[codex.taxiRouteIdx];
    taxiJob.active = true;
    taxiJob.phase = 'pickup';
    taxiJob.timerSec = route.limitSec;
    syncQuestCoordinates();
    saveCodex();
    uiDirty = true;
    onToast?.(`🚕 [아이오닉 택시 콜] ${route.fromName} 승객 호출 접수!`);
    return route;
  }

  function tryCaptureAerialPhoto(playerPos = lastPlayerPos) {
    const pm = AERIAL_PHOTO_MISSIONS[codex.photoIdx % AERIAL_PHOTO_MISSIONS.length];
    const horizDist = Math.hypot(playerPos.x - photoJob.x, playerPos.z - photoJob.z);
    const reqY = photoJob.y + pm.minAlt * 0.55;
    if (horizDist > 230) {
      onToast?.(`📸 촬영 지점까지 ${Math.round(horizDist)}m 남았어요 (${pm.title})`);
      return false;
    }
    if (playerPos.y < reqY) {
      onToast?.(`📸 고도를 조금 더 높여주세요! (목표 해발 ${Math.round(photoJob.targetY)}m)`);
      return false;
    }
    triggerShutterFlash();
    completedPhotoSet.add(pm.id);
    codex.photoIdx = (codex.photoIdx + 1) % AERIAL_PHOTO_MISSIONS.length;
    syncQuestCoordinates();
    awardXp(pm.xp, `📸 항공 촬영 성공! [${pm.title}] (+${pm.xp} XP)`);
    return true;
  }

  function advanceHanyangStage() {
    if (codex.hanyangStep >= HANYANG_TIMEMACHINE_STAGES.length) return false;
    const stage = HANYANG_TIMEMACHINE_STAGES[codex.hanyangStep];
    hanyangJob.lastTitle = stage.title;
    hanyangJob.lastStory = stage.story;
    codex.hanyangStep++;
    let bonus = stage.xp;
    let msg = `📜 [타임머신 ${stage.step}/5] ${stage.title} (${stage.era}) 해금! (+${stage.xp} XP)`;
    if (codex.hanyangStep >= HANYANG_TIMEMACHINE_STAGES.length) {
      if (!codex.titles.includes('한양도성 시간여행자')) {
        codex.titles.push('한양도성 시간여행자');
        bonus += 250;
      }
      msg = `👑 [한양도성 · 육조거리 타임머신 완주!] 600년 시간여행자 칭호 획득 (+${bonus} XP)`;
    }
    syncQuestCoordinates();
    awardXp(bonus, msg);
    return true;
  }

  function resetHanyangTour() {
    codex.hanyangStep = 0;
    syncQuestCoordinates();
    saveCodex();
    uiDirty = true;
    onToast?.('📜 한양도성 · 육조거리 타임머신 투어를 숭례문부터 다시 시작합니다.');
  }

  // ── 접이식 한국어 퀘스트 트래커 & 25구 도감 패널 (`J` 키) ───
  const styleEl = document.createElement('style');
  styleEl.textContent = `
    #seoul-quest-panel {
      position: fixed; top: 58px; left: 50%; transform: translateX(-50%);
      width: min(410px, 92vw); z-index: 6; color: #f8fafc;
      background: rgba(12, 17, 29, 0.84); backdrop-filter: blur(12px);
      border: 1px solid rgba(251, 191, 36, 0.32); border-radius: 14px;
      box-shadow: 0 10px 32px rgba(0,0,0,0.48); overflow: hidden; font-size: 12.5px;
    }
    #seoul-quest-panel.collapsed {
      width: auto; min-width: 240px;
    }
    #seoul-quest-panel.collapsed .sq-body { display: none; }
    .sq-head {
      padding: 8px 13px; display: flex; align-items: center; justify-content: space-between;
      gap: 10px; cursor: pointer; background: rgba(15, 23, 42, 0.75);
    }
    .sq-badge {
      padding: 2px 8px; border-radius: 99px; background: linear-gradient(90deg,#f59e0b,#d97706);
      color: #0f172a; font-weight: 900; font-size: 11px;
    }
    .sq-tabs { display: flex; border-bottom: 1px solid rgba(148,163,184,0.16); }
    .sq-tab {
      all: unset; flex: 1; text-align: center; padding: 7px 0; cursor: pointer;
      font-weight: 800; font-size: 12px; color: #94a3b8; background: rgba(9,13,22,0.5);
    }
    .sq-tab.on { color: #fbbf24; background: rgba(30,41,59,0.75); box-shadow: inset 0 -2px 0 #fbbf24; }
    .sq-content { padding: 10px 12px; max-height: 52vh; overflow-y: auto; display: flex; flex-direction: column; gap: 8px; }
    .sq-card {
      padding: 9px 11px; border-radius: 10px; background: rgba(30, 41, 59, 0.62);
      border: 1px solid rgba(148, 163, 184, 0.16); line-height: 1.45;
    }
    .sq-card.gold { border-color: rgba(251, 191, 36, 0.48); background: rgba(45, 35, 18, 0.58); }
    .sq-btn {
      all: unset; cursor: pointer; padding: 3px 9px; border-radius: 6px;
      background: rgba(59, 130, 246, 0.85); color: #fff; font-size: 11px; font-weight: 700;
    }
    .sq-btn.gold { background: rgba(217, 119, 6, 0.9); }
    .sq-btn:hover { filter: brightness(1.12); }
    .sq-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 5px; }
    .sq-gu {
      padding: 5px 3px; text-align: center; border-radius: 7px; font-size: 11px; font-weight: 700;
      background: rgba(15,23,42,0.7); color: #64748b; border: 1px solid rgba(148,163,184,0.12); cursor: pointer;
    }
    .sq-gu.done { background: rgba(16, 185, 129, 0.22); color: #ecfdf5; border-color: rgba(52, 211, 153, 0.55); }
    #seoul-shutter-flash {
      position: fixed; inset: 0; background: #fff; opacity: 0; pointer-events: none; z-index: 15; transition: opacity .35s;
    }
  `;
  document.head.appendChild(styleEl);

  const flashEl = document.createElement('div');
  flashEl.id = 'seoul-shutter-flash';
  document.body.appendChild(flashEl);

  function triggerShutterFlash() {
    flashEl.style.opacity = '0.85';
    setTimeout(() => { flashEl.style.opacity = '0'; }, 90);
  }

  const panelEl = document.createElement('div');
  panelEl.id = 'seoul-quest-panel';
  panelEl.className = 'collapsed'; // 기본은 깔끔한 컴팩트 바, [J] 또는 클릭으로 펼침
  panelOpen = false;
  panelEl.innerHTML = `
    <div class="sq-head" id="sq-head">
      <div style="display:flex;align-items:center;gap:7px;">
        <span class="sq-badge" id="sq-lv">Lv.1</span>
        <span style="font-weight:800;" id="sq-summary">📜 서울 퀘스트 · 도감 0/25구</span>
      </div>
      <span style="font-size:11px;color:#cbd5e1;" id="sq-toggle-hint">[J] 펼치기 ▾</span>
    </div>
    <div class="sq-body">
      <div class="sq-tabs">
        <button class="sq-tab on" id="sq-tab-q">🎯 활성 퀘스트 (3)</button>
        <button class="sq-tab" id="sq-tab-c">🏅 서울 25구 도감</button>
      </div>
      <div class="sq-content" id="sq-content"></div>
    </div>
  `;
  document.body.appendChild(panelEl);

  panelEl.querySelector('#sq-head').onclick = () => togglePanel();
  panelEl.querySelector('#sq-tab-q').onclick = e => {
    e.stopPropagation();
    activeTab = 'quests';
    panelEl.querySelector('#sq-tab-q').classList.add('on');
    panelEl.querySelector('#sq-tab-c').classList.remove('on');
    renderPanelIfNeeded(true);
  };
  panelEl.querySelector('#sq-tab-c').onclick = e => {
    e.stopPropagation();
    activeTab = 'codex';
    panelEl.querySelector('#sq-tab-c').classList.add('on');
    panelEl.querySelector('#sq-tab-q').classList.remove('on');
    renderPanelIfNeeded(true);
  };

  function togglePanel(force = null) {
    panelOpen = typeof force === 'boolean' ? force : !panelOpen;
    panelEl.classList.toggle('collapsed', !panelOpen);
    panelEl.querySelector('#sq-toggle-hint').textContent = panelOpen ? '[J] 접기 ▴' : '[J] 펼치기 ▾';
    if (panelOpen) renderPanelIfNeeded(true);
    return panelOpen;
  }

  function fmtDist(x, z) {
    const d = Math.hypot(x - lastPlayerPos.x, z - lastPlayerPos.z);
    return d < 1000 ? `${Math.round(d)}m` : `${(d / 1000).toFixed(1)}km`;
  }

  function renderPanelIfNeeded(force = false) {
    const now = performance.now();
    if (!force && !uiDirty && now - lastUiPaint < 600) return;
    uiDirty = false;
    lastUiPaint = now;

    const lvEl = panelEl.querySelector('#sq-lv');
    const sumEl = panelEl.querySelector('#sq-summary');
    if (lvEl) lvEl.textContent = `Lv.${passportSummary.level || 1} · ${codex.xp}XP`;
    if (sumEl) sumEl.textContent = `서울 도감 ${discoveredGuSet.size}/25구 · 타임머신 ${codex.hanyangStep}/5`;

    if (!panelOpen) return;
    const box = panelEl.querySelector('#sq-content');
    if (!box) return;

    if (activeTab === 'codex') {
      const pct = Math.round((discoveredGuSet.size / 25) * 100);
      const guCells = SEOUL_DISTRICTS.map(d => {
        const done = discoveredGuSet.has(d.name);
        return `<div class="sq-gu${done ? ' done' : ''}" data-gu="${d.name}" title="${d.name} 클릭 시 대표 지점 이동">${done ? '✓ ' : ''}${d.name}</div>`;
      }).join('');
      const lmBadges = landmarkTargets.map(lm => {
        const done = discoveredLmSet.has(lm.id);
        return `<span style="display:inline-block;margin:2px;padding:2px 7px;border-radius:99px;font-size:11px;background:${done ? 'rgba(251,191,36,0.25)' : 'rgba(30,41,59,0.7)'};color:${done ? '#fde68a' : '#64748b'};">${done ? '★ ' : '☆ '}${lm.name}</span>`;
      }).join('');
      box.innerHTML = `
        <div class="sq-card">
          <div style="display:flex;justify-content:space-between;font-weight:800;margin-bottom:5px;">
            <span>🗺️ 서울 25개 자치구 탐험 진행률</span><span>${discoveredGuSet.size} / 25 (${pct}%)</span>
          </div>
          <div style="height:6px;border-radius:3px;background:rgba(255,255,255,0.12);overflow:hidden;margin-bottom:8px;">
            <div style="height:100%;width:${pct}%;background:#34d399;"></div>
          </div>
          <div class="sq-grid">${guCells}</div>
          <div style="font-size:11px;color:#94a3b8;margin-top:6px;">자치구 배지를 누르면 해당 구 중심지로 즉시 이동해 탐험할 수 있어요.</div>
        </div>
        <div class="sq-card">
          <div style="font-weight:800;margin-bottom:4px;">🏛️ 서울 히어로 랜드마크 스탬프 (${discoveredLmSet.size}/${landmarkTargets.length})</div>
          <div>${lmBadges}</div>
        </div>
      `;
      box.querySelectorAll('[data-gu]').forEach(el => {
        el.onclick = () => {
          const d = SEOUL_DISTRICTS.find(g => g.name === el.getAttribute('data-gu'));
          if (d) {
            onTeleport?.(toX(d.lon), toZ(d.lat), d);
            onToast?.(`📍 ${d.name} 대표 지점으로 이동했어요`);
          }
        };
      });
      return;
    }

    // Quests 탭
    const route = TAXI_DISPATCH_ROUTES[codex.taxiRouteIdx % TAXI_DISPATCH_ROUTES.length];
    const pm = AERIAL_PHOTO_MISSIONS[codex.photoIdx % AERIAL_PHOTO_MISSIONS.length];
    const hyDone = codex.hanyangStep >= HANYANG_TIMEMACHINE_STAGES.length;
    const hyStage = HANYANG_TIMEMACHINE_STAGES[Math.min(codex.hanyangStep, HANYANG_TIMEMACHINE_STAGES.length - 1)];

    box.innerHTML = `
      <div class="sq-card gold">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <b style="color:#fde68a;">📜 한양도성 · 육조거리 타임머신 (${codex.hanyangStep}/5)</b>
          <button class="sq-btn gold" id="sq-go-hy">${hyDone ? '다시 투어' : '현장 이동'}</button>
        </div>
        <div style="margin-top:4px;font-weight:700;">
          ${hyDone ? '👑 전 구간 완주 완료 (600년 시간여행자)' : `다음 황금 빛기둥: ${hyStage.title} · ${fmtDist(hanyangJob.x, hanyangJob.z)}`}
        </div>
        <div style="margin-top:4px;font-size:11.5px;color:#fef3c7;opacity:0.92;">${hyStage.story}</div>
      </div>

      <div class="sq-card">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <b style="color:#5eead4;">🚕 아이오닉 택시 승객 콜 (완료 ${codex.taxiCompleted}건)</b>
          <div style="display:flex;gap:4px;">
            <button class="sq-btn" id="sq-go-taxi">콜 이동</button>
            <button class="sq-btn" id="sq-next-taxi">다음 콜</button>
          </div>
        </div>
        <div style="margin-top:4px;">
          <b>${route.title}</b> · ${taxiJob.phase === 'pickup' ? `승객 탑승지 [${route.fromName}]` : `목적지 [${route.toName}]`} (${fmtDist(taxiJob.x, taxiJob.z)})
        </div>
        <div style="font-size:11.5px;color:#94a3b8;margin-top:2px;">
          예상 운임 ${route.fare.toLocaleString()}원 · 보상 +${route.xp}XP ${taxiJob.phase === 'dropoff' ? `· ⏱ 남은 시간 ${Math.ceil(taxiJob.timerSec)}초` : ''}
        </div>
      </div>

      <div class="sq-card">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <b style="color:#93c5fd;">📸 한강·랜드마크 항공 촬영 (${completedPhotoSet.size}/${AERIAL_PHOTO_MISSIONS.length})</b>
          <div style="display:flex;gap:4px;">
            <button class="sq-btn" id="sq-go-photo">뷰 이동</button>
            <button class="sq-btn gold" id="sq-snap-photo">촬영 [P]</button>
          </div>
        </div>
        <div style="margin-top:4px;"><b>${pm.title}</b> (${pm.gu}) · 거리 ${fmtDist(photoJob.x, photoJob.z)}</div>
        <div style="font-size:11.5px;color:#94a3b8;margin-top:2px;">권장 고도 지면 +${pm.minAlt}m 상공에서 도착 또는 [P] 촬영 (+${pm.xp}XP)</div>
      </div>
    `;

    box.querySelector('#sq-go-hy').onclick = () => {
      if (hyDone) resetHanyangTour();
      else {
        onTeleport?.(hanyangJob.x + 12, hanyangJob.z + 12, hyStage);
        onToast?.(`📜 타임머신 현장 [${hyStage.title}] 인근으로 이동했어요`);
      }
    };
    box.querySelector('#sq-go-taxi').onclick = () => {
      onTeleport?.(taxiJob.x + 10, taxiJob.z + 10);
      onToast?.('🚕 택시 콜 지점 인근으로 이동했어요');
    };
    box.querySelector('#sq-next-taxi').onclick = () => {
      startTaxiJob((codex.taxiRouteIdx + 1) % TAXI_DISPATCH_ROUTES.length);
      renderPanelIfNeeded(true);
    };
    box.querySelector('#sq-go-photo').onclick = () => {
      onTeleport?.(photoJob.x, photoJob.z, { flyAlt: pm.minAlt + 15 });
      onToast?.(`🛩️ 항공 촬영 포인트 [${pm.title}] 인근으로 이동했어요`);
    };
    box.querySelector('#sq-snap-photo').onclick = () => {
      tryCaptureAerialPhoto(lastPlayerPos);
    };
  }

  function update(dt, playerPos, vehicleKind = 'walk') {
    animTime += dt;
    if (playerPos) {
      lastPlayerPos.x = playerPos.x;
      lastPlayerPos.y = playerPos.y;
      lastPlayerPos.z = playerPos.z;
    }
    lastVehicleKind = vehicleKind || 'walk';

    // 택시 승객 탑승 중 제한시간 카운트다운
    if (taxiJob.active && taxiJob.phase === 'dropoff') {
      taxiJob.timerSec -= dt;
      if (taxiJob.timerSec <= 0) {
        taxiJob.phase = 'pickup';
        const route = TAXI_DISPATCH_ROUTES[codex.taxiRouteIdx % TAXI_DISPATCH_ROUTES.length];
        taxiJob.timerSec = route.limitSec;
        syncQuestCoordinates();
        onToast?.('⏱️ 택시 콜 제한시간이 초과되어 승객 호출이 재배정되었어요');
        uiDirty = true;
      }
    }

    // 0.3s 주기로 25구 도감 · 랜드마크 · 퀘스트 체크포인트 도달 판정 (Zero GC)
    if ((checkTimer += dt) >= 0.30 && playerPos) {
      checkTimer = 0;

      // 지형 정밀화 시 비콘 Y 갱신
      if (heightAt) {
        taxiJob.y = heightAt(taxiJob.x, taxiJob.z);
        photoJob.y = heightAt(photoJob.x, photoJob.z);
        const pm = AERIAL_PHOTO_MISSIONS[codex.photoIdx % AERIAL_PHOTO_MISSIONS.length];
        photoJob.targetY = photoJob.y + pm.minAlt;
        hanyangJob.y = heightAt(hanyangJob.x, hanyangJob.z);
      }

      // 1) 서울 25구 탐험 도감 자동 해금
      const lat = toLat(playerPos.z);
      const lon = toLon(playerPos.x);
      const gu = detectDistrict(lat, lon);
      if (gu && gu !== currentDistrict) {
        currentDistrict = gu;
        unlockDistrict(gu);
      }

      // 2) 서울 히어로 랜드마크 인접 스탬프 (< 210m)
      for (let i = 0; i < landmarkTargets.length; i++) {
        const lm = landmarkTargets[i];
        if (discoveredLmSet.has(lm.id)) continue;
        if (Math.hypot(playerPos.x - lm.x, playerPos.z - lm.z) < 210) {
          discoveredLmSet.add(lm.id);
          awardXp(40, `🏛️ [랜드마크 발견] ${lm.name} (${lm.gu}) (+40 XP)`);
          break;
        }
      }

      // 3) 아이오닉 택시 승객 콜 체크포인트
      const taxiDist = Math.hypot(playerPos.x - taxiJob.x, playerPos.z - taxiJob.z);
      if (taxiJob.active && taxiDist < 28) {
        const route = TAXI_DISPATCH_ROUTES[codex.taxiRouteIdx % TAXI_DISPATCH_ROUTES.length];
        if (taxiJob.phase === 'pickup') {
          taxiJob.phase = 'dropoff';
          taxiJob.timerSec = route.limitSec;
          syncQuestCoordinates();
          uiDirty = true;
          onToast?.(`🚕 승객 탑승 완료! 목적지 [${route.toName}]까지 안전 운행하세요`);
        } else {
          const isTaxi = lastVehicleKind === 'taxi';
          const earnedXp = route.xp + (isTaxi ? 30 : 0);
          codex.taxiCompleted++;
          codex.taxiEarnings += route.fare;
          codex.taxiRouteIdx = (codex.taxiRouteIdx + 1) % TAXI_DISPATCH_ROUTES.length;
          taxiJob.phase = 'pickup';
          taxiJob.timerSec = TAXI_DISPATCH_ROUTES[codex.taxiRouteIdx].limitSec;
          syncQuestCoordinates();
          awardXp(earnedXp, `🚕 목적지 도착! 운임 ${route.fare.toLocaleString()}원 · +${earnedXp} XP${isTaxi ? ' (아이오닉 택시 보너스!)' : ''}`);
        }
      }

      // 4) 항공 촬영 뷰포인트 자동 도달 촬영 (수평 < 55m & 목표 고도 충족 시 자동 셔터)
      const pm = AERIAL_PHOTO_MISSIONS[codex.photoIdx % AERIAL_PHOTO_MISSIONS.length];
      const airDist = Math.hypot(playerPos.x - photoJob.x, playerPos.z - photoJob.z);
      if (airDist < 55 && playerPos.y >= photoJob.y + pm.minAlt * 0.7) {
        tryCaptureAerialPhoto(playerPos);
      }

      // 5) 한양도성 · 육조거리 타임머신 황금 빛기둥 도달 (< 40m)
      if (codex.hanyangStep < HANYANG_TIMEMACHINE_STAGES.length) {
        const hyDist = Math.hypot(playerPos.x - hanyangJob.x, playerPos.z - hanyangJob.z);
        if (hyDist < 40) {
          advanceHanyangStage();
        }
      }

      renderPanelIfNeeded(false);
    }

    // 비콘 3개 애니메이션 인플레이스 행렬 갱신 (단 2 Draw Calls)
    const pulse = 1 + Math.sin(animTime * 3.2) * 0.14;
    // Slot 0: 택시 콜 (민트 픽업 / 코랄 목적지)
    setBeaconSlot(
      0,
      taxiJob.active,
      taxiJob.x,
      taxiJob.y,
      taxiJob.z,
      55,
      pulse,
      taxiJob.phase === 'pickup' ? 0x2dd4bf : 0xf97316,
      animTime * 1.4
    );
    // Slot 1: 항공 촬영 상공 링
    setBeaconSlot(
      1,
      true,
      photoJob.x,
      photoJob.targetY,
      photoJob.z,
      36,
      1.8 * pulse,
      0x38bdf8,
      -animTime * 1.1
    );
    // Slot 2: 한양도성 · 육조거리 타임머신 황금 빛기둥
    setBeaconSlot(
      2,
      codex.hanyangStep < HANYANG_TIMEMACHINE_STAGES.length,
      hanyangJob.x,
      hanyangJob.y,
      hanyangJob.z,
      130,
      1.35 * pulse,
      0xfbbf24,
      animTime * 0.9
    );
    // Slot 3: 미사용 예비 슬롯 숨김
    setBeaconSlot(3, false, 0, 0, 0, 0, 0, 0, 0);

    pillarMesh.instanceMatrix.needsUpdate = true;
    ringMesh.instanceMatrix.needsUpdate = true;
    if (pillarMesh.instanceColor) pillarMesh.instanceColor.needsUpdate = true;
    if (ringMesh.instanceColor) ringMesh.instanceColor.needsUpdate = true;
  }

  renderPanelIfNeeded(true);

  function dispose() {
    scene.remove(root);
    pillarMesh.dispose();
    pillarGeo.dispose();
    pillarMat.dispose();
    ringMesh.dispose();
    ringGeo.dispose();
    ringMat.dispose();
    panelEl.remove();
    flashEl.remove();
    styleEl.remove();
  }

  return {
    root,
    get codex() { return codex; },
    get passport() { return passportSummary; },
    get currentDistrict() { return currentDistrict; },
    get discoveredDistrictCount() { return discoveredGuSet.size; },
    get panelOpen() { return panelOpen; },
    get taxiJob() { return taxiJob; },
    get photoJob() { return photoJob; },
    get hanyangJob() { return hanyangJob; },
    setOrigin: reprojectTargets,
    detectDistrict,
    unlockDistrict,
    startTaxiJob,
    tryCaptureAerialPhoto,
    advanceHanyangStage,
    resetHanyangTour,
    togglePanel,
    update,
    dispose,
  };
}
