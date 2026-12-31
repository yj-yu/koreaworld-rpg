// 권능 (docs/STORY.md): 시뮬레이션 속 한국에 깃든 신이 기존 기능을 처음 쓸 때마다 권능이 하나씩 깨어난다.
// 번들 밖 모듈. index.html의 작은 인라인 스크립트(window.__god)가 키와 누르기를 보고 처음 쓴 권능만 기록하고,
// 새 권능이 깨어날 때(wake) 또는 메뉴를 열 때(menu)만 이 파일을 불러온다. 프레임 코드, 타이머, 백그라운드 계산 없음.
const D = document;
// [id, 아이콘, 이름, 하는 일, 깨우는 법, 누르면 할 일]  할 일: 'k:Code' 키, 'c:선택자' 기존 버튼 누르기
const shortcuts = [
  ['possess', '👤', '깃들기', '시민 한 사람에게 깃들어 그 하루를 산다', '처음부터 지닌 권능', 'c:[data-c="life-pill"]'],
  ['door', '🚪', '무작위 여행', '지도 위 낯선 곳으로 훌쩍 떠난다', '메뉴의 이동과 여행에서 무작위 여행', 'c:[data-a="door"]'],
  ['sky', '🦾', '하늘 걸음', '스카이 슈트를 입고 하늘을 난다', 'G 키로 스카이 슈트 입기', 'k:KeyG'],
  ['tod', '🌦️', '하늘 바꾸기', '낮과 밤, 비와 눈을 부른다', 'T 키로 시간대, N 키로 날씨', 'k:KeyT'],
  ['twin', '🛰️', '세상의 실', '이 세상이 어떤 자료로 짜였는지 본다', 'Shift+T 디지털 트윈', 'c:[data-sim="twin"]'],
  ['whatif', '⏳', '미래 엿보기', '동네에 하나를 더하고 몇 해 뒤를 본다', 'Shift+Y 만약에 타임머신', 'c:[data-sim="whatif"]'],
  ['gov', '🏛️', '다스림', '구와 나라의 살림을 정책으로 움직인다', 'Shift+I 시정 국정', 'c:[data-sim="gov"]'],
  ['social', '🧭', '살핌', '도움이 늦게 닿는 사람을 찾아 살핀다', 'Shift+U 사회문제 실험실', 'c:[data-sim="social"]'],
  ['fix', '✏️', '세상 고치기', '잘못 지어진 곳을 고쳐 실제 지도에 보탠다', 'O 키로 오픈소스 참여', 'c:#oss-btn'],
  ['heart', '💗', '마음 보기', '둘레 사람들의 오늘 마음을 빛으로 보고 힘든 사람을 찾는다', 'Shift+M 또는 이 단추', 'f:__heart'],
  ['space', '🚀', '하늘 너머', '나로호를 타고 땅을 떠나 태양계를 굽어본다', 'Shift+L, 나로우주센터 발사대', 'f:__spaceGo'],
];
const miracle = ['miracle', '✨', '소원 들어주기', '깃든 시민의 소원을 듣고 기적을 선물한다', '소원 들어주기에서 기적 고르기'];
export const POWERS = [...shortcuts, miracle];
const RANK = ['깃든 자', '깃든 자', '깃든 자', '떠도는 신', '떠도는 신', '하늘의 신', '하늘의 신', '세상을 읽는 신', '세상을 읽는 신', '별을 건너는 신', '별을 건너는 신', '세상을 품은 신', '전지전능한 신'];
const CSS = `#god-wake{position:fixed;left:50%;top:max(190px,calc(env(safe-area-inset-top,0px) + 180px));transform:translate(-50%,-6px);z-index:46;pointer-events:none;
min-width:240px;max-width:min(380px,90vw);padding:12px 16px;border-radius:16px;background:linear-gradient(160deg,#241c3af2,#0e131cf5);border:1px solid #fbbf2455;
box-shadow:0 14px 40px #0008,0 0 28px #fbbf2422;color:#e5e7eb;font:500 12.5px/1.45 system-ui,-apple-system,'Apple SD Gothic Neo','Malgun Gothic',sans-serif;
display:grid;grid-template-columns:auto 1fr;gap:1px 12px;align-items:center;opacity:0;transition:opacity .3s,transform .3s}
#god-wake.on{opacity:1;transform:translate(-50%,0)}#god-wake i{font-style:normal;font-size:30px;grid-row:1/4}#god-wake small{color:#fbbf24;font-weight:800;font-size:11px;letter-spacing:.06em}
#god-wake b{color:#fff;font-size:16px}#god-wake p{margin:0;color:#cbd5e1}body.photo-mode #god-wake,body.ui-modal #god-wake{display:none}
/* 가로 화면에서는 접힌 소원과 권능 알림이 같은 자리를 쓴다. 펼친 소원은 계속 읽게 둔다. */
body.mb-land:has(#god-wake) #god-wish.min{visibility:hidden!important}
#ui-god{display:grid;gap:8px;padding:11px 12px;border-radius:12px;background:linear-gradient(150deg,#fbbf2412,#8b5cf612);border:1px solid #ffffff14}
#ui-god .gd-hd{display:flex;justify-content:space-between;align-items:baseline}#ui-god .gd-hd b{color:#fde68a;font-size:13.5px}#ui-god .gd-hd small{color:#94a3b8;font-size:11px}
#ui-god .gd-row{display:grid;grid-template-columns:repeat(11,1fr);gap:5px}
#ui-menu #ui-god [data-gp=miracle]{color:var(--task-accent);background:#ffdb7d12;border-color:#ffdb7d55;min-height:var(--primary-size)}
#ui-menu #ui-god [data-gp=miracle]:hover{background:#ffdb7d26}
#ui-menu #ui-god [data-gp=miracle][aria-busy]{cursor:progress;border-color:currentColor;background:#ffdb7d33}
#ui-god [data-gp=miracle]::before{content:"";width:18px;height:18px;background:currentColor;mask:var(--icon-spark) center/contain no-repeat}
#ui-god .gd-row button{all:unset;cursor:pointer;display:grid;place-items:center;aspect-ratio:1;border-radius:10px;font-size:19px;background:#ffffff0d;border:1px solid #ffffff12;transition:transform .12s,background .14s}
#ui-god .gd-row button:hover{transform:translateY(-1px);background:#ffffff1f}#ui-god .gd-row button.off{filter:grayscale(1);opacity:.38}
#ui-god .gd-row button.off:hover{opacity:.7}#ui-god .gd-next{font-size:11.5px;color:#cbd5e1;word-break:keep-all}#ui-god .gd-next b{color:#fff}
#ui-god .gd-today{display:flex;flex-wrap:wrap;gap:4px 10px;align-items:center;font-size:11.5px;color:#cbd5e1}#ui-god .gd-today b{color:#fde68a;font-weight:700}#ui-god .gd-today button{all:unset;cursor:pointer;margin-left:auto;padding:4px 10px;min-height:28px;box-sizing:border-box;display:inline-flex;align-items:center;gap:4px;border-radius:9px;background:#fbbf2422;border:1px solid #fbbf2455;color:#fde68a;font-weight:700;font-size:12px}#ui-god .gd-today button:hover{background:#fbbf2440}
body.mb-touch #ui-god .gd-row{grid-template-columns:repeat(6,1fr)}
#ui-god .gd-me{display:flex;flex-wrap:wrap;gap:6px;align-items:center}#ui-god .gd-me button{all:unset;cursor:pointer;padding:5px 10px;border-radius:9px;background:#7c3aed33;border:1px solid #a78bfa55;color:#f5f3ff;font-weight:700;font-size:12px}#ui-god .gd-me button:hover{background:#7c3aed66}#ui-god .gd-me small{color:#c4b5fd}#ui-god .gd-me label{display:flex;gap:5px;align-items:center;font-size:11.5px;color:#94a3b8;cursor:pointer;margin-left:auto}`;

