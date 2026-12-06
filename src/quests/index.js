// T25 RPG 핵심 루프: 25개 구 탐험 도감 · 택시/배달/버스 직업 퀘스트 · 사진 미션 · S-Map 한양도성/육조거리 타임머신
// Zero-Hitch 준수: 동적 지연 청크, 유휴 시 0 Draw Calls / 활성 시 <= 2 Draw Calls, 프레임당 GC 0건, GPU 무누수
import * as THREE from '../three-ns.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SEOUL_DISTRICTS, SEOUL_HERO_LANDMARKS, detectSeoulDistrict } from '../districts.js';

const STORAGE_KEY = 'seoulworld.quests.v1';

const ZONE_GU_CODE = {
  snu: '11620',       // 관악구
  seoultech: '11350', // 노원구
  uos: '11230',       // 동대문구
  knsu: '11710',      // 송파구
};

const PHOTO_SPOTS = [
  { id: 'snu-sha', name: "서울대학교 정문 ('샤')", gu: '관악구', lat: 37.4662, lon: 126.9482, tip: '관악캠퍼스의 상징 정문' },
  { id: 'snu-stn', name: '서울대입구역 사거리', gu: '관악구', lat: 37.4812, lon: 126.9527, tip: '관악로 중앙버스차로·상권' },
  { id: 'gwanak-peak', name: '관악산 연주대 정상', gu: '관악구', lat: 37.4450, lon: 126.9640, tip: '해발 629m 서울 남부 조망' },
  { id: 'seoultech-gate', name: '서울과학기술대학교 정문', gu: '노원구', lat: 37.6302, lon: 127.0769, tip: '공릉동 캠퍼스·붕어방 산책로' },
  { id: 'knsu-tower', name: '한국체육대학교 88기념탑', gu: '송파구', lat: 37.5198, lon: 127.1308, tip: '올림픽공원 인접 체육 요람' },
  { id: 'namsan', name: '남산서울타워', gu: '용산구', lat: 37.5512, lon: 126.9882, tip: '서울 중심부 스카이라인' },
  { id: 'gwanghwamun', name: '광화문 · 경복궁', gu: '종로구', lat: 37.5759, lon: 126.9769, tip: '조선 정궁과 육조거리의 중심' },
  { id: 'lotte-tower', name: '잠실 롯데월드타워', gu: '송파구', lat: 37.5125, lon: 127.1025, tip: '555m 한강 동부 초고층' },
];

const HANYANG_GATES = [
  { id: 'sungnyemun', landmarkId: 'sungnyemun', name: '숭례문 (남대문 · 1398)', gu: '중구', lat: 37.5599, lon: 126.9753, desc: '한양도성 정남문 · 국보 제1호 홍예문과 우진각 2층 누각' },
  { id: 'yukjo', landmarkId: 'gwanghwamun', name: '광화문 · 육조거리 (세종대로)', gu: '종로구', lat: 37.5759, lon: 126.9769, desc: '의정부와 이·호·예·병·형·공 육조 관아가 늘어서던 조선 행정의 심장' },
  { id: 'heunginjimun', landmarkId: 'heunginjimun', name: '흥인지문 (동대문 · 1398)', gu: '종로구', lat: 37.5712, lon: 127.0095, desc: '도성 동쪽 방어를 위해 반원형 옹성을 두른 한양도성 동대문' },
  { id: 'donuimun', name: '돈의문 터 (서대문 · 1422)', gu: '종로구', lat: 37.5681, lon: 126.9690, desc: '1915년 철거 후 디지털 AR 홀로그램으로 기억되는 서쪽 관문' },
  { id: 'sukjeongmun', name: '숙정문 (북대문 · 북악산)', gu: '종로구', lat: 37.5957, lon: 126.9810, desc: '백악산 능선 위 한양도성 북쪽 주문과 성곽길 전망' },
];

function colorBox(w, h, d, x, y, z, hex) {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(x, y, z);
  const ng = g.index ? g.toNonIndexed() : g;
  if (g.index) g.dispose();
  const c = new THREE.Color(hex);
  const n = ng.attributes.position.count;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  ng.setAttribute('color', new THREE.BufferAttribute(col, 3));
  ng.deleteAttribute('uv');
  return ng;
}

function buildBeaconMesh() {
  const parts = [];
  const cyl = new THREE.CylinderGeometry(0.55, 1.15, 22, 12, 1, true);
  cyl.translate(0, 11, 0);
  const cNon = cyl.index ? cyl.toNonIndexed() : cyl;
  cyl.dispose();
  const cn = cNon.attributes.position.count;
  const cCol = new Float32Array(cn * 3);
  for (let i = 0; i < cn; i++) {
    cCol[i * 3] = 0.22; cCol[i * 3 + 1] = 0.74; cCol[i * 3 + 2] = 0.97;
  }
  cNon.setAttribute('color', new THREE.BufferAttribute(cCol, 3));
  cNon.deleteAttribute('uv');
  parts.push(cNon);

  const ring = new THREE.TorusGeometry(2.6, 0.2, 6, 20);
  ring.rotateX(Math.PI / 2);
  ring.translate(0, 0.35, 0);
  const rNon = ring.index ? ring.toNonIndexed() : ring;
  ring.dispose();
  const rn = rNon.attributes.position.count;
  const rCol = new Float32Array(rn * 3);
  for (let i = 0; i < rn; i++) {
    rCol[i * 3] = 0.98; rCol[i * 3 + 1] = 0.78; rCol[i * 3 + 2] = 0.18;
  }
  rNon.setAttribute('color', new THREE.BufferAttribute(rCol, 3));
  rNon.deleteAttribute('uv');
  parts.push(rNon);

  const merged = mergeGeometries(parts);
  for (const p of parts) p.dispose();
  const mat = new THREE.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(merged, mat);
  mesh.visible = false;
  mesh.renderOrder = 4;
  return { mesh, geo: merged, mat };
}

