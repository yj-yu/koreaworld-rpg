import * as THREE from '../three-ns.js';
import { DataTexture, RGBAFormat, FloatType, NearestFilter } from 'three';
import { assetUrl } from '../streamer.js';
import { loadGlbGeometries } from '../glb-lite.js';
import {
  MemoryStream, NemotronBridge, selectHonorificRegister, hashString, HONORIFIC_REGISTERS,
  setNpcTemplates, fmtTpl, fmtClk, fmtA, selectSpawnRoster, computeSpawnWeight, SocialEngine, applyWorldEvents, cl, rd, isKid, addMem, npkTrait, mkO, pickCitizenArchetype, spkTp,
} from './core.js';
import './npc.css';

const { hypot: hy, min, max, sin, cos, atan2, abs, round } = Math;
const MAX_VIS = 64, CORE_VIS = 14, CROWD_MAX = 44, KEY = 'seoulsim.nim.key';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
const mkEl = (t, p) => Object.assign(document.createElement(t), p);
const show = (e, v) => { e.style.display = v ? 'block' : 'none'; };
const cls = (e, c, v) => e?.classList.toggle(c, !!v);
const segD = (x, z, s) => { const dx = s.bx - s.ax, dz = s.bz - s.az, l2 = dx * dx + dz * dz, t = l2 ? cl(((x - s.ax) * dx + (z - s.az) * dz) / l2, 0, 1) : 0; return hy(x - s.ax - t * dx, z - s.az - t * dz); };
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
  let lastPX = 1e9, lastPZ = 1e9, lastKey = '', hadSegs = 0, recheckT = 0, simT = 0, unread = 0, ride = null;
  let T, ui, relIdx = 0, cfg = {}, rainShock = false, speedMult = 1, simClockH = null, socClk = 0, socAcc = 0, evAcc = 0, sInfo = null, bubCd = 0, bubU = '', quietMode = true;

  const slots = new Map(), guMap = new Map(), guC = [], social = new SocialEngine(), memMap = new Map(), chatMap = new Map(), pAff = new Map(), hvr = [0, 0];
  const o3 = new THREE.Object3D(), tmpCol = new THREE.Color(), accCol = new THREE.Color(), tmpV = new THREE.Vector3();
  o3.rotation.order = 'YXZ';

  const [promptEl, tickerEl, drawerEl, bub] = ['prompt', 'ticker', 'drawer', ''].map((s, i) => mkEl(i && i < 3 ? 'div' : 'button', s ? { id: 'npc-' + s } : { className: 'npc-bub' }));
  bub.onclick = () => bub._u && openDrawer(bub._u);
  promptEl.onclick = () => interactNearest();
  document.body.append(promptEl, tickerEl, drawerEl, bub);

  const el = id => drawerEl.querySelector('#ni-' + id), H = (id, s) => { const x = el(id); if (x) x.innerHTML = s; }, f = (i, v) => fmtTpl(ui.f[i], v);
  const todOf = () => env?.tod || 'noon', effW = w => (rainShock || (w ?? weather?.mode) === 'rain' ? 'rain' : 'clear'), effH = () => (simClockH ?? (ui?.th[todOf()] ?? 12.5));
  const actIds = () => active.map(a => a.npc.uuid), noOcc = n => n.occupation === '무직', occOf = n => (noOcc(n) ? ui.rd.res : n.occupation);
  const findAg = u => active.find(a => a.npc.uuid === u);
  const findNpc = u => findAg(u)?.npc || citizens.find(c => c.uuid === u);
  const bump = n => { unread = open ? 0 : min(99, unread + n); const b = document.getElementById('npc-btn'); if (b && ui) b.textContent = fmtTpl(ui.rd.hud[+!!unread], [unread]); };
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
      const D = { ...n, ...c, ...r, om, hb, ll, rb: kd ? T.ch.tag : ui.rd.rel[pf >= 0.5 ? 2 : pf > 0.08 ? 1 : 0], hl: n.anchors.home.label, rn: c.weather === 'rain' ? '☔ ' : '', ak: ui.ak[c.activity] || c.activity, hv: hvr[1] ? `⚠ ${rd(hvr[1] / hvr[0] * 100, 1)}%` : ui.f[20], tr: ui.tr[cfg.tier], st: statTxt() };
      D.bio = fmtTpl(ui.bio[kd ? 0 : noOcc(n) ? 2 : 1], D);
      for (const [k, t] of ui.tx) el(k).textContent = fmtTpl(t, D);
      el('hvr').className = 'npc-pill ' + (hvr[1] ? 'warn' : 'ok');
      rb.style.display = kd ? 'none' : '';
      const onR = ride?.n === n && !ride.m, onS = ride?.n === n && ride.m === 1;
      cls(rb, 'on', onR); rb.textContent = fmtTpl(onR ? ui.rd.btnOn : ui.rd.btn, [(onR ? ride : findAg(n.uuid)?.rd || destFor(n)).l]);
      cls(sb, 'on', onS); sb.textContent = fmtTpl(onS ? ui.rd.sOn : ui.rd.sBtn, [ll]);
      H('kv', ui.kv.map(([k, t]) => f(6, [k, esc(fmtTpl(t, D))])).join(''));
      H('mems', getMem(n).retrieve(mkO(31, [q || social.activeTopic || c.placeLabel, Date.now(), c.lat, c.lon, 3])).map(x => f(7, [0, esc(x.memory.text)])).join(''));
      const ec = el('chat');
      ec.innerHTML = (chatMap.get(n.uuid) || []).map(m => f(10, [m.r ? ' user' : '', esc(m.t), m.g ? f(11, [esc(m.g)]) : ''])).join('');
      ec.scrollTop = ec.scrollHeight;
    }
    const r = social.diffusionReach(social.activeTopic, actIds()), sp = el('spd'), svg = el('svg'), pos = new Map(), at = social.activeTopic, C = ui.zc;
    H('soc-m', f(23, [sInfo?.modeLabel || '', fmtClk(effH()), active.length + crowd.length, social.edges.size, r.reached, r.total || active.length, curGu || active[0]?.npc.districtShort || T.pr.d.dist]));
    H('feed', social.feed.length ? social.feed.slice(0, 6).map(e => f(8, encV(e))).join('') : ui.f[9]);
    cls(el('rain'), 'on', rainShock); sp.textContent = `⏱️ ${speedMult}×`; cls(sp, 'on', speedMult > 1);
    if (!svg || !active.length) return;
    let out = ui.f[26];
    for (const a of active) pos.set(a.npc.uuid, [rd(90 + cl((a.x - lastPX) * 1.1, -76, 76), 1), rd(48 + cl((a.z - lastPZ) * 0.55, -36, 36), 1), a]);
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
    document.exitPointerLock?.();
    const t = (uuid && findNpc(uuid)) || nearest?.npc || active[0]?.npc || citizens[0], m = new Map();
    for (const c of [t, ...active.map(a => a.npc), ...citizens]) if (m.size < 24 && !m.has(c.uuid)) m.set(c.uuid, c);
    H('pick', [...m.values()].map(c => f(12, [c.uuid, esc(c.displayName), c.districtShort, findAg(c.uuid) ? ui.rd.near : ''])).join(''));
    open = true; bump(0); cls(drawerEl, 'open', 1); show(promptEl, 0); show(bub, 0); selectCitizen(t); return true;
  }
  const closeDrawer = () => { open = false; cls(drawerEl, 'open', 0); };
  const interactNearest = () => (!ride && nearest?.hl && st?.inCar) ? !!setNav(nearest) : openDrawer(nearest?.npc?.uuid);

  function resolveSpot(n, ax, az, ways, segs, pl, lead, maxD = 68) {
    const h = hashString(n.uuid), free = (x, z, p) => segs.every(s => segD(x, z, s) - s.w * 0.5 >= (p && (s.w >= 12 || s.c < 2) ? max(p, 0.9) : p));
    const clr = (x, z, p) => coll.roofAt(x, z, 1 / 0) <= -1e8 && coverAt(x, z) !== 3 && free(x, z, p);
    const ok = (x, z, p, g) => pl.every(q => hy(q[0] - x, q[1] - z) >= g) && clr(x, z, p);
    if (lead) for (const o of [1.25, -1.25, 1.9]) {
      const ox = cos(lead.yaw) * o, oz = -sin(lead.yaw) * o, pts = lead.pts.map((v, i) => v + (i & 1 ? oz : ox));
      if (ok(lead.x + ox, lead.z + oz, 0.38, 1.05) && pts.every((v, i) => i & 1 || clr(v, pts[i + 1], 0.38))) return { pts, sw: lead.sw, yaw: lead.yaw, x: lead.x + ox, z: lead.z + oz, vi: lead.vi, d: lead.d };
    }
    const sd = h & 1 || -1, t0 = (h % 80 + 10) / 100, ln = ((h % 3) - 1) * 0.4;
    let best, bd = maxD;
    for (const w of ways) if (w.c > 0 && w.c <= 4 && !w.bridge && w.pts?.length > 1) {
      const P = w.pts, off = w.w * 0.5 + (w.c < 2 ? 1.8 + ln : w.c < 4 ? 1.45 + ln * 0.7 : 1.05 + ln * 0.4);
      for (let i = 0; i + 1 < P.length; i++) {
        const [x0, z0] = P[i], [x1, z1] = P[i + 1], dx = x1 - x0, dz = z1 - z0, L = hy(dx, dz), dm = hy((x0 + x1) * 0.5 - ax, (z0 + z1) * 0.5 - az);
        if (L < 12 || dm >= bd) continue;
        const ux = dx / L, uz = dz / L, sb = min(6, L * 0.2), stp = max(4, ~~((L - sb * 2) / 6) + 1);
        for (const g of [sd, -sd]) {
          const nx = uz * g, nz = -ux * g;
          let run = [], bestR = [];
          for (let k = 0; k <= stp; k++) {
            const t = sb + (L - sb * 2) * k / stp, vx = x0 + ux * t + nx * off, vz = z0 + uz * t + nz * off;
            if (clr(vx, vz, 0.35) && (w.w < 12 || free(vx + nx * 2, vz + nz * 2, 0))) run.push(vx, vz);
            else { if (run.length > bestR.length) bestR = run; run = []; }
          }
          if (run.length > bestR.length) bestR = run;
          if (bestR.length < 4) continue;
          const pts = [bestR[0], bestR[1], bestR[bestR.length - 2], bestR[bestR.length - 1]];
          const sx = pts[0] + (pts[2] - pts[0]) * t0, sz = pts[1] + (pts[3] - pts[1]) * t0;
          if (ok(sx, sz, 0.35, 1.8)) { bd = dm; best = { pts, sw: ui.sw[w.c] || 0.23, yaw: atan2(pts[2] - pts[0], pts[3] - pts[1]), x: sx, z: sz }; break; }
        }
      }
    }
    if (best) return best;
    for (let k = 0; k < 10; k++) {
      const a = (h % 360) * 0.0175 + k * 0.9, r = k ? 4 + k * 2 : 0, x = ax + cos(a) * r, z = az + sin(a) * r;
      if (ok(x, z, 1.4, 1.8)) return { pts: [x, z], sw: 0, yaw: a };
    }
  }

  function pickLocalPool(px, pz, gu) {
    if (!guC.length) return citizens;
    const near = guC.map(g => [g.gu, hy(g.x - px, g.z - pz)]).sort((a, b) => a[1] - b[1]);
    curGu = gu || near[0][0];
    const pool = [...new Set([curGu, ...near.slice(0, 3).map(x => x[0])].flatMap(g => guMap.get(g) || []))];
    return pool.length >= 8 ? pool : citizens;
  }

  function refreshActive(px, pz, tod, wMode) {
    if (!ready || disposed) return;
    const h = effH(), wKey = effW(wMode), segs = streamer.roadSegsAround?.(px, pz, 160, 5) || [], ways = [...(streamer.roadWaysAround?.(px, pz, 145) || [])];
    const prevM = new Map(active.map(a => [a.npc.uuid, a])), [cLat, cLon] = toLL(px, pz, 6), gu = detectDistrict?.(cLat, cLon)?.name;
    const pool = pickLocalPool(px, pz, gu);
    const res = sInfo = selectSpawnRoster(pool, mkO(27, [h, wKey, 'auto', curGu, social.activeTopic, cLat, cLon, CORE_VIS, 1, 2026]));
    const next = [], placed = [], leads = new Map(), byId = new Map();
    const mkA = (arch, hs0, sp, ex) => {
      const slot = slots.get(arch), hs = 0.96 + (hs0 % 8) * 0.01, pal = ui.pl[hs0 % ui.pl.length], d = sp.d ?? (hs0 & 2 ? 1 : -1);
      const x = sp.x ?? sp.pts[0], z = sp.z ?? sp.pts[1]; placed.push([x, z]);
      return Object.assign({ arch, hs0, vi: sp.vi ?? +(sp.pts.length > 2 && d > 0), d, hM: (slot?.h || 1.68) * hs, x, z, p: (hs0 % 1000) / 1000, hs, c: pal[(hs0 >>> 3) % pal.length] }, sp, ex);
    };
    if (ride?.ag) { next.push(ride.ag); byId.set(ride.n.uuid, ride.ag); placed.push([ride.ag.x, ride.ag.z]); }
    for (const r of res.roster) {
      if (next.length >= CORE_VIS) break;
      const { npc, target } = r; if (byId.has(npc.uuid)) continue;
      const prev = prevM.get(npc.uuid);
      let ag;
      if (prev && ways.length === hadSegs && hy(prev.x - px, prev.z - pz) <= 88 && (prev.sw || !ways.length) && prev.regime === r.regime) {
        prev.spawnTag = r.spawnTag; prev.weight = r.weight; prev.target = target; ag = prev; placed.push([ag.x, ag.z]);
      } else {
        const hs0 = hashString(npc.uuid), lead = (npc.guardianUuid && byId.get(npc.guardianUuid)) || (r.clusterId && leads.get(r.clusterId));
        let ax = toX(target.lon), az = toZ(target.lat);
        if (hy(ax - px, az - pz) > 68) { const ang = (hs0 % 360) * 0.01745, rad = 9 + (hs0 % 52); ax = px + cos(ang) * rad; az = pz + sin(ang) * rad; }
        const sp = resolveSpot(npc, ax, az, ways, segs, placed, lead); if (!sp) continue;
        ag = mkA(pickCitizenArchetype(npc), hs0, sp, {
          activity: T.sp.ra[r.regime] || 'social_chat', spd: (T.sp.rs[r.regime] || 1.12) * (isKid(npc) ? 0.96 : npc.age >= 65 ? 0.8 : 1), ...r,
        });
      }
      byId.set(npc.uuid, ag); if (r.clusterLead === npc.uuid) leads.set(r.clusterId, ag); next.push(ag);
    }
    if (!ride && !next.some(a => a.hl && hy(a.x - px, a.z - pz) <= 52)) {
      for (const a of next) a.hl = 0;
      const cur = next.find(a => !isKid(a.npc) && hy(a.x - px, a.z - pz) >= 8 && hy(a.x - px, a.z - pz) <= 46);
      if (cur) { cur.hl = 1; cur.rd = destFor(cur.npc, cur.x, cur.z); cur.hs2 = fmtTpl(ui.rd.ask[cur.hs0 & 1], [cur.rd.l]); }
    }
    // Ultra-low-cost district sidewalk crowd: 0 extra JSON bytes, +0 DC, 0 social/LLM overhead
    const cr = [], day = h >= 7.5 && h <= 19.5 && wKey === 'clear', arKeys = [...slots.keys()].filter(k => day || !k.startsWith('kr-child'));
    const baseNpcs = next.length ? next : pool.map(npc => ({ npc, spawnTag: curGu }));
    for (let i = 0; i < CROWD_MAX && baseNpcs.length && arKeys.length; i++) {
      const ref = baseNpcs[i % baseNpcs.length], hs0 = hashString(`${curGu}:${i}:${~~(px / 40)}:${~~(pz / 40)}`);
      const ang = ((hs0 % 360) + i * 137.5) * 0.01745, rad = 10 + (hs0 % 95);
      const sp = resolveSpot({ uuid: `${ref.npc.uuid}#${i}` }, px + cos(ang) * rad, pz + sin(ang) * rad, ways, segs, placed, null, 72);
      if (!sp) continue;
      const arch = arKeys[(hs0 + i) % arKeys.length];
      cr.push(mkA(arch, hs0, sp, {
        npc: ref.npc, spawnTag: ref.spawnTag || curGu, spd: (0.95 + (hs0 % 35) * 0.01) * (arch.startsWith('kr-senior') ? 0.8 : 1), isCrowd: true,
      }));
    }
    active = next; crowd = cr; hadSegs = ways.length; lastPX = px; lastPZ = pz; lastKey = `${wKey}:${~~(h * 2)}`;
  }

  function update(dt, playerPos, tod = 'noon', wMode = 'clear') {
    if (disposed || !ready || !slots.size) return;
    const low = !!isLowSpec?.(), car = st?.car, kmh = abs(car?.speed || 0) * 3.6;
    const fast = !ride && (st?.mode === 'fly' || abs(car?.speed || 0) > 24);
    if (low || fast) {
      for (const s of slots.values()) s.mesh.visible = false;
      ringMesh.visible = false; show(promptEl, 0); show(bub, 0); if (!ride) cls(tickerEl, 'show', 0); return;
    }
    const sdt = dt * speedMult, walking = !st || st.mode === 'walk';
    if (speedMult > 1) simClockH = (effH() + sdt / 120) % 24;
    const { x: px, z: pz } = playerPos, wKey = effW(wMode), h = effH(), key = `${wKey}:${~~(h * 2)}`, py = heightAt(px, pz);
    uN.value = tod === 'night' || h >= 19.5 ? 1 : tod === 'sunset' || h >= 17.5 ? 0.35 : 0;
    if ((((recheckT += dt) > 0.25 || !hadSegs) && streamer.roadWaysAround && [...streamer.roadWaysAround(px, pz, 145)].length !== hadSegs) || key !== lastKey || hy(px - lastPX, pz - lastPZ) > 45) { recheckT = 0; refreshActive(px, pz, tod, wMode); }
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
        if (!m && ra) { ra.x = px + 2; ra.z = pz + 1.5; ra.pts = [ra.x, ra.z]; ra.vi = 0; }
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

    for (const s of slots.values()) { s.n = 0; s.bs.center.set(px, py + 2, pz); }
    let bestA = null, bestD = 1 / 0, talkA = null, talkD = 26, bubA = null, bubD = quietMode ? 11 : 18.5, bx = 0, by = 0;
    const at = social.activeTopic, sn6 = sin(simT * 6), isR = wKey === 'rain';
    const acc = a => (a.hl ? 0x10b981 : a.talkT > 0 ? 0xfbbf24 : a.specT > 0 ? 0xfb7185 : at && !a.isCrowd && social.hasTopic(a.npc.uuid, at) ? 0x22d3ee : 0);
    const put = (slot, a, mv, col) => {
      const gy = a.y = heightAt(a.x, a.z) + a.sw, k = slot.n++;
      o3.position.set(a.x, gy, a.z); o3.rotation.set(0, a.yaw, 0); o3.scale.setScalar(a.hs); o3.updateMatrix();
      slot.mesh.setMatrixAt(k, o3.matrix); slot.mesh.setColorAt(k, col);
      slot.arr[k * 3] = a.p; slot.arr[k * 3 + 1] = +mv; slot.arr[k * 3 + 2] = slot.idx;
      return gy;
    };

    for (let i = 0; i < active.length; i++) {
      const a = active[i]; if (a.ab) continue;
      const slot = slots.get(a.arch); if (!slot || slot.n >= MAX_VIS) continue;
      const dp = hy(a.x - px, ((a.y ?? py) - (playerPos.y || py)) * 2.2, a.z - pz), kd = isKid(a.npc);
      if (a.talkT > 0) a.talkT = max(0, a.talkT - dt);
      if (a.specT > 0) a.specT = max(0, a.specT - dt);
      if (a.wt > 0) a.wt = max(0, a.wt - dt);
      const rw = !ride?.m && ride?.ag === a, P = a.pts, nV = P.length >> 1;
      const tx = rw ? px - 1.3 : P[a.vi * 2], tz = rw ? pz - 1.3 : P[a.vi * 2 + 1], rem = hy(tx - a.x, tz - a.z);
      const nc = a.talkT > 0 && a.w, spc = a.specT > 0, tk = open && sel?.uuid === a.npc.uuid, hl = a.hl && !ride;
      const ps = !rw && (nc || spc || tk || hl || (walking && dp < 2.8) || a.wt > 0);
      let mv = false, lx = 0, lz = 0, lk = 0;
      if (!ps && (rw ? rem > 2.1 : nV > 1)) {
        if (rem > 0.32) {
          const stp = min(rem, (rw ? min(5.4, max(a.spd, rem * 0.85)) : a.spd * (isR ? 1.06 : 0.85)) * dt);
          lx = (tx - a.x) / rem; lz = (tz - a.z) / rem; a.x += lx * stp; a.z += lz * stp;
          a.p = (a.p + stp / (a.hM * 0.82)) % 1; mv = true; lk = 6;
        } else if (!rw) {
          let ni = a.vi + a.d;
          if (ni < 0 || ni >= nV) { a.d = -a.d; ni = cl(a.vi + a.d, 0, nV - 1); a.wt = 1.6 + (a.hs0 % 15) * 0.1; }
          a.vi = ni;
        }
      } else if (nc) { lx = a.w.x - a.x; lz = a.w.z - a.z; lk = 7; }
      else if (spc) { lx = a.specX - a.x; lz = a.specZ - a.z; lk = 8; }
      else if (hl || (walking && dp < 5.5) || tk) { lx = px - a.x; lz = pz - a.z; lk = 5; }
      if (!mv) a.p = (a.p + dt * 0.45) % 1;
      if (lk) turn(a, lx, lz, min(1, dt * lk));

      const col = acc(a), gy = put(slot, a, mv, col ? tmpCol.setHex(a.c).lerp(accCol.setHex(col), nc || hl ? 0.2 + 0.07 * sn6 : 0.16) : tmpCol.setHex(a.c));
      if (dp < bestD) { bestD = dp; bestA = a; }
      if ((hl || nc) && dp < talkD) { talkD = dp; talkA = a; }
      const amb = !quietMode && ((simT + (a.hs0 & 7)) % 9) < 3.6 ? (isR && dp < 11 ? ui.rd.rainSay[a.hs0 & 1] : !isR && kd && dp < 9 ? ui.rd.kidSay[a.hs0 & 1] : '') : '';
      const bt = !open && camera && (hl && dp < 15 ? a.hs2 : walking && (nc || spc) && (bubU === a.npc.uuid || bubCd <= 0) ? a.say : amb);
      if (bt && dp < (hl ? 15 : bubD) && (tmpV.set(a.x, gy + a.hM + 0.32, a.z).project(camera), abs(tmpV.z) < 1 && abs(tmpV.x) < 0.92 && abs(tmpV.y) < 0.92)) {
        a._bt = bt; bubA = a; bubD = hl ? dp * 0.7 : dp; bx = (tmpV.x * 0.5 + 0.5) * innerWidth | 0; by = (-tmpV.y * 0.5 + 0.5) * innerHeight | 0;
      }
    }
    // Lightweight district sidewalk crowd walk step (0 social/memory compute, shared 9 InstancedMesh slots)
    for (let i = 0; i < crowd.length; i++) {
      const a = crowd[i], slot = slots.get(a.arch); if (!slot || slot.n >= MAX_VIS) continue;
      const dp = hy(a.x - px, ((a.y ?? py) - (playerPos.y || py)) * 2.2, a.z - pz), P = a.pts, nV = P.length >> 1;
      let mv = false;
      if (nV > 1) {
        const tx = P[a.vi * 2], tz = P[a.vi * 2 + 1], rem = hy(tx - a.x, tz - a.z);
        if (rem > 0.35) {
          const stp = min(rem, a.spd * 0.85 * dt), lx = (tx - a.x) / rem, lz = (tz - a.z) / rem;
          a.x += lx * stp; a.z += lz * stp; a.p = (a.p + stp / (a.hM * 0.82)) % 1; a.yaw = atan2(lx, lz); mv = true;
        } else {
          let ni = a.vi + a.d;
          if (ni < 0 || ni >= nV) { a.d = -a.d; ni = cl(a.vi + a.d, 0, nV - 1); }
          a.vi = ni; a.p = (a.p + dt * 0.45) % 1;
        }
      } else a.p = (a.p + dt * 0.45) % 1;
      put(slot, a, mv, tmpCol.setHex(a.c));
      if (dp < bestD) { bestD = dp; bestA = a; }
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
  }

  function dispose() {
    disposed = true; ready = false; setNav(0); closeDrawer();
    for (const s of slots.values()) { scene.remove(s.mesh); s.mesh.dispose(); s.g.dispose(); }
    slots.clear(); guMap.clear(); guC.length = 0; scene.remove(ringMesh);
    [cMat, boneTex, ringGeo, ringMat].forEach(x => x?.dispose?.());
    cMat = boneTex = uB.value = null;
    [promptEl, tickerEl, drawerEl, bub].forEach(x => x.remove());
    active.length = crowd.length = social.feed.length = 0;
    [memMap, chatMap, pAff, social.edges, social.topics, social._cd].forEach(m => m.clear());
  }

  const getJ = p => fetch(p).then(r => { if (!r.ok) throw Error(p); return r.json(); });
  const readyPromise = Promise.all([
    getJ('models/citizens/manifest.json'), getJ('data/npc/seoul-citizens.json'), getJ('data/npc/templates.json'),
    fetch(assetUrl('models/citizens/walk-bones.bin')).then(r => { if (!r.ok) throw Error('walk-bones'); return r.arrayBuffer(); }),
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
    for (const c of citizens) { const g = c.districtShort || '중구'; (guMap.get(g) || guMap.set(g, []).get(g)).push(c); }
    for (const [gu, list] of guMap) {
      let sx = 0, sz = 0;
      for (const c of list) { sx += toX(c.anchors.home.lon); sz += toZ(c.anchors.home.lat); }
      guC.push({ gu, x: sx / list.length, z: sz / list.length });
    }
    ars.forEach((a, idx) => {
      const [g, ...rest] = Object.values(loaded[idx]); rest.forEach(x => x.dispose()); if (!g) return;
      const bs = new THREE.Sphere(new THREE.Vector3(), 140);
      const mesh = Object.assign(new THREE.InstancedMesh(g, cMat, MAX_VIS), { count: 0, castShadow: true, visible: false, boundingSphere: bs });
      const arr = new Float32Array(MAX_VIS * 3), anim = new mesh.instanceMatrix.constructor(arr, 3);
      anim.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aAnim', anim);
      mesh.setColorAt(0, tmpCol.setHex(0xffffff)); scene.add(mesh);
      slots.set(a.id, { id: a.id, idx, h: a.heightM || 1.68, g, mesh, anim, arr, bs, n: 0 });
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
