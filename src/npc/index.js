import * as THREE from '../three-ns.js';
import { DataTexture, RGBAFormat, FloatType, NearestFilter } from 'three';
import { assetUrl } from '../streamer.js';
import { loadGlbGeometries } from '../glb-lite.js';
import {
  MemoryStream, NemotronBridge, selectHonorificRegister, hashString, HONORIFIC_REGISTERS,
  setNpcTemplates, fmtTpl, fmtClk, fmtA, selectSpawnRoster, computeSpawnWeight, SocialEngine, applyWorldEvents, cl, mkO, mkE, pickCitizenArchetype,
} from './core.js';
import './npc.css';

const { hypot: hy, min, max, sin, cos, atan2 } = Math;
const MAX_VIS = 64, CORE_VIS = 14, CROWD_MAX = 44, KEY = 'seoulsim.nim.key';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
const mkEl = (t, p) => Object.assign(document.createElement(t), p);
const segD = (x, z, s) => { const dx = s.bx - s.ax, dz = s.bz - s.az, l2 = dx * dx + dz * dz, t = l2 ? cl(((x - s.ax) * dx + (z - s.az) * dz) / l2, 0, 1) : 0; return hy(x - s.ax - t * dx, z - s.az - t * dz); };
const turn = (a, dx, dz, k) => { const ty = atan2(dx, dz); a.yaw += atan2(sin(ty - a.yaw), cos(ty - a.yaw)) * k; };
const getKey = () => { try { return sessionStorage.getItem(KEY) || ''; } catch { return ''; } };