// S-Map 한양도성 타임머신 전용 3D 조선 성문(1 Draw Call)
function buildJoseonGateMesh() {
  const parts = [
    colorBox(26, 6.2, 10, 0, 3.1, 0, 0xb8b0a2),         // 화강석 성벽 석축
    colorBox(8.2, 6.2, 10.2, -8.8, 3.1, 0, 0xa89f90),   // 좌측 석축
    colorBox(8.2, 6.2, 10.2, 8.8, 3.1, 0, 0xa89f90),    // 우측 석축
    colorBox(6.8, 4.4, 10.4, 0, 2.2, 0, 0x241d17),      // 중앙 홍예문 통로 암영
    colorBox(21.5, 0.65, 9.2, 0, 6.5, 0, 0xd8d1c5),     // 여장 기단
    colorBox(17.8, 3.6, 6.8, 0, 8.5, 0, 0x8f2d22),      // 1층 누각 단청 주벽
    colorBox(21.0, 0.85, 9.4, 0, 10.6, 0, 0x2a4538),    // 1층 처마 단청
    colorBox(22.4, 1.35, 10.2, 0, 11.4, 0, 0x3b4048),   // 1층 기와 지붕
    colorBox(14.2, 3.1, 5.4, 0, 13.4, 0, 0x8f2d22),     // 2층 누각
    colorBox(17.4, 0.75, 7.6, 0, 15.1, 0, 0x2a4538),    // 2층 처마
    colorBox(18.6, 1.5, 8.4, 0, 16.0, 0, 0x363b42),     // 상층 팔작기와 지붕
    colorBox(12.0, 0.7, 2.2, 0, 17.0, 0, 0x4b525c),     // 용마루
  ];
  const merged = mergeGeometries(parts);
  for (const p of parts) p.dispose();
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.85,
    metalness: 0.05,
    transparent: true,
    opacity: 0.92,
  });
  const mesh = new THREE.Mesh(merged, mat);
  mesh.name = 'time-machine-gate';
  mesh.visible = false;
  return { mesh, geo: merged, mat };
}

function compassArrow(dx, dz) {
  const ang = Math.atan2(dx, -dz) * (180 / Math.PI);
  const dirs = ['↑ 북', '↗ 북동', '→ 동', '↘ 남동', '↓ 남', '↙ 남서', '← 서', '↖ 북서'];
  const idx = Math.round(((ang + 360) % 360) / 45) % 8;
  return dirs[idx];
}

function injectStyles() {
  if (document.getElementById('quest-styles')) return;
  const s = document.createElement('style');
  s.id = 'quest-styles';
  s.textContent = `
    #quest-hud { position: fixed; top: 50px; left: 264px; max-width: 300px; padding: 8px 13px; font-size: 12.5px; line-height: 1.45; display: none; z-index: 6; pointer-events: auto; }
    @media (max-width: 1120px), (max-height: 640px) {
      #quest-hud { top: 44px; left: 220px; max-width: 260px; font-size: 12px; }
    }
    #quest-hud .qh-top { display: flex; justify-content: space-between; align-items: center; gap: 8px; font-weight: 800; color: #fde68a; }
    #quest-hud .qh-body { color: #e2e8f0; margin-top: 2px; }
    #quest-hud .qh-acts { display: flex; gap: 6px; margin-top: 6px; flex-wrap: wrap; }
    #quest-hud button { all: unset; cursor: pointer; padding: 3px 9px; border-radius: 99px; font-size: 11.5px; font-weight: 700; background: rgba(59,130,246,.35); border: 1px solid rgba(147,197,253,.4); color: #f8fafc; }
    #quest-hud button:hover { background: rgba(59,130,246,.7); }
    #quest-modal { position: fixed; inset: 0; background: rgba(8,10,14,.78); display: none; align-items: center; justify-content: center; z-index: 9; }
    #quest-modal .qpanel { width: min(760px, 94vw); max-height: 84vh; padding: 18px; display: flex; flex-direction: column; gap: 12px; }
    #quest-modal .qhdr { display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; }
    #quest-modal .qhdr h2 { margin: 0; font-size: 18px; font-weight: 900; }
    #quest-modal .qstats { font-size: 12.5px; color: #93c5fd; font-weight: 700; }
    #quest-modal .qtabs { display: flex; gap: 6px; flex-wrap: wrap; }
    #quest-modal .qtabs button, #quest-modal .qclose { all: unset; cursor: pointer; padding: 6px 12px; border-radius: 99px; font-size: 12.5px; font-weight: 700; background: rgba(255,255,255,.08); color: #cbd5e1; border: 1px solid rgba(255,255,255,.12); }
    #quest-modal .qtabs button.active { background: #2563eb; color: #fff; border-color: #60a5fa; }
    #quest-modal .qbody { overflow: auto; display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 9px; padding-right: 4px; }
    #quest-modal .qcard { padding: 11px 12px; border-radius: 11px; background: rgba(255,255,255,.06); border: 1px solid rgba(255,255,255,.1); display: flex; flex-direction: column; gap: 6px; }
    #quest-modal .qcard.done { border-color: rgba(52,211,153,.45); background: rgba(16,185,129,.12); }
    #quest-modal .qcard b { font-size: 13.5px; color: #f8fafc; }
    #quest-modal .qcard small { font-size: 11.5px; color: #9fb0c2; line-height: 1.4; }
    #quest-modal .qcard .qbtn-row { display: flex; gap: 6px; margin-top: auto; flex-wrap: wrap; }
    #quest-modal .qcard button { all: unset; cursor: pointer; padding: 5px 10px; border-radius: 8px; font-size: 12px; font-weight: 700; background: rgba(59,130,246,.32); border: 1px solid rgba(96,165,250,.4); color: #f1f5f9; }
    #quest-modal .qcard button:hover { background: rgba(37,99,235,.78); }
    #quest-modal .qthumb { width: 100%; height: 92px; object-fit: cover; border-radius: 7px; border: 1px solid rgba(255,255,255,.14); }
    body.tm-era canvas#c { filter: sepia(.32) saturate(1.18) contrast(1.04); }
  `;
  document.head.appendChild(s);
}

