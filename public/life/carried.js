// 남이 모는 차에 실려 가는 플레이어 (번들 밖 모듈): 경찰차 뒷자리(traffic-ext/custody.js)와 구급차 들것(traffic-ext/ambulance.js)이 함께 쓴다.
// 걷기 모드의 st.seat 고리로 몸과 카메라를 차에 붙이고, 어디로 가는지와 건너뛰기를 화면 아래에 보여 준다. 차를 몰거나 순간이동시키지는 않는다.
//
// The player carried in somebody else's vehicle.
//   const c = carry({ id, ag, pose, title, to, dist, focus, onEnd });     // null when the player is not on foot
//     ag      the street vehicle (ag.motion, ag.spawnN)
//     pose(ag, dt) -> { x, y, z, yaw, doing, visible }   where the player's body is now. doing: what st.seat.doing takes, such as
//             { sit: .3, still: true, off: true } or { do: 'on_stretcher', lie: true, still: true }. visible: false hides the body
//             cam: the way the camera follows when that is not the way the body points (a stretcher rolled along)
//     title   first line of the card (Korean, in i18n/en.json).   to: { x, z }: the card shows the metres left in a straight line
//     dist    camera distance in metres (default 8).   focus: height of the point the camera looks at (default 1.2)
//     locked  true: no flying off, no calling a car on the way (an arrest)
//     skip    text of the button, default '건너뛰기'
//     air     true in an aircraft: the crowd and the streets below are then treated as under any other flight
//     onEnd(why)   called once: 'there' (from c.end('there')), 'skip' (button or E), 'lost' (the vehicle is gone or was replaced, the player
//             flew off, teleported or something else took the body). The player stands free again when it is called: put them where they belong
//   c.step(dt)     call it every frame. false once it is over
//   c.title(text), c.line(text)   first and second line of the card.   c.left(m): metres left along the road, instead of the straight line. false: no metres
//   c.end(why)
import { OUT_IDS, OUT_KEYS } from '../interact/indoor-ui.js';
const { sin, cos, atan2, hypot, min, PI, round } = Math;
const CSS = `#carried{position:fixed;z-index:44;left:50%;bottom:calc(64px + var(--mb-b,0px));transform:translateX(-50%);display:flex;align-items:center;gap:14px;width:max-content;max-width:calc(100vw - 32px);box-sizing:border-box;padding:10px 10px 10px 16px;border-radius:14px;
background:var(--task-bg,rgb(10 17 28 / 94%));border:1px solid var(--line-hi,rgb(255 255 255 / 22%));color:var(--task-text,#f6f9fd);font:600 15px/1.35 var(--task-font,"Pretendard Variable",system-ui,sans-serif)}
#carried[hidden]{display:none}#carried strong{display:block;font-weight:600}#carried p{margin:2px 0 0;font-size:13px;font-weight:500;color:var(--task-soft,#bfcee1);font-variant-numeric:tabular-nums}#carried p:empty{display:none}
#carried button{flex:none;min-height:44px;padding:0 14px;border:0;border-radius:10px;background:#ffffff1f;color:inherit;font:inherit;font-size:14px;cursor:pointer}#carried button:hover{background:#ffffff33}#carried button:active{background:#ffffff47}
#carried button.alt{background:none;box-shadow:inset 0 0 0 1px #ffffff40}#carried button.alt:hover{background:#ffffff1f}#carried button+button{margin-left:-6px}
#carried kbd{margin-right:7px;padding:1px 6px;border-radius:5px;background:#ffffff26;font:inherit;font-size:12px}body.mb-touch #carried kbd{display:none}
body.mb-touch #carried{bottom:calc(22vh + var(--mb-b,0px))}body.mb-touch:not(.mb-land) #carried{left:16px;right:76px;width:auto;max-width:none;transform:none;justify-content:space-between}body.mb-land #carried{bottom:calc(20px + var(--mb-b,0px))}body.mb-touch:not(.mb-land) #carried:has(.alt:not([hidden])){flex-wrap:wrap}body.mb-touch:not(.mb-land) #carried:has(.alt:not([hidden]))>div{flex:1 0 100%}body.mb-touch:not(.mb-land) #carried:has(.alt:not([hidden]))>button{flex:1;margin:0}
body.metro-inside:not(.mb-touch) #carried{bottom:104px}
body:has(#carried:not([hidden])) #nw-here{visibility:hidden}`;
let el = null, press = null, other = null;

