// 깃든 하루 (docs/STORY.md): 시민에게 새로 깃드는 순간, 그 사람의 마음 상태(public/npc/psyche.js 모형 추정)와
// 일과(routines.json)로 짧은 장면 하나와 선택지를 보여 준다. 고른 것은 그 사람의 하루에 남는다:
//   나의 생활 활동(koop:act), 외로운 시민의 오늘 외로움 풀기(psyche comfort, 상황판 집계에도 반영), 지갑, 그리고 흔적 한 줄.
//   흔적은 다음에 같은 사람에게 깃들면 보이고, 일과가 바뀌면 그날 뒤에 이어지는 한 줄(f)과 두 번째 장면이 나온다.
// 번들 밖 모듈. 새로 깃들 때 불러온다(시작 카드, 시민으로 살아보기). 카드는 오른쪽에 작게 뜨고 게임을 멈추지 않으며, 계속 물어보기를 끄면(s.q=0) 더 뜨지 않는다. 깃든 동안만 15초에 한 번 npc.life를 읽는다.
// 글: public/data/god/vignettes.json (놀이용 글, 실제 사람이나 통계가 아님)
import { isRestDay } from '../lib/kr-holidays.js';
const D = document, U = p => new URL(p, D.baseURI).href;
const REST = () => isRestDay();
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const day = () => new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);
// 받침에 맞춘 조사: {f}를, {c}가, {f}와, {w}로 처럼 쓰면 이름 끝 글자에 맞게 바꾼다. 영어 화면이면 틀 글을 먼저 사전으로 바꾼다
const JO = { '를': ['를', '을'], '을': ['를', '을'], '가': ['가', '이'], '이': ['가', '이'], '와': ['와', '과'], '과': ['와', '과'], '는': ['는', '은'], '은': ['는', '은'], '로': ['로', '으로'] };
// 영어 화면에서 탈것({tr}: 지하철, 버스)은 문장 가운데면 소문자로 (A packed bus)
const fill = (s, v) => String(window.__i18n?.tr?.(s) ?? s).replace(/\{(\w+)\}(를|을|가|이|와|과|는|은|로)?/g, (_, k, j, at) => {
  let x = String(v[k] ?? ''); if (window.__i18n?.on && x) { x = window.__i18n.tr(x); if (k === 'tr' && at > 0) x = x.toLowerCase(); } if (!j) return x;
  const q = x.charCodeAt(x.length - 1) - 0xAC00, bat = q >= 0 && q < 11172 ? q % 28 : 0;
  return x + JO[j][bat && !(j === '로' && bat === 8) ? 1 : 0];
});
export const CSS = `#god-vg {
  position:fixed; right:14px; z-index:45; box-sizing:border-box;
  width:min(340px,max(268px,44vw),100vw - 28px); padding:12px 14px 9px; border-radius:14px;
  background:rgba(10,13,20,.94); border:1px solid var(--line-hi,#ffffff38);
  color:var(--ink,#f8fafc); box-shadow:0 6px 22px #0004;
  font:500 13px/1.5 "Pretendard Variable",system-ui,-apple-system,sans-serif;
  word-break:keep-all; overflow-wrap:anywhere; overflow:auto; overscroll-behavior:contain;
  scrollbar-width:thin; scrollbar-color:#ffffff50 transparent;
  opacity:0; transition:opacity 160ms;
}
#god-vg.on { opacity:1 }
#god-vg:not(.folded) .vg-tease, #god-vg.folded > :not(.vg-tease) { display:none }
#god-vg.folded {
  width:min(301px,100vw - 24px); padding:0; overflow:hidden;
  --vg-ring:#a8deff;
}
#god-vg button.vg-tease {
  display:flex; width:100%; min-height:57px; gap:10px; padding:9px 12px;
  text-align:left; letter-spacing:-.2px; border-radius:13px;
}
#god-vg .vg-copy { display:grid; flex:1; min-width:0; gap:2px }
#god-vg .vg-copy strong { font-size:11.5px; color:var(--vg-ring); font-weight:750 }
#god-vg .vg-copy small { font-size:11px; font-weight:550; color:var(--ink-2,#cbd5e1); margin-left:8px }
#god-vg .vg-copy small::before { content:""; display:inline-block; width:2px; height:2px; vertical-align:middle; margin-right:7px; background:currentColor; border-radius:50% }
#god-vg .vg-copy > span { display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; text-wrap:pretty }
#god-vg .vg-book { width:34px; height:34px; flex:none; display:grid; place-items:center;
  background:#87ceff11; border-radius:50%; color:var(--vg-ring); position:relative }
#god-vg .vg-book svg { width:18px; height:18px }
#god-vg .vg-book .vg-ring { position:absolute; width:36px; height:36px; transform:rotate(-90deg) }
#god-vg .vg-ring circle:last-child { animation:vg-count var(--d) linear var(--elapsed,0s) forwards }
@keyframes vg-count { to { stroke-dashoffset:100 } }
#god-vg .vg-arrow { width:16px; height:16px; flex:none }
#god-vg .k .vg-fold { padding:5px 0; margin:-5px 0; gap:6px; font:inherit; color:inherit }
#god-vg .k .vg-more { display:none }
body.explore.mb-port #god-vg .k .vg-more {
  display:flex; width:34px; height:34px; margin:-9px -6px -9px 1px; padding:8px; border-radius:50%;
}
body.explore.mb-port #god-vg .vg-more[aria-expanded=true] { background:#a8deff20 }
body.explore.mb-port #god-vg[role=dialog]:has(.vg-more):not(.show-info) :is(.f,.w) { display:none }
#god-vg .vg-fold .vg-arrow { transform:rotate(180deg) }
@media(prefers-reduced-motion:reduce) { #god-vg .vg-ring circle:last-child { animation-timing-function:steps(14,end) } }
#god-vg .k {
  display:flex; align-items:center; gap:7px; color:#a8deff; font-size:12px; font-weight:750;
}
#god-vg .k svg { flex:none; width:16px; height:16px }
#god-vg .t, #god-vg .r { margin:7px 0 0; font-size:14px; line-height:1.5; font-weight:650; text-wrap:pretty }
#god-vg .bk, #god-vg .m { margin:6px 0 0; color:var(--ink-2,#cbd5e1); font-size:12px }
#god-vg .w { margin-top:6px; font-size:12px; font-weight:600; color:#ffdc8e }
#god-vg .wish { display:flex; align-items:flex-start; gap:6px }
#god-vg .wish svg { flex:none; width:14px; height:14px; margin-top:2px }
#god-vg .c {
  display:grid; margin:11px 0 0; border:1px solid var(--line,#ffffff1c);
  background:#ffffff08; border-radius:10px; overflow:hidden;
}
#god-vg button {
  all:unset; box-sizing:border-box; cursor:pointer; min-width:0; padding:7px 10px;
  display:flex; align-items:center; gap:9px; font:650 13px/1.4 "Pretendard Variable",system-ui,sans-serif;
}
#god-vg .c button + button { border-top:1px solid var(--line,#ffffff1c) }
#god-vg button:disabled { cursor:default }
#god-vg button:hover:not(:disabled), #god-vg button:focus-visible { background:#ffffff12 }
#god-vg button:active:not(:disabled) { background:#8fdafa26 }
#god-vg :is(button,summary,input):focus-visible { outline:2px solid #8fdafa; outline-offset:-2px }
#god-vg kbd {
  display:inline-grid; place-items:center; box-sizing:border-box; flex:none; width:20px; height:20px;
  font:700 11px/1 ui-monospace,monospace; color:var(--ink,#f8fafc);
  background:#ffffff0e; border:1px solid var(--line-hi,#ffffff38); border-radius:5px;
}
#god-vg button.s { font-size:11.5px; font-weight:550; color:var(--ink-2,#cbd5e1) }
#god-vg .k .s { margin:-5px -6px -5px auto; padding:6px; border-radius:6px; flex:none }
#god-vg .f { margin-top:6px; display:grid; grid-template-columns:1fr auto; align-items:start;
  color:var(--ink-2,#cbd5e1); font-size:11.5px; font-weight:550 }
#god-vg .f label, #god-vg summary {
  min-height:26px; display:flex; align-items:center; gap:6px; cursor:pointer;
}
#god-vg .f label { grid-column:2; grid-row:1; justify-self:end }
#god-vg .f input { margin:0; width:14px; height:14px; accent-color:#a8deff; cursor:pointer }
#god-vg .f kbd { width:16px; height:16px; font-size:10px }
#god-vg details { grid-column:1/-1; grid-row:1 }
#god-vg summary { list-style:none; width:fit-content }
#god-vg summary::-webkit-details-marker { display:none }
#god-vg summary::after { content:""; width:5px; height:5px; margin:-3px 2px 0; transform:rotate(45deg);
  border:solid currentColor; border-width:0 1.5px 1.5px 0 }
#god-vg details[open] summary::after { transform:rotate(225deg); margin-top:3px }
#god-vg summary:hover, #god-vg details[open] summary { color:#a8deff }
#god-vg .tb { display:block; margin:5px 0 0; height:2px; border-radius:2px; background:#ffffff18; overflow:hidden }
#god-vg .tb::before { content:""; display:block; height:100%; background:#a8deff;
  transform-origin:left; animation:god-vg-t var(--d,14s) linear var(--elapsed,0s) forwards }
@keyframes god-vg-t { to { transform:scaleX(0) } }
@media(prefers-reduced-motion:reduce) {
  #god-vg { transition:none }
  #god-vg .tb::before { animation-timing-function:steps(14,end) }
}
body:not(.mb-touch) #god-vg { --map-space:272px; bottom:var(--map-space); max-height:calc(100dvh - var(--map-space) - 64px) }
@media(max-width:1120px),(max-height:600px) { body:not(.mb-touch) #god-vg { --map-space:212px } }
body.mb-touch #god-vg {
  right:calc(14px + var(--mb-r,0px)); width:min(272px,100vw - 28px); padding:10px 12px 7px;
  top:calc(150px + var(--mb-t,0px)); max-height:calc(100dvh - 460px); touch-action:pan-y;
}
body.mb-touch #god-vg kbd { display:none }
body.mb-touch #god-vg .t, body.mb-touch #god-vg .r { font-size:13px; margin-top:4px }
body.mb-touch #god-vg .w { margin-top:4px }
body.mb-touch #god-vg .c { margin-top:7px }
body.mb-touch #god-vg .c button { min-height:44px; font-size:12.5px }
body.mb-touch #god-vg .f { margin-top:3px }
body.mb-touch #god-vg .f label, body.mb-touch #god-vg summary { min-height:32px }
body.mb-land #god-vg { top:calc(10px + var(--mb-t,0px)); right:calc(274px + var(--mb-r,0px)); max-height:calc(100dvh - 185px) }
body.mb-touch:has(#god-wish:not(.min)) #god-vg { visibility:hidden }
body.photo-mode #god-vg, body.ui-modal #god-vg, body:has(#npc-drawer.open,#ui-menu.open,#ph.on) #god-vg { display:none }`;

