import * as THREE from '../three-ns.js';
import { DataTexture, RGBAFormat, FloatType, NearestFilter } from 'three';
import { assetUrl } from '../streamer.js';
import { loadGlbGeometries } from '../glb-lite.js';
import {
  MemoryStream, NemotronBridge, selectHonorificRegister, hashString, HONORIFIC_REGISTERS,
  setNpcTemplates, fmtTpl, fmtClk, fmtA, computeSpawnWeight, evaluateSidewalkHabitat, sidewalkFlowMultiplier,
  expandMultiGenRoster, SocialEngine, applyWorldEvents, cl, rd, isKid, addMem, npkTrait, mkO, pickCitizenArchetype, spkTp,
  getArchetypeCadence, stepWalkPhase, pickCrowdArchetype, stepNeighborGreeting,
} from './core.js';
import './npc.css';

const { hypot: hy, min, max, sin, cos, atan2, abs, round, floor } = Math;
const MAX_VIS = 64, CORE_VIS = 14, CROWD_MAX = 40, CS = 500, KEY = 'seoulsim.nim.key', D = document;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
const mkEl = (t, p) => Object.assign(D.createElement(t), p);
const show = (e, v) => { e.style.display = v ? 'block' : 'none'; };
const cls = (e, c, v) => e?.classList.toggle(c, !!v);
const turn = (a, dx, dz, k) => { const ty = atan2(dx, dz); a.yaw += atan2(sin(ty - a.yaw), cos(ty - a.yaw)) * k; };
const getKey = () => { try { return sessionStorage[KEY] || ''; } catch { return ''; } };

