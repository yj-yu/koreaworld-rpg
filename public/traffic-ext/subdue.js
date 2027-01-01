// 체포 전의 제압 (번들 밖 모듈, police-foot.js가 부른다): 손이 닿은 경찰관과 플레이어 사이에서 수갑을 채우기 전까지 일어나는 일.
// 경찰청 '경찰 물리력 행사의 기준과 방법에 관한 규칙'의 단계를 따른다: 따르면(순응) 선 채로 앞으로 수갑, 뿌리치면(적극적 저항) 몸싸움 끝에
//   넘어뜨려 누르고 뒤로 수갑, 밀쳐 내고 달아나면(폭력적 공격, 공무집행방해) ★이 하나 오르고 어느 단계에서든 경고 뒤 테이저건을 쓴다.
// 힘의 크기, 버티는 시간, 뿌리칠 확률은 놀이를 위한 추정이다. 붙잡기 전의 경고와 삼단봉은 police-standoff.js가 맡고, 권총은 쓰지 않는다(단순화).
//
//   const S = createSubdue({ T, lifeText, onToast, coll });
//   S.step(dt, { hold, helpers, lvl, tased, able, px, py, pz })   once a frame, after the officers have moved
//     hold      the officer who has a hand on the player, or null.   helpers: other officers within arm's reach
//     guard     that is no officer but a guard of the place: they hold on without cuffs until the police are there
//     tased     the player lies there after a taser hit.   able: the player stands on their own feet and can struggle
//   S.phase     '' | 'grip' (choose) | 'pull' (struggling) | 'calm' (gives in, cuffed standing) | 'down' (on the ground, cuffed behind)
//   S.secured   the arrest clock of street-life.js (3 s) may run.   S.free: nobody can take hold yet, the officers were just shoved off
//   S.broke     how often the player broke free in this chase.   S.k, S.yaw: how far down the player is, which way they face
//   S.hand()    custody.js takes the player over as they are: { down }
import { lock } from '../life/carried.js';

const { min, max, sin, cos, PI } = Math;
export const FEEL = { choose: 2.6, start: .4, press: .1, gap: .07, solo: .3, star: .05, helper: .26, tired: .1, dazed: 1.7, fall: 1.1, stuck: 1.5 };
/** 붙잡은 쪽이 1초에 되당기는 힘: ★, 거드는 사람, 이미 뿌리친 횟수(지침)마다 는다 */
export const force = (lvl, helpers, broke) => FEEL.solo + FEEL.star * max(0, lvl - 1) + FEEL.helper * min(2, helpers) + FEEL.tired * broke;