let J = null, PY = null, run = null, dismiss;
function discard() {
  dismiss?.();
  D.querySelector('#god-vg:not(.vs)')?.remove(); // 집 앞 카드(visit.js)는 그쪽이 닫는다
}
const NEEDV = new Set(['lonely', 'st_work', 'st_money', 'st_family', 'st_health', 'st_study', 'busy', 'low']);
const god = () => window.__god || { s: {}, sv() {} };
const trace = () => (god().s.t ||= {});

export const asking = () => god().s.q !== 0;
export function setAsking(on) { const g = god(); g.s.q = on ? 1 : 0; g.sv(); if (!on) discard(); }
// 고른 선택은 성격 추정의 상황판단 문항으로 남는다 (public/god/b5.js, 장면 번호와 고른 번호만): s.b.sjt = [[장면 id, 고른 번호], ...]
function record(sid, i, rtMs) {
  const g = god(), b = g.s.b ||= {}, a = b.sjt ||= []; a.push([sid, i]); if (a.length > 400) a.shift(); g.sv();
  // koop.psych.v2: 반응시간(ms)과 피험자 내 RC-Vignette 조건(lo/hi) 함께 기록
  const choiceScore = (() => {
    const [grp, key, idx] = String(sid || '').split('.');
    const b5 = J?.[grp]?.[key]?.[+idx]?.c?.[i]?.b5;
    if (!b5) return null;
    const vals = Object.values(b5).filter(v => typeof v === 'number');
    return vals.length ? vals.reduce((s, v) => s + v, 0) / vals.length : null;
  })();
  import(U('god/psych-v2.js')).then(m => m.recordVignetteResponse({ sid, choice: i, rtMs, choiceScore })).catch(() => {});
  // 3, 10, 25, 50번째 선택에서 성향 리포트 알림을 오른쪽에 작게 (public/god/me.js)
  if ([3, 10, 25, 50].includes(a.length)) setTimeout(() => import(U('god/me.js')).then(m => m.peek()).catch(() => {}), 6500);
}

