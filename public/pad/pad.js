// 게임패드 (번들 밖 모듈). 패드를 처음 누를 때 ui/menu.js 가 불러온다. 없으면 받지도 돌지도 않는다.
// 차와 배는 스틱과 트리거의 세기를 그대로 넘긴다(st.padDrive, 모양은 mobile/drive.js 의 st.touchDrive 와 같다: app-ext/fleet.js 가 읽는다).
// 나머지는 키를 누른 것과 같게 보내므로 걷기, 비행, 창 닫기의 뜻은 키보드와 하나다.
const { abs, min, max, sign, hypot } = Math;
export const DEAD = .14, EDGE = .03;
/** 스틱 한 축: 가운데의 흔들림은 버리고, 조금 기울이면 더 잘게 듣는다 */
export const curve = v => { const x = min(1, max(0, abs(v) - DEAD) / (1 - DEAD - EDGE)); return x ? sign(v) * x * (.4 + .6 * x) : 0; };
export const pull = v => min(1, max(0, v - .04) / .92);

// 표준 배치: 0 아래, 1 오른쪽, 2 왼쪽, 3 위, 4 LB, 5 RB, 6 LT, 7 RT, 8 보기, 9 메뉴, 12 ~ 15 십자
const BASE = { 2: 'KeyE', 3: 'KeyF', 8: 'KeyM', 9: 'Escape', 12: 'KeyI', 13: 'KeyG' };
const MAPS = {
  drive: { ...BASE, 0: 'Space', 4: 'KeyC', 5: 'ShiftLeft', 15: 'KeyZ', 13: '' }, // 옆 브레이크, 시점, 힘껏, 자동 운전
  air: { ...BASE, 5: 'ShiftLeft', 6: 'ControlLeft', 7: 'Space' },
  suit: { ...BASE, 4: 'KeyV', 5: 'ShiftLeft', 6: 'ControlLeft', 7: 'Space' }, // 슈트 비행의 시점은 V (C 는 하강)
  walk: { ...BASE, 0: 'Space', 4: 'KeyC', 5: 'KeyQ' }, // 뛰어오르기, 시점, 주먹
};

