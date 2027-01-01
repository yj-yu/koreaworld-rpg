// 레벨이 오른 순간의 작은 카드와 메뉴의 선물 칸 (셈은 levels.js). 처음 필요할 때만 받는다. 타이머는 카드가 떠 있는 동안만.
//   카드는 오른쪽에 잠깐 떴다가 저절로 닫힌다. 안 골라도 선물은 남아 있어 메뉴에서 고른다.
import { GIFTS, giftText, levelOf, offer, take, titleOf, unspent } from './levels.js';
const D = document, L = s => window.__i18n?.tr?.(s) ?? s;
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const god = () => window.__god || { s: {} }, gf = () => god().s.gf || {}, xpNow = () => window.__game?.quests?.state?.xp || 0;
const desc = (g, n) => { const [t, v] = giftText(g, n); return L(t).replace('{v}', v); };
const SHOW = 16000, DONE = 3500;
const CSS = `#god-lv{position:fixed;z-index:44;left:0;top:0;box-sizing:border-box;width:min(316px,calc(100vw - 28px));padding:11px 13px 9px;border-radius:14px;
background:linear-gradient(160deg,#2b2110f5,#0e131cf5 55%);border:1px solid #fbbf2466;box-shadow:0 8px 26px #0006;color:#f8fafc;font:500 13px/1.45 "Pretendard Variable",system-ui,-apple-system,sans-serif;word-break:keep-all;overflow-wrap:anywhere;opacity:0;transform:translateY(8px);transition:opacity .2s,transform .2s}
#god-lv.on{opacity:1;transform:none}#god-lv .h{display:flex;align-items:baseline;gap:8px}#god-lv .h b{font-size:19px;color:#ffdc8e;white-space:nowrap}#god-lv .h span{font-weight:700}
#god-lv button[data-later]{margin-left:auto;padding:4px 6px;font-size:11.5px;font-weight:600;color:#cbd5e1;white-space:nowrap;align-self:center}
#god-lv p{margin:3px 0 0;color:#cbd5e1;font-size:12px}#god-lv .tb{display:block;height:2px;margin-top:8px;border-radius:2px;background:#ffffff18;overflow:hidden}
#god-lv .tb::before{content:"";display:block;height:100%;background:#ffdc8e;transform-origin:left;animation:god-lv-t var(--d) linear forwards}@keyframes god-lv-t{to{transform:scaleX(0)}}
:where(#god-lv,#ui-gift) button{all:unset;box-sizing:border-box;cursor:pointer}
.gift-c{display:grid;gap:6px;margin-top:8px}.gift-c button{display:grid;grid-template-columns:26px 1fr;gap:0 8px;align-items:center;min-height:42px;padding:5px 10px;border-radius:10px;background:#ffffff10;border:1px solid #ffffff1f}
.gift-c i{font-style:normal;font-size:19px;grid-row:1/3}.gift-c b{font-size:13px;line-height:1.3}.gift-c small{font-size:11.5px;color:#cbd5e1;line-height:1.35}
.gift-c button:hover{background:#fbbf2426;border-color:#fbbf2466}.gift-c button:active{background:#fbbf2440}:is(#god-lv,#ui-gift) button:focus-visible{outline:2px solid #ffdc8e;outline-offset:1px}
body.mb-touch #god-lv{width:min(244px,calc(100vw - 24px));padding:9px 11px 8px}
body.mb-touch #god-lv.mini{width:auto;max-width:188px;padding:0}#god-lv.mini button{display:flex;align-items:center;gap:8px;min-height:44px;padding:4px 12px;font-size:13px;font-weight:700}#god-lv.mini b{color:#ffdc8e;font-size:16px;white-space:nowrap}
body:is(.photo-mode,.ui-modal,.map-open) #god-lv,body:has(#npc-drawer.open,#ui-menu.open,#ph.on,#ui-nearby[open]) #god-lv{visibility:hidden}
#ui-gift{grid-column:1/-1;padding:12px 14px;border-radius:12px;background:linear-gradient(150deg,#fbbf2414,#ffffff0a);border:1px solid #fbbf2433;font-size:13px;line-height:1.5}
#ui-gift>b{color:#ffdc8e}#ui-gift .own{display:flex;flex-wrap:wrap;gap:4px 12px;margin-top:6px;font-size:12px;color:#cbd5e1}
`;
const style = () => { if (D.getElementById('god-lv-css')) return; const s = D.createElement('style'); s.id = 'god-lv-css'; s.textContent = CSS; D.head.append(s); };
const rows = () => offer(gf()).map(g => `<button type="button" data-gift="${g[0]}"><i>${g[1]}</i><b>${esc(L(g[2]))}</b><small>${esc(desc(g, (gf()[g[0]] || 0) + 1))}</small></button>`).join('');