// 화면 오른쪽에 작게 뜨는 카드. 게임을 멈추지 않고(마우스 잠금, 멈춤 안 함) 시간이 지나면 저절로 닫힌다.
function card(html, choices, onPick, sid, mind = '', summary = '') {
  if (D.querySelector('#god-vg.vs')) return () => {}; // 집 앞 카드(public/god/visit.js)가 떠 있으면 장면은 건너뛴다
  discard();
  const owner = run;
  if (!D.getElementById('god-vg-css')) { const s = D.createElement('style'); s.id = 'god-vg-css'; s.textContent = CSS; D.head.appendChild(s); }
  const ms = choices ? 14000 : 6000;
  const shownAt = performance.now();
  const el = D.createElement('div'); el.id = 'god-vg'; el.setAttribute('role', choices ? 'dialog' : 'status'); el.style.setProperty('--d', ms + 'ms');
  el.innerHTML = html + (choices ? `<div class="c">${choices.map((c, i) => `<button type="button" data-i="${i}" aria-keyshortcuts="${i + 1}"><kbd>${i + 1}</kbd><span translate="no">${esc(c)}</span></button>`).join('')}</div>`
    + `<div class="f">${mind ? `<details><summary>마음 상태</summary>${mind}</details>` : ''}
       <label title="${esc(J.ui.hint)}"><input type="checkbox" checked aria-keyshortcuts="0"><span>${esc(J.ui.ask)}</span><kbd>0</kbd></label></div>` : '') + '<i class="tb" aria-hidden="true"></i>';
  const heading = el.querySelector('.k');
  const title = heading.textContent;
  heading.id = 'vg-title';
  el.setAttribute('aria-labelledby', heading.id);
  heading.insertAdjacentHTML('afterbegin', '<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" fill="none"><path d="M12 6Q8 3 2 4v14q6-1 10 2 4-3 10-2V4q-6-1-10 2v14"/></svg>');
  if (choices) heading.insertAdjacentHTML('beforeend', `<button type="button" class="s" translate="yes" data-i="-1">${esc(J.ui.skip)}</button>`);
  D.body.appendChild(el); requestAnimationFrame(() => open && el.classList.add('on'));
  let open = true;
  const close = () => { if (!open) return; open = false; dismiss = null; clearTimeout(auto); removeEventListener('keydown', kd, true); el.classList.remove('on'); setTimeout(() => el.remove(), 300); };
  const blocked = () => !open || !el.isConnected || !asking() || !owner?.current() ||
    owner.npc.open || D.hidden || !el.getClientRects().length || getComputedStyle(el).visibility === 'hidden';
  const kd = e => {
    if (blocked()) return;
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(D.activeElement?.tagName || '')) return;
    if (e.code === 'Digit0') { e.preventDefault(); e.stopImmediatePropagation(); close(); setAsking(false); return; }
    const i = /^Digit[1-3]$/.test(e.code) ? +e.code[5] - 1 : null;
    if (i == null || i >= choices.length) return;
    e.preventDefault(); e.stopImmediatePropagation();
    // Never submit an unseen decision from a keyboard shortcut.
    if (el.classList.contains('folded')) el.querySelector('.vg-tease').click();
    else pick(i);
  };
  const pick = i => { if (blocked()) return; const rtMs = Math.round(performance.now() - shownAt); close(); if (i >= 0 && sid) record(sid, i, rtMs); onPick?.(i); };
  if (choices) {
    const arrow = '<svg class="vg-arrow" aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" fill="none"><path d="m6 9 6 6 6-6"/></svg>';
    const tease = D.createElement('button'), fold = D.createElement('button');
    tease.type = fold.type = 'button';
    tease.className = 'vg-tease'; fold.className = 'vg-fold';
    const count = fill('선택지 {n}개', { n: choices.length });
    const preview = summary || el.querySelector('.t')?.textContent || '';
    tease.innerHTML = `<span class="vg-book">${heading.querySelector('svg').outerHTML}
      <svg aria-hidden="true" class="vg-ring" viewBox="0 0 36 36" fill="none" stroke-width="1.5">
        <circle cx="18" cy="18" r="16.5" stroke="#ffffff28"/>
        <circle cx="18" cy="18" r="16.5" stroke="currentColor" pathLength="100" stroke-dasharray="100"/>
      </svg></span><span class="vg-copy"><strong><span>${esc(title)}</span><small>${esc(count)}</small></strong>
      <span translate="no">${esc(preview)}</span></span>${arrow}`;
    fold.innerHTML = `${heading.querySelector('svg').outerHTML}<span>${esc(title)}</span>${arrow}`;
    heading.replaceChildren(fold, heading.querySelector('.s'));
    const more = D.createElement('button');
    more.type = 'button'; more.className = 'vg-more';
    more.setAttribute('aria-label', fill('더보기', {}));
    more.setAttribute('aria-expanded', 'false');
    more.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><circle cx="4" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="20" cy="12" r="2"/></svg>';
    more.onclick = () => more.setAttribute('aria-expanded', String(el.classList.toggle('show-info')));
    heading.append(more);
    el.prepend(tease);
    const setFolded = folded => {
      el.style.setProperty('--elapsed', (shownAt - performance.now()) + 'ms');
      el.classList.toggle('folded', folded);
      el.scrollTop = 0;
      el.setAttribute('role', folded ? 'group' : 'dialog');
      tease.setAttribute('aria-expanded', String(!folded));
      fold.setAttribute('aria-expanded', String(!folded));
    };
    setFolded(true);
    tease.onclick = e => {
      if (blocked()) return;
      setFolded(false);
      if (!e.detail) fold.focus({ preventScroll:true });
    };
    fold.onclick = e => {
      setFolded(true);
      if (!e.detail) tease.focus({ preventScroll:true });
    };
    addEventListener('keydown', kd, true);
    const details = el.querySelector('details');
    if (details) details.ontoggle = () => {
      // A short screen can leave the newly expanded text below the scroll port.
      el.scrollTop = details.open ? el.scrollHeight : 0;
    };
    el.onclick = e => { const b = e.target.closest('[data-i]'); b && pick(+b.dataset.i); };
    el.querySelector('.f input').onchange = e => { if (!blocked() && !e.target.checked) setAsking(false); };
  } else el.style.pointerEvents = 'none';
  const auto = setTimeout(close, ms); // 고르지 않고 지나가면 아무것도 바꾸지 않는다
  dismiss = close;
  return close;
}
const G = () => window.__game;

