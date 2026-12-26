// 이어지는 이야기 카드의 생김새 (day.js가 쓴다, 띄우기와 닫기는 visit.js card): 누구의 무슨 이야기인지, 며칠째인지, 어디서 하고 무엇을 받는지 순서로 읽는다.
const D = globalThis.document, L = s => globalThis.__i18n?.tr?.(s) ?? s;
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const PIN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/></svg>';
const SIDO = /^(?:서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|충북|충남|전북|전남|경북|경남|제주|충청북|충청남|전라북|전라남|경상북|경상남)(?:특별시|광역시|특별자치시|특별자치도|도)?\s+/;
/** 동네 이름만: '서울특별시 강남구 논현2동' > '논현2동'. 행정구역으로 시작하지 않는 이름(서울숲, 한강공원)은 그대로 */
export const near = l => { const s = String(l || ''), r = s.replace(SIDO, ''); return r === s ? s : r.replace(/^(?:\S+[시군구]\s+)+(?=\S)/, ''); };
export const dist = m => m < 995 ? `${Math.max(10, Math.round(m / 10) * 10)} m` : `${(m / 1000).toFixed(1)} km`;

/** 머리: 그림, 이름, 이야기 제목, 사흘 가운데 며칠째. o: { i, name, sub, at, of, g 지난 날마다 해냈는지, ok 오늘 해냈다, label, x 닫기 단추 } */
export function head({ i, name, sub = '', at = 0, of = 0, g = [], ok = 0, label = '', x = 0 }) {
  const dots = Array.from({ length: of }, (_, k) => `<i class="${k < at - 1 ? g[k] ? 'y' : 'n' : k === at - 1 ? ok ? 'y' : 'now' : ''}"></i>`).join('');
  return `<div class="sc-h"${label ? ` role="group" aria-label="${esc(label)}"` : ''}><span class="sc-i" aria-hidden="true">${i}</span><div class="sc-n"><b translate="no">${esc(name)}</b>${sub ? `<span translate="no">${esc(sub)}</span>` : ''}</div>${of ? `<div class="sc-d" aria-hidden="true">${dots}<em>${ok ? '✓ ' : ''}${at}/${of}</em></div>` : ''}${x ? `<button type="button" class="sc-x" data-x aria-label="${esc(L('닫기'))}">✕</button>` : ''}</div>`;
}
/** '🌅 어젯밤 정순심 씨' 처럼 그림으로 시작하는 한 줄을 머리로 */
export const line = (s, x) => { const k = s.indexOf(' '); return head({ i: s.slice(0, k), name: s.slice(k + 1), x }); };
export const main = s => `<p class="t" translate="no">${esc(s)}</p>`;
export const soft = s => `<p class="sc-s" translate="no">${esc(s)}</p>`;
/** 어디까지 가고 무엇을 받는지 */
export const meta = (where, gain) => `<div class="sc-m">${where ? `<span translate="no">${PIN}${esc(where)}</span>` : ''}${gain ? `<em translate="no">${esc(gain)}</em>` : ''}</div>`;

