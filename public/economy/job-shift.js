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

let activeOrder;
/** 주문 카드를 띄운다. 받으면 onServe() 한 번. 돌려주는 close() 로 닫는다 (받지 못하고 닫으면 아무 일 없음) */
export function orderCard(D, { head, time, item, price, verb, ms = WAIT_S * 1e3 }, onServe) {
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
  activeOrder?.();
  const el = D.createElement('div');
  el.id = 'job-order';
  el.setAttribute('role', 'status');
  el.style.setProperty('--wait', ms + 'ms');
  el.innerHTML = `<div class="job-meta">
    <span>${esc(head)}</span>${time ? `<time>${esc(time)}</time>` : ''}
    <span class="job-left" aria-hidden="true"></span>
  </div>
  <div class="job-item"><strong>${esc(item)}</strong>${price ? `<span>${esc(price)}</span>` : ''}</div>
  <button type="button" data-primary aria-keyshortcuts="1"><kbd>1</kbd><span>${esc(verb)}</span></button>`;
  D.body.appendChild(el);
  const deadline = Date.now() + ms, left = el.querySelector('.job-left');
  let open = true, timer;
  const close = () => {
    if (!open) return;
    open = false;
    clearTimeout(timer);
    globalThis.removeEventListener?.('keydown', kd, true);
    activeOrder = null;
    el.remove();
  };
  const serve = () => {
    if (!open || Date.now() >= deadline) return;
    close();
    onServe?.();
  };
  const tick = () => {
    const remaining = deadline - Date.now();
    if (remaining <= 0) return close();
    left.textContent = '0:' + String(Math.ceil(remaining / 1000)).padStart(2, '0');
    timer = setTimeout(tick, (remaining - 1) % 1000 + 1);
  };
  const kd = e => {
    if (!open || e.repeat || e.isComposing || D.activeElement?.isContentEditable || e.ctrlKey || e.metaKey || e.altKey || e.code !== 'Digit1' || /^(INPUT|TEXTAREA|SELECT)$/.test(D.activeElement?.tagName || '')) return;
    if (!el.isConnected || !el.getClientRects?.().length) return; // 메뉴나 폰에 가려 안 보이는 동안은 받지 않는다
    e.preventDefault(); e.stopImmediatePropagation(); serve();
  };
  globalThis.addEventListener?.('keydown', kd, true);
  el.querySelector('button').onclick = serve;
  activeOrder = close;
  tick();
  return close;
}
/** 실제 시간 근무에서 el 초 일하고 나올 때 임금을 받는 시간(시): 가운데 쉬는 시간은 빼고, 약속한 시간까지만 */
export const paidHours = (elS, hours, breakMin = 0) => { const t = elS / 3600, b0 = hours / 2, b1 = b0 + breakMin / 60; return Math.max(0, Math.min(hours, Math.min(t, b0) + Math.max(0, t - b1))); };