// 이 사람의 하루를 채울 낱말: 이름, 나이, 직업, 동네, 집, 일터, 쉬는 곳, 친구, 동료, 이웃, 다음 일정
function vars(n, npc, h) {
  const rel = k => { const r = (n.rel || []).find(x => x[1] === k); return r && npc.who?.(r[0])?.displayName; };
  const a = n.anchors || {}, nx = n.plan?.find(r => r[0] > h && r[2] !== 'home_rest');
  const c = rel('c'), nb = rel('n');
  return {
    n: n.displayName, a: n.age, o: n.occupation, g: n.districtShort || '', h: a.home?.label || '집', w: a.work?.label || a.home?.label || '일터', l: a.leisure?.label || '동네 공원',
    f: rel('f') || '오랜 친구', c: c ? c + ' 씨' : '옆자리 동료', nb: nb ? nb + ' 씨' : '옆집 이웃',
    nx: nx ? `${Math.floor(nx[0])}:${String(Math.round(nx[0] % 1 * 60)).padStart(2, '0')} ${J.ak[nx[2] === 'lunch_local' && nx[0] >= 16 ? 'dinner_local' : nx[2] === 'lunch_local' && nx[0] < 10 ? 'breakfast_local' : nx[2]] || J.ak[nx[2]] || ''}` : J.ak.home_rest,
    tr: J.tr[(n.uuid.charCodeAt(0) || 0) % J.tr.length],
  };
}
// 장면에 h: [시작, 끝] 시각이 있으면 그 사람 시계가 그 사이일 때만 고른다 (끝이 작으면 자정을 넘긴다). 맞는 장면이 없으면 시각 없는 장면만, 그것도 없으면 고르지 않는다
// wd: 1이면 일하는 날(평일)만, 0이면 쉬는 날(주말, 공휴일, public/lib/kr-holidays.js)만. 출근길 장면이 일요일에 뜨지 않게
// mo: [시작 달, 끝 달] (끝이 작으면 해를 넘김, 12월~1월 송년회 같은 철 장면)
const MON = () => new Date(Date.now() + 9 * 36e5).getUTCMonth() + 1, inMo = m => { const x = MON(); return m[0] <= m[1] ? x >= m[0] && x <= m[1] : x >= m[0] || x <= m[1]; };
const atHour = (s, hr) => (s.mo == null || inMo(s.mo)) && (s.wd == null || s.wd === +!REST()) && (!s.h || (s.h[0] <= s.h[1] ? hr >= s.h[0] && hr < s.h[1] : hr >= s.h[0] || hr < s.h[1]));
const pickOne = (a, n, salt, hr) => { const c = hr == null ? a : a?.filter(s => atHour(s, hr)); return c?.length ? c[((n.uuid.charCodeAt(1) || 0) + salt) % c.length] : null; };