export function createNpcManager({
  scene, manifest, heightAt, coverAt, streamer, coll, st, env, weather, isLowSpec, onToast,
}) {
  const { lat: oLat, lon: oLon, kx, kz } = manifest.origin, uN = { value: 0 }, uB = { value: null };
  const toX = lo => (lo - oLon) * kx, toZ = la => -(la - oLat) * kz;
  const ringGeo = new THREE.TorusGeometry(0.11, 0.014, 6, 20).rotateX(1.85);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85, depthWrite: false });
  const ringMesh = Object.assign(new THREE.Mesh(ringGeo, ringMat), { name: 'seoul-npc-indicator', visible: false });

  let cMat, boneTex = null, citizens = [], active = [], crowd = [], nearest = null, sel = null, open = false, ready = false, disposed = false;
  let lastPX = 1e9, lastPZ = 1e9, lastKey = '', activeGu = '', hadSegs = 0, recheckT = 0, simT = 0;
  let T, ui, relMode = 'adult', cfg = {}, rainShock = false, speedMult = 1, simClockH = null, socClk = 0, socAcc = 0, evAcc = 0, tickT = 0, bubCd = 0, bubAg = null, quietMode = true, lastRegime = '', spawnInfo = null;

  const slots = new Map(), guMap = new Map(), guC = [], social = new SocialEngine({ seed: 2026 }), memMap = new Map(), chatMap = new Map(), traceLog = [], hvr = [0, 0];
  const o3 = new THREE.Object3D(), tmpCol = new THREE.Color(), accCol = new THREE.Color(), projV = new THREE.Vector3();
  o3.rotation.order = 'YXZ';

  const [promptEl, tickerEl, drawerEl] = [['button', 'npc-prompt'], ['div', 'npc-ticker'], ['div', 'npc-drawer']].map(([t, id]) => mkEl(t, { id }));
  promptEl.type = 'button'; promptEl.onclick = () => nearest && openDrawer(nearest.npc.uuid);
  document.body.append(promptEl, tickerEl, drawerEl);

  const el = id => drawerEl.querySelector('#ni-' + id), H = (id, s) => { el(id).innerHTML = s; }, f = (i, v) => fmtTpl(ui.f[i], v);
  const todOf = () => env?.tod || 'noon', effW = w => (rainShock || (w ?? weather?.mode) === 'rain' ? 'rain' : 'clear'), effH = () => (simClockH ?? (ui?.th[todOf()] ?? 12.5));
  const actIds = () => active.map(a => a.npc.uuid);
  const findNpc = u => active.find(a => a.npc.uuid === u)?.npc || citizens.find(c => c.uuid === u);
  const statTxt = () => { const t = hvr[0] + social._s[1], v = hvr[1] + social._s[2]; return f(15, [traceLog.length, t ? (v / t * 100).toFixed(1) : '0.0']); };
  const pushTrace = rec => { traceLog.push({ ts: new Date().toISOString(), ...rec }) > 600 && traceLog.shift(); open && (el('stat').textContent = statTxt()); };
  const encV = e => [esc(e.aName), esc(e.bName), e.expectedRegister, HONORIFIC_REGISTERS[e.expectedRegister]?.nameKo || '', fmtA(e.affinity), e.diffused ? f(2, [esc(e.topic)]) : '', esc(e.reply)];

  const getMem = n => memMap.get(n.uuid) || (() => {
    const ms = new MemoryStream({ maxMemories: 48 }), now = Date.now(), an = n.anchors || {}, h = (n.hobbies_and_interests || '').slice(0, 38);
    for (const [tpl, dt, imp, k] of ui.mi) if (an[k]) ms.add({ text: fmtTpl(tpl, [an[k].label, n.housing_type, n.family_type, n.occupation, h]), timestamp: now - dt, importance: imp, lat: an[k].lat, lon: an[k].lon, tags: [an[k].label] });
    return memMap.set(n.uuid, ms), ms;
  })();

  const ctxFor = n => {
    const h = effH(), w = effW(), ag = active.find(a => a.npc.uuid === n.uuid);
    const sw = ag || computeSpawnWeight(n, { todHour: h, weather: w, activeEvent: social.activeTopic }), tg = sw.target;
    return mkO(14, [todOf(), h, w, ag?.activity || T?.sp.ra[sw.regime] || 'social_chat', tg.label, n.anchors.shelter.label || tg.label, sw.spawnTag, sw.weight, +(ag ? oLat - ag.z / kz : tg.lat).toFixed(4), +(ag ? oLon + ag.x / kx : tg.lon).toFixed(4)]);
  };
  const interFor = n => { const p = ui.ir.find(x => x.id === relMode) || ui.ir[0]; return { ...p, age: p.age ?? n.age }; };

  const exportJsonl = () => {
    const u = URL.createObjectURL(new Blob([[...traceLog, { ts: new Date().toISOString(), ...social.snapshotGraph(actIds()) }].map(r => JSON.stringify(r)).join('\n') + '\n'], { type: ui.f[19] }));
    mkEl('a', { href: u, download: ui.f[18] }).click(); setTimeout(() => URL.revokeObjectURL(u), 1e3); onToast?.(f(3, [traceLog.length + 1]));
  };

  function renderGraph() {
    const svg = el('svg'); if (!svg || !active.length) return;
    const xs = active.map(a => a.x), zs = active.map(a => a.z), x0 = min(...xs), z0 = min(...zs), dx = max(1, max(...xs) - x0), dz = max(1, max(...zs) - z0), pos = new Map(), at = social.activeTopic, C = ui.zc;
    let out = ui.f[26];
    for (const a of active) pos.set(a.npc.uuid, [+(14 + (a.x - x0) / dx * 152).toFixed(1), +(12 + (a.z - z0) / dz * 72).toFixed(1), a]);
    for (const e of social.edges.values()) { const p = pos.get(e.a), q = pos.get(e.b); if (p && q) out += f(27, [p[0], p[1], q[0], q[1], e.sharedTopics?.length ? C.tp : C.e, (0.7 + cl((e.affinity + 1) * 0.9, 0, 1.8)).toFixed(1)]); }
    for (const [u, [px, py, a]] of pos) {
      const s = sel?.uuid === u, c = a.talkT > 0 ? C.t : a.specT > 0 ? C.r : at && social.hasTopic(u, at) ? C.tp : (C[a.zone] || C.residential);
      out += f(28, [px, py, s ? 4.4 : 3.1, c, s ? C.s : C.d, s ? 1.4 : 0.8, esc(a.npc.displayName)]);
    }
    svg.innerHTML = out;
  }

  function renderSoc() {
    if (!ui || !open) return;
    const m = social.getMetrics(actIds()), sp = el('spd');
    H('soc-m', f(23, [spawnInfo?.modeLabel || '', fmtClk(effH()), active.length + crowd.length, m.edges, m.diffusionReached, m.diffusionTotal || active.length, m.clusteringProxy.toFixed(2), fmtA(m.meanAffinity), (m.npcToNpcHvr * 100).toFixed(1)]));
    H('feed', social.feed.length ? social.feed.slice(0, 4).map(e => f(8, encV(e))).join('') : ui.f[9]);
    el('rain').classList.toggle('on', rainShock); sp.textContent = `⏱️ ${speedMult}×`; sp.classList.toggle('on', speedMult > 1);
    renderGraph();
  }

  function render(q = '', ctxIn) {
    if (!sel || !ui) return;
    const n = sel, c = ctxIn || ctxFor(n), ir = interFor(n), r = selectHonorificRegister(n, ir, ir), ar = pickCitizenArchetype(n);
    const D = { ...n, ...c, ...r, archLabel: T.am?.[ar]?.[0] || ar, provLabel: n.syntheticChildCompanion ? T.ch.tag : ui.f[29], rain: c.weather === 'rain' ? '☔ ' : '', actKo: ui.ak[c.activity] || c.activity, hvrTxt: hvr[1] ? `⚠ HVR ${(hvr[1] / hvr[0] * 100).toFixed(1)}%` : ui.f[20], tierTxt: ui.tr[cfg.tier], statTxt: statTxt() };
    for (const [k, t] of ui.tx) el(k).textContent = fmtTpl(t, D);
    el('hvr').className = 'npc-pill ' + (hvr[1] ? 'warn' : 'ok');
    H('kv', ui.kv.map(([k, t]) => f(6, [k, esc(fmtTpl(t, D))])).join(''));
    H('mems', getMem(n).retrieve({ query: q || social.activeTopic || c.placeLabel, now: Date.now(), lat: c.lat, lon: c.lon, topK: 3 }).map(x => f(7, [x.score.toFixed(3), esc(x.memory.text)])).join(''));
    const ec = el('chat');
    ec.innerHTML = (chatMap.get(n.uuid) || []).map(m => f(10, [m.r ? ' user' : '', esc(m.t), m.g ? f(11, [esc(m.g)]) : ''])).join('');
    ec.scrollTop = ec.scrollHeight; renderSoc();
  }

  const injectTopic = raw => {
    const n = sel || nearest?.npc || active[0]?.npc, txt = (raw || T?.soc.tp[0] || '').trim();
    const c = n && txt && ctxFor(n), ev = c && social.injectTopic(n, txt, { now: Date.now(), memory: getMem(n), lat: c.lat, lon: c.lon, place: c.placeLabel });
    if (!ev) return null;
    pushTrace(ev); onToast?.(f(4, [n.displayName, ev.topic])); stepSocialNow(8); open && render(ev.topic); return ev;
  };
  const toggleRainShock = v => { rainShock = typeof v == 'boolean' ? v : !rainShock; st?.pos && refreshActive(st.pos.x, st.pos.z, todOf(), effW()); onToast?.(f(5, [rainShock ? 'ON' : 'OFF'])); open && render(); return rainShock; };
  const setSpeed = m => { speedMult = m === 60 ? 60 : m === 10 ? 10 : 1; simClockH = speedMult > 1 ? effH() : null; renderSoc(); return speedMult; };

  function stepSocialNow(maxDistM = 4.5, cooldownSec = 24) {
    if (!ready || active.length < 2) return [];
    const { encounters, events } = social.stepSocialTick({ agents: active, now: socClk, todHour: effH(), weather: effW(), maxDistM, cooldownSec, getMemory: getMem, maxPairs: 1 });
    events.forEach(pushTrace);
    const px = st?.pos?.x || 0, pz = st?.pos?.z || 0, walking = !st || st.mode === 'walk';
    for (const e of encounters) {
      e.sp.talkT = e.li.talkT = 5.5; e.sp.w = e.li; e.li.w = e.sp;
      const d = min(hy(e.sp.x - px, e.sp.z - pz), hy(e.li.x - px, e.li.z - pz));
      if (walking && !open && (!quietMode ? d <= 45 : (d <= 11 && bubCd <= 0))) {
        tickerEl.className = quietMode ? 'bub show' : 'show';
        tickerEl.innerHTML = quietMode ? `💬 <b>${esc(e.aName)}</b> ${esc(e.reply.slice(0, 46))}` : f(1, encV(e));
        bubAg = quietMode ? e.sp : null; tickT = quietMode ? 3.8 : 5.5; if (quietMode) bubCd = 25;
      }
    }
    encounters.length && renderSoc(); return encounters;
  }

  drawerEl.onclick = ({ target: t }) => {
    const fn = { 'ni-close': closeDrawer, 'ni-exp': exportJsonl, 'ni-inj': () => injectTopic(el('topic')?.value), 'ni-rain': toggleRainShock, 'ni-spd': () => setSpeed(speedMult < 10 ? 10 : speedMult < 60 ? 60 : 1) }[t.id];
    if (t === drawerEl) closeDrawer(); else if (fn) fn(); else if (t.tagName === 'BUTTON' && t.closest('#ni-st')) void sendUtterance(t.textContent);
  };
  drawerEl.onchange = ({ target: { id, value: v } }) => {
    const k = id.slice(3), tv = v.trim();
    if (k === 'pick') selectCitizen(findNpc(v));
    else if (k === 'rel') { relMode = v; render(); }
    else if (k === 'c-key') try { tv ? sessionStorage.setItem(KEY, tv) : sessionStorage.removeItem(KEY); } catch {}
    else if (k === 'c-tier') { cfg.tier = v; if (v > 'tier0') el('c-endpoint').value = cfg.endpoint = ui.dc[v === 'tier2' ? 'nimUrl' : 'endpoint']; render(); }
    else if (k.startsWith('c-')) cfg[k.slice(2)] = tv || cfg[k.slice(2)];
  };
  drawerEl.onsubmit = e => { e.preventDefault(); const i = el('in'), v = i?.value.trim(); if (v) { i.value = ''; void sendUtterance(v); } };

  async function sendUtterance(text) {
    if (!sel || disposed) return;
    const n = sel, c = ctxFor(n), ir = interFor(n), ms = getMem(n), msgs = chatMap.get(n.uuid) || [];
    msgs.push({ r: 1, t: text }); chatMap.set(n.uuid, msgs); render(text, c);
    const evObj = T.soc.we.slice(2).includes(c.activity) ? { name: social.activeTopic || c.placeLabel, type: c.activity } : social.activeTopic ? { name: social.activeTopic, type: 'festival' } : null;
    const res = await new NemotronBridge({ ...cfg, apiKey: getKey() }).generateDialogue({
      npc: n, interlocutor: ir, worldCtx: { ...c, setting: ir.setting, event: evObj },
      memories: ms.retrieve({ query: text, now: Date.now(), lat: c.lat, lon: c.lon, topK: 4 }), userUtterance: text,
    });
    if (disposed) return;
    const { honorific: h, compliance: cp, tierUsed, fallbackUsed, injectionDetected } = res;
    hvr[0]++; hvr[1] += !cp.compliant;
    ms.add({ text: f(17, [text.slice(0, 48), res.reply.slice(0, 56)]), timestamp: Date.now(), importance: 0.86, lat: c.lat, lon: c.lon, tags: [c.placeLabel, h.level] });
    msgs.push({ t: res.reply, g: f(16, [h.level, h.nameKo, cp.compliant ? ui.f[20] : '⚠ ' + cp.violation, tierUsed, fallbackUsed ? ui.f[21] : '']) });
    pushTrace({ ...c, ...mkO(13, [T.soc.ev[5], n.uuid, n.districtShort, tierUsed, fallbackUsed, h.level, cp.detectedLevel, cp.compliant, injectionDetected]) });
    render(text, c);
  }

  function selectCitizen(n) { if (!n) return; sel = n; el('pick').value = n.uuid; chatMap.get(n.uuid)?.length ? render() : (chatMap.set(n.uuid, []), void sendUtterance(ui.gr)); }

  function openDrawer(uuid) {
    if (disposed || !citizens.length) return false;
    document.exitPointerLock?.();
    const t = (uuid && findNpc(uuid)) || nearest?.npc || active[0]?.npc || citizens[0], seen = new Set();
    const top = [t, ...active.map(a => a.npc), ...citizens].filter(c => !seen.has(c.uuid) && seen.add(c.uuid)).slice(0, 24);
    H('pick', top.map(c => f(12, [c.uuid, esc(c.displayName), c.districtShort, active.some(a => a.npc.uuid === c.uuid) ? ' · 인근' : ''])).join(''));
    open = true; drawerEl.classList.add('open'); promptEl.style.display = 'none';
    pushTrace({ type: T.soc.ev[6], uuid: t.uuid, district: t.districtShort, tod: todOf() }); selectCitizen(t); return true;
  }
  const closeDrawer = () => { open = false; drawerEl.classList.remove('open'); };

  function resolveSpot(n, ax, az, segs, pl, lead) {
    const h = hashString(n.uuid), clr = (x, z, p) => coll.roofAt(x, z, 1e9) <= -1e8 && coverAt(x, z) !== 3 && segs.every(s => segD(x, z, s) - s.w * 0.5 >= p);
    const mk = (x, z, ux, uz, sw, p, g = 2.0) => {
      if (!pl.every(q => hy(q[0] - x, q[1] - z) >= g) || !clr(x, z, p)) return;
      const s = [14, -14, 8].find(k => clr(x + ux * k, z + uz * k, p) && clr(x + ux * k * 0.5, z + uz * k * 0.5, p)) || 0;
      return { x0: x, z0: z, x1: x + ux * s, z1: z + uz * s, ux, uz, sw, yaw: atan2(ux * (s || 1), uz * (s || 1)) };
    };
    if (lead) for (const o of [1.7, -1.7, 2.6]) { const r = mk(lead.x0 + lead.ux * o, lead.z0 + lead.uz * o, lead.ux, lead.uz, lead.sw, 0.45, 1.3); if (r) return r; }
    const sd = h & 1 ? 1 : -1;
    for (const s of segs) {
      if (s.c > 4 || s.bridge || segD(ax, az, s) > 48) continue;
      const dx = s.bx - s.ax, dz = s.bz - s.az, L = hy(dx, dz); if (L < 4) continue;
      const tx = dx / L, tz = dz / L, t0 = cl(((ax - s.ax) * dx + (az - s.az) * dz) / (L * L), 0.15, 0.85), fx = s.ax + dx * t0, fz = s.az + dz * t0;
      for (const g of [sd, -sd]) { const r = mk(fx + tz * g * (s.w * 0.5 + 2), fz - tx * g * (s.w * 0.5 + 2), tx, tz, ui.sw[s.c] || 0, 0.45); if (r) return r; }
    }
    for (let k = 0; k < 12; k++) { const a = (h % 360) * 0.0175 + k * 0.9, r = k ? 4 + k * 2 : 0, o = mk(ax + cos(a) * r, az + sin(a) * r, cos(a), sin(a), 0, 1); if (o) return o; }
  }

  function pickLocalPool(px, pz) {
    if (!guC.length) return citizens;
    const near = guC.map(g => [g.gu, hy(g.x - px, g.z - pz)]).sort((a, b) => a[1] - b[1]);
    activeGu = near[0][0];
    const pool = [...(guMap.get(near[0][0]) || []), ...(near[1] ? guMap.get(near[1][0]) || [] : []), ...(near[2] ? guMap.get(near[2][0]) || [] : [])];
    return pool.length >= 8 ? pool : citizens;
  }

  function refreshActive(px, pz, tod, wMode) {
    if (!ready || disposed) return;
    const h = effH(), wKey = effW(wMode), segs = streamer.roadSegsAround?.(px, pz, 160, 5) || [], prevM = new Map(active.map(a => [a.npc.uuid, a]));
    const pool = pickLocalPool(px, pz);
    const res = spawnInfo = selectSpawnRoster(pool, { todHour: h, weather: wKey, zoneType: 'auto', activeEvent: social.activeTopic, centerLat: +(oLat - pz / kz).toFixed(6), centerLon: +(oLon + px / kx).toFixed(6), radiusM: Infinity, limit: CORE_VIS, multiGen: true, seed: 2026 });
    const next = [], placed = [], leads = new Map(), byId = new Map(), hsSeg = +(segs.length > 0);
    for (const r of res.roster) {
      const { npc, target } = r, prev = prevM.get(npc.uuid);
      let ag;
      if (prev && hy(prev.x - px, prev.z - pz) <= 85 && hadSegs >= hsSeg && prev.regime === r.regime) {
        ag = Object.assign(prev, { spawnTag: r.spawnTag, weight: r.weight, target }); placed.push([ag.x, ag.z]);
      } else {
        const hs0 = hashString(npc.uuid), lead = (npc.guardianUuid && byId.get(npc.guardianUuid)) || (r.clusterId && leads.get(r.clusterId));
        let ax = toX(target.lon), az = toZ(target.lat);
        if (hy(ax - px, az - pz) > 68) { const ang = (hs0 % 360) * 0.01745, rad = 9 + (hs0 % 54); ax = px + cos(ang) * rad; az = pz + sin(ang) * rad; }
        const sp = resolveSpot(npc, ax, az, segs, placed, lead); if (!sp) continue;
        placed.push([sp.x0, sp.z0]);
        const arch = pickCitizenArchetype(npc), slot = slots.get(arch), hs = 0.97 + (hs0 % 7) * 0.01, t0 = lead ? 0.05 : (hs0 % 100) / 100;
        const pal = ui.pl[hs0 % ui.pl.length];
        ag = Object.assign(sp, r, { arch, hM: (slot?.h || 1.68) * hs, activity: T.sp.ra[r.regime] || 'social_chat', spd: (T.sp.rs[r.regime] || 1.15) * (npc.syntheticChildCompanion ? 0.96 : npc.age >= 65 ? 0.82 : 1), x: sp.x0 + (sp.x1 - sp.x0) * t0, z: sp.z0 + (sp.z1 - sp.z0) * t0, d: lead ? lead.d : (hs0 & 2 ? 1 : -1), p: (hs0 % 1000) / 1000, hs, c: pal[hs0 % pal.length], talkT: 0, w: null });
      }
      byId.set(npc.uuid, ag); if (r.clusterLead === npc.uuid) leads.set(r.clusterId, ag); next.push(ag);
    }
    // Ultra-low-cost district sidewalk crowd: 0 extra JSON bytes, 0 extra DC, 0 social/LLM overhead
    const cr = [], day = h >= 7.5 && h <= 19.5 && wKey === 'clear', arKeys = [...slots.keys()].filter(k => day || !k.startsWith('kr-child'));
    const baseNpcs = next.length ? next : pool.map(npc => ({ npc, spawnTag: activeGu }));
    for (let i = 0; i < CROWD_MAX && baseNpcs.length && arKeys.length; i++) {
      const ref = baseNpcs[i % baseNpcs.length], hs0 = hashString(`${activeGu}:${i}:${~~(px / 40)}:${~~(pz / 40)}`);
      const ang = ((hs0 % 360) + i * 137.5) * 0.01745, rad = 10 + (hs0 % 95);
      const sp = resolveSpot(ref.npc, px + cos(ang) * rad, pz + sin(ang) * rad, segs, placed, null);
      if (!sp) continue;
      placed.push([sp.x0, sp.z0]);
      const arch = arKeys[(hs0 + i) % arKeys.length], slot = slots.get(arch), hs = 0.96 + (hs0 % 8) * 0.01, t0 = (hs0 % 100) / 100, pal = ui.pl[hs0 % ui.pl.length];
      cr.push(Object.assign(sp, {
        npc: ref.npc, spawnTag: ref.spawnTag || activeGu, arch, hM: (slot?.h || 1.68) * hs,
        spd: (0.95 + (hs0 % 35) * 0.01) * (arch.startsWith('kr-senior') ? 0.8 : 1),
        x: sp.x0 + (sp.x1 - sp.x0) * t0, z: sp.z0 + (sp.z1 - sp.z0) * t0, d: hs0 & 2 ? 1 : -1,
        p: (hs0 % 1000) / 1000, hs, c: pal[hs0 % pal.length], isCrowd: true,
      }));
    }
    active = next; crowd = cr; hadSegs = hsSeg; lastPX = px; lastPZ = pz; lastKey = `${wKey}:${~~(h * 2)}`;
    if (res.regime !== lastRegime) { pushTrace({ ...mkE(12, 4, [lastRegime || 'init', res.regime, res.modeLabel, wKey, +h.toFixed(2), next.length]), ...res.stats }); lastRegime = res.regime; }
  }

  function update(dt, playerPos, tod = 'noon', wMode = 'clear') {
    if (disposed || !ready || !slots.size) return;
    const fast = st?.mode === 'fly' || Math.abs(st?.car?.speed || 0) > 24;
    if (isLowSpec?.() || fast) {
      for (const s of slots.values()) s.mesh.visible = false;
      ringMesh.visible = false; promptEl.style.display = 'none'; tickerEl.classList.remove('show'); bubAg = null; return;
    }
    const sdt = dt * speedMult, walking = !st || st.mode === 'walk';
    if (speedMult > 1) simClockH = (effH() + sdt / 120) % 24;
    const { x: px, z: pz } = playerPos, wKey = effW(wMode), h = effH(), key = `${wKey}:${~~(h * 2)}`;
    uN.value = tod === 'night' || h >= 19.5 ? 1 : tod === 'sunset' || h >= 17.5 ? 0.35 : 0;
    if ((recheckT += dt) > 2 && !hadSegs || key !== lastKey || hy(px - lastPX, pz - lastPZ) > 45) { recheckT = 0; refreshActive(px, pz, tod, wMode); }
    simT += dt; socClk += sdt; if (bubCd > 0) bubCd = max(0, bubCd - dt);
    if ((socAcc += sdt) >= 3.5) { socAcc = 0; stepSocialNow(); }
    if ((evAcc += dt) >= 0.85 && active.length) {
      evAcc = 0;
      const car = (st || globalThis.__game)?.car, wevs = applyWorldEvents(active, { carPos: car?.pos, carSpeedKmh: Math.abs(car?.speed || 0) * 3.6, raceMode: !!car?.raceMode, todHour: h, weather: wKey, now: socClk }, social, { getMemory: getMem, wallNow: Date.now() });
      if (wevs.length) { wevs.forEach(pushTrace); if (!quietMode) { const re = wevs.find(e => e.eventType === T.soc.we[2]); re && onToast?.(f(25, [re.name, re.place])); } open && render(); }
    }
    if (tickT > 0 && (tickT -= dt) <= 0) { tickerEl.classList.remove('show'); bubAg = null; }

    for (const s of slots.values()) s.n = 0;
    let bestA = null, bestD = Infinity, talkA = null, talkD = 26, at = social.activeTopic, sn6 = sin(simT * 6);
    const acc = a => (a.talkT > 0 ? 0xfbbf24 : a.specT > 0 ? 0xfb7185 : at && !a.isCrowd && social.hasTopic(a.npc.uuid, at) ? 0x22d3ee : 0);
    for (let i = 0; i < active.length; i++) {
      const a = active[i], slot = slots.get(a.arch); if (!slot || slot.n >= MAX_VIS) continue;
      const dp = hy(a.x - px, a.z - pz);
      if (a.talkT > 0) a.talkT = max(0, a.talkT - dt);
      if (a.specT > 0) a.specT = max(0, a.specT - dt);
      const tx = a.d > 0 ? a.x1 : a.x0, tz = a.d > 0 ? a.z1 : a.z0, rem = hy(tx - a.x, tz - a.z);
      const nc = a.talkT > 0 && a.w, spc = a.specT > 0, tk = open && sel?.uuid === a.npc.uuid, ps = nc || spc || tk || (walking && dp < 2.8);
      let mv = false, lx = 0, lz = 0, lk = 0;
      if (!ps && rem > 0.35) { const stp = min(rem, a.spd * 0.85 * dt); lx = (tx - a.x) / rem; lz = (tz - a.z) / rem; a.x += lx * stp; a.z += lz * stp; a.p = (a.p + stp / (a.hM * 0.82)) % 1; mv = true; lk = 6; }
      else if (!ps && hy(a.x1 - a.x0, a.z1 - a.z0) > 1) a.d = -a.d;
      else if (nc) { lx = a.w.x - a.x; lz = a.w.z - a.z; lk = 7; }
      else if (spc) { lx = a.specX - a.x; lz = a.specZ - a.z; lk = 8; }
      else if (walking && dp < 5 || tk) { lx = px - a.x; lz = pz - a.z; lk = 5; }
      if (!mv) a.p = (a.p + dt * 0.45) % 1;
      if (lk) turn(a, lx, lz, min(1, dt * lk));

      const gy = heightAt(a.x, a.z) + a.sw, col = acc(a), k = slot.n++;
      o3.position.set(a.x, gy, a.z); o3.rotation.set(0, a.yaw, 0);
      o3.scale.setScalar(a.hs); o3.updateMatrix(); tmpCol.setHex(a.c);
      slot.mesh.setMatrixAt(k, o3.matrix); slot.mesh.setColorAt(k, col ? tmpCol.lerp(accCol.setHex(col), nc ? 0.22 + 0.08 * sn6 : 0.18) : tmpCol);
      slot.arr[k * 3] = a.p; slot.arr[k * 3 + 1] = mv ? 1 : 0; slot.arr[k * 3 + 2] = slot.idx;
      a.y = gy; if (dp < bestD) { bestD = dp; bestA = a; } if (nc && dp < talkD) { talkD = dp; talkA = a; }
    }
    // Lightweight sidewalk crowd walk step (0 social/memory compute, shared InstancedMesh slots)
    for (let i = 0; i < crowd.length; i++) {
      const a = crowd[i], slot = slots.get(a.arch); if (!slot || slot.n >= MAX_VIS) continue;
      const dp = hy(a.x - px, a.z - pz), tx = a.d > 0 ? a.x1 : a.x0, tz = a.d > 0 ? a.z1 : a.z0, rem = hy(tx - a.x, tz - a.z);
      let mv = false;
      if (rem > 0.35) { const stp = min(rem, a.spd * 0.85 * dt), lx = (tx - a.x) / rem, lz = (tz - a.z) / rem; a.x += lx * stp; a.z += lz * stp; a.p = (a.p + stp / (a.hM * 0.82)) % 1; a.yaw = atan2(lx, lz); mv = true; }
      else { if (hy(a.x1 - a.x0, a.z1 - a.z0) > 1) a.d = -a.d; a.p = (a.p + dt * 0.45) % 1; }
      const gy = heightAt(a.x, a.z) + a.sw, k = slot.n++;
      o3.position.set(a.x, gy, a.z); o3.rotation.set(0, a.yaw, 0); o3.scale.setScalar(a.hs); o3.updateMatrix();
      slot.mesh.setMatrixAt(k, o3.matrix); slot.mesh.setColorAt(k, tmpCol.setHex(a.c));
      slot.arr[k * 3] = a.p; slot.arr[k * 3 + 1] = mv ? 1 : 0; slot.arr[k * 3 + 2] = slot.idx;
      a.y = gy; if (dp < bestD) { bestD = dp; bestA = a; }
    }
    for (const s of slots.values()) {
      s.mesh.count = s.n;
      if ((s.mesh.visible = s.n > 0)) { s.mesh.instanceMatrix.needsUpdate = true; s.mesh.instanceColor && (s.mesh.instanceColor.needsUpdate = true); s.anim.needsUpdate = true; }
    }

    nearest = bestD <= 18 ? bestA : null;
    const rn = walking ? (talkA || (bestD <= 10 ? bestA : null)) : null; ringMesh.visible = !!rn;
    if (rn) {
      ringMat.color.setHex(acc(rn) || 0x38bdf8); ringMesh.scale.setScalar(rn.talkT > 0 ? 1.15 + 0.15 * sn6 : 1);
      ringMesh.position.set(rn.x, rn.y + rn.hM + 0.16 + sin(simT * 3) * 0.035, rn.z); ringMesh.rotation.y = simT * 1.4;
    }
    // World-space overhead projection for quiet overheard bubble (0 WebGL DC)
    if (tickT > 0 && bubAg && walking && !open) {
      const cam = globalThis.__game?.camera, bd = hy(bubAg.x - px, bubAg.z - pz);
      if (cam && bd <= 16) {
        projV.set(bubAg.x, (bubAg.y ?? heightAt(bubAg.x, bubAg.z)) + bubAg.hM + 0.34, bubAg.z).project(cam);
        if (projV.z > -1 && projV.z < 1) {
          tickerEl.style.left = `${((projV.x * 0.5 + 0.5) * innerWidth).toFixed(1)}px`;
          tickerEl.style.top = `${((-projV.y * 0.5 + 0.5) * innerHeight).toFixed(1)}px`;
          tickerEl.classList.add('show');
        } else tickerEl.classList.remove('show');
      } else { tickerEl.classList.remove('show'); bubAg = null; tickT = 0; }
    } else if (!walking || open) tickerEl.classList.remove('show');

    promptEl.style.display = walking && bestA && bestD <= 4.5 && !open ? (promptEl.innerHTML = f(0, [esc(bestA.npc.displayName), bestA.npc.age, esc(bestA.npc.districtShort), esc(bestA.spawnTag || bestA.npc.occupation)]), 'block') : 'none';
  }

  function dispose() {
    disposed = true; ready = false; closeDrawer();
    for (const s of slots.values()) { scene.remove(s.mesh); s.mesh.dispose(); s.g.dispose(); }
    slots.clear(); guMap.clear(); guC.length = 0; scene.remove(ringMesh);
    for (const x of [cMat, boneTex, ringGeo, ringMat]) x?.dispose?.();
    cMat = boneTex = uB.value = null; [promptEl, tickerEl, drawerEl].forEach(x => x.remove());
    active.length = crowd.length = social.feed.length = 0; [memMap, chatMap, social.edges, social.topics, social.cooldowns].forEach(m => m.clear());
  }

  const getJ = p => fetch(p).then(r => { if (!r.ok) throw Error(p); return r.json(); });
  const readyPromise = Promise.all([
    getJ('models/citizens/manifest.json'), getJ('data/npc/seoul-citizens.json'), getJ('data/npc/templates.json'),
    fetch(assetUrl('models/citizens/walk-bones.bin')).then(r => { if (!r.ok) throw Error('walk-bones'); return r.arrayBuffer(); }),
  ]).then(async ([pack, data, tpl, bBuf]) => {
    const ars = pack.archetypes || [], loaded = await Promise.all(ars.map(a => loadGlbGeometries(assetUrl(a.file))));
    if (disposed) { loaded.forEach(gs => Object.values(gs).forEach(x => x.dispose())); return; }
    setNpcTemplates(T = tpl); ui = tpl.ui; cfg = { ...ui.dc }; const topics = tpl.soc.tp;
    drawerEl.innerHTML = fmtTpl(ui.dh, [ui.ir.map(x => f(13, [x.id, x.label])).join(''), ui.st.map(s => f(14, [s])).join(''), esc(topics[0] || ''), topics.map(t => `<option value="${esc(t)}"></option>`).join(''), cfg.model, cfg.endpoint]);
    el('c-key').value = getKey();
    const ba = pack.boneAnimation || {}, i16 = new Int16Array(bBuf), f32 = new Float32Array(i16.length), qs = ba.quantScale || 2048;
    for (let i = 0; i < i16.length; i++) f32[i] = i16[i] / qs;
    boneTex = new DataTexture(f32, ba.texWidth || 60, ba.texHeight || 180, RGBAFormat, FloatType);
    boneTex.minFilter = boneTex.magFilter = NearestFilter; boneTex.generateMipmaps = boneTex.flipY = false; boneTex.needsUpdate = true; uB.value = boneTex;
    cMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.76, metalness: 0.02 });
    cMat.onBeforeCompile = sh => { sh.uniforms.uN = uN; sh.uniforms.uB = uB; sh.vertexShader = sh.vertexShader.replace(...ui.gl[0]).replace(...ui.gl[1]).replace(...ui.gl[2]).replace(...ui.gl[3]); sh.fragmentShader = sh.fragmentShader.replace(...ui.gl[4]).replace(...ui.gl[5]); };
    citizens = data.citizens || [];
    for (const c of citizens) { const g = c.districtShort || '중구'; (guMap.get(g) || guMap.set(g, []).get(g)).push(c); }
    for (const [gu, list] of guMap) {
      let sx = 0, sz = 0;
      for (const c of list) { sx += toX(c.anchors.home.lon); sz += toZ(c.anchors.home.lat); }
      guC.push({ gu, x: sx / list.length, z: sz / list.length });
    }
    ars.forEach((a, idx) => {
      const [g, ...rest] = Object.values(loaded[idx]); rest.forEach(x => x.dispose()); if (!g) return;
      const mesh = Object.assign(new THREE.InstancedMesh(g, cMat, MAX_VIS), { name: a.id, count: 0, castShadow: true, receiveShadow: true, visible: false, frustumCulled: false });
      const arr = new Float32Array(MAX_VIS * 3), anim = new mesh.instanceMatrix.constructor(arr, 3);
      anim.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aAnim', anim);
      mesh.setColorAt(0, tmpCol.setHex(0xffffff)); scene.add(mesh);
      slots.set(a.id, { id: a.id, idx, h: a.heightM || 1.68, g, mesh, anim, arr, n: 0 });
    });
    scene.add(ringMesh); ready = true;
    if (st?.pos) { const t = todOf(), w = effW(); refreshActive(st.pos.x, st.pos.z, t, w); update(0.016, st.pos, t, w); }
  });

  return {
    readyPromise, trace: traceLog, social,
    get open() { return open; }, get citizens() { return citizens; }, get active() { return active; }, get crowd() { return crowd; },
    get activeGu() { return activeGu; }, get quietMode() { return quietMode; },
    get nearest() { return nearest; }, get spawnInfo() { return spawnInfo; }, get rainShock() { return rainShock; }, get speedMult() { return speedMult; },
    openDrawer, closeDrawer, interactNearest: () => openDrawer(nearest?.npc?.uuid),
    sendUtterance, setInterlocutor: id => { relMode = id; el('rel') && (el('rel').value = id); render(); },
    setQuietMode: v => { quietMode = !!v; if (quietMode) { tickerEl.classList.remove('show'); bubAg = null; } return quietMode; },
    injectTopic, toggleRainShock, setSpeed, stepSocialNow, exportJsonl, refresh: () => st?.pos && refreshActive(st.pos.x, st.pos.z, todOf(), effW()), update, dispose,
  };
}
