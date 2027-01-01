// 동네 두 컷. 사진을 찍을 때만 이미 그려진 게임 화면의 가운데 정사각형을 읽는다.
// 사진은 시민별 최근 한 쌍, 이 브라우저의 최근 여덟 명까지만. 좌표나 개인 대화, HUD는 남기지 않는다.
const SIZE = 384, LIMIT = 8;
const CSS = `
#god-wish .film,#god-wish.framing>:is(.wm,.ws,.duo){display:none}
#god-wish.framing{
  box-sizing:border-box;width:254px;padding:10px 12px 12px;pointer-events:auto;
  color:var(--ink,#f8fafc);background:rgba(10,13,20,.95);border:1px solid var(--line-hi,#ffffff38);
  border-radius:14px;box-shadow:0 4px 16px #04102244;overflow-y:auto;overscroll-behavior:contain;
  font:550 13px/1.5 "Pretendard Variable",system-ui,sans-serif;word-break:keep-all;text-wrap:pretty
}
body.explore:not(.mb-touch) #god-wish.framing{left:var(--edge-x);bottom:72px;max-height:calc(100dvh - 108px)}
body.mb-touch #god-wish.framing{padding:10px!important;font-size:12px!important}
body.mb-port:has(#god-wish.framing){--film-width:clamp(168px,43vw,222px)}
@media(max-height:820px){
  body.mb-port:has(#god-wish.framing) #toast{
    left:auto!important;right:var(--end-x,12px)!important;
    max-width:calc(100vw - var(--film-width) - var(--edge-x,12px) - var(--end-x,12px) - 8px)!important;
    padding:8px 10px
  }
}
body.mb-port #god-wish.framing{
  left:var(--edge-x,12px);bottom:calc(184px + var(--mb-b,0px));width:var(--film-width);
  touch-action:pan-y;max-height:max(140px,calc(100dvh - var(--mb-stack,160px) - 204px - var(--mb-b,0px)))
}
#god-wish.framing .film{display:block;text-shadow:none}
#god-wish .film h4{
  position:relative;display:flex;align-items:center;flex-wrap:wrap;gap:0 7px;
  min-height:24px;margin:0 0 6px;padding:0 26px 0 23px;
  font-size:14px;font-weight:750;line-height:1.35
}
#god-wish .film h4::before{
  content:"";position:absolute;left:0;width:17px;height:17px;background:#a8deff;mask:var(--icon-camera) center/contain no-repeat
}
#god-wish .film h4 span{color:var(--ink-2,#cbd5e1);font-size:12px;font-weight:500}
#god-wish.framing .hd{
  display:flex;align-items:center;justify-content:center;z-index:1;top:4px;right:4px;width:36px;height:36px;
  font-size:0;line-height:0;background:transparent;color:var(--ink-2,#cbd5e1)
}
#god-wish.framing .hd::before{
  content:"";width:7px;height:7px;transform:translateY(-2px) rotate(45deg);border:solid currentColor;border-width:0 2px 2px 0
}
#god-wish .film p{margin:0 0 9px;color:var(--ink-2,#cbd5e1)}
#god-wish .film .row{display:flex;align-items:center;gap:8px}
#god-wish .film .hint{margin-bottom:8px}
#god-wish .film .hint p{margin:0}
#god-wish .film button{
  cursor:pointer;flex:auto;min-height:36px;padding:6px;border:0;border-radius:9px;
  font:inherit;font-weight:650;color:inherit;background:#ffffff14;line-height:1.35;text-shadow:none
}
#god-wish .film .shutter{color:#090d14;background:var(--ink,#f8fafc);font-weight:750}
@media(hover:hover){
  #god-wish.framing .hd:hover,#god-wish .film button:hover{background:#ffffff29}
  #god-wish .film .shutter:hover{background:#ddecf9}
}
#god-wish.framing button:focus-visible{outline:2px solid #8fdafa;outline-offset:2px}
#god-wish.framing button:active{opacity:.75}
#god-wish .film button[aria-busy]{cursor:wait;opacity:.65}
#god-wish .film .meter{font-variant-numeric:tabular-nums;color:#ffdc8e;font-weight:650}
#god-wish .film .meter:empty{display:none}
#god-wish .film canvas{display:block;width:100%;border-radius:7px;aspect-ratio:1}
#god-wish .film .pair>*{position:relative;flex:1;min-width:0}
#god-wish .film .pair button{padding:4px 4px 6px}
#god-wish .film .pair button canvas{margin-bottom:5px}
#god-wish .film .pair+p{margin-top:8px}
#god-wish .film .pair .fav:after{
  content:"♥";position:absolute;right:4px;bottom:4px;border-radius:50%;background:#090d14db;
  color:#ffdc8e;font-size:13px;line-height:20px;width:20px;text-align:center
}
#god-wish .film .thumb{flex:none;width:44px}
#god-wish .film .note{color:#aab9cc;font-size:11.5px;line-height:1.4}
#god-wish .film .note:not(:empty){margin-top:6px}
body.mb-touch #god-wish.framing .hd{width:44px;height:44px;top:0;right:0}
body.mb-touch #god-wish .film h4{font-size:13px;padding-right:30px;margin-bottom:9px}
body.mb-touch #god-wish .film button{min-height:44px}
@media(max-height:640px) and (orientation:portrait){
  body.mb-port:has(#god-wish.framing){--film-width:min(280px,100vw - 24px)}
  body.mb-port #god-wish.framing{bottom:calc(152px + var(--mb-b,0px));max-height:calc(100dvh - 278px - var(--mb-b,0px))}
}
@media(max-height:660px){#god-wish .film .pair{max-width:124px;margin:auto}}
@media(min-width:740px){
  body.explore.mb-touch.mb-land #god-wish.framing{
    top:var(--edge-y)!important;left:calc(228px + var(--mb-l));transform:none;
    width:min(360px,calc(100vw - 504px - var(--mb-l) - var(--mb-r)))
  }
  body.mb-land #god-wish .film .pair{float:left;width:41%;margin:0 8px 0 0}
  body.mb-land #god-wish .film p{margin-top:0}
}
`;

