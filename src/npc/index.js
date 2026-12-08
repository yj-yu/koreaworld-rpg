// SeoulSim Phase 2: Embodied 3D Nemotron Korean Citizens, Honorific Chat & Research Inspector
import * as THREE from '../three-ns.js';
import { assetUrl } from '../streamer.js';
import { loadGlbGeometries } from '../glb-lite.js';
import {
  MemoryStream, NemotronBridge, scheduleActivity, selectHonorificRegister, hashString,
} from './core.js';
import './npc.css';

const MAX_VIS = 32;
const VIEW_R = 320;
const SW_Y = [0.5, 0.495, 0.482, 0.47, 0.46];
const TOD_H = { morning: 8.3, noon: 12.5, sunset: 18.4, night: 20.2 };
const ACT_KO = {
  commute_transit: '출퇴근 이동 중', work_focus: '근무·학업 중', lunch_local: '점심 식사',
  park_leisure: '공원 산책', social_chat: '동네 교류', home_rest: '귀가·휴식', rain_shelter: '우천 지하철 대피',
};
const INTERLOCUTORS = [
  { id: 'adult', label: '행인 (35세 · L1 해요체)', age: 35, relation: 'stranger', familiarity: 0.15, setting: 'street' },
  { id: 'formal', label: '직장·공식 (52세 · L2 하십시오체)', age: 52, relation: 'superior', familiarity: 0.2, setting: 'formal' },
  { id: 'elder', label: '어르신 (74세 · L3 극존칭)', age: 74, relation: 'stranger', familiarity: 0.1, setting: 'elder_respect' },
  { id: 'peer', label: '친한 동갑 (L0 반말)', age: null, relation: 'friend', familiarity: 0.85, setting: 'street' },
];
const STARTERS = ['오늘 서울 날씨 어때요?', '이 동네에서 추천할 만한 곳이 있나요?', '요즘 일과 취미는 어떻게 지내세요?'];

const PAL_OFFICE = [0x2c4875, 0xc9a87c, 0x4a5160, 0x4a6d96, 0xb8aa98, 0x354d63];
const PAL_TRENDY = [0x6b805e, 0x486e96, 0x9c4b52, 0xd8cfc2, 0x3d7362, 0x7b638a];
const PAL_PARK   = [0x3d8fa3, 0x6b9478, 0xc26352, 0x526070, 0xd1b37c];
const PAL_SENIOR = [0x945d5d, 0xc4a67d, 0x3f737d, 0x858a99, 0xa18468];
const OFFICE_GU  = /강남구|서초구|영등포구|중구|종로구|송파구/;
const TRENDY_GU  = /마포구|성동구|용산구|광진구/;
const KEY_STORE  = 'seoulsim.nim.key';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const segD = (x, z, ax, az, bx, bz) => {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
  const t = l2 ? clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1) : 0;
  return Math.hypot(x - ax - t * dx, z - az - t * dz);
};
const shortOcc = s => {
  const t = String(s || '동네 주민').replace(/^그 외\s*/, '');
  return t.length > 14 ? t.slice(0, 14) + '…' : t;
};

function pickAttireHex(npc) {
  const h = hashString(npc.uuid || npc.displayName);
  const pal = npc.age >= 65 ? PAL_SENIOR
    : /공원|산책|운동/.test(npc.hobbies_and_interests || '') && h % 3 === 0 ? PAL_PARK
      : OFFICE_GU.test(npc.districtShort || '') ? PAL_OFFICE
        : TRENDY_GU.test(npc.districtShort || '') ? PAL_TRENDY : PAL_OFFICE;
  return pal[h % pal.length];
}

function makeCitizenMaterial(uN) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.74, metalness: 0.04 });
  mat.onBeforeCompile = sh => {
    sh.uniforms.uN = uN;
    sh.vertexShader = sh.vertexShader.replace(
      '#include <color_vertex>',
      `vColor = vec4(1.0);
      vec3 bc = color;
      #ifdef USE_INSTANCING_COLOR
        float coat = step(0.60, bc.r) * step(bc.r, bc.b);
        float pants = step(0.10, position.y) * step(position.y, 0.85) * step(0.04, bc.r) * step(bc.r, 0.25) * step(bc.r, bc.b);
        bc = mix(bc, bc * instanceColor.rgb, coat);
        bc = mix(bc, mix(bc, instanceColor.rgb * 0.42, 0.30), pants);
      #endif
      vColor.rgb = bc;`
    );
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uN;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(0.20, 0.18, 0.14) * uN;');
  };
  return mat;
}

