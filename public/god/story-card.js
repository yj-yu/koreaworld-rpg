// 이어지는 이야기 카드의 생김새 (day.js가 쓴다, 띄우기와 닫기는 visit.js card): 누구의 무슨 이야기인지, 며칠째인지, 어디서 하고 무엇을 받는지 순서로 읽는다.
const D = globalThis.document, L = s => globalThis.__i18n?.tr?.(s) ?? s;
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// 그림: 화면의 다른 단추와 같은 흰 선 (24칸, 굵기 1.8, ui/messages.js DRAW와 같은 방식). 앞부분은 stories.json의 이야기 열쇠
export const ICON = {
  interview: 'M3 8h18v12H3ZM9 8V4h6v4M3 13h18M12 12v2',
  shop: 'M5 12v9h14v-9M3 10l2-6h14l2 6q-2.2 3-4.5 0-2.2 3-4.5 0-2.2 3-4.5 0-2.2 3-4.5 0ZM10 21v-5h4v5',
  quarrel: 'M3 4h12v8H9l-3 3v-3H3ZM18 9h3v8h-2v3l-3-3h-6v-2',
  exam: 'M4 20l1-5L16 4l4 4L9 19ZM13.5 6.5l4 4',
  parent: 'M5 8h14v11H5ZM9 8V4h6v4M9 12v3M15 12v3M8 19v2M16 19v2',
  walk: 'M3 7v9q0 2 2 2h14q2 0 2-2 0-3-4-3.5L11 6.500Q10 9 7.5 9T3 7ZM3 15h18M12.5 9.5 11 11M15 11.5 13.5 13',
  run: 'M17 4.500a1.8 1.8 0 1 1-3.6 0 1.8 1.8 0 1 1 3.6 0M6 10l4-2.5 4 1.5-3 5 4 3v4.500M10.5 14l-2 3.500H4M14 9l2 3h4',
  move: 'M3 9h18v11H3ZM3 9l3-5h12l3 5M12 4v9',
  letter: 'M3 5h18v14H3ZM3 6l9 7 9-7',
  cat: 'M4 14V4l4 3.500q4-1.5 8 0L20 4v10q0 7-8 7t-8-7ZM9 13h.01M15 13h.01M10.5 16.500l1.5 1 1.5-1',
  band: 'M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0M20 16a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  kimchi: 'M7 3h10M8 3v4q-4 3-3 8 .5 5 3 6h8q2.5-1 3-6 1-5-3-8V3M5.5 12h13',
  newjob: 'M8 3l4 3 4-3 5 4-2 4-2-1v11H7V10l-2 1-2-4ZM12 6l-1.5 7 1.5 2 1.5-2Z',
  retire: 'M2 18h20M6 18a6 6 0 0 1 12 0M12 8V4M5.5 11 4 9.500M18.5 11 20 9.500M7 22h10',
  date: 'M14 8a2 2 0 1 1-4 0 2 2 0 1 1 4 0M10.5 6.500Q9 2.5 12 2.500t1.5 4M13.5 6.500Q17.5 5 17.5 8t-4 1.500M13.5 9.500q1.5 4-1.5 4t-1.5-4M10.5 9.500Q6.5 11 6.5 8t4-1.500M12 13.500V22M12 20q4 0 5-4',
  team: 'M3 4h18v12H3ZM8 12v-2M12 12V8M16 12v-3M12 16v3M8 22l4-3 4 3',
  sleep: 'M20 14.500A8.5 8.5 0 1 1 10 4a7 7 0 0 0 10 10.500Z',
  bookswap: 'M12 6Q8 3 2 5V19Q8 17 12 20Q16 17 22 19V5Q16 3 12 6V20M5 9H8M16 9H19',
  portrait: 'M3 7H7L9 4H15L17 7H21V20H3ZM16 13A4 4 0 1 1 8 13A4 4 0 1 1 16 13M18 10H19',
  umbrella: 'M2 12A10 9 0 0 1 22 12Q19 9 16 12Q12 9 8 12Q5 9 2 12ZM12 2V3M12 11V19A2 2 0 0 1 8 19',
  scoreboard: 'M3 5H21V19H3ZM12 5V19M8 3V7M16 3V7M6 10H9V14H6ZM15 10H18V14H15Z',
  radio: 'M3 7H21V20H3ZM5 7L19 2M5 10H19M15 9V11M9 13A2.5 2.5 0 1 0 9 18A2.5 2.5 0 1 0 9 13M15 14H18M15 17H18',
  seedling: 'M3 4Q12 3 12 12Q3 13 3 4ZM21 3Q12 3 12 11Q21 12 21 3ZM12 11V15M5 15H19L17 21H7Z',
  touchline: 'M2 5H22V19H2ZM12 5V19M2 9H5V15H2M22 9H19V15H22M12 8A4 4 0 1 1 12 16A4 4 0 1 1 12 8',
  bottle: 'M9 3H15V6H9ZM10 6V9L6 13V21H18V13L14 9V6M6 14H18M6 18H18',
  echomap: 'M3 19Q7 18 9 9Q13 1 18 8L22 10L18 11Q17 21 3 19ZM14 8H15M6 17L12 13M10 20V22M14 19V22',
  curtain: 'M3 3H21V21H3ZM3 4Q4 12 9 13L5 21M21 4Q20 12 15 13L19 21M3 13H9M15 13H21',
  supper: 'M3 11H21Q20 19 12 19Q4 19 3 11ZM8 21H16M8 8Q10 6 8 4M14 8Q16 6 14 3',
  noise: 'M5 21V3h14v18ZM9 7h1M14 7h1M9 11h1M14 11h1M10 21v-5h4v5',
  cup: 'M4 9h13v6q0 5-5 5H9q-5 0-5-5ZM17 11h2q2 0 2 2t-2 2h-2M8 3v3M13 3v3',
  done: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M8 12l3 3 5-6',
  gift: 'M3 8h18v4H3ZM5 12v9h14v-9M12 8v13M12 8Q6 8 7 5t5 3q4-6 5-3t-5 3',
  heart: 'M12 20Q3 14 3 8.5 3 4 7.5 4 10.5 4 12 7 13.5 4 16.5 4 21 4 21 8.5 21 14 12 20Z',
  flame: 'M12 2q0 4 3.5 7.500T18 16q-1 5-6 5t-6-5q-.5-3 2-6 .5 2 2 3Q9 7 12 2Z',
  pin: 'M12 21s7-6.2 7-11.500A7 7 0 0 0 5 9.500C5 14.8 12 21 12 21ZM14.5 9.500a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
  week: 'M4 5h16v16H4ZM4 10h16M8 3v4M16 3v4',
  quest: 'M6 4h12v17H6ZM9.5 2h5v3h-5ZM9 10h6M9 14h6',
};
export const ic = k => `<svg class="sc-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICON[k] || ICON.heart}"/></svg>`;
/** 글 앞의 그림 글자를 뗀다 ('🌅 어젯밤 정순심 씨' > '어젯밤 정순심 씨') */
export const bare = s => String(s ?? '').replace(/^(?:\p{Extended_Pictographic}\uFE0F?\s*)+/u, '');
const SIDO = /^(?:서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|충북|충남|전북|전남|경북|경남|제주|충청북|충청남|전라북|전라남|경상북|경상남)(?:특별시|광역시|특별자치시|특별자치도|도)?\s+/;
/** 동네 이름만: '서울특별시 강남구 논현2동' > '논현2동'. 행정구역으로 시작하지 않는 이름(서울숲, 한강공원)은 그대로 */
export const near = l => { const s = String(l || ''), r = s.replace(SIDO, ''); return r === s ? s : r.replace(/^(?:\S+[시군구]\s+)+(?=\S)/, ''); };
export const dist = m => m < 995 ? `${Math.max(10, Math.round(m / 10) * 10)} m` : `${(m / 1000).toFixed(1)} km`;

