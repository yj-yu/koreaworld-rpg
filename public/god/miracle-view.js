// Static illustration of a riverside neighborhood, not a rendering of the citizen's location.
// A single sky changes with the game clock. The window lights up when the wish is granted.
export const sky = `<svg class="sky" viewBox="0 0 520 132" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
  <defs>
    <linearGradient id="mr-sky" x2="0" y2="1">
      <stop stop-color="var(--zenith)"/><stop offset=".74" stop-color="var(--horizon)"/>
    </linearGradient>
    <radialGradient id="mr-glow"><stop stop-color="#fff4ba" stop-opacity=".45"/><stop offset="1" stop-color="#ffe7ac" stop-opacity="0"/></radialGradient>
    <linearGradient id="mr-river" x2="0" y2="1">
      <stop stop-color="var(--river)"/><stop offset="1" stop-color="#183047"/>
    </linearGradient>
    <linearGradient id="mr-shade"><stop stop-color="#0c192c"/><stop offset=".42" stop-color="#0c192c" stop-opacity=".88"/><stop offset=".82" stop-color="#0c192c" stop-opacity="0"/></linearGradient>
    <pattern id="mr-windows" width="13" height="14" patternUnits="userSpaceOnUse">
      <path d="M1 2h2m3 5h2m2 4h2" stroke="#ffde98" stroke-width="2"/>
    </pattern>
    <path id="mr-block" d="M213 109V90h15V78h8V62h11v29h6V84h8v-9h8v9h4V56h8v28h6V72h14v17h9V78h13v11h10V70h6v-9h7v21h3V72h9v16h6V73h6v11h12V70h8v13h9v-7h6v9h12v-6h8v6h16V68h10v23h16V72h10v9h9V65h7v-9h10v18h4v-7h12v42Z"/>
    <path id="mr-star" d="M0-6Q1-1 5 0Q1 1 0 6Q-1 1-5 0Q-1-1 0-6" fill="#fff4be"/>
  </defs>
  <path d="M0 0h520v132H0z" fill="url(#mr-sky)"/>
  <circle cx="404" cy="48" r="91" fill="url(#mr-glow)"/>
  <g class="mr-sun">
    <circle cx="412" cy="35" r="17" fill="#fff3c3"/>
    <path d="M275 25h24q8-10 20-5t17 0q7-2 16 4h22M362 47h26q6-4 12-2t14-2q9-8 20 0l23 3" fill="#fffbef" opacity=".7"/>
  </g>
  <g class="mr-night">
    <circle cx="404" cy="48" r="22" fill="#ffefbb"/>
    <path stroke="#d4efff" stroke-width="1.8" stroke-linecap="round" d="M212 12h0m39 9h0m32 15h0m26-25h0m28 20h0m21-11h0m11 32h0m61-36h0m27 12h0m13 15h0m38-22h0"/>
    <use href="#mr-star" x="291" y="22"/><use href="#mr-star" x="446" y="46"/>
  </g>
  <path d="M176 85Q232 35 257 57L270 55L314 76L341 65L359 70L383 58L410 71L429 66L467 48L476 51L503 36L520 44V108H176Z" fill="var(--ridge,#42618a)"/>
  <path d="M164 68L214 49L279 74L328 58L360 79L379 80L420 69L437 71L463 59L505 71L520 65V110H164Z" fill="var(--hills,#273e62)"/>
  <use href="#mr-block" fill="var(--towers,#1b3051)"/>
  <use class="mr-night" href="#mr-block" fill="url(#mr-windows)" opacity=".75"/>
  <path d="M0 96H520V132H0Z" fill="url(#mr-river)"/>
  <path d="M375 98h42m-30 4h48m-59 4h27m6 0h13m-37 6h33m-25 6h17m-6 6h19m-33 5h15" stroke="#ffe693" stroke-width="1.5" opacity=".65"/>
  <path class="mr-night" d="M198 98Q254 92 350 95T520 94" fill="none" stroke="#ffd68d" stroke-dasharray="2 4" stroke-width="2"/>
  <path d="M202 96Q240 77 278 96Q320 70 362 96Q397 82 436 96" fill="none" stroke="#ffd699" stroke-width="1.4"/>
  <path d="M202 98H440M278 98v9m42-9v9m42-9v9m36-9v9" stroke="#15243f" stroke-width="3"/>
  <path d="M210 132Q282 100 326 122T451 121L520 93V132" fill="#0d1a2d"/>
  <path d="M439 107h74v25h-74z" fill="#142338"/>
  <path d="M443 111h8v10h-8zm12 0h8v10h-8zm22 0h8v10h-8zm12 0h8v10h-8z" fill="var(--lamps)"/>
  <path d="M411 95Q447 100 456 84H510L520 95V108H432Q420 104 411 95" fill="#0a1527"/>
  <path d="M414 96Q448 102 458 85H514M425 103Q468 108 479 86" stroke="#587094" stroke-width="1.5" fill="none"/>
  <path d="M0 0h520v132H0z" fill="url(#mr-shade)"/>
  <g class="light">
    <circle cx="469" cy="107" r="60" fill="url(#mr-glow)"/>
    <path d="M484 23Q480 51 455 74" stroke="#ffe4a4" stroke-dasharray="2 4" fill="none"/>
    <use href="#mr-star" transform="translate(455 74) scale(2)"/>
  </g>
</svg>`;