export function createQuestManager({
  scene, manifest, st, fleet, traffic, zones, online, env,
  heightAt, assetUrl, teleport, onToast, renderNow, renderer,
}) {
  injectStyles();

  const origin = manifest.origin || { lat: 37.5665, lon: 126.9780, kx: 88255, kz: 110950 };
  const toXZ = (lat, lon) => [(lon - origin.lon) * origin.kx, -(lat - origin.lat) * origin.kz];
  const grid = manifest.grid || { x0: -4370, z0: -3660, nx: 875, nz: 733, cell: 10 };
  const demX1 = grid.x0 + (grid.nx - 1) * grid.cell;
  const demZ1 = grid.z0 + (grid.nz - 1) * grid.cell;
  const inDem = (x, z) => x >= grid.x0 + 80 && x <= demX1 - 80 && z >= grid.z0 + 80 && z <= demZ1 - 80;

  // 25개 자치구 월드 바운딩 박스 + 중심·추천 이동 좌표 사전 계산 (GC 0)
  const districtItems = SEOUL_DISTRICTS.map(d => {
    const [b0, b1, b2, b3] = d.bbox;
    const [x0, z1] = toXZ(b0, b1);
    const [x1, z0] = toXZ(b2, b3);
    const [cx, cz] = toXZ(d.lat, d.lon);
    const lm = SEOUL_HERO_LANDMARKS.find(l => l.gu === d.name);
    const tLat = lm ? lm.lat : d.lat;
    const tLon = lm ? lm.lon : d.lon;
    const [tx, tz] = toXZ(tLat, tLon);
    return { ...d, x0, z0, x1, z1, cx, cz, tx, tz, landmark: lm?.name || '' };
  });

  const photoSpots = PHOTO_SPOTS.map(p => {
    const [x, z] = toXZ(p.lat, p.lon);
    return { ...p, x, z };
  });

  const gateSpots = HANYANG_GATES.map(g => {
    const landmark = SEOUL_HERO_LANDMARKS.find(l => l.id === (g.landmarkId ?? g.id));
    const { lat, lon } = landmark ?? g;
    const [x, z] = toXZ(lat, lon);
    return { ...g, lat, lon, x, z, hasHeroModel: !!landmark };
  });

  // 저장 상태 로드
  const loadSaved = () => {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (raw && typeof raw === 'object') return raw;
    } catch {}
    return {};
  };
  const saved = loadSaved();
  const state = {
    xp: Number(saved.xp) || 0,
    won: Number(saved.won) || 0,
    visited: saved.visited && typeof saved.visited === 'object' ? saved.visited : {},
    jobsDone: saved.jobsDone && typeof saved.jobsDone === 'object' ? saved.jobsDone : { taxi: 0, delivery: 0, bus: 0 },
    photos: saved.photos && typeof saved.photos === 'object' ? saved.photos : {},
    gates: saved.gates && typeof saved.gates === 'object' ? saved.gates : {},
  };
  const photoThumbs = new Map();

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {}
  }

  function grantReward(xpAmt, wonAmt = 0) {
    state.xp += xpAmt;
    state.won += wonAmt;
    saveState();
    try {
      if (window.Passport?.xp) window.Passport.xp('seoulworld-rpg', state.xp);
      else {
        const pp = JSON.parse(localStorage.getItem('univ.passport.v1') || '{}');
        if (!pp.xp || typeof pp.xp !== 'object') pp.xp = {};
        if ((pp.xp['seoulworld-rpg'] || 0) < state.xp) {
          pp.xp['seoulworld-rpg'] = state.xp;
          localStorage.setItem('univ.passport.v1', JSON.stringify(pp));
        }
      }
    } catch {}
  }

  // ── 3D 비콘 & 타임머신 성문 (단 2 Draw Calls, 비활성 시 0 Draw Calls) ──
  const questRoot = new THREE.Group();
  questRoot.name = 'rpg-quests';
  const beacon = buildBeaconMesh();
  const joseonGate = buildJoseonGateMesh();
  questRoot.add(beacon.mesh, joseonGate.mesh);
  scene.add(questRoot);

  // ── UI DOM 주입 ────────────────────────────────────────
  const hudEl = document.createElement('div');
  hudEl.id = 'quest-hud';
  hudEl.className = 'glass';
  document.body.appendChild(hudEl);

  const modalEl = document.createElement('div');
  modalEl.id = 'quest-modal';
  modalEl.innerHTML = `
    <div class="qpanel glass">
      <div class="qhdr">
        <div>
          <h2>📜 서울 월드 RPG 퀘스트 · 25개 구 도감</h2>
          <div class="qstats" id="q-stats-line"></div>
        </div>
        <button class="qclose" id="q-close">닫기 (J / Esc)</button>
      </div>
      <div class="qtabs">
        <button type="button" data-qtab="jobs" class="active">🚕 직업 퀘스트</button>
        <button type="button" data-qtab="codex">🗺️ 25구 도감</button>
        <button type="button" data-qtab="photos">📸 사진 미션</button>
        <button type="button" data-qtab="timemachine">🏯 한양 타임머신</button>
      </div>
      <div class="qbody" id="q-body"></div>
    </div>
  `;
  document.body.appendChild(modalEl);

  let modalOpen = false;
  let activeTab = 'jobs';
  let activeMission = null; // { kind, phase, title, targetName, x, z, ... }
  let tmEraOn = false;
  let elapsed = 0;
  let checkT = 0;
  let hudT = 0;
  let hudSig = '';

  const statsLine = modalEl.querySelector('#q-stats-line');
  const bodyEl = modalEl.querySelector('#q-body');
  const tabBtns = [...modalEl.querySelectorAll('[data-qtab]')];

  function updateMarkerVisuals() {
    if (!activeMission) {
      beacon.mesh.visible = false;
      joseonGate.mesh.visible = false;
      return;
    }
    const gy = heightAt(activeMission.x, activeMission.z);
    beacon.mesh.visible = true;
    beacon.mesh.position.set(activeMission.x, gy, activeMission.z);
    if (activeMission.kind === 'timemachine' && !activeMission.hasHeroModel) {
      joseonGate.mesh.visible = true;
      joseonGate.mesh.position.set(activeMission.x, gy, activeMission.z);
    } else {
      joseonGate.mesh.visible = false;
    }
  }

  function updateHudBanner(force = false) {
    if (!activeMission) {
      if (hudEl.style.display !== 'none') hudEl.style.display = 'none';
      hudSig = '';
      return;
    }
    const dx = activeMission.x - st.pos.x;
    const dz = activeMission.z - st.pos.z;
    const dist = Math.round(Math.hypot(dx, dz));
    const sig = `${activeMission.kind}|${activeMission.phase}|${dist >> 2}|${activeMission.stopsHit || 0}|${Math.round(activeMission.busDist || 0)}`;
    if (!force && sig === hudSig) return;
    hudSig = sig;

    const dir = compassArrow(dx, dz);
    const distTxt = dist < 1000 ? `${dist}m` : `${(dist / 1000).toFixed(1)}km`;
    let desc = '';
    let actionBtns = `<button type="button" data-qact="go">📍 이동</button>`;
    if (activeMission.kind === 'taxi') {
      desc = activeMission.phase === 'pickup'
        ? `손님 탑승지: <b>${activeMission.fromName}</b> (${dir} ${distTxt})`
        : `목적지: <b>${activeMission.toName}</b> (${dir} ${distTxt}) · 예상 ₩${activeMission.fare.toLocaleString()}`;
    } else if (activeMission.kind === 'delivery') {
      desc = activeMission.phase === 'pickup'
        ? `상가 픽업: <b>${activeMission.shopName}</b> (${dir} ${distTxt})`
        : `배달지: <b>${activeMission.toName}</b> (${dir} ${distTxt}) · 보너스 ₩${activeMission.fare.toLocaleString()}`;
    } else if (activeMission.kind === 'bus') {
      const ridingTxt = traffic?.riding ? `${traffic.riding.lineNo}번 탑승 중` : fleet?.currentId === 'shuttle' ? '셔틀 운전 중' : 'B 버스탑승/V 셔틀';
      desc = `${ridingTxt} · 정류장 ${activeMission.stopsHit}/2 · 목표 <b>${activeMission.targetName}</b> (${dir} ${distTxt})`;
    } else if (activeMission.kind === 'photo') {
      desc = `촬영지: <b>${activeMission.targetName}</b> (${dir} ${distTxt})`;
      actionBtns += `<button type="button" data-qact="snap">📷 셔터 촬영</button>`;
    } else if (activeMission.kind === 'timemachine') {
      desc = `유적: <b>${activeMission.targetName}</b> (${dir} ${distTxt})`;
      actionBtns += `<button type="button" data-qact="tm">${tmEraOn ? '🕰 1890s 해제' : '🕰 1890s 한양'}</button>`;
    }
    actionBtns += `<button type="button" data-qact="cancel">✖</button>`;

    hudEl.style.display = 'block';
    hudEl.innerHTML = `<div class="qh-top"><span>${activeMission.title}</span><span>${distTxt}</span></div><div class="qh-body">${desc}</div><div class="qh-acts">${actionBtns}</div>`;
  }

  hudEl.addEventListener('click', e => {
    const act = e.target?.dataset?.qact;
    if (!act || !activeMission) return;
    if (act === 'go') {
      teleport(activeMission.x + 12, activeMission.z + 12);
      onToast?.(`📍 ${activeMission.targetName} 근처로 이동했어요`);
    } else if (act === 'snap') {
      capturePhoto();
    } else if (act === 'tm') {
      toggleTimeMachineEra();
    } else if (act === 'cancel') {
      activeMission = null;
      updateMarkerVisuals();
      updateHudBanner(true);
      onToast?.('퀘스트를 취소했어요');
    }
    e.target.blur?.();
  });

  // ── 25개 구 탐험 판정 ──────────────────────────────────
  function visitDistrictAt(x, z) {
    const zCfg = zones?.activeAt?.(x, z);
    let found = zCfg?.gu ? districtItems.find(d => d.code === ZONE_GU_CODE[zCfg.id] || d.en.toLowerCase().startsWith(zCfg.gu)) : null;
    if (!found) {
      const lat = origin.lat - z / origin.kz;
      const lon = origin.lon + x / origin.kx;
      const det = detectSeoulDistrict(lat, lon);
      if (det) found = districtItems.find(d => d.code === det.code) || null;
    }
    if (!found) return null;
    if (!state.visited[found.code]) {
      state.visited[found.code] = Date.now();
      grantReward(150, 1000);
      const cnt = Object.keys(state.visited).length;
      onToast?.(`🗺️ 새로운 자치구 발견: ${found.name}! (+150 XP · ${cnt}/25)`);
      if (modalOpen && activeTab === 'codex') renderModal();
    }
    return found;
  }

  // ── 직업 퀘스트 생성 ───────────────────────────────────
  const placePool = (manifest.places || []).filter(p => inDem(p.x, p.z));

  function pickPair(minDist = 480, maxDist = 2400) {
    if (placePool.length < 2) {
      return [
        { name: '서울대입구', x: st.pos.x + 120, z: st.pos.z + 80 },
        { name: '신림역', x: st.pos.x - 520, z: st.pos.z - 340 },
      ];
    }
    const startIdx = Math.floor(Math.random() * placePool.length);
    const a = placePool[startIdx];
    let best = placePool[(startIdx + 1) % placePool.length];
    let bd = Infinity;
    for (const p of placePool) {
      if (p === a) continue;
      const d = Math.hypot(p.x - a.x, p.z - a.z);
      if (d >= minDist && d <= maxDist && Math.abs(d - 950) < bd) {
        bd = Math.abs(d - 950);
        best = p;
      }
    }
    return [a, best];
  }

  async function pickRealShopNear(x, z) {
    const tx = Math.floor(x / 500), tz = Math.floor(z / 500);
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        const meta = manifest.chunks?.[`${tx + dx},${tz + dz}`];
        if (!meta?.sFile) continue;
        try {
          const res = await fetch(assetUrl('chunks/' + meta.sFile));
          if (res.ok) {
            const rows = await res.json();
            if (Array.isArray(rows) && rows.length) {
              const s = rows[Math.floor(Math.random() * rows.length)];
              return { name: s[4] || '서울 상점', x: s[0], z: s[1] };
            }
          }
        } catch {}
      }
    }
    const p = placePool[Math.floor(Math.random() * Math.max(1, placePool.length))];
    return p ? { name: `${p.name} 상가`, x: p.x, z: p.z } : { name: '관악로 상점', x: st.pos.x + 80, z: st.pos.z + 60 };
  }

  async function startJob(kind) {
    if (kind === 'taxi') {
      const [from, to] = pickPair(500, 2200);
      const dist = Math.hypot(to.x - from.x, to.z - from.z);
      activeMission = {
        kind: 'taxi',
        phase: 'pickup',
        title: '🚕 서울 모범택시 운행',
        fromName: from.name,
        toName: to.name,
        targetName: from.name,
        x: from.x,
        z: from.z,
        toX: to.x,
        toZ: to.z,
        fare: 4800 + Math.round(dist * 1.4),
      };
      onToast?.(`🚕 ${from.name} 손님 픽업 후 ${to.name} 이동!`);
    } else if (kind === 'delivery') {
      const shop = await pickRealShopNear(st.pos.x, st.pos.z);
      const named = (manifest.namedBuildings || []).filter(b => {
        const d = Math.hypot(b[0] - shop.x, b[1] - shop.z);
        return d >= 380 && d <= 1600;
      });
      const destB = named.length ? named[Math.floor(Math.random() * named.length)] : null;
      const dest = destB
        ? { name: destB[3], x: destB[0], z: destB[1] }
        : (placePool[Math.floor(Math.random() * Math.max(1, placePool.length))] || { name: '서울대입구', x: shop.x + 420, z: shop.z + 240 });
      const dist = Math.hypot(dest.x - shop.x, dest.z - shop.z);
      activeMission = {
        kind: 'delivery',
        phase: 'pickup',
        title: '🛵 우리동네 상가 배달',
        shopName: shop.name,
        toName: dest.name,
        targetName: shop.name,
        x: shop.x,
        z: shop.z,
        toX: dest.x,
        toZ: dest.z,
        fare: 4200 + Math.round(dist * 1.1),
        startedAt: performance.now(),
      };
      onToast?.(`🛵 ${shop.name} 픽업 → ${dest.name} 배달 시작!`);
    } else if (kind === 'bus') {
      const stops = traffic?.graph?.busStops || [];
      let stopA = stops[0], stopB = stops[Math.min(1, stops.length - 1)];
      if (stops.length >= 2) {
        let bestD = Infinity;
        for (const s of stops) {
          const d = Math.hypot(s.x - st.pos.x, s.z - st.pos.z);
          if (d < bestD) { bestD = d; stopA = s; }
        }
        stopB = stops.find(s => s !== stopA && Math.hypot(s.x - stopA.x, s.z - stopA.z) > 260) || stopA;
      } else {
        const [a, b] = pickPair(400, 1400);
        stopA = { name: `${a.name} 정류장`, x: a.x, z: a.z };
        stopB = { name: `${b.name} 정류장`, x: b.x, z: b.z };
      }
      activeMission = {
        kind: 'bus',
        phase: 'stop1',
        title: '🚌 서울 시내버스 노선 투어',
        stopsHit: 0,
        busDist: 0,
        lastX: st.pos.x,
        lastZ: st.pos.z,
        targetName: stopA.name,
        x: stopA.x,
        z: stopA.z,
        nextStop: stopB,
      };
      onToast?.('🚌 B키 시내버스 탑승 또는 V 셔틀 운전으로 정류장 2곳을 순회하세요!');
    }
    updateMarkerVisuals();
    updateHudBanner(true);
    if (modalOpen) toggle(false);
    return activeMission;
  }

  function startPhoto(id) {
    const spot = photoSpots.find(p => p.id === id) || photoSpots[0];
    activeMission = {
      kind: 'photo',
      phase: 'snap',
      id: spot.id,
      title: '📸 서울 명소 사진 미션',
      targetName: spot.name,
      x: spot.x,
      z: spot.z,
    };
    updateMarkerVisuals();
    updateHudBanner(true);
    if (modalOpen) toggle(false);
    onToast?.(`📸 ${spot.name}에서 셔터 촬영을 눌러주세요!`);
    return activeMission;
  }

  function capturePhoto() {
    if (!activeMission || activeMission.kind !== 'photo') return false;
    const d = Math.hypot(st.pos.x - activeMission.x, st.pos.z - activeMission.z);
    if (d > 140) {
      onToast?.(`📷 촬영지까지 ${Math.round(d)}m 남았어요 (140m 이내 접근 또는 이동 클릭)`);
      return false;
    }
    let thumb = '';
    try {
      renderNow?.();
      thumb = renderer?.domElement?.toDataURL('image/jpeg', 0.58) || '';
    } catch {}
    if (thumb) photoThumbs.set(activeMission.id, thumb);
    const first = !state.photos[activeMission.id];
    state.photos[activeMission.id] = { name: activeMission.targetName, takenAt: Date.now() };
    grantReward(first ? 250 : 60, first ? 2000 : 500);
    onToast?.(`📸 ${activeMission.targetName} 촬영 성공! (+${first ? 250 : 60} XP)`);
    activeMission = null;
    updateMarkerVisuals();
    updateHudBanner(true);
    if (modalOpen) renderModal();
    return true;
  }

  function toggleTimeMachineEra(force) {
    tmEraOn = force != null ? !!force : !tmEraOn;
    document.body.classList.toggle('tm-era', tmEraOn);
    if (tmEraOn && env?.applyTod) env.applyTod(1); // 노을 골든아워로 한양 경관 연출 (재컴파일 0)
    else if (!tmEraOn && env?.applyTod) env.applyTod(0);
    onToast?.(tmEraOn ? '🏯 1890s 한양도성 타임머신 모드 ON' : '🏙 2026 서울 현재 시점으로 복귀');
    updateHudBanner(true);
    if (modalOpen) renderModal();
    return tmEraOn;
  }

  function startTimeMachine(id) {
    const gate = gateSpots.find(g => g.id === id) || gateSpots[0];
    if (!tmEraOn) toggleTimeMachineEra(true);
    activeMission = {
      kind: 'timemachine',
      phase: 'inspect',
      id: gate.id,
      landmarkId: gate.landmarkId,
      title: '🏯 한양도성·육조거리 타임머신',
      targetName: gate.name,
      x: gate.x,
      z: gate.z,
      hasHeroModel: gate.hasHeroModel,
    };
    updateMarkerVisuals();
    updateHudBanner(true);
    if (modalOpen) toggle(false);
    onToast?.(`🏯 ${gate.name} — 타임머신 성문 비콘이 활성화됐어요`);
    return activeMission;
  }

  // ── 프레임당 Zero-GC 업데이트 ──────────────────────────
  function update(dt) {
    elapsed += dt;
    if (beacon.mesh.visible) {
      const groundY = heightAt(beacon.mesh.position.x, beacon.mesh.position.z);
      beacon.mesh.rotation.y += dt * 1.8;
      beacon.mesh.position.y = groundY + 0.15 + Math.sin(elapsed * 3.0) * 0.35;
      if (joseonGate.mesh.visible) joseonGate.mesh.position.y = groundY;
    }

    if ((checkT += dt) >= 0.45) {
      checkT = 0;
      visitDistrictAt(st.pos.x, st.pos.z);
    }

    if (!activeMission) return;
    if ((hudT += dt) < 0.22) return;
    hudT = 0;

    const dx = activeMission.x - st.pos.x;
    const dz = activeMission.z - st.pos.z;
    const dist = Math.hypot(dx, dz);

    if (activeMission.kind === 'taxi') {
      if (activeMission.phase === 'pickup' && dist <= 26) {
        activeMission.phase = 'dropoff';
        activeMission.targetName = activeMission.toName;
        activeMission.x = activeMission.toX;
        activeMission.z = activeMission.toZ;
        updateMarkerVisuals();
        onToast?.(`🚕 손님 탑승! 목적지 ${activeMission.toName}로 출발하세요`);
      } else if (activeMission.phase === 'dropoff' && dist <= 26) {
        const driveBonus = st.mode === 'drive' ? 80 : 0;
        const xp = 200 + driveBonus;
        state.jobsDone.taxi = (state.jobsDone.taxi || 0) + 1;
        grantReward(xp, activeMission.fare);
        onToast?.(`🚕 운행 완료! ₩${activeMission.fare.toLocaleString()} + ${xp} XP`);
        activeMission = null;
        updateMarkerVisuals();
      }
    } else if (activeMission.kind === 'delivery') {
      if (activeMission.phase === 'pickup' && dist <= 24) {
        activeMission.phase = 'dropoff';
        activeMission.targetName = activeMission.toName;
        activeMission.x = activeMission.toX;
        activeMission.z = activeMission.toZ;
        updateMarkerVisuals();
        onToast?.(`🛵 픽업 완료! ${activeMission.toName}에 배달하세요`);
      } else if (activeMission.phase === 'dropoff' && dist <= 26) {
        const speedBonus = (performance.now() - activeMission.startedAt) < 90000 ? 60 : 0;
        const xp = 180 + speedBonus;
        state.jobsDone.delivery = (state.jobsDone.delivery || 0) + 1;
        grantReward(xp, activeMission.fare);
        onToast?.(`🛵 배달 완료! ₩${activeMission.fare.toLocaleString()} + ${xp} XP`);
        activeMission = null;
        updateMarkerVisuals();
      }
    } else if (activeMission.kind === 'bus') {
      const ridingBus = !!traffic?.riding || (st.mode === 'drive' && fleet?.currentId === 'shuttle');
      if (ridingBus) {
        activeMission.busDist += Math.hypot(st.pos.x - activeMission.lastX, st.pos.z - activeMission.lastZ);
      }
      activeMission.lastX = st.pos.x;
      activeMission.lastZ = st.pos.z;
      if (dist <= 45) {
        activeMission.stopsHit++;
        if (activeMission.stopsHit === 1 && activeMission.nextStop) {
          activeMission.x = activeMission.nextStop.x;
          activeMission.z = activeMission.nextStop.z;
          activeMission.targetName = activeMission.nextStop.name;
          updateMarkerVisuals();
          onToast?.(`🚏 1번째 정류장 통과! 다음: ${activeMission.targetName}`);
        }
      }
      if (activeMission.stopsHit >= 2 || activeMission.busDist >= 160) {
        state.jobsDone.bus = (state.jobsDone.bus || 0) + 1;
        grantReward(220, 3000);
        onToast?.('🚌 서울 시내버스 투어 완료! +220 XP · ₩3,000');
        activeMission = null;
        updateMarkerVisuals();
      }
    } else if (activeMission.kind === 'timemachine') {
      if (dist <= 45) {
        const first = !state.gates[activeMission.id];
        state.gates[activeMission.id] = Date.now();
        grantReward(first ? 300 : 50, first ? 2500 : 300);
        const cnt = Object.keys(state.gates).length;
        onToast?.(`🏯 ${activeMission.targetName} 타임머신 답사! (+${first ? 300 : 50} XP · ${cnt}/5)`);
        activeMission = null;
        updateMarkerVisuals();
      }
    }

    updateHudBanner();
  }

  function renderModal() {
    const visitedN = Object.keys(state.visited).length;
    const photoN = Object.keys(state.photos).length;
    const gateN = Object.keys(state.gates).length;
    const level = 1 + Math.floor(Math.sqrt(state.xp / 80));
    statsLine.textContent = `Lv.${level} · ${state.xp.toLocaleString()} XP · ₩${state.won.toLocaleString()} · 구 도감 ${visitedN}/25 · 사진 ${photoN}/${photoSpots.length} · 한양성문 ${gateN}/5`;

    for (const b of tabBtns) b.classList.toggle('active', b.dataset.qtab === activeTab);
    bodyEl.replaceChildren();

    if (activeTab === 'jobs') {
      const jobs = [
        {
          id: 'taxi',
          title: `🚕 서울 모범택시 (완료 ${state.jobsDone.taxi || 0}회)`,
          desc: '실제 역·동네를 연결하는 승객 픽업 & 미터기 요금 운행 미션',
          btn: '택시 콜 받기',
        },
        {
          id: 'delivery',
          title: `🛵 우리동네 상가 배달 (완료 ${state.jobsDone.delivery || 0}회)`,
          desc: '서울 전역 실제 한글 상가에서 주문 픽업 후 주변 건물로 신속 배달',
          btn: '배달 콜 수락',
        },
        {
          id: 'bus',
          title: `🚌 시내버스 노선 승무 (완료 ${state.jobsDone.bus || 0}회)`,
          desc: 'T23 서울 AI 간선·지선버스(B키 탑승) 또는 셔틀로 정류장 순회',
          btn: '노선 투어 시작',
        },
      ];
      for (const j of jobs) {
        const card = document.createElement('div');
        card.className = 'qcard';
        card.innerHTML = `<b>${j.title}</b><small>${j.desc}</small><div class="qbtn-row"><button type="button">${j.btn}</button></div>`;
        card.querySelector('button').onclick = () => startJob(j.id);
        bodyEl.appendChild(card);
      }
    } else if (activeTab === 'codex') {
      for (const d of districtItems) {
        const got = !!state.visited[d.code];
        const card = document.createElement('div');
        card.className = 'qcard' + (got ? ' done' : '');
        const tag = d.status === 'enriched' ? '실데이터 구축' : d.landmark ? `특화: ${d.landmark}` : '좌표 준비';
        card.innerHTML = `<b>${got ? '✅' : '⬜'} ${d.name} (${d.en})</b><small>${tag}</small><div class="qbtn-row"><button type="button">📍 이동</button></div>`;
        card.querySelector('button').onclick = async () => {
          toggle(false);
          await teleport(d.tx, d.tz);
          visitDistrictAt(d.tx, d.tz);
          onToast?.(`📍 ${d.name}${d.landmark ? ' · ' + d.landmark : ''} 이동`);
        };
        bodyEl.appendChild(card);
      }
    } else if (activeTab === 'photos') {
      for (const p of photoSpots) {
        const got = !!state.photos[p.id];
        const thumb = photoThumbs.get(p.id);
        const card = document.createElement('div');
        card.className = 'qcard' + (got ? ' done' : '');
        card.innerHTML = `
          <b>${got ? '📸' : '⬜'} ${p.name}</b>
          <small>${p.gu} · ${p.tip}</small>
          ${thumb ? `<img class="qthumb" src="${thumb}" alt="${p.name}" />` : ''}
          <div class="qbtn-row"><button type="button" data-pgo>📍 이동</button><button type="button" data-pmis>🎯 미션</button></div>
        `;
        card.querySelector('[data-pgo]').onclick = async () => {
          startPhoto(p.id);
          await teleport(p.x + 18, p.z + 18);
        };
        card.querySelector('[data-pmis]').onclick = () => startPhoto(p.id);
        bodyEl.appendChild(card);
      }
    } else if (activeTab === 'timemachine') {
      const eraCard = document.createElement('div');
      eraCard.className = 'qcard' + (tmEraOn ? ' done' : '');
      eraCard.innerHTML = `
        <b>🕰 S-Map 한양 1890s 타임머신</b>
        <small>한양도성 사대문과 육조거리의 조선 후기 고지도 황금빛 필터 + 3D 성문 홀로그램 활성화</small>
        <div class="qbtn-row"><button type="button">${tmEraOn ? '현재 서울로 복귀' : '타임머신 켜기'}</button></div>
      `;
      eraCard.querySelector('button').onclick = () => toggleTimeMachineEra();
      bodyEl.appendChild(eraCard);

      for (const g of gateSpots) {
        const got = !!state.gates[g.id];
        const card = document.createElement('div');
        card.className = 'qcard' + (got ? ' done' : '');
        card.innerHTML = `<b>${got ? '🏯' : '⬜'} ${g.name}</b><small>${g.gu} · ${g.desc}</small><div class="qbtn-row"><button type="button">🕰 타임워프</button></div>`;
        card.querySelector('button').onclick = async () => {
          startTimeMachine(g.id);
          await teleport(g.x + 18, g.z + 24);
        };
        bodyEl.appendChild(card);
      }
    }
  }

  function toggle(force) {
    modalOpen = force != null ? !!force : !modalOpen;
    modalEl.style.display = modalOpen ? 'flex' : 'none';
    if (modalOpen) {
      if (document.pointerLockElement) document.exitPointerLock();
      renderModal();
    }
    return modalOpen;
  }

  for (const b of tabBtns) {
    b.onclick = () => {
      activeTab = b.dataset.qtab;
      renderModal();
    };
  }
  modalEl.querySelector('#q-close').onclick = () => toggle(false);
  modalEl.addEventListener('click', e => {
    if (e.target === modalEl) toggle(false);
  });

  const questBtn = document.getElementById('quest-btn');
  if (questBtn) {
    questBtn.onclick = () => {
      toggle();
      questBtn.blur();
    };
  }

  visitDistrictAt(st.pos.x, st.pos.z);

  return {
    get open() { return modalOpen; },
    get activeMission() { return activeMission; },
    get timeMachineOn() { return tmEraOn; },
    state,
    toggle,
    startJob,
    startPhoto,
    capturePhoto,
    startTimeMachine,
    toggleTimeMachineEra,
    visitDistrictAt,
    update,
    onTeleport(pos) {
      visitDistrictAt(pos.x, pos.z);
      updateMarkerVisuals();
      updateHudBanner(true);
    },
    stats() {
      return {
        xp: state.xp,
        won: state.won,
        visitedDistricts: Object.keys(state.visited).length,
        photosTaken: Object.keys(state.photos).length,
        gatesVisited: Object.keys(state.gates).length,
        jobsDone: { ...state.jobsDone },
        activeKind: activeMission?.kind || null,
        timeMachineOn: tmEraOn,
      };
    },
    dispose() {
      document.body.classList.remove('tm-era');
      scene.remove(questRoot);
      beacon.geo.dispose();
      beacon.mat.dispose();
      joseonGate.geo.dispose();
      joseonGate.mat.dispose();
      hudEl.remove();
      modalEl.remove();
    },
  };
}
