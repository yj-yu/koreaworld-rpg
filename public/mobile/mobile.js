// 모바일 터치 조이스틱, 회전 핸들, 페달, 상황별 버튼 및 저사양 WebGL 자동 폴백
// 공통 CSS는 src/mobile-touch.css, 지상 차량 전용 CSS는 이 모듈 옆 drive.css에 있다.

import { driveControls } from './drive.js';

const MOBILE_GPU_RE = /adreno|mali|powervr|xclipse|maleoon|apple gpu|videocore|tegra/i;
const DEAD = 0.16, D = document, { min: Mn, max: Mx, hypot: Mh } = Math;
const mk = (tag, props, ...kids) => { const e = Object.assign(D.createElement(tag), props); if (kids.length) e.append(...kids); return e; };
const cap = (el, id) => { try { el.setPointerCapture?.(id); } catch {} };

export function detectMobileGpuInfo(renderer) {
  let gpuRenderer = renderer?.gpuName || ''; // main.js asked at the start: right after Start the answer waits for every shader still being made
  if (!gpuRenderer) try {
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
  const qT = qs.get('touch'), forceLow = qs.get('lowspec') === '1' || !!globalThis.__koopLite;
  let gpuCache = null, enabled = qT === '1' ? true : qT === '0' ? false : !!cq.matches;
  let small = ''; // the pick behind the present mode
  let lowSpecActive = false, lowSpecReason = '', disposed = false, lookDrag = null, pinchDist = 0;
  let running = false, runTap = null, tap2 = null, made = null, lastMode;
  // What the player picked in the settings (ui/menu.js) counts on a phone too. Without a pick, and with Low, the phone keeps to
  // its small ranges and one pixel per point. Medium keeps the ranges with its own resolution, High has everything.
  const picked = () => { if (forceLow) return ''; try { const { q } = JSON.parse(localStorage.getItem('seoulworld.ui.v1')) || {}; return q === 'high' || q === 'med' ? q : ''; } catch { return ''; } };
  let boostHeld = false, jumpHeld = false, descendHeld = false, fpsT = 0, fpsN = 0, lowStreaks = 0, grace = 2, lastAir, lastCut, lastKind, movement;
  const getGpu = () => (gpuCache ||= detectMobileGpuInfo(renderer));
  const L = { x: 0, y: 0, mag: 0, id: null }, pinch = new Map(), vKeys = new Set(), held = new Map();

  const setKey = (code, on) => {
    if (!keys) return;
    if (on) { vKeys.add(code); keys.add(code); } else if (vKeys.has(code)) { vKeys.delete(code); keys.delete(code); }
  };
  const resetFloat = () => { LEl.style.left = LEl.style.top = LEl.style.bottom = ''; LEl.classList.remove('mb-float'); };
  const clearVirtualInputs = () => {
    drive.clear();
    runTap = tap2 = null;
    if (running) setRun(false);
    L.x = L.y = L.mag = pinchDist = 0; L.id = lookDrag = null; pinch.clear();
    boostHeld = jumpHeld = descendHeld = false;
    for (const [btn, fingers] of held) { fingers.clear(); btn.classList.remove('held'); }
    for (const c of vKeys) keys?.delete(c);
    vKeys.clear();
    LKnob.style.transform = '';
    resetFloat();
  };

  function syncMobileQuality(q, reason) {
    small = q === 'high' || q === 'med' ? q : '';
    lowSpecActive = small !== 'high'; lowSpecReason = lowSpecActive ? reason : '';
    if (small !== 'med') avatar?.setShadowCast?.(!lowSpecActive);
  }
  function applyLowSpecSafeguard(reason = 'mobile-touch', quiet = false) {
    if (disposed) return false;
    const q = picked();
    syncMobileQuality(q, reason);
    if (q) { if (env && env.quality !== q) env.setQuality?.(q); return lowSpecActive; }
    const lite = globalThis.__koopLite;
    if (env?.quality !== 'low') env?.setQuality?.('low');
    if (renderer) {
      const cap = Mn((typeof window !== 'undefined' && window.devicePixelRatio) || 1, lite?.cap?.() || 1);
      // Keep any reduction the frame guard made before the touch controls were enabled.
      const ratio = renderer.getPixelRatio();
      if (ratio > cap || (!lite && ratio < cap)) renderer.setPixelRatio(cap);
      renderer.shadowMap.enabled = false;
    }
    if (sun) sun.castShadow = false;
    if (!quiet) onToast?.('📱 모바일 최적화 적용 (DPR ≤ 1.0, 그림자 OFF, 저화질)');
    return true;
  }

  const LKnob = mk('i');
  const stickZone = mk('div', { id: 'mb-stickzone' }), lookZone = mk('div', { id: 'mb-look-zone' });
  const LEl = mk('div', { id: 'mb-stick' }, LKnob);
  const actionsEl = mk('div', { id: 'mb-actions' }), ctxEl = mk('div', { id: 'mb-ctx' });
  const lab = (b, t) => { const i = t.indexOf(' '); b.innerHTML = `<b>${t.slice(0, i)}</b><small>${t.slice(i + 1)}</small>`; b.setAttribute('aria-label', t.slice(i + 1)); };
  const mkAct = (id, t, hidden = false) => { const b = mk('button', { type: 'button', id, className: 'mb-act-btn', hidden }); lab(b, t); actionsEl.append(b); return b; };
  const [btnCar, btnFly, btnSubway, btnBoost, btnJump, btnVehCycle, btnDescend] = [
    ['mb-btn-car', '🚗 차'], ['mb-btn-fly', '🦾 변신'], ['mb-btn-subway', '🚇 지하철', true],
    ['mb-btn-boost', '⚡ 달리기'], ['mb-btn-jump', '⬆️ 점프'],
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
  const buzz = (ms = 10) => { try { navigator.vibrate?.(ms); } catch {} };

  // 자동 비행, 자동 운전(Z). 지도, 퀘스트, 아바타는 메뉴(☰)와 미니맵이 맡는다
  const btnAuto = mkAct('mb-btn-auto', '🎯 자동 비행');
  btnAuto.onclick = e => { e.stopPropagation(); for (const t of ['keydown', 'keyup']) dispatchEvent(new KeyboardEvent(t, { code: 'KeyZ', key: 'z' })); };
  ctxEl.prepend(btnAuto);
  const rootEl = mk('div', { id: 'mb-root' }, stickZone, lookZone, LEl, actionsEl, ctxEl);
  let adoptT = 0;
  D.body.append(rootEl);
  // 다른 기능이 body에 .mb-ext를 붙이는 즉시 옮긴다. 1초 주기만 쓰면 그 사이 제자리(미니맵 옆)에 떠서 겹쳐 보였다 (가로 폰 부팅 4.5초, 1인칭 👁)
  const adoptMo = typeof MutationObserver !== 'undefined' ? new MutationObserver(ms => { for (const m of ms) for (const b of m.addedNodes) if (b.classList?.contains('mb-ext')) ctxEl.append(b); }) : null;
  adoptMo?.observe(D.body, { childList: true });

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

  // 권능: 신의 권능을 단추 하나에 모은다. 누른 채 끌어 고른 뒤 떼면 쓰고, 한 번만 눌러도 펼쳐진 채 남는다.
  // 이 단추와 두 권능(suit, warp)은 지우거나 숨기지 않는다 (tests/god-powers-kept.mjs).
  const key = code => { for (const t of ['keydown', 'keyup']) dispatchEvent(new KeyboardEvent(t, { code, key: code.slice(3).toLowerCase() })); };
  const POWERS = [
    ['suit', 'suit', '변신', () => { onActionG?.(); refreshContextLabels(); }],
    ['warp', 'pin', '순간이동', () => { if (map && !map.bigOpen) map.toggleBig(); onToast?.('갈 곳을 누른 뒤 바로 이동을 누르세요'); }],
    ['time', 'moon', '시간 바꾸기', () => key('KeyT')],
    ['sky', 'umbrella', '날씨 바꾸기', () => key('KeyN')],
    ['miracle', 'spark', '소원 들어주기', () => window.__god.miracle(btnPower)],
  ];
  const btnPower = mkAct('mb-btn-power', '✨ 권능');
  btnPower.setAttribute('aria-haspopup', 'menu'); btnPower.setAttribute('aria-expanded', 'false');
  const powersEl = mk('div', { id: 'mb-powers', hidden: true }); powersEl.setAttribute('role', 'menu');
  let openedOnPress = false, powerPick = null;
  const powerOpen = on => {
    if (on) { const r = btnPower.getBoundingClientRect(); powersEl.style.right = Mx(8, innerWidth - r.right) + 'px'; powersEl.style.bottom = innerHeight - r.top + 10 + 'px'; }
    powersEl.hidden = !on; btnPower.setAttribute('aria-expanded', String(on)); btnPower.classList.toggle('held', on); powerAim(null);
  };
  const powerAim = b => { if (b === powerPick) return; powerPick?.classList.remove('on'); powerPick = b; if (b) { b.classList.add('on'); buzz(6); } };
  const powerUse = b => { const run = POWERS.find(p => p[0] === b.dataset.power)[3]; powerOpen(false); buzz(); run(); };
  for (const [id, icon, name] of POWERS) {
    const b = mk('button', { type: 'button', className: 'mb-power' }); b.dataset.power = id; b.setAttribute('role', 'menuitem');
    b.innerHTML = `<i style="--symbol:var(--icon-${icon})"></i><span>${name}</span>`;
    b.onclick = e => { e.stopPropagation(); powerUse(b); };
    powersEl.append(b);
  }
  D.body.append(powersEl); // body 바로 아래: 근처 행동 알약(#explore-use)보다 위에 떠야 가려지지 않는다
  const powerUnder = e => D.elementFromPoint(e.clientX, e.clientY)?.closest?.('.mb-power') || null;
  btnPower.onpointerdown = e => {
    e.stopPropagation();
    cap(btnPower, e.pointerId);
    openedOnPress = powersEl.hidden;
    if (openedOnPress) { buzz(); powerOpen(true); }
  };
  btnPower.onpointermove = e => { if (!powersEl.hidden && btnPower.hasPointerCapture?.(e.pointerId)) powerAim(powerUnder(e)); };
  btnPower.onpointerup = e => {
    const b = !powersEl.hidden && powerUnder(e);
    if (b) b.click();
    else if (!openedOnPress) powerOpen(false);
  };
  btnPower.onpointercancel = () => powerOpen(false);
  // 느린 프레임에서 뒤늦게 오는 터치 클릭은 이미 처리했다. 키보드와 보조 기기의 클릭만 받는다.
  btnPower.onclick = e => { e.stopPropagation(); if (!e.detail && !e.pointerType) powerOpen(powersEl.hidden); };
  addEventListener('pointerdown', e => { if (!powersEl.hidden && !e.target?.closest?.('#mb-powers,#mb-btn-power')) powerOpen(false); }, true);
  onTap(btnSubway, () => subway?.toggleModal?.());

  const bindHold = (btn, set, code) => {
    // Two thumbs can hold the same button. Track the drag from each
    // contact's own last position, including after its neighbour lifts.
    const fingers = new Map();
    held.set(btn, fingers);
    // In flight the thumb that holds a button can also turn the view by sliding.
    btn.onpointermove = e => {
      if (st?.mode !== 'fly') return;
      const finger = fingers.get(e.pointerId);
      if (!finger) return;
      applyLookDelta(e.clientX - finger.x, e.clientY - finger.y);
      finger.x = e.clientX; finger.y = e.clientY;
    };
    const end = e => {
      e.stopPropagation();
      if (!fingers.delete(e.pointerId) || fingers.size) return;
      set(false); btn.classList.remove('held'); if (code) setKey(code, false);
    };
    btn.onpointerdown = e => {
      if (!enabled || btn.hidden) return;
      e.stopPropagation(); e.preventDefault(); cap(btn, e.pointerId);
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (fingers.size === 1) {
        set(true, e); btn.classList.add('held');
        if (code) { buzz(); setKey(code, true); }
      }
    };
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) btn.addEventListener(ev, end);
    return fingers;
  };
  // Walking uses a persistent toggle. Flight and vehicle boost are momentary.
  const setRun = on => {
    running = on;
    btnBoost.setAttribute('aria-pressed', String(on));
    setKey('ShiftLeft', on);
  };
  bindHold(btnBoost, v => { boostHeld = v; }, 'ShiftLeft');
  const pressBoost = btnBoost.onpointerdown;
  btnBoost.onpointerdown = e => {
    if (st?.mode !== 'walk') return pressBoost(e);
    if (!enabled || runTap) return;
    e.stopPropagation(); cap(btnBoost, e.pointerId);
    runTap = { id: e.pointerId, x: e.clientX, y: e.clientY };
  };
  const toggleRun = () => {
    if (!enabled || st?.mode !== 'walk') return;
    buzz(); setRun(!running);
  };
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) btnBoost.addEventListener(type, e => {
    if (runTap?.id !== e.pointerId) return;
    if (type === 'pointerup' && Mh(e.clientX - runTap.x, e.clientY - runTap.y) < 20) toggleRun();
    runTap = null;
  });
  // Keyboard and assistive technology activate the button without a pointer.
  btnBoost.onclick = e => { if (!e.detail) toggleRun(); };
  const snowBall=mkAct('mb-snow-ball','❄️ 눈뭉치',true), snowSalt=mkAct('mb-snow-salt','🧂 제설제',true);
  ctxEl.append(snowBall,snowSalt);
  for(const [btn,code] of [[snowBall,'BracketLeft'],[snowSalt,'BracketRight']])
    bindHold(btn,down=>{if(down)globalThis.__game?.weather?.winter?.use(code);});
  bindHold(btnJump, v => { jumpHeld = v; }, 'Space');
  bindHold(btnDescend, v => { descendHeld = v; }, 'ControlLeft');

  const drive = driveControls(st, rootEl, actionsEl, mk, bindHold, cap, buzz, clearVirtualInputs, () => { lastKind = null; refreshContextLabels(); });
  const style = mk('link', { rel: 'stylesheet', href: new URL('./drive.css', import.meta.url).href });
  D.head?.append(style);

  const syncKeys = () => {
    const { x, y } = L, on = L.mag > DEAD;
    setKey('KeyW', on && y < -.28); setKey('KeyS', on && y > .28); setKey('KeyA', on && x < -.28); setKey('KeyD', on && x > .28);
    setKey('ShiftLeft', boostHeld || running);
  };
  const mkStick = (S, el, knob, maxPx, minH, onSet, onRel) => {
    const set = (nx, ny) => {
      let x = Number(nx) || 0, y = Number(ny) || 0, l = Mh(x, y);
      if (l > 1) { x /= l; y /= l; }
      S.x = x; S.y = y; S.mag = l > 1 ? Mn(1, Mh(x, y)) : l;
      knob.style.transform = `translate(${(x * maxPx).toFixed(1)}px, ${(y * maxPx).toFixed(1)}px)`;
      onSet(l);
    };
    const upd = e => { const r = el.getBoundingClientRect(), hw = Mx(minH, r.width / 2), hh = Mx(minH, r.height / 2); set((e.clientX - r.left - hw) / hw, (e.clientY - r.top - hh) / hh); };
    el.onpointerdown = e => { if (!enabled || S.id !== null) return; e.stopPropagation(); S.id = e.pointerId; cap(el, e.pointerId); upd(e); };
    el.onpointermove = e => { if (e.pointerId === S.id) upd(e); };
    const release = () => { S.id = null; set(0, 0); onRel?.(); };
    const rel = e => { if (e.pointerId === S.id) release(); };
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(ev, rel);
    return [set, upd, release];
  };
  const [setLeftStick, updL, releaseLeftStick] = mkStick(L, LEl, LKnob, 36, 24, syncKeys, () => { if (LEl.classList.contains('mb-float')) resetFloat(); });
  stickZone.onpointerdown = e => {
    if (!enabled || L.id !== null) return;
    const w = LEl.offsetWidth || 118, maxL = Mx(8, (innerWidth || 390) - w - 8), maxT = Mx(8, (innerHeight || 640) - w - 8);
    LEl.style.left = Mn(maxL, Mx(8, e.clientX - w / 2)) + 'px'; LEl.style.top = Mn(maxT, Mx(8, e.clientY - w / 2)) + 'px'; LEl.style.bottom = 'auto';
    LEl.classList.add('mb-float'); L.id = e.pointerId; cap(LEl, e.pointerId); updL(e);
  };

  const applyLookDelta = (dx, dy) => { if (!st || !Number.isFinite(dx) || !Number.isFinite(dy)) return; const k = st.sens || 1; st.camYaw -= dx * .0046 * k; st.camPitch = Mn(1.45, Mx(-.6, st.camPitch + dy * .0038 * k * (st.invY ? -1 : 1))); st.lastMouse = performance.now(); };
  // 손가락 수가 바뀌면 현재 위치에서 새로 시작한다. 확대 뒤 한 손가락만 남아도 즉시 시점을 돌릴 수 있다.
  const resetLook = () => {
    lookDrag = null; pinchDist = 0;
    if (pinch.size === 1) lookDrag = pinch.values().next().value;
    if (pinch.size === 2) {
      const [a, b] = pinch.values();
      pinchDist = Mh(a.x - b.x, a.y - b.y);
    }
  };
  lookZone.onpointerdown = e => {
    if (!enabled) return;
    pinch.set(e.pointerId, { x: e.clientX, y: e.clientY });
    resetLook();
    cap(lookZone, e.pointerId);
  };
  lookZone.onpointermove = e => {
    const finger = pinch.get(e.pointerId);
    if (!enabled || !finger) return;
    if (lookDrag === finger) applyLookDelta(e.clientX - finger.x, e.clientY - finger.y);
    finger.x = e.clientX; finger.y = e.clientY;
    if (pinch.size === 2 && st) {
      const [a, b] = pinch.values(), d = Mh(a.x - b.x, a.y - b.y);
      if (pinchDist > 4 && d > 4) st.zoom ? st.zoom(pinchDist / d) : st.camDist = Mn(st.mode === 'walk' ? 40 : 120, Mx(2.5, st.camDist * (pinchDist / d)));
      pinchDist = d;
    }
  };
  const endLook = e => { if (pinch.delete(e.pointerId)) resetLook(); };
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) lookZone.addEventListener(ev, endLook);

  const noZoom = e => { if (enabled && e.cancelable) e.preventDefault(); };
  const topBtn = D.getElementById('touch-btn');
  const syncClasses = () => {
    const b = D.body, land = enabled && innerWidth > innerHeight && innerHeight <= 560;
    b.classList.toggle('mb-touch', enabled); b.classList.toggle('mb-land', land); b.classList.toggle('mb-port', enabled && !land && innerHeight >= innerWidth);
    rootEl.classList.toggle('active', enabled);
    if (topBtn) { topBtn.textContent = enabled ? '📱 터치 ON' : '📱 터치'; topBtn.style.background = enabled ? 'rgba(37,99,235,.85)' : ''; topBtn.setAttribute('aria-pressed', String(enabled)); }
  };

  function refreshContextLabels() {
    if (!enabled || !st) return;
    const m = st.mode, air = isAirVeh(), near = m === 'walk' && subway?.getNearestStation?.(st.pos.x, st.pos.z, 45), cut = !!(near && near.dist < 45);
    const kind = vehicles?.activeKind || vehicles?.currentSpec?.kind || vehicles?.currentId || '';
    if (m === lastMode && air === lastAir && cut === lastCut && kind === lastKind) return;
    lastAir = air; lastCut = cut; lastKind = kind;
    if (lastMode !== m) {
      if (running || runTap || boostHeld) clearVirtualInputs();
      lastMode = m;
      if (m === 'walk') btnBoost.setAttribute('aria-pressed', 'false');
      else btnBoost.removeAttribute('aria-pressed');
    }
    const dr = m === 'drive', fl = m === 'fly', wheel = drive.show(dr && !air);
    rootEl.dataset.mode = m;
    btnAuto.hidden = dr && (air || !!vehicles?.isBoat);
    lab(btnAuto, dr ? '🎯 자동 운전' : '🎯 자동 비행');
    lab(btnCar, dr ? '🚶 내리기' : '🚗 차'); btnCar.classList.toggle('accent-car', dr);
    btnVehCycle.hidden = !dr || !!vehicles?.isBoat; btnSubway.hidden = !cut;
    btnBoost.hidden = dr && air; // 항공기에는 부스트가 없다
    lab(btnBoost, dr ? '🔥 부스트' : fl ? '🔥 가속' : '⚡ 달리기');
    lab(btnJump, dr ? (air ? '⬆️ 상승' : wheel && !vehicles?.isBoat ? '🅿️ 핸드브레이크' : '🛑 브레이크') : fl ? '⬆️ 상승' : '⬆️ 점프');
    btnDescend.hidden = dr ? !air : !fl;
    (fl ? actionsEl : ctxEl).append(btnDescend); btnCar.hidden = fl; // up and down side by side under the thumb
    btnFly.hidden = !fl; btnPower.hidden = fl; // walking and driving show the powers, flight shows landing in the same place
    if (fl && !powersEl.hidden) powerOpen(false);
    lab(btnFly, fl ? '🚶 착지' : '🦾 변신');
    btnFly.classList.toggle('accent-fly', fl);
  }

  function setEnabled(next, quiet = false) {
    enabled = !!next;
    if (enabled && D.pointerLockElement) D.exitPointerLock?.();
    if (!enabled) { clearVirtualInputs(); drive.show(false); }
    syncClasses(); lastKind = null; refreshContextLabels();
    if (enabled && !lowSpecActive && picked() !== 'high') {
      const g = getGpu();
      if (g.isMobileGpu || g.lowMem || cq.matches || qT === '1' || forceLow) applyLowSpecSafeguard(g.isMobileGpu ? 'mobile-gpu' : 'touch-device', quiet);
    }
    if (!quiet) onToast?.(enabled ? '📱 터치 조작 활성화' : '⌨️ 데스크톱 조작 모드');
    return enabled;
  }
  const toggle = () => setEnabled(!enabled, false);
  // The menu owns the canvas and shadow change. Only sync touch state for an applied preset.
  const followPick = applied => {
    if (!enabled || forceLow || disposed) return;
    if (applied) syncMobileQuality(applied, 'touch-device');
    else applyLowSpecSafeguard('touch-device', true);
  };
  const evaluateFpsSample = fps => {
    if (!Number.isFinite(fps) || fps <= 0 || lowSpecActive || picked()) return lowSpecActive;
    if (fps < 28) { if (++lowStreaks >= 2) applyLowSpecSafeguard('low-fps', false); } else lowStreaks = 0;
    return lowSpecActive;
  };
  function update(dt, frameTime = dt) {
    if (disposed) return;
    if ((adoptT -= dt) <= 0) { adoptT = 1; for (const b of D.querySelectorAll('body > .mb-ext')) ctxEl.append(b); }
    if (enabled && st) {
      if ((drive.held || runTap || running || vKeys.size) && (D.body.classList.contains('ui-modal') || D.body.classList.contains('photo-mode'))) clearVirtualInputs();
      // Stick changes already sync on input. A held direction can outlive keys.clear().
      if (L.mag > DEAD || boostHeld || running) syncKeys();
      const surface=globalThis.__game?.weather?.winter;
      snowBall.hidden=snowSalt.hidden=!(surface?.depth>.15&&st.mode==='walk'&&st.onGround&&!st.seat&&!st.bike);
      refreshContextLabels(); drive.update(frameTime);
      if (lowSpecActive && !small && renderer?.getPixelRatio() > 1) renderer.setPixelRatio(Mn(window.devicePixelRatio || 1, 1));
    }
    if (!lowSpecActive && enabled && dt > 0 && dt < .25) {
      if (grace > 0) grace -= dt;
      else if ((fpsT += dt, fpsN++, fpsT >= 1)) { const f = fpsN / fpsT; fpsT = fpsN = 0; evaluateFpsSample(f); }
    }
  }

  const onVis = () => D.hidden && clearVirtualInputs(), onCq = () => qT == null && setEnabled(cq.matches, true), onTop = () => { toggle(); topBtn?.blur(); };
  // 안전장치: 손가락이 하나도 안 남았는데 조이스틱이나 버튼이 눌린 채면 놓는다 (pointerup을 놓친 기기에서 혼자 걷던 문제)
  const onTE = e => {
    if (e.touches.length) return;
    // A toggled run key outlives normal touchend, including after the stick is released.
    if (e.type === 'touchcancel' || vKeys.size > Number(running) || L.id !== null || drive.held || pinch.size || runTap || boostHeld || jumpHeld || descendHeld) clearVirtualInputs();
  };
  // A browser makes no click from a second finger, so buttons did nothing while the other thumb held the stick or a pedal.
  // Controls that act on pointerup themselves stop the event before it gets here.
  const onTap2 = e => {
    // A new press starts a new action, even inside the duplicate-click window.
    if (e.type === 'pointerdown') made = null;
    if (e.type === 'pointercancel') {
      if (tap2?.id === e.pointerId) tap2 = null;
      return;
    }
    if (!enabled || e.pointerType !== 'touch' || e.isPrimary) return;
    const b = e.target.closest?.('button, [role=button]');
    if (e.type === 'pointerdown') tap2 = b && { id: e.pointerId, x: e.clientX, y: e.clientY, at: e.timeStamp, b };
    else if (tap2?.id === e.pointerId) {
      const t = tap2; tap2 = null;
      if (b === t.b && !b.disabled && e.timeStamp - t.at < 1000 && Mh(e.clientX - t.x, e.clientY - t.y) < 16) { made = { b, at: e.timeStamp }; b.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1, clientX: t.x, clientY: t.y })); }
    }
  };
  // Should a browser click for that finger after all, one tap must not count twice.
  const onOwn = e => { if (made && e.isTrusted && e.detail && e.timeStamp - made.at < 500 && made.b.contains(e.target)) { made = null; e.preventDefault(); e.stopImmediatePropagation(); } };
  addEventListener('pointerdown', onTap2); addEventListener('pointerup', onTap2); addEventListener('pointercancel', onTap2); addEventListener('click', onOwn, true);
  addEventListener('touchend', onTE, true); addEventListener('touchcancel', onTE, true);
  addEventListener('resize', syncClasses); addEventListener('blur', clearVirtualInputs); addEventListener('pagehide', clearVirtualInputs); D.addEventListener('visibilitychange', onVis);
  D.addEventListener('gesturestart', noZoom, { passive: false }); // 32차: iOS Safari는 maximum-scale을 무시해 두 손가락 벌리기가 페이지를 확대했다 (게임 핀치는 pointer 이벤트로 따로 받는다)
  cq.addEventListener?.('change', onCq); topBtn?.addEventListener('click', onTop);
  if (forceLow) applyLowSpecSafeguard('query-lowspec', true);
  if (enabled) setEnabled(true, true); else syncClasses();

  return {
    update, setEnabled, toggle, setLeftStick, releaseLeftStick, dragLook: applyLookDelta, clearVirtualInputs, applyLowSpecSafeguard, followPick, evaluateFpsSample, refreshContextLabels,
    dispose() {
      if (disposed) return; disposed = true; adoptMo?.disconnect(); clearVirtualInputs(); drive.show(false); style.remove();
      removeEventListener('pointerdown', onTap2); removeEventListener('pointerup', onTap2); removeEventListener('pointercancel', onTap2); removeEventListener('click', onOwn, true);
      removeEventListener('touchend', onTE, true); removeEventListener('touchcancel', onTE, true);
      removeEventListener('resize', syncClasses); removeEventListener('blur', clearVirtualInputs); removeEventListener('pagehide', clearVirtualInputs); D.removeEventListener('visibilitychange', onVis); D.removeEventListener('gesturestart', noZoom);
      cq.removeEventListener?.('change', onCq); topBtn?.removeEventListener('click', onTop);
      D.body.classList.remove('mb-touch', 'mb-land', 'mb-port'); rootEl.remove();
    },
    get enabled() { return enabled; }, get lowSpecActive() { return lowSpecActive; }, get lowSpecReason() { return lowSpecReason; }, get gpuInfo() { return getGpu(); },
    get moveVector() {
      const mag = enabled && L.mag > DEAD ? L.mag : 0, boost = boostHeld || running;
      const x = mag ? L.x : 0, y = mag ? L.y : 0;
      // Frame consumers share a read-only snapshot until the input changes.
      if (!movement || movement.x !== x || movement.y !== y || movement.boost !== boost) {
        movement = Object.freeze({ fwd: mag ? -y : 0, side: x, mag, x, y, boost });
      }
      return movement;
    },
    get elements() { return { root: rootEl, drive, leftStick: LEl, lookZone, actions: actionsEl, buttons: { car: btnCar, fly: btnFly, power: btnPower, subway: btnSubway, boost: btnBoost, jump: btnJump, vehCycle: btnVehCycle, descend: btnDescend } }; },
  };
}
