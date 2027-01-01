// 내가 먼저 인사하기 (번들 밖 모듈, carjack/carjack.js가 부른다): 걸을 때 숫자 1~8로 몸짓을 하면 앞에 있는 시민이 답한다(npc/greet-back.js).
// 온라인에서는 public/online/univ-online.js가 같은 숫자 키를 받아 친구에게도 보내고, 시민에게는 tell()로 알린다.
// 듣는 쪽: (globalThis.__koopGreet ||= new Set()).add(({ what, x, y, z, yaw }) => ...). what: 'wave' | 'praise' | 'bow' | 'antic'
const { sin, cos, atan2, abs, hypot } = Math;
export const HELP = [['인사 1 손 흔들기, 2 좋아요, 7 고개 숙이기 (시민이 답해요), 3~6 그 밖의 몸짓, 8 춤', '1~8']];
/** 숫자 1~8의 몸짓(people/gestures.js, 온라인 감정표현과 같은 순서)과 시민이 받아들이는 뜻 */
export const GESTURES = [['wave', 'wave'], ['thumb_up', 'praise'], ['laugh', ''], ['big_heart', 'praise'], ['cheer', 'antic'], ['surprise', ''], ['bow', 'bow'], ['dance', 'antic']];
export const GAP = .75;          // 다음 몸짓까지(초)
const HAND = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:block;margin:auto;pointer-events:none"><path d="M18 11V6a2 2 0 0 0-4 0"/><path d="M14 10V4a2 2 0 0 0-4 0v2"/><path d="M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/></svg>';

/** people(): 가까운 시민 [{ x, z, y }]. free(): 지금 몸짓을 할 수 있나 */
export function createGreet({ st, people = () => [], free = () => true, G = () => globalThis.__game }) {
  const P = st.pos, D = globalThis.document; let now = 0, last = -9, look = 0, gone = 9, button = null, shown = false;
  const able = () => st.mode === 'walk' && !st.seat && !st.bike && !st.stay && !st.swimP && free();
  function tell(i) { const what = GESTURES[i]?.[1]; if (what) for (const f of globalThis.__koopGreet || []) try { f({ what, x: P.x, y: P.y, z: P.z, yaw: st.yaw }); } catch (e) { console.warn('[greet]', e); } }
  /** 가장 가까운 사람을 향해 돌아선 다음 인사한다. 서 있을 때만 */
  function turn() {
    let best = null, bd = 6; const cam = (st.camYaw || 0) + Math.PI;
    for (const p of people()) { const dx = p.x - P.x, dz = p.z - P.z, d = hypot(dx, dz), a = atan2(dx, dz) - cam; if (d < bd && d > .3 && abs((p.y ?? P.y) - P.y) < 1.5 && abs(atan2(sin(a), cos(a))) < .9) { bd = d; best = atan2(dx, dz); } }
    if (best != null) { st.yaw = best; const o = G()?.getPerson?.(); if (o) o.rotation.y = best; }
  }
  function act(i, still = true) {
    if (!GESTURES[i] || !able() || now - last < GAP) return false; last = now;
    if (still && GESTURES[i][1] !== 'antic') turn(); G()?.avatar?.gesture?.(GESTURES[i][0]); tell(i); return true;
  }

  // ---- 휴대폰 버튼: 앞쪽 가까이에 사람이 있을 때만. 손 흔들기 하나 ----
  function show() {
    if (!D?.body?.classList?.contains('mb-touch')) return;
    const cam = (st.camYaw || 0) + Math.PI, want = able() && people().some(p => { const dx = p.x - P.x, dz = p.z - P.z, d = hypot(dx, dz), a = atan2(dx, dz) - cam; return d < 5 && abs(atan2(sin(a), cos(a))) < .8; });
    gone = want ? 0 : gone + .25; const on = want || shown && able() && gone < 2; if (on === shown) return; shown = on;
    if (!button) { button = D.createElement('button'); button.type = 'button'; button.id = 'mb-btn-greet'; button.className = 'mb-ext'; button.innerHTML = HAND; button.setAttribute('aria-label', '손 흔들어 인사하기'); button.addEventListener('click', e => { e.stopPropagation(); act(0, !moving()); button.blur(); }); D.body.append(button); }
    button.style.display = on ? '' : 'none';
  }
  let lx = P.x, lz = P.z, speed = 0; const moving = () => speed > .4;
  function step(dt) { now += dt; if (dt > 0) speed = hypot(P.x - lx, P.z - lz) / dt; lx = P.x; lz = P.z; if ((look -= dt) <= 0) { look = .25; show(); } }

  // ---- 키. 숫자를 먼저 쓰는 카드(고르기, 퀴즈)가 있으면 그쪽이 이벤트를 멈춘다. 온라인일 때는 univ-online.js가 받는다 ----
  const typing = () => /^(INPUT|TEXTAREA|SELECT)$/.test(D?.activeElement?.tagName || '') || D?.activeElement?.isContentEditable;
  function down(e) {
    const m = /^Digit([1-8])$/.exec(e.code); if (!m || e.repeat || e.defaultPrevented || e.shiftKey || e.metaKey || e.ctrlKey || e.altKey || typing()) return;
    if (D.body.matches('.ui-modal,.held-in,.hm-in,.map-open,.photo-mode') || G()?.online?.status?.()?.state === 'online') return; act(+m[1] - 1, !moving());
  }
  if (globalThis.addEventListener && D) addEventListener('keydown', down);
  return globalThis.__koopHello = { step, act, tell, able };
}