/** 머리: 그림(ICON 열쇠), 이름, 이야기 제목, 사흘 가운데 며칠째. o: { i, name, sub, at, of, g 지난 날마다 해냈는지, ok 오늘 해냈다, label, x 닫기 단추 } */
export function head({ i, name, sub = '', at = 0, of = 0, g = [], ok = 0, label = '', x = 0 }) {
  const dots = Array.from({ length: of }, (_, k) => `<i class="${k < at - 1 ? g[k] ? 'y' : 'n' : k === at - 1 ? ok ? 'y' : 'now' : ''}"></i>`).join('');
  return `<div class="sc-h"${label ? ` role="group" aria-label="${esc(label)}"` : ''}><span class="sc-i" aria-hidden="true">${ic(i)}</span><div class="sc-n"><b translate="no">${esc(name)}</b>${sub ? `<span translate="no">${esc(sub)}</span>` : ''}</div>${of ? `<div class="sc-d" aria-hidden="true">${dots}<em>${ok ? '✓ ' : ''}${at}/${of}</em></div>` : ''}${x ? `<button type="button" class="sc-x" data-x aria-label="${esc(L('닫기'))}">✕</button>` : ''}</div>`;
}
/** 이야기가 아닌 한 줄 머리 ('어젯밤 정순심 씨') */
export const line = (s, i) => head({ i, name: bare(s) });
export const main = s => `<p class="t" translate="no">${esc(s)}</p>`;
export const soft = (s, i) => `<p class="sc-s${i ? ' sc-w' : ''}" translate="no">${i ? ic(i) : ''}${esc(s)}</p>`;
/** 어디까지 가고 무엇을 받는지 */
export const meta = (where, gain, i) => `<div class="sc-m">${where ? `<span translate="no">${ic('pin')}${esc(where)}</span>` : ''}${gain ? `<em translate="no">${i ? ic(i) : ''}${esc(gain)}</em>` : ''}</div>`;