// 카메라를 돌리는 것만으로도 끝낼 수 있다. 큰 이동은 다른 동네로 보고 다시 찍도록 한다.
export function compare(first, view) {
  const m = Math.hypot(first.x - view.x, first.z - view.z);
  const angle = Math.abs(Math.atan2(Math.sin(view.yaw - first.yaw), Math.cos(view.yaw - first.yaw))) * 180 / Math.PI;
  return { m: Math.floor(m), angle: Math.floor(angle), kind: m > 80 ? 'far' : m >= 12 ? 'walk' : angle >= 90 ? 'turn' : '' };
}

// 선택에 대한 시민의 대사. 게임용 글이며 심리 모형이나 생활 기록은 바꾸지 않는다.
export function reply(kind, pick, sit) {
  const quiet = ['busy', 'low', 'st_work', 'st_health', 'st_study'].includes(sit);
  if (kind === 'past') {
    if (quiet) return pick ? '전 지난번이요. 그날은 좀 느리게 흘렀죠.' : '저도 지난번이요. 이걸 또 같이 보네요.';
    return pick ? '저도 오늘이요. 다음엔 어디서 찍을까요?' : '전 오늘이요. 다시 만난 날이잖아요.';
  }
  if (kind === 'turn') {
    if (quiet) return pick ? '저도 뒤쪽이요. 늘 앞만 보고 다녔거든요.' : '전 뒤쪽이요. 가끔은 돌아봐도 되겠어요.';
    return pick ? '전 첫 장이요. 저쪽으로 쭉 가 보고 싶어요.' : '저도 첫 장이요. 이 길 끝이 궁금해졌어요.';
  }
  if (quiet) return pick ? '전 처음 그 자리요. 거기서 조금 더 쉴걸.' : '저도 첫 장이요. 잠깐 멈춘 게 좋았어요.';
  return pick ? '저도 두 번째요. 우리 조금만 더 걸을까요?' : '전 두 번째요. 몇 걸음에 이렇게 달라지네요.';
}

// 쓰기와 오래된 사진 정리를 한 트랜잭션에서 한다. 저장 불가 시에도 지금 찍은 사진은 내려받을 수 있다.
function album(id, record) {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('koop-two-views', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('pairs').createIndex('date', 'at');
    req.onerror = reject;
    req.onsuccess = () => {
      const db = req.result;
      const tx = db.transaction('pairs', record ? 'readwrite' : 'readonly'), store = tx.objectStore('pairs');
      const op = record ? store.put(record, id) : store.get(id);
      if (record) {
        const keys = store.index('date').getAllKeys();
        keys.onsuccess = () => { for (const key of keys.result.slice(0, -LIMIT)) store.delete(key); };
      }
      tx.oncomplete = () => resolve(op.result);
      tx.onabort = reject;
      db.close();
    };
  });
}

