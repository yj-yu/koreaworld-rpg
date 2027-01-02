// 작은 옆 카드(깃든 하루 장면, 성격 문항, 리포트 알림, 도시 퀴즈, 오늘의 소원)를 손가락이나 마우스로 끌어 옮기고 그 자리를 기억한다.
// 폰에서는 카드를 훨씬 작게 줄이고, 긴 장면 글은 세 줄만 보이다가 누르면 펼친다.
// 카드 코드는 건드리지 않는다: body에 붙는 카드를 MutationObserver로 보고 처음 나타날 때 한 번 손잡이를 단다.
// 번들 밖 모듈. index.html 권능 스크립트가 시작 뒤 한 번 불러온다. 프레임 코드 없음.
const D = globalThis.document, KEY = 'seoulworld-rpg.dock.v1';
// 카드 id -> 위치 묶음 (같은 묶음은 같은 자리를 쓴다)
const CARDS = { 'god-vg': 'q', 'god-q': 'q', 'god-me-peek': 'q', 'city-quiz': 'q', 'god-wish': 'w' };
let S = {}; try { S = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch {}
const sv = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
const cl = (v, a, b) => Math.max(a, Math.min(Math.max(a, b), v));

/** 좁은 화면(모바일)에서도 카드가 화면 밖이나 음수 좌표로 밀리지 않도록 안전하게 클램프한다 */
export function clampDockPos(x, y, cardW, cardH, viewW, viewH) {
  const vw = Math.max(1, Number.isFinite(viewW) ? viewW : 390), vh = Math.max(1, Number.isFinite(viewH) ? viewH : 844);
  const cw = Math.max(0, Number.isFinite(cardW) ? cardW : 0), ch = Math.max(0, Number.isFinite(cardH) ? cardH : 0);
  const nx = Number.isFinite(x) ? x : 4, ny = Number.isFinite(y) ? y : 4;
  return [cl(nx, 4, vw - cw - 4), cl(ny, 4, vh - Math.min(ch, vh * .6) - 4)];
}

const CSS = `
@font-face{font-family:KoopActivity;src:url("ui/activity-icons.woff") format("woff");font-display:swap;unicode-range:U+1FA81,U+1FA9D,U+1FAA2,U+1FAA8,U+1FAB6-1FAB7,U+1FAE7}
#ui-nearby, #ui-nearby > div > [id] button{font-family:KoopActivity,Pretendard Variable,system-ui,sans-serif}
body:has(#ui-nearby[open],#journey-yut-board.on) :is(#life-pill,.gov-chip,#toast,#god-q,#god-vg,#god-wish,#ph-nav,.nw-here,#ui-tips,#city-banner){visibility:hidden!important}
body:has(#ui-nearby[open]) #ui-nearby{z-index:27}
/* 29차 비평: 폰 왼쪽 줄 카드는 장소 묶음(--plan-b: 장소 카드, 목표 줄, Follow, 펼친 카드, public/ui/exploration.js) 아래에서 시작한다.
   묶음이 화면 55%를 넘게 덮으면(가로 폰에서 카드를 펼친 때) 잠시 숨기고, 카드를 접으면 그 자리로 돌아온다 */
body.mb-touch #ui-nearby:not([open]){top:max(44%,calc(var(--plan-b,0px) + 8px))}
body.mb-port #ui-nearby[open]{top:calc(var(--plan-b,58px) + 8px)}
html body.explore.mb-land #ui-nearby[open]{left:max(calc(50% - 160px),calc(var(--plan-r,0px) + 8px));transform:none}
body.mb-port #ui-nearby[open] > div{max-height:max(132px,calc(100dvh - var(--plan-b,58px) - 300px))}
body.mb-port #journey-radio{top:max(calc(200px + var(--mb-t,0px)),calc(var(--plan-b,0px) + 8px))!important;max-height:30dvh;overflow:hidden}
html body.explore.mb-port #city-quiz{top:max(calc(var(--follow-y,var(--hud-top)) + 12px),calc(var(--plan-b,0px) + 8px))!important}
body.mb-touch.plan-tall #ui-nearby:not([open]),body.mb-touch.plan-tall:has(#hud.xp) :is(#journey-radio,#city-quiz){visibility:hidden!important}
/* 저사양 안내 창도 장소 묶음 아래에서 (펼친 카드의 생각 줄을 덮었다). 낮은 가로 화면에서 카드가 길면 오른쪽으로, 그동안 접힌 소원은 잠시 숨김 */
body.mb-touch #ui-lite{top:max(40%,calc(var(--plan-b,0px) + 8px))}
body.mb-land #ui-lite{left:max(calc(50% - 200px),calc(var(--plan-r,0px) + 8px));transform:none;width:min(400px,calc(100vw - var(--plan-r,0px) - 20px - var(--mb-r,0px)))}
body.mb-land.plan-tall #ui-lite{top:calc(8px + var(--mb-t,0px))}
/* 30차: 폰에서는 작게 (자리는 public/ui/menu.js placeLite가 위 막대, 사람 알약, 첫 안내, 장소 묶음을 피해 고른다) */
body.mb-touch #ui-lite.lite-m{padding:9px 11px;font-size:12.5px;line-height:1.4;width:min(340px,calc(100vw - 24px));border-radius:12px}
body.mb-touch #ui-lite.lite-m p{margin:0 0 7px}
body.mb-touch #ui-lite.lite-m .ui-b{padding:6px 10px;min-height:44px;font-size:12.5px}
/* 29차: 가로 폰 알림 기본 자리(왼쪽 위)는 장소 카드 줄과 같은 높이라 'Bujeon 2-dong' 글을 덮었다. 카드 오른쪽으로 */
html body.mb-land:not(#_r29c) #toast{left:calc(var(--plan-r,0px) + 8px)!important;max-width:min(420px,calc(100vw - var(--plan-r,0px) - 186px - var(--mb-r,0px)))!important}
/* 도시 퀴즈는 폰 화면의 20% 안: 보기를 한 줄에 나란히, 여백을 줄인다 (세로 폰 234x317, 29%였다) */
html body.explore.mb-touch #city-quiz{padding:8px 10px 7px;max-height:min(32dvh,calc(100dvh - var(--plan-b,0px) - 16px))}
html body.explore.mb-land #city-quiz{max-height:54dvh}
body.mb-touch #city-quiz .qz-q{margin:2px 0 6px;font-size:12.5px;line-height:1.35}
body.mb-touch #city-quiz .qz-o{display:grid;grid-template-columns:repeat(auto-fit,minmax(64px,1fr));gap:5px}
body.mb-touch #city-quiz .qz-o button{padding:5px 7px;min-height:34px;justify-content:center}
body.mb-touch #city-quiz .qz-f{margin-top:3px}
body.mb-touch:has(#toast[style*='opacity: 1']) #ui-nearby:not([open]){visibility:hidden}
body.mb-touch #ui-nearby:has(#journey-skip.on) summary,
body.mb-touch #ui-nearby #journey-skip button{min-height:44px}
#ui-nearby #journey-skip button:disabled{cursor:default;opacity:.75}
body.mb-touch #ui-nearby[open]>div:has(>#journey-skip.on.casting)>:not(#journey-skip){display:none!important}
#journey-post:not(.on){display:none}
#journey-post.on{padding:8px 12px;border-radius:10px}
#journey-post button{font:inherit;color:#fff;background:#28579d;cursor:pointer;border:none;border-radius:9px;padding:5px 10px}
/* 9차: 세로 폰에서 하루 장면 카드가 뜬 14초 동안은 그 카드 하나만: 안내(일시 정지, public/ui/menu.js)와 가까운 시민 줄은 잠시 숨김 (펼친 소원은 장면 카드를 숨기는 기존 규칙) */
body.mb-port:has(#god-vg) :is(#ui-coach,#npc-pill){visibility:hidden!important}
.sd-on{touch-action:none;cursor:grab}.sd-on.sd-drag{cursor:grabbing;transition:none!important;box-shadow:0 0 0 2px #8fdafa,0 12px 30px #000a!important}
.sd-on .sd-grip{position:absolute;top:3px;left:50%;width:26px;height:3px;margin-left:-13px;border-radius:2px;background:#ffffff38;pointer-events:none}

body.mb-touch #god-vg{max-height:calc(100vh - 460px)!important;max-height:calc(100dvh - 460px)!important;overflow:auto!important}body.mb-land #god-vg{max-height:calc(100vh - 185px)!important;max-height:calc(100dvh - 185px)!important}
/* 세로 화면에서 줄바꿈된 안내문과 소원 사이만 쓴다. 앵커를 못 읽을 때는 여러 줄의 여백을 잡는다. */
body.mb-touch.mb-port #god-vg{
  --vg-top:calc(var(--mb-t,0px) + max(var(--vg-head,150px),var(--vg-tip,0px)));
  --vg-bottom:calc(env(safe-area-inset-bottom,0px) + max(var(--vg-foot,310px),var(--vg-wish,0px)));
  touch-action:pan-y;overscroll-behavior:contain;
  top:var(--vg-top);
  max-height:max(36px,calc(100dvh - var(--vg-top) - var(--vg-bottom)))!important
}
body.mb-port :is(#god-vg,#god-wish.framing) .sd-grip{pointer-events:auto;touch-action:none}
body.mb-port :is(#god-vg,#god-wish.framing) .sd-grip::after{content:"";position:absolute;inset:-3px -18px -10px}
body.mb-port:has(#nw-pill:not([hidden])) #god-vg{--vg-head:180px;--vg-foot:324px}
body.mb-port:has(#toast[style*="opacity: 1"]) #god-vg{--vg-tip:calc(180px + var(--mb-wanted,0px))}
/* A jump can unlock a power before the shared exploration HUD has mounted. */
body.mb-port:has(#god-wake) #god-vg{--vg-tip:calc(var(--mb-stack,58px) - var(--mb-t,0px) + var(--mb-nav,0px) + var(--wake-height,104px) + 8px)}
body.mb-port:has(#god-wish.min) #god-vg{--vg-wish:346px}
@supports (max-height:anchor-size(height)){
  body.mb-port #toast{anchor-name:--vg-toast}
  body.mb-port #god-wake{anchor-name:--vg-wake}
  body.mb-port #god-vg{--wake-height:anchor-size(--vg-wake height,104px)}
  body.mb-port #god-wish.min{anchor-name:--vg-chip}
  body.mb-port:has(#toast[style*="opacity: 1"]) #god-vg{--vg-tip:calc(58px + var(--mb-wanted,0px) + anchor-size(--vg-toast height,114px) + 8px)}
  body.mb-port:has(#god-wish.min) #god-vg{--vg-wish:calc(274px + anchor-size(--vg-chip height,64px) + 8px)}
}
body.mb-touch #god-vg.vs .k{font-size:9.5px!important}
body.mb-touch #god-vg.vs .m,body.mb-touch #god-vg.vs .bk,body.mb-touch #god-vg.vs .w{font-size:9.5px!important;margin-top:2px!important;padding:3px 6px!important}
body.mb-touch #god-vg.vs .w{display:none!important}body.mb-touch #god-vg.vs .m{padding:0!important;display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden}
body.mb-touch #god-vg.vs .t,body.mb-touch #god-vg.vs .r{font-size:11px!important;margin:4px 0 0!important;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
body.mb-touch #god-vg.vs.sd-open .t,body.mb-touch #god-vg.vs.sd-open .r,body.mb-touch #city-quiz.sd-open .qz-q{-webkit-line-clamp:unset;display:block}
body.mb-touch #god-vg.vs .c{gap:3px!important;margin-top:5px!important}body.mb-touch #god-vg.vs button{padding:4px 7px!important;font-size:10.5px!important;gap:5px!important;border-radius:7px!important}
body.mb-touch #god-vg.vs button kbd,body.mb-touch #god-vg.vs .f .h,body.mb-touch #god-q .f span{display:none!important}
body.mb-touch #god-vg.vs .f{margin-top:3px!important;font-size:9.5px!important}
body.mb-touch #god-me-peek p{display:none}

body.mb-touch #god-wish:not(.framing){font-size:10.5px!important;padding:4px 9px!important;max-width:48vw!important}
/* 낮은 가로 화면의 소원은 오른쪽 장면 카드 앞에서 줄바꿈한다. */
body.mb-land #god-wish.min{max-width:min(300px,36vw)!important}
/* 28차 비평: 세로 폰 운전 중 접힌 소원(Today's wish)이 속도판 위 13 px를 덮었다. 속도판이 뜨면 한 줄 위로 */
body.mb-port:has(#speed[style*="block"]) #god-wish.min{bottom:calc(env(safe-area-inset-bottom,0px) + 296px)!important}
/* 32차 비평: 세로 폰 접힌 소원 칩이 스틱 자리 안(12,503)에 있어 걷으려던 엄지가 칩을 끌었다. 왼쪽 칸 접힌 일 줄 밑(일이 없으면 장소 카드 밑)에 고정하고 끌지 않는다 (아래 down, place).
   운전 중에는 왼쪽 끝 차 단추 줄(#mb-ctx) 오른쪽으로 비킨다. 첫 안내는 글을 눌러도 스틱이 받도록 단추만 누른다 */
html body.explore.mb-port #god-wish.min{top:calc(var(--col-top,calc(var(--follow-y,var(--hud-top,150px)) + 12px)) + var(--col-q,0px))!important;bottom:auto!important;left:var(--edge-x)!important;right:auto!important;transform:none!important;max-width:calc(46vw - var(--edge-x,12px) - 6px)!important}
html body.explore.mb-port:has(#speed[style*="block"]) #god-wish.min{left:calc(var(--edge-x,12px) + 54px)!important;max-width:calc(46vw - var(--edge-x,12px) - 60px)!important}
body.mb-touch #life-pill::before{content:'';position:absolute;inset:-8px 0}
body.mb-touch #ui-coach{pointer-events:none}body.mb-touch #ui-coach :is(button,a,[role=button]){pointer-events:auto}
/* 32차 비평: 가로 폰 첫 안내가 화면 가운데라 오른쪽 시점 단추(#mb-ctx)를 반쯤 가렸다. 오른쪽 조작부 몫만큼 왼쪽으로 */
@media(min-width:801px){body.mb-land #ui-coach.open{left:calc(50% - 68px + (var(--mb-l,0px) - var(--mb-r,0px)) / 2)}}
/* 소원을 읽는 동안 생각은 장소 카드에 남겨 두고, 질문은 남은 응답 시간과 함께 보류한다. */
body.mb-touch:has(#god-wish:not(.min)) :is(#npc-life,#god-q){visibility:hidden!important}
/* 질문은 역의 결제, 가게의 상호작용과 장소 설명을 읽는 동안 시간을 쓰지 않는다. */
body.mb-touch:has(.ci-prompt[style*="block"],#hud.xp) #god-q{visibility:hidden!important}
/* Keep the question off the wish, stick and context buttons in landscape. */
body.mb-land #god-q {
  --question-left:max(50vw - 136px,min(316px,36vw + 16px));
  left:calc(var(--mb-l,0px) + var(--question-left))!important;
  max-width:calc(100vw - var(--question-left) - 16px - var(--mb-l,0px) - var(--mb-r,0px))!important;
  transform:none!important;
}
body.mb-land:not(.road-drive,.nearby-mode):has(#mb-ctx > button:not([hidden], [style*="display: none"])) #god-q {
  --question-left:clamp(138px,100vw - 446px,min(316px,36vw + 16px));
  max-width:max(148px,100vw - var(--question-left) - 274px - var(--mb-l,0px) - var(--mb-r,0px))!important;
}
body.mb-land #god-q .c {flex-wrap:wrap}
body.mb-land #god-q .sd-grip{pointer-events:auto;touch-action:none}
body.mb-land #god-q .sd-grip::after{content:"";position:absolute;inset:-3px -18px -10px}
body:has(#koop-me) #npc-prompt{visibility:hidden!important}
body.mb-touch #hud.xp #near{white-space:normal;overflow-wrap:anywhere}
/* 낮은 가로 화면에서는 알림을 양쪽 조작부 사이, 탑승 버튼 아래의 첫 안내 자리로 보낸다. */
@media(min-width:740px) and (max-height:420px){
  /* Leave the joystick and the context column free even for long citizen names. */
  body.mb-land #npc-prompt {
    left:calc(50% - 68px + (var(--mb-l,0px) - var(--mb-r,0px)) / 2);
    box-sizing:border-box;max-width:calc(100vw - 424px - var(--mb-l,0px) - var(--mb-r,0px));
    white-space:normal;overflow-wrap:anywhere;line-height:1.25;padding:6px 10px
  }
  /* The wish already scrolls. Reserve two lines above the transit action. */
  body.mb-land:has(#npc-prompt[style*="block"]) #god-wish:not(.min){
    box-sizing:border-box;max-height:calc(100dvh - 238px - var(--mb-t,0px) - var(--mb-b,0px))
  }
  /* Override the expanded citizen HUD top inset in npc.css. Bottom stays fixed. */
  /* 24차: 차, 비행 중 알림 자리(가운데 위, exploration.css)의 translateX(-50%)가 남아 왼쪽 화면 밖으로 나갔다. 그때는 이 자리를 쓰지 않는다 */
  body.mb-land:has(#npc-life-btn):not(:has(#speed[style*="block"])):has(#hud.xp #hud-me) #toast,
  body.mb-land:has(#npc-life-btn):not(:has(#speed[style*="block"])):has(#hud.xp) #toast,
  body.mb-land:has(#npc-life-btn):not(:has(#speed[style*="block"])):not(:has(#hud.xp)) :is(#toast,.nw-here){
    top:auto!important;bottom:calc(4px + var(--mb-b,0px))!important;left:calc(144px + var(--mb-l,0px))!important;transform:none!important;translate:none!important;
    max-width:min(420px,calc(100vw - 426px - var(--mb-l,0px) - var(--mb-r,0px)))!important;
    font-size:12px;line-height:1.28;padding:5px 10px
  }
  body.mb-land:has(#npc-life-btn):has(#toast[style*="opacity: 1"]) #ui-coach{visibility:hidden!important}
  /* 29차: 펼친 장소 카드가 화면 아래까지 내려오면 알림이 카드 글(나이, 직업)을 덮었다. 카드 오른쪽으로 비킨다 */
  html body.mb-land.plan-tall:has(#npc-life-btn):not(:has(#speed[style*="block"])):not(#_r29a):not(#_r29b) :is(#toast,.nw-here){
    left:max(calc(144px + var(--mb-l,0px)),calc(var(--plan-r,0px) + 8px))!important;
    max-width:min(420px,calc(100vw - 290px - max(calc(144px + var(--mb-l,0px)),var(--plan-r,0px)) - var(--mb-r,0px)))!important
  }
}`;

const pinned = el => el.id === 'god-wish' && D.body.classList.contains('mb-port'); // 32차: 세로 폰 소원 칩은 CSS 자리 그대로 (스틱 자리 밖)
function place(el, g) {
  const p = S[g]; if (!p) return;
  if (pinned(el)) { for (const k of ['left', 'top', 'right', 'bottom', 'transform', 'translate', 'scale']) el.style.removeProperty(k); return; }
  const r = el.getBoundingClientRect(), [x, y] = clampDockPos(p[0] * innerWidth, p[1] * innerHeight, r.width, r.height, innerWidth, innerHeight);
  for (const [k, v] of [['left', x + 'px'], ['top', y + 'px'], ['right', 'auto'], ['bottom', 'auto'], ['transform', 'none'], ['translate', 'none'], ['scale', 'none']]) el.style.setProperty(k, v, 'important');
}

function hook(el) {
  const g = CARDS[el.id]; if (!g || el.dataset.sd) return;
  el.dataset.sd = 1; el.classList.add('sd-on');
  if (!el.querySelector('.sd-grip')) { const gr = D.createElement('i'); gr.className = 'sd-grip'; el.appendChild(gr); }
  place(el, g); requestAnimationFrame(() => place(el, g));
  // 폰: 줄인 장면 글을 누르면 펼친다
  el.addEventListener('click', e => { if (e.target.closest('.t,.r,.qz-q')) el.classList.toggle('sd-open'); });
}
const SEL = Object.keys(CARDS).map(k => '#' + k).join(',');
// 끌기: window 캡처 단계에서 받는다 (다른 터치 처리가 전파를 멈춰도 카드 끌기는 동작하도록).
// 손가락은 touch 이벤트(좌표가 확실함), 마우스와 펜은 pointer 이벤트로 받는다.
let drag = null;
function cancelDrag() {
  if (!drag) return;
  drag.el.classList.remove('sd-drag');
  drag = null;
}
function down(target, x, y, id) {
  const el = target?.closest?.(SEL); if (!el || !el.dataset.sd || pinned(el) || /^(INPUT|SELECT|TEXTAREA)$/.test(target.tagName)) return;
  // 폰에서 선택지나 소원이 아래로 넘치면 본문은 스크롤하고 손잡이로만 옮긴다.
  if (id[0] === 't' && (el.matches('#god-vg,#god-wish.framing,#city-quiz,#god-q') ||
      ((el.id === 'god-wish' || el.id === 'god-q') && D.body.classList.contains('mb-land'))) &&
      !target.closest('.sd-grip') && el.scrollHeight > el.clientHeight) return;
  const r = el.getBoundingClientRect(); drag = { el, g: CARDS[el.id], id, sx: x, sy: y, ox: r.left, oy: r.top, moved: false };
}
function move(e, x, y, id) {
  const d = drag; if (!d || id !== d.id) return;
  const dx = x - d.sx, dy = y - d.sy;
  if (!d.moved && Math.hypot(dx, dy) < 7) return;
  if (!d.moved) { d.moved = true; d.el.classList.add('sd-drag'); }
  if (e.cancelable) e.preventDefault(); e.stopImmediatePropagation(); // 화면 둘러보기(터치 시점)로 넘어가지 않게
  const r = d.el.getBoundingClientRect(), [nx, ny] = clampDockPos(d.ox + dx, d.oy + dy, r.width, 40, innerWidth, innerHeight);
  for (const [k, v] of [['left', nx + 'px'], ['top', ny + 'px'], ['right', 'auto'], ['bottom', 'auto'], ['transform', 'none'], ['translate', 'none'], ['scale', 'none']]) d.el.style.setProperty(k, v, 'important');
}
function up(e, id) {
  const d = drag; if (!d || id !== d.id) return; drag = null;
  if (!d.moved) return;
  d.el.classList.remove('sd-drag'); e.stopImmediatePropagation();
  const r = d.el.getBoundingClientRect(); S[d.g] = [r.left / Math.max(1, innerWidth), r.top / Math.max(1, innerHeight)]; sv();
  // 끌기가 끝난 뒤 따라오는 누르기(click)는 버튼을 누른 것으로 치지 않는다
  const kill = c => { c.stopImmediatePropagation(); c.preventDefault(); }; addEventListener('click', kill, { capture: true, once: true }); setTimeout(() => removeEventListener('click', kill, true), 120);
}
function bindDrag() {
  const o = { capture: true, passive: false }, T = e => e.changedTouches[0];
  addEventListener('touchstart', e => { if (!drag) { const t = T(e); if (t) down(e.target, t.clientX, t.clientY, 't' + t.identifier); } }, o);
  addEventListener('touchmove', e => { for (const t of e.changedTouches) move(e, t.clientX, t.clientY, 't' + t.identifier); }, o);
  const te = e => { for (const t of e.changedTouches) up(e, 't' + t.identifier); };
  addEventListener('touchend', te, o); addEventListener('touchcancel', te, o);
  addEventListener('pointerdown', e => { if (e.pointerType !== 'touch' && e.button === 0) down(e.target, e.clientX, e.clientY, 'p' + e.pointerId); }, true);
  addEventListener('pointermove', e => { if (e.pointerType !== 'touch') move(e, e.clientX, e.clientY, 'p' + e.pointerId); }, o);
  const pe = e => { if (e.pointerType !== 'touch') up(e, 'p' + e.pointerId); };
  addEventListener('pointerup', pe, true); addEventListener('pointercancel', pe, true);
  addEventListener('blur', cancelDrag); addEventListener('pagehide', cancelDrag);
  D.addEventListener('visibilitychange', () => { if (D.hidden) cancelDrag(); });
}

// The individual activity cards own their buttons and keyboard listeners. Keep
// those nodes intact when several games share a park or a city square.
const games = new Set('jegi post yut kite fish busk picnic snow fire stone puddle bubble plane top pinwheel tuho meteor bell boat echo skip'.split(' ').map(k => 'journey-' + k));
function activityTray() {
  const tray = D.createElement('details');
  tray.id = 'ui-nearby';
  tray.innerHTML = '<summary><span>주변 활동</span><b></b></summary><div></div>';
  const list = tray.lastElementChild, count = tray.querySelector('b'), title = tray.querySelector('span');
  let stones = false;
  D.body.appendChild(tray);
  const update = () => {
    const active = list.querySelectorAll(':scope > .on'), n = active.length;
    // At an otherwise empty shore the closed tray is the only sign of play.
    // Keep the list folded and restore its shared name when other games appear.
    const onlySkip = n === 1 && active[0].id === 'journey-skip';
    if (stones !== onlySkip) {
      stones = onlySkip;
      title.textContent = stones ? '🪨 물수제비' : '주변 활동';
    }
    // 23차: 놀이 카드 class가 바뀔 때마다(초당 1 ~ 2번) 같은 값을 다시 쓰던 것. 바뀔 때만 쓴다
    if (count.textContent !== String(n)) count.textContent = String(n);
    if (tray.hidden !== (n === 0)) tray.hidden = n === 0;
    if (!n || D.getElementById('journey-yut-board')?.classList.contains('on')) tray.open = false;
  };
  const watch = new MutationObserver(update);
  function attach(el) {
    if (!games.has(el.id)) return;
    list.appendChild(el);
    watch.observe(el, { attributes: true, attributeFilter: ['class'] });
    update();
  }
  for (const el of [...D.body.children]) attach(el);
  update();
  // 22차 비평: 접힌 목록 안의 놀이 단추 8개가 Tab으로 닿았다(화면 밖). 접힌 동안은 inert, 펼치면 그대로
  list.inert = true;
  tray.addEventListener('toggle', () => {
    list.inert = !tray.open;
    if (tray.open) D.exitPointerLock?.();
    // On phones keep the hand and water visible until the score fades.
    // Closing and reopening the tray always restores the other games.
    else list.querySelector('#journey-skip')?.classList.remove('casting');
  });
  function reveal(card) {
    for (const other of list.children) other.style.order = other === card ? '-1' : '';
    tray.open = true;
    list.scrollTop = 0;
  }
  list.addEventListener('click', e => {
    const card = e.target.closest('[id^="journey-"]');
    if (card && e.target.closest('button')) {
      if (card.id === 'journey-yut' || card.id === 'journey-post') tray.open = false;
      else reveal(card);
    }
  });
  addEventListener('pointerdown', e => { if (tray.open && !tray.contains(e.target)) tray.open = false; }, true);
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && tray.open) { e.stopImmediatePropagation(); tray.open = false; }
    if (tray.hidden || !e.shiftKey || e.repeat || D.body.classList.contains('ui-modal')) return;
    // The four timing games can also be started from the keyboard.
    const id = { Space: 'jegi', KeyN: 'kite', KeyF: 'fish', KeyK: 'skip' }[e.code];
    const card = id && list.querySelector('#journey-' + id + '.on');
    if (card && [...(globalThis.__keyClaims || [])].some(claim => claim(e))) reveal(card);
  }, true);
  return attach;
}

export function start() {
  if (D.getElementById('sd-css')) return;
  const s = D.createElement('style'); s.id = 'sd-css'; s.textContent = CSS; D.head.appendChild(s);
  bindDrag();
  for (const id in CARDS) { const el = D.getElementById(id); if (el) hook(el); }
  const attach = activityTray();
  new MutationObserver(ms => {
    for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) {
      if (CARDS[n.id]) hook(n);
      else attach(n);
    }
  }).observe(D.body, { childList: true });
  addEventListener('resize', () => { for (const id in CARDS) { const el = D.getElementById(id); if (el?.dataset.sd) place(el, CARDS[id]); } });
}
/** 옮긴 자리를 처음 자리로 되돌린다 */
export function reset() { S = {}; sv(); }