const P = '#god-vg.vs.dayc', B = 'body.mb-touch ' + P, W = 'html body.mb-land:has(#god-vg) ' + P; // W: 가로 폰은 글과 단추를 나란히 (exploration.css의 장면 카드와 같은 자리)
export function css() {
  if (D.getElementById('god-sc-css')) return; const e = D.createElement('style'); e.id = 'god-sc-css';
  // side-dock.js의 폰 규칙(.vs 글자 9.5px)은 !important라 여기서도 !important로 읽을 수 있는 크기를 되찾는다
  e.textContent = `${P}{padding:14px 14px 10px;background:var(--task-bg,#0a111cf0);border:var(--task-rule,1px solid #d1e6ff29);border-radius:16px;color:var(--task-text,#f6f9fd)}
${P} .sc-h{display:flex;align-items:center;gap:10px}
${P} .sc-i{flex:none;display:grid;place-items:center;width:36px;height:36px;border-radius:50%;background:#a8deff1f;font-size:18px;line-height:1}
${P} .sc-n{flex:1;min-width:0;display:grid;gap:1px}${P} .sc-n b{font-size:14px;line-height:1.35;font-weight:750}${P} .sc-n span{font-size:12px;line-height:1.35;font-weight:550;color:var(--task-soft,#bfcee1)}
${P} .sc-d{flex:none;display:flex;align-items:center;gap:4px}${P} .sc-d i{box-sizing:border-box;width:7px;height:7px;border-radius:50%;background:#ffffff2e}
${P} .sc-d i.y{background:var(--task-accent,#ffdc8e)}${P} .sc-d i.n{background:none;border:1.5px solid #ffffff52}${P} .sc-d i.now{width:16px;border-radius:4px;background:var(--task-accent,#ffdc8e)}
${P} .sc-d em{margin-left:4px;font-style:normal;font-size:12px;font-weight:700;font-variant-numeric:tabular-nums;color:var(--task-accent,#ffdc8e)}
${P} button.sc-x{flex:none;justify-content:center;width:36px;height:36px;margin:-4px -6px -4px 0;padding:0;border-radius:50%;font-size:13px;color:var(--task-soft,#bfcee1)}
${P} .t{margin:12px 0 0;font-size:16px;line-height:1.45;font-weight:700}
${P} .sc-s{margin:8px 0 0;font-size:13px;line-height:1.5;font-weight:500;color:var(--task-soft,#bfcee1)}
${P} .sc-m{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:2px 12px;margin-top:12px;font-size:12px;line-height:1.5;color:var(--task-soft,#bfcee1)}
${P} .sc-m span{display:flex;align-items:center;gap:4px}${P} .sc-m svg{flex:none;width:14px;height:14px}${P} .sc-m em{font-style:normal;font-weight:700;color:var(--task-accent,#ffdc8e)}
${P} .c{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px;margin:12px 0 0;border:0;background:none;border-radius:0;overflow:visible}${P} .sc-m+.c{margin-top:8px}
${P} .c button{min-height:40px;padding:8px 12px;border:0;border-radius:10px;font-size:14px;font-weight:700;background:#ffffff12;color:var(--task-text,#f6f9fd)}
${P} .c button:hover{background:#ffffff24}${P} .c button:active{background:#a8deff3d}
${P} .c kbd{order:2;margin-left:auto}${P} .c button.s{justify-content:center;min-width:64px;font-size:13px;font-weight:600;background:none;color:var(--task-soft,#bfcee1)}${P} .c button.s:hover{background:#ffffff14}
${P}.go .c button[data-i="0"]{grid-column:1/-1;min-height:44px;background:var(--task-text,#f6f9fd);color:#0a1520}${P}.go .c button[data-i="0"]:hover{background:#fff}${P}.go .c button[data-i="0"]:active{background:#c9dcef}
${P}.go .c button[data-i="0"] kbd{color:#0a1520;background:#0a152012;border-color:#0a152040}
${P}.ask .c{grid-template-columns:minmax(0,1fr)}
body:not(.mb-touch) ${P}.ask :is(.t,.sc-m){margin-top:8px}body:not(.mb-touch) ${P}.ask .t{font-size:15px}body:not(.mb-touch) ${P}.ask .c{margin-top:10px}body:not(.mb-touch) ${P}.ask .c button{font-size:13px;padding:7px 10px}body:not(.mb-touch) ${P}.ask .c button.s{min-height:36px}
${P} .tb{margin:10px 0 0}${P}.held .tb::before{animation-play-state:paused}
${B}{width:min(312px,100vw - 24px)}
${B} .t{font-size:15px!important;margin:10px 0 0!important}${B} .sc-s{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}${B}.sd-open .sc-s{display:block}
${B} button{padding:8px 12px!important;font-size:14px!important;border-radius:10px!important}${B} button.sc-x{width:44px;height:44px;margin:-8px -10px -8px 0;padding:0!important}
${B} .c{gap:6px!important;margin-top:10px!important}${B} .c button{min-height:44px}${B} .c button.s{font-size:13px!important}
@supports(top:anchor(bottom)){body.mb-touch.mb-port:has(#god-wish.min) ${P}{top:max(var(--vg-top),calc(anchor(--vg-chip bottom,0px) + 8px))}}
@media(min-width:780px){${W}{padding:12px 14px 8px;width:min(330px,100vw - 420px)!important;right:calc(190px + var(--mb-r,0px));top:calc(var(--edge-y,8px) + 52px)!important;max-height:calc(100dvh - 196px - var(--mb-t,0px) - var(--mb-b,0px))!important}
${W}[role=dialog]{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);grid-template-rows:repeat(5,max-content) 1fr max-content;column-gap:14px;width:min(500px,var(--city-room,100vw) - 408px)!important}
${W}[role=dialog]>*{grid-column:1}${W}[role=dialog]>.c{grid-area:2/2/7/3;margin:10px 0 0!important;align-content:start}${W}[role=dialog]>.sc-h{grid-column:1/-1}${W}[role=dialog]>.sc-m{margin-top:8px}${W}[role=dialog]>.tb{grid-area:7/1/8/3;margin-top:8px}
${W}.ask>.sc-h{grid-column:1}${W}.ask .sc-d i{display:none}${W}.ask>.c{grid-row:1/7;margin:0!important}${W}.ask button.s{position:absolute;left:14px;bottom:18px}}`;
  D.head.appendChild(e);
}