const g = () => window.__god || { s: { a: {} } };
let css = 0;
const style = () => { if (css) return; css = 1; const s = D.createElement('style'); s.textContent = CSS; D.head.appendChild(s); };
const count = () => POWERS.filter(p => g().s.a[p[0]]).length;
const esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);

let tm = 0;
// 새 권능이 깨어난 순간: 화면 위쪽에 3초 카드 (누르기를 가로채지 않는다)
export function wake(id, w) {
  const p = POWERS.find(q => q[0] === id); if (!p) return;
  // The citizen's reply announces this power inside the dialog. Do not poll for a second card.
  if (id === 'miracle') {
    if (D.getElementById('ui-menu')?.classList.contains('open')) menu();
    return;
  }
  // 창(지도, 폰, 메뉴)이 열려 있으면 닫힐 때까지 미룬다. 권능은 창을 여는 순간 깨어나기도 해서 잠깐 기다렸다 본다
  if (!w || D.body.classList.contains('ui-modal') || D.querySelector('#ph.on, #ui-menu.open, #ui-coach.open, #koop-me, #god-vg, body.mb-land #god-wish:not(.min)') || D.getElementById('bigmap')?.style.display === 'flex') return void setTimeout(() => wake(id, 1), w ? 700 : 400);
  style(); window.__godWakeAt = performance.now(); // 성격 질문 카드가 권능 카드 뒤 20초는 쉬게
  let el = D.getElementById('god-wake');
  if (!el) { el = D.createElement('div'); el.id = 'god-wake'; el.setAttribute('role', 'status'); D.body.appendChild(el); }
  el.innerHTML = `<i>${p[1]}</i><small><span>권능이 깨어났다</span> <span>${count()}</span>/${POWERS.length}</small><b>${esc(p[2])}</b><p>${esc(p[3])}</p>`;
  requestAnimationFrame(() => el.classList.add('on'));
  clearTimeout(tm); tm = setTimeout(() => { el.classList.remove('on'); setTimeout(() => el.classList.contains('on') || el.remove(), 400); }, 3000);
  if (D.getElementById('ui-menu')?.classList.contains('open')) menu();
}

