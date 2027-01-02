// 오늘의 소원 (docs/STORY.md): 깃든 사람의 마음 상태(psyche.js 모형 추정)에 맞는 소원 하나를 정하고,
// 플레이어가 세상에서 직접 해 주면 이루어진다. 친구에게 가기, 쉬는 곳에 머무르기, 가게나 시민 대화(E 키), 알바로 벌기.
// 이루면: 외로운 사람은 오늘 외로움이 풀리고(psyche comfort, 상황판 집계에도 반영), 흔적 한 줄, 경험치, 신의 기록(소원을 들어준 사람 수).
// 번들 밖 모듈. vignette.js가 새로 깃들 때만 부른다. 소원이 있는 동안만 1초에 한 번 거리를 본다(그리기 코드 없음).
// 글: public/data/god/wishes.json (놀이용 글)
import { isRestDay } from '../lib/kr-holidays.js';
import { cityRules } from '../lib/city-rules.js';
import { noWork } from '../lib/kr-occupation.js';
import { wishXp } from './levels.js';
import { nextStreak, kday as day } from '../lib/streak.js';
const D = document, U = p => new URL(p, D.baseURI).href;
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const G = () => window.__game;
// 영어 화면: 틀 글을 먼저 사전(public/i18n/en.json)으로 바꾼 뒤 이름을 채운다 (채운 글은 사전 키와 맞지 않으므로)
const L = s => window.__i18n?.tr?.(s) ?? s;
const god = () => window.__god || { s: {}, sv() {} };
const CSS = `#god-wish{position:fixed;left:12px;bottom:206px;z-index:11;max-width:min(330px,70vw);padding:6px 12px 6px 10px;border-radius:14px;background:#1c1530e6;border:1px solid #fbbf2455;
color:#f1f5f9;font:600 12px/1.4 system-ui,-apple-system,'Apple SD Gothic Neo','Malgun Gothic',sans-serif;box-shadow:0 4px 14px #0005;pointer-events:none;transition:opacity .3s,border-color .3s}
#god-wish small{display:block;color:#fbbf24;font-size:10.5px;font-weight:800;letter-spacing:.04em}#god-wish em{font-style:normal;color:#c4b5fd;font-weight:700;margin-left:4px}
#god-wish .au{pointer-events:auto;cursor:pointer;display:block;margin-top:4px;padding:3px 9px;border:0;border-radius:99px;background:#7c3aed;color:#fff;font:700 11px system-ui,sans-serif}#god-wish .au.on{background:#475569}
body:has(#bigmap[style*="flex"]) #god-wish{display:none}#god-wish.ok{border-color:#4ade80aa}#god-wish.first.min{outline:2px solid #fde68a;outline-offset:3px;animation:gwPulse 1.6s ease-in-out infinite}@keyframes gwPulse{50%{outline-color:#fde68a22}}#god-wish .rp{color:#fde68a;font-weight:600;letter-spacing:0;margin-top:3px}#god-wish .hop{display:block;margin-top:5px;min-height:34px;padding:6px 10px;border-radius:9px;border:1px solid #fde68a88;background:#fde68a1f;color:#fde68a;font:inherit;font-weight:700;cursor:pointer;text-align:left}#god-wish .hop:hover{background:#fde68a33}#god-wish .hop:disabled{opacity:.6;cursor:wait}#god-wish.ok small{color:#4ade80}body.photo-mode #god-wish{display:none}
body.mb-touch #god-wish{left:8px;bottom:calc(env(safe-area-inset-bottom,0px) + 274px);max-width:58vw;font-size:11.5px}
body.mb-touch.mb-land #god-wish{bottom:calc(env(safe-area-inset-bottom,0px) + 224px)}
#god-wish{padding-right:30px}#god-wish .hd{pointer-events:auto;cursor:pointer;position:absolute;top:3px;right:3px;width:24px;height:24px;border:0;border-radius:8px;background:#ffffff14;color:#e9d5ff;font:800 14px/24px system-ui,sans-serif;padding:0}
#god-wish .hd:hover{background:#ffffff2a}#god-wish .wm:empty,#god-wish .ws:empty{display:none}#god-wish .wm:not(:empty)+.ws{margin-top:5px;padding-top:4px;border-top:1px solid #ffffff1f}
#god-wish .sw{display:flex;gap:5px;align-items:baseline;line-height:1.35}#god-wish .sw b{font-weight:400;width:1.2em;text-align:center}#god-wish .sw em{margin-left:auto;padding-left:6px;white-space:nowrap}#god-wish .sw.ok{color:#86efac}
#god-wish{overflow-wrap:anywhere}
#god-wish .chip{display:none}#god-wish.min{max-width:min(260px,46vw);padding:4px 10px;cursor:pointer;pointer-events:auto}
#god-wish.min>:not(.chip){display:none}
#god-wish.min .chip{position:relative;display:block;width:100%;min-height:24px;padding:0 14px 0 0;border:0;background:none;cursor:pointer;font:inherit;font-weight:700;text-align:left;color:#fde68a;white-space:normal}
#god-wish .chip::after{content:"";position:absolute;top:50%;right:1px;width:5px;height:5px;border:solid currentColor;border-width:1.5px 1.5px 0 0;transform:rotate(-45deg)}
#god-wish button:focus-visible{outline:2px solid #fde68a;outline-offset:2px}
#god-wish .duo{display:block;pointer-events:auto;cursor:pointer;font:inherit;background:#164649;color:#b2fff0;border:1px solid #6eedce66;border-radius:9px;padding:5px 8px;margin-top:5px;min-height:32px}
#god-wish .duo:active,#god-wish .duo[aria-busy]{background:#276662;opacity:.7}
#god-wish.min{display:flex;align-items:center;gap:5px}
#god-wish.min .duo{display:block;flex:none;margin:0;padding:3px 6px;line-height:1.25}
#god-wish.min .duo::before{content:"";display:block;margin:2px auto;width:14px;height:10px;border:1.5px solid;border-radius:3px;background:radial-gradient(circle,currentColor 2px,transparent 3px)}
#god-wish.min .chip{min-width:0}
#god-wish:not(.min) .duo>span:first-child,#god-wish.min .duo>span+span{display:none}
body.mb-touch #god-wish:not(.min) .wm>small:first-child,body.mb-touch #god-wish:not(.min) .wm:empty+.ws>small:first-child{padding-right:25px;min-height:28px}
body.mb-touch #god-wish .hd{width:28px;height:28px;line-height:28px}
/* 8차: 낮은 가로 화면에서 펼친 소원은 왼쪽 줄에 자리가 없어 화면 위로 잘렸다. 위치판 아래 가운데에 펼친다 */
body.mb-touch.mb-land #god-wish:not(.min){left:50%;bottom:auto;top:calc(56px + var(--mb-t,0px));transform:translateX(-50%);max-width:min(300px,38vw);max-height:calc(100vh - 70px);max-height:calc(100dvh - 70px);overflow:auto;touch-action:pan-y;overscroll-behavior:contain}
body.mb-land #god-wish .sd-grip{pointer-events:auto;touch-action:none}
/* 9차: 장소 카드에 지금 할 일 한 줄이 늘 붙어 카드가 약 17px 길다. 그만큼 아래에서 펼친다 */
body.mb-touch.mb-land:has(#hud #hud-me:not([hidden])) #god-wish:not(.min){top:calc(74px + var(--mb-t,0px));max-height:calc(100dvh - 200px - var(--mb-t,0px) - var(--mb-b,0px))}
@media(min-width:740px){
  /* 왼쪽 조이스틱, 오른쪽 상황 버튼과 아래쪽 탑승 안내 사이에 큰 소원과 작은 소원을 나란히 놓는다. */
  body.mb-touch.mb-land #god-wish:not(.min){
    left:calc(50% - 54px);width:min(360px,calc(100vw - 456px - var(--mb-l,0px) - var(--mb-r,0px)));
    max-height:calc(100dvh - 182px - var(--mb-t,0px) - var(--mb-b,0px))
  }
  body.mb-land #god-wish:not(.min,.framing):has(.wm:not(:empty)){display:grid;grid-template-columns:1fr 1fr;column-gap:9px}
  body.mb-land #god-wish .wm{grid-row:1/3}
  body.mb-land #god-wish .wm:not(:empty)+.ws{margin:0;padding:0;border:0}
  body.mb-land #god-wish .ws>small:first-child{padding-right:24px}
  body.mb-land #god-wish:not(.min) .duo{align-self:end}
}`;