// 갇혀 있는 동안(경찰에 잡혀 있거나 방 안) 바깥 버튼을 감추고 비행, 차 부르기, 순간이동 키를 막는다. who마다 따로 켜고 끈다
const locks = new Set();
export function lock(who, on = true) {
  const D = globalThis.document; on ? locks.add(who) : locks.delete(who);
  if (!D?.body?.classList || !D.getElementById) return;
  if (on && !D.getElementById('held-css')) {
    const s = D.createElement('style'); s.id = 'held-css';
    s.textContent = [...OUT_IDS.map(i => `body.held-in #${i}`), 'body.held-in #mb-ctx .mb-ext.mb-cap:not(#mb-btn-view)', 'body.held-in .mb-ext:not(#mb-btn-view)', 'body.held-in #npc-life .th'].join() + '{display:none!important}';
    D.head.append(s);
    addEventListener('keydown', e => {
      if (!locks.size || !OUT_KEYS.includes(e.code) && e.code !== 'KeyR' || e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(D.activeElement?.tagName || '')) return;
      if (locks.has('aim') && ['Space', 'KeyR', 'KeyF'].includes(e.code)) return; // 사격 체험의 쏘기, 탄창, 조준(visit/reserve/aim.js)
      if (e.code === 'Space' && (locks.has('subdue') || locks.has('cpr'))) return; // 몸싸움에서 뿌리치는 키(traffic-ext/subdue.js), 가슴압박(visit/reserve/cpr.js)
      e.preventDefault(); e.stopImmediatePropagation();
    }, true);
  }
  D.body.classList.toggle('held-in', locks.size > 0);
}

/** 화면 아래 카드 하나: 두 줄과 버튼. show({ title, line, button, onPress, alt }) / hide(). E 키도 버튼과 같다. alt { button, run }: 둘째 버튼(Q 키). 유치장(custody-room)도 쓴다 */
export const card = {
  show({ title, line = '', button = '건너뛰기', onPress = null, alt = null, fold = !onPress || button === '건너뛰기' }) {
    const D = globalThis.document; if (!D?.body?.append) return;
    if (!el) {
      const s = D.createElement('style'); s.textContent = CSS; D.head.append(s);
      el = D.createElement('div'); el.id = 'carried'; el.setAttribute('role', 'status');
      el.innerHTML = '<div><strong></strong><p></p></div><button type="button"><kbd>E</kbd><span></span></button><button type="button" class="alt" hidden><kbd>Q</kbd><span></span></button>';
      D.body.append(el);
      const go = e => { e.preventDefault(); e.stopPropagation(); const f = press; f?.(); };
      const go2 = e => { e.preventDefault(); e.stopPropagation(); const f = other; f?.(); };
      el.querySelector('button').addEventListener('click', go); el.querySelector('.alt').addEventListener('click', go2);
      for (const k of ['pointerdown', 'mousedown', 'touchstart']) el.addEventListener(k, e => e.stopPropagation(), { passive: true });
      addEventListener('keydown', e => {
        const f = e.code === 'KeyE' ? press && go : e.code === 'KeyQ' ? other && go2 : null; if (!f || el.hidden || e.repeat || e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(D.activeElement?.tagName || '')) return;
        e.stopImmediatePropagation(); f(e);
      }, true);
    }
    press = onPress; other = alt?.run || null; el.hidden = false; el.dataset.fold = fold && !other ? 1 : ''; // 답을 기다리지 않는 카드만 3초 뒤 작은 단추로 접힌다(ui/messages.js)
    const b2 = el.querySelector('.alt'), t2 = b2.querySelector('span'); b2.hidden = !other; b2.style.display = other ? '' : 'none'; if (other && t2.dataset.k !== alt.button) t2.textContent = t2.dataset.k = alt.button;
    this.text(title, line); const b = el.querySelector('button'); b.hidden = !onPress; b.style.display = onPress ? '' : 'none';
    const t = b.querySelector('span'); if (t.dataset.k !== button) t.textContent = t.dataset.k = button;
  },
  text(title, line) {
    if (!el) return;
    const [a, b] = [el.querySelector('strong'), el.querySelector('p')];
    if (title != null && a.dataset.k !== title) a.textContent = a.dataset.k = title;
    if (line != null && b.dataset.k !== line) b.textContent = b.dataset.k = line;
  },
  hide() { press = other = null; if (el) el.hidden = true; },
};
/** 남은 거리: 1 km 밑은 10 m 단위 */
export const metres = m => m >= 1000 ? `${(m / 1000).toFixed(1)}km 남음` : `${round(m / 10) * 10}m 남음`;