const CSS = `#subdue{position:fixed;z-index:44;left:50%;bottom:calc(64px + var(--mb-b,0px));transform:translateX(-50%);width:min(400px,calc(100vw - 32px));box-sizing:border-box;padding:12px 14px;border-radius:14px;
background:var(--task-bg,rgb(10 17 28 / 94%));border:1px solid var(--line-hi,rgb(255 255 255 / 22%));color:var(--task-text,#f6f9fd);font:600 15px/1.35 var(--task-font,"Pretendard Variable",system-ui,sans-serif)}
#subdue[hidden],#subdue [hidden]{display:none!important}#subdue strong{display:block;font-weight:600}#subdue p{margin:2px 0 0;font-size:13px;font-weight:500;color:var(--task-soft,#bfcee1)}
#subdue i{display:block;height:8px;margin-top:10px;border-radius:4px;background:#ffffff26;overflow:hidden}#subdue i b{display:block;height:100%;width:100%;transform-origin:0 50%;background:#ffc861}
#subdue div{display:flex;gap:8px;margin-top:10px}#subdue button{flex:1;min-height:48px;padding:0 10px;border:0;border-radius:10px;background:#ffffff1f;color:inherit;font:inherit;font-size:14px;cursor:pointer;touch-action:manipulation;user-select:none;-webkit-user-select:none}
#subdue button:hover{background:#ffffff33}#subdue button.on,#subdue button:active{background:#ffffff59}#subdue kbd{margin-right:7px;padding:1px 6px;border-radius:5px;background:#ffffff26;font:inherit;font-size:12px}body.mb-touch #subdue kbd{display:none}
body:not(.mb-touch):has(:is(#metro-walk,#bus-walk):not([hidden])) #subdue{bottom:100px}
body.mb-touch #subdue{bottom:calc(22vh + var(--mb-b,0px))}body.mb-touch:not(.mb-land) #subdue{left:16px;right:76px;width:auto;transform:none}body.mb-land #subdue{bottom:calc(20px + var(--mb-b,0px))}
body.mb-touch:not(.mb-land) #subdue.up{top:calc(138px + env(safe-area-inset-top,0px));bottom:auto;right:16px}
body.mb-land #subdue.up{top:calc(52px + env(safe-area-inset-top,0px));bottom:auto;width:min(440px,calc(100vw - 330px));padding:7px 12px 9px}body.mb-land #subdue.up :is(strong,p){display:inline;font-size:12.5px}body.mb-land #subdue.up p{margin-left:8px}body.mb-land #subdue.up i{height:5px;margin-top:6px}
body:has(#subdue:not([hidden])) :is(#nw-here,#use-action){visibility:hidden}`;
// 한 번에 하나뿐인 카드. 키는 제압이 있을 때만 듣는다(Space 뿌리치기, E 따르기)
let el = null, on = null; const KEYS = ['뿌리치기', '순순히 따르기'];
// keys: 두 단추의 글자. 플레이어가 경찰일 때(public/jobs/police.js)는 거꾸로 제압하는 쪽이다
export function panel(o) {
  const D = globalThis.document; if (!D?.body?.append || !D.getElementById) return;
  if (!o) { on = null; if (el) el.hidden = true; return; }
  if (!el) {
    const s = D.createElement('style'); s.textContent = CSS; D.head.append(s);
    el = D.createElement('div'); el.id = 'subdue'; el.setAttribute('role', 'status');
    el.innerHTML = '<strong></strong><p></p><i aria-hidden="true"><b></b></i><div><button type="button"><kbd>Space</kbd><span>뿌리치기</span></button><button type="button"><kbd>E</kbd><span>순순히 따르기</span></button></div>';
    D.body.append(el);
    const [a, b] = el.querySelectorAll('button'), flash = q => { q.classList.add('on'); setTimeout(() => q.classList.remove('on'), 90); };
    const go = (q, k) => { if (!on) return; flash(q); on(k); };
    // 연타: click은 늦으므로 누르는 순간 센다. 키보드로 버튼을 누른 click(detail 0)도 받는다
    for (const [q, k] of [[a, 'pull'], [b, 'give']]) { q.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); go(q, k); }); q.addEventListener('click', e => { e.stopPropagation(); if (!e.detail) go(q, k); }); }
    for (const k of ['mousedown', 'touchstart']) el.addEventListener(k, e => e.stopPropagation(), { passive: true });
    addEventListener('keydown', e => {
      const k = e.code === 'Space' ? 'pull' : e.code === 'KeyE' ? 'give' : '';
      if (!k || !on || el.hidden || e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(D.activeElement?.tagName || '')) return;
      e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) go(k === 'pull' ? a : b, k);
    }, true);
  }
  on = o.onKey || null; el.dataset.line = on ? '' : 1; el.hidden = false; /* 누를 것이 없으면 미니맵 아래 한 줄(ui/messages.js) */ el.classList.toggle('up', !!o.up);
  for (const [q, t] of [['strong', o.title], ['p', o.line]]) { const n = el.querySelector(q); if (n.dataset.k !== t) n.textContent = n.dataset.k = t; }
  const bar = el.querySelector('i'); bar.hidden = o.k == null; if (o.k != null) bar.firstChild.style.transform = `scaleX(${max(0, min(1, o.k)).toFixed(3)})`;
  el.querySelector('div').hidden = !on; el.querySelectorAll('button span').forEach((q, i) => { const t = (o.keys || KEYS)[i]; if (q.dataset.k !== t) q.textContent = q.dataset.k = t; });
}