// 선택 하나의 결과: 생활 활동, 외로움 풀기, 지갑, 흔적
async function apply(me, ch, v, kick) {
  const n = me.n;
  const fx = ch.fx || {};
  if (fx.act) dispatchEvent(new CustomEvent('koop:act', { detail: { fx: fx.act, u: n.uuid, n: n.displayName } }));
  if (fx.comfort && PY) PY.comfort(n);
  let paid = 0;
  // A completed wish is the day's remembered event. Keep the immediate
  // response to this choice without replacing that memory or its epilogue.
  if (ch.e && god().s.w?.[n.uuid] !== day()) {
    me.e = fill(ch.e, v);
    const t = trace(); t[n.uuid] = [day(), me.e]; const k = Object.keys(t); if (k.length > 300) delete t[k[0]]; god().sv();
  }
  if (fx.won) paid = await G()?.ensureQuests?.().then(q => me.current() && q.addWon(fx.won) ? fx.won : 0, () => 0) || 0;
  if (me.current() && asking()) result(kick, ch, v, paid);
}
function result(kick, ch, v, paid) {
  card(`<div class="k">${esc(kick)}</div><p class="r" translate="no">${esc(fill(ch.r, v))}</p>${paid ? `<div class="w">${esc(fill(J.ui.won, { m: paid.toLocaleString() }))}</div>` : ''}`);
}