// 오늘 남긴 것 한 줄: 들어준 소원(하루 목표), 마음이 번진 사람, 목격담. 빛 지도 단추는 큰 지도를 연다(마음의 빛이 그려진다)
function today() {
  const s = g().s, d = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);
  const w = s.wd?.[d] || 0, r = Object.values(s.rp || {}).filter(v => v?.[0] === d).length, sg = Object.values(s.sg || {}).filter(v => v?.[0] === d).length, lit = Object.keys(s.lx || {}).length;
  if (!w && !r && !sg && !lit) return '';
  return `<div class="gd-today"><span>오늘 남긴 것</span> <b>🙏 ${w}/3</b>${r ? ` <b>🌊 ${r}</b>` : ''}${sg ? ` <b>👀 ${sg}</b>` : ''}${lit ? `<button type="button" data-gmap>🗺️ <span>빛 지도</span></button>` : ''}</div>`;
}

// 메뉴 홈의 권능 칸: 이름(깨운 수에 따라), 소원과 바로 가기, 다음에 깨울 만한 권능 한 줄
export function menu() {
  const box = D.getElementById('ui-god'); if (!box) return;
  style();
  const a = g().s.a, pc = Object.keys(g().s.t || {}).length, n = count(), nx = POWERS.find(p => !a[p[0]]);
  const progress = D.getElementById('ui-power-count');
  if (progress) progress.textContent = `${n}/${POWERS.length}`;
  box.innerHTML = `<div class="gd-hd"><b>${RANK[n]}</b>${g().s.g25 ? ' <b class="g25">🌟 <span>서울을 밝힌 신</span></b>' : ''}<small><span>깨어난 권능</span> ${n}/${POWERS.length}${pc ? `, <span>깃들었던 사람</span> ${pc}` : ''}${g().s.wn ? `, <span>소원을 들어준 사람</span> ${g().s.wn}` : ''}${Object.keys(g().s.rp || {}).length ? `, <span>마음이 번진 사람</span> ${Object.keys(g().s.rp).length}` : ''}${Object.keys(g().s.gl || {}).length ? `, <span>빛이 닿은 구</span> ${Object.keys(g().s.gl).length}/25` : ''}${Object.values(g().s.b || {}).filter(v => v?.[0] >= 3).length ? `, <span>인연</span> ${Object.values(g().s.b).filter(v => v?.[0] >= 3).length}` : ''}</small></div>`
    + today()
    + `<button type="button" class="ui-b" data-gp="miracle" aria-haspopup="dialog" title="${miracle[3]}">${miracle[2]}</button>`
    + `<div class="gd-row">${shortcuts.map(p => `<button type="button" data-gp="${p[0]}" class="${a[p[0]] ? '' : 'off'}" title="${esc(p[2] + ', ' + (a[p[0]] ? p[3] : p[4]))}" aria-label="${esc(p[2])}">${p[1]}</button>`).join('')}</div>`
    + `<div class="gd-next">${nx ? `<span>다음 권능</span> <b>${nx[1]} ${esc(nx[2])}</b>, <span>${esc(nx[4])}</span>` : '<span>모든 권능이 깨어났습니다. 이제 이 세상을 조금 낫게 만들 차례입니다.</span>'}</div>`
    + `<div class="gd-me"><button type="button" data-gme="r">🪞 <span>나의 성격 리포트</span></button>${g().s.dl?.length ? `<button type="button" data-gdl>📔 <span>일기장</span> ${g().s.dl.length}</button>` : ''}${g().s.m ? '<button type="button" data-gme="r">🧍 <span>나의 분신 있음</span></button>' : ''}<label><input type="checkbox" data-gq ${g().s.q !== 0 ? 'checked' : ''}> <span>실제 상황에서 고른 답으로 성격 읽기</span></label></div>`;
  if (box.dataset.on) return;
  box.dataset.on = 1;
  box.addEventListener('change', e => { if (e.target.matches('[data-gq]')) { g().s.q = e.target.checked ? 1 : 0; g().sv?.(); } });
  box.addEventListener('click', e => {
    if (e.target.closest('[data-gmap]')) { const G = window.__game; G?.ui?.close?.(); G?.map && !G.map.bigOpen && G.map.toggleBig(G.st); return; }
    if (e.target.closest('[data-gdl]')) { window.__game?.ui?.close?.(); import(new URL('god/night.js', D.baseURI).href).then(m => setTimeout(m.book, 350)).catch(() => {}); return; }
    if (e.target.closest('[data-gme]')) { import(new URL('god/me.js', D.baseURI).href).then(m => m.report()).catch(() => {}); return; }
    const b = e.target.closest('[data-gp]'); if (!b) return;
    if (b.dataset.gp === 'miracle') return g().miracle(b);
    const act = POWERS.find(p => p[0] === b.dataset.gp)[5], v = act.slice(2);
    if (act[0] === 'c') { D.querySelector(v)?.click(); return; }
    if (act[0] === 'f') { dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true })); dispatchEvent(new KeyboardEvent('keyup', { code: 'Escape', key: 'Escape', bubbles: true })); window[v]?.(); return; }
    // 키 권능: 메뉴를 닫고 그 키를 한 번 누른다
    for (const c of ['Escape', v]) for (const t of ['keydown', 'keyup']) dispatchEvent(new KeyboardEvent(t, { code: c, key: c === 'Escape' ? 'Escape' : c.slice(3).toLowerCase(), bubbles: true }));
  });
}
