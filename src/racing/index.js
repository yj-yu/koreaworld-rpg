// 서울 리얼로드 스트리트 레이싱 (Push 13 — 100% 지연 로드, 레이스 외 0 DC, 0 GPU 누수)
import * as THREE from '../three-ns.js';
import { loadGlbGeometries } from '../glb-lite.js';
import './racing.css';

const PB_KEY = 'seoulworld_race_pb_v1';
const fmtTime = s => {
  const m = Math.max(0, Math.round(s * 1e3)), p = (v, n = 2) => String(v).padStart(n, '0');
  return `${p(Math.floor(m / 6e4))}:${p(Math.floor(m % 6e4 / 1e3))}.${p(m % 1e3, 3)}`;
};
const loadPBs = () => { try { const v = JSON.parse(localStorage.getItem(PB_KEY)); return v && typeof v === 'object' ? v : {}; } catch { return {}; } };
const savePBs = p => { try { localStorage.setItem(PB_KEY, JSON.stringify(p)); } catch {} };
const $ = id => document.getElementById(id);
const mkDiv = (id, h) => { const d = document.createElement('div'); d.id = id; if (h) d.innerHTML = h; document.body.appendChild(d); return d; };
const mkQuads = qs => {
  const p = new Float32Array(qs.length * 12), idx = [];
  qs.forEach((q, k) => {
    for (let i = 0; i < 4; i++) { p[k * 12 + i * 3] = q[i][0]; p[k * 12 + i * 3 + 1] = q[i][1]; p[k * 12 + i * 3 + 2] = q[i][2]; }
    const o = k * 4; idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
};
const mkMat = (color, op, add) => new THREE.MeshBasicMaterial({
  color, side: THREE.DoubleSide, ...(op != null ? { transparent: true, opacity: op, depthWrite: false } : {}),
  ...(add ? { blending: THREE.AdditiveBlending } : {}),
});

export function createRacingManager({ scene, st, env, streamer, heightAt, surfaceAt, ensureFleet, setMode, teleport, assetUrl, onToast }) {
  const sAt = (x, z) => (surfaceAt || heightAt)(x, z, Infinity);
  const edgeY = (x, z, cx, cz) => { const y = sAt(x, z), cy = sAt(cx, cz); return y < cy - 1.5 ? cy : y; };
  let circuits, fxMap = {}, modalOpen = false, useRecTod = true, active = null, audioCtx;
  let raceRoot, carFx, nitroGrp, propMat, ribbonMat, trimMat, chevMat, podMats, tailMat, tailGlowMat;
  let pylonIM, brakeIM, smokeIM, ribbonMesh, trimMesh, chevMesh, geos = [], mats = [], podMeshes = [], brakePts = [], smk = [], smkI = 0, smkT = 0;
  const uNight = { value: 0 }, _m4 = new THREE.Matrix4();

  const modalEl = mkDiv('rc-modal', `<div class="rc-card"><div class="rc-hdr"><div><h2>🏁 서울 스트리트 레이싱</h2><small>Seoul Street Racing</small></div><button class="rc-btn" id="rc-close">닫기 (Esc)</button></div><div class="rc-list" id="rc-list"></div><label class="rc-opt"><input type="checkbox" id="rc-tod-chk" checked /><span>추천 시간대 자동 적용 (Auto TOD)</span></label></div>`);
  const hudEl = mkDiv('rc-hud', `<div id="rc-fx"></div><div id="rc-top"><div class="nm"><span id="rc-nk"></span><small id="rc-ne"></small></div><div id="rc-tm">00:00.000</div><div id="rc-cp"><span id="rc-cn">0/8</span><small id="rc-cd">0m</small></div><div id="rc-arr">▲</div><div id="rc-act"><button id="rc-r">↻ R</button><button id="rc-x">✕ Esc</button></div></div><div id="rc-dlt"></div><div id="rc-tel"><div id="rc-sp-row"><div id="rc-spd">0<small>km/h</small></div><div id="rc-gear">G1</div></div><div class="rc-bar"><div id="rc-rpm-i"></div></div><div id="rc-nit-lbl"><span>NITRO [Shift/N]</span><span id="rc-np">100%</span></div><div class="rc-bar"><div id="rc-nit-i"></div></div><div id="rc-drf"><span id="rc-da"></span><span id="rc-ds"></span></div></div><div id="rc-ban"></div>`);
  const finEl = mkDiv('rc-fin');
  const [listEl, fxEl, telEl, nkEl, neEl, tmEl, cnEl, cdEl, arrEl, dltEl, spdEl, gearEl, rpmEl, npEl, niEl, drfEl, daEl, dsEl, banEl] =
    'rc-list,rc-fx,rc-tel,rc-nk,rc-ne,rc-tm,rc-cn,rc-cd,rc-arr,rc-dlt,rc-spd,rc-gear,rc-rpm-i,rc-np,rc-nit-i,rc-drf,rc-da,rc-ds,rc-ban'.split(',').map($);

  $('rc-close').onclick = () => toggleModal(false);
  $('rc-tod-chk').onchange = e => { useRecTod = !!e.target.checked; };
  $('rc-r').onclick = () => active && void startRace(active.circuit.id);
  $('rc-x').onclick = () => stopRace();

  const beep = (f, d = 0.12, type = 'triangle', v = 0.08) => {
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      audioCtx ||= new AC(); audioCtx.resume?.().catch?.(() => {});
      const o = audioCtx.createOscillator(), g = audioCtx.createGain(), t = audioCtx.currentTime;
      o.type = type; o.frequency.value = f;
      g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
      o.connect(g); g.connect(audioCtx.destination); o.start(t); o.stop(t + d + 0.01);
    } catch {}
  };

  const showBanner = (txt, sm = false, sec = 1.2) => {
    banEl.textContent = txt; banEl.className = sm ? 'sm' : ''; banEl.style.opacity = '1';
    if (active) active.banT = sec;
  };

  const recordSplit = cpIdx => {
    const c = active.circuit, secT = active.elapsed - active.lastCpT;
    active.lastCpT = active.elapsed;
    const pbs = loadPBs(), sk = `${c.id}_s`, arr = Array.isArray(pbs[sk]) ? pbs[sk] : [], i = cpIdx - 1, prev = arr[i];
    const ref = prev ?? (c.parSec || 55) / (c.checkpoints.length - 1), d = secT - ref;
    if (prev == null || secT < prev) { arr[i] = +secT.toFixed(3); pbs[sk] = arr; savePBs(pbs); }
    dltEl.textContent = `S${cpIdx} ${d <= 0 ? '-' : '+'}${Math.abs(d).toFixed(2)}s`;
    dltEl.className = d <= 0 ? 'ok' : 'bad';
    dltEl.style.opacity = '1';
    active.dltT = 2.4;
  };

  const ensureCircuits = async () => {
    if (circuits) return circuits;
    const r = await fetch(assetUrl('data/racing-circuits.json'));
    if (!r.ok) throw new Error(r.status);
    const j = await r.json();
    fxMap = j.fx || {};
    return (circuits = j.circuits || []);
  };

  async function toggleModal(force) {
    modalOpen = force != null ? !!force : !modalOpen;
    if (modalOpen) {
      await ensureCircuits();
      const pbs = loadPBs(), tods = ['☀️ 정오', '🌇 노을', '🌃 야경', '🌅 아침'];
      listEl.innerHTML = '';
      for (const c of circuits) {
        const pb = pbs[c.id], div = document.createElement('div');
        div.className = 'rc-item';
        div.innerHTML = `<div><b>${c.nameKo}</b><span class="en">${c.nameEn}</span><p>${c.descKo}<br/>${c.descEn}</p><div class="rc-meta"><span>📏 ${(c.lengthM / 1e3).toFixed(2)}km</span><span>🚩 ${c.checkpoints.length - 1}</span><span>${tods[c.recTod] || ''}</span><span>${c.difficulty}</span><span class="pb">🏆 ${pb != null ? fmtTime(pb) : '—'}</span></div></div><button class="rc-btn pri">▶ 출발<br/>START</button>`;
        div.querySelector('button').onclick = () => { toggleModal(false); void startRace(c.id); };
        listEl.appendChild(div);
      }
      if (document.pointerLockElement) document.exitPointerLock?.();
    }
    modalEl.style.display = modalOpen ? 'flex' : 'none';
    return modalOpen;
  }

  function clearSceneProps() {
    raceRoot && scene.remove(raceRoot); carFx?.parent?.remove(carFx);
    pylonIM?.dispose?.(); brakeIM?.dispose?.(); smokeIM?.dispose?.();
    for (const g of geos) g?.dispose?.();
    for (const m of mats) m?.dispose?.();
    geos = []; mats = []; podMeshes = []; brakePts = []; smk = []; smkI = smkT = 0;
    raceRoot = carFx = pylonIM = brakeIM = smokeIM = propMat = ribbonMat = trimMat = chevMat = podMats = tailMat = tailGlowMat = ribbonMesh = trimMesh = chevMesh = nitroGrp = null;
  }

  function buildCarFx(fl) {
    const sp = fl.currentSpec || { length: 4.7, width: 1.85, height: 1.4 }, fx = fxMap[fl.currentId];
    const tq = [], gq = [], strip = (a, [x0, y0, z0, x1, y1, z1, h]) => a.push([[x0, y0 - h, z0], [x1, y1 - h, z1], [x1, y1 + h, z1], [x0, y0 + h, z0]]);
    const mkCone = (r, l, s) => { const g = new THREE.ConeGeometry(r, l, s, 1, true); g.translate(0, l / 2, 0); g.rotateX(Math.PI / 2); return g; };
    let nz, exZ;
    if (fx) {
      fx.t.forEach(s => strip(tq, s));
      fx.g.forEach(s => strip(gq, s));
      const [w0, w1, z0, z1] = fx.b;
      gq.push([[-w0, 0.05, z0], [w0, 0.05, z0], [w1, 0.05, z1], [-w1, 0.05, z1]]);
      exZ = fx.z; nz = fx.n;
    } else {
      const z = sp.length * 0.5 + 0.04, hw = sp.width * 0.42, y = sp.height * 0.54;
      for (const s of [-1, 1]) {
        strip(tq, [s * hw * 0.35, y, z, s * hw, y, z - 0.03, 0.026]);
        strip(gq, [s * hw * 0.32, y, z + 0.02, s * hw * 1.02, y, z - 0.01, 0.048]);
      }
      exZ = z + 0.01; nz = [[-sp.width * 0.25, 0.26, 1], [sp.width * 0.25, 0.26, 1]];
    }
    const tailGeo = mkQuads(tq), glowGeo = mkQuads(gq), coneOut = mkCone(0.145, 1.55, 10), coneIn = mkCone(0.082, 0.92, 8);
    tailMat = mkMat(0xff1628); tailGlowMat = mkMat(0xff1e34, 0.45, 1);
    const nitOut = mkMat(0x00dcff, 0.8, 1), nitIn = mkMat(0xffc038, 0.95, 1);
    carFx = new THREE.Group(); carFx.name = 'race-car-fx';
    carFx.add(new THREE.Mesh(tailGeo, tailMat), new THREE.Mesh(glowGeo, tailGlowMat));
    nitroGrp = new THREE.Group(); nitroGrp.position.set(0, 0, exZ); nitroGrp.visible = false;
    for (const [nx, ny, ns] of nz) for (const [g, m] of [[coneOut, nitOut], [coneIn, nitIn]]) {
      const cm = new THREE.Mesh(g, m); cm.position.set(nx, ny, 0); cm.scale.setScalar(ns); nitroGrp.add(cm);
    }
    carFx.add(nitroGrp); fl.root.add(carFx);
    geos.push(tailGeo, glowGeo, coneOut, coneIn);
    mats.push(tailMat, tailGlowMat, nitOut, nitIn);
  }

  function updateGateVisuals() {
    if (!active || !pylonIM) return;
    const cps = active.circuit.checkpoints, idx = active.cpIdx;
    let n = 0;
    for (let s = 0; s < 2; s++) {
      const k = idx + s; if (k <= 0 || k >= cps.length) continue;
      const wp = cps[k], rx = Math.cos(wp.yaw), rz = -Math.sin(wp.yaw), hw = wp.w * 0.5 + 0.78;
      for (const sd of [-1, 1]) {
        const px = wp.x + rx * hw * sd, pz = wp.z + rz * hw * sd;
        _m4.makeRotationY(wp.yaw).setPosition(px, edgeY(px, pz, wp.x, wp.z), pz);
        pylonIM.setMatrixAt(n++, _m4);
      }
    }
    pylonIM.count = n; pylonIM.visible = n > 0; pylonIM.instanceMatrix.needsUpdate = true;

    if (brakeIM && brakePts.length) {
      brakePts.forEach((b, i) => { _m4.makeRotationY(b.yaw).setPosition(b.x, edgeY(b.x, b.z, b.cx, b.cz), b.z); brakeIM.setMatrixAt(i, _m4); });
      brakeIM.instanceMatrix.needsUpdate = true;
    }

    const cur = cps[idx];
    ribbonMesh.visible = trimMesh.visible = chevMesh.visible = !!cur;
    if (!cur) return;
    const cy = sAt(cur.x, cur.z), fin = idx === cps.length - 1, gy = cy + (fin ? 5.15 : 3.68), gw = cur.w + 1.2;
    for (const m of [ribbonMesh, trimMesh]) { m.position.set(cur.x, gy, cur.z); m.rotation.set(0, cur.yaw, 0); m.scale.set(gw, 1, 1); }
    ribbonMat.color.setHex(fin ? 0xfacc15 : 0x00e5ff);
    trimMat.color.setHex(fin ? 0xfef08a : 0xa5f3fc);
    const fx = -Math.sin(cur.yaw), fz = -Math.cos(cur.yaw);
    chevMesh.position.set(cur.x, cy + 0.24, cur.z);
    chevMesh.rotation.order = 'YXZ';
    chevMesh.rotation.set(Math.atan2(sAt(cur.x + fx * 6, cur.z + fz * 6) - sAt(cur.x - fx * 6, cur.z - fz * 6), 12), cur.yaw, 0);
    chevMat.color.setHex(fin ? 0xfde047 : 0x22f3ff);
  }

  const setPods = (lit, grn = false) => podMats && podMeshes.forEach((p, i) => { p.material = podMats[grn ? 2 : i < lit ? 1 : 0]; });

  async function spawnCircuitProps(circuit, fl) {
    clearSceneProps();
    const cps = circuit.checkpoints;
    for (let i = 1; i < cps.length; i++) {
      const p = cps[i - 1], w = cps[i], dy = Math.atan2(Math.sin(w.yaw - p.yaw), Math.cos(w.yaw - p.yaw));
      if (Math.abs(dy) <= 0.35) continue;
      const sd = dy > 0 ? 1 : -1, fx = -Math.sin(w.yaw), fz = -Math.cos(w.yaw), rx = Math.cos(w.yaw), rz = -Math.sin(w.yaw), hw = w.w * 0.5 + 1.05;
      for (const bk of [8, 20]) brakePts.push({ x: w.x - fx * bk + rx * hw * sd, z: w.z - fz * bk + rz * hw * sd, cx: w.x - fx * bk, cz: w.z - fz * bk, yaw: w.yaw - sd * 0.14 });
    }
    const [aM, pM, bM] = await Promise.all([
      loadGlbGeometries(assetUrl('models/race-start-arch.glb')),
      loadGlbGeometries(assetUrl('models/race-checkpoint-pylon.glb')),
      brakePts.length ? loadGlbGeometries(assetUrl('models/race-brake-board.glb')) : null,
    ]);
    const aV = Object.values(aM), pV = Object.values(pM), bV = bM ? Object.values(bM) : [], archGeo = aV[0], pylonGeo = pV[0], brakeGeo = bV[0];
    for (const g of [...aV.slice(1), ...pV.slice(1), ...bV.slice(1)]) g.dispose();

    propMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.36, metalness: 0.46, envMapIntensity: 0.9 });
    propMat.onBeforeCompile = sh => {
      sh.uniforms.uN = uNight;
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uN;')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\nvec3 c=vColor.rgb;totalEmissiveRadiance+=(vec3(.08,1.55,2.05)*step(.55,c.b)*step(.55,c.g)*step(c.r,.25)+vec3(2.2,.16,.16)*step(.6,c.r)*step(c.g,.14)*step(c.b,.14)+vec3(2.1,1.2,.12)*step(.68,c.r)*step(.32,c.g)*step(c.b,.08))*(.55+1.65*uN);`);
    };

    raceRoot = new THREE.Group(); raceRoot.name = 'seoul-street-racing';
    const podGeo = new THREE.PlaneGeometry(0.56, 0.34);
    podMats = [0x14080a, 0xff1c2b, 0x10ff70].map(c => new THREE.MeshBasicMaterial({ color: c }));

    for (const [wp, withPods] of [[cps[0], true], [cps[cps.length - 1], false]]) {
      const m = new THREE.Mesh(archGeo, propMat), sx = Math.max(0.95, Math.min(1.24, (wp.w + 2) / 16.4));
      const rx = Math.cos(wp.yaw) * 8.1 * sx, rz = -Math.sin(wp.yaw) * 8.1 * sx;
      const yC = sAt(wp.x, wp.z), yS = Math.min(sAt(wp.x - rx, wp.z - rz), sAt(wp.x + rx, wp.z + rz));
      m.position.set(wp.x, Math.min(yC, Math.max(yC - 0.35, yS)), wp.z);
      m.rotation.set(0, wp.yaw, 0); m.scale.set(sx, 1, 1); raceRoot.add(m);
      if (withPods) for (let i = 0; i < 5; i++) { const pm = new THREE.Mesh(podGeo, podMats[0]); pm.position.set((i - 2) * 1.18, 5.25, 0.56); m.add(pm); podMeshes.push(pm); }
    }

    pylonIM = new THREE.InstancedMesh(pylonGeo, propMat, 4); pylonIM.frustumCulled = false; raceRoot.add(pylonIM);
    if (brakeGeo && brakePts.length) {
      brakeIM = new THREE.InstancedMesh(brakeGeo, propMat, brakePts.length); brakeIM.frustumCulled = false; raceRoot.add(brakeIM); geos.push(brakeGeo);
    }
    const smokeGeo = new THREE.IcosahedronGeometry(0.42, 0), smokeMat = mkMat(0xe6edf5, 0.34);
    smokeIM = new THREE.InstancedMesh(smokeGeo, smokeMat, 8); smokeIM.frustumCulled = false; smokeIM.count = 0; smokeIM.visible = false; raceRoot.add(smokeIM);
    smk = Array.from({ length: 8 }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, a: 0 }));

    const ribbonGeo = new THREE.PlaneGeometry(1, 1.26); ribbonMat = mkMat(0x00e5ff, 0.36); ribbonMesh = new THREE.Mesh(ribbonGeo, ribbonMat);
    const trimGeo = mkQuads([[[-0.5, 0.59, 0.01], [0.5, 0.59, 0.01], [0.5, 0.68, 0.01], [-0.5, 0.68, 0.01]], [[-0.5, -0.68, 0.01], [0.5, -0.68, 0.01], [0.5, -0.59, 0.01], [-0.5, -0.59, 0.01]]]);
    trimMat = mkMat(0xa5f3fc, 0.92); trimMesh = new THREE.Mesh(trimGeo, trimMat);
    const cq = [];
    for (const zo of [0, 4.4, 8.8]) {
      cq.push([[-3.1, 0, zo + 1.1], [-1.95, 0, zo + 1.1], [0, 0, zo - 0.65], [0, 0, zo - 2.1]]);
      cq.push([[1.95, 0, zo + 1.1], [3.1, 0, zo + 1.1], [0, 0, zo - 2.1], [0, 0, zo - 0.65]]);
    }
    const chevGeo = mkQuads(cq); chevMat = mkMat(0x22f3ff, 0.78); chevMesh = new THREE.Mesh(chevGeo, chevMat);
    raceRoot.add(ribbonMesh, trimMesh, chevMesh);
    geos.push(archGeo, pylonGeo, podGeo, smokeGeo, ribbonGeo, trimGeo, chevGeo);
    mats.push(propMat, smokeMat, ribbonMat, trimMat, chevMat, ...podMats);
    scene.add(raceRoot);
    if (fl) buildCarFx(fl);
  }

  async function startRace(circuitId = 'teheran-sprint', opts = {}) {
    await ensureCircuits();
    const circuit = circuits.find(c => c.id === circuitId) || circuits[0];
    if (!circuit) return null;

    finEl.style.display = modalEl.style.display = 'none'; modalOpen = false;
    const tod = opts.tod ?? (useRecTod ? circuit.recTod : null);
    if (tod != null) env?.applyTod?.(tod);

    const fl = await ensureFleet(), targetVeh = circuit.vehicle || 'roadster';
    if (fl.currentId !== targetVeh) fl.selectVehicle(targetVeh, true);
    await teleport(circuit.grid.x, circuit.grid.z);
    await streamer.ensureInitial(circuit.grid.x, circuit.grid.z);

    const c = st.car;
    c.id = targetVeh; c.vy = c.speed = c.steer = c.pitch = c.roll = c.drift = 0;
    c.pos.set(circuit.grid.x, sAt(circuit.grid.x, circuit.grid.z) + 0.01, circuit.grid.z);
    c.yaw = circuit.grid.yaw; c.nitro = 1; c.boosting = false; c.raceMode = true; c.raceLock = !opts.skipCountdown;
    setMode('drive');
    st.pos.copy(c.pos); st.yaw = c.yaw + Math.PI; st.camYaw = c.yaw; st.camPitch = 0.2; st.camDist = 10.8; st.lastMouse = 0;
    fl.root.position.copy(c.pos); fl.root.rotation.set(0, c.yaw, 0);

    await spawnCircuitProps(circuit, fl);
    active = { circuit, phase: opts.skipCountdown ? 'race' : 'countdown', cdT: opts.skipCountdown ? 0 : 3, lastCd: 4, elapsed: 0, lastCpT: 0, cpIdx: 1, peakKmh: 0, driftPts: 0, prevX: c.pos.x, prevZ: c.pos.z, prevSpd: 0, banT: 0, dltT: 0, goFlashT: opts.skipCountdown ? 1.5 : 0 };
    updateGateVisuals(); setPods(opts.skipCountdown ? 5 : 2, !!opts.skipCountdown);

    nkEl.textContent = circuit.nameKo; neEl.textContent = circuit.nameEn;
    tmEl.textContent = '00:00.000'; cnEl.textContent = `1 / ${circuit.checkpoints.length - 1}`;
    dltEl.style.opacity = '0';
    fxEl.style.display = 'none'; fxEl.style.opacity = '0'; fxEl.className = telEl.className = '';
    hudEl.style.display = 'block';
    for (const id of ['speed', 'jump', 'topbar']) { const el = $(id); if (el) el.style.display = 'none'; }
    const tst = $('toast'); if (tst) tst.style.opacity = '0';

    if (opts.skipCountdown) showBanner('GO!', false, 1); else { showBanner('3', false, 0.95); beep(440, 0.13); }
    return { id: circuit.id, lengthM: circuit.lengthM, checkpoints: circuit.checkpoints.length };
  }

  function finishRace() {
    if (!active) return;
    active.phase = 'finish'; st.car.raceLock = true;
    const c = active.circuit, total = active.elapsed, pbs = loadPBs(), prev = pbs[c.id], isNew = prev == null || total < prev;
    if (isNew) { pbs[c.id] = +total.toFixed(3); savePBs(pbs); }
    [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, i === 3 ? 0.28 : 0.12), i * 110));
    const delta = prev != null ? `<span class="${total <= prev ? 'rc-ok' : 'rc-bad'}">${total <= prev ? '-' : '+'}${Math.abs(total - prev).toFixed(3)}s vs PB</span>` : `<span>Par ${fmtTime(c.parSec || 55)}</span>`;
    const nextC = circuits[(circuits.findIndex(x => x.id === c.id) + 1) % circuits.length];
    finEl.innerHTML = `<div class="rc-card"><div class="rc-hdr"><div><h2>🏁 완주 — ${c.nameKo}</h2><small>${c.nameEn}</small></div>${isNew ? '<span class="rc-rec">🏆 NEW PB</span>' : ''}</div><div class="rc-stat"><div><span>TIME</span><b>${fmtTime(total)}</b><small>${delta}</small></div><div><span>TOP</span><b>${Math.round(active.peakKmh)} km/h</b></div><div><span>DRIFT</span><b>${Math.round(active.driftPts)}</b></div></div><div class="rc-fbtn"><button class="rc-btn" id="rc-f-r">↻ R</button><button class="rc-btn pri" id="rc-f-n">⏭ ${nextC.nameKo}</button><button class="rc-btn red" id="rc-f-x">✕ Esc</button></div></div>`;
    finEl.style.display = 'flex';
    if (document.pointerLockElement) document.exitPointerLock?.();
    $('rc-f-r').onclick = () => void startRace(c.id);
    $('rc-f-n').onclick = () => void startRace(nextC.id);
    $('rc-f-x').onclick = () => stopRace();
  }

  function stopRace(silent = false) {
    const was = !!active; active = null; modalOpen = false;
    modalEl.style.display = finEl.style.display = hudEl.style.display = fxEl.style.display = 'none';
    dltEl.style.opacity = fxEl.style.opacity = '0'; fxEl.className = telEl.className = '';
    for (const id of ['jump', 'topbar']) { const el = $(id); if (el) el.style.display = ''; }
    const sp = $('speed'); if (sp && st.mode !== 'walk') sp.style.display = 'block';
    st.car.raceLock = st.car.raceMode = st.car.boosting = false;
    clearSceneProps();
    if (was && !silent) onToast?.('🏁 레이스 종료 — 자유 주행');
    return was;
  }

  function update(dt, todId) {
    if (!active) return;
    uNight.value = todId === 'night' ? 1 : todId === 'sunset' ? 0.52 : todId === 'morning' ? 0.18 : 0;
    if (active.banT > 0 && (active.banT -= dt) <= 0) banEl.style.opacity = '0';
    if (active.dltT > 0 && (active.dltT -= dt) <= 0) dltEl.style.opacity = '0';
    const now = performance.now(), pulse = 0.5 + 0.5 * Math.sin(now * 0.007);
    if (ribbonMat) ribbonMat.opacity = 0.28 + pulse * 0.24;
    if (trimMat) trimMat.opacity = 0.78 + pulse * 0.22;
    if (chevMat) chevMat.opacity = 0.62 + pulse * 0.3;

    const c = st.car, cps = active.circuit.checkpoints;
    if (active.phase === 'countdown') {
      active.cdT -= dt;
      const step = Math.ceil(active.cdT);
      if (step < active.lastCd && step >= 1) { active.lastCd = step; setPods(step === 3 ? 2 : step === 2 ? 4 : 5); showBanner(String(step), false, 0.9); beep(440, 0.13); }
      if (active.cdT <= 0) { active.phase = 'race'; active.goFlashT = 2; c.raceLock = false; setPods(5, true); showBanner('GO!', false, 1); beep(880, 0.24, 'sawtooth', 0.07); }
    } else if (active.phase === 'race') {
      active.elapsed += dt;
      if (active.goFlashT > 0 && (active.goFlashT -= dt) <= 0) setPods(0);
      const kmh = Math.abs(c.speed) * 3.6;
      if (kmh > active.peakKmh) active.peakKmh = kmh;
      const dDeg = Math.round(Math.abs(c.drift || 0) * 105);
      if (dDeg >= 8 && kmh > 35) active.driftPts += dDeg * dt * 4.5;
      const wp = cps[active.cpIdx];
      if (wp) {
        const ax = active.prevX, az = active.prevZ, dx = c.pos.x - ax, dz = c.pos.z - az, l2 = dx * dx + dz * dz;
        const t = l2 > 1e-4 ? Math.max(0, Math.min(1, ((wp.x - ax) * dx + (wp.z - az) * dz) / l2)) : 1;
        if (Math.hypot(wp.x - (ax + dx * t), wp.z - (az + dz * t)) <= Math.max(12, wp.w * 0.72)) {
          const p = active.cpIdx; recordSplit(p);
          if (p >= cps.length - 1) finishRace();
          else { active.cpIdx++; updateGateVisuals(); showBanner(`CP ${p} · ${fmtTime(active.elapsed)}`, true, 1.35); beep(660, 0.08); setTimeout(() => beep(990, 0.12), 75); }
        }
      }
      active.prevX = c.pos.x; active.prevZ = c.pos.z;
    }

    if (smokeIM) {
      const kmhS = Math.abs(c.speed) * 3.6;
      if (active.phase === 'race' && Math.abs(c.drift || 0) > 0.14 && kmhS > 45 && (smkT += dt) >= 0.055) {
        smkT = 0;
        const fx = -Math.sin(c.yaw), fz = -Math.cos(c.yaw), rx = Math.cos(c.yaw), rz = -Math.sin(c.yaw);
        for (const s of [-0.82, 0.82]) {
          const p = smk[smkI++ & 7];
          p.x = c.pos.x - fx * 1.45 + rx * s; p.y = c.pos.y + 0.24; p.z = c.pos.z - fz * 1.45 + rz * s;
          p.vx = (Math.random() - 0.5) * 1.2 - fx * 1.4; p.vy = 1.1 + Math.random() * 0.45; p.vz = (Math.random() - 0.5) * 1.2 - fz * 1.4; p.a = 0.42;
        }
      }
      let vn = 0;
      for (const p of smk) {
        if ((p.a -= dt) <= 0) continue;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        const u = 1 - p.a / 0.42, sc = (0.45 + u * 1.35) * Math.min(1, (1 - u) * 3.2);
        _m4.makeScale(sc, sc * 0.72, sc).setPosition(p.x, p.y, p.z);
        smokeIM.setMatrixAt(vn++, _m4);
      }
      smokeIM.count = vn; smokeIM.visible = vn > 0;
      if (vn) smokeIM.instanceMatrix.needsUpdate = true;
    }

    if (tailMat && tailGlowMat) {
      const brk = c.raceLock || c.speed < -0.5 || Math.abs(c.drift || 0) > 0.06 || active.prevSpd - c.speed > 4 * dt;
      tailMat.color.setHex(brk ? 0xff4048 : 0xff1124);
      tailGlowMat.opacity = (brk ? 0.56 : 0.22) * (0.28 + 0.72 * uNight.value);
      active.prevSpd = c.speed;
    }
    if (nitroGrp) {
      nitroGrp.visible = !!c.boosting;
      if (c.boosting) nitroGrp.scale.set(0.95 + 0.1 * Math.sin(now * 0.07), 0.95 + 0.1 * Math.cos(now * 0.08), 0.88 + 0.32 * Math.sin(now * 0.06) + 0.14 * Math.cos(now * 0.11));
    }

    const wp = cps[Math.min(active.cpIdx, cps.length - 1)], kmh = Math.abs(c.speed) * 3.6;
    tmEl.textContent = fmtTime(active.elapsed);
    cnEl.textContent = `${Math.min(active.cpIdx, cps.length - 1)} / ${cps.length - 1}`;
    cdEl.textContent = `${Math.round(Math.hypot(wp.x - c.pos.x, wp.z - c.pos.z))} m`;
    const ang = c.yaw - Math.atan2(-(wp.x - c.pos.x), -(wp.z - c.pos.z));
    arrEl.style.transform = `rotate(${Math.round(Math.atan2(Math.sin(ang), Math.cos(ang)) * 57.3)}deg)`;
    spdEl.innerHTML = `${Math.round(kmh)}<small>km/h</small>`;
    gearEl.textContent = c.speed < -0.5 ? 'R' : 'G' + Math.min(6, Math.max(1, Math.floor(kmh / 42) + 1));
    rpmEl.style.width = `${Math.round((kmh < 2 ? 0.12 : Math.min(1, ((kmh % 45) / 45) * 0.72 + (kmh > 210 ? 0.28 : 0.18))) * 100)}%`;
    const nit = Math.round((c.nitro ?? 1) * 100);
    npEl.textContent = c.boosting ? `BOOST ${nit}%` : `${nit}%`;
    niEl.style.width = `${nit}%`;
    const fxA = c.boosting ? Math.min(1, 0.56 + Math.max(0, kmh - 80) / 260) : Math.max(0, Math.min(0.65, (kmh - 140) / 130));
    fxEl.style.display = fxA > 0.01 ? 'block' : 'none';
    fxEl.style.opacity = fxA.toFixed(2);
    fxEl.className = telEl.className = c.boosting ? 'boost' : '';
    const dDeg = Math.round(Math.abs(c.drift || 0) * 105), showD = dDeg >= 6 || active.driftPts > 0;
    drfEl.style.display = showD ? 'flex' : 'none';
    if (showD) { daEl.textContent = dDeg >= 6 ? `DRIFT ${dDeg}°` : 'DRIFT'; dsEl.textContent = `+${Math.round(active.driftPts)}`; }
  }

  function handleKey(code) {
    if (code === 'KeyR' && active) { void startRace(active.circuit.id); return true; }
    if (code === 'Escape') { if (modalOpen) { toggleModal(false); return true; } if (active) { stopRace(); return true; } }
    return false;
  }

  return {
    get active() { return !!active; }, get modalOpen() { return modalOpen; }, get state() { return active; },
    toggleModal, startRace, stopRace, update, handleKey,
    dispose() { stopRace(true); modalEl.remove(); hudEl.remove(); finEl.remove(); try { audioCtx?.close?.(); } catch {} audioCtx = null; },
  };
}