export function createPad({ G = () => globalThis.__game, nav = globalThis.navigator, D = globalThis.document, win = globalThis, now = () => performance.now(), toast } = {}) {
  const held = new Map(), was = []; // 누른 자리 -> 보낸 키. 도중에 차에서 내려도 눌렀던 키를 뗀다
  const input = { steer: 0, gas: false, brake: false, reverse: false, throttle: 0, brakePressure: 0 };
  let used = -1e9, look = 0, buzzAt = 0, knock = 0, moved = 0, said = false;
  const key = (type, code) => win.dispatchEvent(new win.KeyboardEvent(type, { code, key: code === 'Escape' ? 'Escape' : code, bubbles: true, cancelable: true }));
  function hold(slot, code, on) {
    const old = held.get(slot);
    if (on ? old !== undefined : old === undefined) return;
    if (on) { held.set(slot, code); if (code) key('keydown', code); } else { held.delete(slot); if (old && ![...held.values()].includes(old)) key('keyup', old); }
  }
  const release = () => { for (const s of [...held.keys()]) hold(s, '', false); const st = G()?.st; if (st) st.padDrive = null; };
  const find = () => { let any = null; try { for (const p of nav.getGamepads?.() || []) if (p?.connected && p.mapping === 'standard' && (!any || p.timestamp > any.timestamp)) any = p; } catch {} return any; };

  // ---- 창이 열려 있을 때: 십자나 왼쪽 스틱으로 옮기고, 아래 단추로 누르고, 오른쪽 단추로 닫는다 ----
  const KINDS = 'button,a[href],input,select,textarea,summary,[role="button"],[tabindex="0"]';
  function spots() {
    const W = win.innerWidth, H = win.innerHeight, out = [];
    for (const el of D.querySelectorAll(KINDS)) {
      if (el.disabled) continue;
      const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      if (r.width < 4 || r.height < 4 || x < 0 || y < 0 || x >= W || y >= H) continue;
      const top = D.elementFromPoint(x, y); if (top && (el === top || el.contains(top) || top.contains(el) && top.matches('label'))) out.push({ el, x, y });
    }
    return out;
  }
  function move(dx, dy) {
    const all = spots(), here = all.find(s => s.el === D.activeElement); let best = null, least = Infinity;
    for (const s of all) {
      if (s === here) continue;
      const x = s.x - (here?.x ?? 0), y = s.y - (here?.y ?? 0), along = x * dx + y * dy, off = abs(x * dy) + abs(y * dx);
      if (here && along < 4) continue;
      const far = here ? along + off * 2.4 : y * 3 + x; if (far < least) { least = far; best = s; }
    }
    if (best) { best.el.focus({ focusVisible: true }); best.el.scrollIntoView?.({ block: 'nearest', inline: 'nearest' }); } else if (dy) scroll(dy * 90);
  }
  function scroll(px) { for (let el = D.activeElement; el && el !== D.body; el = el.parentElement) if (el.scrollHeight > el.clientHeight + 4 && /auto|scroll/.test(win.getComputedStyle(el).overflowY)) { el.scrollTop += px; return; } }
  const modal = () => D.body.classList.contains('ui-modal');

  function step(dt) {
    const g = G(), st = g?.st, p = find(); if (!st) return;
    if (!p || D.hidden) { release(); was.length = 0; return; }
    const b = i => p.buttons[i]?.pressed || p.buttons[i]?.value > .5, val = i => pull(p.buttons[i]?.value ?? +!!p.buttons[i]?.pressed);
    const [ax = 0, ay = 0, rx = 0, ry = 0] = p.axes, len = hypot(ax, ay), t = now();
    if (len > .3 || hypot(rx, ry) > .3 || p.buttons.some(k => k.pressed)) {
      used = t;
      if (!said) { said = true; toast?.('🎮 게임패드로 움직일 수 있어요. 메뉴의 도움말에서 단추를 확인하세요.', true); }
    }
    if (modal()) {
      for (const s of [...held.keys()]) if (!(s === 9 && b(9))) hold(s, '', false);
      st.padDrive = null;
      const dx = b(15) || ax > .6 ? 1 : b(14) || ax < -.6 ? -1 : 0, dy = b(13) || ay > .6 ? 1 : b(12) || ay < -.6 ? -1 : 0;
      if (!dx && !dy) moved = 0; else if (!moved || t > moved) { move(dy ? 0 : dx, dy); moved = t + (moved ? 130 : 380); }
      if (b(0) && !was[0]) D.activeElement?.click?.();
      if (b(1) && !was[1] || b(9) && !was[9]) { key('keydown', 'Escape'); key('keyup', 'Escape'); }
      if (abs(ry) > .2) scroll(curve(ry) * 900 * dt);
      p.buttons.forEach((_, i) => { was[i] = b(i); });
      return;
    }
    const wheels = st.mode === 'drive' && !g.fleet?.isAircraft, air = st.mode === 'fly' || st.mode === 'drive' && !wheels;
    const map = wheels ? MAPS.drive : st.mode === 'fly' ? MAPS.suit : air ? MAPS.air : MAPS.walk;
    // 창을 닫은 단추를 그대로 누르고 있을 때 차가 움직이지 않게, 새로 누른 것만 센다
    for (let i = 0; i < 16; i++) { if (!b(i)) hold(i, '', false); else if (!was[i] && map[i] !== undefined) hold(i, map[i], true); was[i] = b(i); }
    if (wheels) {
      const s = curve(ax), gas = val(7), brk = val(6);
      for (const k of ['w', 'a', 's', 'd', 'run']) hold(k, '', false);
      input.steer = s; input.gas = gas > 0; input.throttle = gas; input.brake = brk > 0; input.brakePressure = brk;
      input.reverse = (st.car?.speed || 0) < .5; // 멈춘 뒤에도 당기고 있으면 키보드처럼 뒤로 간다
      st.padDrive = s || gas || brk ? input : null;
    } else {
      st.padDrive = null;
      const on = len > .35, x = on ? ax / len : 0, y = on ? ay / len : 0;
      hold('w', 'KeyW', y < -.38); hold('s', 'KeyS', y > .38); hold('a', 'KeyA', x < -.38); hold('d', 'KeyD', x > .38);
      hold('run', 'ShiftLeft', !air && len > .92);
    }
    look = hypot(rx, ry) > DEAD ? 1 : 0;
    if (look) {
      const k = (st.sens || 1) * dt; st.camYaw -= curve(rx) * 2.6 * k; st.lastMouse = t;
      st.camPitch = min(1.45, max(st.hallEye ? -1.53 : -.6, st.camPitch + curve(ry) * 1.7 * k * (st.invY ? -1 : 1)));
    }
    if (t >= buzzAt && t - used < 4000) { const f = feel(st, g.fleet?.motion, wheels); if (f[0] > .02 || f[1] > .02) { buzzAt = t + 90; shake(p, f, knock ? 220 : 110); knock = 0; } }
  }
  /** 손에 오는 떨림 [큰 모터, 작은 모터]: 부딪힘, 타이어 미끄러짐, ABS. 세기는 추정 */
  function feel(st, M, wheels) {
    const v = abs(st.car?.speed || 0), rub = wheels && M && v > 3 ? max(M.slide > .3 ? (M.slide - .3) * .5 : 0, M.abs ? .35 : 0) : 0, spin = wheels && M?.spin > .2 ? M.spin * .3 : 0;
    return [knock, min(.6, max(rub, spin, knock * .6))];
  }
  function shake(p, [strongMagnitude, weakMagnitude], duration) { try { p.vibrationActuator?.playEffect?.('dual-rumble', { duration, strongMagnitude, weakMagnitude })?.catch?.(() => {}); } catch {} }
  const st0 = G()?.st; if (st0) st0.rumble = imp => { if (imp > 1.5 && now() - used < 4000) knock = max(knock, min(1, .2 + imp / 16)); };
  return { step, release, input, get used() { return used; } };
}