let J = null, cur = null, request = 0;
const WALK_MAX = 700; // 이보다 멀면 차(자동 주행)로 간다. 가까운 청크(약 900 m)만 길 정보가 있다

// 걷는 길 찾기: 가까운 청크 도로(streamer.roadWaysAround, 등급 c 0 고속, 1~3 간선, 4 생활, 5 진입, 6 보도, 7 오솔길)를
// 3 m 격자로 이은 무향 그래프에서 A*. 고가(ys)는 뺀다. 찻길은 너비 반 + 1.3 m 만큼 진행 방향 오른쪽(보도)으로 비켜 걷는다.
// 반환: [x0, z0, x1, z1, ...] 또는 null. 한 번 찾는 데 수 ms (길 수천 개), 20초나 길을 벗어났을 때만 다시 찾는다.
export function walkRoute(g, x0, z0, x1, z1) {
  const S = g.streamer; if (!S?.roadWaysAround) return null;
  const R = Math.hypot(x1 - x0, z1 - z0) / 2 + 220, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const key = new Map(), X = [], Z = [], adj = [];
  // 4 m 안의 꼭짓점은 같은 점으로 본다 (길이 만나는 곳의 좌표가 청크나 길마다 조금씩 달라 이어지지 않던 것)
  const node = (x, z) => {
    const gx = Math.round(x / 4), gz = Math.round(z / 4);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const i of key.get((gx + a) * 100003 + gz + b) || []) if (Math.hypot(X[i] - x, Z[i] - z) < 4) return i;
    const i = X.length, k = gx * 100003 + gz; X.push(x); Z.push(z); adj.push([]); (key.get(k) || key.set(k, []).get(k)).push(i); return i;
  };
  for (const s of S.roadWaysAround(cx, cz, R)) {
    if (s.ys || !s.pts || s.pts.length < 2) continue;
    const m = s.c === 0 ? 3 : s.c <= 2 ? 1.15 : s.c >= 6 ? .9 : 1, off = s.c <= 5 && s.w >= 6 ? s.w / 2 + 1.3 : 0;
    let a = node(s.pts[0][0], s.pts[0][1]);
    for (let i = 1; i < s.pts.length; i++) {
      const b = node(s.pts[i][0], s.pts[i][1]); if (a === b) continue;
      const L = Math.hypot(X[b] - X[a], Z[b] - Z[a]) * m; adj[a].push(b, L, off); adj[b].push(a, L, off); a = b;
    }
  }
  if (X.length < 2) return null;
  let s0 = -1, s1 = -1, d0 = 60, d1 = 80;
  for (let i = 0; i < X.length; i++) { const a = Math.hypot(X[i] - x0, Z[i] - z0), b = Math.hypot(X[i] - x1, Z[i] - z1); if (a < d0) { d0 = a; s0 = i; } if (b < d1) { d1 = b; s1 = i; } }
  if (s0 < 0 || s1 < 0) return null;
  const n = X.length, cost = new Float64Array(n).fill(Infinity), via = new Int32Array(n).fill(-1), vo = new Float32Array(n), H = [];
  const push = (f, id) => { let i = H.push([f, id]) - 1; while (i) { const p = (i - 1) >> 1; if (H[p][0] <= f) break; [H[i], H[p]] = [H[p], H[i]]; i = p; } };
  const pop = () => { const t = H[0], l = H.pop(); if (H.length) { H[0] = l; let i = 0; for (;;) { const a = 2 * i + 1, b = a + 1; let m = i; if (a < H.length && H[a][0] < H[m][0]) m = a; if (b < H.length && H[b][0] < H[m][0]) m = b; if (m === i) break; [H[i], H[m]] = [H[m], H[i]]; i = m; } } return t; };
  cost[s0] = 0; push(0, s0);
  for (let it = 0; H.length && it < 40000; it++) {
    const [f, u] = pop(); if (u === s1) break; if (f > cost[u] + Math.hypot(X[u] - x1, Z[u] - z1) + 1e-6) continue;
    const A2 = adj[u];
    for (let q = 0; q < A2.length; q += 3) { const v = A2[q], c = cost[u] + A2[q + 1]; if (c < cost[v]) { cost[v] = c; via[v] = u; vo[v] = A2[q + 2]; push(c + Math.hypot(X[v] - x1, Z[v] - z1), v); } }
  }
  if (via[s1] < 0 && s1 !== s0) return null;
  const ids = []; for (let k = s1; k >= 0; k = via[k]) ids.push(k); ids.reverse();
  const out = [];
  for (let i = 0; i < ids.length; i++) {
    const a = ids[Math.max(0, i - 1)], b = ids[Math.min(ids.length - 1, i + 1)], o = Math.max(vo[ids[i]], i + 1 < ids.length ? vo[ids[i + 1]] : 0);
    let dx = X[b] - X[a], dz = Z[b] - Z[a]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    out.push(X[ids[i]] - dz * o, Z[ids[i]] + dx * o); // 진행 방향 오른쪽 = (-dz, dx), 우측 보행
  }
  out.push(x1, z1);
  return out;
}

