// T25 RPG 핵심 루프: 25개 구 탐험 도감 · 택시/배달/버스 직업 퀘스트 · 사진 미션 · S-Map 한양도성/육조거리 타임머신
// Zero-Hitch 준수: 동적 지연 청크, 유휴 시 0 Draw Calls / 활성 시 <= 2 Draw Calls, 프레임당 GC 0건, GPU 무누수
import * as THREE from '../three-ns.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SEOUL_DISTRICTS, SEOUL_HERO_LANDMARKS, TIME_MACHINE_RECONSTRUCTIONS, detectSeoulDistrict } from '../districts.js';
import './quests.css';

let Q, qP, STORAGE_KEY, PP_KEY, GAME_ID;
export const loadQuestMeta = () => (qP ||= fetch('data/quests-catalog.json').then(r => {
  if (!r.ok) throw new Error('quests-catalog.json HTTP ' + r.status);
  return r.json();
}).then(d => { Q = d; [STORAGE_KEY, PP_KEY, GAME_ID] = Q.keys; return d; }));
const { hypot: Mhypot, floor: Mfloor, round: Mround, random: Mrand, abs: Mabs, atan2: Matan2, sin: Msin, sqrt: Msqrt, PI } = Math;
const fmt = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');

let PHOTO_SPOTS = [], QUEST_STATIC = { gates: [], gateBoxes: [], jobs: [] };
export function setPhotoSpots(list, qStatic) {
  PHOTO_SPOTS = Array.isArray(list) ? list : [];
  if (qStatic) QUEST_STATIC = qStatic;
  return PHOTO_SPOTS;
}

const _c = new THREE.Color();
function paintGeo(raw, r, g, b) {
  const ng = raw.index ? raw.toNonIndexed() : raw;
  if (ng !== raw) raw.dispose();
  const n = ng.attributes.position.count, col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { col[i * 3] = r; col[i * 3 + 1] = g; col[i * 3 + 2] = b; }
  ng.setAttribute('color', new THREE.BufferAttribute(col, 3));
  ng.deleteAttribute('uv');
  return ng;
}
function mergePainted(parts, mat) {
  const geo = mergeGeometries(parts);
  parts.forEach(p => p.dispose());
  const mesh = new THREE.Mesh(geo, mat);
  mesh.visible = false;
  return { mesh, geo, mat };
}

const compassArrow = (dx, dz) => Q.dirs[Mround(((Matan2(dx, -dz) * 180 / PI) + 360) % 360 / 45) % 8];

