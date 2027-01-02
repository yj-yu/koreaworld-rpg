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
// 15차: 같은 업종에서 일해 본 횟수(경험)가 근무에 남는다 (economy.js 저장 work.exp = { 업종: 마친 근무 수 }, 옛 저장에는 없고 그때는 0번).
//   주문 받을 여유: 처음 8초에서 10번 일하면 12초까지 (손에 익으면 바쁜 시간에도 손님을 덜 놓친다, 놀이 규칙, 추정).
//   시급: 알바는 거의 최저임금에서 시작하고 경력 웃돈은 작다. 3번 일할 때마다 2%, 10%까지 (추정). 최저임금 아래로는 내려가지 않는다.
//   업종은 음식점, 소매 같은 큰 갈래다 (칼국수집 경험이 다른 밥집에도 통한다고 본 단순화).
export const WAIT_MAX_S = 12, EXP_FULL = 10, EXP_STEP = 3, EXP_PCT = .02, EXP_CAP = .1;
const shifts = n => Math.max(0, Math.floor(+n || 0));
/** 그 업종에서 n번 일한 사람이 주문 하나를 받을 수 있는 시간(초) */
export const waitS = n => WAIT_S + (WAIT_MAX_S - WAIT_S) * Math.min(1, shifts(n) / EXP_FULL);
/** 경력 웃돈 비율 (0 ~ EXP_CAP) */
export const expPremium = n => Math.min(EXP_CAP, Math.floor(shifts(n) / EXP_STEP) * EXP_PCT);
/** 경력을 넣은 시급 (10원 단위, 최저임금 아래로는 안 내려간다) */
export const expWage = (hourly, n, minWage = 0) => Math.max(minWage, Math.round(hourly * (1 + expPremium(n)) / 10) * 10);
/** 근무를 마친 뒤 경험: 끝까지 하면 1번, 실제 시간 근무를 중간에 나오면 일한 만큼 (0.01 단위) */
export const addExp = (n, paidH, hours) => Math.round(((+n > 0 ? +n : 0) + Math.max(0, Math.min(1, hours > 0 ? paidH / hours : 0))) * 100) / 100;
/** 근무 한 번이 길러 주는 생활 능력 (life.json skills) 과 경험치: 음식점은 요리, 학원은 지식, 나머지 손님 맞는 일은 매력. 놓친 손님이 많으면 없음 (추정) */
export const shiftSkill = (id, g) => [id === 'FOOD' ? 'cook' : id === 'EDU' ? 'know' : 'charm', g === 'good' ? 10 : g === 'bad' ? 0 : 5];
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
