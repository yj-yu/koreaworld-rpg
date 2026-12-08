import * as THREE from '../three-ns.js';
import { assetUrl } from '../streamer.js';
import { loadGlbGeometries } from '../glb-lite.js';
import {
  MemoryStream, NemotronBridge, scheduleActivity, selectHonorificRegister, hashString,
  setNpcTemplates, fmtTpl, npcRe,
} from './core.js';
import './npc.css';

const { hypot: hy, min, sin, cos, atan2, abs, round } = Math;
const MAX_VIS = 32, VIEW_R = 320, KEY = 'seoulsim.nim.key';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
const cl = (v, a, b) => (v < a ? a : v > b ? b : v);
const mkEl = (t, p) => Object.assign(document.createElement(t), p);
const segD = (x, z, s) => {
  const dx = s.bx - s.ax, dz = s.bz - s.az, l2 = dx * dx + dz * dz;
  const t = l2 ? cl(((x - s.ax) * dx + (z - s.az) * dz) / l2, 0, 1) : 0;
  return hy(x - s.ax - t * dx, z - s.az - t * dz);
};
const turn = (a, dx, dz, k) => { const ty = atan2(dx, dz); a.yaw += atan2(sin(ty - a.yaw), cos(ty - a.yaw)) * k; };

export function createNpcManager({
  scene, manifest, heightAt, coverAt, streamer, coll, st, env, weather, isLowSpec, onToast,
}) {
  const { lat: oLat, lon: oLon, kx, kz } = manifest.origin;
  const toX = lo => (lo - oLon) * kx, toZ = la => -(la - oLat) * kz, uN = { value: 0 };
  const ringGeo = new THREE.TorusGeometry(0.11, 0.014, 6, 20).rotateX(Math.PI / 2 + 0.28);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.8, depthWrite: false });
  const ringMesh = Object.assign(new THREE.Mesh(ringGeo, ringMat), { name: 'seoul-npc-indicator', visible: false });

  let cMat, cGeo, cMesh, citizens = [], active = [], nearest = null, sel = null;
  let ready = false, disposed = false, open = false, lastPX = 1e9, lastPZ = 1e9, lastKey = '', recheckT = 0, simT = 0;
  let ui, relMode = 'adult', cfg = {};

  const memMap = new Map(), chatMap = new Map(), traceLog = [], hvr = [0, 0];
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), eu = new THREE.Euler(0, 0, 0, 'YXZ');
  const vPos = new THREE.Vector3(), vScl = new THREE.Vector3(), tmpCol = new THREE.Color();

  const promptEl = mkEl('button', { id: 'npc-prompt', type: 'button', onclick: () => nearest && openDrawer(nearest.npc.uuid) });
  const drawerEl = mkEl('div', { id: 'npc-drawer' });
  document.body.append(promptEl, drawerEl);

  const el = id => drawerEl.querySelector('#ni-' + id);
  const todW = () => [env?.tod || 'noon', weather?.mode === 'rain' ? 'rain' : 'clear'];
  const statTxt = () => fmtTpl(ui.f.stat, { n: traceLog.length, r: hvr[0] ? (hvr[1] / hvr[0] * 100).toFixed(1) : '0.0' });

  drawerEl.onclick = ({ target: t }) => {
    if (t === drawerEl || t.id === 'ni-close') closeDrawer();
    else if (t.id === 'ni-exp') exportJsonl();
    else if (t.tagName === 'BUTTON' && t.closest('#ni-st')) void sendUtterance(t.textContent);
  };
  drawerEl.onchange = ({ target: { id, value: v } }) => {
    const k = id.slice(3), tv = v.trim();
    if (k === 'pick') { const c = citizens.find(x => x.uuid === v); c && selectCitizen(c); }
    else if (k === 'rel') { relMode = v; render(); }
    else if (k === 'c-tier') {
      cfg.tier = v;
      const u = el('c-url');
      if (v > 'tier0') u.value = ui.defCfg[v === 'tier2' ? 'nimUrl' : 'endpoint'];
      cfg.endpoint = u.value; render();
    } else if (k === 'c-model') cfg.model = tv || cfg.model;
    else if (k === 'c-url') cfg.endpoint = tv || cfg.endpoint;
    else if (k === 'c-key') try { tv ? sessionStorage.setItem(KEY, tv) : sessionStorage.removeItem(KEY); } catch {}
  };
  drawerEl.onsubmit = e => { e.preventDefault(); const i = el('in'), v = i?.value.trim(); if (v) { i.value = ''; void sendUtterance(v); } };

  const getMem = n => memMap.get(n.uuid) || (() => {
    const ms = new MemoryStream({ maxMemories: 40 }), now = Date.now(), an = n.anchors || {}, h = (n.hobbies_and_interests || '').slice(0, 38);
    for (const [tpl, dt, imp, k] of ui.memInit) if (an[k])
      ms.add({ text: fmtTpl(tpl, { ...n, p: an[k].label, h }), timestamp: now - dt, importance: imp, lat: an[k].lat, lon: an[k].lon, tags: [an[k].label] });
    return memMap.set(n.uuid, ms), ms;
  })();

  const ctxFor = n => {
    const [tod, w] = todW(), todHour = ui.todH[tod] ?? 12.5, s = scheduleActivity(n, todHour, w), ag = active.find(a => a.npc.uuid === n.uuid), tg = s.target;
    return {
      tod, todHour, weather: w, activity: s.activity, placeLabel: tg.label, nearbyLandmark: n.anchors.shelter.label || tg.label,
      lat: ag ? +(oLat - ag.z / kz).toFixed(6) : tg.lat, lon: ag ? +(oLon + ag.x / kx).toFixed(6) : tg.lon,
    };
  };

  const interFor = n => { const p = ui.interlocutors.find(x => x.id === relMode) || ui.interlocutors[0]; return { ...p, age: p.age ?? n.age }; };

  const pushTrace = rec => {
    traceLog.push({ ts: new Date().toISOString(), ...rec });
    if (traceLog.length > 500) traceLog.shift();
    const s = el('stat'); if (s) s.textContent = statTxt();
  };

  const exportJsonl = () => {
    const F = ui.f, u = URL.createObjectURL(new Blob([traceLog.map(r => JSON.stringify(r)).join('\n') + '\n'], { type: F.mime }));
    mkEl('a', { href: u, download: F.dl }).click();
    setTimeout(() => URL.revokeObjectURL(u), 1e3);
    onToast?.(fmtTpl(F.toast, { n: traceLog.length }));
  };

  function render(q = '', ctxIn) {
    if (!sel || !ui) return;
    const n = sel, c = ctxIn || ctxFor(n), ir = interFor(n), r = selectHonorificRegister(n, ir, ir), F = ui.f;
    const D = {
      ...n, ...c, ...r, rain: c.weather === 'rain' ? '☔ ' : '', actKo: ui.actKo[c.activity] || c.activity,
      hvrTxt: hvr[1] ? `⚠ HVR ${(hvr[1] / hvr[0] * 100).toFixed(1)}%` : F.ok, tierTxt: ui.tiers[cfg.tier],
      bio: `${n.persona} ${n.hobbies_and_interests}`, statTxt: statTxt(),
      lat4: c.lat.toFixed(4), lon4: c.lon.toFixed(4), shelter: n.anchors.shelter.label,
      edu: `${n.education_level}${n.bachelors_field !== F.na ? ` (${n.bachelors_field})` : ''}`,
    };
    for (const [k, t] of ui.txt) el(k).textContent = fmtTpl(t, D);
    el('hvr').className = 'npc-pill ' + (hvr[1] ? 'warn' : 'ok');
    el('kv').innerHTML = ui.kv.map(([k, t]) => fmtTpl(F.kv, { k, v: esc(fmtTpl(t, D)) })).join('');
    el('mems').innerHTML = getMem(n).retrieve({ query: q || c.placeLabel, now: Date.now(), lat: c.lat, lon: c.lon, topK: 4 })
      .map(x => fmtTpl(F.mem, { s: x.score.toFixed(3), t: esc(x.memory.text) })).join('');
    const ec = el('chat');
    ec.innerHTML = (chatMap.get(n.uuid) || []).map(m =>
      fmtTpl(F.msg, { u: m.r ? ' user' : '', t: esc(m.t), g: m.g ? fmtTpl(F.tagSpan, { g: esc(m.g) }) : '' })
    ).join('');
    ec.scrollTop = ec.scrollHeight;
  }

  async function sendUtterance(text) {
    if (!sel || disposed) return;
    const n = sel, c = ctxFor(n), ir = interFor(n), ms = getMem(n), F = ui.f, msgs = chatMap.get(n.uuid) || [];
    msgs.push({ r: 1, t: text }); chatMap.set(n.uuid, msgs);
    render(text, c);
    let apiKey = ''; try { apiKey = sessionStorage.getItem(KEY) || ''; } catch {}
    const res = await new NemotronBridge({ ...cfg, apiKey, timeoutMs: 7e3 }).generateDialogue({
      npc: n, interlocutor: ir, worldCtx: { ...c, setting: ir.setting },
      memories: ms.retrieve({ query: text, now: Date.now(), lat: c.lat, lon: c.lon, topK: 4 }), userUtterance: text,
    });
    if (disposed) return;
    const { honorific: h, compliance: cp, tierUsed, fallbackUsed, injectionDetected } = res;
    hvr[0]++; if (!cp.compliant) hvr[1]++;
    ms.add({ text: fmtTpl(F.cm, { q: text.slice(0, 48), a: res.reply.slice(0, 56) }), timestamp: Date.now(), importance: 0.86, lat: c.lat, lon: c.lon, tags: [c.placeLabel, h.level] });
    msgs.push({ t: res.reply, g: fmtTpl(F.tag, { lvl: h.level, ko: h.nameKo, ok: cp.compliant ? F.ok : '⚠ ' + cp.violation, tier: tierUsed, fb: fallbackUsed ? F.fb : '' }) });
    pushTrace({ type: 'dialogue', uuid: n.uuid, district: n.districtShort, ...c, tierUsed, fallbackUsed, expectedRegister: h.level, detectedRegister: cp.detectedLevel, compliant: cp.compliant, injectionDetected });
    render(text, c);
  }

  function selectCitizen(n) {
    sel = n;
    const pk = el('pick');
    if (pk && pk.value !== n.uuid) {
      if (![...pk.options].some(o => o.value === n.uuid)) pk.prepend(new Option(`${n.displayName} (${n.districtShort})`, n.uuid));
      pk.value = n.uuid;
    }
    if (!chatMap.get(n.uuid)?.length) { chatMap.set(n.uuid, []); void sendUtterance(ui.greet); }
    else render();
  }

  function openDrawer(uuid) {
    if (disposed || !citizens.length) return false;
    document.exitPointerLock?.();
    const px = st?.pos?.x || 0, pz = st?.pos?.z || 0;
    el('pick').innerHTML = citizens.map(c => {
      const a = active.find(x => x.npc.uuid === c.uuid);
      return [c, hy((a ? a.x : toX(c.anchors.home.lon)) - px, (a ? a.z : toZ(c.anchors.home.lat)) - pz)];
    }).sort((a, b) => a[1] - b[1]).slice(0, 24).map(([c, d]) =>
      fmtTpl(ui.f.opt, { id: c.uuid, n: esc(c.displayName), d: c.districtShort, dist: d < 1e3 ? round(d) + 'm' : (d / 1e3).toFixed(1) + 'km' })
    ).join('');
    const t = (uuid && citizens.find(c => c.uuid === uuid)) || nearest?.npc || active[0]?.npc || citizens[0];
    open = true; drawerEl.classList.add('open'); promptEl.style.display = 'none';
    pushTrace({ type: 'interact', uuid: t.uuid, district: t.districtShort, tod: env?.tod || 'noon' });
    selectCitizen(t);
    return true;
  }

  const closeDrawer = () => { open = false; drawerEl.classList.remove('open'); };

  function resolveSpot(n, ax, az, segs, pl) {
    const h = hashString(n.uuid), clr = (x, z, p) => coll.roofAt(x, z, 1e9) <= -1e8 && coverAt(x, z) !== 3 &&
      segs.every(s => abs((s.ax + s.bx) * 0.5 - x) > 95 || abs((s.az + s.bz) * 0.5 - z) > 95 || segD(x, z, s) - s.w * 0.5 >= p);
    const mk = (x, z, ux, uz, sw, p) => {
      if (!pl.every(q => hy(q[0] - x, q[1] - z) >= 2.2) || !clr(x, z, p)) return;
      let ex = x, ez = z;
      for (const s of [14, -14, 8]) if (clr(x + ux * s, z + uz * s, p) && clr(x + ux * s * 0.5, z + uz * s * 0.5, p)) { ex = x + ux * s; ez = z + uz * s; break; }
      return { x0: x, z0: z, x1: ex, z1: ez, sw, yaw: atan2(ex - x || ux, ez - z || uz) };
    };
    const sd = h & 1 ? 1 : -1;
    for (const s of segs) {
      if (s.c > 4 || s.bridge || segD(ax, az, s) > 65) continue;
      const dx = s.bx - s.ax, dz = s.bz - s.az, L = hy(dx, dz);
      if (L < 4) continue;
      const tx = dx / L, tz = dz / L, t0 = cl(((ax - s.ax) * dx + (az - s.az) * dz) / (L * L), 0.15, 0.85), fx = s.ax + dx * t0, fz = s.az + dz * t0;
      for (const g of [sd, -sd]) for (const l of [1.8, 2.35]) {
        const r = mk(fx + tz * g * (s.w * 0.5 + l), fz - tx * g * (s.w * 0.5 + l), tx, tz, ui.swY[s.c] || 0, 0.45);
        if (r) return r;
      }
    }
    for (let k = 0; k < 14; k++) {
      const a = (h % 360) * 0.0175 + k * 0.9, r = k ? 4 + k * 2 : 0, o = mk(ax + cos(a) * r, az + sin(a) * r, cos(a), sin(a), 0, 1);
      if (o) return o;
    }
  }

  function refreshActive(px, pz, tod, wMode) {
    if (!ready || disposed) return;
    const todHour = ui.todH[tod] ?? 12.5, wKey = wMode === 'rain' ? 'rain' : 'clear';
    const segs = streamer.roadSegsAround?.(px, pz, 380, 5) || [], prevM = new Map(active.map(a => [a.npc.uuid, a]));
    const cands = citizens.map(npc => {
      const sched = scheduleActivity(npc, todHour, wKey), ax = toX(sched.target.lon), az = toZ(sched.target.lat);
      return { npc, sched, ax, az, d: hy(ax - px, az - pz) };
    }).filter(x => x.d <= VIEW_R).sort((a, b) => a.d - b.d);
    const next = [], placed = [], hsSeg = +(segs.length > 0);
    for (let i = 0; i < cands.length && next.length < MAX_VIS; i++) {
      const { npc, sched, ax, az } = cands[i], prev = prevM.get(npc.uuid);
      if (prev && prev.lbl === sched.target.label && prev.hs2 >= hsSeg) { prev.sched = sched; next.push(prev); placed.push([prev.x, prev.z]); continue; }
      const sp = resolveSpot(npc, ax, az, segs, placed);
      if (!sp) continue;
      placed.push([sp.x0, sp.z0]);
      const h = hashString(npc.uuid), isF = npc.sex === '여자';
      const hs = (isF ? 0.945 : 0.985) + (h % 13) / 13 * 0.06 - (npc.age >= 68 ? 0.025 : 0), t0 = (h % 100) / 100;
      const pal = ui.pal[npc.age >= 65 ? 0 : npcRe('parkHobby', npc.hobbies_and_interests) && h % 3 === 0 ? 1 : npcRe('officeGu', npc.districtShort) ? 2 : npcRe('trendyGu', npc.districtShort) ? 3 : 2];
      next.push({
        npc, sched, lbl: sched.target.label, hs2: hsSeg, ...sp,
        x: sp.x0 + (sp.x1 - sp.x0) * t0, z: sp.z0 + (sp.z1 - sp.z0) * t0,
        d: h & 2 ? 1 : -1, p: (h % 628) / 100, hs, ws: hs * (isF ? 0.94 : 1), c: pal[h % pal.length],
      });
    }
    active = next; lastPX = px; lastPZ = pz; lastKey = `${tod}:${wKey}`;
  }

  function update(dt, playerPos, tod = 'noon', wMode = 'clear') {
    if (disposed || !ready || !cMesh) return;
    if (isLowSpec?.()) { cMesh.visible = ringMesh.visible = false; promptEl.style.display = 'none'; return; }
    const { x: px, z: pz } = playerPos, key = `${tod}:${wMode === 'rain' ? 'rain' : 'clear'}`;
    uN.value = tod === 'night' ? 1 : tod === 'sunset' ? 0.35 : 0;
    if ((recheckT += dt) > 2 && active.some(a => !a.hs2) || key !== lastKey || hy(px - lastPX, pz - lastPZ) > 35) {
      recheckT = 0; refreshActive(px, pz, tod, wMode);
    }
    simT += dt;
    let vis = 0, bestA = null, bestD = Infinity;
    for (let i = 0; i < active.length && vis < MAX_VIS; i++) {
      const a = active[i], dp = hy(a.x - px, a.z - pz);
      const tx = a.d > 0 ? a.x1 : a.x0, tz = a.d > 0 ? a.z1 : a.z0, rem = hy(tx - a.x, tz - a.z);
      const talking = open && sel?.uuid === a.npc.uuid, pause = talking || dp < 4;
      let mv = false;
      if (!pause && rem > 0.35) {
        const stp = min(rem, a.sched.speedMps * 0.85 * dt), dx = (tx - a.x) / rem, dz = (tz - a.z) / rem;
        a.x += dx * stp; a.z += dz * stp; turn(a, dx, dz, min(1, dt * 6)); a.p += dt * 5.8; mv = true;
      } else if (!pause && hy(a.x1 - a.x0, a.z1 - a.z0) > 1) a.d = -a.d;
      else if (dp < 6 || talking) turn(a, px - a.x, pz - a.z, min(1, dt * 5));

      const gy = heightAt(a.x, a.z) + a.sw;
      eu.set(mv ? 0.032 : 0, a.yaw, mv ? sin(a.p) * 0.028 : 0);
      m4.compose(vPos.set(a.x, gy + (mv ? abs(sin(a.p)) * 0.024 : 0), a.z), q4.setFromEuler(eu), vScl.set(a.ws, a.hs, a.ws));
      cMesh.setMatrixAt(vis, m4); cMesh.setColorAt(vis, tmpCol.setHex(a.c));
      a.y = gy; if (dp < bestD) { bestD = dp; bestA = a; } vis++;
    }
    cMesh.count = vis; cMesh.visible = vis > 0;
    if (vis > 0) { cMesh.instanceMatrix.needsUpdate = true; if (cMesh.instanceColor) cMesh.instanceColor.needsUpdate = true; }

    nearest = bestD <= 28 ? bestA : null;
    ringMesh.visible = !!nearest;
    if (nearest) {
      ringMesh.position.set(nearest.x, nearest.y + 1.92 * nearest.hs + sin(simT * 3) * 0.035, nearest.z);
      ringMesh.rotation.y = simT * 1.4;
    }
    if (bestA && bestD <= 14 && !open) {
      const c = bestA.npc, o = c.occupation.replace(/^그 외\s*/, '');
      promptEl.innerHTML = fmtTpl(ui.f.prompt, { name: esc(c.displayName), age: c.age, dist: esc(c.districtShort), occ: esc(o.length > 14 ? o.slice(0, 14) + '…' : o) });
      promptEl.style.display = 'block';
    } else promptEl.style.display = 'none';
  }

  function dispose() {
    disposed = true; ready = false; closeDrawer();
    cMesh && scene.remove(cMesh); scene.remove(ringMesh);
    [cMesh, cGeo, cMat, ringGeo, ringMat].forEach(x => x?.dispose?.());
    cMesh = cGeo = cMat = null; promptEl.remove(); drawerEl.remove();
    active.length = 0; memMap.clear(); chatMap.clear();
  }

  const getJ = p => fetch(p).then(r => { if (!r.ok) throw Error(p); return r.json(); });
  const readyPromise = Promise.all([
    loadGlbGeometries(assetUrl('models/seoul-citizen.glb')), getJ('data/npc/seoul-citizens.json'), getJ('data/npc/templates.json'),
  ]).then(([geoms, data, tpl]) => {
    const [g, ...rest] = Object.values(geoms); rest.forEach(x => x.dispose());
    if (disposed) { g?.dispose(); return; }
    setNpcTemplates(tpl);
    ui = tpl.ui; cfg = { ...ui.defCfg };
    drawerEl.innerHTML = fmtTpl(ui.drawerHtml, {
      relOpts: ui.interlocutors.map(x => fmtTpl(ui.f.relOpt, x)).join(''),
      starters: ui.starters.map(s => fmtTpl(ui.f.stBtn, { s })).join(''),
      model: cfg.model, endpoint: cfg.endpoint,
    });
    try { el('c-key').value = sessionStorage.getItem(KEY) || ''; } catch {}
    cMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.74, metalness: 0.04 });
    cMat.onBeforeCompile = sh => {
      sh.uniforms.uN = uN;
      sh.vertexShader = sh.vertexShader.replace('#include <color_vertex>', ui.glsl[0]);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', ui.glsl[1]).replace('#include <emissivemap_fragment>', ui.glsl[2]);
    };
    cGeo = g; citizens = data.citizens || [];
    cMesh = Object.assign(new THREE.InstancedMesh(cGeo, cMat, MAX_VIS), { name: 'seoul-citizens', count: 0, castShadow: true, receiveShadow: true, visible: false });
    cMesh.setColorAt(0, tmpCol.setHex(0x203454));
    scene.add(cMesh, ringMesh);
    ready = true;
    if (st?.pos) { const [t, w] = todW(); refreshActive(st.pos.x, st.pos.z, t, w); update(0.016, st.pos, t, w); }
  });

  return {
    readyPromise,
    get open() { return open; }, get citizens() { return citizens; }, get active() { return active; },
    get nearest() { return nearest; }, get trace() { return traceLog; },
    openDrawer, closeDrawer, interactNearest: () => openDrawer(nearest?.npc?.uuid),
    sendUtterance, setInterlocutor: id => { relMode = id; const r = el('rel'); if (r) r.value = id; render(); },
    exportJsonl, refresh: () => st?.pos && refreshActive(st.pos.x, st.pos.z, ...todW()), update, dispose,
  };
}