async function loadContext() {
  J ||= await fetch(U('data/god/vignettes.json')).then(r => r.json());
  PY ||= await import(U('npc/psyche.js')).then(m => m.load(D.baseURI)).catch(() => null);
}

const situation = st => st ? (st.r.relief && st.p.lonely ? 'relief' : st.t.sit) : 'ok';

// Read the wish without starting a story, tracking progress or attaching HUD controls.
export async function previewWish(n, npc, hr) {
  if (!n?.plan || n.age < 19 || !asking()) return null;
  const [W] = await Promise.all([import(U('god/wish.js')), loadContext()]);
  if (npc.life?.n !== n || !asking()) return null;
  return W.preview({ n, npc, hr, sit: situation(PY?.state(n)), v: vars(n, npc, hr), fill });
}

/** 새로 깃든 순간. n: 시민 객체. h: 그 사람 시계(시) */
export async function start(n, h) {
  if (!n || !n.plan || n.age < 19 || !asking()) return;
  const npc = await G()?.ensureNpc?.(), life = npc?.life;
  if (life?.n !== n || run?.life === life) return;
  await loadContext();
  if (npc.life !== life || run?.life === life || !asking()) return;
  run?.stop();
  const k0 = npc.life?.k || '', hr = h ?? (parseFloat(k0) || 12), v = vars(n, npc, hr);
  const st = PY ? PY.state(n) : null, sit = situation(st);
  const prev = trace()[n.uuid], today = prev?.[0] === day();
  // The same citizen can be entered twice. Bind to this specific life,
  // including the time while the wish module is still loading.
  let tm;
  const me = { n, npc, life, k: k0, t0: Date.now(), beats: 0, f: null, e: null,
    current: () => run === me && npc.life === life,
    stop() { clearInterval(tm); if (run === me) { run = null; discard(); } } };
  run = me;
  // 오늘의 소원(wish.js): 마음 상태에 맞는 소원 하나. 플레이어가 세상에서 직접 해 주면 이루어지고, 떠난 뒤 한 줄에도 남는다
  const ws = await import(U('god/wish.js')).then(W => me.current() && W.start({ n, sit, v, npc, fill, hr, onDone: e => { me.e = e; } })).catch(() => null);
  if (!me.current() || !asking()) return me.stop();
  const title = `<div class="k">${esc(J.ui.k0)}</div>`;
  const mind = `<div class="m"><span>${esc(J.ui.mind)}</span>: <span translate="no">${esc(fill(J.mind[sit] || J.mind.ok, v))}</span>${st ? `, <span>삶의 만족</span> ${st.p.ls}/10` : ''}</div>`
    + (NEEDV.has(sit) && PY?.why ? ((y) => y.length ? `<div class="m"><span>${esc(J.ui.why)}</span>: <span translate="no">${esc(y.map(x => window.__i18n?.tr?.(x) ?? x).join(', '))}</span></div>` : '')(PY.why(n)) : '');
  const context = (prev ? `<div class="bk" translate="no">${esc(fill(J.ui.back, { ...v, e: prev[1] }))}</div>` : '')
    + (ws ? `<div class="w wish"><svg viewBox="0 0 24 24" fill="currentColor" role="img" aria-label="${esc(J.ui.wish)}"><path d="M12 1.5 15.3 8l7.2 1-5.2 5.1 1.3 7.3-6.6-3.5-6.6 3.5 1.3-7.3L1.5 9l7.2-1z"/></svg><span translate="no">${esc(ws)}</span></div>` : '');
  // 오늘 이미 이 사람의 아침 장면을 골랐으면 다시 묻지 않는다
  const ok = J.open[sit] ? sit : sit === 'relief' ? 'fine' : 'ok', sc = !today && pickOne(J.open[ok], n, 0, hr);
  if (sc) card(title + `<p class="t" translate="no">${esc(fill(sc.t, v))}</p>` + context, sc.c.map(c => fill(c.l, v)), async i => {
    const ch = sc.c[i]; if (!ch) return;
    me.f = ch.f; await apply(me, ch, v, J.ui.k0);
  }, `open.${ok}.${J.open[ok].indexOf(sc)}`, mind, sc.preview && fill(sc.preview, v));
  else if (prev || ws) card(title + mind + context);
  // 깃든 동안: 15초에 한 번 일과가 바뀌었는지만 본다. 떠나면 에필로그 한 줄.
  tm = setInterval(() => {
    const L = npc.life;
    if (!me.current()) { me.stop(); if (asking() && !L?.n) card(`<div class="k">${esc(J.ui.k2)}</div><p class="r" translate="no">${esc(fill(J.ui.left, { ...v, e: me.e || J.ui.none }))}</p>${me.f ? `<div class="bk" translate="no">${esc(fill(me.f, v))}</div>` : ''}`); return; } // 다음 장면 전에 떠나도 고른 일의 뒷이야기(f)는 보여 준다
    // 하루 일기 (god/night.js): 그 사람 시계가 밤 10시를 넘기면 오늘을 한 장으로 끝맺는다
    { const hc = G()?.clockH?.(); if (hc >= 22 || hc < 4) { const r = n.plan?.find(x => x[0] >= 5 && x[2] !== 'home_rest'), tom = r && J.ak[r[2]] ? [`${Math.floor(r[0])}:${String(Math.round(r[0] % 1 * 60)).padStart(2, '0')}`, J.ak[r[2] === 'lunch_local' && r[0] < 10 ? 'breakfast_local' : r[2]]] : null; import(U('god/night.js')).then(Nt => Nt.check(n, sit, tom)).catch(() => {}); return; } }
    if (!me.k) { me.k = L.k; return; }
    if (D.hidden || npc.open || D.body.classList.contains('ui-modal') || !asking() || D.getElementById('god-vg') || me.beats >= 2 || L.k === me.k || Date.now() - me.t0 < (me.beats ? 18e4 : 9e4)) return;
    me.k = L.k;
    const hh = parseFloat(L.k) || 12, ak = String(L.k).replace(/^[\d.]+/, ''), key = /exercise|hike|dog/.test(ak) ? 'outdoor' : ak === 'home_rest' && hh < 19 ? '' : ak === 'lunch_local' && (hh < 10 || hh >= 16) ? '' : ak; // 점심 장면은 점심때만
    const b = key && pickOne(J.beat[key], n, me.beats + 1, hh); if (!b) return;
    me.beats++; me.t0 = Date.now();
    const v2 = vars(n, npc, hh), when = `${Math.floor(hh)}:${String(Math.round(hh % 1 * 60)).padStart(2, '0')}`, kick = fill(J.ui.k1, { t: when, n: n.displayName });
    const fol = me.f ? `<div class="bk" translate="no">${esc(fill(me.f, v2))}</div>` : ''; me.f = null;
    card(`<div class="k" translate="no">${esc(kick)}</div>${fol}<p class="t" translate="no">${esc(fill(b.t, v2))}</p>`, b.c.map(c => fill(c.l, v2)), async i => {
      const ch = b.c[i]; if (!ch) return;
      await apply(me, ch, v2, kick);
    }, `beat.${key}.${J.beat[key].indexOf(b)}`);
  }, 15e3);
}
