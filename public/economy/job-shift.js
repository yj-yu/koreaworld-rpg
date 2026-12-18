// 알바 근무 1분 동안 실제로 하는 일 (13차 비평, public/economy/economy.js 가 쓴다)
//   전에는 가게 앞에 1분 서 있으면 끝났다. 이제 그 가게의 시간대별 손님 곡선(economy.js HOURS, 추정)만큼 손님이 오고,
//   가게 카드와 같은 메뉴판(city-interact.json board, menu: 참가격 평균과 추정값)에서 주문을 낸다. 숫자 1 키나 카드 단추로 받는다.
//   받지 못한 손님은 기다리다 간다. 시급은 그대로다 (일한 시간만큼 받는다). 대신 가게가 그 사람을 기억한다:
//   잘 맞으면 그 가게 공고가 다시 뜨고, 절반도 못 받으면 한동안 뜨지 않는다 (놀이 규칙, 추정).
//   근무 한가운데 쉬는 시간(job-rules.js breakMin)에는 손님을 받지 않는다. 한 시간에 맞는 손님 수(0 ~ 3명)는 놀이 간격에 맞춘 단순화.
const h32 = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
// 멀티플레이는 근무가 실제 시간으로 흐른다 (economy.js): 그때는 한 시간에 LIVE_PER_HOUR 명까지 (가장 붐빌 때 5분에 한 명, 추정)
export const LIVE_PER_HOUR = 12;
export const WAIT_S = 8, PER_HOUR = 3, MIN_N = 2, GOOD = .8, BAD = .5, BAD_DAYS = 7, GOOD_DAYS = 30;
/** 근무 계획: [{ t: 근무 시작 뒤 초(0 ~ secs), h: 그때 시각, item, price }]. busyAt(h) 는 그 시각의 붐빔(0 ~ 1 남짓), menu 는 [[이름, 값], ...] */
export function planShift({ seed = '', h0, hours, breakMin = 0, secs = 60, busyAt, menu, perHour = PER_HOUR }) {
  const span = hours + breakMin / 60, b0 = hours / 2, b1 = b0 + breakMin / 60, out = [];
  const items = (menu || []).filter(m => m && m[1] > 0);
  const slots = [];
  for (let k = 0; k < hours; k++) { const a = k < b0 ? k : k + breakMin / 60; slots.push([a, a + 1]); } // 쉬는 시간을 건너뛴 일하는 한 시간들
  slots.forEach(([a, b], k) => {
    const n = Math.max(0, Math.min(perHour, Math.round(busyAt((h0 + a + .5) % 24) * perHour)));
    for (let j = 0; j < n; j++) out.push({ at: a + (j + .15 + .7 * (h32(seed + k + ':' + j) % 100) / 100) / n * (b - a) });
  });
  // 한산한 시간에도 한두 명은 온다
  for (let j = out.length; j < MIN_N; j++) { const s = slots[(h32(seed + 'm' + j) % slots.length)]; out.push({ at: s[0] + .2 + .6 * j / MIN_N }); }
  out.sort((p, q) => p.at - q.at);
  // 두 손님이 기다리는 시간이 겹치지 않게 벌린다 (끝에서는 앞으로 당긴다)
  const gap = (WAIT_S + 1) / secs * span, last = span - gap;
  for (let i = 0; i < out.length; i++) { if (i && out[i].at < out[i - 1].at + gap) out[i].at = out[i - 1].at + gap; if (out[i].at > b0 - gap && out[i].at < b1) out[i].at = b1; }
  const fit = out.filter(c => c.at <= last + 1e-9);
  return fit.map((c, i) => { const m = items.length ? items[h32(seed + 'i' + i) % items.length] : null; return { t: c.at / span * secs, h: (h0 + c.at) % 24, item: m ? m[0] : '', price: m ? m[1] : 0 }; });
}
/** 근무 평가: 받은 비율 -> 'good' | 'ok' | 'bad' */
export const grade = (served, n) => (n <= 0 ? 'ok' : served / n >= GOOD ? 'good' : served / n < BAD ? 'bad' : 'ok');
/** 그 가게가 이 사람을 어떻게 기억하나: rep = { d: 일한 날(KST 날짜 번호), g: 평가 } -> 'again' (다시 와 달라), 'no' (한동안 안 부름), '' */
export const recall = (rep, day) => (!rep ? '' : rep.g === 'good' && day - rep.d <= GOOD_DAYS ? 'again' : rep.g === 'bad' && day - rep.d < BAD_DAYS ? 'no' : '');