export function createQuestManager({
  scene, manifest, st, fleet, traffic, zones, online, env,
  heightAt, assetUrl, teleport, onToast, renderNow, renderer, getRoofProgress,
}) {
  const origin = manifest.origin || { lat: 37.5665, lon: 126.9780, kx: 88255, kz: 110950 };
  const toXZ = (lat, lon) => [(lon - origin.lon) * origin.kx, -(lat - origin.lat) * origin.kz];
  const grid = manifest.grid || { x0: -4370, z0: -3660, nx: 875, nz: 733, cell: 10 };
  const demX1 = grid.x0 + (grid.nx - 1) * grid.cell, demZ1 = grid.z0 + (grid.nz - 1) * grid.cell;
  const inDem = (x, z) => x >= grid.x0 + 80 && x <= demX1 - 80 && z >= grid.z0 + 80 && z <= demZ1 - 80;

  const districtItems = SEOUL_DISTRICTS.map(d => {
    const [b0, b1, b2, b3] = d.bbox, [x0, z1] = toXZ(b0, b1), [x1, z0] = toXZ(b2, b3), [cx, cz] = toXZ(d.lat, d.lon);
    const lm = SEOUL_HERO_LANDMARKS.find(l => l.gu === d.name), [tx, tz] = toXZ(lm ? lm.lat : d.lat, lm ? lm.lon : d.lon);
    return { ...d, x0, z0, x1, z1, cx, cz, tx, tz, landmark: lm?.name || '' };
  });

  const photoSpots = PHOTO_SPOTS.map(p => { const [x, z] = toXZ(p.lat, p.lon); return { ...p, x, z }; });
  const gateSpots = [...(QUEST_STATIC.gates || []), ...TIME_MACHINE_RECONSTRUCTIONS].map(g => {
    const landmark = SEOUL_HERO_LANDMARKS.find(l => l.id === (g.landmarkId ?? g.id));
    const { lat, lon } = landmark ?? g, [x, z] = toXZ(lat, lon);
    return { ...g, lat, lon, x, z, hasHeroModel: !!landmark };
  });

  let saved = {};
  try { const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'); if (raw && typeof raw === 'object') saved = raw; } catch {}
  const obj = (v, fb = {}) => (v && typeof v === 'object' ? v : fb);
  const state = {
    xp: Number(saved.xp) || 0, won: Number(saved.won) || 0,
    visited: obj(saved.visited), jobsDone: obj(saved.jobsDone, { taxi: 0, delivery: 0, bus: 0 }),
    photos: obj(saved.photos), gates: obj(saved.gates),
  };
  const photoThumbs = new Map();
  const saveState = () => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {} };

  function grantReward(xpAmt, wonAmt = 0) {
    state.xp += xpAmt; state.won += wonAmt; saveState();
    try {
      if (window.Passport?.xp) window.Passport.xp(GAME_ID, state.xp);
      else {
        const pp = JSON.parse(localStorage.getItem(PP_KEY) || '{}');
        if (!pp.xp || typeof pp.xp !== 'object') pp.xp = {};
        if ((pp.xp[GAME_ID] || 0) < state.xp) { pp.xp[GAME_ID] = state.xp; localStorage.setItem(PP_KEY, JSON.stringify(pp)); }
      }
    } catch {}
  }

  const questRoot = new THREE.Group();
  questRoot.name = 'rpg-quests';
  const [b0, b1] = Q.beacon;
  const beacon = mergePainted([
    paintGeo(new THREE.CylinderGeometry(b0[0], b0[1], b0[2], b0[3], 1, true).translate(0, b0[4], 0), b0[5], b0[6], b0[7]),
    paintGeo(new THREE.TorusGeometry(b1[0], b1[1], b1[2], b1[3]).rotateX(PI / 2).translate(0, b1[4], 0), b1[5], b1[6], b1[7]),
  ], new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.72, depthWrite: false, side: THREE.DoubleSide }));
  beacon.mesh.renderOrder = 4;
  const joseonGate = mergePainted((QUEST_STATIC.gateBoxes || []).map(([w, h, d, x, y, z, hex]) => {
    _c.setHex(hex); return paintGeo(new THREE.BoxGeometry(w, h, d).translate(x, y, z), _c.r, _c.g, _c.b);
  }), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0.05, transparent: true, opacity: 0.92 }));
  joseonGate.mesh.name = 'time-machine-gate';
  questRoot.add(beacon.mesh, joseonGate.mesh);
  scene.add(questRoot);

  const hudEl = document.createElement('div');
  hudEl.id = 'quest-hud'; hudEl.className = 'glass'; hudEl.innerHTML = Q.hudHtml;
  const [hudTitle, hudDistance] = hudEl.querySelector('.qh-top').children;
  const hudBody = hudEl.querySelector('.qh-body'), hudActions = hudEl.querySelector('.qh-acts');
  document.body.appendChild(hudEl);

  const modalEl = document.createElement('div');
  modalEl.id = 'quest-modal'; modalEl.innerHTML = Q.modalHtml;
  document.body.appendChild(modalEl);

  let modalOpen = false, activeTab = 'jobs', activeMission = null, tmEraOn = false;
  let elapsed = 0, checkT = 0, hudT = 0, hudSig = '', hudActionMarkup = '';
  const statsLine = modalEl.querySelector('#q-stats-line'), bodyEl = modalEl.querySelector('#q-body');
  const tabBtns = [...modalEl.querySelectorAll('[data-qtab]')];

  function updateMarkerVisuals() {
    if (!activeMission) { beacon.mesh.visible = joseonGate.mesh.visible = false; return; }
    const gy = heightAt(activeMission.x, activeMission.z);
    beacon.mesh.visible = true; beacon.mesh.position.set(activeMission.x, gy, activeMission.z);
    joseonGate.mesh.visible = activeMission.kind === 'timemachine' && !activeMission.hasHeroModel;
    if (joseonGate.mesh.visible) joseonGate.mesh.position.set(activeMission.x, gy, activeMission.z);
  }

  function updateHudBanner(force = false) {
    if (!activeMission) { if (hudEl.style.display !== 'none') hudEl.style.display = 'none'; hudSig = ''; return; }
    const dx = activeMission.x - st.pos.x, dz = activeMission.z - st.pos.z, dist = Mround(Mhypot(dx, dz));
    const sig = `${activeMission.kind}|${activeMission.phase}|${dist >> 2}|${activeMission.stopsHit || 0}|${Mround(activeMission.busDist || 0)}`;
    if (!force && sig === hudSig) return;
    hudSig = sig;
    const dir = compassArrow(dx, dz), distTxt = dist < 1000 ? `${dist}m` : `${(dist / 1000).toFixed(1)}km`;
    const m = activeMission, H = Q.hud, B = Q.btn, ab = (a, l) => fmt(Q.actBtn, { a, l });
    let desc = '', actionBtns = ab('go', B.go);
    if (m.kind === 'taxi') desc = fmt(m.phase === 'pickup' ? H.taxiPickup : H.taxiDrop, { from: m.fromName, to: m.toName, dir, dist: distTxt, fare: m.fare.toLocaleString() });
    else if (m.kind === 'delivery') desc = fmt(m.phase === 'pickup' ? H.delPickup : H.delDrop, { shop: m.shopName, to: m.toName, dir, dist: distTxt, fare: m.fare.toLocaleString() });
    else if (m.kind === 'bus') {
      const r = traffic?.riding ? fmt(H.busRide, { line: traffic.riding.lineNo }) : fleet?.currentId === 'shuttle' ? H.busShuttle : H.busHint;
      desc = fmt(H.busDesc, { r, hit: m.stopsHit, t: m.targetName, dir, dist: distTxt });
    } else if (m.kind === 'photo') {
      desc = fmt(H.photo, { t: m.targetName, dir, dist: distTxt });
      actionBtns += ab('snap', B.snap);
    } else if (m.kind === 'timemachine') {
      desc = fmt(H.tm, { t: m.targetName, dir, dist: distTxt });
      actionBtns += ab('tm', tmEraOn ? B.tmOn : B.tmOff);
    }
    actionBtns += ab('cancel', B.cancel);
    hudEl.style.display = 'block';
    hudTitle.textContent = m.title; hudDistance.textContent = distTxt; hudBody.innerHTML = desc;
    if (hudActionMarkup !== actionBtns) { hudActionMarkup = actionBtns; hudActions.innerHTML = actionBtns; }
  }

  hudEl.addEventListener('click', e => {
    const act = e.target?.dataset?.qact;
    if (!act || !activeMission) return;
    if (act === 'go') { teleport(activeMission.x + 12, activeMission.z + 12); onToast?.(fmt(Q.toast.go, { t: activeMission.targetName })); }
    else if (act === 'snap') capturePhoto();
    else if (act === 'tm') toggleTimeMachineEra();
    else if (act === 'cancel') { activeMission = null; updateMarkerVisuals(); updateHudBanner(true); onToast?.(Q.toast.cancel); }
    e.target.blur?.();
  });

  function visitDistrictAt(x, z) {
    const zCfg = zones?.activeAt?.(x, z);
    let found = zCfg?.gu ? districtItems.find(d => d.code === Q.zoneGu[zCfg.id] || d.en.toLowerCase().startsWith(zCfg.gu)) : null;
    if (!found) {
      const det = detectSeoulDistrict(origin.lat - z / origin.kz, origin.lon + x / origin.kx);
      if (det) found = districtItems.find(d => d.code === det.code) || null;
    }
    if (!found) return null;
    if (!state.visited[found.code]) {
      state.visited[found.code] = Date.now(); grantReward(150, 1000);
      onToast?.(fmt(Q.toast.district, { n: found.name, c: Object.keys(state.visited).length }));
      if (modalOpen && activeTab === 'codex') renderModal();
    }
    return found;
  }

  const placePool = (manifest.places || []).filter(p => inDem(p.x, p.z));
  function pickPair(minDist = 480, maxDist = 2400) {
    if (placePool.length < 2) return [{ name: Q.fallback.p1, x: st.pos.x + 120, z: st.pos.z + 80 }, { name: Q.fallback.p2, x: st.pos.x - 520, z: st.pos.z - 340 }];
    const i0 = Mfloor(Mrand() * placePool.length), a = placePool[i0];
    let best = placePool[(i0 + 1) % placePool.length], bd = Infinity;
    for (const p of placePool) {
      if (p === a) continue;
      const d = Mhypot(p.x - a.x, p.z - a.z);
      if (d >= minDist && d <= maxDist && Mabs(d - 950) < bd) { bd = Mabs(d - 950); best = p; }
    }
    return [a, best];
  }

  async function pickRealShopNear(x, z) {
    const tx = Mfloor(x / 500), tz = Mfloor(z / 500);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      const meta = manifest.chunks?.[`${tx + dx},${tz + dz}`];
      if (!meta?.sFile) continue;
      try {
        const res = await fetch(assetUrl('chunks/' + meta.sFile));
        if (res.ok) {
          const rows = await res.json();
          if (Array.isArray(rows) && rows.length) {
            const s = rows[Mfloor(Mrand() * rows.length)];
            return { name: s[4] || Q.fallback.shop, x: s[0], z: s[1] };
          }
        }
      } catch {}
    }
    const p = placePool[Mfloor(Mrand() * Math.max(1, placePool.length))];
    return p ? { name: p.name + Q.shopSfx, x: p.x, z: p.z } : { name: Q.fallback.shopArea, x: st.pos.x + 80, z: st.pos.z + 60 };
  }

  function activateMission(m, toastMsg) {
    activeMission = m;
    updateMarkerVisuals(); updateHudBanner(true);
    if (modalOpen) toggle(false);
    if (toastMsg) onToast?.(toastMsg);
    return activeMission;
  }

  async function startJob(kind) {
    if (kind === 'taxi') {
      const [from, to] = pickPair(500, 2200), dist = Mhypot(to.x - from.x, to.z - from.z);
      return activateMission({ kind, phase: 'pickup', title: Q.titles.taxi, fromName: from.name, toName: to.name, targetName: from.name, x: from.x, z: from.z, toX: to.x, toZ: to.z, fare: 4800 + Mround(dist * 1.4) }, fmt(Q.toast.taxiStart, { from: from.name, to: to.name }));
    }
    if (kind === 'delivery') {
      const shop = await pickRealShopNear(st.pos.x, st.pos.z);
      const named = (manifest.namedBuildings || []).filter(b => { const d = Mhypot(b[0] - shop.x, b[1] - shop.z); return d >= 380 && d <= 1600; });
      const destB = named.length ? named[Mfloor(Mrand() * named.length)] : null;
      const dest = destB ? { name: destB[3], x: destB[0], z: destB[1] } : (placePool[Mfloor(Mrand() * Math.max(1, placePool.length))] || { name: Q.fallback.p1, x: shop.x + 420, z: shop.z + 240 });
      const dist = Mhypot(dest.x - shop.x, dest.z - shop.z);
      return activateMission({ kind, phase: 'pickup', title: Q.titles.delivery, shopName: shop.name, toName: dest.name, targetName: shop.name, x: shop.x, z: shop.z, toX: dest.x, toZ: dest.z, fare: 4200 + Mround(dist * 1.1), startedAt: performance.now() }, fmt(Q.toast.delStart, { shop: shop.name, to: dest.name }));
    }
    if (kind === 'bus') {
      const stops = traffic?.graph?.busStops || [];
      let stopA = stops[0], stopB = stops[Math.min(1, stops.length - 1)];
      if (stops.length >= 2) {
        let bestD = Infinity;
        for (const s of stops) { const d = Mhypot(s.x - st.pos.x, s.z - st.pos.z); if (d < bestD) { bestD = d; stopA = s; } }
        stopB = stops.find(s => s !== stopA && Mhypot(s.x - stopA.x, s.z - stopA.z) > 260) || stopA;
      } else {
        const [a, b] = pickPair(400, 1400);
        stopA = { name: a.name + Q.stopSfx, x: a.x, z: a.z };
        stopB = { name: b.name + Q.stopSfx, x: b.x, z: b.z };
      }
      return activateMission({ kind, phase: 'stop1', title: Q.titles.bus, stopsHit: 0, busDist: 0, lastX: st.pos.x, lastZ: st.pos.z, targetName: stopA.name, x: stopA.x, z: stopA.z, nextStop: stopB }, Q.toast.busStart);
    }
    return activeMission;
  }

  function startPhoto(id) {
    const spot = photoSpots.find(p => p.id === id) || photoSpots[0];
    return activateMission({ kind: 'photo', phase: 'snap', id: spot.id, title: Q.titles.photo, targetName: spot.name, x: spot.x, z: spot.z }, fmt(Q.toast.photoStart, { n: spot.name }));
  }

  function capturePhoto() {
    if (!activeMission || activeMission.kind !== 'photo') return false;
    const d = Mhypot(st.pos.x - activeMission.x, st.pos.z - activeMission.z);
    if (d > 140) { onToast?.(fmt(Q.toast.photoFar, { d: Mround(d) })); return false; }
    let thumb = '';
    try { renderNow?.(); thumb = renderer?.domElement?.toDataURL('image/jpeg', 0.58) || ''; } catch {}
    if (thumb) photoThumbs.set(activeMission.id, thumb);
    const first = !state.photos[activeMission.id], xp = first ? 250 : 60;
    state.photos[activeMission.id] = { name: activeMission.targetName, takenAt: Date.now() };
    grantReward(xp, first ? 2000 : 500);
    onToast?.(fmt(Q.toast.photoOk, { t: activeMission.targetName, xp }));
    activeMission = null; updateMarkerVisuals(); updateHudBanner(true);
    if (modalOpen) renderModal();
    return true;
  }

  function toggleTimeMachineEra(force) {
    tmEraOn = force != null ? !!force : !tmEraOn;
    document.body.classList.toggle('tm-era', tmEraOn);
    env?.applyTod?.(tmEraOn ? 1 : 0);
    onToast?.(tmEraOn ? Q.toast.tmOn : Q.toast.tmOff);
    updateHudBanner(true);
    if (modalOpen) renderModal();
    return tmEraOn;
  }

  function startTimeMachine(id) {
    const gate = gateSpots.find(g => g.id === id) || gateSpots[0];
    if (!tmEraOn) toggleTimeMachineEra(true);
    return activateMission({ kind: 'timemachine', phase: 'inspect', id: gate.id, landmarkId: gate.landmarkId, title: Q.titles.timemachine, targetName: gate.name, x: gate.x, z: gate.z, hasHeroModel: gate.hasHeroModel }, fmt(Q.toast.tmStart, { n: gate.name }));
  }

  function update(dt) {
    elapsed += dt;
    if (beacon.mesh.visible) {
      const gy = heightAt(beacon.mesh.position.x, beacon.mesh.position.z);
      beacon.mesh.rotation.y += dt * 1.8;
      beacon.mesh.position.y = gy + 0.15 + Msin(elapsed * 3) * 0.35;
      if (joseonGate.mesh.visible) joseonGate.mesh.position.y = gy;
    }
    if ((checkT += dt) >= 0.45) { checkT = 0; visitDistrictAt(st.pos.x, st.pos.z); }
    if (!activeMission || (hudT += dt) < 0.22) return;
    hudT = 0;
    const m = activeMission, dist = Mhypot(m.x - st.pos.x, m.z - st.pos.z);
    if (m.kind === 'taxi' || m.kind === 'delivery') {
      const isT = m.kind === 'taxi';
      if (m.phase === 'pickup' && dist <= (isT ? 26 : 24)) {
        m.phase = 'dropoff'; m.targetName = m.toName; m.x = m.toX; m.z = m.toZ;
        updateMarkerVisuals(); onToast?.(fmt(isT ? Q.toast.taxiPick : Q.toast.delPick, { to: m.toName }));
      } else if (m.phase === 'dropoff' && dist <= 26) {
        const xp = isT ? 200 + (st.mode === 'drive' ? 80 : 0) : 180 + (performance.now() - m.startedAt < 90000 ? 60 : 0);
        state.jobsDone[m.kind] = (state.jobsDone[m.kind] || 0) + 1;
        grantReward(xp, m.fare);
        onToast?.(fmt(isT ? Q.toast.taxiDone : Q.toast.delDone, { fare: m.fare.toLocaleString(), xp }));
        activeMission = null; updateMarkerVisuals();
      }
    } else if (m.kind === 'bus') {
      if (traffic?.riding || (st.mode === 'drive' && fleet?.currentId === 'shuttle')) m.busDist += Mhypot(st.pos.x - m.lastX, st.pos.z - m.lastZ);
      m.lastX = st.pos.x; m.lastZ = st.pos.z;
      if (dist <= 45 && ++m.stopsHit === 1 && m.nextStop) {
        m.x = m.nextStop.x; m.z = m.nextStop.z; m.targetName = m.nextStop.name;
        updateMarkerVisuals(); onToast?.(fmt(Q.toast.busStop1, { t: m.targetName }));
      }
      if (m.stopsHit >= 2 || m.busDist >= 160) {
        state.jobsDone.bus = (state.jobsDone.bus || 0) + 1;
        grantReward(220, 3000); onToast?.(Q.toast.busDone);
        activeMission = null; updateMarkerVisuals();
      }
    } else if (m.kind === 'timemachine' && dist <= 45) {
      const first = !state.gates[m.id], xp = first ? 300 : 50;
      state.gates[m.id] = Date.now(); grantReward(xp, first ? 2500 : 300);
      onToast?.(fmt(Q.toast.tmDone, { t: m.targetName, xp, c: Object.keys(state.gates).length }));
      activeMission = null; updateMarkerVisuals();
    }
    updateHudBanner();
  }

  function addCard(done, t, s, btns, e = '') {
    const card = document.createElement('div');
    card.className = 'qcard' + (done ? ' done' : '');
    const b = btns.map(([lbl], i) => `<button type="button" data-i="${i}">${lbl}</button>`).join('');
    card.innerHTML = fmt(Q.cardTpl, { t, s, e, b });
    card.querySelectorAll('button').forEach((el, i) => { el.onclick = btns[i][1]; });
    bodyEl.appendChild(card);
  }

  function renderModal() {
    const { roofs, titles, hopBest, tankN } = getRoofProgress();
    statsLine.textContent = fmt(Q.statsTpl, {
      lv: 1 + Mfloor(Msqrt(state.xp / 80)), xp: state.xp.toLocaleString(), won: state.won.toLocaleString(),
      v: Object.keys(state.visited).length, r: Object.keys(roofs).length,
      h: hopBest > 1 ? fmt(Q.comboTpl, { h: hopBest }) : '', t: tankN ? fmt(Q.tankTpl, { t: tankN }) : '',
      p: Object.keys(state.photos).length, pn: photoSpots.length, g: Object.keys(state.gates).length,
    });
    for (const b of tabBtns) b.classList.toggle('active', b.dataset.qtab === activeTab);
    bodyEl.replaceChildren();

    if (activeTab === 'jobs') {
      for (const [id, t, desc, btn] of QUEST_STATIC.jobs || [])
        addCard(false, fmt(Q.jobDone, { t, n: state.jobsDone[id] || 0 }), desc, [[btn, () => startJob(id)]]);
    } else if (activeTab === 'codex') {
      for (const d of districtItems) {
        const got = !!state.visited[d.code];
        const tag = d.status === 'enriched' ? Q.codex.enriched : d.landmark ? Q.codex.spec + d.landmark : Q.codex.ready;
        const roofTag = (roofs[d.name] ? fmt(Q.codex.roofDone, { h: roofs[d.name] }) : Q.codex.roofNone) + (titles[d.name] ? ' 👑' : '');
        addCard(got, `${got ? '✅' : '⬜'} ${d.name} (${d.en})`, tag + roofTag, [[Q.btn.go, async () => {
          toggle(false); await teleport(d.tx, d.tz); visitDistrictAt(d.tx, d.tz);
          onToast?.(fmt(Q.warpToast, { n: d.name, l: d.landmark ? ' · ' + d.landmark : '' }));
        }]]);
      }
    } else if (activeTab === 'photos') {
      for (const p of photoSpots) {
        const got = !!state.photos[p.id], thumb = photoThumbs.get(p.id);
        addCard(got, `${got ? '📸' : '⬜'} ${p.name}`, `${p.gu} · ${p.tip}`, [
          [Q.btn.go, async () => { startPhoto(p.id); await teleport(p.x + 18, p.z + 18); }],
          [Q.btn.mis, () => startPhoto(p.id)],
        ], thumb ? `<img class="qthumb" src="${thumb}" alt="${p.name}" />` : '');
      }
    } else if (activeTab === 'timemachine') {
      addCard(tmEraOn, Q.era.title, Q.era.desc, [[tmEraOn ? Q.btn.eraOn : Q.btn.eraOff, () => toggleTimeMachineEra()]]);
      for (const g of gateSpots) {
        const got = !!state.gates[g.id];
        addCard(got, `${got ? '🏯' : '⬜'} ${g.name}`, `${g.gu} · ${g.desc}`, [[Q.btn.warp, async () => { startTimeMachine(g.id); await teleport(g.x + 18, g.z + 24); }]]);
      }
    }
  }

  function toggle(force) {
    modalOpen = force != null ? !!force : !modalOpen;
    modalEl.style.display = modalOpen ? 'flex' : 'none';
    if (modalOpen) { if (document.pointerLockElement) document.exitPointerLock(); renderModal(); }
    return modalOpen;
  }

  for (const b of tabBtns) b.onclick = () => { activeTab = b.dataset.qtab; renderModal(); };
  modalEl.querySelector('#q-close').onclick = () => toggle(false);
  modalEl.addEventListener('click', e => { if (e.target === modalEl) toggle(false); });
  const questBtn = document.getElementById('quest-btn');
  if (questBtn) questBtn.onclick = () => { toggle(); questBtn.blur(); };
  visitDistrictAt(st.pos.x, st.pos.z);

  return {
    get open() { return modalOpen; },
    get activeMission() { return activeMission; },
    get timeMachineOn() { return tmEraOn; },
    state, toggle, startJob, startPhoto, capturePhoto, startTimeMachine, toggleTimeMachineEra, visitDistrictAt, update,
    onTeleport(pos) { visitDistrictAt(pos.x, pos.z); updateMarkerVisuals(); updateHudBanner(true); },
    stats() {
      return {
        xp: state.xp, won: state.won,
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
      for (const o of [beacon.geo, beacon.mat, joseonGate.geo, joseonGate.mat]) o.dispose();
      hudEl.remove(); modalEl.remove();
    },
  };
}