export const style = `
#god-miracle {
  --pad:clamp(16px,4vw,24px); --gold:var(--task-accent,#ffdc8e); --soft:var(--task-soft,#bfcee1);
  --room:calc(100dvh - 24px - env(safe-area-inset-top) - env(safe-area-inset-bottom));
  --zenith:#122344; --horizon:#8c7297; --river:#536485; --lamps:#425474;
  color-scheme:dark; color:var(--task-text,#f6f9fd); background:#0d192a;
  box-sizing:border-box; padding:0; border:var(--task-rule,1px solid #cedffb35); border-radius:20px;
  width:min(520px,100vw - 24px - env(safe-area-inset-left) - env(safe-area-inset-right));
  max-width:none; max-height:var(--room);
  box-shadow:0 24px 80px #030915a1; overflow:auto; overscroll-behavior:contain; scrollbar-width:thin;
  font:500 var(--body-type,14px)/1.55 var(--task-font,system-ui); word-break:keep-all; overflow-wrap:anywhere;
}
#god-miracle::backdrop { background:#040c1b99 }
#god-miracle.day {
  --zenith:#438cd4; --horizon:#ffdf9c; --river:#84cee2;
  --ridge:#579690; --hills:#2c706c; --towers:#415e78;
}
#god-miracle.day .mr-night,#god-miracle:not(.day) .mr-sun,#god-miracle:not(.answered) .light { display:none }
#god-miracle.answered { --lamps:#ffd788 }
#god-miracle header { position:relative; isolation:isolate; overflow:hidden; display:grid; align-content:center; min-height:132px; padding:18px var(--pad) }
#god-miracle .sky { position:absolute; inset:0; width:100%; height:100%; z-index:-1 }
#god-miracle header>*:not(svg,button) { max-width:66%; text-wrap:balance }
#god-miracle header small { color:var(--gold); font-weight:700 }
#god-miracle h2 { font-size:var(--panel-title,20px); line-height:1.35; margin:5px 0; outline:none }
#god-miracle header p { margin:0; color:#dae9fd; font-size:var(--detail-type,12px) }
#god-miracle article { padding:20px var(--pad) }
#god-miracle blockquote { font-size:var(--task-title,16px); line-height:1.65; font-weight:620; margin:0 0 18px; text-wrap:pretty }
#god-miracle article p { color:var(--soft); margin:0 0 12px }
#god-miracle .yesterday { border-left:2px solid var(--gold); font-size:var(--detail-type,12px); padding-left:10px }
#god-miracle .yesterday strong { color:var(--gold); margin-right:6px }
#god-miracle .yesterday small { display:inline; white-space:pre; color:var(--soft) }
#god-miracle .yesterday small::after { content:''; display:block }
#god-miracle button.follow { background:var(--gold); color:#13213a; border-color:transparent; width:100%; margin-bottom:12px }
#god-miracle .yesterday button.follow { color:var(--gold); border:1px solid #ffdc8e57; margin:8px 0 0; background:#ffdc8e0d }
#god-miracle.answered footer button { flex:1 }
#god-miracle small { display:block; font-size:var(--detail-type,12px); color:var(--soft); font-weight:500 }
#god-miracle fieldset { display:grid; gap:8px; margin:0; padding:0; border:none; min-width:0 }
#god-miracle legend { padding:0; margin-bottom:9px; font-size:var(--detail-type,12px); color:var(--soft) }
#god-miracle label { display:flex; align-items:center; gap:12px; padding:10px 14px; min-height:var(--primary-size,44px); cursor:pointer;
  border:1px solid #c5dfff33; border-radius:12px; background:#15263b; font-weight:700; touch-action:manipulation }
#god-miracle label small { margin-top:2px }
#god-miracle label:has(:checked) { border-color:var(--gold); background:#362f28; color:var(--gold) }
#god-miracle input { width:18px; height:18px; flex:none; margin:0; cursor:pointer; accent-color:var(--gold) }
#god-miracle footer { display:flex; gap:10px; margin-top:18px; align-items:stretch }
#god-miracle button { min-width:var(--control-size,44px); min-height:var(--primary-size,44px); border:1px solid #cbe2ff38; padding:8px 14px;
  color:inherit; background:#ffffff0d; border-radius:10px; font:700 var(--control-type,14px)/1.35 var(--task-font,system-ui); cursor:pointer; touch-action:manipulation }
#god-miracle header button { position:absolute; right:10px; top:10px; display:grid; place-items:center;
  background:#071529be; padding:0; border-radius:50%; width:var(--control-size,44px); aspect-ratio:1; min-height:var(--control-size,44px) }
#god-miracle .primary { flex:1; background:var(--gold); color:#13213a; border-color:transparent; scroll-margin-bottom:14px }
#god-miracle .primary:disabled { background:#263850; color:#afc0d4; cursor:default }
#god-miracle button:active:not(:disabled) { filter:brightness(.85) }
#god-miracle button:focus-visible,#god-miracle label:has(:focus-visible) { outline:2px solid var(--task-sky,#a8deff); outline-offset:2px }
#god-miracle .outcome { border-block:1px solid #d4e7ff29; padding:12px 0; margin-bottom:14px }
#god-miracle .outcome strong { color:var(--gold) }
#god-miracle .outcome div { display:flex; gap:4px 16px; flex-wrap:wrap; margin-top:6px; color:#d1e3fc; font-variant-numeric:tabular-nums }
#god-miracle [role=alert] { color:#ffd9ad }
@media(hover:hover) {
  #god-miracle button:enabled:hover { filter:brightness(1.18) }
  #god-miracle label:hover { border-color:#ffdc8e99 }
}
@media(max-width:430px) {
  #god-miracle header { min-height:112px; padding-block:14px }
  #god-miracle article { padding-block:16px }
  #god-miracle label { gap:10px; padding:10px }
}
@media(max-height:510px) {
  #god-miracle header { min-height:96px; padding-block:10px }
  #god-miracle article { padding:14px 16px }
  #god-miracle blockquote { margin-bottom:10px }
  #god-miracle label { padding:6px 12px }
  #god-miracle footer { margin-top:12px }
}
@media(max-height:510px) and (min-width:600px) {
  #god-miracle { width:min(790px,100vw - 32px - env(safe-area-inset-left) - env(safe-area-inset-right)) }
  #god-miracle[open] { display:grid; grid-template-columns:minmax(0,2fr) minmax(0,3fr); align-items:start }
  #god-miracle .sky { height:auto; width:148%; left:auto; right:-4%; bottom:0; top:auto; mask-image:linear-gradient(transparent,#000 22%) }
  #god-miracle header { min-height:100%; align-content:start; gap:4px; background:linear-gradient(#0c192c 50%,var(--zenith)); padding:20px 16px clamp(58px,100dvh - 210px,120px) }
  #god-miracle header>*:not(svg,button) { max-width:100% }
  #god-miracle header small { padding-right:36px; min-height:24px }
  #god-miracle article { box-sizing:border-box; max-height:calc(var(--room) - 2px); overflow:auto; overscroll-behavior:contain; scrollbar-width:thin }
}
@media(max-height:320px) and (min-width:600px) {
  #god-miracle article { padding-block:9px }
  #god-miracle blockquote { font-size:var(--body-type,14px); line-height:1.4; margin-bottom:6px }
  #god-miracle label { padding-block:3px }
  #god-miracle footer { margin-top:8px }
}
@media(prefers-reduced-motion:no-preference) {
  #god-miracle.answered .light { animation:mr-arrive .6s ease-out }
  @keyframes mr-arrive { from { opacity:.1; transform:translateY(-15px) } to { opacity:1; transform:none } }
}`;