function canvas(source) {
  const c = document.createElement('canvas'), side = Math.min(source.width, source.height);
  if (!side) throw Error('no frame');
  c.width = c.height = SIZE;
  c.getContext('2d').drawImage(source, (source.width - side) / 2, (source.height - side) / 2, side, side, 0, 0, SIZE, SIZE);
  return c;
}
const encode = c => new Promise((resolve, reject) => c.toBlob(blob => blob ? resolve(blob) : reject(), 'image/jpeg', .83));

// 게임 루프가 먼저 예약한 다음 프레임에서 읽는다. 프레임 제한으로 건너뛴 화면은 기다린다.
function nextShot(g, active, take) {
  return new Promise((resolve, reject) => {
    const start = g.worldFrames;
    let tries = 0;
    function read() {
      try {
        if (!active() || document.hidden || ++tries > 60) return reject();
        if (g.worldFrames === start) return requestAnimationFrame(read);
        resolve(take());
      } catch (error) { reject(error); }
    }
    requestAnimationFrame(read);
  });
}

function printPair(images, pick, title, line) {
  const c = document.createElement('canvas');
  c.width = SIZE * 2 + 60; c.height = SIZE + 154;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff9ea'; ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = '#17544d'; ctx.font = 'bold 24px sans-serif'; ctx.fillText(title, 24, 42, c.width - 48);
  images.forEach((image, i) => ctx.drawImage(image, 24 + i * (SIZE + 12), 64));
  ctx.fillStyle = '#fa604f'; ctx.font = '36px sans-serif'; ctx.fillText('♥', SIZE - 20 + pick * (SIZE + 12), SIZE + 52);
  ctx.fillStyle = '#19312f'; ctx.font = '24px sans-serif'; ctx.fillText(line, 24, SIZE + 116, c.width - 48);
  c.toBlob(blob => {
    if (!blob) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'ko-op-pair.jpg'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }, 'image/jpeg', .92);
}