const P = '#god-vg.vs.dayc', B = 'body.mb-touch ' + P, W = 'html body.mb-land:has(#god-vg) ' + P; // W: 가로 폰은 글과 단추를 나란히 (exploration.css의 장면 카드와 같은 자리)
export function css() {
  if (D.getElementById('god-sc-css')) return; const e = D.createElement('style'); e.id = 'god-sc-css';
  // side-dock.js의 폰 규칙(.vs 글자 9.5px)은 !important라 여기서도 !important로 읽을 수 있는 크기를 되찾는다
  e.textContent = `${P}{padding:14px 14px 10px;background:var(--task-bg,#0a111cf0);border:var(--task-rule,1px solid #d1e6ff29);border-radius:16px;color:var(--task-text,#f6f9fd)}
${P} .sc-h{display:flex;align-items:center;gap:10px}
${P} .sc-i{flex:none;display:grid;place-items:center;width:36px;height:36px;border-radius:50%;background:#ffffff14;border:1px solid #ffffff38;box-sizing:border-box;color:#fff}${P} .sc-i svg{width:20px;height:20px}
${P} .sc-n{flex:1;min-width:0;display:grid;gap:1px}${P} .sc-n b{font-size:14px;line-height:1.35;font-weight:750}${P} .sc-n span{font-size:12px;line-height:1.35;font-weight:550;color:var(--task-soft,#bfcee1)}
${P} .sc-d{flex:none;display:flex;align-items:center;gap:4px}${P} .sc-d i{box-sizing:border-box;width:7px;height:7px;border-radius:50%;background:#ffffff2e}
${P} .sc-d i.y{background:var(--task-accent,#ffdc8e)}${P} .sc-d i.n{background:none;border:1.5px solid #ffffff52}${P} .sc-d i.now{width:16px;border-radius:4px;background:var(--task-accent,#ffdc8e)}
${P} .sc-d em{margin-left:4px;font-style:normal;font-size:12px;font-weight:700;font-variant-numeric:tabular-nums;color:var(--task-accent,#ffdc8e)}
${P} button.sc-x{flex:none;justify-content:center;width:36px;height:36px;margin:-4px -6px -4px 0;padding:0;border-radius:50%;font-size:13px;color:var(--task-soft,#bfcee1)}
${P} .t{margin:12px 0 0;font-size:16px;line-height:1.45;font-weight:700}
${P} .sc-s{margin:8px 0 0;font-size:13px;line-height:1.5;font-weight:500;color:var(--task-soft,#bfcee1)}
${P} .sc-w{padding-left:22px;position:relative}${P} .sc-w svg{position:absolute;left:0;top:.75em;transform:translateY(-50%);width:16px;height:16px;color:#fff}
${P} .sc-m{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:2px 12px;margin-top:12px;font-size:12px;line-height:1.5;color:var(--task-soft,#bfcee1)}
${P} .sc-m span{display:flex;align-items:center;gap:4px}${P} .sc-m svg{flex:none;width:14px;height:14px}${P} .sc-m em svg{vertical-align:-2px;margin-right:4px}${P} .sc-m em{font-style:normal;font-weight:700;color:var(--task-accent,#ffdc8e)}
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
body.mb-port ${P}.ask:has(.c > button.s:nth-child(4)){width:min(370px,100vw - 24px)}
body.mb-port ${P}.ask .c:has(> button.s:nth-child(4)){grid-template-columns:repeat(2,minmax(0,1fr));overflow-wrap:anywhere}
@supports(top:anchor(bottom)){body.mb-touch.mb-port:has(#god-wish.min) ${P}{top:max(var(--vg-top),calc(anchor(--vg-chip bottom,0px) + 8px))}}
@media(min-width:780px){${W}{padding:12px 14px 8px;width:min(330px,100vw - 420px)!important;right:calc(190px + var(--mb-r,0px));top:calc(var(--edge-y,8px) + 52px)!important;max-height:calc(100dvh - 196px - var(--mb-t,0px) - var(--mb-b,0px))!important}
${W}[role=dialog]{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);grid-template-rows:repeat(5,max-content) 1fr max-content;column-gap:14px;width:min(500px,var(--city-room,100vw) - 408px)!important}
${W}[role=dialog]>*{grid-column:1}${W}[role=dialog]>.c{grid-area:2/2/7/3;margin:10px 0 0!important;align-content:start}${W}[role=dialog]>.sc-h{grid-column:1/-1}${W}[role=dialog]>.sc-m{margin-top:8px}${W}[role=dialog]>.tb{grid-area:7/1/8/3;margin-top:8px}
${W}.ask>.sc-h{grid-column:1}${W}.ask .sc-d i{display:none}${W}.ask>.c{grid-row:1/7;margin:0!important}${W}.ask button.s{position:absolute;left:14px;bottom:18px}}`;
  D.head.appendChild(e);
}
