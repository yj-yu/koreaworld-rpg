import { recorder, loadReplay, saveReplay, poseAt } from './replay.js';
import { ghostSwitch, review } from './review.js';
import { racePicker } from '../ui/transport.js';
import { cup, openCup, sheet, ranks, fill } from './cup.js';
import { FLOOR, repair } from './prize-rules.js';
// 서울 리얼로드 스트리트 레이싱 (Push 13~100% 지연 로드, 레이스 외 0 DC, 0 GPU 누수)
// 원래 src/racing/index.js
// Vite 번들 밖 모듈(public/phone, public/interact와 같은 방식): 처음 쓸 때 한 번 받는다. 번들 함수와 three.js는 lazy-entry가 globalThis.__koopLib로 넘겨 준다.
const { THREE, loadGlbGeometries, fmt, segProj, getSh, mkEl, ldJ, svJ, makeGeo } = globalThis.__koopLib;
document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('racing.css', import.meta.url).href }));

let RM, rmP, PB_KEY;
const { max: Mx, min: Mn, abs: Ma, round: Mr, floor: Mf, ceil: Mc, hypot: Mh, sin: Ms, cos: Mco, atan2: Mat, random: Mrnd, sqrt: Msq, PI } = Math, D = document, $ = id => D.getElementById(id);
export const loadRacingMeta = () => (rmP ||= fetch('data/racing-meta.json').then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).then(d => ((RM = d, PB_KEY = d.pbKey), d)));
const fmtT = s => { const m = Mx(0, Mr(s * 1e3)), p = (v, n = 2) => String(v).padStart(n, '0'); return `${p(Mf(m / 6e4))}:${p(Mf(m % 6e4 / 1e3))}.${p(m % 1e3, 3)}`; };
const ldPB = () => { const v = ldJ(PB_KEY); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; };
const basis = y => [-Ms(y), -Mco(y), Mco(y), -Ms(y)];
const mkQuads = qs => {
  const pos = new Float32Array(qs.length * 12), uv = new Float32Array(qs.length * 8), idx = [];
  qs.forEach((q, k) => { for (let i = 0; i < 4; i++) pos.set(q[i], k * 12 + i * 3); uv.set([0, 0, 1, 0, 1, 1, 0, 1], k * 8); const o = k * 4; idx.push(o, o + 1, o + 2, o, o + 2, o + 3); });
  const g = makeGeo({ pos, uv, idx: new Uint16Array(idx) }); g.computeVertexNormals(); return g;
};
const mkMat = (color, op, add) => new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, ...(op != null && { transparent: true, opacity: op, depthWrite: false }), ...(add && { blending: THREE.AdditiveBlending }) });
const mkFxMat = (frag, uniforms, poly) => new THREE.ShaderMaterial({
  uniforms, vertexShader: RM.fxVert, fragmentShader: frag,
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  ...(poly && { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
});

export function createRacingManager({ scene, st, env, streamer, heightAt, surfaceAt, ensureFleet, setMode, teleport, assetUrl, onToast }) {
  const sAt = (x, z) => (surfaceAt || heightAt)(x, z, Infinity), edgeY = (x, z, cx, cz) => { const y = sAt(x, z), cy = sAt(cx, cz); return y < cy - 1.5 ? cy : y; }, RC = getSh().ui.rc, C = RC.c, RI = RC.id;
  let circuits, fxMap = {}, modalOpen = false, recTod = true, act = null, aCtx, lastCm = -1, raceSeq = 0, mine = null, timers = [];
  let root, carFx, nitG, propM, ribM, trmM, chvM, podM, tM, hlMesh, pylIM, brkIM, smkIM, ribMesh, trmMesh, chvMesh;
  let arches = [], geos = [], mats = [], pods = [], brkPts = [], smk = new Float32Array(56), smkI = 0, smkT = 0;
  const uN = { value: 0 }, uGlow = { value: 0 }, uBrk = { value: 0 }, _m4 = new THREE.Matrix4();
  const sched = (fn, ms) => { const id = setTimeout(() => { timers = timers.filter(x => x !== id); fn(); }, ms); timers.push(id); };
  const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };

  const modalEl = mkEl('div', { id: RI[0], innerHTML: RM.modalHtml }, D.body), hudEl = mkEl('div', { id: RI[1], innerHTML: RM.hudHtml }, D.body), finEl = mkEl('div', { id: RI[2] }, D.body);
  const [listEl, fxEl, nkEl, tmEl, cnEl, cdEl, arrEl, dltEl, drfEl, daEl, dsEl, banEl, posEl] = RM.elIds.split(',').map($);
  const raceMenu = $('rc-act');
  const showGhost = ghostSwitch($('rc-options'));
  let ghost, recording, best, stopReview;
  let race = null, leaving = null, broke = null; // 상금 레이스 한 판(cup.js), 끝난 뒤 치우는 중인 판, 고치지 못한 내 차
  const dropRace = now => { if (!race) return; const r = race; race = null; r.end(now); if (!now) leaving = r; };
  let meet = null; const G = () => globalThis.__game; // 같은 서버 사람들과 모이는 곳(meet.js)
  const pose = {};
  function clearReplay() {
    stopReview?.();
    stopReview = recording = best = ghost = null;
    finEl.querySelector('.rc-review')?.remove();
  }

  // One translucent shell in the race prop group. It has no collision, lights or physics.
  function makeGhost(spec) {
    const w = (spec?.width || 1.85)/2, h = spec?.height || 1.4, l = (spec?.length || 4.7)/2;
    const ring = (z,width,low,high) => [
      [-width,low,z],[width,low,z],[width*.9,high,z],[-width*.9,high,z],
    ];
    const rings = [ring(-l,.8*w,.19,.38*h),ring(-.5*l,w,.14,.53*h),
      ring(-.12*l,w,.14,.95*h),ring(.36*l,w,.14,h),ring(.72*l,w,.14,.65*h),ring(l,.88*w,.22,.56*h)];
    const faces = [rings[0],rings.at(-1)];
    for (let i=1; i<rings.length; i++) for (let j=0; j<4; j++) {
      const a = rings[i-1], b = rings[i], k = (j+1)%4;
      faces.push([a[j],a[k],b[k],b[j]]);
    }
    for (const side of [-1,1]) for (const z of [-.65*l,.65*l]) {
      const rim = a => [side*w*1.02,.33+.33*Mco(a),z+.33*Ms(a)];
      for (let i=0; i<10; i++) faces.push([rim(i*PI/5),rim((i+1)*PI/5),[side*w*1.02,.33,z],[side*w*1.02,.33,z]]);
    }
    const geom = mkQuads(faces), mat = mkMat(0x56dfff,.32);
    geos.push(geom); mats.push(mat);
    ghost = new THREE.Mesh(geom,mat);
    ghost.name = 'personal-best-ghost';
    ghost.visible = false;
    root.add(ghost);
  }
  function moveGhost(ms,car) {
    if (!ghost) return;
    ghost.visible = showGhost.checked && ms < best.duration;
    if (!ghost.visible) return;
    poseAt(best,ms,pose);
    ghost.position.set(pose.x,pose.y,pose.z);
    ghost.rotation.set(pose.pitch,pose.yaw,pose.roll,'YXZ');
    ghost.material.opacity = Mn(.34,.07 + .05*ghost.position.distanceTo(car.pos));
  }
  const closeMenu = e => { if (!raceMenu.contains(e.target)) raceMenu.open = false; };
  raceMenu.ontoggle = () => {
    if (raceMenu.open) D.addEventListener('click', closeMenu);
    else D.removeEventListener('click', closeMenu);
  };
  $(RI[3]).onclick = () => toggleModal(false); $(RI[4]).onchange = e => { recTod = !!e.target.checked; };
  $(RI[5]).onclick = () => again(); $(RI[6]).onclick = () => stopRace();

  const REC = { 440: 'race_beep', 880: 'race_go', 660: 'race_cp' }; // 녹음(public/sfx): 카운트다운, 출발, 체크포인트(990 Hz 둘째 음은 녹음에 들어 있음)
  const beep = (f, d = .12, type = RI[16], v = .08) => {
    if (f === 990 && globalThis.__koopSfx?.cue?.('race_cp', 0, undefined, undefined, { own: true })) return;
    if (REC[f] && globalThis.__koopSfx?.cue?.(REC[f], .5, undefined, undefined, { own: true })) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      (aCtx ||= globalThis.__koopAC ||= new AC()).resume?.().catch?.(() => {});
      const o = aCtx.createOscillator(), g = aCtx.createGain(), t = aCtx.currentTime;
      o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
      o.connect(g); g.connect(aCtx.destination); o.start(t); o.stop(t + d + .01);
    } catch {}
  };
  const vis = (e, v) => { if (e) e.style.display = v || 'none'; }, op = (e, v) => { if (e) e.style.opacity = v; };
  const mkIM = (g, m, n, ex) => { const im = Object.assign(new THREE.InstancedMesh(g, m, n), { frustumCulled: false, ...ex }); root.add(im); return im; };
  const banner = (tx, sm = false, sec = 1.2) => { banEl.textContent = tx; banEl.className = sm ? 'sm' : ''; op(banEl, '1'); if (act) act.bt = sec; };
  const getCircuits = async () => circuits || (({ fx: fxMap = {}, circuits = [] } = await fetch(assetUrl('data/racing-circuits.json')).then(r => { if (!r.ok) throw Error(r.status); return r.json(); })), await fetch(assetUrl('data/racing-maps.json')).then(r => r.json()).then(m => circuits.forEach(c => { c.way = m[c.id]; })).catch(() => {}), circuits);

  const findMeet = async () => (meet ||= await G()?.online?._live?.()?.meet?.().catch(() => null) || null);

  const linked = () => (G()?.online?.status?.().state || 'offline') !== 'offline';
  async function toggleModal(force) {
    modalOpen = force != null ? !!force : !modalOpen;
    if (modalOpen) {
      await findMeet(); await meet?.load(); await getCircuits(); const pbs = ldPB(); listEl.innerHTML = '';
      if (!modalOpen) return false;
      racePicker(modalEl, listEl, circuits, RM.tods, pbs, fmtT, (id, entry) => {
        toggleModal(false);
        void startRace(id, { entry });
      }, cup, { get online() { if (!meet) void findMeet(); return linked(); }, open: () => meet?.open() || [],
        async host(id, group, car) {
          if (!linked()) return void G()?.online?.join?.();
          for (let i = 0; i < 40 && modalOpen && !(await findMeet())?.online; i++) await new Promise(r => setTimeout(r, 250)); // 막 붙는 중이면 이어질 때까지 기다린다
          await meet?.load(); if (modalOpen && meet?.host(id, group, car)) void toggleModal(false);
        },
        join(id) { if (meet?.join(id)) void toggleModal(false); } });
      D.pointerLockElement && D.exitPointerLock?.();
    }
    vis(modalEl, modalOpen && 'flex'); return modalOpen;
  }

  function clearProps() {
    root && scene.remove(root); carFx?.parent?.remove(carFx);
    [pylIM, brkIM, smkIM, ...geos, ...mats].forEach(x => x?.dispose?.());
    geos = []; mats = []; pods = []; brkPts = []; arches = []; smk.fill(0); smkI = smkT = 0;
    root = carFx = pylIM = brkIM = smkIM = propM = ribM = trmM = chvM = podM = tM = hlMesh = ribMesh = trmMesh = chvMesh = nitG = null;
  }

  const placeArch = (m, wp, sx) => { const rx = Mco(wp.yaw) * 8.1 * sx, rz = -Ms(wp.yaw) * 8.1 * sx, yC = sAt(wp.x, wp.z); m.position.set(wp.x, Mn(yC, Mx(yC - .35, Mn(sAt(wp.x - rx, wp.z - rz), sAt(wp.x + rx, wp.z + rz)))), wp.z); };
  const setPods = (lit, grn = false) => podM && pods.forEach((p, i) => { p.material = podM[grn ? 2 : i < lit ? 1 : 0]; });

  function updateGates() {
    if (!act || !pylIM) return;
    arches.forEach(a => placeArch(...a));
    const cps = act.circuit.checkpoints, idx = act.cpIdx; let n = 0;
    for (let s = 0; s < 2; s++) {
      const wp = cps[idx + s]; if (!wp || idx + s <= 0) continue;
      const [, , rx, rz] = basis(wp.yaw), hw = wp.w * .5 + .78;
      for (const sd of [-1, 1]) { const px = wp.x + rx * hw * sd, pz = wp.z + rz * hw * sd; pylIM.setMatrixAt(n++, _m4.makeRotationY(wp.yaw).setPosition(px, edgeY(px, pz, wp.x, wp.z), pz)); }
    }
    pylIM.count = n; pylIM.visible = n > 0; pylIM.instanceMatrix.needsUpdate = true;
    if (brkIM && brkPts.length) { brkPts.forEach(([x, z, cx, cz, y], i) => brkIM.setMatrixAt(i, _m4.makeRotationY(y).setPosition(x, edgeY(x, z, cx, cz), z))); brkIM.instanceMatrix.needsUpdate = true; }
    const cur = cps[idx]; ribMesh.visible = trmMesh.visible = chvMesh.visible = !!cur; if (!cur) return;
    const cy = sAt(cur.x, cur.z), fin = idx === cps.length - 1, gy = cy + (fin ? 5.15 : 3.68), gw = cur.w + 1.2;
    for (const m of [ribMesh, trmMesh]) { m.position.set(cur.x, gy, cur.z); m.rotation.set(0, cur.yaw, 0); m.scale.set(gw, 1, 1); }
    ribM.color.setHex(C[fin ? 0 : 1]); trmM.color.setHex(C[fin ? 2 : 3]);
    const [fx, fz] = basis(cur.yaw);
    chvMesh.position.set(cur.x, cy + .24, cur.z); chvMesh.rotation.order = 'YXZ';
    chvMesh.rotation.set(Mat(sAt(cur.x + fx * 6, cur.z + fz * 6) - sAt(cur.x - fx * 6, cur.z - fz * 6), 12), cur.yaw, 0);
    chvM.color.setHex(C[fin ? 4 : 5]);
  }

  async function spawnProps(circuit, fl, seq) {
    clearProps(); const cps = circuit.checkpoints;
    for (let i = 1; i < cps.length; i++) {
      const p = cps[i - 1], w = cps[i], dy = Mat(Ms(w.yaw - p.yaw), Mco(w.yaw - p.yaw)); if (Ma(dy) <= .35) continue;
      const sd = dy > 0 ? 1 : -1, [fx, fz, rx, rz] = basis(w.yaw), hw = w.w * .5 + 1.05;
      for (const bk of [8, 20]) brkPts.push([w.x - fx * bk + rx * hw * sd, w.z - fz * bk + rz * hw * sd, w.x - fx * bk, w.z - fz * bk, w.yaw - sd * .14]);
    }
    const [aM, pM, bM] = await Promise.all(RC.mods.map((n, i) => i < 2 || brkPts.length ? loadGlbGeometries(assetUrl(`models/race-${n}.glb`)) : null));
    const pickG = m => { const v = m ? Object.values(m) : []; v.slice(1).forEach(g => g.dispose()); return v[0]; };
    const archG = pickG(aM), pylG = pickG(pM), brkG = pickG(bM);
    if (seq !== raceSeq) { [archG, pylG, brkG].forEach(g => g?.dispose?.()); return false; }
    propM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .36, metalness: .46, envMapIntensity: .9 });
    const gl = getSh().misc.gl;
    propM.onBeforeCompile = sh => { sh.uniforms.uN = uN; sh.fragmentShader = sh.fragmentShader.replace(gl[12], gl[13]).replace(gl[14], RM.propFrag); };
    root = Object.assign(new THREE.Group(), { name: RI[10] });
    const podG = new THREE.PlaneGeometry(.56, .34); podM = RM.podCols.map(c => new THREE.MeshBasicMaterial({ color: c }));
    for (const [wp, wp0] of [[cps[0], 1], [cps.at(-1), 0]]) {
      const m = new THREE.Mesh(archG, propM), sx = Mx(.95, Mn(1.24, (wp.w + 2) / 16.4));
      placeArch(m, wp, sx); m.rotation.set(0, wp.yaw, 0); m.scale.set(sx, 1, 1); root.add(m); arches.push([m, wp, sx]);
      if (wp0) for (let i = 0; i < 5; i++) { const pm = new THREE.Mesh(podG, podM[0]); pm.position.set((i - 2) * 1.18, 5.25, .56); m.add(pm); pods.push(pm); }
    }
    pylIM = mkIM(pylG, propM, 4);
    if (brkG && brkPts.length) { brkIM = mkIM(brkG, propM, brkPts.length); geos.push(brkG); }
    const smkG = new THREE.SphereGeometry(.42, 6, 4), smkM = mkMat(C[6], .34);
    smkIM = mkIM(smkG, smkM, 8, { count: 0, visible: false });
    const ribG = new THREE.PlaneGeometry(1, 1.26), trmG = mkQuads(RM.trimQ), cq = [];
    for (const z of RM.chevZ) for (const s of [-1, 1]) cq.push([[s * 3.1, 0, z + 1.1], [s * 1.95, 0, z + 1.1], [0, 0, z - (s < 0 ? .65 : 2.1)], [0, 0, z - (s < 0 ? 2.1 : .65)]]);
    const chvG = mkQuads(cq);
    ribM = mkMat(C[1], .36); trmM = mkMat(C[3], .92); chvM = mkMat(C[5], .78);
    root.add(ribMesh = new THREE.Mesh(ribG, ribM), trmMesh = new THREE.Mesh(trmG, trmM), chvMesh = new THREE.Mesh(chvG, chvM));
    geos.push(archG, pylG, podG, smkG, ribG, trmG, chvG); mats.push(propM, smkM, ribM, trmM, chvM, ...podM); scene.add(root);
    if (fl) {
      const sp = fl.currentSpec || { length: 4.7, width: 1.85, height: 1.4 }, fx = fxMap[fl.currentId], tq = [], hq = [], bq = [];
      const str = (a, [x0, y0, z0, x1, y1, z1, h], hs = 1, xs = 1) => {
        const hh = h * hs, mx = (x0 + x1) * .5, dx = (x1 - x0) * .5 * xs;
        a.push([[mx - dx, y0 - hh, z0], [mx + dx, y1 - hh, z1], [mx + dx, y1 + hh, z1], [mx - dx, y0 + hh, z0]]);
      };
      const cone = (r, l, s) => new THREE.CylinderGeometry(0, r, l, s, 1, true).translate(0, l / 2, 0).rotateX(PI / 2);
      let nz, exZ;
      if (fx) {
        fx.t.forEach(s => str(tq, s));
        fx.g.forEach(s => str(hq, s, 3.2, 1.14));
        const [w0, w1, z0, z1] = fx.b, bw0 = w0 * 2.35, bw1 = w1 * 3.1, bz0 = z0 - .55, bz1 = z1 + 2.8;
        bq.push([[-bw0, .055, bz0], [bw0, .055, bz0], [bw1, .09, bz1], [-bw1, .09, bz1]]);
        exZ = fx.z; nz = fx.n;
      } else {
        const z = sp.length * .5 + .04, hw = sp.width * .42, y = sp.height * .54;
        for (const s of [-1, 1]) { str(tq, [s * hw * .35, y, z, s * hw, y, z - .03, .026]); str(hq, [s * hw * .32, y, z + .02, s * hw * 1.02, y, z - .01, .048], 3.2, 1.14); }
        const bw0 = sp.width * 1.15, bw1 = sp.width * 1.85, bz0 = sp.length * .42, bz1 = z + 4.2;
        bq.push([[-bw0, .055, bz0], [bw0, .055, bz0], [bw1, .09, bz1], [-bw1, .09, bz1]]);
        exZ = z + .01; nz = [[-sp.width * .25, .26, 1], [sp.width * .25, .26, 1]];
      }
      const fz0 = -sp.length * .45, fz1 = fz0 - 19;
      const tG = mkQuads(tq), hG = mkQuads(hq), bG = mkQuads(bq), hlG = mkQuads([[[-3.2, .14, fz0], [3.2, .14, fz0], [10.5, .42, fz1], [-10.5, .42, fz1]]]);
      const cO = cone(.145, 1.55, 10), cI = cone(.082, .92, 8);
      tM = mkMat(C[7]);
      const haloM = mkFxMat(RM.tailHaloFrag, { uGlow, uBrk }), bounceM = mkFxMat(RM.tailBounceFrag, { uGlow, uBrk }, 1), headM = mkFxMat(RM.headBeamFrag, { uN }, 1);
      const nO = mkMat(C[9], .8, 1), nI = mkMat(C[10], .95, 1);
      const bMesh = Object.assign(new THREE.Mesh(bG, bounceM), { renderOrder: 3 });
      hlMesh = Object.assign(new THREE.Mesh(hlG, headM), { renderOrder: 3, visible: false });
      carFx = Object.assign(new THREE.Group(), { name: RI[11] });
      carFx.add(new THREE.Mesh(tG, tM), new THREE.Mesh(hG, haloM), bMesh, hlMesh);
      nitG = Object.assign(new THREE.Group(), { visible: false }); nitG.position.set(0, 0, exZ);
      for (const [nx, ny, ns] of nz) for (const [g, m] of [[cO, nO], [cI, nI]]) { const cm = new THREE.Mesh(g, m); cm.position.set(nx, ny, 0); cm.scale.setScalar(ns); nitG.add(cm); }
      carFx.add(nitG); fl.root.add(carFx); geos.push(tG, hG, bG, hlG, cO, cI); mats.push(tM, haloM, bounceM, headM, nO, nI);
    }
    return true;
  }

  /** R: 기록 연습은 처음부터, 상금 레이스는 코스 위의 가까운 자리로 돌아온다 (참가비를 두 번 내지 않게) */
  function again() {
    if (!act) return;
    if (!race) return void startRace(act.circuit.id);
    raceMenu.open = false; if (act.phase !== RI[22]) return;
    act.low = Mn(act.low ?? 100, st.car.hp ?? 100); st.car.hp = 100; // 옮겨 온 차를 고쳐 주는 일(fleet-damage.js)이 끼지 않게. update가 바로 되돌린다
    const c = st.car, b = race.back(c.pos, act.cpIdx); Object.assign(c, { speed: 0, steer: 0, drift: 0, kickX: 0, kickZ: 0, spin: 0, vy: 0, yaw: b.yaw });
    c.pos.set(b.x, sAt(b.x, b.z) + .02, b.z); act.px = b.x; act.pz = b.z; race.me.hint = 0;
  }

  async function startRace(id = RI[12], opts = {}) {
    if (act) stopRace(true);
    dropRace(true); leaving?.end(true); leaving = null;
    raceMenu.open = false;
    const seq = ++raceSeq; clearTimers();
    await getCircuits(); if (seq !== raceSeq) return null;
    const circuit = circuits.find(c => c.id === id) || circuits[0]; if (!circuit) return null;
    vis(finEl); vis(modalEl); modalOpen = false;
    const tod = opts.tod ?? (recTod ? circuit.recTod : null); if (tod != null) env?.applyTod?.(tod);
    const entry = opts.meet ? opts.entry : opts.entry ? cup.entry(opts.entry === 'lent' ? circuit.vehicle || RI[13] : opts.entry, opts.entry === 'lent') : null, no = opts.entry && !entry.free ? cup.why(entry, circuit.id) : '';
    if (no) { onToast?.(no, true); return null; }
    const fl = await ensureFleet(), veh = entry?.car || circuit.vehicle || RI[13]; if (seq !== raceSeq) return null;
    // 경기 차는 빌린 것: 끝나면 타고 온 차를 연료와 흠집 그대로 돌려준다
    if (fl.currentId !== veh || entry?.lent) { mine ||= { fl, veh: fl.remember?.() }; fl.selectVehicle(veh, true); }
    else if (entry) mine ||= { fl, veh: fl.remember?.() };
    const hp0 = st.car.hp ?? 100;
    await teleport(circuit.grid.x, circuit.grid.z); await streamer.ensureInitial(circuit.grid.x, circuit.grid.z);
    if (seq !== raceSeq) return null;
    // The gates come first: until they are here the car must not be locked. Without them there is no countdown to unlock it.
    const ready = await spawnProps(circuit, fl, seq).catch(e => {
      console.warn('[race]', e);
      onToast?.('지도를 불러오지 못했습니다. 연결을 확인하고 다시 시도해 주세요.');
    });
    if (!ready) return null;
    let cupRace = null;
    if (entry) {
      cupRace = await openCup({ THREE, scene, circuit, e: entry, specs: fl.specs, fleet: fl, meet: opts.meet }).catch(e => { console.warn('[race]', e); onToast?.('지도를 불러오지 못했습니다. 연결을 확인하고 다시 시도해 주세요.'); });
      if (seq !== raceSeq) { cupRace?.end(true); return null; }
      if (!cupRace || !await cupRace.pay()) { cupRace?.end(true); if (cupRace) onToast?.('참가비가 모자라요', true); stopRace(); clearProps(); return null; }
      if (seq !== raceSeq) { cupRace.end(true); return null; }
    }
    race = cupRace; const grid = race ? { ...circuit.grid, ...race.start } : circuit.grid;
    const c = st.car; Object.assign(c, { id: veh, vy: 0, speed: 0, steer: 0, pitch: 0, roll: 0, drift: 0, yaw: grid.yaw, nitro: 1, boosting: false, raceMode: true, raceLock: !opts.skipCountdown, floor: race ? FLOOR : 0 });
    c.pos.set(grid.x, sAt(grid.x, grid.z) + .02, grid.z);
    setMode('drive'); st.pos.copy(c.pos); Object.assign(st, { yaw: c.yaw + PI, camYaw: c.yaw, camPitch: .2, camDist: 10.8, lastMouse: 0 });
    fl.root.position.copy(c.pos); fl.root.rotation.set(0, c.yaw, 0);
    best = race ? null : loadReplay(circuit,ldPB()[circuit.id]);
    showGhost.parentElement.hidden = !best;
    if (best) makeGhost(fl.currentSpec);
    recording = recorder();
    recording.sample(0,c);
    act = { circuit, phase: opts.skipCountdown ? RI[22] : RI[14], cd: opts.skipCountdown ? 0 : 3, lcd: 4, elapsed: 0, lcp: 0, cpIdx: 1, pk: 0, dp: 0, px: c.pos.x, pz: c.pos.z, ps: 0, bt: 0, dt: 0, gf: opts.skipCountdown ? 1.5 : 0, hp0, wait: !!race };
    lastCm = streamer.committedCount; updateGates(); setPods(opts.skipCountdown ? 5 : 2, !!opts.skipCountdown);
    nkEl.textContent = circuit.nameKo; tmEl.textContent = '00:00.0'; cnEl.textContent = `1/${circuit.checkpoints.length - 1}`;
    vis(drfEl); op(dltEl, '0'); op(fxEl, '0'); vis(fxEl); fxEl.className = ''; vis(hudEl, 'block');
    RC.hids.forEach(i => vis($(i), i === RI[21] ? 'block' : null)); vis($('keys')); op($(RI[20]), '0');
    opts.skipCountdown ? banner(RI[17], 0, 1) : race ? banner(fill('출발 준비'), true, 9) : (banner('3', 0, .95), beep(440, .13));
    posEl.hidden = !race; if (race) { act.place = race.total; posEl.textContent = `${race.total}/${race.total}`; if (opts.skipCountdown) race.go(); }
    $(RI[5]).firstElementChild.textContent = fill(race ? '코스로 돌아오기' : '재시작');
    return { id: circuit.id, lengthM: circuit.lengthM, checkpoints: circuit.checkpoints.length };
  }

  function finishRace() {
    if (!act) return;
    G()?.life?.act?.('fun');
    if (race?.meet) { // 거의 같은 때 들어온 사람의 기록이 닿기를 잠깐 기다렸다가 등수를 정한다
      const time = act.elapsed; race.meet.finish(time); act.phase = RI[23]; st.car.raceLock = true; act.settle = () => { act.settle = null; void finishCup(race.place(time)); };
      banner(fill('결승선 통과'), true, 1.6); return void sched(() => act?.settle?.(), 1700);
    }
    if (race) return void finishCup(1 + race.field.cars.filter(x => x.time != null && x.time <= act.elapsed).length);
    act.phase = RI[23]; st.car.raceLock = true; globalThis.__koopOwn?.count('race');
    const c = act.circuit, tot = act.elapsed, pbs = ldPB(), prev = Number.isFinite(pbs[c.id]) && pbs[c.id] > 0 ? pbs[c.id] : null;
    const time = +tot.toFixed(3), isNew = prev == null || time < prev;
    const run = recording.finish();
    if (ghost) ghost.visible = false;
    let saved;
    if (isNew || (!best && time === prev)) {
      pbs[c.id] = time;
      saved = svJ(PB_KEY, pbs) && saveReplay(c,run);
    }
    if (!globalThis.__koopSfx?.cue?.('race_fanfare', .55, undefined, undefined, { own: true })) RM.fanfare.forEach((f, i) => sched(() => beep(f, i === 3 ? .28 : .12), i * 110));
    const delta = prev != null ? fmt(RC.pbT, { c: RI[tot <= prev ? 24 : 25], s: tot <= prev ? '-' : '+', d: Ma(tot - prev).toFixed(3) }) : `<span>Par ${fmtT(c.parSec || 55)}</span>`;
    const nx = circuits[(circuits.findIndex(x => x.id === c.id) + 1) % circuits.length];
    finEl.innerHTML = fmt(RM.finTpl, { nameKo: c.nameKo, nameEn: c.nameEn, rec: isNew ? RM.newPb : '', time: fmtT(tot), delta, top: Mr(act.pk), drift: Mr(act.dp), nextKo: nx.nameKo });
    stopReview = review(finEl.querySelector('.rc-card'),run,best,saved,fmtT);
    raceMenu.open = false;
    vis(hudEl); vis(finEl, 'flex'); D.pointerLockElement && D.exitPointerLock?.();
    $(RI[7]).onclick = () => void startRace(c.id); $(RI[8]).onclick = () => void startRace(nx.id); $(RI[9]).onclick = () => stopRace();
  }

  /** 상금 레이스의 끝: 돈을 정하고 순위표를 보인다. place 0은 완주하지 못함 */
  async function finishCup(place) {
    const seq = raceSeq, c = act.circuit, r = race, tot = act.elapsed, a = act, lost = Mx(0, a.hp0 - (st.car.hp ?? 100)); act.phase = RI[23]; st.car.raceLock = true; if (!place) r.meet?.quit();
    if (place) globalThis.__koopOwn?.count('race');
    if (place && place < 4 && !globalThis.__koopSfx?.cue?.('race_fanfare', .55, undefined, undefined, { own: true })) RM.fanfare.forEach((f, i) => sched(() => beep(f, i === 3 ? .28 : .12), i * 110));
    const o = await r.finish(place, tot, lost).catch(e => { console.warn('[race]', e); return null; });
    if (!o || seq !== raceSeq) return;
    a.board = r.meet && (() => finEl.querySelector('.rc-order')?.replaceChildren(...ranks(r.rows(place, tot), fmtT)));
    if (o.fixed) st.car.hp = a.hp0; else broke = r.e.car;
    finEl.innerHTML = fmt(RM.finTpl, { nameKo: c.nameKo, nameEn: c.nameEn, rec: '', time: place ? fmtT(tot) : fill('완주 못 함'), delta: '', top: Mr(a.pk), drift: Mr(a.dp), nextKo: '' });
    finEl.querySelector('.rc-hdr h2 span').textContent = place ? fill('{a}등', { a: place }) : fill('차가 멈춰 완주하지 못했어요');
    finEl.querySelector('.rc-stat').after(sheet(o, fmtT));
    raceMenu.open = false; vis(hudEl); vis(finEl, 'flex'); D.pointerLockElement && D.exitPointerLock?.();
    const re = $(RI[7]), nx = $(RI[8]), why = cup.why(r.e, c.id); re.firstElementChild.textContent = fill(r.meet ? '다시 모으기' : '다시 나가기'); re.lastElementChild.remove(); re.hidden = !!why && !r.meet;
    nx.textContent = fill('다른 코스 고르기'); re.onclick = () => { if (r.meet) { stopRace(); r.meet.again(); return; } finishOff(); void startRace(c.id, { entry: r.e.lent ? 'lent' : r.e.car }); };
    nx.onclick = () => { stopRace(true); finishOff(); void toggleModal(true); }; $(RI[9]).onclick = () => stopRace();
  }
  /** 수리비를 낸 내 차, 타고 온 차를 돌려준다. 돈이 모자라 못 고친 차는 상한 그대로 남는다 */
  function finishOff() { if (!mine) return; if (!broke && mine.veh) mine.fl.recall(mine.veh); mine = broke = null; }

  function stopRace(silent = false) {
    raceMenu.open = false; act?.settle?.(); // 결승선을 넘고 바로 나가도 상금은 정한다
    race?.meet?.quit();
    // 달리다 그만두면 참가비는 돌려받지 못하고, 그때까지 상한 것은 물어낸다
    if (race && act?.phase === RI[22]) {
      const r = race, lost = Mx(0, act.hp0 - (st.car.hp ?? 100)), bill = repair(r.e, 100 - lost);
      if (bill) { if (cup.cash() < bill) broke = r.e.car; r.finish(0, act.elapsed, lost).then(o => { if (o.fixed) onToast?.(fill('차 수리비 {a} 냈어요', { a: cup.won(bill) }), true); }, () => {}); }
    }
    dropRace(silent);
    raceSeq++; clearTimers(); clearReplay();
    const was = !!act; act = null; modalOpen = false;
    [modalEl, finEl, hudEl, fxEl].forEach(e => vis(e));
    op(dltEl, '0'); op(fxEl, '0'); fxEl.className = '';
    [...RC.sids, 'keys'].forEach(i => { const e = $(i); if (e) e.style.display = ''; });
    if (st.mode !== 'walk') vis($(RI[21]), 'block');
    st.car.raceLock = st.car.raceMode = st.car.boosting = false; st.car.floor = 0; clearProps();
    if (!silent) finishOff();
    if (was && !silent) onToast?.(RM.toastEnd); return was;
  }

  function update(dt, todId) {
    if (leaving && leaving.clear(Mn(.1, dt || 0), st.pos)) leaving = null;
    if (!act) return;
    dt = Mn(.1, Mx(0, Number(dt) || 0)); if (!dt) return;
    if (streamer.committedCount !== lastCm) { lastCm = streamer.committedCount; updateGates(); }
    uN.value = RC.tod[todId] || 0;
    if (act.bt > 0 && (act.bt -= dt) <= 0) op(banEl, '0');
    if (act.dt > 0 && (act.dt -= dt) <= 0) op(dltEl, '0');
    const now = performance.now(), pl = .5 + .5 * Ms(now * .007);
    if (ribM) { ribM.opacity = .28 + pl * .24; trmM.opacity = .78 + pl * .22; chvM.opacity = .62 + pl * .3; }
    const c = st.car, cps = act.circuit.checkpoints, last = cps.length - 1, kmh = Ma(c.speed) * 3.6, drf = c.slip ?? Ma(c.drift || 0), run = act.phase === RI[22];
    if (race && act.phase !== RI[14]) {
      if (run) c.hp = act.low = Mn(act.low ?? 100, c.hp ?? 100); // 코스로 돌아올 때 상한 것이 낫지 않게
      if (act.phase === RI[23]) act.after = (act.after || 0) + dt;
      const n = race.frame(dt, act.elapsed + (act.after || 0), c.pos, c.speed);
      if (run && n !== act.place) { act.place = n; posEl.textContent = `${n}/${race.total}`; }
      if (act.board && (act.boardT = (act.boardT || 0) - dt) <= 0) { act.boardT = .5; act.board(); }
      if (run && ((c.hp ?? 100) <= FLOOR || c.wrecked)) return void finishCup(0);
    }
    if (act.phase === RI[14] && act.wait) {
      const set = race.ready(dt, c.pos), m = race.meet;
      if (m) { // 모두 출발선에 설 때까지 기다리고, 약속한 시각에 함께 출발한다
        if (set) m.ready(); const left = m.left(), [n, all] = m.waiting(), say = left < Infinity ? fill('곧 출발해요') : fill('다른 플레이어를 기다려요 {a}/{b}', { a: n, b: all });
        if (left <= 3) { act.wait = false; race.go(-left); act.cd = left; if (left > 2) { banner('3', 0, .95); beep(440, .13); act.lcd = 3; } } else if (say !== act.said) banner(act.said = say, true, 99);
      } else if (set) { act.wait = false; race.go(); banner('3', 0, .95); beep(440, .13); }
    } else if (act.phase === RI[14]) {
      race?.ready(dt, c.pos);
      const stp = Mc(act.cd = race?.meet ? race.meet.left() : act.cd - dt);
      if (stp < act.lcd && stp >= 1) { act.lcd = stp; setPods(stp === 3 ? 2 : stp === 2 ? 4 : 5); banner(String(stp), 0, .9); beep(440, .13); }
      if (act.cd <= 0) { act.phase = RI[22]; act.gf = 2; c.raceLock = false; setPods(5, true); banner(RI[17], 0, 1); beep(880, .24, RI[15], .07); }
    } else if (run) {
      act.elapsed = race?.meet ? Mx(0, -race.meet.left()) : act.elapsed + dt; if (act.gf > 0 && (act.gf -= dt) <= 0) setPods(0);
      if (kmh > act.pk) act.pk = kmh;
      const dd = Mr(drf * 105); if (dd >= 8 && kmh > 35) act.dp += dd * dt * 4.5;
      const wp = cps[act.cpIdx];
      const crossed = wp && Msq(segProj(wp.x, wp.z, act.px, act.pz, c.pos.x, c.pos.z)[3]) <= Mx(12, wp.w * .72);
      recording.sample(act.elapsed,c,crossed);
      moveGhost(act.elapsed*1000,c);
      if (crossed) {
        const p = act.cpIdx, secT = act.elapsed - act.lcp; act.lcp = act.elapsed;
        const pbs = race ? {} : ldPB(), sk = `${act.circuit.id}_s`, arr = Array.isArray(pbs[sk]) ? pbs[sk] : [], prev = arr[p - 1], d = best ? act.elapsed - best.splits[p - 1]/1000 : secT - (prev ?? (act.circuit.parSec || 55) / last);
        if (prev == null || secT < prev) { arr[p - 1] = +secT.toFixed(3); pbs[sk] = arr; if (!race) svJ(PB_KEY, pbs); }
        if (race) { const g = race.gap(); dltEl.textContent = g < Infinity ? fill('앞차까지 {a} m', { a: Mr(g) }) : fill('선두'); dltEl.className = RI[g < Infinity ? 27 : 26]; op(dltEl, '1'); act.dt = 2.4; }
        else dltEl.textContent = (best ? 'PB CP' : 'S') + `${p} ${d <= 0 ? '-' : '+'}${Ma(d).toFixed(2)}s`, dltEl.className = RI[d <= 0 ? 26 : 27], op(dltEl, '1'), act.dt = 2.4;
        if (p >= last) finishRace();
        else { act.cpIdx++; cnEl.textContent = `${act.cpIdx}/${last}`; updateGates(); beep(660, .08); sched(() => beep(990, .12), 75); }
      }
      act.px = c.pos.x; act.pz = c.pos.z;
    }
    if (smkIM) {
      if (run && drf > .14 && kmh > 45 && (smkT += dt) >= .055) {
        smkT = 0; const [fx, fz, rx, rz] = basis(c.yaw);
        for (const s of [-.82, .82]) smk.set([c.pos.x - fx * 1.45 + rx * s, c.pos.y + .24, c.pos.z - fz * 1.45 + rz * s, (Mrnd() - .5) * 1.2 - fx * 1.4, 1.1 + Mrnd() * .45, (Mrnd() - .5) * 1.2 - fz * 1.4, .42], (smkI++ & 7) * 7);
      }
      let vn = 0;
      for (let i = 0; i < 56; i += 7) {
        if ((smk[i + 6] -= dt) <= 0) continue;
        smk[i] += smk[i + 3] * dt; smk[i + 1] += smk[i + 4] * dt; smk[i + 2] += smk[i + 5] * dt;
        const u = 1 - smk[i + 6] / .42, sc = (.45 + u * 1.35) * Mn(1, (1 - u) * 3.2);
        smkIM.setMatrixAt(vn++, _m4.makeScale(sc, sc * .72, sc).setPosition(smk[i], smk[i + 1], smk[i + 2]));
      }
      smkIM.count = vn; smkIM.visible = vn > 0; if (vn) smkIM.instanceMatrix.needsUpdate = true;
    }
    if (tM) {
      const brk = c.raceLock || c.speed < -.5 || drf > .06 || act.ps - c.speed > 4 * dt;
      tM.color.setHex(C[brk ? 11 : 12]);
      uBrk.value += ((brk ? 1 : 0) - uBrk.value) * Mn(1, dt * 14);
      uGlow.value = .24 + .76 * uN.value;
      if (hlMesh) hlMesh.visible = uN.value > .05;
      act.ps = c.speed;
    }
    if (nitG && (nitG.visible = !!c.boosting)) nitG.scale.set(.95 + .1 * Ms(now * .07), .95 + .1 * Mco(now * .08), .88 + .32 * Ms(now * .06) + .14 * Mco(now * .11));
    const wp = cps[Mn(act.cpIdx, last)];
    // Keep millisecond precision in results, but avoid flickering digits on the road.
    const tenths = Mf(act.elapsed * 10);
    if (tenths !== act.tenths) {
      act.tenths = tenths;
      tmEl.textContent = fmtT(tenths / 10).slice(0, -2);
    }
    const meters = Mr(Mh(wp.x - c.pos.x, wp.z - c.pos.z));
    if (meters !== act.meters) { act.meters = meters; cdEl.textContent = `${meters} m`; }
    const ang = c.yaw - Mat(-(wp.x - c.pos.x), -(wp.z - c.pos.z));
    arrEl.style.transform = `rotate(${Mr(Mat(Ms(ang), Mco(ang)) * 57.3)}deg)`;
    const fxA = c.boosting ? Mn(1, .56 + Mx(0, kmh - 80) / 260) : Mx(0, Mn(.65, (kmh - 140) / 130));
    vis(fxEl, fxA > .01 && 'block'); op(fxEl, fxA.toFixed(2)); fxEl.className = c.boosting ? RI[28] : '';
    const dDeg = Mr(drf * 105);
    if (dDeg >= 6) act.lastDrift = act.elapsed;
    const showD = dDeg >= 6 || (act.dp > 0 && act.elapsed - act.lastDrift < 1.4);
    vis(drfEl, showD && 'flex'); if (showD) { daEl.textContent = dDeg >= 6 ? `${RI[19]} ${dDeg}°` : RI[19]; dsEl.textContent = `+${Mr(act.dp)}`; }
  }

  return {
    get active() { return !!act; }, get modalOpen() { return modalOpen; }, get state() { return act; },
    toggleModal, startRace, stopRace, update,
    handleKey: code => code === 'KeyR' && act ? (again(), true) : code === 'Escape' && (modalOpen ? (toggleModal(false), true) : act ? (stopRace(), true) : false),
    get cup() { return race; },
    dispose() { stopRace(true); dropRace(true); leaving?.end(true); [modalEl, hudEl, finEl].forEach(e => e.remove()); try { aCtx?.close?.(); } catch {} aCtx = null; },
  };
}
