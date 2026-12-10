import * as THREE from '../three-ns.js';
import { DataTexture, RGBAFormat, FloatType, NearestFilter, MeshDepthMaterial } from 'three';
import { assetUrl, segProj, mkEl, ldJ, svJ, n3, getSh } from '../streamer.js';
import { loadGlbGeometries } from '../glb-lite.js';
import {
  MemoryStream, NemotronBridge, selectHonorificRegister, hashString, HONORIFIC_REGISTERS,
  setNpcTemplates, fmtTpl, fmtClk, fmtA, computeSpawnWeight, evalHab, sidewalkFlowMultiplier,
  expandMultiGenRoster, SocialEngine, applyWorldEvents, cl, rd, isKid, addMem, npkTrait, mkO, pickCitizenArchetype, spkTp,
  getArchetypeCadence, stepWalkPhase, pickCrowdArchetype, stepNeighborGreeting, planAt, getDistrictCrowdWeights, stepTrack,
} from './core.js';
import { createCitizenDensity, crowdMix, isWeekend } from './citizen-density.js';
import { wanted, lifeText } from '../traffic/street-life.js';
import { FleetSpecs } from '../fleet/specs.js';
import './npc.css';

const { hypot: hy, min, max, sin, cos, atan2, abs, round, floor, sqrt } = Math;
// [ARCH-3g] 병합 NPC 메시: 다른 아키타입 정점은 셰이더 첫머리에서 클립 밖 한 점으로 보내고 반환(면적 0 → 래스터 없음, 본 텍스처 조회 생략)
const fold = (sh, dec) => { sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${dec}attribute float aKd;`).replace(/void\s+main\s*\(\s*\)\s*\{/, 'void main(){\nif(abs(aKd-aAnim.z)>.5){gl_Position=vec4(0,0,2,1);return;}'); };
const MAX_VIS = 64, CORE_VIS = 14, CROWD_MAX = 40, CS = 500, D = document;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
const show = (e, v) => { e.style.display = v ? 'block' : 'none'; }, cls = (e, c, v) => e?.classList.toggle(c, !!v);
const d2 = (ax, az, bx, bz) => hy(ax - bx, az - bz);
const turn = (a, dx, dz, k) => { const ty = atan2(dx, dz); a.yaw += atan2(sin(ty - a.yaw), cos(ty - a.yaw)) * k; };

export function createNpcManager(
  scene, camera, detectDistrict, manifest, heightAt, coverAt, streamer, coll, st, env, weather, isLowSpec, onToast,
) {
  const NC = getSh().ui.npc, NID = NC.id, NCOL = NC.c, NK = NC.k, NT = NC.t, KEY = NID[0];
  const getKey = () => { try { return sessionStorage[KEY] || ''; } catch { return ''; } };
  const { lat: oLat, lon: oLon, kx, kz } = manifest.origin, uN = { value: 0 }, uB = { value: null };
  const toX = lo => (lo - oLon) * kx, toZ = la => -(la - oLat) * kz, toLL = (x, z, n = 4) => [rd(oLat - z / kz, n), rd(oLon + x / kx, n)];
  const ringGeo = new THREE.TorusGeometry(.11, .014, 6, 20).rotateX(1.85), ringMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: .85, depthWrite: false });
  const ringMesh = Object.assign(new THREE.Mesh(ringGeo, ringMat), { visible: false });

  let cMat, boneTex = null, citizens = [], active = [], crowd = [], nearest = null, sel = null, open = false, ready = false, disposed = false, curGu = '';
  let lastPX = 1e9, lastPZ = 1e9, lastKey = '', lastSig = -1, warmed = false, recheckT = 0, simT = 0, unread = 0, ride = null, trk = null, trkT = 0;
  let dens = null, T, ui, relIdx = 0, cfg = {}, rainShock = false, speedMult = 1, simClockH = null, socClk = 0, socAcc = 0, evAcc = 0, modeLbl = '', bubCd = 0, bubU = '', quietMode = true;

  const slots = new Map(), guMap = new Map(), guC = [], subPts = [], hubPts = [], chunkNets = new Map(), liveAct = new Map(), liveCr = new Map();
  const social = new SocialEngine(), memMap = new Map(), chatMap = new Map(), pAff = new Map(), hvr = [0, 0];
  const o3 = new THREE.Object3D(), tmpCol = new THREE.Color(), accCol = new THREE.Color(), tmpV = new THREE.Vector3();
  o3.rotation.order = 'YXZ';

  const [promptEl, tickerEl, drawerEl, bub, pillEl] = NC.p.map((s, i) => mkEl(i && i < 3 ? 'div' : 'button', s ? { id: 'npc-' + s } : { className: 'npc-bub' }, D.body));
  const setOpen = v => (open = v, cls(drawerEl, 'open', v), cls(pillEl, 'on', v));
  const syncPill = v => { if (cls(pillEl, 'show', v)) { const t = fmtTpl(NT[0], [esc(curGu || T.pr.d.dist), active.length + crowd.length]); if (t !== pillEl._t) pillEl.innerHTML = pillEl._t = t; } };
  const closeDrawer = () => setOpen(false);
  const toggleOpen = () => (open ? closeDrawer() : openDrawer());
  bub.onclick = () => bub._u && openDrawer(bub._u); promptEl.onclick = () => interactNearest(); pillEl.onclick = () => (toggleOpen(), pillEl.blur());
  const onKey = e => ready && !e.repeat && !(e.ctrlKey || e.metaKey || e.altKey) && !/INPUT|TEXTAREA|SELECT/.test(D.activeElement?.tagName) && (e.code === 'KeyN' || /^n$/i.test(e.key)) && (e.preventDefault(), e.stopImmediatePropagation(), toggleOpen());
  addEventListener('keydown', onKey, true);

  const el = id => drawerEl.querySelector('#ni-' + id), H = (id, s) => { const x = el(id); if (x) x.innerHTML = s; }, f = (i, v) => fmtTpl(ui.f[i], v);
  const todOf = () => env?.tod || NK[24], effW = w => (rainShock || (w ?? weather?.mode) === NK[26] ? NK[26] : NK[25]), effH = () => (simClockH ?? (ui?.th[todOf()] ?? 12.5));
  const actIds = () => active.map(a => a.npc.uuid), noOcc = n => n.occupation === NID[12], occOf = n => (noOcc(n) ? ui.rd.res : n.occupation);
  const findAg = u => active.find(a => a.npc.uuid === u), findNpc = u => findAg(u)?.npc || citizens.find(c => c.uuid === u);
  const bump = n => { unread = open ? 0 : min(99, unread + n); const b = D.getElementById(NID[1]); if (b && ui) b.textContent = fmtTpl(ui.rd.hud[+!!unread], [unread]); };
  const statTxt = () => { const t = hvr[0] + social._s[1], v = hvr[1] + social._s[2]; return f(15, [t, rd(100 - (t ? v / t * 100 : 0), 1)]); };
  const encV = e => [esc(e.aName), esc(e.bName), e.expectedRegister, HONORIFIC_REGISTERS[e.expectedRegister]?.nameKo || '', fmtA(e.affinity), e.diffused ? ui.f[2] : '', esc(e.reply)];

  const getMem = n => memMap.get(n.uuid) || (() => {
    const ms = new MemoryStream({ maxMemories: 48 }), now = Date.now(), an = n.anchors, h = npkTrait(n)[0];
    for (const [tpl, dt, imp, k] of ui.mi) if (an[k]) addMem(ms, fmtTpl(tpl, [an[k].label, n.housing_type, n.family_type, n.occupation, h]), now - dt, imp, an[k].lat, an[k].lon, [an[k].label]);
    for (const [u, k] of (n.rel || []).slice(0, 2)) { const o = findNpc(u); o && addMem(ms, fmtTpl(ui.rl[k], [o.displayName, (k === 'c' ? an.work : k === 'n' ? an.home : an.leisure)?.label || an.home.label]), now - 9e5, .7, null, null, ['rel']); }
    for (const e of saved[n.uuid]?.m || []) addMem(ms, ...e);
    return memMap.set(n.uuid, ms), ms;
  })();

  // [CIT-4] 태우기 목적지: 계획 현재 행의 앵커(비 오면 shelter, 650m까지). 60m 안이면 예전처럼 직장/여가 쪽
  const destFor = (n, x = st?.pos.x || 0, z = st?.pos.z || 0, m = 0) => {
    const an = n.anchors, p = !m && an[effW() === NK[26] ? 'shelter' : planAt(n, effH())?.[3]], g = c => [toX(c.lon) - x, toZ(c.lat) - z];
    let c = p, [dx, dz] = p ? g(p) : [0, 0], d = hy(dx, dz);
    if (!p || d < 60) { c = (m ? an.leisure : an.work) || an.shelter; [dx, dz] = g(c); d = hy(dx, dz) || 1; }
    const r = (c === p ? min(d, 650) : cl(d, m ? 160 : 320, m ? 540 : 650)) / d;
    return { x: x + dx * r, z: z + dz * r, l: c.label };
  };
  // [CIT-4] 추적 NPC 1명(마지막으로 말 건, 태운 지명 페르소나). 익명 군중은 해당 없음
  const track = n => { if (!n?.plan || isKid(n) || trk?.n === n) return; const o = trk && findAg(trk.n.uuid); if (o) o._g = 0; trk = { n }; trkT = 9; };
  const aim = a => {
    if (!a?.pts || !trk?.a) return;
    const P = a.pts, k = P.length - 2, g = a._g = [toX(trk.a.lon), toZ(trk.a.lat)];
    if (k > 0) { a.d = d2(P[k], P[k + 1], ...g) < d2(P[0], P[1], ...g) ? 1 : -1; a._tv = -1; }
  };

  const setNav = (x, m = 0) => {
    const n = x?.npc || x, ag = x?.npc ? x : n && findAg(n.uuid);
    if (ride?.ag) ride.ag.ab = 0;
    if (!n || (!m && isKid(n)) || (ride?.n === n && ride.m === m)) { ride = null; cls(tickerEl, 'show', 0); render(); return null; }
    const d = !m && ag?.rd || destFor(n, m ? st?.pos.x : ag?.x, m ? st?.pos.z : ag?.z, m); if (!m && ag) ag.hl = 0;
    ride = { m, ag, n, ...d, cd: 0 }; closeDrawer(); m || track(n);
    onToast?.(fmtTpl(m ? ui.rd.sGo : ui.rd.board[n.age >= 65 ? 2 : hashString(n.uuid) & 1], m ? [n.displayName, d.l] : [d.l]));
    return ride;
  };

  const swFor = (n, h, w, z = 0, g = 0) => computeSpawnWeight(n, mkO(27, [h, w, z, g, social.activeTopic]));
  const ctxFor = n => {
    const h = effH(), w = effW(), ag = findAg(n.uuid), sw = ag || swFor(n, h, w), tg = sw.target;
    return mkO(14, [todOf(), h, w, ag?.activity || sw.activity || T?.sp.ra[sw.regime] || NID[2], tg.label, n.anchors.shelter.label || tg.label, sw.spawnTag, sw.weight, ...(ag ? toLL(ag.x, ag.z) : [rd(tg.lat, 4), rd(tg.lon, 4)])]);
  };
  const interFor = n => {
    const p = ui.ir[relIdx] || ui.ir[0], b = pAff.get(n.uuid) || 0;
    const me = life?.n, nb = me && me.districtShort === n.districtShort ? .25 : 0;
    return { ...p, age: me ? me.age : p.age ?? n.age, familiarity: cl((p.familiarity ?? .15) + b + nb, 0, 1), relation: b >= .5 && p.relation === NT[6] ? NT[7] : p.relation };
  };

  const exportJsonl = () => {
    const rows = [...social.feed, { type: T.soc.ev[3], ...social.diffusionReach(social.activeTopic, actIds()), edges: [...social.edges.values()] }];
    const u = URL.createObjectURL(new Blob(rows.map(r => JSON.stringify(r) + '\n')));
    mkEl('a', { href: u, download: ui.f[18] }).click(); setTimeout(() => URL.revokeObjectURL(u), 999); onToast?.(f(3, [rows.length]));
  };

  function render(q = '', ctxIn) {
    if (!ui || !open) return;
    const RD = ui.rd, at = social.activeTopic;
    if (sel) {
      const n = sel, c = ctxIn || ctxFor(n), ir = interFor(n), r = selectHonorificRegister(n, ir, ir), pf = pAff.get(n.uuid) || 0, rb = el(NK[2]), sb = el(NK[3]), kd = isKid(n);
      const om = occOf(n), hb = npkTrait(n).join(', '), ll = n.anchors.leisure?.label || c.placeLabel;
      const D2 = { ...n, ...c, ...r, om, hb, ll, rb: kd ? T.ch.tag : RD.rel[pf >= .5 ? 2 : pf > .08 ? 1 : 0], hl: n.anchors.home.label, rn: c.weather === NK[26] ? '☔ ' : '', ak: ui.ak[c.activity] || c.activity, rl: n.rel?.map(([u, k]) => ui.rn[k] + ' ' + findNpc(u)?.displayName).join(', ') || '-', hv: hvr[1] ? `⚠ ${rd(hvr[1] / hvr[0] * 100, 1)}%` : ui.f[20], tr: ui.tr[cfg.tier], st: statTxt() };
      D2.bio = fmtTpl(ui.bio[kd ? 0 : noOcc(n) ? 2 : 1], D2);
      for (const [k, t] of ui.tx) el(k).textContent = fmtTpl(t, D2);
      el(NK[15]).className = NID[7] + (hvr[1] ? 'warn' : 'ok');
      rb.style.display = kd ? 'none' : '';
      const onR = ride?.n === n && !ride.m, onS = ride?.n === n && ride.m === 1;
      cls(rb, 'on', onR); rb.textContent = fmtTpl(onR ? RD.btnOn : RD.btn, [(onR ? ride : findAg(n.uuid)?.rd || destFor(n)).l]);
      cls(sb, 'on', onS); sb.textContent = fmtTpl(onS ? RD.sOn : RD.sBtn, [ll]);
      const lb = el('live'); if (lb) { lb.style.display = kd ? 'none' : ''; cls(lb, 'on', life?.n === n); lb.textContent = fmtTpl(LV[+(life?.n === n)], [n.displayName]); }
      H(NK[21], ui.kv.map(([k, t]) => f(6, [k, esc(fmtTpl(t, D2))])).join(''));
      H(NK[20], getMem(n).retrieve(mkO(31, [q || at || c.placeLabel, Date.now(), c.lat, c.lon, 3])).map(x => f(7, [0, esc(x.memory.text)])).join(''));
      const ec = el(NK[19]); ec.innerHTML = (chatMap.get(n.uuid) || []).map(m => f(10, [(m.r ? ' user' : '') + (m.o ? ' old' : ''), esc(m.t), m.g ? f(11, [esc(m.g)]) : ''])).join(''); ec.scrollTop = ec.scrollHeight;
    }
    const r = social.diffusionReach(at, actIds()), sp = el(NK[6]), svg = el(NK[18]), pos = new Map(), C = ui.zc;
    H(NK[16], f(23, [modeLbl, fmtClk(effH()), active.length + crowd.length, social.edges.size, r.reached, r.total || active.length, curGu || active[0]?.npc.districtShort || T.pr.d.dist]));
    H(NK[17], social.feed.length ? social.feed.slice(0, 6).map(e => f(8, encV(e))).join('') : ui.f[9]);
    cls(el(NK[5]), 'on', rainShock); sp.textContent = fmtTpl(NT[1], [speedMult]); cls(sp, 'on', speedMult > 1);
    if (!svg) return;
    let out = ui.f[26];
    for (const a of active) pos.set(a.npc.uuid, [rd(90 + cl((a.x - lastPX) * .72, -76, 76), 1), rd(48 + cl((a.z - lastPZ) * .36, -36, 36), 1), a]);
    for (const e of social.edges.values()) { const p = pos.get(e.a), q2 = pos.get(e.b); if (p && q2) out += f(27, [p[0], p[1], q2[0], q2[1], e.sharedTopics?.length ? C.tp : C.e, rd(.7 + cl((e.affinity + 1) * .9, 0, 1.8), 1)]); }
    for (const [u, [px, py, a]] of pos) {
      const s = sel?.uuid === u, c = a.talkT > 0 ? C.t : a.specT > 0 ? C.r : at && social.hasTopic(u, at) ? C.tp : (C[a.zone] || C[NT[4]]);
      out += f(28, [px, py, s ? 4.4 : 3.2, c, s ? C.s : C.d, s ? 1.4 : .8, esc(a.npc.displayName), esc(u)]);
    }
    svg.innerHTML = out;
  }

  const injectTopic = (raw, quiet) => {
    const n = sel || nearest?.npc || active[0]?.npc, txt = (raw || T?.soc.tp[0] || '').trim(), c = n && txt && ctxFor(n);
    const ev = c && social.injectTopic(n, txt, mkO(32, [getMem(n), c.lat, c.lon, c.placeLabel]));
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

  const actF = [closeDrawer, exportJsonl, () => sel && setNav(sel), () => sel && setNav(sel, 1), () => injectTopic(el(NK[22])?.value),
    () => { rainShock = !rainShock; st?.pos && refreshActive(st.pos.x, st.pos.z, todOf(), effW()); onToast?.(f(5, [rainShock ? 'ON' : 'OFF'])); render(); },
    () => { speedMult = speedMult < 10 ? 10 : speedMult < 60 ? 60 : 1; simClockH = speedMult > 1 ? effH() : null; render(); }];
  drawerEl.onclick = ({ target: t }) => {
    const nd = t.closest?.(NID[9]); if (nd) return void selectCitizen(findNpc(nd.dataset.u));
    const idx = NK.indexOf(t.id?.slice(3));
    if (t === drawerEl) closeDrawer(); else if (t.id === 'ni-live') liveAs(sel); else if (idx >= 0 && idx < 7) actF[idx](); else if (t.tagName === 'BUTTON' && t.closest(NID[8])) void sendUtterance(t.textContent);
  };
  drawerEl.onchange = ({ target: { id, value: v } }) => {
    const k = id.slice(3), tv = v.trim();
    if (k === NK[7]) selectCitizen(findNpc(v));
    else if (k === NK[8]) { relIdx = +v; render(); }
    else if (k === NID[6]) try { tv ? (sessionStorage[KEY] = tv) : sessionStorage.removeItem(KEY); } catch {}
    else { cfg[k.slice(2)] = tv || cfg[k.slice(2)]; if (k === NK[9]) { if (v > NID[3]) el(NID[5]).value = cfg.endpoint = ui.dc[NK[v === NID[4] ? 10 : 11]]; el('c-model').value = cfg.model = ui.dc[v === LM ? 'wm' : 'model']; lmPick(v === LM); render(); } else if (k === 'c-model' && cfg.tier === LM) lmPick(1); }
  };
  drawerEl.onsubmit = e => { e.preventDefault(); const i = el(NK[23]), v = i?.value.trim(); if (v) { i.value = ''; void sendUtterance(v); } };

  // 시민으로 살아보기: 고른 시민의 모습, 나이, 동네로 바꾸고 그 사람의 하루 계획(routines.json)을 따라 산다.
  // 게임 시계는 실제 90초에 1시간씩 흐르고, 계획 블록의 장소에 닿으면 보상을 받는다. 다른 시민은 그 나이에 맞춰 말을 건다.
  let life = null, LV;
  const lifeKey = KEY + '.life', G = () => window.__game, todIdx = h => (h < 6.5 || h >= 19.5 ? 2 : h < 10 ? 3 : h < 17 ? 0 : 1);
  let lx = null;
  function liveAs(n, quiet) {
    const L = ui.lv, g = G();
    if (life) { const was = life; life = null; simClockH = null; try { localStorage.removeItem(lifeKey); } catch {} cls(tickerEl, 'show', 0);
      lx?.end(); lx = null; const raw = ldJ(L.ak); raw && g?.avatar?.apply(raw, false); g?.setSkinMode?.(ldJ(L.sk) === 'avatar' ? 'avatar' : 'suit', true);
      if (was.n === n || !n) { onToast?.(fmtTpl(L.end, [was.n.displayName])); render(); return; } }
    if (!n || isKid(n) || !n.plan) return;
    const f = n.sex === T.ch.sx[1], y = n.age < 35, off = !noOcc(n) && !/판매|음식|운전|경비|청소|건설|조작|정비/.test(n.occupation);
    g?.setSkinMode?.('avatar', true);
    g?.avatar?.apply({ body: f ? 'f' : 'm', preset: off && !y ? (f ? 'office-f' : 'office') : f ? 'casual-f' : y ? 'hoodie' : 'casual', face: hashString(n.uuid) % 3, mouth: 1, colors: { hair: n.age >= 62 ? '#b9b6b0' : n.age >= 50 ? '#4a4038' : '#221a14' } }, false);
    life = { n, done: new Set(), k: '' }; lx || import(/* @vite-ignore */ new URL('npc/npc-life.js', D.baseURI).href).then(m => m.create({ g, ui, toast: onToast, find: findNpc })).then(x => life ? (lx = x) : x.end(), () => {}); simClockH = quiet ? simClockH ?? effH() : n.plan.find(r => r[2] !== 'home_rest')?.[0] ?? effH();
    try { localStorage[lifeKey] = n.uuid; } catch {}
    const hm = n.anchors.home; if (!quiet) { void g?.teleport?.(toX(hm.lon), toZ(hm.lat)); onToast?.(fmtTpl(L.go, [n.displayName, hm.label])); closeDrawer(); }
    render();
  }
  function lifeStep(dt, px, pz) {
    const L = ui.lv, n = life.n, h = simClockH = ((simClockH ?? effH()) + dt / 90) % 24, b = planAt(n, h), ti = todIdx(h), g = G();
    if (env && env.tod !== L.t[ti]) env.applyTod(ti);
    if (!b) return;
    const an = n.anchors[b[3]] || n.anchors.home, tx = toX(an.lon), tz = toZ(an.lat), d = round(d2(tx, tz, px, pz)), k = b[0] + b[2];
    lx?.step(dt, { n, b, an, tx, tz, d, h, done: life.done.has(k), rain: effW() === NK[26], adv: m => { simClockH = (simClockH + m / 60) % 24; } });
    if (k !== life.k) { life.k = k; if (!life.done.has(k)) onToast?.(fmtTpl(L.now, [fmtClk(h), ui.ak[b[2]] || b[2], an.label])); }
    const dir = (x, z) => ui.rd.dirs[round(((atan2(x - px, pz - z) * 57.3 + 360) % 360) / 45) & 7], ak = ui.ak[b[2]] || b[2];
    const pay = (xp, won, m, mt, la, lo) => {
      const [k0, k1, k2] = ui.rd.sk, s = ldJ(k0, {}), p = ldJ(k1, {});
      s.xp = ~~s.xp + xp; s.won = ~~s.won + won; (p.xp ||= {})[k2] = max(~~p.xp[k2], s.xp); svJ(k0, s); svJ(k1, p);
      if (m) { addMem(getMem(m), mt, Date.now(), .85, la, lo, ['p']); saveMem(m); }
    };
    if (d <= 45 && !life.done.has(k)) { life.done.add(k); pay(40, 2e3, n, fmtTpl(L.mem, [an.label, ak]), an.lat, an.lon); onToast?.(fmtTpl(L.done, [ak, an.label])); }
    // 작은 사건: 출근,업무 블록 절반이 지나도 멀면 직장 전화, 자유 시간엔 가까운 이웃의 심부름 부탁, 비 오면 옆 사람에게 우산.
    if (/comm|work/.test(b[2]) && !life.done.has(k) && life.lw !== k && h - b[0] > (b[1] - b[0]) * .5 && d > 300) { life.lw = k; onToast?.(fmtTpl(L.late, [an.label])); }
    const q = life.q, nb = active.find(a => a.npc !== n && !isKid(a.npc) && d2(a.x, a.z, px, pz) < 12), nr = nb && d2(nb.x, nb.z, px, pz);
    if (!q && (life.qT = (life.qT || 0) + dt) > 100 && !/comm|work|home/.test(b[2]) && nr && nr < 12) {
      const op = citizens.flatMap(c => L.qa.map(k => c.anchors[k]).filter(t => t && (t.d = d2(toX(t.lon), toZ(t.lat), px, pz)) > 120 && t.d < 900)), to = op[hashString(nb.npc.uuid) % op.length], qx = to && toX(to.lon), qz = to && toZ(to.lat);
      if (to) { life.q = { m: nb.npc, l: to.label, x: qx, z: qz }; onToast?.(fmtTpl(L.ask, [nb.npc.displayName, to.label])); }
      life.qT = 0;
    }
    if (q && d2(q.x, q.z, px, pz) <= 30) { life.q = null; pAff.set(q.m.uuid, cl((pAff.get(q.m.uuid) || 0) + .2, 0, 1)); pay(60, 3e3, q.m, fmtTpl(L.qmem, [q.l])); onToast?.(fmtTpl(L.qdone, [q.m.displayName])); }
    if (effW() === NK[26] && nr && nr < 2.6 && !(life.um ||= new Set()).has(nb.npc.uuid)) {
      const m = nb.npc; life.um.add(m.uuid); pAff.set(m.uuid, cl((pAff.get(m.uuid) || 0) + .15, 0, 1)); pay(15, 0, m, L.umem); onToast?.(fmtTpl(L.um, [m.displayName]));
    }
    tickerEl.innerHTML = fmtTpl(L.tk, [esc(n.displayName), n.age, esc(occOf(n)), fmtClk(h), esc(ak), esc(an.label), life.done.has(k) ? L.ok : d + 'm ' + dir(tx, tz)])
      + (life.q ? '<br>' + fmtTpl(L.qtk, [esc(life.q.m.displayName), esc(life.q.l), round(d2(life.q.x, life.q.z, px, pz)) + 'm ' + dir(life.q.x, life.q.z)]) : '');
    cls(tickerEl, 'show', 1);
  }

  // 브라우저 내장 AI (tier3, 선택 기능): 고른 사람만 public/llm/npc-llm.js와 모델을 받는다. 준비 전에는 미리 써둔 대사로 대답한다.
  const LM = 'tier3', lmKey = KEY + '.llm', lmMod = () => import(/* @vite-ignore */ new URL('llm/npc-llm.js', D.baseURI).href);
  const lmGet = () => lmMod().then(m => m.get(cfg.model, t => H('tier', t)), () => 0);
  const lmPick = on => { try { on ? (localStorage[lmKey] = cfg.model) : localStorage.removeItem(lmKey); } catch {} on && lmGet(); };

  // 플레이어와의 기억 저장 (localStorage): 시민별 최근 기억 10개, 호감도, 대화 8줄. 최근 40명까지.
  const memKey = KEY + '.mem', saved = ldJ(memKey, {});
  const saveMem = n => {
    const ms = memMap.get(n.uuid); if (!ms) return;
    saved[n.uuid] = { m: ms.entries.filter(e => e.tags.includes('p')).slice(-10).map(e => [e.text, e.timestamp, e.importance, e.lat, e.lon, e.tags]), a: pAff.get(n.uuid) || 0, c: (chatMap.get(n.uuid) || []).slice(-8).map(({ r, t, g }) => ({ r, t, g })), t: Date.now() };
    for (const u of Object.keys(saved).sort((a, b) => saved[b].t - saved[a].t).slice(40)) delete saved[u];
    svJ(memKey, saved);
  };
  for (const [u, v] of Object.entries(saved)) { pAff.set(u, v.a || 0); chatMap.set(u, (v.c || []).map(m => ({ ...m, o: 1 }))); }

  async function sendUtterance(text, met) {
    if (!sel || disposed) return;
    const n = sel, c = ctxFor(n), ir = interFor(n), ms = getMem(n), msgs = chatMap.get(n.uuid) || [];
    msgs.push({ r: 1, t: text }); chatMap.set(n.uuid, msgs); render(text, c);
    const w2 = T.soc.we.slice(2).includes(c.activity), evObj = w2 || social.activeTopic ? { name: social.activeTopic || c.placeLabel, type: w2 ? c.activity : NT[5] } : null;
    const lf = cfg.tier === LM && await lmGet(), res = await new NemotronBridge({ ...cfg, tier: cfg.tier === LM && !lf ? NID[3] : cfg.tier, fetchFn: lf || void 0, apiKey: getKey() }).generateDialogue(mkO(30, [n, ir, { ...c, setting: ir.setting, event: evObj, met, ak: ui.ak[c.activity] || c.activity, plan: n.plan?.filter(r => r[2] !== 'home_rest').map(r => `${fmtClk(r[0])} ${ui.ak[r[2]]}(${n.anchors[r[3]]?.label})`).join(', '), who: life && fmtTpl(ui.lv.who, [life.n.displayName, life.n.age, occOf(life.n), life.n.districtShort]), lt: met && saved[n.uuid]?.c?.findLast(m => m.r && m.t !== ui.gr)?.t?.slice(0, 18) }, ms.retrieve(mkO(31, [text, Date.now(), c.lat, c.lon, 4])), text]));
    if (disposed) return;
    const { honorific: h, compliance: cp } = res;
    hvr[0]++; hvr[1] += !cp.compliant; pAff.set(n.uuid, cl((pAff.get(n.uuid) || 0) + .04, 0, 1));
    addMem(ms, f(17, [text, res.reply.split(/(?<=[.!?])/)[0]]), Date.now(), .86, c.lat, c.lon, [c.placeLabel, h.level, 'p']);
    msgs.push({ t: res.reply, g: f(16, [h.level, h.nameKo]) }); render(text, c); saveMem(n);
  }

  function selectCitizen(n) { if (!n) return; sel = n; track(n); el(NK[7]).value = n.uuid; const cm = chatMap.get(n.uuid); cm?.some(m => !m.o) ? render() : (cm || chatMap.set(n.uuid, []), void sendUtterance(ui.gr, !!cm?.length)); }
  function openDrawer(uuid) {
    if (disposed || !citizens.length) return false;
    D.exitPointerLock?.();
    const loc = poolFor(st?.pos.x || 0, st?.pos.z || 0, curGu)[1];
    const t = (uuid && findNpc(uuid)) || nearest?.npc || active[0]?.npc || loc[0] || citizens[0], m = new Map();
    for (const c of [t, ...active.map(a => a.npc), ...loc, ...citizens]) if (m.size < 24 && !m.has(c.uuid)) m.set(c.uuid, c);
    H(NK[7], [...m.values()].map(c => f(12, [c.uuid, esc(c.displayName), c.districtShort, findAg(c.uuid) ? ui.rd.near : ''])).join(''));
    setOpen(true); bump(0); show(promptEl, 0); show(bub, 0); selectCitizen(t); return true;
  }
  const interactNearest = () => (!ride && nearest?.hl && st?.inCar) ? !!setNav(nearest) : openDrawer(nearest?.npc?.uuid);

  function poolFor(wx, wz, gu, n = 3) {
    if (!guC.length) return [gu || NID[11], citizens];
    const near = guC.map(g => [g[0], d2(g[1], g[2], wx, wz)]).sort((a, b) => a[1] - b[1]);
    const g0 = gu || near[0][0], pool = [...new Set([g0, ...near.slice(0, n).map(x => x[0])].flatMap(g => guMap.get(g) || []))];
    return [g0, pool.length >= 8 ? pool : citizens];
  }

  const minDist = (pts, x, z) => { let b = 1e9; for (const p of pts) b = min(b, d2(p[0], p[1], x, z)); return b; };
  const swA = (x, z, d = 1) => coll.sidewalkAt?.(x, z, d) ?? -1e9, rfA = (x, z) => coll.roofAt(x, z, 1 / 0), hRd = (x, z) => coll.hasRoad?.(x, z);
  const swOk = (x, z, d = 1) => swA(x, z, d) > -1e8 && rfA(x, z) <= -1e8, mid = t => t * CS + 250;
  const pickW = (chs, ws, r) => { for (let i = 0; i < chs.length; i++) if ((r -= ws[i]) <= 0) return chs[i]; return chs[0]; };
  const netFlow = (chs, h, wKey) => {
    const ws = chs.map(c => c.v * sidewalkFlowMultiplier(c.zn, h, wKey) * min(2.4, c.l / 40) * (c.c <= 2 && /sub|com/.test(c.zn) ? 1.7 : c.c >= 4 && c.zn === NT[4] ? .45 : 1));
    return [ws, ws.reduce((a, b) => a + b, 0)];
  };
  const kidXY = (g, ks = 1) => {
    const x = g.x - sin(g.yaw) * .8 + cos(g.yaw) * .52 * ks, z = g.z - cos(g.yaw) * .8 - sin(g.yaw) * .52 * ks;
    return swOk(x, z, 2) ? [x, z] : [g.x - sin(g.yaw) * .95, g.z - cos(g.yaw) * .95];
  };

  function getChunkNet(tx, tz) {
    const k = `${tx},${tz}`, pk = hRd(tx, tz);
    if (!pk || !coll.sidewalkAt) return chunkNets.delete(k), null;
    const hit = chunkNets.get(k); if (hit?.pk === pk) return hit;
    const bldgs = [], xLo = tx * CS - 80, xHi = (tx + 1) * CS + 80, zLo = tz * CS - 80, zHi = (tz + 1) * CS + 80;
    n3((dx, dz) => { for (const b of coll.byChunk?.get(`${tx + dx},${tz + dz}`) || []) if (b.bx === undefined) bldgs.push(b); });
    for (const b of coll.extra || []) if (b.x1 >= xLo && b.x0 <= xHi && b.z1 >= zLo && b.z0 <= zHi) bldgs.push(b);
    const chs = [];
    for (const w of streamer.roadWaysAround?.(mid(tx), mid(tz), 10) || []) {
      if (w.c < 1 || w.c > 4 || w.bridge || w.ys || !(w.pts?.length > 1)) continue;
      const P = w.pts, hw = w.w * .5, cands = w.c <= 1 ? [[hw + 1.9, .46], [hw + .9, .18]] : w.c <= 3 ? [[hw + 1.45, .34], [hw + .9, .18]] : [[hw + .9, .18]];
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
                const gY = b.top - my > 16 ? heightAt((b.x0 + b.x1) * .5, (b.z0 + b.z1) * .5) : my;
                if (b.top < my - 5 || gY > my + 12) continue;
                nb++; if (d <= 32) fb++;
                const bh = max(3, b.top - gY), ar = cl((b.x1 - b.x0) * (b.z1 - b.z0), 40, 2200);
                if (b.k === 3 || b.k === 7 || bh >= 20) cv += ar * cl(bh / 3.3, 1, 30); else if (b.k === 4) cc++; else rc++;
              }
              const ds = minDist(subPts, mx, mz), slp = hy(heightAt(mx + 14, mz) - heightAt(mx - 14, mz), heightAt(mx, mz + 14) - heightAt(mx, mz - 14)) / 28;
              const hab = evalHab(coverAt(mx, mz), my, slp, w.c, fb, nb, cv, rc, cc, ds, min(ds, minDist(hubPts, mx, mz)));
              if (hab) {
                const p = [raw[0][0], raw[0][1]], u = [0]; let lw = raw[0][3], l = 0;
                for (let i = 1; i < raw.length; i++) {
                  const [cx, cz, , clw] = raw[i], px0 = p.at(-2), pz0 = p.at(-1); lw = min(lw, clw);
                  if (i + 1 < raw.length) {
                    const [nx2, nz2] = raw[i + 1], dx = nx2 - px0, dz = nz2 - pz0, L = hy(dx, dz);
                    if (L > .2 && L < 22 && abs((cx - px0) * dz - (cz - pz0) * dx) / L < .18 && swA((px0 + nx2) * .5, (pz0 + nz2) * .5) > -1e8) continue;
                  }
                  const sl = d2(cx, cz, px0, pz0);
                  if (sl >= .6) { p.push(cx, cz); u.push(l += sl); }
                }
                if (p.length >= 4 && l >= 10)
                  chs.push({ tx, tz, p, u, l, y0: raw[0][2], y1: raw.at(-1)[2], x: mx, z: mz, c: w.c, w: lw, v: hab[0], zn: hab[1], n0: [], n1: [] });
              }
            }
          }
          raw = []; rLen = 0;
        };
        for (let i = 0; i + 1 < P.length; i++) {
          const [x0, z0] = P[i], [x1, z1] = P[i + 1], segL = d2(x1, z1, x0, z0); if (segL < .4) continue;
          const ux = (x1 - x0) / segL, uz = (z1 - z0) / segL, nx = uz * s, nz = -ux * s, stp = max(1, round(segL / 4.2));
          for (let j = raw.length ? 1 : 0; j <= stp; j++) {
            const t = j / stp, bx = x0 + (x1 - x0) * t, bz = z0 + (z1 - z0) * t;
            let vx = 0, vz = 0, sy = -1e9, lw = 0;
            for (const [off, w2] of cands) {
              const tx2 = bx + nx * off, tz2 = bz + nz * off, y2 = swA(tx2, tz2);
              if (y2 > -1e8 && swA(tx2 + nx * .22, tz2 + nz * .22) > -1e8 && swA(tx2 - nx * .22, tz2 - nz * .22) > -1e8 && rfA(tx2, tz2) <= -1e8 && coverAt(tx2, tz2) !== 3) { vx = tx2; vz = tz2; sy = y2; lw = w2; break; }
            }
            if (sy <= -1e8) { flush(); continue; }
            const last = raw.at(-1), ds = last ? d2(vx, vz, last[0], last[1]) : 0;
            if (last && (ds > 9.5 || (ds > .4 && abs(sy - last[2]) / ds > .145))) flush();
            if (!raw.length || ds >= 1.1) {
              if (raw.length) rLen += d2(vx, vz, raw.at(-1)[0], raw.at(-1)[1]);
              raw.push([vx, vz, sy, lw]);
              if (rLen >= 125) { const tail = raw.at(-1); flush(); raw.push(tail); }
            }
          }
        }
        flush();
      }
    }
    return chunkNets.set(k, { tx, tz, pk, chs, ls: '' }).get(k);
  }

  function activeNets(tx0, tz0) {
    for (const [k, n] of chunkNets) if (!hRd(n.tx, n.tz) || abs(n.tx - tx0) > 2 || abs(n.tz - tz0) > 2) chunkNets.delete(k);
    const nets = []; n3((dx, dz) => { const n = getChunkNet(tx0 + dx, tz0 + dz); if (n) nets.push(n); });
    const ls = nets.map(n => `${n.tx},${n.tz}`).join('|');
    if (nets.some(n => n.ls !== ls)) {
      const all = nets.flatMap(n => n.chs); for (const c of all) c.n0.length = c.n1.length = 0;
      for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
        const A = all[i], B = all[j], pa = A.p, pb = B.p;
        for (const ea of [0, 1]) for (const eb of [0, 1]) {
          const ax = ea ? pa.at(-2) : pa[0], az = ea ? pa.at(-1) : pa[1], bx = eb ? pb.at(-2) : pb[0], bz = eb ? pb.at(-1) : pb[1];
          if (abs(ax - bx) > 18.5 || abs(az - bz) > 18.5 || abs((ea ? A.y1 : A.y0) - (eb ? B.y1 : B.y0)) > .75) continue;
          const d = d2(ax, az, bx, bz); if (d > 18.5) continue;
          let ok = 1, sw = 0;
          for (const t of [.25, .5, .75]) {
            const qx = ax + (bx - ax) * t, qz = az + (bz - az) * t;
            if (rfA(qx, qz) > -1e8 || coverAt(qx, qz) === 3) { ok = 0; break; }
            if (swA(qx, qz, 2) > -1e8) sw++;
          }
          if (ok && (d <= 4.8 || sw >= 2)) {
            const la = ea ? A.n1 : A.n0, lb = eb ? B.n1 : B.n0, cr = d > 5.2;
            if (la.length < 4) la.push([B, eb, cr]);
            if (lb.length < 4) lb.push([A, ea, cr]);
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
      if (d2(ch.x, ch.z, wx, wz) > maxR + ch.l * .6) continue;
      const P = ch.p; let bd = maxR + 1, bArc = 0;
      for (let i = 0; i + 2 < P.length; i += 2) {
        const [t, , , dSq] = segProj(wx, wz, P[i], P[i + 1], P[i + 2], P[i + 3]), d = sqrt(dSq);
        if (d < bd) { bd = d; bArc = ch.u[i >> 1] + (ch.u[(i >> 1) + 1] - ch.u[i >> 1]) * t; }
      }
      const sc = bd <= maxR ? ch.v / (1 + bd / 32) : 0;
      if (sc > bs) { bs = sc; best = [ch, bArc / (ch.l || 1)]; }
    }
    return best;
  }

  function sampleChain(ch, frac, hs0, placed, gap, fl) {
    const P = ch.p, C = ch.u, targetS = cl(frac, .05, .95) * ch.l;
    let si = 0; while (si + 2 < C.length && C[si + 1] < targetS) si++;
    const t = cl((targetS - C[si]) / max(1e-4, C[si + 1] - C[si]), 0, 1);
    const ax = P[si * 2], az = P[si * 2 + 1], dx = P[si * 2 + 2] - ax, dz = P[si * 2 + 3] - az, L = hy(dx, dz) || 1;
    // [CIT-3] fl = [ux, uz, bias]: 통근 시간대 보행 방향 편향(업무지구 쪽 +, 주거지 쪽 -). 없으면 기존 해시 50:50
    const bx = ax + dx * t, bz = az + dz * t, d = fl ? (((hs0 >>> 4) % 1e3) / 1e3 < .5 + .5 * cl(fl[2] * (dx * fl[0] + dz * fl[1]) / L, -.9, .9) ? 1 : -1) : hs0 & 2 ? 1 : -1, ux = dx / L * d, uz = dz / L * d;
    const ln = ch.w >= .3 ? min(ch.w, .38) * (.5 + (hs0 % 5) * .1) : 0;
    let x = bx - uz * ln, z = bz + ux * ln;
    if (!swOk(x, z)) { x = bx; z = bz; if (!swOk(x, z)) return null; }
    return placed.every(q => d2(q[0], q[1], x, z) >= gap)
      ? { ch, pts: P, vi: d > 0 ? si + 1 : si, d, ln, x, z, sw: ui.sw[ch.c] || .23, yaw: atan2(ux, uz), zone: ch.zn, _tv: -1 } : null;
  }

  const roadSigAt = (tx0, tz0) => { let s = 0, bit = 1; n3((dx, dz) => { if (hRd(tx0 + dx, tz0 + dz)) s |= bit; bit <<= 1; }); return s; };

  function refreshActive(px, pz, tod, wMode) {
    if (!ready || disposed) return;
    const h = effH(), wKey = effW(wMode), key = `${wKey}:${~~(h * 2)}`, tx0 = floor(px / CS), tz0 = floor(pz / CS), dpOf = a => d2(a.x, a.z, px, pz);
    if (d2(px, pz, lastPX, lastPZ) > 220 || key !== lastKey) { warmed = false; if (key !== lastKey) { liveAct.clear(); liveCr.clear(); } }
    const [cLat, cLon] = toLL(px, pz, 6), dGu = detectDistrict?.(cLat, cLon)?.name, krR = !dGu && streamer.korea?.detectRegion?.(cLat, cLon);
    curGu = krR ? krR.sigungu : poolFor(px, pz, dGu)[0];
    modeLbl = T.sp.mk[wKey === 'rain' ? 'rain' : T.sp.win.find(([a, b]) => h >= a && h <= b)?.[2]] || T.sp.mk.default;
    const nets = activeNets(tx0, tz0), allChains = nets.flatMap(n => n.chs), cold = !warmed, minD = cold ? 7 : 38;
    // [CIT-1] 청크 야외 추정 인원(건물 수용력 × 시간대 곡선) → 군중 배율. 데이터 없으면 1(기존과 동일)
    const wkEnd = isWeekend(), mixAt = net => (dens ? crowdMix(dens.outdoorAt(net.tx, net.tz, h, wkEnd)) : 1) * (pl?.mul(mid(net.tx), mid(net.tz), h, wkEnd) || 1);
    // [CIT-2] 군중 아키타입: 기존 구,시각,구역 가중치 × (0.5 + 2.5 × 생활 모형 묶음 비율). 기존 가중 0(예: 밤 아동)은 그대로 0
    const crowdArch = (it, zone) => {
      const m = dens && it.n && dens.groupMixAt(it.n.tx, it.n.tz, h, wkEnd);
      if (!m) return pickCrowdArchetype(it.g, h, wKey, it.i, arKeys, zone);
      const bw = getDistrictCrowdWeights(it.g, h, wKey, zone), ws = arKeys.map(k => (bw[k] || 0) * (.5 + 2.5 * m[+'001123344'[T.ar.indexOf(k)]]));
      let t = 0; for (const w of ws) t += w;
      if (!(t > 0)) return pickCrowdArchetype(it.g, h, wKey, it.i, arKeys, zone);
      let r = (hashString(it.i) % 1e4) / 1e4 * t;
      for (let i = 0; i < ws.length; i++) if ((r -= ws[i]) < 0) return arKeys[i];
      return arKeys[arKeys.length - 1];
    };
    if (hRd(tx0, tz0)) warmed = true;
    lastSig = roadSigAt(tx0, tz0); lastPX = px; lastPZ = pz; lastKey = key;

    if (!allChains.length) {
      active = ride?.ag?.ab ? [ride.ag] : []; crowd = []; liveAct.clear(); liveCr.clear();
      if (ride?.ag?.ab) liveAct.set(ride.n.uuid, ride.ag);
      return;
    }

    const next = [], placed = [], byId = new Map(), candMap = new Map();
    const mkA = (arch, hs0, sp, ex, sm = 1) => {
      const slot = slots.get(arch), hs = .96 + (hs0 % 8) * .01, pal = ui.pl[hs0 % ui.pl.length], [lat, lon] = toLL(sp.x, sp.z, 5);
      placed.push([sp.x, sp.z]);
      return Object.assign({ arch, hs0, gu: ex?.gu || curGu, spd: getArchetypeCadence(arch).speed * sm * (.93 + (hs0 % 15) * .01), hM: (slot?.h || 1.68) * hs, p: (hs0 % 1e3) / 1e3, hs, c: pal[(hs0 >>> 3) % pal.length], lat, lon }, sp, ex);
    };
    if (ride?.ag) { next.push(ride.ag); byId.set(ride.n.uuid, ride.ag); liveAct.set(ride.n.uuid, ride.ag); placed.push([ride.ag.x, ride.ag.z]); }

    for (const npc of citizens) {
      const tk = trk?.n === npc; if (tk && trk.in) continue;
      const sw = swFor(npc, h, wKey, NK[27], npc.districtShort), tg = tk && trk.ex || sw.target, ax = toX(tg.lon), az = toZ(tg.lat);
      if (d2(ax, az, px, pz) > 235) continue;
      const hit = nearestChainAt(allChains, ax, az, 125); if (!hit) continue;
      candMap.set(npc.uuid, { npc, ...sw, zone: hit[0].zn, placeLabel: sw.target.label, _c: hit[0], _f: cl(hit[1] + ((hashString(npc.uuid) % 41) - 20) / max(35, hit[0].l), .06, .94), _p: tk ? 3 : 2 });
    }
    for (const net of [...nets].sort((a, b) => d2(mid(a.tx), mid(a.tz), px, pz) - d2(mid(b.tx), mid(b.tz), px, pz))) {
      if (!net.chs.length) continue;
      const [ws, uFlow] = netFlow(net.chs, h, wKey), nLoc = min(14, floor(uFlow * .55 * mixAt(net)));
      if (nLoc <= 0) continue;
      const cx = mid(net.tx), cz = mid(net.tz), [cGu, gPool] = poolFor(cx, cz, detectDistrict?.(...toLL(cx, cz, 4))?.name, 9);
      const ranked = gPool.map(n => { const sw = swFor(n, h, wKey, NK[27], cGu); return [n, sw, sw.weight + (hashString(`cn:${net.tx},${net.tz}:${n.uuid}`) % 1e3) * .0016]; }).sort((a, b) => b[2] - a[2]);
      for (let i = 0; i < ranked.length && i < nLoc; i++) {
        const [npc, sw] = ranked[i]; if (candMap.has(npc.uuid) || (trk?.in && trk.n === npc)) continue;
        const hs = hashString(`cs:${net.tx},${net.tz}:${npc.uuid}`), pick = pickW(net.chs, ws, ((hs % 1e3) / 1e3) * uFlow);
        candMap.set(npc.uuid, { npc, ...sw, zone: pick.zn, placeLabel: sw.target.label, _c: pick, _f: .08 + ((hs >>> 8) % 84) * .01, _p: 1 });
      }
    }

    let roster = [...candMap.values()].sort((a, b) => b._p - a._p || b.weight - a.weight);
    if (roster.length >= 4) {
      const byU = new Map(roster.map(r => [r.npc.uuid, r]));
      roster = expandMultiGenRoster(roster, { todHour: h, weather: wKey, limit: min(22, roster.length + 3) }).map(r => {
        const g = !r._c && r.npc.guardianUuid && byU.get(r.npc.guardianUuid);
        return g ? { ...r, _c: g._c, _f: g._f, zone: g.zone, _p: g._p } : r;
      });
    }
    for (const r of roster) {
      if (next.length >= CORE_VIS || byId.has(r.npc.uuid)) continue;
      const prev = liveAct.get(r.npc.uuid);
      if (prev && dpOf(prev) <= 215) {
        prev.spawnTag = r.spawnTag; prev.weight = r.weight; prev.target = r.target; [prev.lat, prev.lon] = toLL(prev.x, prev.z, 5);
        placed.push([prev.x, prev.z]); byId.set(r.npc.uuid, prev); next.push(prev);
      }
    }
    for (const r of roster.filter(x => !byId.has(x.npc.uuid) && x._c).sort((a, b) => (isKid(a.npc) - isKid(b.npc)) || (dpOf(a._c) - dpOf(b._c)))) {
      if (next.length >= CORE_VIS) break;
      const { npc } = r, hs0 = hashString(npc.uuid), g = npc.guardianUuid && byId.get(npc.guardianUuid);
      let sp = null;
      if (isKid(npc)) {
        if (!g) continue;
        const ks = hs0 & 1 ? 1 : -1, [fx, fz] = kidXY(g, ks); if (!swOk(fx, fz, 2)) continue;
        sp = { ch: g.ch, pts: g.pts, vi: g.vi, d: g.d, ln: g.ln, x: fx, z: fz, sw: g.sw, yaw: g.yaw, zone: g.zone, ks, _tv: -1 };
      } else {
        sp = sampleChain(r._c, r._f, hs0, placed, 1.9);
        const dp = sp && dpOf(sp); if (!sp || dp < (npc === trk?.n ? 0 : minD) || dp > 195) continue;
      }
      const act = r.activity || T.sp.ra[r.regime] || NID[2], ag = mkA(pickCitizenArchetype(npc), hs0, sp, { gu: npc.districtShort || curGu, activity: act, npc, spawnTag: r.spawnTag, weight: r.weight, target: r.target, regime: r.regime, clusterId: r.clusterId, placeLabel: r.placeLabel }, (T.sp.rs[r.regime] || 1.12) / 1.12 * (T.ib[act]?.[0] || 1));
      liveAct.set(npc.uuid, ag); byId.set(npc.uuid, ag); next.push(ag); if (npc === trk?.n) { trk.ex = 0; aim(ag); }
    }
    // 관계(routines.json rel): 같은 활동 시간인 친구, 동료, 이웃 한 명이 옆에서 함께 걷는다. 표: templates.json cw
    for (const ld of [...next]) {
      const ok = !ld.cmp && !isKid(ld.npc) && T.cw[ld.activity], [u] = ok && ld.npc.rel?.find(([u, k]) => ok.includes(k) && !byId.has(u) && planAt(findNpc(u), h)?.[2] === ld.activity) || [];
      if (!u || next.length >= CORE_VIS) continue;
      const R = findNpc(u), pv = liveAct.get(u), ks = hashString(u) & 1 ? 1.7 : -1.7, [x, z] = kidXY(ld, ks);
      const ag = pv?.cmp === ld.npc.uuid && dpOf(pv) <= 215 ? pv : swOk(x, z, 2) && mkA(pickCitizenArchetype(R), hashString(u), { ch: ld.ch, pts: ld.pts, vi: ld.vi, d: ld.d, ln: ld.ln, x, z, sw: ld.sw, yaw: ld.yaw, zone: ld.zone, ks, _tv: -1 }, { gu: R.districtShort || curGu, activity: ld.activity, npc: R, spawnTag: ld.spawnTag, weight: ld.weight, target: ld.target, regime: ld.regime, placeLabel: ld.placeLabel, cmp: ld.npc.uuid });
      if (ag) { liveAct.set(u, ag); byId.set(u, ag); next.push(ag); }
    }
    for (const u of [...liveAct.keys()]) if (!byId.has(u)) liveAct.delete(u);

    if (!ride && !next.some(a => a.hl && dpOf(a) <= 54)) {
      for (const a of next) a.hl = 0;
      const cur = next.find(a => !isKid(a.npc) && a.ch?.c <= 3 && a.ch?.v >= .35 && dpOf(a) >= 10 && dpOf(a) <= 50);
      if (cur) { cur.hl = 1; cur.rd = destFor(cur.npc, cur.x, cur.z); cur.hs2 = fmtTpl(ui.rd.ask[cur.hs0 & 1], [cur.rd.l]); }
    }

    const cr = [], arKeys = [...slots.keys()], cands = [];
    for (const net of nets) {
      if (!net.chs.length || !arKeys.length) continue;
      const [ws, tot] = netFlow(net.chs, h, wKey), nCr = min(32 * min(2, pl?.mul(mid(net.tx), mid(net.tz), h, wkEnd) || 1), floor(tot * .72 * mixAt(net)));
      if (nCr <= 0) continue;
      const [cGu, gPool] = poolFor(mid(net.tx), mid(net.tz), curGu);
      for (let s = 0; s < nCr; s++) {
        const id = `cr:${net.tx},${net.tz}:${s}`, prev = liveCr.get(id);
        if (prev) { const dP = dpOf(prev); if (dP <= 210) cands.push({ l: prev, d: dP }); else liveCr.delete(id); continue; }
        const hs0 = hashString(id), pick = pickW(net.chs, ws, ((hs0 % 1e3) / 1e3) * tot), dM = dpOf(pick);
        if (dM <= 245) cands.push({ i: id, h: hs0, c: pick, f: .06 + ((hs0 >>> 8) % 88) * .01, r: gPool[(hs0 + s) % gPool.length], g: cGu, d: dM, n: net });
      }
    }
    cands.sort((a, b) => (!!b.l - !!a.l) || (a.d - b.d));
    const keptCr = new Set();
    const crMax = CROWD_MAX + (pl?.mul(px, pz, h, wkEnd) > 1.5 ? 18 : 0);
    for (let i = 0; i < cands.length && cr.length < crMax; i++) {
      const it = cands[i];
      if (it.l) { placed.push([it.l.x, it.l.z]); cr.push(it.l); keptCr.add(it.l._cid); continue; }
      const sp = sampleChain(it.c, it.f, it.h, placed, 2.2, dens && it.n && dens.flowAt(it.n.tx, it.n.tz, h, wkEnd)), dp = sp && dpOf(sp);
      if (!sp || dp < minD || dp > 185) continue;
      const act = wKey !== NK[26] && (pl?.act(sp.x, sp.z, h, it.h) || planAt(it.r, h)?.[2]), ag = mkA(pl?.ar(sp.x, sp.z, h, wkEnd, it.h, sp.zone) || crowdArch(it, sp.zone), it.h, sp, { _cid: it.i, gu: it.g, npc: it.r, spawnTag: it.g, isCrowd: true, activity: act }, T.ib[act]?.[0] || 1);
      liveCr.set(it.i, ag); keptCr.add(it.i); cr.push(ag);
    }
    // 장소별 서 있는 사람 (public/npc/npc-places.js): 노점 상인, 벤치 앞 어르신 모임
    for (const e of pl?.ex(px, pz, h, wKey === NK[26], wkEnd) || []) {
      if (cr.length >= CROWD_MAX + 12 || !slots.has(e.a)) break;
      const ag = liveCr.get(e.i) || mkA(e.a, hashString(e.i), { pts: [e.x, e.z], vi: 0, d: 1, x: e.x, z: e.z, yaw: e.y, _tv: -1 }, { _cid: e.i, npc: citizens[hashString(e.i) % citizens.length], isCrowd: true, activity: e.ac, wt: 1e9, ph: e.ph, wv: e.wv });
      liveCr.set(e.i, ag); keptCr.add(e.i); cr.push(ag);
    }
    for (const id of [...liveCr.keys()]) if (!keptCr.has(id)) liveCr.delete(id);
    active = next; crowd = cr;
  }

  function cacheWayTarget(a) {
    const P = a.pts, nV = P.length >> 1, vi = cl(a.vi, 0, nV - 1);
    if (a._tv === vi) return;
    const i = vi * 2, vx = P[i], vz = P[i + 1]; let tx = vx, tz = vz;
    if (a.ln && nV > 1) {
      let j = cl(vi - (a.d || 1), 0, nV - 1) * 2; if (j === i) j = cl(vi + (a.d || 1), 0, nV - 1) * 2;
      const dx = (j < i ? vx - P[j] : P[j] - vx) * (a.d || 1), dz = (j < i ? vz - P[j + 1] : P[j + 1] - vz) * (a.d || 1), L = hy(dx, dz);
      if (L > .1) { const sx = vx - dz / L * a.ln, sz = vz + dx / L * a.ln; if (swOk(sx, sz, 2)) { tx = sx; tz = sz; } }
    }
    a._tv = vi; a._tx = tx; a._tz = tz;
  }

  const availableWays = [], preferredWays = [];
  let pedGo = null;
  function advanceWay(a, cr) {
    const nV = a.pts.length >> 1, ni = a.vi + a.d;
    if (ni >= 0 && ni < nV) { a.vi = ni; a._tv = -1; return; }
    availableWays.length = preferredWays.length = 0;
    for (const l of (ni >= nV ? a.ch?.n1 : a.ch?.n0) || []) if (hRd(l[0].tx, l[0].tz)) {
      availableWays.push(l);
      if (l[0] !== a.pCh) preferredWays.push(l);
    }
    const use = preferredWays.length ? preferredWays : availableWays;
    let pick = use.length ? use[(a.hs0 + (a._st = (a._st || 0) + 1)) % use.length] : null, b = 1e18;
    // [CIT-4] 추적 NPC만 갈림길에서 목적지 앵커에 가장 가까워지는 길을 고른다
    if (a._g) for (const l of use) { const p = l[0].p, j = l[1] ? 0 : p.length - 2, q = d2(p[j], p[j + 1], ...a._g); if (q < b) { b = q; pick = l; } }
    availableWays.length = preferredWays.length = 0;
    if (pick) {
      a.pCh = a.ch; a.ch = pick[0]; a.pts = pick[0].p; a.zone = pick[0].zn;
      a.d = pick[1] ? -1 : 1; a.vi = pick[1] ? (a.pts.length >> 1) - 1 : 0; a._tv = -1;
      if (pick[2]) { if (!cr) a.wt = .55 + (a.hs0 % 6) * .12; a.xg = 1; }
    } else { a.d = -a.d; a.vi = cl(a.vi + a.d, 0, nV - 1); a._tv = -1; if (!cr) a.wt = 1.4 + (a.hs0 % 12) * .12; }
  }

  // 일상 동작 (Utility AI): 꼭짓점마다 활동별 확률로 멈춰 가게를 들여다보거나 폰을 보고, 고개를 돌린다. 표: templates.json ib
  const idle = a => {
    const b = !a.wt && T.ib[a.activity], r = Math.random();
    if (b && r < b[1] * (a.zone === NT[4] ? .6 : 1)) {
      a.wt = b[2] + r / b[1] * (b[3] - b[2]); a.ph = r < b[1] * .4; a.yaw += (a.hs0 & 1 ? 1 : -1) * (.9 + r * 2);
      // 벤치에 앉기 (public/npc/npc-places.js seat): 쉬는 활동이면 근처 빈 벤치로 걸어가 앉는다
      if (a.st = pl?.seat(a)) { a.wt += 6 + r * 30; a.ph = 0; }
    }
  };
  // 플레이어 차와 보행자 (2026-12-10): 다가오는 차를 보면 옆으로 피하고, 피하지 못하면 치여 넘어졌다가 일어나 달아난다.
  const PC = { on: false, x: 0, y: 0, z: 0, fx: 0, fz: 0, hl: 2.3, hw: .95, v: 0 };
  let hitCd = 0, crash = null;
  function carFrame() {
    const c = st?.car, sp = st?.mode === 'drive' && c?.pos ? FleetSpecs[c.id] : null;
    PC.on = !!sp && (sp.kind === 'car' || sp.kind === 'bus' || sp.kind === 'moto') && abs(c.speed) > 1.2;
    if (!PC.on) return;
    PC.x = c.pos.x; PC.y = c.pos.y; PC.z = c.pos.z; PC.fx = -sin(c.yaw); PC.fz = -cos(c.yaw);
    PC.hl = sp.length * .5; PC.hw = sp.width * .5; PC.v = c.speed;
  }
  const groundAt = (a, gy) => { const sy = swA(a.x, a.z, 2); return sy > -1e8 ? sy : (coll.surfaceAt?.(a.x, a.z, gy ?? 1e9, .9) ?? (heightAt(a.x, a.z) + (a.sw || .23))); };
  // 0: 평소, 1: 쓰러짐/날아감(이동 생략), 2: 피하는 중
  function carReact(a, dt) {
    if (a.kdT > 0) {
      a.kdT -= dt;
      if (a.kdA) {
        a.kdVy -= 19 * dt; a.x += a.kdVx * dt; a.z += a.kdVz * dt; a.y += a.kdVy * dt; a.kdR += a.kdS * dt;
        const g = groundAt(a, a.y + 1);
        if (a.y <= g && a.kdVy < 0) { a.y = g; a.kdA = false; a.kdR = -1.5; }
      } else { a.kdVx *= .9; a.kdVz *= .9; a.x += a.kdVx * dt; a.z += a.kdVz * dt; a.y = groundAt(a, a.y); a.kdR += (a.kdT < 1 ? -a.kdR : 0) * min(1, dt * 4); }
      if (a.kdT <= 0) a.kdT = a.kdR = 0;
      return 1;
    }
    if (a.dgT > 0) { a.dgT -= dt; a.x += a.dgX * dt; a.z += a.dgZ * dt; a.y = groundAt(a, a.y); a.p = stepWalkPhase(a.p, abs(a.dgX * dt) + abs(a.dgZ * dt), a.arch, a.hs); return 2; }
    if (!PC.on) return 0;
    const dx = a.x - PC.x, dz = a.z - PC.z;
    if (abs(dx) > 30 || abs(dz) > 30 || abs((a.y ?? PC.y) - PC.y) > 2.4) return 0;
    const sg = PC.v >= 0 ? 1 : -1, al = (dx * PC.fx + dz * PC.fz) * sg, sd = dx * PC.fz - dz * PC.fx, v = abs(PC.v);
    if (al > -PC.hl - .3 && al < PC.hl + .35 && abs(sd) < PC.hw + .3 && v > 2.2) {
      // 치임: 차 속도 방향으로 튕겨 나간 뒤 쓰러진다.
      const push = v * .55, side = sd >= 0 ? 1 : -1;
      a.kdT = 4.5 + min(3, v * .12); a.kdA = true; a.kdR = 0; a.kdS = -(4 + v * .3);
      a.kdVx = PC.fx * sg * push + PC.fz * side * 1.6; a.kdVz = PC.fz * sg * push - PC.fx * side * 1.6; a.kdVy = 2.5 + v * .18;
      a.y = (a.y ?? PC.y) + .2; a.wt = 0;
      if (st.car) st.car.speed *= .82;
      if (hitCd <= 0) { hitCd = 1.5; wanted.add(v > 9 ? 2 : 1, lifeText('rPed')); }
      crash = { x: a.x, z: a.z, t: simT, a };
      return 1;
    }
    // 피하기: 앞 3~(3+0.9v)m 안, 차 폭 안쪽이면 한 번만 판정한다. 빠를수록 피하기 어렵다.
    if (al > PC.hl && al < PC.hl + 3 + v * .9 && abs(sd) < PC.hw + 1.4 && v > 3.5 && !(a.dgN > simT)) {
      a.dgN = simT + 2.5;
      if (Math.random() < cl(1.2 - v / 20, .2, .95)) {
        const side = sd >= 0 ? 1 : -1, ds = 6.5;
        a.dgT = (PC.hw + 1.6 - abs(sd)) / ds + .2; a.dgX = PC.fz * side * ds; a.dgZ = -PC.fx * side * ds; a.wt = 0;
        turn(a, a.dgX, a.dgZ, 1);
        return 2;
      }
    }
    return 0;
  }

  function update(dt, playerPos, tod = NK[24], wMode = NK[25]) {
    if (disposed || !ready || !slots.size) return;
    const low = !!isLowSpec?.(), car = st?.car, kmh = abs(car?.speed || 0) * 3.6;
    if (low || (!ride && (st?.mode === 'fly' || abs(car?.speed || 0) > 24))) {
      for (const s of slots.values()) s.m.visible = false;
      ringMesh.visible = false; pl?.props(); show(promptEl, 0); show(bub, 0); syncPill(false); if (!ride) cls(tickerEl, 'show', 0); return;
    }
    const sdt = dt * speedMult, walking = !st || st.mode === 'walk', RD = ui.rd;
    if (speedMult > 1) simClockH = (effH() + sdt / 120) % 24;
    const { x: px, z: pz } = playerPos, wKey = effW(wMode), h = effH(), key = `${wKey}:${~~(h * 2)}`, py = heightAt(px, pz), tx0 = floor(px / CS), tz0 = floor(pz / CS);
    uN.value = tod === 'night' || h >= 19.5 ? 1 : tod === 'sunset' || h >= 17.5 ? .35 : 0;
    if (((recheckT += dt) > .35 && roadSigAt(tx0, tz0) !== lastSig) || key !== lastKey || d2(px, pz, lastPX, lastPZ) > 55) { recheckT = 0; refreshActive(px, pz, tod, wMode); }
    simT += dt; socClk += sdt; if (bubCd > 0) bubCd = max(0, bubCd - dt);
    if ((socAcc += sdt) >= 3.2) { socAcc = 0; stepSocialNow(); }
    if ((evAcc += dt) >= .8 && active.length) {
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
      const d = d2(ride.x, ride.z, px, pz), { m, ag: ra, n, l } = ride;
      if (!m && ra && (ra.ab = !!st?.inCar)) { ra.x = px; ra.z = pz; if (kmh > 98 && (ride.cd -= dt) <= 0) { ride.cd = 18; onToast?.(RD.fast[+(n.age < 55)]); } }
      if (d <= (m ? 38 : 32)) {
        const [k0, k1, k2] = RD.sk;
        if (!m && ra) {
          const hit = nearestChainAt(activeNets(tx0, tz0).flatMap(nt => nt.chs), px, pz, 48), sp = hit && sampleChain(hit[0], hit[1], ra.hs0, [], 0);
          if (sp) Object.assign(ra, sp, { y: null }); else { ra.x = px + 2.4; ra.z = pz + 1.8; ra.pts = [ra.x, ra.z]; ra.vi = 0; ra._tv = -1; }
        }
        setNav(0); pAff.set(n.uuid, .7);
        const s = ldJ(k0, {}), p = ldJ(k1, {});
        s.xp = ~~s.xp + (m ? 90 : 120); s.won = ~~s.won + (m ? 5e3 : 8500);
        (p.xp ||= {})[k2] = max(~~p.xp[k2], s.xp); svJ(k0, s); svJ(k1, p);
        addMem(getMem(n), fmtTpl(T.soc.mm[5 + m], [l]), Date.now(), .95, ...toLL(px, pz), [l]);
        injectTopic(m ? RD.sRumor : RD.rumor, 1); onToast?.(fmtTpl(m ? RD.sDone : RD.done[hashString(n.uuid) & 1], m ? [n.displayName, l] : [l]));
      } else { tickerEl.innerHTML = f(m ? 30 : 1, [esc(n.displayName), esc(l), round(d), RD.dirs[round(((atan2(ride.x - px, pz - ride.z) * 57.3 + 360) % 360) / 45) & 7]]); cls(tickerEl, 'show', 1); }
    } else if (life) lifeStep(dt, px, pz); else cls(tickerEl, 'show', 0);
    // [CIT-4] 추적 NPC 1명만 0.5초마다: 계획 행이 바뀌면 목적지 갱신, 실내 행 앵커에 닿으면 사라지고, 다음 실외 행에 그 앵커에서 다시 나온다
    if (trk && (trkT += dt) >= .5) {
      trkT = 0;
      const a = findAg(trk.n.uuid), e = stepTrack(trk, h, wKey, ...(a && !a.ab && !(open && sel === trk.n) ? toLL(a.x, a.z, 6) : []));
      if (e & 1) { if (ride?.n === trk.n && !ride.m) Object.assign(ride, destFor(trk.n, px, pz)); aim(a); }
      if (e === 2 && a) { active.splice(active.indexOf(a), 1); liveAct.delete(trk.n.uuid); }
      if (e === 3) refreshActive(px, pz, tod, wMode);
    }

    const all = active.concat(crowd); stepNeighborGreeting(all, simT, dt);
    carFrame(); hitCd -= dt;
    for (const s of slots.values()) { s.n = s.c.k = 0; s.b.center.set(px, py + 2, pz); }
    let bestA = null, bestD = 1 / 0, talkA = null, talkD = 26, bubA = null, bubD = quietMode ? 11 : 18.5, bx = 0, by = 0;
    const at = social.activeTopic, sn6 = sin(simT * 6), isR = wKey === NK[26];
    const acc = a => (a.hl ? NCOL[0] : a.talkT > 0 ? NCOL[1] : a.specT > 0 ? NCOL[2] : at && !a.isCrowd && social.hasTopic(a.npc.uuid, at) ? NCOL[3] : 0);

    for (const a of all) {
      const cr = !!a.isCrowd; if (a.ab) continue;
      const slot = slots.get(a.arch); if (!slot || slot.n >= MAX_VIS || slot.c.k >= slot.cap) continue;
      const dp = hy(a.x - px, ((a.y ?? py) - (playerPos.y || py)) * 2.2, a.z - pz);
      for (let i = 12; i < 15; i++) if (a[NK[i]] > 0) a[NK[i]] = max(0, a[NK[i]] - dt);
      const rw = !ride?.m && ride?.ag === a, g = !cr && (a.cmp || isKid(a.npc) && a.npc.guardianUuid) ? liveAct.get(a.cmp || a.npc.guardianUuid) : null, nV = a.pts.length >> 1;
      let tx, tz;
      if (rw) { tx = px - 1.3; tz = pz - 1.3; }
      else if (g && !g.ab) [tx, tz] = kidXY(g, a.ks);
      else { cacheWayTarget(a); tx = a._tx; tz = a._tz; }
      const rem = d2(tx, tz, a.x, a.z);
      if (a.xg && a.wt < .05) { if (!pedGo || pedGo((a.x + tx) / 2, (a.z + tz) / 2, tx - a.x, tz - a.z)) a.xg = 0; else a.wt = .3; }
      const nc = a.talkT > 0 && a.w, spc = a.specT > 0, tk = !cr && open && sel?.uuid === a.npc.uuid, hl = a.hl && !ride, gr = a.grT > 0 && a.grW;
      // 반응: 사고가 나면 22m 안 사람들이 둘러서서 보고 셋 중 하나는 휴대폰으로 신고한다. 걸어서 가까이 지나가면 손을 흔든다.
      if (crash && simT - crash.t < .4 && a !== crash.a && !a.kdT && !a.st && !(a.wt > 99) && d2(a.x, a.z, crash.x, crash.z) < 22) {
        const an = atan2(a.x - crash.x, a.z - crash.z), r = 2.4 + (a.hs0 % 5) * .35;
        a.st = { x: crash.x + sin(an) * r, z: crash.z + cos(an) * r, y: a.y, yaw: an + Math.PI, s: 1 }; a.wt = 9 + a.hs0 % 7; a.ph = !(a.hs0 % 3);
      }
      if (!cr && walking && dp < 4.5 && !(a.gw > simT)) { a.gw = simT + 90; if (!(a.hs0 % 3) || isKid(a.npc) || pAff.get(a.npc.uuid) > .1) a.wv = 2.2; }
      if (a.wv > 0) a.wv -= dt;
      const ps = !rw && (nc || spc || tk || hl || gr || (!cr && walking && dp < 2.8) || a.wt > 0 || (g && (g.talkT > 0 || g.grT > 0 || g.wt > 0)));
      let mv = false, lx = 0, lz = 0, lk = 0;
      const kr = rw ? 0 : carReact(a, dt);
      if (kr) mv = kr === 2;
      else if (a.st && a.wt > 0 && !nc && !hl && !tk) {
        const s = a.st, r2 = d2(s.x, s.z, a.x, a.z);
        if (r2 > .15) { const stp = min(r2, a.spd * dt); lx = (s.x - a.x) / r2; lz = (s.z - a.z) / r2; a.x += lx * stp; a.z += lz * stp; a.p = stepWalkPhase(a.p, stp, a.arch, a.hs); mv = true; lk = 6; a.wt += dt; }
        else { a.x = s.x; a.z = s.z; a.y = s.y; a.sit = !s.s; lx = sin(s.yaw); lz = cos(s.yaw); lk = 4; }
      }
      else if (!ps && (rw ? rem > 2.1 : g ? rem > .35 : nV > 1)) {
        if (rem > .34) {
          const stp = min(rem, (rw ? min(5.4, max(a.spd, rem * .85)) : g ? max(a.spd, min(g.spd * 1.15, rem * 1.1)) : a.spd * (isR ? 1.18 : 1)) * dt);
          lx = (tx - a.x) / rem; lz = (tz - a.z) / rem; a.x += lx * stp; a.z += lz * stp;
          a.p = stepWalkPhase(a.p, stp, a.arch, a.hs); mv = true; lk = 6;
        } else if (!rw && !g) { advanceWay(a, cr); idle(a); }
      } else if (nc) { lx = a.w.x - a.x; lz = a.w.z - a.z; lk = 7; }
      else if (spc) { lx = a.specX - a.x; lz = a.specZ - a.z; lk = 8; }
      else if (gr) { lx = a.grW.x - a.x; lz = a.grW.z - a.z; lk = 4.5; }
      else if (hl || (!cr && walking && dp < 5.5) || tk) { lx = px - a.x; lz = pz - a.z; lk = 5; }
      if (!mv) a.p = (a.p + dt * (a.wv > 0 ? 1.5 : .45)) % 1;
      if (lk) turn(a, lx, lz, min(1, dt * lk));

      let gy = a.y;
      if (!kr && (mv || gy == null)) {
        const sy = swA(a.x, a.z, 2), ty = sy > -1e8 ? sy : (coll.surfaceAt?.(a.x, a.z, gy ?? 1e9, .9) ?? (heightAt(a.x, a.z) + (a.sw || .23)));
        gy = a.y = gy == null || abs(ty - gy) > 1.8 ? ty : gy + cl(ty - gy, -dt * 4.5, dt * 4.5);
      }
      const col = acc(a), k = slot.c.k++; slot.n++;
      o3.position.set(a.x, gy, a.z); o3.rotation.set(a.kdT > 0 ? a.kdR : gr ? .075 * sin(min(a.grT, 1.5) * 2.1) : 0, a.yaw, 0); o3.scale.setScalar(a.hs); o3.updateMatrix();
      slot.m.setMatrixAt(k, o3.matrix);
      slot.m.setColorAt(k, col ? tmpCol.setHex(a.c).lerp(accCol.setHex(col), nc || hl ? .2 + .07 * sn6 : .16) : tmpCol.setHex(a.c));
      slot.r[k * 3] = a.p; slot.r[k * 3 + 1] = mv ? 1 + (a.activity === 'exercise_run') : a.wv > 0 ? -3 : a.wt > 0 ? a.sit ? -2 : a.ph ? -1 : 0 : 0;
      slot.r[k * 3 + 2] = slot.i;
      if (a.st && !(a.wt > 0)) { pl?.free(a.st.k); a.st = a.sit = 0; }
      if (dp < bestD) { bestD = dp; bestA = a; }
      if (!cr) {
        if ((hl || nc) && dp < talkD) { talkD = dp; talkA = a; }
        const amb = !quietMode && ((simT + (a.hs0 & 7)) % 9) < 3.6 ? (isR && dp < 11 ? RD.rainSay[a.hs0 & 1] : !isR && isKid(a.npc) && dp < 9 ? RD.kidSay[a.hs0 & 1] : '') : '';
        const bt = !open && camera && (hl && dp < 15 ? a.hs2 : walking && (nc || spc) && (bubU === a.npc.uuid || bubCd <= 0) ? a.say : amb);
        if (bt && dp < (hl ? 15 : bubD) && (tmpV.set(a.x, gy + a.hM + .32, a.z).project(camera), abs(tmpV.z) < 1 && abs(tmpV.x) < .92 && abs(tmpV.y) < .92)) {
          a._bt = bt; bubA = a; bubD = hl ? dp * .7 : dp; bx = (tmpV.x * .5 + .5) * innerWidth | 0; by = (-tmpV.y * .5 + .5) * innerHeight | 0;
        }
      }
    }
    for (const s of slots.values()) {
      s.m.count = s.c.k;
      if ((s.m.visible = s.c.k > 0)) for (const x of [s.m.instanceMatrix, s.m.instanceColor, s.a]) if (x) x.needsUpdate = true;
    }

    show(bub, bubA);
    if (bubA) {
      if (!bubA.hl && bubU !== bubA.npc.uuid) { bubU = bubA.npc.uuid; bubCd = 25; }
      bub.textContent = bubA._bt; bub._u = bubA.npc.uuid; cls(bub, 'hail', bubA.hl && !ride); bub.style.transform = f(31, [bx, by]);
    } else if (bubU && bubCd < 20) bubU = '';

    nearest = bestD <= 18 ? bestA : null;
    const rn = ride ? null : (walking ? talkA : (bestA?.hl && bestD <= 20 ? bestA : null)), rx = ride ? ride.x : rn?.x, rz = ride ? ride.z : rn?.z;
    if ((ringMesh.visible = rx != null)) {
      ringMat.color.setHex(ride ? (ride.m ? NCOL[4] : NCOL[0]) : acc(rn) || NCOL[4]);
      ringMesh.scale.setScalar(ride ? 22 + sin(simT * 3.5) * 2.2 : 1.15 + .14 * sn6);
      ringMesh.position.set(rx, ride ? heightAt(rx, rz) + .32 : rn.y + rn.hM + .16 + sin(simT * 3) * .035, rz);
      ringMesh.rotation.y = simT * 1.2;
    }
    const onP = bestA && !open && (bestA.hl && !ride ? bestD <= 10 : walking && bestD <= 4.5);
    show(promptEl, onP);
    if (onP) promptEl.innerHTML = bestA.hl && !ride
      ? fmtTpl(st?.inCar ? RD.prCar : RD.prWalk, [esc(bestA.npc.displayName), esc(bestA.rd?.l || bestA.npc.districtShort)])
      : f(0, [esc(bestA.npc.displayName), esc(bestA.npc.districtShort), esc(bestA.spawnTag || occOf(bestA.npc))]);
    syncPill(true); pl?.props(all, wKey === NK[26]);
  }

  function dispose() {
    disposed = true; ready = false; pl?.dispose(); setNav(0); closeDrawer(); removeEventListener('keydown', onKey, true);
    for (const s of slots.values()) { scene.remove(s.m); s.m.dispose(); s.g.dispose(); s.m.customDepthMaterial?.dispose(); }
    slots.clear(); guMap.clear(); guC.length = subPts.length = hubPts.length = 0; scene.remove(ringMesh);
    [cMat, boneTex, ringGeo, ringMat].forEach(x => x?.dispose?.()); cMat = boneTex = uB.value = null;
    [promptEl, tickerEl, drawerEl, bub, pillEl].forEach(x => x.remove());
    active.length = crowd.length = social.feed.length = 0;
    [memMap, chatMap, pAff, social.edges, social.topics, social._cd, chunkNets, liveAct, liveCr].forEach(m => m.clear());
  }

  const getJ = (p, m = 'json') => fetch(p).then(r => { if (!r.ok) throw Error(p); return r[m](); });
  // [CIT-1] 시민 생활 밀도: NPC 준비와 독립 로드(실패해도 기존 군중 휴리스틱 유지). 도착하면 다음 갱신에 반영
  Promise.all([getJ('data/citizens/capacity.bin', 'arrayBuffer'), getJ('data/citizens/curves.json')])
    .then(([b, c]) => { if (!disposed) { dens = createCitizenDensity(b, c); lastKey = ''; } })
    .catch(e => console.warn('[CIT-1] citizen density off:', e.message));
  let pl = null;
  const readyPromise = Promise.all([
    getJ(NC.u[0]), getJ('data/npc/seoul-citizens.json'), getJ('data/npc/templates.json'),
    getJ(assetUrl(NC.u[3]), 'arrayBuffer'), getJ('data/npc/routines.json').catch(() => ({})),
  ]).then(async ([pack, data, tpl, bBuf, rt]) => {
    const ars = pack.archetypes || [], loaded = await Promise.all(ars.map(a => loadGlbGeometries(assetUrl(a.file))));
    if (disposed) return void loaded.forEach(gs => Object.values(gs).forEach(x => x.dispose()));
    setNpcTemplates(T = tpl);
    import(/* @vite-ignore */ new URL('npc/npc-places.js', D.baseURI).href).then(m => m.create({ getJ, toX, toZ, scene, ar: T.ar, THREE })).then(x => { pl = x; lastKey = ''; }, e => console.warn('[places] off', e.message)); ui = tpl.ui; cfg = { ...ui.dc }; const topics = tpl.soc.tp;
    drawerEl.innerHTML = fmtTpl(ui.dh, [ui.ir.map((x, i) => f(13, [i, x.label])).join(''), ui.st.map(s => f(14, [s])).join(''), esc(topics[0] || ''), topics.map(t => f(13, [esc(t), ''])).join(''), cfg.model, cfg.endpoint]);
    el(NID[6]).value = getKey();
    try { const m = localStorage[lmKey]; if (m) { el(NK[9]).value = cfg.tier = LM; el('c-model').value = cfg.model = m; } } catch {}
    const ba = pack.boneAnimation || {}, i16 = new Int16Array(bBuf), f32 = new Float32Array(i16.length), qs = ba.quantScale || 2048;
    for (let i = 0; i < i16.length; i++) f32[i] = i16[i] / qs;
    boneTex = new DataTexture(f32, ba.texWidth || 60, ba.texHeight || 180, RGBAFormat, FloatType);
    boneTex.minFilter = boneTex.magFilter = NearestFilter; boneTex.generateMipmaps = boneTex.flipY = false; boneTex.needsUpdate = true; uB.value = boneTex;
    cMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .76, metalness: .02 });
    let merged = null; // [ARCH-3g] 병합 경로면 정점 접기 주입
    cMat.onBeforeCompile = sh => { sh.uniforms.uN = uN; sh.uniforms.uB = uB; ui.gl.forEach((p, i) => { const k = NT[i < 4 ? 2 : 3]; sh[k] = sh[k].replace(...p); }); if (merged) fold(sh, ''); };
    citizens = data.citizens || []; for (const c of citizens) { c.plan = rt.plans?.[c.uuid]; rt.homes?.[c.uuid] && Object.assign(c.anchors.home, rt.homes[c.uuid]); c.rel = rt.rel?.[c.uuid]; }
    for (const c of citizens) for (const [u, , v] of c.rel || []) { const o = citizens.find(x => x.uuid === u), e = o && social.getEdge(c, o); if (e) e.affinity = max(e.affinity, v); }
    LV = ui.lv.b; try { const u = localStorage[lifeKey]; u && setTimeout(() => liveAs(citizens.find(c => c.uuid === u), 1), 1500); } catch {}
    const seen = new Set();
    for (const c of citizens) {
      const g = c.districtShort || NID[11]; (guMap.get(g) || guMap.set(g, []).get(g)).push(c);
      NC.ak.forEach((ak, i) => {
        const a = c.anchors?.[ak], k = a && `${ak[0]}:${a.lat},${a.lon}`;
        if (k && !seen.has(k)) { seen.add(k); (i ? hubPts : subPts).push([toX(a.lon), toZ(a.lat)]); }
      });
    }
    for (const [gu, list] of guMap) { let sx = 0, sz = 0; for (const c of list) { sx += toX(c.anchors.home.lon); sz += toZ(c.anchors.home.lat); } guC.push([gu, sx / list.length, sz / list.length]); }
    // [ARCH-3g] 아키타입별 InstancedMesh(메인, 그림자 각 DC, 창동 중거리 6+6) → 병합 지오메트리 InstancedMesh 1개(메인 1 + 그림자 1).
    // 정점 aKd(아키타입) ≠ 인스턴스 aAnim.z면 정점 셰이더 첫머리에서 반환해 그리지 않는다(본 조회 생략). 그림자는 기존과 같은 기본 깊이 재질(본 애니메이션 없음)에 같은 접기만 더한 customDepthMaterial.
    // 보이는 시민 수십 명 × 병합 정점 수천 개라 정점 비용은 작다. 속성 형식이 예상과 다르면 기존 아키타입별 경로.
    // 모든 시민 아키타입(머리 본 5) 정면에 귀여운 검은 점 눈 2개 추가 (추가 드로우 콜 0, GLB 해시 불변)
    const addCuteEyes = g => {
      if (!g?.attributes?.position || !g.attributes.normal || !g.attributes.color || !g.attributes.uv) return g;
      const pos = g.attributes.position.array, uv = g.attributes.uv.array, nv0 = g.attributes.position.count;
      let y0 = 9, y1 = -9;
      for (let i = 0; i < nv0; i++) if ((Math.round(uv[i * 2]) >> 8) === 5) { const y = pos[i * 3 + 1]; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      if (!(y1 > y0 + .08)) return g;
      const h = y1 - y0, eyeY = y0 + h * .44, dx = h * .135;
      let zF = -9, xS = 0, xN = 0;
      for (let i = 0; i < nv0; i++) {
        if ((Math.round(uv[i * 2]) >> 8) !== 5) continue;
        const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
        if (abs(y - eyeY) < h * .14 && abs(x) < h * .22) { if (z > zF) zF = z; xS += x; xN++; }
      }
      if (zF < -1) return g;
      const cx = xN ? xS / xN : 0, ez = zF + .003, rx = h * .044, ry = h * .05, rz = h * .028;
      // 각 눈 = 6정점 8삼각형 작은 구슬(octahedron), 2개 = 12정점 16삼각형
      const eP = new Float32Array(36), eN = new Float32Array(36), eC = new Float32Array(36), eU = new Float32Array(24), eI = [];
      const D = [[0, 0, 1], [1, 0, 0], [0, 1, 0], [-1, 0, 0], [0, -1, 0], [0, 0, -1]];
      const F = [[0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 1], [5, 2, 1], [5, 3, 2], [5, 4, 3], [5, 1, 4]];
      for (let e = 0; e < 2; e++) {
        const ex = cx + (e ? dx : -dx), b = e * 6;
        for (let k = 0; k < 6; k++) {
          const [ux, uy, uz] = D[k], v = b + k;
          eP[v * 3] = ex + ux * rx; eP[v * 3 + 1] = eyeY + uy * ry; eP[v * 3 + 2] = ez + uz * rz;
          eN[v * 3] = ux; eN[v * 3 + 1] = uy; eN[v * 3 + 2] = uz;
          eC[v * 3] = .012; eC[v * 3 + 1] = .012; eC[v * 3 + 2] = .016;
          eU[v * 2] = 5 * 256 + 5; eU[v * 2 + 1] = 1;
        }
        for (const [a, c2, d2] of F) eI.push(nv0 + b + a, nv0 + b + c2, nv0 + b + d2);
      }
      const catF = (a, b) => { const o = new Float32Array(a.length + b.length); o.set(a); o.set(b, a.length); return o; };
      const g2 = new THREE.BufferGeometry();
      g2.setAttribute('position', new THREE.BufferAttribute(catF(pos, eP), 3));
      g2.setAttribute('normal', new THREE.BufferAttribute(catF(g.attributes.normal.array, eN), 3));
      g2.setAttribute('color', new THREE.BufferAttribute(catF(g.attributes.color.array, eC), 3));
      g2.setAttribute('uv', new THREE.BufferAttribute(catF(uv, eU), 2));
      if (g.index) {
        const oI = g.index.array, nI = new Uint32Array(oI.length + eI.length);
        nI.set(oI); nI.set(eI, oI.length); g2.setIndex(new THREE.BufferAttribute(nI, 1));
      }
      g.dispose();
      return g2;
    };
    let gs = ars.map((a, idx) => { const [g, ...rest] = Object.values(loaded[idx]); rest.forEach(x => x.dispose()); return g ? addCuteEyes(g) : g; });
    const AT = ['position', 'normal', 'color', 'uv'], cap = MAX_VIS * 2;
    if (gs.some(g => g) && gs.every(g => !g || AT.every(k => g.attributes[k]?.array instanceof Float32Array && !g.attributes[k].normalized))) {
      if (!gs.every(g => !g || g.index)) gs = gs.map(g => g?.index ? g.toNonIndexed() : g);
      const G = new THREE.BufferGeometry(), cat = (arrs, C = Float32Array) => { const o = new C(arrs.reduce((n, x) => n + x.length, 0)); let q = 0; for (const x of arrs) o.set(x, q), q += x.length; return o; };
      const A = AT.map(() => []), kd = [], I = [];
      let nv = 0;
      gs.forEach((g, idx) => {
        if (!g) return;
        const n = g.attributes.position.count;
        AT.forEach((k, j) => A[j].push(g.attributes[k].array));
        kd.push(new Float32Array(n).fill(idx));
        if (g.index) I.push(Uint32Array.from(g.index.array, v => v + nv));
        nv += n;
      });
      AT.forEach((k, j) => G.setAttribute(k, new THREE.BufferAttribute(cat(A[j]), gs.find(g => g).attributes[k].itemSize)));
      G.setAttribute('aKd', new THREE.BufferAttribute(cat(kd), 1));
      if (I.length) G.setIndex(new THREE.BufferAttribute(cat(I, Uint32Array), 1));
      const b = new THREE.Sphere(new THREE.Vector3(), 230), dm = new MeshDepthMaterial();
      dm.onBeforeCompile = sh => fold(sh, 'attribute vec3 aAnim;');
      const m = Object.assign(new THREE.InstancedMesh(G, cMat, cap), { count: 0, castShadow: true, visible: false, boundingSphere: b, customDepthMaterial: dm });
      const r = new Float32Array(cap * 3), an = new m.instanceMatrix.constructor(r, 3), c = { k: 0 };
      an.setUsage(THREE.DynamicDrawUsage); G.setAttribute(NID[10], an); m.setColorAt(0, tmpCol.setHex(0xffffff)); scene.add(m);
      merged = m;
      gs.forEach((g, idx) => g && (g.dispose(), slots.set(ars[idx].id, { i: idx, h: ars[idx].heightM || 1.68, g: G, m, a: an, r, b, n: 0, c, cap })));
    } else ars.forEach((a, idx) => {
      const g = gs[idx]; if (!g) return;
      const b = new THREE.Sphere(new THREE.Vector3(), 230);
      const m = Object.assign(new THREE.InstancedMesh(g, cMat, MAX_VIS), { count: 0, castShadow: true, visible: false, boundingSphere: b });
      const r = new Float32Array(MAX_VIS * 3), an = new m.instanceMatrix.constructor(r, 3);
      an.setUsage(THREE.DynamicDrawUsage); g.setAttribute(NID[10], an); m.setColorAt(0, tmpCol.setHex(0xffffff)); scene.add(m);
      slots.set(a.id, { i: idx, h: a.heightM || 1.68, g, m, a: an, r, b, n: 0, c: { k: 0 }, cap: MAX_VIS });
    });
    scene.add(ringMesh); ready = true; bump(0);
    if (st?.pos) { const t = todOf(), w = effW(); refreshActive(st.pos.x, st.pos.z, t, w); update(.016, st.pos, t, w); }
  });

  return {
    readyPromise, social,
    get open() { return open; }, get citizens() { return citizens; }, get active() { return active; }, get crowd() { return crowd; },
    get activeGu() { return curGu; }, get quietMode() { return quietMode; }, get nearest() { return nearest; }, get ride() { return ride; },
    openDrawer, closeDrawer, interactNearest,
    setQuietMode: v => { quietMode = !!v; if (quietMode) show(bub, 0); return quietMode; },
    set pedGo(f) { pedGo = f; },
    who: findNpc, aff: u => pAff.get(u) || 0, chatLog: u => chatMap.get(u) || [],
    chat: async (u, t) => { const n = findNpc(u), m = chatMap.get(u); if (!n) return; sel = n; t ? await sendUtterance(t) : m?.some(x => !x.o) || await sendUtterance(ui.gr, !!m?.length); },
    startRide: x => setNav(x, 0), startSpot: x => setNav(x, 1), sendUtterance, injectTopic, stepSocialNow, update, dispose,
  };
}