export function createNpcManager({
  scene, manifest, heightAt, coverAt, streamer, coll, st, env, weather, isLowSpec, onToast,
}) {
  const { lat: oLat, lon: oLon, kx, kz } = manifest.origin;
  const toX = lo => (lo - oLon) * kx;
  const toZ = la => -(la - oLat) * kz;
  const toLat = z => +(oLat - z / kz).toFixed(6);
  const toLon = x => +(oLon + x / kx).toFixed(6);

  const uN = { value: 0 };
  const citizenMat = makeCitizenMaterial(uN);
  const ringGeo = new THREE.TorusGeometry(0.11, 0.014, 6, 20);
  ringGeo.rotateX(Math.PI / 2 + 0.28);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8, transparent: true, opacity: 0.8, depthWrite: false,
  });
  const ringMesh = new THREE.Mesh(ringGeo, ringMat);
  ringMesh.name = 'seoul-npc-indicator';
  ringMesh.visible = false;
  ringMesh.frustumCulled = true;

  let citizenGeo = null;
  let citizenMesh = null;
  let citizens = [];
  let active = [];
  let nearest = null;
  let selected = null;
  let ready = false;
  let disposed = false;
  let drawerOpen = false;
  let lastPX = 1e9, lastPZ = 1e9, lastKey = '', recheckT = 0, simT = 0;

  // Per-citizen cognition caches & session telemetry
  const memMap = new Map();
  const chatMap = new Map();
  const traceLog = [];
  const hvr = { total: 0, viol: 0 };
  let relMode = 'adult';
  const cfg = {
    tier: 'tier0',
    endpoint: 'http://localhost:8000/v1',
    model: 'nvidia/NVIDIA-Nemotron-3-Nano-30B-A3B',
  };

  // Zero-GC scratch objects
  const m4 = new THREE.Matrix4();
  const q4 = new THREE.Quaternion();
  const eu = new THREE.Euler(0, 0, 0, 'YXZ');
  const vPos = new THREE.Vector3();
  const vScl = new THREE.Vector3();
  const tmpCol = new THREE.Color();

  // DOM overlay: proximity pill + bilingual split Research Inspector drawer
  const promptEl = document.createElement('button');
  promptEl.id = 'npc-prompt';
  promptEl.type = 'button';
  promptEl.onclick = () => { if (nearest) openDrawer(nearest.npc.uuid); };

  const drawerEl = document.createElement('div');
  drawerEl.id = 'npc-drawer';
  drawerEl.innerHTML = `<div class="npc-shell" role="dialog" aria-label="SeoulSim Citizen Inspector">
    <div class="npc-hdr">
      <div class="npc-id"><h2 id="ni-name">—</h2><span class="meta" id="ni-meta"></span><span class="npc-pill" id="ni-act"></span></div>
      <div class="npc-hdr-r"><select id="ni-pick" aria-label="Citizen selector"></select><button id="ni-close" type="button">✕ 닫기 (Esc)</button></div>
    </div>
    <div class="npc-body">
      <div class="npc-pane">
        <div class="npc-bar">
          <span class="npc-pill" id="ni-reg">L1 해요체</span>
          <span class="npc-pill ok" id="ni-hvr">✓ HVR 0%</span>
          <span class="npc-pill" id="ni-tier">Tier 0 Offline</span>
          <select id="ni-rel" aria-label="Interlocutor register">${INTERLOCUTORS.map(x => `<option value="${x.id}">${x.label}</option>`).join('')}</select>
        </div>
        <div class="npc-chat" id="ni-chat"></div>
        <div class="npc-starters" id="ni-st">${STARTERS.map(s => `<button type="button">${s}</button>`).join('')}</div>
        <form class="npc-form" id="ni-form"><input id="ni-in" autocomplete="off" placeholder="한국어 또는 영어로 질문해 보세요… (Ask in KO/EN)" maxlength="240" /><button type="submit">전송</button></form>
        <details class="npc-cfg">
          <summary>⚡ NVIDIA Nemotron Live Endpoint (Tier 0 / vLLM / NIM)</summary>
          <div class="npc-cfg-grid">
            <label>Inference Tier<select id="ni-c-tier"><option value="tier0">Tier 0 Offline (Deterministic)</option><option value="tier1">Tier 1 Local vLLM / SGLang</option><option value="tier2">Tier 2 NVIDIA NIM (BYOK)</option></select></label>
            <label>Model ID<input id="ni-c-model" value="${cfg.model}" /></label>
            <label>OpenAI-Compat Endpoint<input id="ni-c-url" value="${cfg.endpoint}" /></label>
            <label>API Key (sessionStorage only)<input id="ni-c-key" type="password" placeholder="nvapi-… (optional)" /></label>
          </div>
        </details>
      </div>
      <div class="npc-pane">
        <div class="npc-bar">
          <span class="npc-pill audit">✓ arXiv:2606.12433v1 Joint-Audit</span>
          <span class="npc-pill">NPK CC-BY-4.0</span>
        </div>
        <div class="npc-sec">Nemotron-Personas-Korea Profile</div>
        <dl class="npc-kv" id="ni-kv"></dl>
        <div class="npc-bio" id="ni-bio"></div>
        <div class="npc-sec">MemoryStream · Top Retrieved Episodic Memories</div>
        <ul class="npc-mems" id="ni-mems"></ul>
        <div class="npc-foot">
          <span id="ni-stat">Trace: 0 events</span>
          <button id="ni-exp" type="button">⬇ JSONL 내보내기</button>
        </div>
      </div>
    </div>
  </div>`;
  document.body.append(promptEl, drawerEl);

  const q = id => drawerEl.querySelector('#' + id);
  const elName = q('ni-name'), elMeta = q('ni-meta'), elAct = q('ni-act'), elPick = q('ni-pick');
  const elReg = q('ni-reg'), elHvr = q('ni-hvr'), elTier = q('ni-tier'), elRel = q('ni-rel');
  const elChat = q('ni-chat'), elIn = q('ni-in'), elKv = q('ni-kv'), elBio = q('ni-bio');
  const elMems = q('ni-mems'), elStat = q('ni-stat');
  const elCTier = q('ni-c-tier'), elCModel = q('ni-c-model'), elCUrl = q('ni-c-url'), elCKey = q('ni-c-key');

  try { elCKey.value = sessionStorage.getItem(KEY_STORE) || ''; } catch {}
  q('ni-close').onclick = () => closeDrawer();
  drawerEl.onclick = e => { if (e.target === drawerEl) closeDrawer(); };
  elPick.onchange = () => { const c = citizens.find(x => x.uuid === elPick.value); if (c) selectCitizen(c); };
  elRel.onchange = () => { relMode = elRel.value; renderInspector(); };
  elCTier.onchange = () => {
    cfg.tier = elCTier.value;
    if (cfg.tier === 'tier1' && /nvidia\.com/.test(elCUrl.value)) elCUrl.value = 'http://localhost:8000/v1';
    if (cfg.tier === 'tier2' && /localhost|127\.0\.0\.1/.test(elCUrl.value)) elCUrl.value = 'https://integrate.api.nvidia.com/v1';
    cfg.endpoint = elCUrl.value.trim();
    renderInspector();
  };
  elCModel.onchange = () => { cfg.model = elCModel.value.trim() || cfg.model; };
  elCUrl.onchange = () => { cfg.endpoint = elCUrl.value.trim() || cfg.endpoint; };
  elCKey.onchange = () => {
    try {
      if (elCKey.value.trim()) sessionStorage.setItem(KEY_STORE, elCKey.value.trim());
      else sessionStorage.removeItem(KEY_STORE);
    } catch {}
  };
  q('ni-st').onclick = e => { if (e.target.tagName === 'BUTTON') void sendUtterance(e.target.textContent); };
  q('ni-form').onsubmit = e => { e.preventDefault(); const v = elIn.value.trim(); if (v) { elIn.value = ''; void sendUtterance(v); } };
  q('ni-exp').onclick = () => exportJsonl();

  function getMemory(npc) {
    let ms = memMap.get(npc.uuid);
    if (ms) return ms;
    ms = new MemoryStream({ maxMemories: 40 });
    const now = Date.now();
    const home = npc.anchors?.home, work = npc.anchors?.work, leis = npc.anchors?.leisure;
    ms.add({ text: `${home?.label || npc.districtShort} ${npc.housing_type || '주택'} 거주 (${npc.family_type || '가구'})`, timestamp: now - 7200_000, importance: 0.68, lat: home?.lat, lon: home?.lon, tags: [npc.districtShort, '거주'] });
    ms.add({ text: `${work?.label || npc.districtShort}에서 ${npc.occupation || '일상'} 활동, 취미: ${String(npc.hobbies_and_interests || '산책').slice(0, 38)}`, timestamp: now - 3600_000, importance: 0.74, lat: work?.lat, lon: work?.lon, tags: [npc.occupation || '일상', '취미'] });
    if (leis) ms.add({ text: `여가 시간에는 ${leis.label} 주변을 자주 산책함`, timestamp: now - 1800_000, importance: 0.62, lat: leis.lat, lon: leis.lon, tags: [leis.label, '여가'] });
    memMap.set(npc.uuid, ms);
    return ms;
  }

  function currentWorldCtx(npc) {
    const todId = env?.tod || 'noon';
    const wMode = weather?.mode === 'rain' ? 'rain' : 'clear';
    const todHour = TOD_H[todId] ?? 12.5;
    const sched = scheduleActivity(npc, todHour, wMode);
    const agent = active.find(a => a.npc.uuid === npc.uuid);
    const lat = agent ? toLat(agent.z) : (sched.target?.lat ?? oLat);
    const lon = agent ? toLon(agent.x) : (sched.target?.lon ?? oLon);
    return {
      todId, todHour, weather: wMode, activity: sched.activity, sched,
      placeLabel: sched.target?.label || npc.districtShort,
      nearbyLandmark: npc.anchors?.shelter?.label || sched.target?.label || npc.districtShort,
      lat, lon,
    };
  }

  function currentInterlocutor(npc) {
    const p = INTERLOCUTORS.find(x => x.id === relMode) || INTERLOCUTORS[0];
    return { age: p.age ?? npc.age, relation: p.relation, familiarity: p.familiarity, setting: p.setting };
  }

  function pushTrace(rec) {
    traceLog.push({ ts: new Date().toISOString(), ...rec });
    if (traceLog.length > 500) traceLog.shift();
    if (elStat) elStat.textContent = `Trace: ${traceLog.length} events · HVR ${hvr.total ? ((hvr.viol / hvr.total) * 100).toFixed(1) : '0.0'}%`;
  }

  function exportJsonl() {
    const lines = traceLog.map(r => JSON.stringify(r)).join('\n') + '\n';
    const blob = new Blob([lines], { type: 'application/x-ndjson;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'seoulsim-live-trace.jsonl';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    onToast?.(`⬇ JSONL 내보내기 완료 (${traceLog.length}건)`);
  }

  function renderInspector(queryText = '') {
    if (!selected) return;
    const npc = selected;
    const ctx = currentWorldCtx(npc);
    const inter = currentInterlocutor(npc);
    const reg = selectHonorificRegister(npc, inter, { setting: inter.setting });

    elName.textContent = `${npc.displayName} (${npc.age}세 · ${npc.sex})`;
    elMeta.textContent = `${npc.districtShort} · ${npc.occupation || '주민'}`;
    elAct.textContent = `${ctx.weather === 'rain' ? '☔ ' : ''}${ACT_KO[ctx.activity] || ctx.activity}`;
    elReg.textContent = `${reg.level} ${reg.nameKo}`;
    const rate = hvr.total ? ((hvr.viol / hvr.total) * 100).toFixed(1) : '0';
    elHvr.textContent = hvr.viol === 0 ? `✓ HVR 0%` : `⚠ HVR ${rate}%`;
    elHvr.className = `npc-pill ${hvr.viol === 0 ? 'ok' : 'warn'}`;
    elTier.textContent = cfg.tier === 'tier0' ? 'Tier 0 Offline' : cfg.tier === 'tier1' ? 'Tier 1 vLLM' : 'Tier 2 NIM';

    elKv.innerHTML = [
      ['자치구 / District', `${npc.districtShort} (${ctx.lat.toFixed(4)}, ${ctx.lon.toFixed(4)})`],
      ['직업 / Occupation', npc.occupation || '—'],
      ['학력 / Education', `${npc.education_level || '—'}${npc.bachelors_field && npc.bachelors_field !== '해당없음' ? ` (${npc.bachelors_field})` : ''}`],
      ['주거 / Housing', `${npc.housing_type || '—'} · ${npc.family_type || '—'}`],
      ['현재 위치 / Anchor', `${ctx.placeLabel}`],
      ['대피역 / Shelter', `${npc.anchors?.shelter?.label || '—'}`],
    ].map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('');
    elBio.textContent = [npc.persona, npc.hobbies_and_interests].filter(Boolean).join(' ');

    const ms = getMemory(npc);
    const top = ms.retrieve({ query: queryText || ctx.placeLabel, now: Date.now(), lat: ctx.lat, lon: ctx.lon, topK: 4 });
    elMems.innerHTML = top.map(r =>
      `<li><span class="sc">${r.score.toFixed(3)}</span>${esc(r.memory.text)}</li>`
    ).join('');

    const msgs = chatMap.get(npc.uuid) || [];
    elChat.innerHTML = msgs.map(m =>
      `<div class="npc-msg${m.role === 'user' ? ' user' : ''}">${esc(m.text)}${m.tag ? `<span class="tag">${esc(m.tag)}</span>` : ''}</div>`
    ).join('');
    elChat.scrollTop = elChat.scrollHeight;
    elStat.textContent = `Trace: ${traceLog.length} events · HVR ${hvr.total ? ((hvr.viol / hvr.total) * 100).toFixed(1) : '0.0'}%`;
  }

  async function sendUtterance(text) {
    if (!selected || disposed) return;
    const npc = selected;
    const ctx = currentWorldCtx(npc);
    const inter = currentInterlocutor(npc);
    const ms = getMemory(npc);
    const now = Date.now();
    const msgs = chatMap.get(npc.uuid) || [];
    msgs.push({ role: 'user', text });
    chatMap.set(npc.uuid, msgs);
    renderInspector(text);

    let apiKey = '';
    try { apiKey = sessionStorage.getItem(KEY_STORE) || ''; } catch {}
    const bridge = new NemotronBridge({
      tier: cfg.tier, endpoint: cfg.endpoint, model: cfg.model, apiKey, timeoutMs: 7000,
    });
    const retrieved = ms.retrieve({ query: text, now, lat: ctx.lat, lon: ctx.lon, topK: 4 });
    const res = await bridge.generateDialogue({
      npc, interlocutor: inter, worldCtx: { ...ctx, setting: inter.setting }, memories: retrieved, userUtterance: text,
    });
    if (disposed) return;

    hvr.total++;
    if (!res.compliance.compliant) hvr.viol++;
    ms.add({ text: `대화: "${text.slice(0, 48)}" → "${res.reply.slice(0, 56)}"`, timestamp: Date.now(), importance: 0.86, lat: ctx.lat, lon: ctx.lon, tags: [ctx.placeLabel, res.honorific.level] });
    const tag = `${res.honorific.level} ${res.honorific.nameKo} · ${res.compliance.compliant ? '✓ HVR 0%' : '⚠ ' + res.compliance.violation} · ${res.tierUsed}${res.fallbackUsed ? ' (fallback)' : ''}`;
    msgs.push({ role: 'npc', text: res.reply, tag });
    pushTrace({
      type: 'dialogue', uuid: npc.uuid, district: npc.districtShort, lat: ctx.lat, lon: ctx.lon,
      activity: ctx.activity, weather: ctx.weather, tod: ctx.todId,
      tierUsed: res.tierUsed, fallbackUsed: res.fallbackUsed,
      expectedRegister: res.honorific.level, detectedRegister: res.compliance.detectedLevel,
      compliant: res.compliance.compliant, injectionDetected: res.injectionDetected,
    });
    renderInspector(text);
  }

  function populatePicker() {
    const px = st?.pos?.x || 0, pz = st?.pos?.z || 0;
    const sorted = citizens.map(c => {
      const a = active.find(x => x.npc.uuid === c.uuid);
      const x = a ? a.x : toX(c.anchors.home.lon), z = a ? a.z : toZ(c.anchors.home.lat);
      return { c, d: Math.hypot(x - px, z - pz) };
    }).sort((a, b) => a.d - b.d).slice(0, 24);
    elPick.innerHTML = sorted.map(({ c, d }) =>
      `<option value="${c.uuid}">${esc(c.displayName)} (${c.districtShort} · ${d < 1000 ? Math.round(d) + 'm' : (d / 1000).toFixed(1) + 'km'})</option>`
    ).join('');
  }

  function selectCitizen(npc) {
    selected = npc;
    if (elPick.value !== npc.uuid) {
      if (![...elPick.options].some(o => o.value === npc.uuid)) {
        const opt = document.createElement('option');
        opt.value = npc.uuid; opt.textContent = `${npc.displayName} (${npc.districtShort})`;
        elPick.prepend(opt);
      }
      elPick.value = npc.uuid;
    }
    const msgs = chatMap.get(npc.uuid);
    if (!msgs || !msgs.length) {
      chatMap.set(npc.uuid, []);
      void sendUtterance('안녕하세요, 오늘 서울 날씨가 어때요?');
    } else {
      renderInspector();
    }
  }

  function openDrawer(uuid) {
    if (disposed || !citizens.length) return false;
    document.exitPointerLock?.();
    populatePicker();
    const target = (uuid && citizens.find(c => c.uuid === uuid))
      || nearest?.npc
      || active[0]?.npc
      || citizens.find(c => c.uuid === elPick.value)
      || citizens[0];
    drawerOpen = true;
    drawerEl.classList.add('open');
    promptEl.style.display = 'none';
    pushTrace({ type: 'interact', uuid: target.uuid, district: target.districtShort, tod: env?.tod || 'noon' });
    selectCitizen(target);
    return true;
  }

  function closeDrawer() {
    drawerOpen = false;
    drawerEl.classList.remove('open');
  }

  // Sidewalk & park zero-conflict placement solver
  function resolveSpot(npc, ax, az, segs, placed) {
    const h = hashString(npc.uuid || npc.displayName);
    const isClear = (x, z, rPad = 0.52) => {
      if (coll.roofAt(x, z, 1e9) > -1e8 || coverAt(x, z) === 3) return false;
      for (let i = 0; i < segs.length; i++) {
        const s = segs[i];
        if (Math.abs((s.ax + s.bx) * 0.5 - x) > 95 || Math.abs((s.az + s.bz) * 0.5 - z) > 95) continue;
        if (segD(x, z, s.ax, s.az, s.bx, s.bz) - s.w * 0.5 < rPad) return false;
      }
      return true;
    };
    const far = (x, z) => {
      for (let i = 0; i < placed.length; i++) if (Math.hypot(placed[i][0] - x, placed[i][1] - z) < 2.2) return false;
      return true;
    };

    // 1. Prefer granite sidewalk alongside nearby c <= 4 road (unless deep inside park)
    const nearR = [];
    for (let i = 0; i < segs.length; i++) {
      const s = segs[i];
      if (s.c > 4 || s.bridge) continue;
      const d = segD(ax, az, s.ax, s.az, s.bx, s.bz);
      if (d < 68) nearR.push([d, s]);
    }
    nearR.sort((a, b) => a[0] - b[0]);
    const sideOrder = (h & 1) ? [1, -1] : [-1, 1];
    const baseAl = ((h % 9) - 4) * 3.5;

    for (let ni = 0; ni < Math.min(8, nearR.length); ni++) {
      const s = nearR[ni][1];
      const dx = s.bx - s.ax, dz = s.bz - s.az, L = Math.hypot(dx, dz);
      if (L < 4) continue;
      const tx = dx / L, tz = dz / L;
      const t0 = clamp(((ax - s.ax) * dx + (az - s.az) * dz) / (L * L), 0.1, 0.9);
      const fx = s.ax + dx * t0, fz = s.az + dz * t0;
      for (const sd of sideOrder) {
        const nx = tz * sd, nz = -tx * sd;
        for (const lat of [1.55, 2.15, 1.15, 2.7]) {
          for (const al of [baseAl, baseAl + 7, baseAl - 7, 0, 12, -12]) {
            const cx = fx + tx * al + nx * (s.w * 0.5 + lat);
            const cz = fz + tz * al + nz * (s.w * 0.5 + lat);
            if (!far(cx, cz) || !isClear(cx, cz, 0.45)) continue;
            // Find patrol endpoint along same sidewalk
            let ex = cx, ez = cz;
            for (const step of [22, -22, 14, -14, 8, -8]) {
              const px = cx + tx * step, pz = cz + tz * step;
              if (isClear(px, pz, 0.45) && isClear((cx + px) * 0.5, (cz + pz) * 0.5, 0.45)) { ex = px; ez = pz; break; }
            }
            return { p0x: cx, p0z: cz, p1x: ex, p1z: ez, swLift: SW_Y[s.c] || 0, yaw: Math.atan2(ex - cx || tx, ez - cz || tz) };
          }
        }
      }
    }

    // 2. Open park / plaza ground fallback (e.g. Yeouido Park lawn/trails)
    const a0 = ((h % 360) * Math.PI) / 180;
    for (const r of [0, 5, 10, 16, 24, 34]) {
      for (let k = 0; k < (r ? 8 : 1); k++) {
        const a = a0 + k * 0.7854;
        const cx = ax + Math.cos(a) * r, cz = az + Math.sin(a) * r;
        if (!far(cx, cz) || !isClear(cx, cz, 1.0)) continue;
        let ex = cx, ez = cz;
        for (let m = 0; m < 4; m++) {
          const da = a0 + m * 1.57, px = cx + Math.cos(da) * 14, pz = cz + Math.sin(da) * 14;
          if (isClear(px, pz, 1.0) && isClear((cx + px) * 0.5, (cz + pz) * 0.5, 1.0)) { ex = px; ez = pz; break; }
        }
        return { p0x: cx, p0z: cz, p1x: ex, p1z: ez, swLift: 0, yaw: Math.atan2(ex - cx || 1, ez - cz) };
      }
    }
    return null;
  }

  function refreshActive(px, pz, tod, weatherMode) {
    if (!ready || disposed) return;
    const todHour = TOD_H[tod] ?? 12.5;
    const wKey = weatherMode === 'rain' ? 'rain' : 'clear';
    const segs = streamer.roadSegsAround?.(px, pz, 380, 5) || [];
    const prevById = new Map(active.map(a => [a.npc.uuid, a]));

    const cands = [];
    for (let i = 0; i < citizens.length; i++) {
      const npc = citizens[i];
      const sched = scheduleActivity(npc, todHour, wKey);
      const ax = toX(sched.target.lon), az = toZ(sched.target.lat);
      const d = Math.hypot(ax - px, az - pz);
      if (d <= VIEW_R) cands.push({ npc, sched, ax, az, d });
    }
    cands.sort((a, b) => a.d - b.d);

    const next = [];
    const placed = [];
    for (let i = 0; i < cands.length && next.length < MAX_VIS; i++) {
      const { npc, sched, ax, az } = cands[i];
      const prev = prevById.get(npc.uuid);
      if (prev && prev.anchorLabel === sched.target.label && prev.hasSegs >= (segs.length > 0 ? 1 : 0)) {
        prev.sched = sched;
        next.push(prev);
        placed.push([prev.x, prev.z]);
        continue;
      }
      const spot = resolveSpot(npc, ax, az, segs, placed);
      if (!spot) continue;
      placed.push([spot.p0x, spot.p0z]);
      const h = hashString(npc.uuid);
      const isF = npc.sex === '여자';
      const hScale = (isF ? 0.945 : 0.985) + ((h % 13) / 13) * 0.06 - (npc.age >= 68 ? 0.025 : 0);
      const tInit = ((h % 100) / 100);
      next.push({
        npc, sched, anchorLabel: sched.target.label, hasSegs: segs.length > 0 ? 1 : 0,
        ...spot,
        x: spot.p0x + (spot.p1x - spot.p0x) * tInit,
        z: spot.p0z + (spot.p1z - spot.p0z) * tInit,
        dir: (h & 2) ? 1 : -1,
        phase: (h % 628) / 100,
        hScale, wScale: hScale * (isF ? 0.94 : 1.0),
        colorHex: pickAttireHex(npc),
      });
    }
    active = next;
    lastPX = px; lastPZ = pz; lastKey = `${tod}:${wKey}`;
  }

  function update(dt, playerPos, tod = 'noon', weatherMode = 'clear') {
    if (disposed || !ready || !citizenMesh) return;
    if (isLowSpec?.()) {
      citizenMesh.visible = false;
      ringMesh.visible = false;
      promptEl.style.display = 'none';
      return;
    }
    const px = playerPos.x, pz = playerPos.z;
    uN.value = tod === 'night' ? 1 : tod === 'sunset' ? 0.35 : 0;
    const key = `${tod}:${weatherMode === 'rain' ? 'rain' : 'clear'}`;
    recheckT += dt;
    if (key !== lastKey || Math.hypot(px - lastPX, pz - lastPZ) > 35 || (recheckT > 2.0 && active.some(a => !a.hasSegs))) {
      recheckT = 0;
      refreshActive(px, pz, tod, weatherMode);
    }

    simT += dt;
    let vis = 0, bestA = null, bestD = Infinity;
    for (let i = 0; i < active.length && vis < MAX_VIS; i++) {
      const a = active[i];
      const dp = Math.hypot(a.x - px, a.z - pz);
      const tx = a.dir > 0 ? a.p1x : a.p0x;
      const tz = a.dir > 0 ? a.p1z : a.p0z;
      const rem = Math.hypot(tx - a.x, tz - a.z);
      const talking = drawerOpen && selected?.uuid === a.npc.uuid;
      const pause = talking || dp < 4.0;
      let moving = false;

      if (!pause && rem > 0.35) {
        const step = Math.min(rem, (a.sched.speedMps || 1.15) * 0.85 * dt);
        const dx = (tx - a.x) / rem, dz = (tz - a.z) / rem;
        a.x += dx * step; a.z += dz * step;
        const tgtYaw = Math.atan2(dx, dz);
        const dy = Math.atan2(Math.sin(tgtYaw - a.yaw), Math.cos(tgtYaw - a.yaw));
        a.yaw += dy * Math.min(1, dt * 6);
        a.phase += dt * 5.8;
        moving = true;
      } else if (!pause && Math.hypot(a.p1x - a.p0x, a.p1z - a.p0z) > 1.0) {
        a.dir = -a.dir;
      } else if (dp < 6.0 || talking) {
        const tgtYaw = Math.atan2(px - a.x, pz - a.z);
        const dy = Math.atan2(Math.sin(tgtYaw - a.yaw), Math.cos(tgtYaw - a.yaw));
        a.yaw += dy * Math.min(1, dt * 5);
      }

      const gy = heightAt(a.x, a.z) + a.swLift;
      const bob = moving ? Math.abs(Math.sin(a.phase)) * 0.024 : 0;
      eu.set(moving ? 0.032 : 0, a.yaw, moving ? Math.sin(a.phase) * 0.028 : 0);
      q4.setFromEuler(eu);
      vPos.set(a.x, gy + bob, a.z);
      vScl.set(a.wScale, a.hScale, a.wScale);
      m4.compose(vPos, q4, vScl);
      citizenMesh.setMatrixAt(vis, m4);
      citizenMesh.setColorAt(vis, tmpCol.setHex(a.colorHex));
      a.y = gy;
      if (dp < bestD) { bestD = dp; bestA = a; }
      vis++;
    }

    citizenMesh.count = vis;
    citizenMesh.visible = vis > 0;
    if (vis > 0) {
      citizenMesh.instanceMatrix.needsUpdate = true;
      if (citizenMesh.instanceColor) citizenMesh.instanceColor.needsUpdate = true;
    }

    nearest = bestD <= 28 ? bestA : null;
    if (nearest) {
      ringMesh.position.set(nearest.x, (nearest.y ?? heightAt(nearest.x, nearest.z)) + 1.92 * nearest.hScale + Math.sin(simT * 3.0) * 0.035, nearest.z);
      ringMesh.rotation.y = simT * 1.4;
      ringMesh.visible = true;
    } else {
      ringMesh.visible = false;
    }

    if (bestA && bestD <= 14 && !drawerOpen) {
      const c = bestA.npc;
      promptEl.innerHTML = `<kbd>E</kbd>💬 ${esc(c.displayName)} (${c.age}세 · ${esc(c.districtShort)} · ${esc(shortOcc(c.occupation))}) 대화 · 연구 인스펙터`;
      promptEl.style.display = 'block';
    } else {
      promptEl.style.display = 'none';
    }
  }

  function dispose() {
    disposed = true;
    ready = false;
    closeDrawer();
    if (citizenMesh) { scene.remove(citizenMesh); citizenMesh.dispose?.(); citizenMesh = null; }
    scene.remove(ringMesh);
    if (citizenGeo) { citizenGeo.dispose(); citizenGeo = null; }
    citizenMat.dispose();
    ringGeo.dispose();
    ringMat.dispose();
    promptEl.remove();
    drawerEl.remove();
    active.length = 0;
    memMap.clear();
    chatMap.clear();
  }

  const readyPromise = Promise.all([
    loadGlbGeometries(assetUrl('models/seoul-citizen.glb')),
    fetch('data/npc/seoul-citizens.json').then(r => {
      if (!r.ok) throw new Error('seoul-citizens.json HTTP ' + r.status);
      return r.json();
    }),
  ]).then(([geoms, data]) => {
    const [g, ...rest] = Object.values(geoms);
    rest.forEach(x => x.dispose());
    if (disposed) { g?.dispose(); return; }
    citizenGeo = g;
    citizens = Array.isArray(data?.citizens) ? data.citizens : [];
    citizenMesh = new THREE.InstancedMesh(citizenGeo, citizenMat, MAX_VIS);
    citizenMesh.name = 'seoul-citizens';
    citizenMesh.count = 0;
    citizenMesh.frustumCulled = true;
    citizenMesh.castShadow = true;
    citizenMesh.receiveShadow = true;
    citizenMesh.visible = false;
    citizenMesh.setColorAt(0, tmpCol.setHex(0x203454));
    scene.add(citizenMesh, ringMesh);
    ready = true;
    if (st?.pos) {
      refreshActive(st.pos.x, st.pos.z, env?.tod || 'noon', weather?.mode || 'clear');
      update(0.016, st.pos, env?.tod || 'noon', weather?.mode || 'clear');
    }
  });

  return {
    readyPromise,
    get open() { return drawerOpen; },
    get citizens() { return citizens; },
    get active() { return active; },
    get nearest() { return nearest; },
    get trace() { return traceLog; },
    openDrawer,
    closeDrawer,
    interactNearest: () => openDrawer(nearest?.npc?.uuid),
    sendUtterance,
    setInterlocutor: id => { relMode = id; elRel.value = id; renderInspector(); },
    exportJsonl,
    refresh: () => st?.pos && refreshActive(st.pos.x, st.pos.z, env?.tod || 'noon', weather?.mode || 'clear'),
    update,
    dispose,
  };
}