let el = null, next = null, tm = 0, wait = 0;
// 다른 카드나 창이 떠 있으면 비켰다가 보인다
const busy = () => D.body.matches('.ui-modal,.photo-mode,.map-open') || !!D.querySelector('#god-vg,#god-wake,#ui-menu.open,#ph.on,#npc-drawer.open,#ui-coach.open,#koop-me,#quest-modal[style*="flex"],#ui-nearby[open]');
const close = () => { clearTimeout(tm); const old = el; el = null; if (!old) return; old.classList.remove('on'); setTimeout(() => old.remove(), 250); };
/** 비어 있는 자리 고르기: 지금 보이는 창들과 겹치는 넓이가 가장 작은 곳, 같으면 오른쪽, 화면 가운데(인물)는 피한다. 띄울 때 한 번만 잰다 */
export function freeSpot(w, h, W, H, boxes) {
  let best = null, cost = Infinity;
  for (const [x, side] of [[W - w - 12, 0], [12, 200], [(W - w) / 2, 6000]])
    for (let y = 12; y <= Math.max(12, H - h - 12); y += 12) {
      let c = side + Math.abs(y + h / 2 - H * .5);
      for (const b of boxes) c += 1e4 * (Math.max(0, Math.min(x + w, b.right) - Math.max(x, b.left)) > 0 && Math.max(0, Math.min(y + h, b.bottom) - Math.max(y, b.top)) > 0 ? 1 + (Math.min(x + w, b.right) - Math.max(x, b.left)) * (Math.min(y + h, b.bottom) - Math.max(y, b.top)) / 1e3 : 0);
      if (c < cost) { cost = c; best = [x, y]; }
    }
  return best;
}
function place(me) {
  const W = innerWidth, H = innerHeight, boxes = [];
  const scan = (list, deep) => {
    for (const e of list) {
      if (e === me || /^(CANVAS|SCRIPT|STYLE|LINK)$/.test(e.tagName) || !(e.checkVisibility?.({ opacityProperty: true, visibilityProperty: true }) ?? true)) continue;
      const b = e.getBoundingClientRect();
      if (deep && (!b.width || !b.height || b.width * b.height > W * H * .4)) scan(e.children, deep - 1);
      else if (b.width && b.height && b.width * b.height < W * H * .4) boxes.push(b);
    }
  };
  scan(D.body.children, 3);
  const [x, y] = freeSpot(me.offsetWidth, me.offsetHeight, W, H, boxes);
  me.style.left = x + 'px'; me.style.top = y + 'px';
}
/** quests.js reward()가 레벨이 오른 순간 부른다. 몰아서 오르면 마지막 것 한 장 */
export function levelUp(d) {
  next = d; if (wait) return;
  const t0 = Date.now(), go = () => {
    if (busy() && Date.now() - t0 < 6e4) return void (wait = setTimeout(go, 800));
    wait = 0; const n = next; next = null; if (!busy()) show(n);
  };
  go();
}
function show({ to }, full) {
  style(); close();
  const left = unspent(xpNow(), gf());
  // 휴대폰은 화면이 좁아 한 줄로 먼저 알리고, 누르면 펼친다
  if (!full && left && D.body.classList.contains('mb-touch')) {
    el = D.createElement('div'); el.id = 'god-lv'; el.className = 'mini'; el.setAttribute('role', 'status');
    el.innerHTML = `<button type="button"><b>Lv.${to}</b><span>🎁 ${esc(L('선물 고르기'))}</span></button>`;
    D.body.append(el); const me = el; place(me); requestAnimationFrame(() => me.classList.add('on'));
    globalThis.__koopSfx?.cue?.('race_fanfare', .4);
    el.onclick = () => show({ to }, 1); tm = setTimeout(close, SHOW);
    return;
  }
  el = D.createElement('div'); el.id = 'god-lv'; el.setAttribute('role', 'status'); el.style.setProperty('--d', SHOW + 'ms');
  el.innerHTML = `<div class="h"><b>Lv.${to}</b><span>${esc(L(titleOf(to)))}</span>${left ? `<button type="button" data-later>${esc(L('나중에'))}</button>` : ''}</div>`
    + (left ? `<p>${esc(L('선물을 하나 골라요. 메뉴에서 나중에 골라도 돼요'))}</p><div class="gift-c">${rows()}</div>` : `<p>${esc(L('레벨이 올랐어요'))}</p>`) + '<i class="tb"></i>';
  D.body.append(el); const me = el; place(me); requestAnimationFrame(() => me.classList.add('on'));
  if (!full) globalThis.__koopSfx?.cue?.('race_fanfare', .4);
  el.onclick = e => {
    if (e.target.closest('[data-later]')) return close();
    const id = e.target.closest('[data-gift]')?.dataset.gift; if (!id || !take(id, xpNow())) return;
    globalThis.__koopSfx?.cue?.('reward', .4);
    const g = GIFTS.find(g => g[0] === id), more = unspent(xpNow(), gf());
    el.innerHTML = `<div class="h"><b>${g[1]}</b><span>${esc(L(g[2]))}</span></div><p>${esc(desc(g, gf()[id]))}</p>${more ? `<p>${esc(L('고를 수 있는 선물 {0}개가 메뉴에 있어요').replace('{0}', more))}</p>` : ''}`;
    clearTimeout(tm); tm = setTimeout(close, DONE);
  };
  tm = setTimeout(close, left ? SHOW : DONE);
}
/** 메뉴 홈의 내 기록 카드 아래: 고를 선물 셋과 받은 선물 */
export function menu(after) {
  if (!after?.isConnected) return;
  style();
  let box = D.getElementById('ui-gift');
  if (!box) { box = D.createElement('div'); box.id = 'ui-gift'; after.after(box); box.onclick = e => { const id = e.target.closest('[data-gift]')?.dataset.gift; if (id && take(id, xpNow())) { globalThis.__koopSfx?.cue?.('reward', .4); menu(after); box.querySelector('[data-gift]')?.focus?.({ preventScroll: true }); } }; }
  const left = unspent(xpNow(), gf()), own = GIFTS.filter(g => gf()[g[0]] > 0), lv = levelOf(xpNow());
  box.innerHTML = `<b>🎁 ${esc(left ? L('고를 수 있는 선물 {0}개').replace('{0}', left) : L('신의 선물'))}</b>`
    + (left ? `<div class="gift-c">${rows()}</div>` : `<div class="own"><span>${esc(L('Lv.{0}이 되면 선물을 하나 더 골라요').replace('{0}', lv + 1))}</span></div>`)
    + (own.length ? `<div class="own">${own.map(g => `<span>${g[1]} ${esc(desc(g, Math.min(g[3], gf()[g[0]])))}</span>`).join('')}</div>` : '');
}