// 소원 대상 자리: 친구, 동료, 이웃은 그 사람이 있을 만한 곳, 나머지는 깃든 사람 자신의 장소
function spot(w, n, npc) {
  if (w.k !== 'meet' && w.k !== 'stay') return {};
  const rel = k => { const r = (n.rel || []).find(x => x[1] === k); return r && npc.who?.(r[0]); };
  // A call or a chat has a recipient, not a point on the map.
  if (w.ask) {
    const id = rel(w.to === 'nb' ? 'n' : w.to)?.uuid;
    return id && npc.canContact?.(id) ? {id} : null;
  }
  if (w.home) {
    const myLife = npc.life?.n === n && G()?.life;
    if (w.home === 'family' && (myLife?.hasFamily ? !myLife.hasFamily() :
        !n.family_type || /혼자|1인/.test(n.family_type))) return null;
    if (myLife?.home) {
      const h = myLife.home();
      return h && Number.isFinite(h.x) && Number.isFinite(h.z) ? {x:h.x, z:h.z, label:h.name || ''} : null;
    }
  }
  const a = n.anchors || {};
  const at = w.to === 'f' ? rel('f')?.anchors?.leisure
    : w.to === 'c' ? rel('c')?.anchors?.work
    : w.to === 'nb' ? rel('n')?.anchors?.home
    : w.to === 'l' ? a.leisure || a.home : w.to === 'w' ? a.work : a.home;
  const O = G()?.manifest?.origin; if (!at || !O || !Number.isFinite(+at.lat) || !Number.isFinite(+at.lon)) return null;
  const x = (+at.lon - O.lon) * O.kx, z = -(+at.lat - O.lat) * O.kz;
  const home = a.home;
  if (w.k === 'meet' && home &&
      Math.hypot((at.lon-home.lon)*O.kx,(at.lat-home.lat)*O.kz) <= 35) return null;
  return { x, z, label: at.label || '' };
}

const onFoot = g => {
  const st = g.st;
  return st.mode === 'walk' && st.onGround && !st.inCar && !st.bike && !st.seat &&
    !g.traffic?.riding && !g.interact?.inside;
};

// Sample a stride once for both kinds of wish. Passengers are grounded
// walkers too, and even a short teleport replaces the tpFrom reference.
function sample(box) {
  const g = G(), p = !D.hidden && g?.st?.pos, from = box.from;
  box.from = null;
  if (!p) return;
  let m = 0;
  if (onFoot(g)) {
    const tp = g.st.tpFrom;
    if (from && from.tp === tp) m = Math.hypot(p.x-from.x,p.z-from.z);
    box.from = {x:p.x,z:p.z,tp};
  }
  box.steps = m >= .2 && m <= 8 ? m : 0;
  box.SM?.tick(p,box.steps);
  box.photos?.tick();
  return p;
}

// The preview and live HUD must use the same calendar, availability and destination rules.
function selectWish(n, npc, sit, hr) {
  // w: 1 = 일하는 사람의 소원(퇴근 뒤 한잔, 정시 퇴근). 무직, 65세 이상, 20세 미만에게는 내지 않는다
  // h: [시작, 끝) 시각이 붙은 소원은 그 사람 시계(hr)가 그 사이일 때만 (점심 약속은 점심때, 퇴근 뒤 한잔은 저녁에)
  const rest = isRestDay(), nw = noWork(n), atH = c => !(c.w && nw) && (c.wd == null || c.wd === +!rest) && (hr == null || !c.h || (c.h[0] <= c.h[1] ? hr >= c.h[0] && hr < c.h[1] : hr >= c.h[0] || hr < c.h[1]));
  const pool = (J.w[sit] || J.w[sit === 'relief' ? 'fine' : 'ok'] || []).filter(atH);
  const h = (n.uuid.charCodeAt(2) || 0) + +day().slice(8);
  let w = null, at = null;
  for (let i = 0; i < pool.length && !w; i++) { const c = pool[(h + i) % pool.length], p = spot(c, n, npc); if (p) { w = c; at = p; } }
  return { w, at };
}

function wishData() {
  return J || fetch(U('data/god/wishes.json')).then(r => r.json());
}

export async function preview({ n, npc, sit, hr, fill, v }) {
  if (god().s.w?.[n.uuid] === day()) return null;
  J = await wishData();
  const { w } = selectWish(n, npc, sit, hr);
  return w ? fill(L(w.t), v) : null;
}