export function mount({ el, n, npc, sit, L, esc }) {
  const g = window.__game, D = document;
  if (!D.getElementById('two-views-css')) {
    const style = D.createElement('style'); style.id = 'two-views-css'; style.textContent = CSS; D.head.appendChild(style);
  }
  const panel = D.createElement('div'); panel.className = 'film'; panel.translate = false; el.appendChild(panel);
  const active = () => el.isConnected && el.classList.contains('framing') && npc.life?.n === n;
  const name = L(n.displayName || '동네 주민');
  let images = [], first, kind, result, busy = false, loaded = false, notice = '', session = 0;
  const view = () => {
    const { mode, pos, camYaw } = g.st;
    return mode === 'walk' && Number.isFinite(camYaw) && !window.__loopHook ? { x: pos.x, z: pos.z, yaw: camYaw } : null;
  };
  const text = k => esc(L(k));
  const btn = (a, label, style = '') => `<button type="button" data-do="${a}" class="${style}">${text(label)}</button>`;
  const again = () => btn('again', '다시 찍기');
  function tick() {
    if (!active() || busy || images.length !== 1) return;
    if (first.past) return;
    const now = view(), p = now && compare(first, now), meter = panel.querySelector('.meter');
    const msg = !p ? L('걸을 때 찍을 수 있어요.') : p.kind === 'far' ? L('너무 멀어요. 첫 장부터 다시 찍어 볼까요?')
      : p.kind ? L('좋아요! 이제 찍어 봐요.') : `${p.angle}° / 90°　${p.m} / 12 m`;
    if (meter.textContent !== msg) meter.textContent = msg;
  }
  const photoDate = () => new Date(result.at + 9 * 36e5).toISOString().slice(0, 10);
  function draw() {
    const focus = el.contains(D.activeElement);
    const title = result ? name : L('동네 두 컷');
    const detail = result ? photoDate() : name;
    let content = '';
    if (result) {
      content = `<div class="row pair"><div></div><div></div></div><p>“${text(result.line)}”</p>
        <div class="row">${btn('print', '사진 받기', 'shutter')}${again()}</div>`
        + (result.photos ? `<div class="row" style="margin-top:4px">${btn('past', '♥ 지난 사진에 이어 찍기')}</div>` : '');
    } else if (images.length === 2) {
      content = `<p>${text('어느 쪽이 더 좋아요? 사진을 골라 주세요.')}</p>
        <div class="row pair">${btn('0', '첫 장')}${btn('1', '두 번째 장')}</div>`;
    } else if (first) {
      content = `<div class="row hint"><p>${text(first.past ? '지난번에 고른 사진 옆에 오늘을 담아 봐요.' : '시점을 90° 돌리거나 12m 더 가 볼까요?')}</p></div>
        <p class="meter"></p><div class="row">${btn('snap', '두 번째 컷', 'shutter')}${again()}</div>`;
    } else {
      content = `<p>${text('오늘 본 길을 두 장만 남겨요. 마음에 드는 쪽을 보고 찍어 봐요.')}</p>
        <div class="row">${btn('snap', '첫 컷 찍기', 'shutter')}</div>`;
    }
    panel.innerHTML = `<h4>${esc(title)} <span>${esc(detail)}</span></h4>${content}<div class="note"></div>`;
    if (images.length === 1) {
      images[0].className = 'thumb'; panel.querySelector('.hint').prepend(images[0]);
    } else if (images.length === 2) {
      panel.querySelectorAll('.pair>*').forEach((slot, i) => {
        images[i].className = ''; slot.prepend(images[i]);
        if (result?.pick === i) slot.className = 'fav';
      });
    }
    panel.querySelector('.note').textContent = notice;
    tick();
    if (focus) panel.querySelector('button')?.focus({ preventScroll: true });
  }
  async function snap(button) {
    const run = session;
    busy = true; button.setAttribute('aria-busy', 'true'); button.textContent = L('찍는 중');
    try {
      const shot = await nextShot(g, () => active() && run === session, () => {
        const now = view(), change = first?.past ? { kind: 'past' } : now && first && compare(first, now);
        if (!now || (first && (!change.kind || change.kind === 'far'))) return null;
        return { now, kind: change?.kind, image: canvas(g.renderer.domElement) };
      });
      if (!shot) notice = L(first && view() ? '다른 각도나 자리에서 찍어 주세요.' : '걸을 때 찍을 수 있어요.');
      else {
        notice = ''; images.push(shot.image);
        first ||= shot.now; kind = shot.kind;
        const pending = !el.classList.contains('ok');
        dispatchEvent(new CustomEvent('koop:act', { detail: { fx: 'flash', icon: '📸' } }));
        if (pending && el.classList.contains('ok')) notice = el.querySelector('.wm small')?.textContent || '';
      }
    } catch { if (run === session) notice = L('화면을 담지 못했어요. 다시 찍어 주세요.'); }
    finally { busy = false; if (active()) draw(); }
  }
  async function pick(index) {
    const chosen = result = { pick: index, line: reply(kind, index, sit), at: Date.now() };
    notice = L('저장 중'); draw();
    try {
      const photos = await Promise.all(images.map(encode));
      await album(n.uuid, { ...chosen, photos });
      if (result === chosen) notice = L('이 기기에 최근 8명까지 한 쌍씩 보관해요.');
    } catch { if (result === chosen) notice = L('저장 공간이 없어요. 사진 받기로 간직하세요.'); }
    if (active() && result === chosen) panel.querySelector('.note').textContent = notice;
  }
  panel.onclick = e => {
    const b = e.target.closest('[data-do]'); if (!b || !active() || busy) return;
    const action = b.dataset.do;
    if (action === 'snap') snap(b);
    else if (action === 'past' && result?.photos) {
      images = [images[result.pick]]; first = { past: true }; result = null; notice = ''; draw();
    }
    else if (action === 'again') { result = first = null; images = []; notice = ''; draw(); }
    else if (action === 'print') printPair(images, result.pick, name + ' / ' + photoDate(), L(result.line));
    else if (!result && images.length === 2) pick(+action);
  };
  return {
    tick,
    close() { session++; el.classList.remove('framing'); },
    async open() {
      el.classList.add('framing');
      if (loaded) return draw();
      const run = ++session;
      panel.textContent = L('사진을 꺼내는 중');
      try {
        const entry = await album(n.uuid);
        if (entry) {
          const pair = await Promise.all(entry.photos.map(async blob => {
            const bitmap = await createImageBitmap(blob);
            try { return canvas(bitmap); } finally { bitmap.close(); }
          }));
          if (active() && run === session) {
            images = pair; result = entry;
          }
        }
      } catch { /* 저장소가 없어도 촬영한다. */ }
      if (active() && run === session) { loaded = true; draw(); }
    },
  };
}