// 주문 카드: 화면 오른쪽 작은 카드 (하루 장면 카드와 같은 자리, 그 카드는 근무 동안 숨는다). 게임을 멈추지 않는다.
const CSS = `#job-order{position:fixed;right:14px;z-index:45;width:min(260px,42vw);padding:9px 11px 9px;border-radius:14px;background:linear-gradient(165deg,#10291fe8,#0e131ceb);color:#e5e7eb;box-shadow:0 10px 30px #0008;border:1px solid #6ee7b72b;font:500 12px/1.5 system-ui,-apple-system,'Apple SD Gothic Neo','Malgun Gothic',sans-serif;overflow:hidden}
#job-order .k{font-size:10.5px;font-weight:800;letter-spacing:.05em;color:#6ee7b7}#job-order .t{margin:4px 0 0;color:#f1f5f9;font-size:12.5px;overflow-wrap:anywhere}#job-order .t em{font-style:normal;color:#fde68a;margin-left:6px;white-space:nowrap}
#job-order button{all:unset;cursor:pointer;margin-top:6px;padding:5px 8px;border-radius:8px;background:#ffffff16;color:#f8fafc;font-weight:700;font-size:12px;display:flex;gap:7px;align-items:center;min-height:22px}#job-order button:hover{background:#ffffff2a}
#job-order kbd{font:800 10px system-ui;color:#0b0f16;background:#a7f3d0;border-radius:4px;padding:0 5px}body.mb-touch #job-order kbd{display:none}
#job-order .tb{position:absolute;left:0;bottom:0;height:2px;width:100%;background:#34d399;transform-origin:left;animation:job-order-t var(--d,8s) linear forwards}@keyframes job-order-t{to{transform:scaleX(0)}}
body:not(.mb-touch) #job-order{--map-space:272px;bottom:var(--map-space)}@media(max-width:1120px),(max-height:600px){body:not(.mb-touch) #job-order{--map-space:212px}}
body.mb-touch #job-order{right:calc(64px + var(--mb-r,0px));width:min(230px,58vw);top:calc(150px + var(--mb-t,0px));padding:8px 10px;font-size:11.5px}
body.mb-land #job-order{top:calc(10px + var(--mb-t,0px));right:calc(274px + var(--mb-r,0px))}
body.photo-mode #job-order,body.ui-modal #job-order,body:has(#npc-drawer.open,#ui-menu.open) #job-order{display:none}
body:has(#job-order) #god-vg{visibility:hidden}`;
/** 주문 카드를 띄운다. 받으면 onServe() 한 번. 돌려주는 close() 로 닫는다 (받지 못하고 닫으면 아무 일 없음) */
export function orderCard(D, { head, item, price, verb, ms = WAIT_S * 1e3 }, onServe) {
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
  if (!D.getElementById('job-order-css')) { const s = D.createElement('style'); s.id = 'job-order-css'; s.textContent = CSS; D.head.appendChild(s); }
  D.getElementById('job-order')?.remove();
  const el = D.createElement('div'); el.id = 'job-order'; el.setAttribute('role', 'status'); el.style.setProperty('--d', ms + 'ms');
  el.innerHTML = `<div class="k">${esc(head)}</div><p class="t"><span>${esc(item)}</span>${price ? `<em>${esc(price)}</em>` : ''}</p><button type="button"><kbd>1</kbd><span>${esc(verb)}</span></button><i class="tb"></i>`;
  D.body.appendChild(el);
  let open = true;
  const close = () => { if (!open) return; open = false; globalThis.removeEventListener?.('keydown', kd, true); el.remove(); };
  const serve = () => { if (!open) return; close(); onServe?.(); };
  const kd = e => {
    if (!open || e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.code !== 'Digit1' || /^(INPUT|TEXTAREA|SELECT)$/.test(D.activeElement?.tagName || '')) return;
    if (!el.isConnected || !el.getClientRects?.().length) return; // 메뉴나 폰에 가려 안 보이는 동안은 받지 않는다
    e.preventDefault(); e.stopImmediatePropagation(); serve();
  };
  globalThis.addEventListener?.('keydown', kd, true);
  el.querySelector('button').onclick = serve;
  return close;
}
/** 실제 시간 근무에서 el 초 일하고 나올 때 임금을 받는 시간(시): 가운데 쉬는 시간은 빼고, 약속한 시간까지만 */
export const paidHours = (elS, hours, breakMin = 0) => { const t = elS / 3600, b0 = hours / 2, b1 = b0 + breakMin / 60; return Math.max(0, Math.min(hours, Math.min(t, b0) + Math.max(0, t - b1))); };