/** 깃든 순간 vignette.js가 부른다. 반환: 소원 한 줄(카드 머리에 넣을 글) 또는 null */
export async function start({ n, sit, v, npc, fill, onDone, hr }) {
  const life = npc.life;
  if (!life || life.n !== n) return null;
  stop();
  // An old body's timers, queued route and reply may still be alive until
  // the next tick. Invalidate them at the actual handoff, including A-B-A.
  globalThis.addEventListener?.('koop:body', stop);
  const token = request;
  const [data,small] = await Promise.all([
    wishData(),
    import(U('god/small-wish.js')).catch(() => null)
  ]);
  if (request !== token || npc.life !== life) return null;
  J = data;
  const s = god().s; s.w ||= {};
  // 소원 상자: 큰 소원(오늘의 소원, 하나)과 작은 소원(지금 몸 상태에서 생기는 것, small-wish.js). 둘 다 선택이고, 접어 둘 수 있다(s.wh, 다음에도 접힌 채)
  if (!D.getElementById('god-wish-css')) { const st = D.createElement('style'); st.id = 'god-wish-css'; st.textContent = CSS; D.head.appendChild(st); }
  const el = D.createElement('div'); el.id = 'god-wish'; el.setAttribute('role', 'status');
  el.innerHTML = `<button type="button" class="hd" aria-label="${esc(L(J.ui.hide))}" title="${esc(L(J.ui.hide))}">▾</button><div class="wm" id="wish-main"></div><div class="ws" id="wish-small"></div><button type="button" class="chip" aria-controls="wish-main wish-small"></button>`;
  D.body.appendChild(el);
  const wm = el.querySelector('.wm'), chip = el.querySelector('.chip');
  const box = { el, wm };
  // 한 사람의 소원과 같은 자리를 쓴다. 사진과 보관함은 열 때만 불러온다.
  const duo = D.createElement('button');
  duo.type = 'button'; duo.className = 'duo'; duo.title = L('동네 두 컷');
  duo.setAttribute('aria-label', duo.title);
  duo.innerHTML = `<span>${esc(L('두 컷'))}</span><span>${esc(L('동네 두 컷'))}</span>`;
  el.appendChild(duo);
  let SM = null, big = 0;
  const upChip = () => {
    const sm = SM?.count() || 0;
    const main = box.t && big;
    const label = L(main ? J.ui.chip1 || J.ui.chip : J.ui.chip);
    const detail = box.result || label + (main ? ': ' + box.t : '') + (sm ? ' (+' + sm + ')' : '');
    chip.title = detail;
    chip.setAttribute('aria-label', detail);
    chip.textContent = D.body.classList.contains('explore') ? (box.result ? L('소원 완료') : label) : '⭐ ' + detail;
  };
  const hide = el.querySelector('.hd');
  const setMin = m => {
    const focused = el.contains(D.activeElement);
    if (m) box.photos?.close();
    el.classList.toggle('min', !!m);
    if (!m && !s.wo) { s.wo = 1; el.classList.remove('first'); }
    chip.setAttribute('aria-expanded', String(!m));
    s.wh = m ? 1 : 0; god().sv(); upChip();
    if (focused) (m ? chip : hide).focus({ preventScroll: true });
  };
  // 기본은 작은 버튼으로 접혀 있다(화면을 가리지 않게). 데스크톱에서 펼쳐 둔 사람만 다음에도 펼친 채, 폰은 늘 접힌 채 시작
  if (s.wh !== 0 || D.body.classList.contains('mb-touch')) el.classList.add('min');
  // 처음 받는 소원: 한 번 펼쳐 볼 때까지 칩이 천천히 빛난다 (새 플레이어가 소원이 어디 있는지 찾게)
  if (!s.wo) el.classList.add('first');
  chip.setAttribute('aria-expanded', String(!el.classList.contains('min')));
  el.addEventListener('keydown', e => {
    if (e.key === ' ' || e.key === 'Enter') e.stopPropagation();
    if (e.key === 'Escape' && !el.classList.contains('min')) { e.stopPropagation(); setMin(1); }
  });
  duo.onclick = async e => {
    e.stopPropagation();
    if (duo.hasAttribute('aria-busy')) return;
    duo.setAttribute('aria-busy', 'true');
    try {
      const mod = await import(U('god/two-views.js'));
      if (!el.isConnected || npc.life?.n !== n) return;
      box.photos ||= mod.mount({ el, n, npc, sit, L, esc });
      el.classList.remove('min');
      chip.setAttribute('aria-expanded', 'true');
      hide.focus({ preventScroll: true });
      await box.photos.open();
    } catch { G()?.toast?.(L('사진기를 열지 못했어요. 다시 눌러 주세요.')); }
    finally { duo.removeAttribute('aria-busy'); }
  };
  el.addEventListener('click', e => { if (e.target.closest('.duo')) return; if (e.target.closest('.hd')) { e.stopPropagation(); setMin(1); } else if (el.classList.contains('min')) { e.stopPropagation(); setMin(0); } }, true);
  SM = small?.mount(el.querySelector('.ws'),J,n,upChip);
  box.SM = SM; box.upChip = upChip;
  let completeHomeWish;
  if (G()) G().wishHome = activity => {
    if (request !== token || npc.life !== life || life?.n !== n) return;
    SM?.home?.(activity);
    completeHomeWish?.(activity);
  };
  if (s.w[n.uuid] === day()) return smallOnly(box, npc, n); // 오늘 이 사람의 큰 소원은 이미 들어줌: 작은 소원만
  const { w, at } = selectWish(n, npc, sit, hr);
  if (!w) return smallOnly(box, npc, n);
  const text = fill(L(w.t), v); big = 1; box.t = text;
  const me = { n, w, at, el, t: 0, won0: null, done: false };
  cur = me;
  const current = () => cur === me && !me.done && npc.life === life && s.w[n.uuid] !== day();
  const guest = () => npc.active?.find(a => a.npc?.uuid === at.id && !(a.ab || a.kdT || a.xg || a._crossWalk));
  if (w.ask) {
    const offer = { ask:w.ask, reply:w.reply, role:w.to, finish:byText => finish(byText) };
    G().wishTalk = id => id === at.id && current() && npc.canContact(id) ? offer : null;
  }
  if (G()) G().wishAt = Number.isFinite(at?.x) ? at : null; // 택시 행선지 (interact/city-interact.js taxi)
  G()?.ensureQuests?.().then(q => { me.won0 = q.state.won; }, () => {});
  // 10차 비평 (폰): '14m 동'의 동이 동네 이름(○○동)처럼 읽혔다. 위쪽 일정 줄처럼 화살표를 붙인다 (북쪽 기준)
  const dirOf = (x, z, p) => { const k = Math.round(((Math.atan2(x - p.x, p.z - z) * 57.3 + 360) % 360) / 45) & 7; return '↑↗→↘↓↙←↖'[k] + ' ' + L(J.ui.dirs[k]); };
  // 거리나 남은 시간이 바뀔 때만 새로 그리고 키보드로 고른 버튼을 유지한다.
  let sub0 = '', lastHtml = '';
  const show = sub => {
    sub0 = sub; if (me.done) return;
    const html = `<small><span>${esc(fill(L(J.ui.k), v))}</span></small><span translate="no">${esc(text)}</span>${sub ? `<em>${sub}</em>` : ''}<button type="button" class="au${me.au ? ' on' : ''}">${esc(L(me.au ? J.ui.autoOff : me.action || J.ui.auto))}</button>${me.au?.m ? `<em>${esc(me.au.m)}</em>` : me.note ? `<em>${esc(me.note)}</em>` : ''}`;
    if (html === lastHtml) return;
    const focused = wm.contains(D.activeElement);
    wm.innerHTML = lastHtml = html;
    if (focused) wm.querySelector('.au').focus({ preventScroll: true });
  };
  const note = t => { me.note = L(t); clearTimeout(me.nt); me.nt = setTimeout(() => { me.note = ''; show(sub0); }, 4000); show(sub0); };
  const anyPh = w.k === 'act' && w.fx?.length === 1 && w.fx[0] === 'flash'; // 사진 소원: 정해진 곳 없이 어디서든 (사진 모드로 한 장)
  // Reuse the wish button and ordinary phone thread. Never navigate to
  // an empty landmark when the person is at work or asleep.
  const contact = p => {
    const a = guest(), d = a && Math.hypot(a.x-p.x,a.z-p.z);
    const near = a && npc.canMeet(a);
    const walk = a && d > 4.5 && d <= WALK_MAX && onFoot(G());
    me.target = near || walk ? a : null;
    if (me.au && me.target !== me.au.T.ag) auStop();
    me.action = near ? '말 걸기' : walk ? '걸어서 만나기' : '문자 쓰기';
    show(near ? esc(L('대화에서 첫마디를 골라 보세요.')) :
      walk ? `${Math.round(d)}m ${dirOf(a.x,a.z,p)}` : esc(L('지금은 문자로 안부를 전해도 좋아요.')));
  };
  if (w.ask) contact(G().st.pos);
  else show(anyPh ? esc(L(D.body.classList.contains('mb-touch') ? '동네 두 컷이나 사진 모드로 한 장 찍어 보세요' : J.ui.anyPhoto)) : '');
  // 알아서 하기: 누르면 소원 장소(친구, 쉬는 곳, 맞는 가게, 가까운 시민, 일터)로 걸어가고(멀면 버스, 지하철로 친다) 도착하면 그 일을 시작한다.
  // 가게는 메뉴를 열고, 시민은 말을 건다. 사람이 방향키나 조이스틱을 쓰면 바로 멈춘다.
  const MV = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Escape'];
  const xz = a => { const O = G()?.manifest?.origin; return a && O && Number.isFinite(+a.lat) ? { x: (+a.lon - O.lon) * O.kx, z: -(+a.lat - O.lat) * O.kz } : null; };
  const pickT = () => {
    const p = G().st.pos, a = n.anchors || {};
    if (w.ask) {
      const ag = me.target;
      return ag && {ag,get x() {return ag.x;},get z() {return ag.z;},r:2.5};
    }
    if (w.k === 'meet' || w.k === 'stay') return { x: at.x, z: at.z, r: w.home ? 29 : w.k === 'meet' ? 20 : 8 };
    if (w.k === 'earn') { const q = xz(a.work || a.home); return q && { ...q, r: 15, job: 1 }; }
    if (w.fx.includes('talk')) { // 가까운 시민 (지금 깃든 사람 말고)
      let best = null, bd = 400; for (const ag of npc.active || []) { if (!ag?.npc || ag.npc.uuid === n.uuid) continue; const d = Math.hypot(ag.x - p.x, ag.z - p.z); if (d < bd) { bd = d; best = ag; } }
      return best && { ag: best, get x() { return best.x; }, get z() { return best.z; }, r: 2.5 };
    }
    // 이 소원에 맞는 가게: 실제 간판(signs.js signInfo) 이름을 가게 종류로 나누고, 그 종류 메뉴에 맞는 활동이 있는지 본다 (city-interact.json)
    const CI = me.ci; if (!CI) return null;
    const ok = new Set(Object.entries(CI.menu).filter(([, m]) => m.some(r => w.fx.includes(r[2]))).map(([k]) => k));
    let best = null, bd = 1500;
    for (const grp of G().streamer.root?.children || []) for (const o of grp.children) for (const sg of o.userData.signInfo || []) {
      const d = Math.hypot(sg[0] - p.x, sg[1] - p.z); if (d >= bd || sg[2] - (G().heightAt?.(sg[0], sg[1]) ?? p.y) > 7) continue; // 위층 간판(바닥에서 7m 넘게)은 걸어 들어갈 수 없다
      const hit = CI.re.find(([, re]) => !re || re.test(sg[3])), k = hit && (hit[1] || sg[4] === 0 ? hit[0] : 'info');
      if (ok.has(k) || (sg[4] === 0 && w.fx.includes("eat"))) /* 간판 분류 0 = 음식점 */ { bd = d; best = { x: sg[0], z: sg[1], r: 4.5, shop: sg[3], c: { kind: 'shop', sk: k, x: sg[0], z: sg[1], d: 0, r: 5, name: sg[3], cat: sg[4], icon: hit?.[2] || '🏬', label: sg[3] + ' ' + (hit?.[3] || '') } }; }
    }
    if (best || me.again) return best;
    // 근처 간판이 아직 없으면(거리 글씨는 가까운 청크만 만든다) 그 사람의 단골 장소로 먼저 가서 다시 찾는다
    const q = xz(a.leisure || a.home); return q && { ...q, r: 25, again: 1 };
  };
  const kd = e => { if (me.au && e.isTrusted && MV.includes(e.code)) auStop(J.ui.autoStop); };
  const pd = e => { if (me.au && e.target?.closest?.('#mb-stickzone,#mb-stick')) auStop(J.ui.autoStop); };
  const auStop = msg => {
    const A = me.au; if (!A) return; me.au = null; cancelAnimationFrame(A.raf); A.W?.stop(); if (A.w) G()?.keys?.delete('KeyW'); if (A.ph === 'car' && A.tr?.autopiloting) A.tr.autopilot(false);
    removeEventListener('keydown', kd, true); removeEventListener('pointerdown', pd, true);
    msg ? note(msg) : show(sub0);
  };
  // Auto can walk to the bed, stove or table. Leave the decision and any
  // payment in the ordinary furniture menu, even when already at home.
  const guideHome = async g => {
    if (!current() || me.entering || g.home?.room?.visit) return;
    const door = spot(w, n, npc);
    if (!door || !g.home?.active && Math.hypot(door.x-g.st.pos.x, door.z-g.st.pos.z) >= 30) return;
    me.entering = true;
    try {
      if (!g.home?.active && (!onFoot(g) || !await g.enterHome?.())) return;
      const home = g.home;
      if (!current() || !home?.active || home.room?.visit) return;
      const dinner = w.home === 'family';
      if (dinner && !home.fam().length) return note('지금은 집에 식구가 없어요. 다들 돌아오면 같이 먹어요.');
      const key = dinner ? home.room.meal ? 'eatHome' : 'cook' : 'nap';
      if (await home.approach(key, current, dinner) && current()) setMin(1);
    } catch { if (current()) note(J.ui.autoNone); }
    finally { me.entering = false; }
  };
  const auStart = async () => {
    const g = G(); if (!g?.st) return;
    if (w.home && g.home?.active) return guideHome(g);
    if (w.ask) {
      if (!g.wishTalk?.(at.id)) return note('지금은 조금 시간을 두고 연락해요.');
      if (!me.target) {
        const ph = await g.phone?.().catch(() => null);
        if (!current()) return;
        if (ph?.writeTo?.(at.id)) return setMin(1);
        return note('지금은 문자를 쓸 수 없어요. 잠시 뒤에 다시 시도해요.');
      }
      if (me.target !== guest()) return contact(g.st.pos);
      if (npc.canMeet(me.target)) {
        if (npc.openDrawer?.(at.id)) setMin(1);
        return;
      }
      if (!onFoot(g) || Math.hypot(me.target.x-g.st.pos.x,me.target.z-g.st.pos.z) <= 4.5) return contact(g.st.pos);
    }
    if (anyPh) return duo.click();
    if (g.traffic?.riding || g.st.seat) return note(J.ui.autoWait);
    if (g.st.mode === 'drive' || g.st.mode === 'fly') g.setMode?.('walk'); // 차나 하늘에서 누르면 내려서 걷는다
    if (g.st.mode !== 'walk') return note(J.ui.autoWait);
    if (w.k === 'act' && !w.fx.includes('talk') && !me.ci) {
      const cj = await cityRules().catch(() => null);
      if (cj) me.ci = { menu: cj.menu || {}, re: cj.shop.map(([k, re, icon, verb]) => [k, re && new RegExp(re, 'i'), icon, verb]) };
    }
    // 간판 글씨는 청크가 들어온 뒤 조금 늦게 생기므로 몇 초 다시 찾아본다
    let T = pickT();
    for (let i = 0; i < (me.again ? 8 : 3) && (!T || T.again) && !me.done; i++) { await new Promise(r => setTimeout(r, 1000)); T = pickT() || T; }
    if (!T) return note(J.ui.autoNone);
    const NV = await import(U('nav/nav.js')).catch(() => null); // 1m 칸 길 찾기: 건물을 돌아 보도로, 횡단보도와 교차로로 건넌다 (public/nav/nav.js)
    if (!current() || me.au || w.ask && T.ag !== guest()) return;
    const A = me.au = { T, t0: performance.now(), lt: performance.now(), lp: null, st: 0, sk: 0, w: 0, k: 0, rt: null, rT: 0, ph: 'walk', m: T.shop || '', W: NV?.walker(g), gx: null, wr: '' };
    addEventListener('keydown', kd, true); addEventListener('pointerdown', pd, true); show(sub0);
    const P = g.st.pos;
    const arrive = async () => {
      A.W?.stop(); if (A.w) { g.keys.delete('KeyW'); A.w = 0; }
      if (w.ask) {
        if (guest() === T.ag && npc.canMeet(T.ag) && npc.openDrawer?.(at.id)) { setMin(1); return auStop(); }
        return auStop('안전한 보도에서 가까이 다가가 말을 걸어 보세요.');
      }
      if (T.ag) { await npc.openDrawer?.(T.ag.npc.uuid); await npc.chat?.(T.ag.npc.uuid); return auStop(); }
      if (T.shop) { const ci = await g.ensureInteract?.(); for (let i = 0; i < 8 && ci?.current?.kind !== 'shop'; i++) await new Promise(r => setTimeout(r, 200)); ci?.current?.kind === 'shop' ? ci.use?.() : ci?.run?.(T.c); return auStop(); } // 문 앞에서 그 가게 메뉴를 연다 (E 키와 같은 창)
      if (T.again) { me.au = null; me.again = 1; cancelAnimationFrame(A.raf); removeEventListener('keydown', kd, true); removeEventListener('pointerdown', pd, true); return auStart(); }
            if (T.job) { (await g.phone?.())?.go?.('job'); return auStop(); }
      if (w.home) { auStop(); return guideHome(g); }
      if (w.k === 'stay') { A.m = L(J.ui.autoStay); show(sub0); return; } // 머무르는 동안은 그대로 둔다 (1초 점검이 시간을 센다)
    };
    // 걸을 길: 가까운 청크의 실제 길(보도, 골목, 찻길 가장자리)을 이은 그래프에서 A*로 찾는다. 찻길은 오른쪽 보도 쪽으로 비켜 걷는다.
    const plan = () => {
      const Gl = A.ph === 'toCar' ? A.sub : T, R = A.rt = walkRoute(g, P.x, P.z, Gl.x, Gl.z); A.k = 0; A.rT = 0; if (!R) return;
      // 지금 자리에서 가장 가까운 꼭짓점 다음부터 걷는다 (다시 찾을 때 뒤로 돌아가지 않게)
      let bd = Infinity; for (let i = 0; i < R.length; i += 2) { const q = Math.hypot(R[i] - P.x, R[i + 1] - P.z); if (q < bd) { bd = q; A.k = i; } }
      if (A.k + 2 < R.length) { const ax = R[A.k + 2] - R[A.k], az = R[A.k + 3] - R[A.k + 1]; if ((P.x - R[A.k]) * ax + (P.z - R[A.k + 1]) * az > 0) A.k += 2; }
    };
    const step = () => {
      if (me.au !== A) return;
      A.raf = requestAnimationFrame(step);
      const now = performance.now(), dt = Math.min(.25, (now - A.lt) / 1e3); A.lt = now;
      if (me.done) return auStop();
      if (A.ph === 'car') { // 차로 이동: 도로 그래프 자동 주행(src/traffic). 다 오면 내려서 걷는다
        if (g.st.mode !== 'drive') { A.ph = 'walk'; A.rt = null; A.gx = null; return; }
        if (!A.tr?.autopiloting && (A.ct += dt) > 1.2) { g.setMode?.('walk'); A.ph = 'walk'; A.rt = null; A.gx = null; A.m = ''; show(sub0); }
        return;
      }
      if (A.ph === 'wait') return;
      if (g.st.mode !== 'walk') return auStop();
      if (A.arr) return;
      const d = Math.hypot(T.x - P.x, T.z - P.z);
      if (d <= T.r) { A.arr = 1; return void arrive(); }
      if (w.ask && (!A.W || d > WALK_MAX)) return auStop('안전한 보도에서 가까이 다가가 말을 걸어 보세요.');
      if (d > WALK_MAX && !A.far) { A.far = 1; void ride(d); return; }
      const Gl = A.ph === 'toCar' ? A.sub : T;
      if (A.ph === 'toCar' && Math.hypot(Gl.x - P.x, Gl.z - P.z) < 6) { void startCar(); return; }
      if (A.W) { // 1m 칸 길 찾기로 걷는다. 움직이는 목표(사람)는 4m 넘게 움직이면 다시 찾는다. 정말 길이 없을 때만 옮긴다
        A.W.step(dt);
        if (A.wr !== 'go' || A.gx === null || Math.hypot(Gl.x - A.gx, Gl.z - A.gz) > 4) {
          A.gx = Gl.x; A.gz = Gl.z; A.wr = 'go'; const toCar = A.ph === 'toCar';
          A.W.go(Gl.x, Gl.z, { r: toCar ? 5 : T.r }).then(res => {
            if (me.au !== A || res === 'stopped') return; A.wr = res;
            if (res === 'blocked') return auStop('길을 건너기 어려워서 보도에서 멈췄어요.');
            if (toCar) { if (res === 'failed') void startCar(); return; }
            if (res === 'arrived' || Math.hypot(T.x - P.x, T.z - P.z) < 12) { A.arr = 1; return void arrive(); }
            if (w.ask) return auStop('안전한 보도에서 가까이 다가가 말을 걸어 보세요.');
            const q = T.ag ? { x: T.x + 1.5, z: T.z + 1.5 } : (g.streamer.nearestRoad?.(T.x, T.z, 25) || T); A.gx = null; void g.teleport(q.x, q.z);
          });
        }
        return;
      }
      if (!A.rt) plan(); // 다시 찾기는 길에서 벗어났을 때만 (주기적으로 바꾸면 갈림길에서 오락가락한다)
      const R = A.rt;
      let tx = Gl.x, tz = Gl.z;
      if (R) {
        while (A.k < R.length - 2 && Math.hypot(R[A.k] - P.x, R[A.k + 1] - P.z) < 2.6) A.k += 2;
        // 길에서 25 m 넘게 벗어나면(밀리거나 막혀서) 다시 찾는다
        if (Math.hypot(R[A.k] - P.x, R[A.k + 1] - P.z) > 40) { plan(); return; }
        if (A.k < R.length - 2) { tx = R[A.k]; tz = R[A.k + 1]; }
      }
      g.st.camYaw = Math.atan2(tx - P.x, tz - P.z) - Math.PI; if (!A.w) { g.keys.add('KeyW'); A.w = 1; }
      A.fr = (A.fr || 0) + 1;
      if ((A.st += dt) > 1.6 && A.fr >= 45) { A.fr = 0; // 시간과 프레임 둘 다 채워야 막힘 판정 (느린 기기에서 잘못 막힘으로 보지 않게)
        const moved = A.lp ? Math.hypot(P.x - A.lp[0], P.z - A.lp[1]) : 9;
        if (moved < .8 && d < 9) { A.arr = 1; return void arrive(); } // 벽이나 사람에 막혀도 가까우면 도착
        if (moved < .8) { // 막힘: 다음 꼭짓점으로 넘기고, 세 번 막히면 그 꼭짓점으로 살짝 건너뛴다
          if (R && A.k < R.length - 2) A.k += 2;
          if (++A.sk >= 3) { A.sk = 0; const q = R && A.k < R.length ? { x: R[A.k], z: R[A.k + 1] } : (g.streamer.nearestRoad?.(T.x, T.z, 25) || T); void g.teleport(q.x, q.z); }
        } else A.sk = 0;
        A.lp = [P.x, P.z]; A.st = 0;
      }
    };
    // 먼 곳(걸을 길 정보가 없는 거리): 차도(자동 주행 도로 그래프)까지 걸어가 내 차를 불러 타고 자동 주행한다. 도착하면 내려서 마저 걷는다.
    // 차를 쓸 수 없으면(도로 그래프 없음 등) 대중교통을 탄 것으로 치고 옮긴다.
    const ride = async d => {
      A.W?.stop(); if (A.w) { g.keys.delete('KeyW'); A.w = 0; }
      A.ph = 'wait'; A.dd = d;
      const tr = A.tr = await g.ensureTraffic?.().catch(() => null);
      if (me.au !== A) return;
      const E = tr?.graph?.edges; let q = null, bd = 300;
      if (E && g.toggleCar) for (const e of E) { if (e.dead || e.ys || !e.pts || e.c > 4) continue; const Pp = e.pts; for (let i = 0; i + 3 < Pp.length; i += 2) { const dd = Math.hypot(Pp[i] - P.x, Pp[i + 1] - P.z); if (dd < bd) { bd = dd; q = { x: Pp[i], z: Pp[i + 1], yaw: Math.atan2(-(Pp[i + 2] - Pp[i]), -(Pp[i + 3] - Pp[i + 1])) }; } } }
      if (!q) return hop();
      A.sub = q; A.rt = null; A.m = L(J.ui.autoToCar); show(sub0); A.ph = 'toCar';
    };
    const startCar = async () => {
      A.ph = 'wait'; A.W?.stop(); if (A.w) { g.keys.delete('KeyW'); A.w = 0; }
      g.toggleCar(true); for (let i = 0; i < 30 && g.st.mode !== 'drive'; i++) await new Promise(r => setTimeout(r, 200)); // 차 모델을 처음 받을 때는 조금 걸린다
      if (me.au !== A) return;
      const c = g.st.car, q = A.sub;
      if (g.st.mode === 'drive' && c) { c.pos.x = q.x; c.pos.z = q.z; c.yaw = q.yaw; c.speed = 0; } // 차는 찻길 위, 가는 방향으로 선다
      if (g.st.mode === 'drive' && A.tr?.autopilot(true, T.x, T.z)) { A.ct = 0; A.ph = 'car'; A.m = L(J.ui.autoCar); show(sub0); return; }
      if (g.st.mode === 'drive') g.setMode?.('walk');
      return hop();
    };
    const hop = async () => {
      const d = A.dd, r = g.streamer.nearestRoad?.(T.x, T.z, 60), q = r || { x: T.x, z: T.z };
      A.m = L((d < 1500 ? J.ui.autoBus : J.ui.autoSub).replace('{m}', Math.round(d / 1000 * (d < 1500 ? 4 : 2.5) + 5))); show(sub0); // 이동 시간은 거리로 어림 (추정)
      await g.teleport(q.x, q.z); A.lp = null; A.st = 0; A.rt = null; A.gx = null; A.ph = 'walk';
    };
    A.raf = requestAnimationFrame(step);
  };
  wm.onclick = e => { if (!e.target.closest('.au')) return; me.au ? auStop() : void auStart(); };
  const finish = (byText = false) => {
    if (!current()) return;
    auStop(); me.done = true;
    if (w.ask) G().wishTalk = null;
    if (G()?.wishAt === at) G().wishAt = null;
    const today = day(), visit = s.vt?.[n.uuid];
    const firstHelp = visit?.[0] !== today || visit[1] === 'intercom';
    s.w[n.uuid] = today; s.wn = (s.wn || 0) + 1;
    if (firstHelp) {
      globalThis.__koopOwn?.count('help');
      (s.wd ||= {})[today] = (s.wd[today] || 0) + 1;
      for (const k of Object.keys(s.wd)) if (k < today) delete s.wd[k];
    }
    const k = Object.keys(s.w); if (k.length > 300) delete s.w[k[0]];
    // 인연: 같은 사람의 소원을 다른 날 들어줄수록 깊어진다 (s.b[uuid] = [횟수, 마지막 날]). 피드에 그 뒤 이야기가 이어지고 보너스가 커진다
    const B = s.b ||= {}, fresh = B[n.uuid]?.[1] !== today;
    const bn = (B[n.uuid]?.[0] || 0) + (fresh ? 1 : 0);
    delete B[n.uuid]; B[n.uuid] = [bn, today]; // 맨 뒤로 옮겨 오래된 것부터 지운다
    const kb = Object.keys(B); if (kb.length > 200) delete B[kb[0]];
    const xp = wishXp(J.xp + (J.bondXp || 0) * (Math.min(bn, 3) - 1)); // 선물 '소원의 기쁨'
    if (w.comfort || bn >= 2) import(U('npc/psyche.js')).then(m => m.load(D.baseURI)).then(P => {
      if (npc.life === life) P.comfort(n);
    }).catch(() => {});
    // 답장: 안부, 인사, 고민, 기분 나누기 소원은 1분쯤 뒤 그 사람에게서 문자가 온다 (깃든 몸의 폰, 같은 몸일 때만)
    if (w.rp) { const r0 = (n.rel || []).find(x => x[1] === (w.to === 'nb' ? 'n' : w.to)), fr = r0 && npc.who?.(r0[0]);
      // 실제로 마주쳤을 때(30m 안에 그 사람이 있었음)나 문자로 끝냈을 때만: 그 동네만 걷고 못 만났는데 답장이 오던 것 (10차 비평)
      const P = G()?.st?.pos, ag = fr && npc.active?.find(a => a.npc === fr), saw = byText || (ag && P && Math.hypot(ag.x - P.x, ag.z - P.z) < 30);
      if (fr && saw) setTimeout(() => { if (npc.life !== life) return; G()?.phone?.().then(ph => { if (npc.life !== life || !ph?.inbox) return; ph.inbox('💬 ' + L(fr.displayName), L(w.rp), fr.uuid); G()?.toast?.('💬 ' + L('{0}의 답장이 왔어요').replace('{0}', L(fr.displayName))); }).catch(() => {}); }, 60000); }
    const result = byText ? (w.to === 'f' ? '{f}에게 문자를 보냈습니다' : '{nb}에게 문자를 보냈습니다') : w.e;
    const e = fill(result, v), t = s.t ||= {}; t[n.uuid] = [today, e];
    if (w.p && !byText) { const fp = s.fp ||= {}; fp[n.uuid] = [today, fill(w.p, v)]; const k2 = Object.keys(fp); if (k2.length > 100) delete fp[k2[0]]; } // 피드에 그 사람이 쓰는 글(public/phone/feed.js)
    god().sv();
    // 하루 목표(J.goal명): 채운 날 연속 일수(s.ws = { d: 마지막 달성일, n })에 따라 보너스
    let gl = '';
    if (firstHelp && s.wd[today] === J.goal && !(s.ws?.d >= today)) {
      const ws = s.ws ||= { d: '', n: 0 };
      ws.n = nextStreak(ws.d, ws.n, today); ws.d = today; god().sv();
      const gx = wishXp(J.goalXp * Math.min(ws.n, 5));
      G()?.ensureQuests?.().then(q => q.addXp?.(gx, J.goalWon), () => {});
      gl = fill(L(J.ui.goal), { s: ws.n, x: gx, w: J.goalWon.toLocaleString() });
    }
    G()?.ensureQuests?.().then(q => q.addXp?.(xp, 0), () => {});
    box.result = '✓ ' + e;
    big = 0; upChip(); el.classList.add('ok'); wm.innerHTML = `<small>${esc(fill(L(J.ui.done), v))}</small><span translate="no">${esc(fill(L(byText ? result : w.r), v))}</span><em>${esc(fill(L(J.ui.xp), { x: xp }))}</em>${bn > 1 ? `<small>🤝 ${esc(fill(L(fresh && bn === 3 ? J.ui.bondUp : J.ui.bondLv), { n: v.n, b: Math.min(bn, 3) }))}</small>` : ''}<small>${esc(L(fill(J.ui.today, { c: s.wd[day()], g: J.goal })))}</small>${gl ? `<small>🎉 ${esc(gl)}</small>` : ''}`;
    onDone?.(e);
    // 마음의 파문(public/god/ripple.js): 기분이 곁의 친구, 이웃, 식구에게 번진다 (Fowler와 Christakis 2008 모형 추정)
    import(U('god/ripple.js')).then(R => R.onWish(n).then(h => { if (!h || cur !== me || !wm.isConnected) return; wm.insertAdjacentHTML('beforeend', h); const b = wm.querySelector('[data-hop]'); b?.addEventListener('click', e => { e.stopPropagation(); b.disabled = true; b.textContent = '🕊️ …'; R.hop(b.dataset.hop).then(ok => { if (!ok && b.isConnected) b.disabled = false; }); });
      // 다음 도울 사람: 마음 보기를 켜고 큰 지도를 연다 (파란 점을 누르면 그 사람이 목적지)
      const nx = D.createElement('button'); nx.type = 'button'; nx.className = 'hop nx'; nx.textContent = '💗 ' + L('다음 도울 사람 찾기'); wm.append(nx);
      nx.addEventListener('click', e => { e.stopPropagation(); const g = window.__game; import(U('god/heart.js')).then(H => { if (!H.state().on) window.__heart?.(); setTimeout(() => g?.map && !g.map.bigOpen && g.map.toggleBig(g.st), 2500); }); nx.remove(); });
      // 나누고 싶은 순간: 지금 화면에 한 줄을 얹은 공유 카드 (public/share/share.js, 올리는 건 플레이어가 직접)
      const sh = D.createElement('button'); sh.type = 'button'; sh.className = 'hop nx'; sh.textContent = '📸 ' + L('이 순간 공유'); wm.append(sh);
      sh.addEventListener('click', e => { e.stopPropagation(); const k = Object.keys(god().s.gl || {}).length; window.__game?.ensureUi?.().then(u => u.share?.(`${L('{0} 씨의 소원을 들어줬어요').replace('{0}', L(n.displayName))} 💗${k ? ` ${L('빛이 닿은 구 {0}/25').replace('{0}', k)}` : ''}`)); });
    })).catch(() => {});
    setTimeout(() => { if (cur !== me) return; wm.innerHTML = ''; el.classList.remove('ok'); box.result = ''; upChip(); }, 24000); // 큰 소원이 끝나도 작은 소원은 남는다 (다음 사람 찾기, 공유 단추를 누를 시간)
  };
  if (w.home) completeHomeWish = activity => {
    if (activity === w.home || w.home === 'nap' && activity === 'sleep') finish();
  };
  // 가게와 시민 대화가 보내는 활동. 깃든 사람 자신의 장면 선택(u가 그 사람)은 세지 않는다
  const onAct = e => {
    const d = e.detail || {};
    // A simulated work break restores social energy without a partner.
    if (d.fx === 'talk' && d.slot && d.work && !d.u) return;
    if (!me.done && w.k === 'act' && w.fx.includes(d.fx) && d.u !== n.uuid) finish();
  };
  addEventListener('koop:act', onAct);
  const tm = setInterval(() => {
    if (request !== token) return;
    if (npc.life !== life) return stop();
    const p = sample(box); if (!p) return;
    if (me.done) return;
    if (w.ask) return contact(p);
    if (w.k === 'earn') {
      G()?.ensureQuests?.().then(Q => { if (me.won0 == null) me.won0 = Q.state.won; const left = w.v - (Q.state.won - me.won0); left <= 0 ? finish() : show(esc(fill(L(J.ui.earn), { m: left.toLocaleString() }))); }, () => {});
      return;
    }
    if (w.k === 'act') return;
    if (w.home) {
      const d = Math.hypot(at.x - p.x, at.z - p.z);
      return show(d > 30 ? `${Math.round(d)}m ${dirOf(at.x, at.z, p)}` :
        esc(L(!G()?.home?.active ? '우리 집에 들어가 보기' : w.home === 'nap' ? '침대에서 눈 붙이기' :
          G().home.room?.meal ? '가족과 한 끼' : '부엌에서 요리하기')));
    }
    const d = Math.hypot(at.x - p.x, at.z - p.z);
    if (w.k === 'meet') {
      // A neighbourhood visit needs a few steps in the area. Neither
      // spawning in it nor driving through it tells us a walk happened.
      const inside = me.inside;
      me.inside = false;
      if (d > 35) return show(`${Math.round(d)}m ${dirOf(at.x, at.z, p)}`);
      if (!box.from || npc.atWalkingStop?.(d) === false)
        return show(esc(L('내려서 주변을 걸어 보세요.')));
      if (me.au?.arr) auStop();
      if (inside) me.t += box.steps;
      me.inside = true;
      return me.t >= 3 ? finish() : show(esc(L('이 근처를 조금 걸어 보세요.'))+` ${Math.floor(me.t)}/3m`);
    }
    if (d <= 40) { me.t++; if (me.t >= w.s) return finish(); show(esc(fill(L(J.ui.stay), { s: w.s - me.t }))); }
    else show(`${Math.round(d)}m ${dirOf(at.x, at.z, p)}`);
  }, 1000);
  const moved = ({ detail }) => {
    if (!current() || !Number.isFinite(detail?.x) || !Number.isFinite(detail?.z)) return;
    auStop();
    Object.assign(at, {x:detail.x, z:detail.z, label:detail.name || ''});
  };
  if (w.home) addEventListener('koop:own-home', moved);
  me.stop = () => { removeEventListener('koop:own-home', moved); auStop(); clearInterval(tm); removeEventListener('koop:act', onAct); SM?.stop(); el.remove(); };
  upChip();
  return text;
}

// 큰 소원 없이 작은 소원만 있을 때: 1초 점검과 정리만 둔다
function smallOnly(box, npc, n) {
  const { el, SM, upChip } = box;
  if (!SM) { el.remove(); return null; }
  const tm = setInterval(() => { if (npc.life?.n !== n) return stop(); sample(box); }, 1000);
  cur = { stop() { clearInterval(tm); SM.stop(); el.remove(); } };
  upChip();
  return null;
}

export function stop() {
  request++;
  if (G()) G().wishAt = G().wishTalk = G().wishHome = null;
  if (cur) { const c = cur; cur = null; c.stop?.(); }
}
