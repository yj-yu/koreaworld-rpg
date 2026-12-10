// 모바일 터치 듀얼 조이스틱 + 상황별 액션 버튼 + 저사양 WebGL 자동 폴백 (T28)
import './mobile-touch.css';

const MOBILE_GPU_RE = /adreno|mali|powervr|xclipse|maleoon|apple gpu|videocore|tegra/i;
const DEAD = 0.16, D = document, { min: Mn, max: Mx, hypot: Mh } = Math;
const mk = (tag, props, ...kids) => { const e = Object.assign(D.createElement(tag), props); if (kids.length) e.append(...kids); return e; };
const cap = (el, id) => { try { el.setPointerCapture?.(id); } catch {} };

export function detectMobileGpuInfo(renderer) {
  let gpuRenderer = '';
  try {
    const gl = renderer?.getContext?.();
    if (gl) {
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      gpuRenderer = String((dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)) || '');
    }
  } catch {}
  const lowMem = typeof navigator !== 'undefined' && Number.isFinite(navigator.deviceMemory) && navigator.deviceMemory <= 4;
  return { gpuRenderer, isMobileGpu: MOBILE_GPU_RE.test(gpuRenderer), lowMem };
}

export function createMobileTouch({ renderer, sun, env, st, keys, vehicles, subway, map, quests, avatar, onToggleCar, onActionG, onToast } = {}) {
  const qs = new URLSearchParams(location.search), cq = typeof matchMedia === 'function' ? matchMedia('(pointer: coarse)') : { matches: false };
  const qT = qs.get('touch'), forceLow = qs.get('lowspec') === '1';
  let gpuCache = null, enabled = qT === '1' ? true : qT === '0' ? false : !!cq.matches;
  let lowSpecActive = false, lowSpecReason = '', disposed = false, lookDrag = null, pinchDist = 0;
  let boostHeld = false, jumpHeld = false, descendHeld = false, fpsT = 0, fpsN = 0, lowStreaks = 0, grace = 2, lastTod = 0, lastSig = '';
  const getGpu = () => (gpuCache ||= detectMobileGpuInfo(renderer));
  const L = { x: 0, y: 0, id: null }, R = { x: 0, y: 0, id: null }, pinch = new Map(), vKeys = new Set();

  const setKey = (code, on) => {
    if (!keys) return;
    if (on) { vKeys.add(code); keys.add(code); } else if (vKeys.has(code)) { vKeys.delete(code); keys.delete(code); }
  };
  const resetFloat = () => { LEl.style.left = LEl.style.top = LEl.style.bottom = ''; LEl.classList.remove('mb-float'); };
  const clearVirtualInputs = () => {
    L.x = L.y = R.x = R.y = pinchDist = 0; L.id = R.id = lookDrag = null; pinch.clear();
    boostHeld = jumpHeld = descendHeld = false;
    for (const b of [btnBoost, btnJump, btnDescend]) b.classList.remove('held');
    for (const c of vKeys) keys?.delete(c);
    vKeys.clear();
    LKnob.style.transform = RKnob.style.transform = '';
    resetFloat();
  };

  function applyLowSpecSafeguard(reason = 'mobile-touch', quiet = false) {
    if (disposed) return false;
    lowSpecActive = true; lowSpecReason = reason;
    env?.setQuality?.('low');
    if (renderer) { renderer.setPixelRatio(Mn((typeof window !== 'undefined' && window.devicePixelRatio) || 1, 1)); renderer.shadowMap.enabled = false; }
    if (sun) sun.castShadow = false;
    avatar?.setShadowCast?.(false);
    if (!quiet) onToast?.('📱 모바일 최적화 적용 (DPR ≤ 1.0, 그림자 OFF, 저화질)');
    return true;
  }

  const LKnob = mk('i'), RKnob = mk('i');
  const stickZone = mk('div', { id: 'mb-stickzone' }), lookZone = mk('div', { id: 'mb-look-zone' });
  const LEl = mk('div', { id: 'mb-stick' }, LKnob, mk('span', { id: 'mb-stick-label', textContent: '이동' }));
  const REl = mk('div', { id: 'mb-look-stick' }, RKnob, mk('span', { id: 'mb-look-label', textContent: '시점 회전' }));
  const actionsEl = mk('div', { id: 'mb-actions' }), ctxEl = mk('div', { id: 'mb-ctx' }), quickEl = mk('div', { id: 'mb-quick' });
  const lab = (b, t) => { const i = t.indexOf(' '); b.innerHTML = `<b>${t.slice(0, i)}</b><small>${t.slice(i + 1)}</small>`; b.setAttribute('aria-label', t.slice(i + 1)); };
  const mkAct = (id, t, hidden = false) => { const b = mk('button', { type: 'button', id, className: 'mb-act-btn', hidden }); lab(b, t); actionsEl.append(b); return b; };
  const [btnCar, btnFly, btnSubway, btnBoost, btnJump, btnTod, btnVehCycle, btnDescend] = [
    ['mb-btn-car', '🚗 차'], ['mb-btn-fly', '🕊️ 비행'], ['mb-btn-subway', '🚇 지하철', true],
    ['mb-btn-boost', '⚡ 달리기'], ['mb-btn-jump', '⬆️ 점프'], ['mb-btn-tod', '🌇 시간', true],
    ['mb-btn-veh-cycle', '🔄 차종', true], ['mb-btn-descend', '⬇️ 하강', true],
  ].map(a => mkAct(...a));

  // 상황별 보조 버튼(지하철, 차종, 하강, 다른 기능의 .mb-ext)은 오른쪽 세로 줄 하나에 모은다
  ctxEl.append(btnSubway, btnVehCycle, btnDescend);
  const isAirVeh = () => {
    if (st?.mode !== 'drive') return false;
    if (vehicles?.activeSpec?.isAir != null) return !!vehicles.activeSpec.isAir;
    if (vehicles?.isAircraft) return typeof vehicles.isAircraft === 'function' ? !!vehicles.isAircraft(vehicles.currentId) : !!vehicles.isAircraft;
    const k = vehicles?.currentSpec?.kind;
    return k === 'heli' || k === 'plane';
  };
  const buzz = () => { try { navigator.vibrate?.(10); } catch {} };

  for (const [id, textContent, fn] of [
    ['mb-q-map', '🗺 지도', () => map?.toggleBig?.(st)],
    ['mb-q-quest', '📋 퀘스트', () => (quests?.togglePanel || quests?.toggle)?.()],
    ['mb-q-avatar', '👕 아바타', () => (avatar?.toggleModal || avatar?.openModal)?.()],
    ['mb-q-auto', '🎯 자동 Z', () => ['keydown', 'keyup'].forEach(t => dispatchEvent(new KeyboardEvent(t, { code: 'KeyZ', key: 'z' })))],
  ]) {
    const b = mk('button', { type: 'button', id, className: 'mb-qbtn', textContent });
    b.onclick = e => { e.stopPropagation(); fn(); };
    quickEl.append(b);
  }
  const rootEl = mk('div', { id: 'mb-root' }, stickZone, lookZone, LEl, REl, actionsEl, ctxEl, quickEl);
  let adoptT = 0;
  D.body.append(rootEl);

  const onTap = (b, fn) => { b.onclick = e => { e.stopPropagation(); buzz(); fn(); }; };
  onTap(btnCar, () => { onToggleCar?.(); refreshContextLabels(); });
  onTap(btnVehCycle, () => {
    if (vehicles?.cycleKind) vehicles.cycleKind();
    else if (vehicles?.order?.length && vehicles?.selectVehicle) {
      const o = vehicles.order; vehicles.selectVehicle(o[(o.indexOf(vehicles.currentId) + 1 + o.length) % o.length], false);
    }
    const sp = vehicles?.activeSpec || vehicles?.currentSpec;
    const nd = Number.isFinite(sp?.camDist) ? sp.camDist : Number.isFinite(sp?.length) ? Mx(6.5, Mn(18, sp.length * 1.45)) : null;
    if (st?.mode === 'drive' && Number.isFinite(nd)) st.camDist = nd;
    refreshContextLabels();
  });
  onTap(btnFly, () => { onActionG?.(); refreshContextLabels(); });
  onTap(btnSubway, () => subway?.toggleModal?.());
  onTap(btnTod, () => {
    const now = performance.now();
    if (now - lastTod < 340 && st) { st.camYaw = (st.mode === 'drive' ? st.car.yaw : st.yaw) + Math.PI; st.camPitch = .25; onToast?.('🎯 시점 정렬'); }
    else env?.cycleTod?.();
    lastTod = now;
  });

  const bindHold = (btn, set, code) => {
    const end = e => { e?.stopPropagation?.(); set(false); btn.classList.remove('held'); setKey(code, false); };
    btn.onpointerdown = e => { e.stopPropagation(); e.preventDefault(); buzz(); set(true); btn.classList.add('held'); setKey(code, true); cap(btn, e.pointerId); };
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) btn.addEventListener(ev, end);
  };
  bindHold(btnBoost, v => { boostHeld = v; }, 'ShiftLeft');
  bindHold(btnJump, v => { jumpHeld = v; }, 'Space');
  bindHold(btnDescend, v => { descendHeld = v; }, 'ControlLeft');

  const syncKeys = () => {
    const { x, y } = L, m = Mh(x, y), on = m > DEAD;
    setKey('KeyW', on && y < -.28); setKey('KeyS', on && y > .28); setKey('KeyA', on && x < -.28); setKey('KeyD', on && x > .28);
    setKey('ShiftLeft', boostHeld || (st?.mode === 'walk' && m > .92));
  };
  const mkStick = (S, el, knob, maxPx, minH, onSet, onRel) => {
    const set = (nx, ny) => {
      let x = Number(nx) || 0, y = Number(ny) || 0, l = Mh(x, y);
      if (l > 1) { x /= l; y /= l; }
      S.x = x; S.y = y;
      knob.style.transform = `translate(${(x * maxPx).toFixed(1)}px, ${(y * maxPx).toFixed(1)}px)`;
      onSet(l);
    };
    const upd = e => { const r = el.getBoundingClientRect(), hw = Mx(minH, r.width / 2), hh = Mx(minH, r.height / 2); set((e.clientX - r.left - hw) / hw, (e.clientY - r.top - hh) / hh); };
    el.onpointerdown = e => { if (!enabled || S.id !== null) return; e.stopPropagation(); S.id = e.pointerId; cap(el, e.pointerId); upd(e); };
    el.onpointermove = e => { if (e.pointerId === S.id) upd(e); };
    const rel = e => { if (e.pointerId !== S.id) return; S.id = null; set(0, 0); onRel?.(); };
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(ev, rel);
    return [set, upd];
  };
  const [setLeftStick, updL] = mkStick(L, LEl, LKnob, 36, 24, syncKeys, () => { if (LEl.classList.contains('mb-float')) resetFloat(); });
  const [setRightStick] = mkStick(R, REl, RKnob, 32, 22, l => { if (l > DEAD && st) st.lastMouse = performance.now(); });
  stickZone.onpointerdown = e => {
    if (!enabled || L.id !== null) return;
    const w = LEl.offsetWidth || 118;
    LEl.style.left = Mx(8, e.clientX - w / 2) + 'px'; LEl.style.top = Mx(8, e.clientY - w / 2) + 'px'; LEl.style.bottom = 'auto';
    LEl.classList.add('mb-float'); L.id = e.pointerId; cap(LEl, e.pointerId); updL(e);
  };

  const applyLookDelta = (dx, dy) => { if (!st) return; const k = st.sens || 1; st.camYaw -= dx * .0046 * k; st.camPitch = Mn(1.45, Mx(-.6, st.camPitch + dy * .0038 * k * (st.invY ? -1 : 1))); st.lastMouse = performance.now(); };
  lookZone.onpointerdown = e => {
    if (!enabled) return;
    pinch.set(e.pointerId, [e.clientX, e.clientY]);
    if (pinch.size === 2) { const [a, b] = [...pinch.values()]; pinchDist = Mh(a[0] - b[0], a[1] - b[1]); lookDrag = null; }
    else if (pinch.size === 1) lookDrag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    cap(lookZone, e.pointerId);
  };
  lookZone.onpointermove = e => {
    if (!enabled) return;
    if (pinch.has(e.pointerId)) pinch.set(e.pointerId, [e.clientX, e.clientY]);
    if (pinch.size === 2 && st) {
      const [a, b] = [...pinch.values()], d = Mh(a[0] - b[0], a[1] - b[1]);
      if (pinchDist > 4 && d > 4) st.camDist = Mn(st.mode === 'walk' ? 40 : 120, Mx(2.5, st.camDist * (pinchDist / d)));
      pinchDist = d; return;
    }
    if (lookDrag?.id === e.pointerId) { applyLookDelta(e.clientX - lookDrag.x, e.clientY - lookDrag.y); lookDrag.x = e.clientX; lookDrag.y = e.clientY; }
  };
  const endLook = e => { pinch.delete(e.pointerId); if (pinch.size < 2) pinchDist = 0; if (lookDrag?.id === e.pointerId) lookDrag = null; };
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) lookZone.addEventListener(ev, endLook);

  const topBtn = D.getElementById('touch-btn');
  const syncClasses = () => {
    const b = D.body, land = enabled && innerWidth > innerHeight && innerHeight <= 560;
    b.classList.toggle('mb-touch', enabled); b.classList.toggle('mb-land', land); b.classList.toggle('mb-port', enabled && !land && innerHeight >= innerWidth);
    rootEl.classList.toggle('active', enabled);
    if (topBtn) { topBtn.textContent = enabled ? '📱 터치 ON' : '📱 터치'; topBtn.style.background = enabled ? 'rgba(37,99,235,.85)' : ''; }
  };

  function refreshContextLabels() {
    if (!enabled || !st) return;
    const m = st.mode, air = isAirVeh(), near = m === 'walk' && subway?.getNearestStation?.(st.pos.x, st.pos.z), cut = !!(near && near.dist < 45);
    const sig = `${m}|${+air}|${+cut}|${vehicles?.activeKind || vehicles?.currentSpec?.kind || vehicles?.currentId || ''}`;
    if (sig === lastSig) return;
    lastSig = sig;
    const dr = m === 'drive', fl = m === 'fly';
    lab(btnCar, dr ? '🚶 내리기' : '🚗 차'); btnCar.classList.toggle('accent-car', dr);
    btnVehCycle.hidden = !dr; btnSubway.hidden = !cut;
    lab(btnBoost, dr ? '🔥 부스트' : fl ? '🔥 가속' : '⚡ 달리기');
    lab(btnJump, dr ? (air ? '⬆️ 상승' : '🛑 브레이크') : fl ? '⬆️ 상승' : '⬆️ 점프');
    btnDescend.hidden = dr ? !air : !fl;
    lab(btnFly, fl ? '🚶 착지' : cut ? '🚇 역투시' : '🕊️ 비행');
    btnFly.classList.toggle('accent-fly', fl || cut);
  }

  function setEnabled(next, quiet = false) {
    enabled = !!next;
    if (!enabled) clearVirtualInputs();
    syncClasses(); lastSig = ''; refreshContextLabels();
    if (enabled && !lowSpecActive) {
      const g = getGpu();
      if (g.isMobileGpu || g.lowMem || cq.matches || qT === '1' || forceLow) applyLowSpecSafeguard(g.isMobileGpu ? 'mobile-gpu' : 'touch-device', quiet);
    }
    if (!quiet) onToast?.(enabled ? '📱 모바일 듀얼 조이스틱 활성화' : '⌨️ 데스크톱 조작 모드');
    return enabled;
  }
  const toggle = () => setEnabled(!enabled, false);
  const evaluateFpsSample = fps => {
    if (!Number.isFinite(fps) || fps <= 0 || lowSpecActive) return lowSpecActive;
    if (fps < 28) { if (++lowStreaks >= 2) applyLowSpecSafeguard('low-fps', false); } else lowStreaks = 0;
    return lowSpecActive;
  };
  function update(dt) {
    if (disposed) return;
    if ((adoptT -= dt) <= 0) { adoptT = 1; for (const b of D.querySelectorAll('body > .mb-ext')) ctxEl.append(b); }
    if (enabled && st) {
      if (Mh(R.x, R.y) > DEAD) { st.camYaw -= R.x * 2.35 * dt; st.camPitch = Mn(1.45, Mx(-.6, st.camPitch + R.y * 1.65 * dt)); st.lastMouse = performance.now(); }
      syncKeys(); refreshContextLabels();
      if (lowSpecActive && renderer?.getPixelRatio() > 1) renderer.setPixelRatio(Mn(window.devicePixelRatio || 1, 1));
    }
    if (!lowSpecActive && enabled && dt > 0 && dt < .25) {
      if (grace > 0) grace -= dt;
      else if ((fpsT += dt, fpsN++, fpsT >= 1)) { const f = fpsN / fpsT; fpsT = fpsN = 0; evaluateFpsSample(f); }
    }
  }

  const onVis = () => D.hidden && clearVirtualInputs(), onCq = () => qT == null && setEnabled(cq.matches, true), onTop = () => { toggle(); topBtn?.blur(); };
  addEventListener('resize', syncClasses); addEventListener('blur', clearVirtualInputs); D.addEventListener('visibilitychange', onVis);
  cq.addEventListener?.('change', onCq); topBtn?.addEventListener('click', onTop);
  if (forceLow) applyLowSpecSafeguard('query-lowspec', true);
  if (enabled) setEnabled(true, true); else syncClasses();

  return {
    update, setEnabled, toggle, setLeftStick, setRightStick, dragLook: applyLookDelta, clearVirtualInputs, applyLowSpecSafeguard, evaluateFpsSample, refreshContextLabels,
    dispose() {
      if (disposed) return; disposed = true; clearVirtualInputs();
      removeEventListener('resize', syncClasses); removeEventListener('blur', clearVirtualInputs); D.removeEventListener('visibilitychange', onVis);
      cq.removeEventListener?.('change', onCq); topBtn?.removeEventListener('click', onTop);
      D.body.classList.remove('mb-touch', 'mb-land', 'mb-port'); rootEl.remove();
    },
    get enabled() { return enabled; }, get lowSpecActive() { return lowSpecActive; }, get lowSpecReason() { return lowSpecReason; }, get gpuInfo() { return getGpu(); },
    get moveVector() { const m = Mh(L.x, L.y); return !enabled || m <= DEAD ? { fwd: 0, side: 0, mag: 0, x: 0, y: 0, boost: boostHeld } : { fwd: -L.y, side: L.x, mag: Mn(1, m), x: L.x, y: L.y, boost: boostHeld || m > .92 }; },
    get rightVector() { return { x: R.x, y: R.y, mag: Mh(R.x, R.y) }; },
    get elements() { return { root: rootEl, leftStick: LEl, rightStick: REl, lookZone, actions: actionsEl, buttons: { car: btnCar, fly: btnFly, subway: btnSubway, boost: btnBoost, jump: btnJump, tod: btnTod, vehCycle: btnVehCycle, descend: btnDescend } }; },
  };
}