export function createNpcManager(
  scene, camera, detectDistrict, manifest, heightAt, coverAt, streamer, coll, st, env, weather, isLowSpec, onToast,
) {
  const { lat: oLat, lon: oLon, kx, kz } = manifest.origin, uN = { value: 0 }, uB = { value: null };
  const toX = lo => (lo - oLon) * kx, toZ = la => -(la - oLat) * kz, toLL = (x, z, n = 4) => [rd(oLat - z / kz, n), rd(oLon + x / kx, n)];
  const ringGeo = new THREE.TorusGeometry(0.11, 0.014, 6, 20).rotateX(1.85);
  const ringMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.85, depthWrite: false });
  const ringMesh = Object.assign(new THREE.Mesh(ringGeo, ringMat), { visible: false });

  let cMat, boneTex = null, citizens = [], active = [], crowd = [], nearest = null, sel = null, open = false, ready = false, disposed = false, curGu = '';
  let lastPX = 1e9, lastPZ = 1e9, lastKey = '', lastSig = -1, warmed = false, recheckT = 0, simT = 0, unread = 0, ride = null;
  let T, ui, relIdx = 0, cfg = {}, rainShock = false, speedMult = 1, simClockH = null, socClk = 0, socAcc = 0, evAcc = 0, modeLbl = '', bubCd = 0, bubU = '', quietMode = true;

  const slots = new Map(), guMap = new Map(), guC = [], subPts = [], hubPts = [], chunkNets = new Map(), liveAct = new Map(), liveCr = new Map();
  const social = new SocialEngine(), memMap = new Map(), chatMap = new Map(), pAff = new Map(), hvr = [0, 0];
  const o3 = new THREE.Object3D(), tmpCol = new THREE.Color(), accCol = new THREE.Color(), tmpV = new THREE.Vector3();
  o3.rotation.order = 'YXZ';

  const [promptEl, tickerEl, drawerEl, bub, pillEl] = ['prompt', 'ticker', 'drawer', '', 'pill'].map((s, i) => mkEl(i && i < 3 ? 'div' : 'button', s ? { id: 'npc-' + s } : { className: 'npc-bub' }));
  const setOpen = v => (open = v, cls(drawerEl, 'open', v), cls(pillEl, 'on', v));
  const syncPill = v => { if (cls(pillEl, 'show', v)) { const t = `${esc(curGu || T.pr.d.dist)} · 시민 ${active.length + crowd.length} <kbd>N</kbd>`; if (t !== pillEl._t) pillEl.innerHTML = pillEl._t = t; } };
  const toggleOpen = () => (open ? closeDrawer() : openDrawer());
  bub.onclick = () => bub._u && openDrawer(bub._u);
  promptEl.onclick = () => interactNearest();
  pillEl.onclick = () => (toggleOpen(), pillEl.blur());
  D.body.append(promptEl, tickerEl, drawerEl, bub, pillEl);
  const onKey = e => ready && !e.repeat && !(e.ctrlKey || e.metaKey || e.altKey) && !/INPUT|TEXTAREA|SELECT/.test(D.activeElement?.tagName) && (e.code === 'KeyN' || /^n$/i.test(e.key)) && (e.preventDefault(), e.stopImmediatePropagation(), toggleOpen());
  addEventListener('keydown', onKey, true);

  const el = id => drawerEl.querySelector('#ni-' + id), H = (id, s) => { const x = el(id); if (x) x.innerHTML = s; }, f = (i, v) => fmtTpl(ui.f[i], v);
  const todOf = () => env?.tod || 'noon', effW = w => (rainShock || (w ?? weather?.mode) === 'rain' ? 'rain' : 'clear'), effH = () => (simClockH ?? (ui?.th[todOf()] ?? 12.5));
  const actIds = () => active.map(a => a.npc.uuid), noOcc = n => n.occupation === '무직', occOf = n => (noOcc(n) ? ui.rd.res : n.occupation);
  const findAg = u => active.find(a => a.npc.uuid === u);
  const findNpc = u => findAg(u)?.npc || citizens.find(c => c.uuid === u);
  const bump = n => { unread = open ? 0 : min(99, unread + n); const b = D.getElementById('npc-btn'); if (b && ui) b.textContent = fmtTpl(ui.rd.hud[+!!unread], [unread]); };
  const statTxt = () => { const t = hvr[0] + social._s[1], v = hvr[1] + social._s[2]; return f(15, [t, rd(100 - (t ? v / t * 100 : 0), 1)]); };
  const encV = e => [esc(e.aName), esc(e.bName), e.expectedRegister, HONORIFIC_REGISTERS[e.expectedRegister]?.nameKo || '', fmtA(e.affinity), e.diffused ? ui.f[2] : '', esc(e.reply)];

  const getMem = n => memMap.get(n.uuid) || (() => {
    const ms = new MemoryStream({ maxMemories: 48 }), now = Date.now(), an = n.anchors, h = npkTrait(n)[0];
    for (const [tpl, dt, imp, k] of ui.mi) if (an[k]) addMem(ms, fmtTpl(tpl, [an[k].label, n.housing_type, n.family_type, n.occupation, h]), now - dt, imp, an[k].lat, an[k].lon, [an[k].label]);
    return memMap.set(n.uuid, ms), ms;
  })();

  const destFor = (n, x = st?.pos.x || 0, z = st?.pos.z || 0, m = 0) => {
    const c = (m ? n.anchors.leisure : n.anchors.work) || n.anchors.shelter, dx = toX(c.lon) - x, dz = toZ(c.lat) - z, d = hy(dx, dz) || 1, r = cl(d, m ? 160 : 320, m ? 540 : 650) / d;
    return { x: x + dx * r, z: z + dz * r, l: c.label };
  };

  const setNav = (x, m = 0) => {
    const n = x?.npc || x, ag = x?.npc ? x : n && findAg(n.uuid);
    if (ride?.ag) ride.ag.ab = 0;
    if (!n || (!m && isKid(n)) || (ride?.n === n && ride.m === m)) { ride = null; cls(tickerEl, 'show', 0); render(); return null; }
    const d = !m && ag?.rd || destFor(n, m ? st?.pos.x : ag?.x, m ? st?.pos.z : ag?.z, m); if (!m && ag) ag.hl = 0;
    ride = { m, ag, n, ...d, cd: 0 }; closeDrawer();
    onToast?.(fmtTpl(m ? ui.rd.sGo : ui.rd.board[n.age >= 65 ? 2 : hashString(n.uuid) & 1], m ? [n.displayName, d.l] : [d.l]));
    return ride;
  };

  const ctxFor = n => {
    const h = effH(), w = effW(), ag = findAg(n.uuid), sw = ag || computeSpawnWeight(n, mkO(27, [h, w, 0, 0, social.activeTopic])), tg = sw.target;
    return mkO(14, [todOf(), h, w, ag?.activity || T?.sp.ra[sw.regime] || 'social_chat', tg.label, n.anchors.shelter.label || tg.label, sw.spawnTag, sw.weight, ...(ag ? toLL(ag.x, ag.z) : [rd(tg.lat, 4), rd(tg.lon, 4)])]);
  };
  const interFor = n => {
    const p = ui.ir[relIdx] || ui.ir[0], b = pAff.get(n.uuid) || 0;
    return { ...p, age: p.age ?? n.age, familiarity: cl((p.familiarity ?? 0.15) + b, 0, 1), relation: b >= 0.5 && p.relation === 'stranger' ? 'friend' : p.relation };
  };

  const exportJsonl = () => {
    const rows = [...social.feed, { type: T.soc.ev[3], ...social.diffusionReach(social.activeTopic, actIds()), edges: [...social.edges.values()] }];
    const u = URL.createObjectURL(new Blob(rows.map(r => JSON.stringify(r) + '\n')));
    mkEl('a', { href: u, download: ui.f[18] }).click(); setTimeout(() => URL.revokeObjectURL(u), 999); onToast?.(f(3, [rows.length]));
  };

  function render(q = '', ctxIn) {
    if (!ui || !open) return;
    if (sel) {
      const n = sel, c = ctxIn || ctxFor(n), ir = interFor(n), r = selectHonorificRegister(n, ir, ir), pf = pAff.get(n.uuid) || 0, rb = el('ride'), sb = el('spot'), kd = isKid(n);
      const om = occOf(n), hb = npkTrait(n).join(' · '), ll = n.anchors.leisure?.label || c.placeLabel;
      const D2 = { ...n, ...c, ...r, om, hb, ll, rb: kd ? T.ch.tag : ui.rd.rel[pf >= 0.5 ? 2 : pf > 0.08 ? 1 : 0], hl: n.anchors.home.label, rn: c.weather === 'rain' ? '☔ ' : '', ak: ui.ak[c.activity] || c.activity, hv: hvr[1] ? `⚠ ${rd(hvr[1] / hvr[0] * 100, 1)}%` : ui.f[20], tr: ui.tr[cfg.tier], st: statTxt() };
      D2.bio = fmtTpl(ui.bio[kd ? 0 : noOcc(n) ? 2 : 1], D2);
      for (const [k, t] of ui.tx) el(k).textContent = fmtTpl(t, D2);
      el('hvr').className = 'npc-pill ' + (hvr[1] ? 'warn' : 'ok');
      rb.style.display = kd ? 'none' : '';
      const onR = ride?.n === n && !ride.m, onS = ride?.n === n && ride.m === 1;
      cls(rb, 'on', onR); rb.textContent = fmtTpl(onR ? ui.rd.btnOn : ui.rd.btn, [(onR ? ride : findAg(n.uuid)?.rd || destFor(n)).l]);
      cls(sb, 'on', onS); sb.textContent = fmtTpl(onS ? ui.rd.sOn : ui.rd.sBtn, [ll]);
      H('kv', ui.kv.map(([k, t]) => f(6, [k, esc(fmtTpl(t, D2))])).join(''));
      H('mems', getMem(n).retrieve(mkO(31, [q || social.activeTopic || c.placeLabel, Date.now(), c.lat, c.lon, 3])).map(x => f(7, [0, esc(x.memory.text)])).join(''));
      const ec = el('chat');
      ec.innerHTML = (chatMap.get(n.uuid) || []).map(m => f(10, [m.r ? ' user' : '', esc(m.t), m.g ? f(11, [esc(m.g)]) : ''])).join('');
      ec.scrollTop = ec.scrollHeight;
    }
    const r = social.diffusionReach(social.activeTopic, actIds()), sp = el('spd'), svg = el('svg'), pos = new Map(), at = social.activeTopic, C = ui.zc;
    H('soc-m', f(23, [modeLbl, fmtClk(effH()), active.length + crowd.length, social.edges.size, r.reached, r.total || active.length, curGu || active[0]?.npc.districtShort || T.pr.d.dist]));
    H('feed', social.feed.length ? social.feed.slice(0, 6).map(e => f(8, encV(e))).join('') : ui.f[9]);
    cls(el('rain'), 'on', rainShock); sp.textContent = `⏱️ ${speedMult}×`; cls(sp, 'on', speedMult > 1);
    if (!svg) return;
    let out = ui.f[26];
    for (const a of active) pos.set(a.npc.uuid, [rd(90 + cl((a.x - lastPX) * 0.72, -76, 76), 1), rd(48 + cl((a.z - lastPZ) * 0.36, -36, 36), 1), a]);
    for (const e of social.edges.values()) { const p = pos.get(e.a), q2 = pos.get(e.b); if (p && q2) out += f(27, [p[0], p[1], q2[0], q2[1], e.sharedTopics?.length ? C.tp : C.e, rd(0.7 + cl((e.affinity + 1) * 0.9, 0, 1.8), 1)]); }
    for (const [u, [px, py, a]] of pos) {
      const s = sel?.uuid === u, c = a.talkT > 0 ? C.t : a.specT > 0 ? C.r : at && social.hasTopic(u, at) ? C.tp : (C[a.zone] || C.residential);
      out += f(28, [px, py, s ? 4.4 : 3.2, c, s ? C.s : C.d, s ? 1.4 : 0.8, esc(a.npc.displayName), esc(u)]);
    }
    svg.innerHTML = out;
  }

  const injectTopic = (raw, quiet) => {
    const n = sel || nearest?.npc || active[0]?.npc, txt = (raw || T?.soc.tp[0] || '').trim();
    const c = n && txt && ctxFor(n), ev = c && social.injectTopic(n, txt, mkO(32, [getMem(n), c.lat, c.lon, c.placeLabel]));
    if (!ev) return null;
    !quiet && onToast?.(f(4, [n.displayName, spkTp(ev.topic)])); stepSocialNow(8, 10); render(ev.topic); return ev;
  };

  function stepSocialNow(maxDistM = 4.6, cooldownSec = 26) {
    if (!ready || active.length < 2) return [];
    const { encounters } = social.stepSocialTick(mkO(28, [active, socClk, effH(), effW(), maxDistM, cooldownSec, getMem, 1, 1]));
    for (const e of encounters) {
      e.sp.talkT = e.li.talkT = 5.4; e.sp.w = e.li; e.li.w = e.sp;
      e.sp.say = e.reply.length > 36 ? e.reply.slice(0, 35) + '…' : e.reply; e.li.say = '';
    }
    if (encounters.length) { if (!quietMode) bump(encounters.length); render(); }
    return encounters;
  }

  drawerEl.onclick = ({ target: t }) => {
    const nd = t.closest?.('[data-u]'); if (nd) return void selectCitizen(findNpc(nd.dataset.u));
    const fn = {
      close: closeDrawer, exp: exportJsonl, ride: () => sel && setNav(sel), spot: () => sel && setNav(sel, 1), inj: () => injectTopic(el('topic')?.value),
      rain: () => { rainShock = !rainShock; st?.pos && refreshActive(st.pos.x, st.pos.z, todOf(), effW()); onToast?.(f(5, [rainShock ? 'ON' : 'OFF'])); render(); },
      spd: () => { speedMult = speedMult < 10 ? 10 : speedMult < 60 ? 60 : 1; simClockH = speedMult > 1 ? effH() : null; render(); },
    }[t.id?.slice(3)];
    if (t === drawerEl) closeDrawer(); else if (fn) fn(); else if (t.tagName === 'BUTTON' && t.closest('#ni-st')) void sendUtterance(t.textContent);
  };
  drawerEl.onchange = ({ target: { id, value: v } }) => {
    const k = id.slice(3), tv = v.trim();
    if (k === 'pick') selectCitizen(findNpc(v));
    else if (k === 'rel') { relIdx = +v; render(); }
    else if (k === 'c-key') try { tv ? (sessionStorage[KEY] = tv) : sessionStorage.removeItem(KEY); } catch {}
    else { cfg[k.slice(2)] = tv || cfg[k.slice(2)]; if (k === 'c-tier') { if (v > 'tier0') el('c-endpoint').value = cfg.endpoint = ui.dc[v === 'tier2' ? 'nimUrl' : 'endpoint']; render(); } }
  };
  drawerEl.onsubmit = e => { e.preventDefault(); const i = el('in'), v = i?.value.trim(); if (v) { i.value = ''; void sendUtterance(v); } };

  async function sendUtterance(text) {
    if (!sel || disposed) return;
    const n = sel, c = ctxFor(n), ir = interFor(n), ms = getMem(n), msgs = chatMap.get(n.uuid) || [];
    msgs.push({ r: 1, t: text }); chatMap.set(n.uuid, msgs); render(text, c);
    const w2 = T.soc.we.slice(2).includes(c.activity), evObj = w2 || social.activeTopic ? { name: social.activeTopic || c.placeLabel, type: w2 ? c.activity : 'festival' } : null;
    const res = await new NemotronBridge({ ...cfg, apiKey: getKey() }).generateDialogue(mkO(30, [n, ir, { ...c, setting: ir.setting, event: evObj }, ms.retrieve(mkO(31, [text, Date.now(), c.lat, c.lon, 4])), text]));
    if (disposed) return;
    const { honorific: h, compliance: cp } = res;
    hvr[0]++; hvr[1] += !cp.compliant; pAff.set(n.uuid, cl((pAff.get(n.uuid) || 0) + 0.04, 0, 1));
    addMem(ms, f(17, [text, res.reply.split(/(?<=[.!?])/)[0]]), Date.now(), 0.86, c.lat, c.lon, [c.placeLabel, h.level]);
    msgs.push({ t: res.reply, g: f(16, [h.level, h.nameKo]) });
    render(text, c);
  }

  function selectCitizen(n) { if (!n) return; sel = n; el('pick').value = n.uuid; chatMap.get(n.uuid)?.length ? render() : (chatMap.set(n.uuid, []), void sendUtterance(ui.gr)); }

  function openDrawer(uuid) {
    if (disposed || !citizens.length) return false;
    D.exitPointerLock?.();
    const loc = poolFor(st?.pos.x || 0, st?.pos.z || 0, curGu)[1];
    const t = (uuid && findNpc(uuid)) || nearest?.npc || active[0]?.npc || loc[0] || citizens[0], m = new Map();
    for (const c of [t, ...active.map(a => a.npc), ...loc, ...citizens]) if (m.size < 24 && !m.has(c.uuid)) m.set(c.uuid, c);
    H('pick', [...m.values()].map(c => f(12, [c.uuid, esc(c.displayName), c.districtShort, findAg(c.uuid) ? ui.rd.near : ''])).join(''));
    setOpen(true); bump(0); show(promptEl, 0); show(bub, 0); selectCitizen(t); return true;
  }
  const closeDrawer = () => setOpen(false);
  const interactNearest = () => (!ride && nearest?.hl && st?.inCar) ? !!setNav(nearest) : openDrawer(nearest?.npc?.uuid);

  function poolFor(wx, wz, gu, n = 3) {
    if (!guC.length) return [gu || '중구', citizens];
    const near = guC.map(g => [g[0], hy(g[1] - wx, g[2] - wz)]).sort((a, b) => a[1] - b[1]);
    const g0 = gu || near[0][0], pool = [...new Set([g0, ...near.slice(0, n).map(x => x[0])].flatMap(g => guMap.get(g) || []))];
    return [g0, pool.length >= 8 ? pool : citizens];
  }

  const minDist = (pts, x, z) => { let b = 1e9; for (const p of pts) b = min(b, hy(p[0] - x, p[1] - z)); return b; };
  const swOk = (x, z, d = 1) => coll.sidewalkAt?.(x, z, d) > -1e8 && coll.roofAt(x, z, 1 / 0) <= -1e8;
  const pickW = (chs, ws, r) => { for (let i = 0; i < chs.length; i++) if ((r -= ws[i]) <= 0) return chs[i]; return chs[0]; };
  const chainW = (c, h, wKey) => c.vit * sidewalkFlowMultiplier(c.zone, h, wKey) * min(2.4, c.len / 40) * (c.c <= 2 && /sub|com/.test(c.zone) ? 1.7 : c.c >= 4 && c.zone === 'residential' ? 0.45 : 1);
  const kidXY = (g, ks = 1) => {
    const x = g.x - sin(g.yaw) * 0.8 + cos(g.yaw) * 0.52 * ks, z = g.z - cos(g.yaw) * 0.8 - sin(g.yaw) * 0.52 * ks;
    return swOk(x, z, 2) ? [x, z] : [g.x - sin(g.yaw) * 0.95, g.z - cos(g.yaw) * 0.95];
  };

  function getChunkNet(tx, tz) {
    const k = `${tx},${tz}`, pk = coll.hasRoad?.(tx, tz);
    if (!pk || !coll.sidewalkAt) return chunkNets.delete(k), null;
    const hit = chunkNets.get(k); if (hit?.pk === pk) return hit;
    const bldgs = [], xLo = tx * CS - 80, xHi = (tx + 1) * CS + 80, zLo = tz * CS - 80, zHi = (tz + 1) * CS + 80;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++)
      for (const b of coll.byChunk?.get(`${tx + dx},${tz + dz}`) || []) if (b.bx === undefined) bldgs.push(b);
    for (const b of coll.extra || []) if (b.x1 >= xLo && b.x0 <= xHi && b.z1 >= zLo && b.z0 <= zHi) bldgs.push(b);
    const chains = [];
    for (const w of streamer.roadWaysAround?.(tx * CS + 250, tz * CS + 250, 10) || []) {
      if (w.c < 1 || w.c > 4 || w.bridge || w.ys || !(w.pts?.length > 1)) continue;
      const P = w.pts, hw = w.w * 0.5, cands = w.c <= 1 ? [[hw + 1.9, 0.46], [hw + 0.9, 0.18]] : w.c <= 3 ? [[hw + 1.45, 0.34], [hw + 0.9, 0.18]] : [[hw + 0.9, 0.18]];
      for (const s of [1, -1]) {
        let raw = [], rLen = 0;
        const flush = () => {
          if (raw.length >= 3 && rLen >= 11) {
            const [mx, mz, my] = raw[raw.length >> 1];
            if (floor(mx / CS) === tx && floor(mz / CS) === tz) {
              let fb = 0, nb = 0, cv = 0, rc = 0, cc = 0;
              for (const b of bldgs) {
                const d = hy(max(0, b.x0 - mx, mx - b.x1), max(0, b.z0 - mz, mz - b.z1));
                if (d > 75) continue;
                const gY = b.top - my > 16 ? heightAt((b.x0 + b.x1) * 0.5, (b.z0 + b.z1) * 0.5) : my;
                if (b.top < my - 5 || gY > my + 12) continue;
                nb++; if (d <= 32) fb++;
                const bh = max(3, b.top - gY), ar = cl((b.x1 - b.x0) * (b.z1 - b.z0), 40, 2200);
                if (b.k === 3 || b.k === 7 || bh >= 20) cv += ar * cl(bh / 3.3, 1, 30);
                else if (b.k === 4) cc++; else rc++;
              }
              const ds = minDist(subPts, mx, mz), slp = hy(heightAt(mx + 14, mz) - heightAt(mx - 14, mz), heightAt(mx, mz + 14) - heightAt(mx, mz - 14)) / 28;
              const hab = evaluateSidewalkHabitat({ cover: coverAt(mx, mz), y: my, slope: slp, roadClass: w.c, frontBldgs: fb, nearBldgs: nb, comVolume: cv, resCount: rc, campusCount: cc, distSubwayM: ds, distHubM: min(ds, minDist(hubPts, mx, mz)) });
              if (hab.walkable) {
                const pts = [raw[0][0], raw[0][1]], cum = [0]; let lw = raw[0][3], accL = 0;
                for (let i = 1; i < raw.length; i++) {
                  const [cx, cz, , clw] = raw[i], px0 = pts[pts.length - 2], pz0 = pts[pts.length - 1];
                  lw = min(lw, clw);
                  if (i + 1 < raw.length) {
                    const [nx2, nz2] = raw[i + 1], dx = nx2 - px0, dz = nz2 - pz0, L = hy(dx, dz);
                    if (L > 0.2 && L < 22 && abs((cx - px0) * dz - (cz - pz0) * dx) / L < 0.18 && coll.sidewalkAt((px0 + nx2) * 0.5, (pz0 + nz2) * 0.5) > -1e8) continue;
                  }
                  const sl = hy(cx - px0, cz - pz0);
                  if (sl >= 0.6) { pts.push(cx, cz); cum.push(accL += sl); }
                }
                if (pts.length >= 4 && accL >= 10)
                  chains.push({ tx, tz, pts, cum, len: accL, y0: raw[0][2], y1: raw[raw.length - 1][2], mx, mz, c: w.c, lw, vit: hab.vitality, zone: hab.zone, n0: [], n1: [] });
              }
            }
          }
          raw = []; rLen = 0;
        };
        for (let i = 0; i + 1 < P.length; i++) {
          const [x0, z0] = P[i], [x1, z1] = P[i + 1], segL = hy(x1 - x0, z1 - z0);
          if (segL < 0.4) continue;
          const ux = (x1 - x0) / segL, uz = (z1 - z0) / segL, nx = uz * s, nz = -ux * s, stp = max(1, round(segL / 4.2));
          for (let j = raw.length ? 1 : 0; j <= stp; j++) {
            const t = j / stp, bx = x0 + (x1 - x0) * t, bz = z0 + (z1 - z0) * t;
            let vx = 0, vz = 0, sy = -1e9, lw = 0;
            for (const [off, w2] of cands) {
              const tx2 = bx + nx * off, tz2 = bz + nz * off, y2 = coll.sidewalkAt(tx2, tz2);
              if (y2 > -1e8 && coll.sidewalkAt(tx2 + nx * 0.22, tz2 + nz * 0.22) > -1e8 && coll.sidewalkAt(tx2 - nx * 0.22, tz2 - nz * 0.22) > -1e8 && coll.roofAt(tx2, tz2, 1 / 0) <= -1e8 && coverAt(tx2, tz2) !== 3) {
                vx = tx2; vz = tz2; sy = y2; lw = w2; break;
              }
            }
            if (sy <= -1e8) { flush(); continue; }
            const last = raw[raw.length - 1], ds = last ? hy(vx - last[0], vz - last[1]) : 0;
            if (last && (ds > 9.5 || (ds > 0.4 && abs(sy - last[2]) / ds > 0.145))) flush();
            if (!raw.length || ds >= 1.1) {
              if (raw.length) rLen += hy(vx - raw[raw.length - 1][0], vz - raw[raw.length - 1][1]);
              raw.push([vx, vz, sy, lw]);
              if (rLen >= 125) { const tail = raw[raw.length - 1]; flush(); raw.push(tail); }
            }
          }
        }
        flush();
      }
    }
    const net = { tx, tz, pk, chains, ls: '' };
    return chunkNets.set(k, net), net;
  }

  function activeNets(tx0, tz0) {
    for (const [k, n] of chunkNets) if (!coll.hasRoad?.(n.tx, n.tz) || abs(n.tx - tx0) > 2 || abs(n.tz - tz0) > 2) chunkNets.delete(k);
    const nets = [];
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const n = getChunkNet(tx0 + dx, tz0 + dz); if (n) nets.push(n); }
    const ls = nets.map(n => `${n.tx},${n.tz}`).join('|');
    if (nets.some(n => n.ls !== ls)) {
      const all = nets.flatMap(n => n.chains);
      for (const c of all) c.n0.length = c.n1.length = 0;
      for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
        const A = all[i], B = all[j], pa = A.pts, pb = B.pts;
        for (const ea of [0, 1]) for (const eb of [0, 1]) {
          const ax = ea ? pa[pa.length - 2] : pa[0], az = ea ? pa[pa.length - 1] : pa[1];
          const bx = eb ? pb[pb.length - 2] : pb[0], bz = eb ? pb[pb.length - 1] : pb[1];
          if (abs(ax - bx) > 18.5 || abs(az - bz) > 18.5 || abs((ea ? A.y1 : A.y0) - (eb ? B.y1 : B.y0)) > 0.75) continue;
          const d = hy(ax - bx, az - bz); if (d > 18.5) continue;
          let ok = 1, sw = 0;
          for (const t of [0.25, 0.5, 0.75]) {
            const qx = ax + (bx - ax) * t, qz = az + (bz - az) * t;
            if (coll.roofAt(qx, qz, 1 / 0) > -1e8 || coverAt(qx, qz) === 3) { ok = 0; break; }
            if (coll.sidewalkAt(qx, qz, 2) > -1e8) sw++;
          }
          if (ok && (d <= 4.8 || sw >= 2)) {
            const la = ea ? A.n1 : A.n0, lb = eb ? B.n1 : B.n0, cross = d > 5.2;
            if (la.length < 4) la.push({ ch: B, end: eb, cross });
            if (lb.length < 4) lb.push({ ch: A, end: ea, cross });
          }
        }
      }
      for (const n of nets) n.ls = ls;
    }
    return nets;
  }

  function nearestChainAt(chains, wx, wz, maxR) {
    let best = null, bs = 0;
    for (const ch of chains) {
      if (hy(ch.mx - wx, ch.mz - wz) > maxR + ch.len * 0.6) continue;
      const P = ch.pts; let bd = maxR + 1, bArc = 0;
      for (let i = 0; i + 2 < P.length; i += 2) {
        const ax = P[i], az = P[i + 1], dx = P[i + 2] - ax, dz = P[i + 3] - az, l2 = dx * dx + dz * dz;
        const t = l2 ? cl(((wx - ax) * dx + (wz - az) * dz) / l2, 0, 1) : 0, d = hy(wx - ax - dx * t, wz - az - dz * t);
        if (d < bd) { bd = d; bArc = ch.cum[i >> 1] + (ch.cum[(i >> 1) + 1] - ch.cum[i >> 1]) * t; }
      }
      const sc = bd <= maxR ? ch.vit / (1 + bd / 32) : 0;
      if (sc > bs) { bs = sc; best = { ch, frac: bArc / (ch.len || 1), d: bd }; }
    }
    return best;
  }

  function sampleChain(ch, frac, hs0, placed, gap) {
    const P = ch.pts, C = ch.cum, targetS = cl(frac, 0.05, 0.95) * ch.len;
    let si = 0; while (si + 2 < C.length && C[si + 1] < targetS) si++;
    const t = cl((targetS - C[si]) / max(1e-4, C[si + 1] - C[si]), 0, 1);
    const ax = P[si * 2], az = P[si * 2 + 1], dx = P[si * 2 + 2] - ax, dz = P[si * 2 + 3] - az, L = hy(dx, dz) || 1;
    const bx = ax + dx * t, bz = az + dz * t, d = hs0 & 2 ? 1 : -1, ux = dx / L * d, uz = dz / L * d;
    const ln = ch.lw >= 0.3 ? min(ch.lw, 0.38) * (0.5 + (hs0 % 5) * 0.1) : 0;
    let x = bx - uz * ln, z = bz + ux * ln;
    if (!swOk(x, z)) { x = bx; z = bz; if (!swOk(x, z)) return null; }
    return placed.every(q => hy(q[0] - x, q[1] - z) >= gap)
      ? { chain: ch, pts: P, vi: d > 0 ? si + 1 : si, d, ln, x, z, sw: ui.sw[ch.c] || 0.23, yaw: atan2(ux, uz), zone: ch.zone, _tv: -1 }
      : null;
  }

  const roadSigAt = (tx0, tz0) => {
    let s = 0, bit = 1;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++, bit <<= 1) if (coll.hasRoad?.(tx0 + dx, tz0 + dz)) s |= bit;
    return s;
  };

  function refreshActive(px, pz, tod, wMode) {
    if (!ready || disposed) return;
    const h = effH(), wKey = effW(wMode), key = `${wKey}:${~~(h * 2)}`, tx0 = floor(px / CS), tz0 = floor(pz / CS);
    if (hy(px - lastPX, pz - lastPZ) > 220 || key !== lastKey) { warmed = false; if (key !== lastKey) { liveAct.clear(); liveCr.clear(); } }
    const [cLat, cLon] = toLL(px, pz, 6), dGu = detectDistrict?.(cLat, cLon)?.name, krR = !dGu && streamer.korea?.detectRegion?.(cLat, cLon);
    curGu = krR ? krR.sigungu : poolFor(px, pz, dGu)[0];
    modeLbl = T.sp.mk[wKey === 'rain' ? 'rain' : T.sp.win.find(([a, b]) => h >= a && h <= b)?.[2]] || T.sp.mk.default;
    const nets = activeNets(tx0, tz0), allChains = nets.flatMap(n => n.chains), cold = !warmed, minD = cold ? 7 : 38;
    if (coll.hasRoad?.(tx0, tz0)) warmed = true;
    lastSig = roadSigAt(tx0, tz0); lastPX = px; lastPZ = pz; lastKey = key;

    if (!allChains.length) {
      active = ride?.ag?.ab ? [ride.ag] : []; crowd = []; liveAct.clear(); liveCr.clear();
      if (ride?.ag?.ab) liveAct.set(ride.n.uuid, ride.ag);
      return;
    }

    const next = [], placed = [], byId = new Map(), candMap = new Map();
    const mkA = (arch, hs0, sp, ex, sm = 1) => {
      const slot = slots.get(arch), hs = 0.96 + (hs0 % 8) * 0.01, pal = ui.pl[hs0 % ui.pl.length], [lat, lon] = toLL(sp.x, sp.z, 5);
      placed.push([sp.x, sp.z]);
      return Object.assign({
        arch, hs0, gu: ex?.gu || curGu, spd: getArchetypeCadence(arch).speed * sm * (0.93 + (hs0 % 15) * 0.01),
        hM: (slot?.h || 1.68) * hs, p: (hs0 % 1000) / 1000, hs, c: pal[(hs0 >>> 3) % pal.length], lat, lon,
      }, sp, ex);
    };
    if (ride?.ag) { next.push(ride.ag); byId.set(ride.n.uuid, ride.ag); liveAct.set(ride.n.uuid, ride.ag); placed.push([ride.ag.x, ride.ag.z]); }

    for (const npc of citizens) {
      const sw = computeSpawnWeight(npc, mkO(27, [h, wKey, 'auto', npc.districtShort, social.activeTopic]));
      const ax = toX(sw.target.lon), az = toZ(sw.target.lat);
      if (hy(ax - px, az - pz) > 235) continue;
      const hit = nearestChainAt(allChains, ax, az, 125); if (!hit) continue;
      const jf = ((hashString(npc.uuid) % 41) - 20) / max(35, hit.ch.len);
      candMap.set(npc.uuid, { npc, ...sw, zone: hit.ch.zone, placeLabel: sw.target.label, _ch: hit.ch, _fr: cl(hit.frac + jf, 0.06, 0.94), _pri: 2 });
    }

    for (const net of [...nets].sort((a, b) => hy(a.tx * CS + 250 - px, a.tz * CS + 250 - pz) - hy(b.tx * CS + 250 - px, b.tz * CS + 250 - pz))) {
      const chs = net.chains; if (!chs.length) continue;
      const ws = chs.map(c => chainW(c, h, wKey)), uFlow = ws.reduce((a, b) => a + b, 0), nLoc = min(14, floor(uFlow * 0.55));
      if (nLoc <= 0) continue;
      const cx = net.tx * CS + 250, cz = net.tz * CS + 250, [cGu, gPool] = poolFor(cx, cz, detectDistrict?.(...toLL(cx, cz, 4))?.name, 9);
      const ranked = gPool.map(n => {
        const sw = computeSpawnWeight(n, mkO(27, [h, wKey, 'auto', cGu, social.activeTopic]));
        return { npc: n, sw, sc: sw.weight + (hashString(`cn:${net.tx},${net.tz}:${n.uuid}`) % 1000) * 0.0016 };
      }).sort((a, b) => b.sc - a.sc);
      for (let i = 0; i < ranked.length && i < nLoc; i++) {
        const { npc, sw } = ranked[i]; if (candMap.has(npc.uuid)) continue;
        const hs = hashString(`cs:${net.tx},${net.tz}:${npc.uuid}`), pick = pickW(chs, ws, ((hs % 1000) / 1000) * uFlow);
        candMap.set(npc.uuid, { npc, ...sw, zone: pick.zone, placeLabel: sw.target.label, _ch: pick, _fr: 0.08 + ((hs >>> 8) % 84) * 0.01, _pri: 1 });
      }
    }

    let roster = [...candMap.values()].sort((a, b) => b._pri - a._pri || b.weight - a.weight);
    if (roster.length >= 4) {
      const byU = new Map(roster.map(r => [r.npc.uuid, r]));
      roster = expandMultiGenRoster(roster, { todHour: h, weather: wKey, limit: min(22, roster.length + 3) }).map(r => {
        const g = !r._ch && r.npc.guardianUuid && byU.get(r.npc.guardianUuid);
        return g ? { ...r, _ch: g._ch, _fr: g._fr, zone: g.zone, _pri: g._pri } : r;
      });
    }

    for (const r of roster) {
      if (next.length >= CORE_VIS || byId.has(r.npc.uuid)) continue;
      const prev = liveAct.get(r.npc.uuid);
      if (prev && hy(prev.x - px, prev.z - pz) <= 215) {
        prev.spawnTag = r.spawnTag; prev.weight = r.weight; prev.target = r.target;
        [prev.lat, prev.lon] = toLL(prev.x, prev.z, 5);
        placed.push([prev.x, prev.z]); byId.set(r.npc.uuid, prev); next.push(prev);
      }
    }

    for (const r of roster.filter(x => !byId.has(x.npc.uuid) && x._ch).sort((a, b) => (isKid(a.npc) - isKid(b.npc)) || (hy(a._ch.mx - px, a._ch.mz - pz) - hy(b._ch.mx - px, b._ch.mz - pz)))) {
      if (next.length >= CORE_VIS) break;
      const { npc } = r, hs0 = hashString(npc.uuid), g = npc.guardianUuid && byId.get(npc.guardianUuid);
      let sp = null;
      if (isKid(npc)) {
        if (!g) continue;
        const ks = hs0 & 1 ? 1 : -1, [fx, fz] = kidXY(g, ks);
        if (!swOk(fx, fz, 2)) continue;
        sp = { chain: g.chain, pts: g.pts, vi: g.vi, d: g.d, ln: g.ln, x: fx, z: fz, sw: g.sw, yaw: g.yaw, zone: g.zone, kSide: ks, _tv: -1 };
      } else {
        sp = sampleChain(r._ch, r._fr, hs0, placed, 1.9);
        if (!sp || hy(sp.x - px, sp.z - pz) < minD || hy(sp.x - px, sp.z - pz) > 195) continue;
      }
      const ag = mkA(pickCitizenArchetype(npc), hs0, sp, {
        gu: npc.districtShort || curGu, activity: T.sp.ra[r.regime] || 'social_chat',
        npc, spawnTag: r.spawnTag, weight: r.weight, target: r.target, regime: r.regime, clusterId: r.clusterId, placeLabel: r.placeLabel,
      }, (T.sp.rs[r.regime] || 1.12) / 1.12);
      liveAct.set(npc.uuid, ag); byId.set(npc.uuid, ag); next.push(ag);
    }
    for (const u of [...liveAct.keys()]) if (!byId.has(u)) liveAct.delete(u);

    if (!ride && !next.some(a => a.hl && hy(a.x - px, a.z - pz) <= 54)) {
      for (const a of next) a.hl = 0;
      const cur = next.find(a => !isKid(a.npc) && a.chain?.c <= 3 && a.chain?.vit >= 0.35 && hy(a.x - px, a.z - pz) >= 10 && hy(a.x - px, a.z - pz) <= 50);
      if (cur) { cur.hl = 1; cur.rd = destFor(cur.npc, cur.x, cur.z); cur.hs2 = fmtTpl(ui.rd.ask[cur.hs0 & 1], [cur.rd.l]); }
    }

    const cr = [], arKeys = [...slots.keys()], cands = [];
    for (const net of nets) {
      const chs = net.chains; if (!chs.length || !arKeys.length) continue;
      const ws = chs.map(c => chainW(c, h, wKey)), tot = ws.reduce((a, b) => a + b, 0), nCr = min(32, floor(tot * 0.72));
      if (nCr <= 0) continue;
      const [cGu, gPool] = poolFor(net.tx * CS + 250, net.tz * CS + 250, curGu);
      for (let s = 0; s < nCr; s++) {
        const id = `cr:${net.tx},${net.tz}:${s}`, prev = liveCr.get(id);
        if (prev) { const dP = hy(prev.x - px, prev.z - pz); if (dP <= 210) cands.push({ live: prev, dP }); else liveCr.delete(id); continue; }
        const hs0 = hashString(id), pick = pickW(chs, ws, ((hs0 % 1000) / 1000) * tot), dM = hy(pick.mx - px, pick.mz - pz);
        if (dM <= 245) cands.push({ id, hs0, ch: pick, frac: 0.06 + ((hs0 >>> 8) % 88) * 0.01, ref: gPool[(hs0 + s) % gPool.length], cGu, dP: dM });
      }
    }
    cands.sort((a, b) => (!!b.live - !!a.live) || (a.dP - b.dP));
    const keptCr = new Set();
    for (let i = 0; i < cands.length && cr.length < CROWD_MAX; i++) {
      const it = cands[i];
      if (it.live) { placed.push([it.live.x, it.live.z]); cr.push(it.live); keptCr.add(it.live._cid); continue; }
      const sp = sampleChain(it.ch, it.frac, it.hs0, placed, 2.2);
      if (!sp || hy(sp.x - px, sp.z - pz) < minD || hy(sp.x - px, sp.z - pz) > 185) continue;
      const arch = pickCrowdArchetype(it.cGu, h, wKey, it.id, arKeys, sp.zone);
      const ag = mkA(arch, it.hs0, sp, { _cid: it.id, gu: it.cGu, npc: it.ref, spawnTag: it.cGu, isCrowd: true });
      liveCr.set(it.id, ag); keptCr.add(it.id); cr.push(ag);
    }
    for (const id of [...liveCr.keys()]) if (!keptCr.has(id)) liveCr.delete(id);
    active = next; crowd = cr;
  }

  function wayTarget(a) {
    const P = a.pts, nV = P.length >> 1, vi = cl(a.vi, 0, nV - 1);
    if (a._tv === vi) return [a._tx, a._tz];
    const i = vi * 2, vx = P[i], vz = P[i + 1]; let tx = vx, tz = vz;
    if (a.ln && nV > 1) {
      let j = cl(vi - (a.d || 1), 0, nV - 1) * 2; if (j === i) j = cl(vi + (a.d || 1), 0, nV - 1) * 2;
      const dx = (j < i ? vx - P[j] : P[j] - vx) * (a.d || 1), dz = (j < i ? vz - P[j + 1] : P[j + 1] - vz) * (a.d || 1), L = hy(dx, dz);
      if (L > 0.1) { const sx = vx - dz / L * a.ln, sz = vz + dx / L * a.ln; if (swOk(sx, sz, 2)) { tx = sx; tz = sz; } }
    }
    return a._tv = vi, a._tx = tx, a._tz = tz, [tx, tz];
  }

  function advanceWay(a, cr) {
    const nV = a.pts.length >> 1; let ni = a.vi + a.d;
    if (ni >= 0 && ni < nV) { a.vi = ni; a._tv = -1; return; }
    const val = ((ni >= nV ? a.chain?.n1 : a.chain?.n0) || []).filter(l => coll.hasRoad?.(l.ch.tx, l.ch.tz));
    const pref = val.length > 1 ? val.filter(l => l.ch !== a.prevCh) : val, use = pref.length ? pref : val;
    const pick = use.length ? use[(a.hs0 + (a._st = (a._st || 0) + 1)) % use.length] : null;
    if (pick) {
      a.prevCh = a.chain; a.chain = pick.ch; a.pts = pick.ch.pts; a.zone = pick.ch.zone;
      a.d = pick.end ? -1 : 1; a.vi = pick.end ? (a.pts.length >> 1) - 1 : 0; a._tv = -1;
      if (pick.cross && !cr) a.wt = 0.55 + (a.hs0 % 6) * 0.12;
    } else {
      a.d = -a.d; a.vi = cl(a.vi + a.d, 0, nV - 1); a._tv = -1;
      if (!cr) a.wt = 1.4 + (a.hs0 % 12) * 0.12;
    }
  }

  function update(dt, playerPos, tod = 'noon', wMode = 'clear') {
    if (disposed || !ready || !slots.size) return;
    const low = !!isLowSpec?.(), car = st?.car, kmh = abs(car?.speed || 0) * 3.6;
    if (low || (!ride && (st?.mode === 'fly' || abs(car?.speed || 0) > 24))) {
      for (const s of slots.values()) s.mesh.visible = false;
      ringMesh.visible = false; show(promptEl, 0); show(bub, 0); syncPill(false); if (!ride) cls(tickerEl, 'show', 0); return;
    }
    const sdt = dt * speedMult, walking = !st || st.mode === 'walk';
    if (speedMult > 1) simClockH = (effH() + sdt / 120) % 24;
    const { x: px, z: pz } = playerPos, wKey = effW(wMode), h = effH(), key = `${wKey}:${~~(h * 2)}`, py = heightAt(px, pz), tx0 = floor(px / CS), tz0 = floor(pz / CS);
    uN.value = tod === 'night' || h >= 19.5 ? 1 : tod === 'sunset' || h >= 17.5 ? 0.35 : 0;
    if (((recheckT += dt) > 0.35 && roadSigAt(tx0, tz0) !== lastSig) || key !== lastKey || hy(px - lastPX, pz - lastPZ) > 55) { recheckT = 0; refreshActive(px, pz, tod, wMode); }
    simT += dt; socClk += sdt; if (bubCd > 0) bubCd = max(0, bubCd - dt);
    if ((socAcc += sdt) >= 3.2) { socAcc = 0; stepSocialNow(); }
    if ((evAcc += dt) >= 0.8 && active.length) {
      evAcc = 0;
      const wevs = applyWorldEvents(active, mkO(29, [car?.pos, kmh, !!car?.raceMode, h, wKey, socClk]), social, { getMemory: getMem });
      if (wevs.length) {
        if (!quietMode) bump(1);
        const re = wevs.find(e => e.eventType === T.soc.we[2]), wa = re && findAg(re.uuid);
        if (wa) { wa.say = f(25, [re.name, re.place]); stepSocialNow(9, 8); }
        open && render();
      }
    }
    if (ride) {
      const d = hy(ride.x - px, ride.z - pz), { m, ag: ra, n, l } = ride;
      if (!m && ra && (ra.ab = !!st?.inCar)) { ra.x = px; ra.z = pz; if (kmh > 98 && (ride.cd -= dt) <= 0) { ride.cd = 18; onToast?.(ui.rd.fast[+(n.age < 55)]); } }
      if (d <= (m ? 38 : 32)) {
        const [k0, k1, k2] = ui.rd.sk;
        if (!m && ra) {
          const hit = nearestChainAt(activeNets(tx0, tz0).flatMap(nt => nt.chains), px, pz, 48), sp = hit && sampleChain(hit.ch, hit.frac, ra.hs0, [], 0);
          if (sp) Object.assign(ra, sp, { y: null });
          else { ra.x = px + 2.4; ra.z = pz + 1.8; ra.pts = [ra.x, ra.z]; ra.vi = 0; ra._tv = -1; }
        }
        setNav(0); pAff.set(n.uuid, 0.7);
        try {
          const J = localStorage, ld = k => JSON.parse(J[k] || '{}'), s = ld(k0), p = ld(k1);
          s.xp = ~~s.xp + (m ? 90 : 120); s.won = ~~s.won + (m ? 5e3 : 8500);
          (p.xp ||= {})[k2] = max(~~p.xp[k2], s.xp); J[k0] = JSON.stringify(s); J[k1] = JSON.stringify(p);
        } catch {}
        addMem(getMem(n), fmtTpl(T.soc.mm[5 + m], [l]), Date.now(), 0.95, ...toLL(px, pz), [l]);
        injectTopic(m ? ui.rd.sRumor : ui.rd.rumor, 1); onToast?.(fmtTpl(m ? ui.rd.sDone : ui.rd.done[hashString(n.uuid) & 1], m ? [n.displayName, l] : [l]));
      } else {
        tickerEl.innerHTML = f(m ? 30 : 1, [esc(n.displayName), esc(l), round(d), ui.rd.dirs[round(((atan2(ride.x - px, pz - ride.z) * 57.3 + 360) % 360) / 45) & 7]]);
        cls(tickerEl, 'show', 1);
      }
    } else cls(tickerEl, 'show', 0);

    const all = active.concat(crowd);
    stepNeighborGreeting(all, simT, dt);

    for (const s of slots.values()) { s.n = 0; s.bs.center.set(px, py + 2, pz); }
    let bestA = null, bestD = 1 / 0, talkA = null, talkD = 26, bubA = null, bubD = quietMode ? 11 : 18.5, bx = 0, by = 0;
    const at = social.activeTopic, sn6 = sin(simT * 6), isR = wKey === 'rain';
    const acc = a => (a.hl ? 0x10b981 : a.talkT > 0 ? 0xfbbf24 : a.specT > 0 ? 0xfb7185 : at && !a.isCrowd && social.hasTopic(a.npc.uuid, at) ? 0x22d3ee : 0);

    for (let i = 0; i < all.length; i++) {
      const a = all[i], cr = !!a.isCrowd; if (a.ab) continue;
      const slot = slots.get(a.arch); if (!slot || slot.n >= MAX_VIS) continue;
      const dp = hy(a.x - px, ((a.y ?? py) - (playerPos.y || py)) * 2.2, a.z - pz);
      if (a.talkT > 0) a.talkT = max(0, a.talkT - dt);
      if (a.specT > 0) a.specT = max(0, a.specT - dt);
      if (a.wt > 0) a.wt = max(0, a.wt - dt);
      const rw = !ride?.m && ride?.ag === a, g = !cr && isKid(a.npc) && a.npc.guardianUuid ? liveAct.get(a.npc.guardianUuid) : null, nV = a.pts.length >> 1;
      const [tx, tz] = rw ? [px - 1.3, pz - 1.3] : g && !g.ab ? kidXY(g, a.kSide) : wayTarget(a), rem = hy(tx - a.x, tz - a.z);
      const nc = a.talkT > 0 && a.w, spc = a.specT > 0, tk = !cr && open && sel?.uuid === a.npc.uuid, hl = a.hl && !ride, gr = a.grT > 0 && a.grW;
      const ps = !rw && (nc || spc || tk || hl || gr || (!cr && walking && dp < 2.8) || a.wt > 0 || (g && (g.talkT > 0 || g.grT > 0 || g.wt > 0)));
      let mv = false, lx = 0, lz = 0, lk = 0;
      if (!ps && (rw ? rem > 2.1 : g ? rem > 0.35 : nV > 1)) {
        if (rem > 0.34) {
          const stp = min(rem, (rw ? min(5.4, max(a.spd, rem * 0.85)) : g ? max(a.spd, min(g.spd * 1.15, rem * 1.1)) : a.spd * (isR ? 1.18 : 1)) * dt);
          lx = (tx - a.x) / rem; lz = (tz - a.z) / rem; a.x += lx * stp; a.z += lz * stp;
          a.p = stepWalkPhase(a.p, stp, a.arch, a.hs); mv = true; lk = 6;
        } else if (!rw && !g) advanceWay(a, cr);
      } else if (nc) { lx = a.w.x - a.x; lz = a.w.z - a.z; lk = 7; }
      else if (spc) { lx = a.specX - a.x; lz = a.specZ - a.z; lk = 8; }
      else if (gr) { lx = a.grW.x - a.x; lz = a.grW.z - a.z; lk = 4.5; }
      else if (hl || (!cr && walking && dp < 5.5) || tk) { lx = px - a.x; lz = pz - a.z; lk = 5; }
      if (!mv) a.p = (a.p + dt * 0.45) % 1;
      if (lk) turn(a, lx, lz, min(1, dt * lk));

      let gy = a.y;
      if (mv || gy == null) {
        const sy = coll.sidewalkAt?.(a.x, a.z, 2) ?? -1e9;
        const ty = sy > -1e8 ? sy : (coll.surfaceAt?.(a.x, a.z, gy ?? 1e9, 0.9) ?? (heightAt(a.x, a.z) + (a.sw || 0.23)));
        gy = a.y = gy == null || abs(ty - gy) > 1.8 ? ty : gy + cl(ty - gy, -dt * 4.5, dt * 4.5);
      }
      const col = acc(a), k = slot.n++;
      o3.position.set(a.x, gy, a.z);
      o3.rotation.set(gr ? 0.075 * sin(min(a.grT, 1.5) * 2.1) : 0, a.yaw, 0);
      o3.scale.setScalar(a.hs); o3.updateMatrix();
      slot.mesh.setMatrixAt(k, o3.matrix);
      slot.mesh.setColorAt(k, col ? tmpCol.setHex(a.c).lerp(accCol.setHex(col), nc || hl ? 0.2 + 0.07 * sn6 : 0.16) : tmpCol.setHex(a.c));
      slot.arr[k * 3] = a.p; slot.arr[k * 3 + 1] = +mv; slot.arr[k * 3 + 2] = slot.idx;
      if (dp < bestD) { bestD = dp; bestA = a; }
      if (!cr) {
        if ((hl || nc) && dp < talkD) { talkD = dp; talkA = a; }
        const amb = !quietMode && ((simT + (a.hs0 & 7)) % 9) < 3.6 ? (isR && dp < 11 ? ui.rd.rainSay[a.hs0 & 1] : !isR && isKid(a.npc) && dp < 9 ? ui.rd.kidSay[a.hs0 & 1] : '') : '';
        const bt = !open && camera && (hl && dp < 15 ? a.hs2 : walking && (nc || spc) && (bubU === a.npc.uuid || bubCd <= 0) ? a.say : amb);
        if (bt && dp < (hl ? 15 : bubD) && (tmpV.set(a.x, gy + a.hM + 0.32, a.z).project(camera), abs(tmpV.z) < 1 && abs(tmpV.x) < 0.92 && abs(tmpV.y) < 0.92)) {
          a._bt = bt; bubA = a; bubD = hl ? dp * 0.7 : dp; bx = (tmpV.x * 0.5 + 0.5) * innerWidth | 0; by = (-tmpV.y * 0.5 + 0.5) * innerHeight | 0;
        }
      }
    }
    for (const s of slots.values()) {
      s.mesh.count = s.n;
      if ((s.mesh.visible = s.n > 0)) for (const x of [s.mesh.instanceMatrix, s.mesh.instanceColor, s.anim]) if (x) x.needsUpdate = true;
    }

    show(bub, bubA);
    if (bubA) {
      if (!bubA.hl && bubU !== bubA.npc.uuid) { bubU = bubA.npc.uuid; bubCd = 25; }
      bub.textContent = bubA._bt; bub._u = bubA.npc.uuid; cls(bub, 'hail', bubA.hl && !ride);
      bub.style.transform = f(31, [bx, by]);
    } else if (bubU && bubCd < 20) bubU = '';

    nearest = bestD <= 18 ? bestA : null;
    const rn = ride ? null : (walking ? talkA : (bestA?.hl && bestD <= 20 ? bestA : null));
    const rx = ride ? ride.x : rn?.x, rz = ride ? ride.z : rn?.z;
    if ((ringMesh.visible = rx != null)) {
      ringMat.color.setHex(ride ? (ride.m ? 0x38bdf8 : 0x10b981) : acc(rn) || 0x38bdf8);
      ringMesh.scale.setScalar(ride ? 22 + sin(simT * 3.5) * 2.2 : 1.15 + 0.14 * sn6);
      ringMesh.position.set(rx, ride ? heightAt(rx, rz) + 0.32 : rn.y + rn.hM + 0.16 + sin(simT * 3) * 0.035, rz);
      ringMesh.rotation.y = simT * 1.2;
    }
    const onP = bestA && !open && (bestA.hl && !ride ? bestD <= 10 : walking && bestD <= 4.5);
    show(promptEl, onP);
    if (onP) promptEl.innerHTML = bestA.hl && !ride
      ? fmtTpl(st?.inCar ? ui.rd.prCar : ui.rd.prWalk, [esc(bestA.npc.displayName), esc(bestA.rd?.l || bestA.npc.districtShort)])
      : f(0, [esc(bestA.npc.displayName), esc(bestA.npc.districtShort), esc(bestA.spawnTag || occOf(bestA.npc))]);
    syncPill(true);
  }

  function dispose() {
    disposed = true; ready = false; setNav(0); closeDrawer();
    removeEventListener('keydown', onKey, true);
    for (const s of slots.values()) { scene.remove(s.mesh); s.mesh.dispose(); s.g.dispose(); }
    slots.clear(); guMap.clear(); guC.length = subPts.length = hubPts.length = 0; scene.remove(ringMesh);
    [cMat, boneTex, ringGeo, ringMat].forEach(x => x?.dispose?.());
    cMat = boneTex = uB.value = null;
    [promptEl, tickerEl, drawerEl, bub, pillEl].forEach(x => x.remove());
    active.length = crowd.length = social.feed.length = 0;
    [memMap, chatMap, pAff, social.edges, social.topics, social._cd, chunkNets, liveAct, liveCr].forEach(m => m.clear());
  }

  const getJ = (p, m = 'json') => fetch(p).then(r => { if (!r.ok) throw Error(p); return r[m](); });
  const readyPromise = Promise.all([
    getJ('models/citizens/manifest.json'), getJ('data/npc/seoul-citizens.json'), getJ('data/npc/templates.json'),
    getJ(assetUrl('models/citizens/walk-bones.bin'), 'arrayBuffer'),
  ]).then(async ([pack, data, tpl, bBuf]) => {
    const ars = pack.archetypes || [], loaded = await Promise.all(ars.map(a => loadGlbGeometries(assetUrl(a.file))));
    if (disposed) return void loaded.forEach(gs => Object.values(gs).forEach(x => x.dispose()));
    setNpcTemplates(T = tpl); ui = tpl.ui; cfg = { ...ui.dc }; const topics = tpl.soc.tp;
    drawerEl.innerHTML = fmtTpl(ui.dh, [ui.ir.map((x, i) => f(13, [i, x.label])).join(''), ui.st.map(s => f(14, [s])).join(''), esc(topics[0] || ''), topics.map(t => f(13, [esc(t), ''])).join(''), cfg.model, cfg.endpoint]);
    el('c-key').value = getKey();
    const ba = pack.boneAnimation || {}, i16 = new Int16Array(bBuf), f32 = new Float32Array(i16.length), qs = ba.quantScale || 2048;
    for (let i = 0; i < i16.length; i++) f32[i] = i16[i] / qs;
    boneTex = new DataTexture(f32, ba.texWidth || 60, ba.texHeight || 180, RGBAFormat, FloatType);
    boneTex.minFilter = boneTex.magFilter = NearestFilter; boneTex.generateMipmaps = boneTex.flipY = false; boneTex.needsUpdate = true; uB.value = boneTex;
    cMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.76, metalness: 0.02 });
    cMat.onBeforeCompile = sh => { sh.uniforms.uN = uN; sh.uniforms.uB = uB; ui.gl.forEach((p, i) => { const k = i < 4 ? 'vertexShader' : 'fragmentShader'; sh[k] = sh[k].replace(...p); }); };
    citizens = data.citizens || [];
    const seen = new Set();
    for (const c of citizens) {
      const g = c.districtShort || '중구'; (guMap.get(g) || guMap.set(g, []).get(g)).push(c);
      for (const [ak, dst] of [['shelter', subPts], ['work', hubPts], ['leisure', hubPts]]) {
        const a = c.anchors?.[ak], k = a && `${ak[0]}:${a.lat},${a.lon}`;
        if (k && !seen.has(k)) { seen.add(k); dst.push([toX(a.lon), toZ(a.lat)]); }
      }
    }
    for (const [gu, list] of guMap) {
      let sx = 0, sz = 0;
      for (const c of list) { sx += toX(c.anchors.home.lon); sz += toZ(c.anchors.home.lat); }
      guC.push([gu, sx / list.length, sz / list.length]);
    }
    ars.forEach((a, idx) => {
      const [g, ...rest] = Object.values(loaded[idx]); rest.forEach(x => x.dispose()); if (!g) return;
      const bs = new THREE.Sphere(new THREE.Vector3(), 230);
      const mesh = Object.assign(new THREE.InstancedMesh(g, cMat, MAX_VIS), { count: 0, castShadow: true, visible: false, boundingSphere: bs });
      const arr = new Float32Array(MAX_VIS * 3), anim = new mesh.instanceMatrix.constructor(arr, 3);
      anim.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aAnim', anim);
      mesh.setColorAt(0, tmpCol.setHex(0xffffff)); scene.add(mesh);
      slots.set(a.id, { idx, h: a.heightM || 1.68, g, mesh, anim, arr, bs, n: 0 });
    });
    scene.add(ringMesh); ready = true; bump(0);
    if (st?.pos) { const t = todOf(), w = effW(); refreshActive(st.pos.x, st.pos.z, t, w); update(0.016, st.pos, t, w); }
  });

  return {
    readyPromise, social,
    get open() { return open; }, get citizens() { return citizens; }, get active() { return active; }, get crowd() { return crowd; },
    get activeGu() { return curGu; }, get quietMode() { return quietMode; }, get nearest() { return nearest; }, get ride() { return ride; },
    openDrawer, closeDrawer, interactNearest,
    setQuietMode: v => { quietMode = !!v; if (quietMode) show(bub, 0); return quietMode; },
    startRide: x => setNav(x, 0), startSpot: x => setNav(x, 1), sendUtterance, injectTopic, stepSocialNow, update, dispose,
  };
}