export function createSubdue({ T, lifeText = k => k, onToast, coll }) {
  const G = () => globalThis.__game || {}, probe = { x: 0, z: 0 };
  let phase = '', t = 0, pull = 0, broke = 0, freeT = -1, pressT = -1, k = 0, c = 0, yaw0 = 0, turn = 0, wait = 0, locked = false, seen = 0, doing = null;
  const pose = d => { const st = G().st; if (!st) return; if (st.doing && st.doing !== doing && st.doing.do !== 'pinned') return; st.doing = doing = d; };
  const drop = () => { const st = G().st; if (st && doing && st.doing === doing) st.doing = null; doing = null; };
  const enter = p => { phase = p; t = 0; if (!locked) lock('subdue', locked = true); };
  function reset() { if (phase) panel(null); if (locked) lock('subdue', locked = false); drop(); phase = ''; t = pull = k = c = wait = 0; }
  function key(what) {
    if (phase !== 'grip' && phase !== 'pull') return;
    if (what === 'give') return enter('calm');
    const now = T(); if (now - pressT < FEEL.gap && now >= pressT) return; pressT = now;
    if (phase === 'grip') { enter('pull'); pull = FEEL.start; }
    pull += FEEL.press;
  }
  // 넘어질 쪽: 앞뒤 1 m가 비어 있는, 지금 보는 쪽에서 가장 가까운 방향
  function way(x, y, z, yaw) {
    for (const d of [0, .5, -.5, 1, -1, PI / 2, -PI / 2, 2.2, -2.2, PI]) {
      const a = yaw + d; let ok = true;
      for (const s of [1, .55, -.85]) { probe.x = x + sin(a) * s; probe.z = z + cos(a) * s; if (coll?.push?.(probe, .2, y + .4)) { ok = false; break; } }
      if (ok) return d;
    }
    return 0;
  }
  function fall(o, from = 0) { enter('down'); k = from; c = 0; yaw0 = G().st?.yaw || 0; turn = from ? 0 : way(o.px, o.py, o.pz, yaw0); }

  function step(dt, o) {
    const st = G().st; if (!o.lvl) { broke = 0; if (phase && (seen -= dt) <= 0) reset(); return ''; } // 체포된 직후에는 custody.js가 이어받을 때까지 그대로 둔다
    seen = .6;
    if (!o.hold) { if (phase) reset(); wait = 0; return ''; }
    if (!phase) {
      if (o.tased) fall(o, 1);                                                      // 이미 쓰러져 있다
      else if (o.able) enter('grip');
      else if ((wait += dt) > FEEL.stuck) enter('calm');                            // 앉아 있거나 자전거 위: 몸싸움 없이
      else return '';
    }
    t += dt;
    let ev = '';
    if (phase === 'grip') { if (t > FEEL.choose) enter('calm'); }
    if (phase === 'pull') {
      pull -= force(o.lvl, o.helpers, broke) * dt;
      if (o.tased) fall(o, 1);
      else if (pull >= 1) { broke++; freeT = T() + FEEL.dazed; reset(); onToast?.(o.guard ? '💨 보안요원을 뿌리쳤습니다' : lifeText('brokeFree')); return 'free'; }
      else if (pull <= 0) { fall(o); ev = 'fall'; }
    }
    if (phase === 'grip') panel({ title: o.guard ? '보안요원이 붙잡았습니다' : '경찰관이 붙잡았습니다', line: o.guard ? '가만히 있으면 경찰이 올 때까지 기다립니다' : '가만히 있으면 순순히 체포됩니다', k: 1 - t / FEEL.choose, onKey: key });
    else if (phase === 'pull') { panel({ title: '몸싸움 중', line: o.helpers ? o.guard ? '보안요원이 더 붙었습니다. 빠르게 눌러 뿌리치세요' : '경찰관이 더 붙었습니다. 빠르게 눌러 뿌리치세요' : '빠르게 눌러 뿌리치세요', k: pull, onKey: key }); pose({ do: 'struggle', still: true, arg: { k: min(1, .35 + pull) } }); }
    else if (phase === 'calm') { panel(o.guard ? { title: '붙잡혀 있습니다', line: '경찰이 오고 있습니다' } : { title: '순순히 체포에 응했습니다', line: '경찰관이 수갑을 채웁니다' }); drop(); }
    else if (phase === 'down') {
      const k0 = k, c0 = c; k = min(1, k + dt / FEEL.fall); if (k >= 1 && t > .9 && !o.guard) c = min(1, c + dt / 1.1);
      if (k0 < 1 && k >= 1) globalThis.__koopSfx?.cue?.('hit_person', .3, o.px, o.pz, { late: true }); if (!c0 && c > 0) globalThis.__koopSfx?.cue?.('cuffs', .6, o.px, o.pz, { late: true, delay: .3 });
      panel({ title: '바닥에 제압되었습니다', line: o.guard ? '경찰이 올 때까지 누르고 있습니다' : '경찰관이 뒤로 수갑을 채웁니다' });
      if (st) st.yaw = yaw0 + turn * min(1, t / .6);
      pose({ do: 'pinned', still: true, lie: true, arg: { k, c } });
    }
    return ev;
  }
  return {
    step, reset,
    get phase() { return phase; }, get secured() { return phase === 'calm' || phase === 'down' && k >= 1; }, get free() { return T() < freeT; },
    get broke() { return broke; }, get k() { return phase === 'down' ? k : 0; }, get pull() { return pull; },
    press: key,
    hand() { const r = { down: phase === 'down' }; reset(); return r; },
    dispose: reset,
  };
}