export const PAD_HELP = ['🎮 게임패드', [
  ['걷기와 달리기, 핸들', '왼쪽 스틱 (끝까지 밀면 달리기)'], ['시점', '오른쪽 스틱'], ['가속 / 브레이크, 후진', 'RT / LT (당긴 만큼)'], ['비행: 상승 / 하강', 'RT / LT'],
  ['점프, 옆 브레이크', 'A (✕)'], ['상호작용', 'X (□)'], ['차 타기 / 내리기', 'Y (△)'], ['시점 전환', 'LB'], ['힘껏 달리기 (탈것)', 'RB'], ['자동 운전', '십자 오른쪽'],
  ['스마트폰 / 슈트 비행', '십자 위 / 아래'], ['지도 / 메뉴', '보기 / 메뉴 단추'], ['창에서: 고르기 / 닫기', 'A / B'],
]];

let running = null;
/** 패드가 꽂혀 있는 동안만 화면마다 한 번 읽는다 */
export function startPad(ui, toast) {
  if (running) return running;
  const pad = running = createPad({ toast }); ui?.addHelp?.(...PAD_HELP);
  let id = 0, last = 0;
  const tick = t => { id = requestAnimationFrame(tick); const dt = min(.1, (t - last) / 1e3); last = t; pad.step(dt); };
  const wake = () => { let any = false; try { any = [...navigator.getGamepads()].some(Boolean); } catch {} if (any && !id) { last = performance.now(); id = requestAnimationFrame(tick); } else if (!any && id) { cancelAnimationFrame(id); id = 0; pad.release(); } };
  addEventListener('gamepadconnected', wake); addEventListener('gamepaddisconnected', wake); addEventListener('blur', () => pad.release());
  wake(); return pad;
}