const wrap = a => atan2(sin(a), cos(a)), JUMP = 30;
let now = null;
export const carried = () => now;

export function carry({ id = '', ag, pose, title = '', to = null, dist = 8, focus = 1.2, skip = '건너뛰기', locked = false, air = false, onEnd }) {
  const g = globalThis.__game, st = g?.st; if (!st || st.mode !== 'walk') return null;
  now?.end('lost');
  const P = st.pos, spawn = ag.spawnN, camDist = st.camDist, person = () => g.getPerson?.();
  const vel = { x: 0, y: 0, z: 0, lengthSq() { return this.x ** 2 + this.y ** 2 + this.z ** 2; } }, at = { x: P.x, y: P.y, z: P.z }; let over = false, last = null, yaw = null, text = '', road = null, doing = null, t = 0;
  function seat(dt) {
    if (over) return false;
    if (last && hypot(P.x - last.x, P.z - last.z) > JUMP) { end('lost'); return false; } // 순간이동
    const p = pose(ag, dt); if (!p) return true;
    P.set(p.x, p.y, p.z); last = { x: p.x, z: p.z }; doing = p.doing || null;
    // 카메라는 차가 도는 만큼 같이 돌고, 손을 떼고 있으면 천천히 차 뒤로 간다
    const way = p.cam ?? p.yaw; if (yaw != null) st.camYaw += wrap(way - yaw);
    yaw = way;
    if (performance.now() - (st.lastMouse || 0) > 2500 && (ag.motion[1] > 2 || p.cam != null)) st.camYaw += wrap(yaw + PI - st.camYaw) * min(1, dt * .8);
    st.yaw = p.yaw; st.vy = 0; st.onGround = true; g.velVec?.set(0, 0, 0);
    const body = person();
    if (body) { body.position.copy(P); body.rotation.set(0, p.yaw, 0, 'YXZ'); body.visible = p.visible !== false; }
    return true;
  }
  Object.defineProperty(seat, 'doing', { get: () => doing });
  // walking.js는 차와 헬기가 움직이기 전에 부른다. 그대로 두면 몸과 카메라가 한 프레임 늦어, 프레임 길이가 조금만 달라도 시속 259 km 헬기가 화면에서 1 m 넘게 튄다.
  // 그래서 main.js가 교통이 움직인 뒤 한 번 더 부른다. vel: 실려 가는 속도. 지도 조각을 앞질러 받고, 아래 거리를 날 때처럼 다루는 데 쓴다
  seat.late = dt => {
    if (!seat(0) || !(dt > 0)) return;
    for (const k of ['x', 'y', 'z']) { vel[k] = (P[k] - at[k]) / dt; at[k] = P[k]; }
    if (vel.lengthSq() > 2e4) vel.x = vel.y = vel.z = 0; // 처음 올라탄 프레임
  };
  seat.vel = vel; seat.air = air;
  seat.focusY = focus;
  function end(why) {
    if (over) return;
    over = true; if (now === api) now = null; card.hide(); lock('carried', false);
    if (st.seat === seat) st.seat = null; if (st.stay === api) st.stay = null;
    if (st.mode === 'walk') st.camDist = camDist;
    const body = person(); if (body && st.mode !== 'drive') { body.visible = true; body.rotation.set(0, st.yaw, 0); }
    try { onEnd?.(why); } catch (e) { console.warn('[carried]', e); }
  }
  const api = {
    id, ag, get over() { return over; },
    step(dt) {
      if (over) return false;
      if (st.mode !== 'walk' || st.seat !== seat || !ag.active || ag.spawnN !== spawn || ag.condition === 0) { end('lost'); return false; }
      if ((t -= dt) <= 0) {
        t = .25; const m = road === false ? null : road ?? (to ? hypot(to.x - P.x, to.z - P.z) : null);
        card.text(title, [text, m == null ? '' : metres(m)].filter(Boolean).join(', '));
      }
      return true;
    },
    /** 건너뛰기 단추를 보이거나 감춘다 */
    free(on) { card.show({ title, line: text, button: skip, onPress: on ? () => end('skip') : null, fold: true }); t = 0; },
    title(s) { title = s; t = 0; }, line(s) { text = s || ''; t = 0; }, left(m) { road = m; }, end,
  };
  if (locked) lock('carried'); now = st.stay = api; st.seat = seat; st.camDist = dist; g.velVec?.set(0, 0, 0);
  api.free(true);
  return api;
}
