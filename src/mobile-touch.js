// 모바일 터치 듀얼 조이스틱 + 상황별 액션 버튼 + 저사양 WebGL 자동 폴백 (T28)
// Copy-First 출처: yj-yu/univ-rpg-template (campus-mobile.js · campus-mobile.css · player.js, SHA 216a896b177a0ddeb0066be68bc7038fb152e438)

const MOBILE_GPU_RE = /adreno|mali|powervr|xclipse|maleoon|apple gpu|videocore|tegra/i;
const STICK_DEADZONE = 0.16;

export function detectMobileGpuInfo(renderer) {
  let gpuRenderer = '';
  try {
    const gl = renderer?.getContext?.();
    if (gl) {
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      gpuRenderer = String(
        (dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)) || '',
      );
    }
  } catch { /* ignore */ }
  const isMobileGpu = MOBILE_GPU_RE.test(gpuRenderer);
  const lowMem = typeof navigator !== 'undefined' && Number.isFinite(navigator.deviceMemory) && navigator.deviceMemory <= 4;
  return { gpuRenderer, isMobileGpu, lowMem };
}

export function createMobileTouch({
  renderer,
  sun,
  env,
  st,
  keys,
  vehicles,
  subway,
  map,
  quests,
  avatar,
  onToggleCar,
  onActionG,
  onToast,
} = {}) {
  const qs = new URLSearchParams(location.search);
  const coarseQuery = typeof matchMedia === 'function' ? matchMedia('(pointer: coarse)') : { matches: false };
  const queryTouch = qs.get('touch');
  const forceLowSpec = qs.get('lowspec') === '1';

  let gpuInfoCache = null;
  const getGpuInfo = () => gpuInfoCache || (gpuInfoCache = detectMobileGpuInfo(renderer));

  let enabled = queryTouch === '1' ? true : queryTouch === '0' ? false : !!coarseQuery.matches;
  let lowSpecActive = false;
  let lowSpecReason = '';
  let disposed = false;

  // 좌측 이동 조이스틱 & 우측 시점 조이스틱 아날로그 상태
  const leftStick = { x: 0, y: 0, pointerId: null };
  const rightStick = { x: 0, y: 0, pointerId: null };
  let lookDrag = null; // 우측 화면 드래그 시점 회전
  const pinchPts = new Map();
  let pinchDist = 0;

  // 홀드형 버튼 상태 & 가상 키 추적
  const virtualKeys = new Set();
  let boostHeld = false;
  let jumpHeld = false;
  let descendHeld = false;

  // 저사양 자동 감지(< 28 fps 지속 시 폴백) 상태
  let fpsAccumTime = 0;
  let fpsAccumFrames = 0;
  let lowFpsStreaks = 0;
  let bootGraceSec = 2.0;

  function setVirtualKey(code, active) {
    if (!keys) return;
    if (active) {
      virtualKeys.add(code);
      keys.add(code);
    } else if (virtualKeys.has(code)) {
      virtualKeys.delete(code);
      keys.delete(code);
    }
  }

  function clearVirtualInputs() {
    leftStick.x = 0; leftStick.y = 0; leftStick.pointerId = null;
    rightStick.x = 0; rightStick.y = 0; rightStick.pointerId = null;
    lookDrag = null;
    pinchPts.clear();
    pinchDist = 0;
    boostHeld = false;
    jumpHeld = false;
    descendHeld = false;
    for (const code of [...virtualKeys]) {
      keys?.delete(code);
    }
    virtualKeys.clear();
    if (leftKnob) leftKnob.style.transform = '';
    if (rightKnob) rightKnob.style.transform = '';
    if (leftStickEl) {
      leftStickEl.style.left = '';
      leftStickEl.style.top = '';
      leftStickEl.style.bottom = '';
      leftStickEl.classList.remove('mb-float');
    }
  }

  function applyLowSpecSafeguard(reason = 'mobile-touch', quiet = false) {
    if (disposed) return false;
    lowSpecActive = true;
    lowSpecReason = reason;

    if (env?.setQuality) {
      env.setQuality('low');
    }
    if (renderer) {
      const dpr = Math.min((typeof window !== 'undefined' && window.devicePixelRatio) || 1, 1.0);
      renderer.setPixelRatio(dpr);
      renderer.shadowMap.enabled = false;
    }
    if (sun) {
      sun.castShadow = false;
    }
    avatar?.setShadowCast?.(false);

    if (!quiet) {
      onToast?.('📱 모바일 최적화 적용 (DPR ≤ 1.0 · 그림자 OFF · 저화질)');
    }
    return true;
  }

  // ── 스타일 및 DOM 구축 ─────────────────────────────────────
  const styleEl = document.createElement('style');
  styleEl.textContent = `
    body.mb-touch { overscroll-behavior: none; -webkit-user-select: none; user-select: none; }
    body.mb-touch #keys { display: none !important; }
    body.mb-touch #credit { display: none; }
    body.mb-touch #jump { display: none; }
    body.mb-port #mini { width: 136px; height: 136px; top: 58px; right: 12px; bottom: auto; }
    body.mb-land #mini { width: 124px; height: 124px; top: 52px; right: 12px; bottom: auto; }
    body.mb-port #hud { top: 58px; left: 12px; padding: 7px 11px; min-width: 170px; font-size: 12px; }
    body.mb-port #hud .where { font-size: 15px; }
    body.mb-land #hud { top: 52px; left: 12px; padding: 6px 10px; min-width: 160px; font-size: 11.5px; }
    body.mb-touch #speed { right: auto; left: 50%; transform: translateX(-50%); bottom: calc(152px + env(safe-area-inset-bottom, 0px)); font-size: 28px; }
    body.mb-land #speed { bottom: calc(18px + env(safe-area-inset-bottom, 0px)); }

    #mb-root { position: fixed; inset: 0; pointer-events: none; z-index: 4; display: none; }
    #mb-root.active { display: block; }
    body:has(#loading:not([style*="display: none"])) #mb-root { display: none; }

    /* 좌측 플로팅 터치 영역 + 가상 썸스틱 (이동) */
    #mb-stickzone {
      position: absolute; left: 0; bottom: 0; width: 44vw; height: 52vh;
      pointer-events: auto; touch-action: none;
    }
    #mb-stick {
      position: absolute;
      left: calc(22px + env(safe-area-inset-left, 0px));
      bottom: calc(26px + env(safe-area-inset-bottom, 0px));
      width: 118px; height: 118px; border-radius: 50%;
      background: radial-gradient(circle, rgba(255,255,255,0.16), rgba(15,23,42,0.52));
      border: 2px solid rgba(255,255,255,0.48);
      box-shadow: 0 6px 20px rgba(0,0,0,0.38);
      pointer-events: auto; touch-action: none;
    }
    #mb-stick.mb-float { transition: none; }
    #mb-stick > i, #mb-look-stick > i {
      position: absolute; left: 50%; top: 50%;
      width: 44px; height: 44px; margin: -22px 0 0 -22px; border-radius: 50%;
      background: rgba(255,255,255,0.88);
      box-shadow: 0 3px 10px rgba(0,0,0,0.45);
      pointer-events: none;
    }
    #mb-stick-label, #mb-look-label {
      position: absolute; width: 100%; bottom: -20px; left: 0;
      text-align: center; font-size: 10.5px; font-weight: 700;
      color: rgba(226,232,240,0.78); text-shadow: 0 1px 3px #000; pointer-events: none;
    }

    /* 우측 시점 드래그 존 + 우측 가상 썸스틱 (듀얼 조이스틱) */
    #mb-look-zone {
      position: absolute; right: 0; bottom: 0; width: 56vw; height: 74vh;
      pointer-events: auto; touch-action: none;
    }
    #mb-look-stick {
      position: absolute;
      right: calc(24px + env(safe-area-inset-right, 0px));
      bottom: calc(26px + env(safe-area-inset-bottom, 0px));
      width: 106px; height: 106px; border-radius: 50%;
      background: radial-gradient(circle, rgba(96,165,250,0.18), rgba(15,23,42,0.52));
      border: 2px solid rgba(147,197,253,0.52);
      box-shadow: 0 6px 20px rgba(0,0,0,0.38);
      pointer-events: auto; touch-action: none;
    }
    #mb-look-stick > i { width: 38px; height: 38px; margin: -19px 0 0 -19px; background: rgba(191,219,254,0.92); }

    /* 우측 상황별 액션 버튼 클러스터 */
    #mb-actions {
      position: absolute;
      right: calc(18px + env(safe-area-inset-right, 0px));
      bottom: calc(148px + env(safe-area-inset-bottom, 0px));
      display: grid; grid-template-columns: repeat(3, auto); gap: 7px;
      justify-items: end; pointer-events: auto;
    }
    .mb-act-btn {
      all: unset; box-sizing: border-box; cursor: pointer;
      min-width: 68px; height: 44px; padding: 0 11px; border-radius: 13px;
      display: inline-flex; align-items: center; justify-content: center; gap: 4px;
      background: rgba(15, 23, 42, 0.80); backdrop-filter: blur(8px);
      border: 1px solid rgba(255,255,255,0.22);
      color: #f8fafc; font-size: 12px; font-weight: 800;
      box-shadow: 0 4px 12px rgba(0,0,0,0.4);
      touch-action: none; -webkit-tap-highlight-color: transparent;
    }
    .mb-act-btn:active, .mb-act-btn.held {
      background: rgba(37, 99, 235, 0.90); border-color: #93c5fd; transform: scale(0.96);
    }
    .mb-act-btn.accent-car { background: rgba(225, 29, 72, 0.82); }
    .mb-act-btn.accent-fly { background: rgba(22, 163, 74, 0.82); }
    .mb-act-btn[hidden] { display: none !important; }

    /* 하단 중앙 미니 퀵바 (지도 · 퀘스트 · 아바타) */
    #mb-quick {
      position: absolute; left: 50%; transform: translateX(-50%);
      bottom: calc(14px + env(safe-area-inset-bottom, 0px));
      display: flex; gap: 6px; pointer-events: auto;
    }
    .mb-qbtn {
      all: unset; cursor: pointer; padding: 7px 11px; border-radius: 99px;
      background: rgba(15, 23, 42, 0.78); border: 1px solid rgba(255,255,255,0.18);
      color: #e2e8f0; font-size: 11.5px; font-weight: 800;
      touch-action: manipulation; -webkit-tap-highlight-color: transparent;
    }
    .mb-qbtn:active { background: rgba(59,130,246,0.8); }

    body.mb-land #mb-stick { width: 102px; height: 102px; bottom: calc(16px + env(safe-area-inset-bottom, 0px)); }
    body.mb-land #mb-look-stick { width: 94px; height: 94px; bottom: calc(16px + env(safe-area-inset-bottom, 0px)); }
    body.mb-land #mb-actions { bottom: calc(124px + env(safe-area-inset-bottom, 0px)); gap: 5px; }
    body.mb-land .mb-act-btn { height: 38px; min-width: 62px; font-size: 11.5px; }
  `;
  document.head.appendChild(styleEl);

  const rootEl = document.createElement('div');
  rootEl.id = 'mb-root';

  const stickZoneEl = document.createElement('div');
  stickZoneEl.id = 'mb-stickzone';

  const leftStickEl = document.createElement('div');
  leftStickEl.id = 'mb-stick';
  const leftKnob = document.createElement('i');
  const leftLabel = document.createElement('span');
  leftLabel.id = 'mb-stick-label';
  leftLabel.textContent = '이동';
  leftStickEl.append(leftKnob, leftLabel);

  const lookZoneEl = document.createElement('div');
  lookZoneEl.id = 'mb-look-zone';

  const rightStickEl = document.createElement('div');
  rightStickEl.id = 'mb-look-stick';
  const rightKnob = document.createElement('i');
  const rightLabel = document.createElement('span');
  rightLabel.id = 'mb-look-label';
  rightLabel.textContent = '시점 회전';
  rightStickEl.append(rightKnob, rightLabel);

  const actionsEl = document.createElement('div');
  actionsEl.id = 'mb-actions';

  function makeActionBtn(id, text) {
    const b = document.createElement('button');
    b.type = 'button';
    b.id = id;
    b.className = 'mb-act-btn';
    b.textContent = text;
    actionsEl.appendChild(b);
    return b;
  }

  const btnCar = makeActionBtn('mb-btn-car', '🚕 차량 F');
  const btnFly = makeActionBtn('mb-btn-fly', '🕊 비행 G');
  const btnSubway = makeActionBtn('mb-btn-subway', '🚇 지하철 U');
  const btnBoost = makeActionBtn('mb-btn-boost', '⚡ 달리기');
  const btnJump = makeActionBtn('mb-btn-jump', '⬆ 점프');
  const btnTod = makeActionBtn('mb-btn-tod', '🌇 시간 T');
  const btnVehCycle = makeActionBtn('mb-btn-veh-cycle', '🔄 차종 V');
  btnVehCycle.hidden = true;
  const btnDescend = makeActionBtn('mb-btn-descend', '⬇ 하강');
  btnDescend.hidden = true;

  const quickEl = document.createElement('div');
  quickEl.id = 'mb-quick';
  const mkQuick = (id, label, fn) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.id = id;
    b.className = 'mb-qbtn';
    b.textContent = label;
    b.addEventListener('click', e => {
      e.stopPropagation();
      fn?.();
    });
    quickEl.appendChild(b);
    return b;
  };
  const cycleVehicle = () => {
    if (vehicles?.cycleKind) {
      vehicles.cycleKind();
      return;
    }
    if (vehicles?.order?.length && vehicles?.selectVehicle) {
      const idx = vehicles.order.indexOf(vehicles.currentId);
      const nextId = vehicles.order[(idx + 1 + vehicles.order.length) % vehicles.order.length];
      vehicles.selectVehicle(nextId, false);
    }
  };
  const isAirVehicle = () => {
    if (!st || st.mode !== 'drive') return false;
    if (vehicles?.activeSpec?.isAir != null) return !!vehicles.activeSpec.isAir;
    if (vehicles?.isAircraft) return !!vehicles.isAircraft(vehicles.currentId);
    const k = vehicles?.currentSpec?.kind;
    return k === 'heli' || k === 'plane';
  };
  const activeVehicleKind = () => vehicles?.activeKind || vehicles?.currentSpec?.kind || vehicles?.currentId || '';

  mkQuick('mb-q-map', '🗺 지도', () => map?.toggleBig?.(st));
  mkQuick('mb-q-quest', '📋 퀘스트', () => (quests?.togglePanel || quests?.toggle)?.());
  mkQuick('mb-q-avatar', '👕 아바타', () => (avatar?.toggleModal || avatar?.openModal)?.());

  rootEl.append(stickZoneEl, lookZoneEl, leftStickEl, rightStickEl, actionsEl, quickEl);
  document.body.appendChild(rootEl);

  const buzz = () => { try { navigator.vibrate?.(10); } catch { /* ignore */ } };

  // ── 액션 버튼 바인딩 ──────────────────────────────────────
  btnCar.addEventListener('click', e => {
    e.stopPropagation();
    buzz();
    onToggleCar?.();
    refreshContextLabels();
  });

  btnVehCycle.addEventListener('click', e => {
    e.stopPropagation();
    buzz();
    cycleVehicle();
    const spec = vehicles?.activeSpec || vehicles?.currentSpec;
    const nextDist = Number.isFinite(spec?.camDist)
      ? spec.camDist
      : Number.isFinite(spec?.length)
        ? Math.max(6.5, Math.min(18, spec.length * 1.45))
        : null;
    if (st && st.mode === 'drive' && Number.isFinite(nextDist)) {
      st.camDist = nextDist;
    }
    refreshContextLabels();
  });

  btnFly.addEventListener('click', e => {
    e.stopPropagation();
    buzz();
    onActionG?.();
    refreshContextLabels();
  });

  btnSubway.addEventListener('click', e => {
    e.stopPropagation();
    buzz();
    subway?.toggleModal?.();
  });

  let lastTodTap = 0;
  btnTod.addEventListener('click', e => {
    e.stopPropagation();
    buzz();
    const now = performance.now();
    if (now - lastTodTap < 340 && st) {
      // 빠른 두 번 탭 시 카메라를 캐릭터 정면 진행방향 뒤로 정렬
      st.camYaw = (st.mode === 'drive' ? st.car.yaw : st.yaw) + Math.PI;
      st.camPitch = 0.25;
      onToast?.('🎯 시점 정렬');
    } else {
      env?.cycleTod?.();
    }
    lastTodTap = now;
  });

  function bindHoldButton(btn, setter, keyCode) {
    const start = e => {
      e.stopPropagation();
      e.preventDefault();
      buzz();
      setter(true);
      btn.classList.add('held');
      setVirtualKey(keyCode, true);
      try { btn.setPointerCapture?.(e.pointerId); } catch { /* ignore */ }
    };
    const end = e => {
      e?.stopPropagation?.();
      setter(false);
      btn.classList.remove('held');
      setVirtualKey(keyCode, false);
    };
    btn.addEventListener('pointerdown', start);
    btn.addEventListener('pointerup', end);
    btn.addEventListener('pointercancel', end);
    btn.addEventListener('lostpointercapture', end);
  }

  bindHoldButton(btnBoost, v => { boostHeld = v; }, 'ShiftLeft');
  bindHoldButton(btnJump, v => { jumpHeld = v; }, 'Space');
  bindHoldButton(btnDescend, v => { descendHeld = v; }, 'ControlLeft');

  // ── 좌측 가상 조이스틱 (이동) ───────────────────────────────
  function syncMovementKeysFromStick() {
    const { x, y } = leftStick;
    const mag = Math.hypot(x, y);
    const active = mag > STICK_DEADZONE;
    setVirtualKey('KeyW', active && y < -0.28);
    setVirtualKey('KeyS', active && y > 0.28);
    setVirtualKey('KeyA', active && x < -0.28);
    setVirtualKey('KeyD', active && x > 0.28);
    setVirtualKey('ShiftLeft', boostHeld || (st?.mode === 'walk' && mag > 0.92));
  }

  function setLeftStick(nx, ny) {
    let x = Number(nx) || 0;
    let y = Number(ny) || 0;
    const len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    leftStick.x = x;
    leftStick.y = y;
    const maxPx = 36;
    leftKnob.style.transform = `translate(${(x * maxPx).toFixed(1)}px, ${(y * maxPx).toFixed(1)}px)`;
    syncMovementKeysFromStick();
  }

  function updateLeftFromPointer(e) {
    const r = leftStickEl.getBoundingClientRect();
    const hw = Math.max(24, r.width / 2);
    const hh = Math.max(24, r.height / 2);
    const nx = (e.clientX - r.left - hw) / hw;
    const ny = (e.clientY - r.top - hh) / hh;
    setLeftStick(nx, ny);
  }

  leftStickEl.addEventListener('pointerdown', e => {
    if (!enabled || leftStick.pointerId !== null) return;
    e.stopPropagation();
    leftStick.pointerId = e.pointerId;
    try { leftStickEl.setPointerCapture?.(e.pointerId); } catch { /* ignore */ }
    updateLeftFromPointer(e);
  });
  leftStickEl.addEventListener('pointermove', e => {
    if (e.pointerId === leftStick.pointerId) updateLeftFromPointer(e);
  });
  const releaseLeft = e => {
    if (e.pointerId !== leftStick.pointerId) return;
    leftStick.pointerId = null;
    setLeftStick(0, 0);
    if (leftStickEl.classList.contains('mb-float')) {
      leftStickEl.style.left = '';
      leftStickEl.style.top = '';
      leftStickEl.style.bottom = '';
      leftStickEl.classList.remove('mb-float');
    }
  };
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    leftStickEl.addEventListener(ev, releaseLeft);
  }

  // 좌하단 어디를 눌러도 스틱이 손가락 아래로 이동 (campus-mobile.js 방식)
  stickZoneEl.addEventListener('pointerdown', e => {
    if (!enabled || leftStick.pointerId !== null) return;
    const w = leftStickEl.offsetWidth || 118;
    leftStickEl.style.left = Math.max(8, e.clientX - w / 2) + 'px';
    leftStickEl.style.top = Math.max(8, e.clientY - w / 2) + 'px';
    leftStickEl.style.bottom = 'auto';
    leftStickEl.classList.add('mb-float');
    leftStick.pointerId = e.pointerId;
    try { leftStickEl.setPointerCapture?.(e.pointerId); } catch { /* ignore */ }
    updateLeftFromPointer(e);
  });

  // ── 우측 가상 조이스틱 + 드래그 시점 회전 + 핀치 줌 ──────────
  function setRightStick(nx, ny) {
    let x = Number(nx) || 0;
    let y = Number(ny) || 0;
    const len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    rightStick.x = x;
    rightStick.y = y;
    const maxPx = 32;
    rightKnob.style.transform = `translate(${(x * maxPx).toFixed(1)}px, ${(y * maxPx).toFixed(1)}px)`;
    if (len > STICK_DEADZONE && st) st.lastMouse = performance.now();
  }

  function updateRightFromPointer(e) {
    const r = rightStickEl.getBoundingClientRect();
    const hw = Math.max(22, r.width / 2);
    const hh = Math.max(22, r.height / 2);
    setRightStick((e.clientX - r.left - hw) / hw, (e.clientY - r.top - hh) / hh);
  }

  rightStickEl.addEventListener('pointerdown', e => {
    if (!enabled || rightStick.pointerId !== null) return;
    e.stopPropagation();
    rightStick.pointerId = e.pointerId;
    try { rightStickEl.setPointerCapture?.(e.pointerId); } catch { /* ignore */ }
    updateRightFromPointer(e);
  });
  rightStickEl.addEventListener('pointermove', e => {
    if (e.pointerId === rightStick.pointerId) updateRightFromPointer(e);
  });
  const releaseRight = e => {
    if (e.pointerId !== rightStick.pointerId) return;
    rightStick.pointerId = null;
    setRightStick(0, 0);
  };
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    rightStickEl.addEventListener(ev, releaseRight);
  }

  function applyLookDelta(dx, dy) {
    if (!st) return;
    st.camYaw -= dx * 0.0046;
    st.camPitch = Math.min(1.45, Math.max(-0.6, st.camPitch + dy * 0.0038));
    st.lastMouse = performance.now();
  }

  lookZoneEl.addEventListener('pointerdown', e => {
    if (!enabled) return;
    pinchPts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinchPts.size === 2) {
      const [a, b] = [...pinchPts.values()];
      pinchDist = Math.hypot(a.x - b.x, a.y - b.y);
      lookDrag = null;
    } else if (pinchPts.size === 1) {
      lookDrag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    }
    try { lookZoneEl.setPointerCapture?.(e.pointerId); } catch { /* ignore */ }
  });

  lookZoneEl.addEventListener('pointermove', e => {
    if (!enabled) return;
    if (pinchPts.has(e.pointerId)) {
      pinchPts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }
    if (pinchPts.size === 2 && st) {
      const [a, b] = [...pinchPts.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinchDist > 4 && d > 4) {
        const maxDist = st.mode === 'walk' ? 40 : 120;
        st.camDist = Math.min(maxDist, Math.max(2.5, st.camDist * (pinchDist / d)));
      }
      pinchDist = d;
      return;
    }
    if (lookDrag && lookDrag.id === e.pointerId) {
      const dx = e.clientX - lookDrag.x;
      const dy = e.clientY - lookDrag.y;
      lookDrag.x = e.clientX;
      lookDrag.y = e.clientY;
      applyLookDelta(dx, dy);
    }
  });

  const endLookPointer = e => {
    pinchPts.delete(e.pointerId);
    if (pinchPts.size < 2) pinchDist = 0;
    if (lookDrag?.id === e.pointerId) lookDrag = null;
  };
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    lookZoneEl.addEventListener(ev, endLookPointer);
  }

  // ── 화면 클래스 & 상황별 라벨 갱신 ──────────────────────────
  const topTouchBtn = document.getElementById('touch-btn');

  function syncLayoutClasses() {
    const b = document.body;
    const land = enabled && innerWidth > innerHeight && innerHeight <= 560;
    b.classList.toggle('mb-touch', enabled);
    b.classList.toggle('mb-land', land);
    b.classList.toggle('mb-port', enabled && !land && innerHeight >= innerWidth);
    rootEl.classList.toggle('active', enabled);
    if (topTouchBtn) {
      topTouchBtn.textContent = enabled ? '📱 터치 ON' : '📱 터치';
      topTouchBtn.style.background = enabled ? 'rgba(37, 99, 235, 0.85)' : '';
    }
  }

  let lastCtxSig = '';
  function refreshContextLabels() {
    if (!enabled || !st) return;
    const mode = st.mode;
    const isAirVeh = isAirVehicle();
    const nearMetro = (mode === 'walk' && subway?.getNearestStation)
      ? subway.getNearestStation(st.pos.x, st.pos.z)
      : null;
    const canCutaway = !!(nearMetro && nearMetro.dist < 45);
    const sig = `${mode}|${isAirVeh ? 1 : 0}|${canCutaway ? 1 : 0}|${activeVehicleKind()}`;
    if (sig === lastCtxSig) return;
    lastCtxSig = sig;

    if (mode === 'drive') {
      btnCar.textContent = '🚶 하차 F';
      btnCar.classList.add('accent-car');
      btnVehCycle.hidden = false;
      btnBoost.textContent = '🔥 부스트';
      btnJump.textContent = isAirVeh ? '⬆ 상승' : '🛑 브레이크';
      btnDescend.hidden = !isAirVeh;
    } else if (mode === 'fly') {
      btnCar.textContent = '🚕 차량 F';
      btnCar.classList.remove('accent-car');
      btnVehCycle.hidden = true;
      btnBoost.textContent = '🔥 가속비행';
      btnJump.textContent = '⬆ 상승';
      btnDescend.hidden = false;
    } else {
      btnCar.textContent = '🚕 차량 F';
      btnCar.classList.remove('accent-car');
      btnVehCycle.hidden = true;
      btnBoost.textContent = '⚡ 달리기';
      btnJump.textContent = '⬆ 점프';
      btnDescend.hidden = true;
    }

    if (mode === 'fly') {
      btnFly.textContent = '🚶 착지 G';
      btnFly.classList.add('accent-fly');
    } else if (canCutaway) {
      btnFly.textContent = '🚇 역투시 G';
      btnFly.classList.add('accent-fly');
    } else {
      btnFly.textContent = '🕊 비행 G';
      btnFly.classList.remove('accent-fly');
    }
  }

  function setEnabled(next, quiet = false) {
    enabled = !!next;
    if (!enabled) clearVirtualInputs();
    syncLayoutClasses();
    lastCtxSig = '';
    refreshContextLabels();
    if (enabled && !lowSpecActive) {
      const gpuInfo = getGpuInfo();
      if (gpuInfo.isMobileGpu || gpuInfo.lowMem || coarseQuery.matches || queryTouch === '1' || forceLowSpec) {
        applyLowSpecSafeguard(gpuInfo.isMobileGpu ? 'mobile-gpu' : 'touch-device', quiet);
      }
    }
    if (!quiet) {
      onToast?.(enabled ? '📱 모바일 듀얼 조이스틱 활성화' : '⌨️ 데스크톱 조작 모드');
    }
    return enabled;
  }

  function toggle() {
    return setEnabled(!enabled, false);
  }

  function evaluateFpsSample(fps) {
    if (!Number.isFinite(fps) || fps <= 0 || lowSpecActive) return lowSpecActive;
    if (fps < 28) {
      lowFpsStreaks++;
      if (lowFpsStreaks >= 2) {
        applyLowSpecSafeguard('low-fps', false);
      }
    } else {
      lowFpsStreaks = 0;
    }
    return lowSpecActive;
  }

  function update(dt) {
    if (disposed) return;

    // 우측 시점 가상 조이스틱 연속 회전
    if (enabled && st) {
      const rMag = Math.hypot(rightStick.x, rightStick.y);
      if (rMag > STICK_DEADZONE) {
        const yawRate = 2.35;
        const pitchRate = 1.65;
        st.camYaw -= rightStick.x * yawRate * dt;
        st.camPitch = Math.min(1.45, Math.max(-0.6, st.camPitch + rightStick.y * pitchRate * dt));
        st.lastMouse = performance.now();
      }
      syncMovementKeysFromStick();
      refreshContextLabels();

      // DPR <= 1.0 상한 상시 보장 (환경 화질 변경 이후에도 모바일 안전 상한 유지)
      if (lowSpecActive && renderer && renderer.getPixelRatio() > 1.0) {
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.0));
      }
    }

    // 실시간 < 28 fps 저사양 자동 폴백 감시 (초기 부팅 2초 유예)
    if (!lowSpecActive && enabled && dt > 0 && dt < 0.25) {
      if (bootGraceSec > 0) {
        bootGraceSec -= dt;
      } else {
        fpsAccumTime += dt;
        fpsAccumFrames++;
        if (fpsAccumTime >= 1.0) {
          const sampleFps = fpsAccumFrames / fpsAccumTime;
          fpsAccumTime = 0;
          fpsAccumFrames = 0;
          evaluateFpsSample(sampleFps);
        }
      }
    }
  }

  const onResize = () => syncLayoutClasses();
  const onCoarseChange = () => {
    if (queryTouch == null) setEnabled(coarseQuery.matches, true);
  };
  const onBlur = () => clearVirtualInputs();
  const onTopBtn = () => { toggle(); topTouchBtn?.blur(); };

  addEventListener('resize', onResize);
  addEventListener('blur', onBlur);
  coarseQuery.addEventListener?.('change', onCoarseChange);
  if (topTouchBtn) topTouchBtn.addEventListener('click', onTopBtn);

  // 초기 부팅 반영
  if (forceLowSpec) applyLowSpecSafeguard('query-lowspec', true);
  if (enabled) setEnabled(true, true);
  else syncLayoutClasses();

  function dispose() {
    if (disposed) return;
    disposed = true;
    clearVirtualInputs();
    removeEventListener('resize', onResize);
    removeEventListener('blur', onBlur);
    coarseQuery.removeEventListener?.('change', onCoarseChange);
    if (topTouchBtn) topTouchBtn.removeEventListener('click', onTopBtn);
    document.body.classList.remove('mb-touch', 'mb-land', 'mb-port');
    rootEl.remove();
    styleEl.remove();
  }

  return {
    update,
    setEnabled,
    toggle,
    setLeftStick,
    setRightStick,
    dragLook: applyLookDelta,
    clearVirtualInputs,
    applyLowSpecSafeguard,
    evaluateFpsSample,
    refreshContextLabels,
    dispose,
    get enabled() { return enabled; },
    get lowSpecActive() { return lowSpecActive; },
    get lowSpecReason() { return lowSpecReason; },
    get gpuInfo() { return getGpuInfo(); },
    get moveVector() {
      const mag = Math.hypot(leftStick.x, leftStick.y);
      if (!enabled || mag <= STICK_DEADZONE) {
        return { fwd: 0, side: 0, mag: 0, x: 0, y: 0, boost: boostHeld };
      }
      return {
        fwd: -leftStick.y,
        side: leftStick.x,
        mag: Math.min(1, mag),
        x: leftStick.x,
        y: leftStick.y,
        boost: boostHeld || mag > 0.92,
      };
    },
    get rightVector() {
      return { x: rightStick.x, y: rightStick.y, mag: Math.hypot(rightStick.x, rightStick.y) };
    },
    get elements() {
      return {
        root: rootEl,
        leftStick: leftStickEl,
        rightStick: rightStickEl,
        lookZone: lookZoneEl,
        actions: actionsEl,
        buttons: {
          car: btnCar,
          fly: btnFly,
          subway: btnSubway,
          boost: btnBoost,
          jump: btnJump,
          tod: btnTod,
          vehCycle: btnVehCycle,
          descend: btnDescend,
        },
      };
    },
  };
}
