import { createHampyeongMarketDay } from './hampyeong-market-day.js';

const STORAGE_KEY = 'koop.kw02.hampyeong-market-day.v1';
const MARKET_DAYS = [2, 7, 12, 17, 22, 27];
const dayOf = value => value instanceof Date ? value.getDate() : Number(value) || 1;
const minuteOf = value => {
  if (Number.isFinite(value)) return value;
  const d = value instanceof Date ? value : new Date(value);
  return d.getHours() * 60 + d.getMinutes();
};
const marketDay = day => MARKET_DAYS.includes(dayOf(day));
const nextMarketDay = day => {
  const start = dayOf(day);
  for (let i = 0; i <= 31; i++) {
    const candidate = ((start - 1 + i) % 31) + 1;
    if (MARKET_DAYS.includes(candidate)) return candidate;
  }
  return MARKET_DAYS[0];
};
const read = storage => {
  try { return storage?.getItem(STORAGE_KEY) || null; } catch { return null; }
};
const write = (storage, value) => {
  try { storage?.setItem(STORAGE_KEY, value); return true; } catch { return false; }
};

export function createHampyeongMarketDayController(options = {}) {
  const storage = options.storage || globalThis.localStorage;
  const clock = options.clock || (() => new Date());
  const toast = options.toast || (() => {});
  const layout = options.layout || {};
  const supplied = typeof options.service === 'function' ? options.service() : options.service;
  const service = supplied?.tick && supplied?.routePlan ? supplied : createHampyeongMarketDay({
    day: dayOf(clock()),
    minute: minuteOf(clock()),
    layout
  });
  let last = null;
  let closed = false;

  function dateState(input = clock()) {
    const day = dayOf(input);
    const minute = minuteOf(input);
    return { day, minute, market: marketDay(day), nextMarketDay: nextMarketDay(day) };
  }
  function sync(input = clock()) {
    if (closed) return snapshot();
    const date = dateState(input);
    service.tick(date);
    last = date;
    return snapshot();
  }
  function select(id) {
    const selected = service.selectReplacement(id);
    if (!selected) return { ok: false, reason: 'unavailable', ...snapshot() };
    toast('함평시장 임시정류장을 선택했습니다. 선택한 정류장까지 걸어가세요.');
    return { ok: true, selected, ...snapshot() };
  }
  function cancel() {
    service.cancelSelection();
    toast('임시정류장 선택을 취소했습니다.');
    return snapshot();
  }
  function save() {
    const payload = JSON.stringify({ schema: 1, savedAt: new Date().toISOString(), service: JSON.parse(service.save()) });
    write(storage, payload);
    return payload;
  }
  function restore() {
    const raw = read(storage);
    if (!raw) return false;
    try {
      const payload = JSON.parse(raw);
      const ok = service.restore(payload.service || payload);
      if (ok) last = dateState();
      return ok;
    } catch { return false; }
  }
  function chooseAndSave(id) {
    const result = select(id);
    if (result.ok) save();
    return result;
  }
  function snapshot() {
    const date = last || dateState();
    const state = service.state;
    const plan = service.routePlan();
    return {
      date,
      market: date.market,
      phase: plan.phase,
      active: plan.active,
      selectedReplacement: state.selectedReplacement,
      replacements: plan.active ? service.replacements() : [],
      walking: plan.walking,
      lastBus: plan.lastBus,
      recovery: plan.recovery,
      nextMarketDay: date.nextMarketDay
    };
  }
  function dispose() { closed = true; }
  sync();
  return { service, dateState, sync, select, cancel, save, restore, chooseAndSave, snapshot, dispose,
    get state() { return snapshot(); } };
}

function contextIsHampyeong(game) {
  const text = [
    game?.region, game?.province, game?.district, game?.place,
    game?.st?.region, game?.st?.place, game?.streamer?.korea?.region
  ].filter(Boolean).join(' ').toLowerCase();
  return text.includes('함평') || text.includes('hampyeong');
}

function labelForState(state) {
  if (!state.market) return '다음 장날 ' + state.nextMarketDay + '일에 임시정류장을 선택할 수 있습니다.';
  if (!state.active) return '오늘 장날 운행이 정상 노선으로 복귀했습니다.';
  if (state.selectedReplacement) {
    const walk = state.walking?.minutes ?? 0;
    const last = state.lastBus?.connected ? '막차 연결 가능' : '막차 연결 불가 · 다음 운행일 안내';
    return '선택 완료 · 도보 ' + walk + '분 · ' + last;
  }
  return '장날 임시정류장을 선택하세요.';
}

function button(document, text, action, disabled = false) {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = text;
  b.disabled = disabled;
  b.addEventListener('click', action);
  return b;
}

export function installHampyeongMarketDayUI(options = {}) {
  const document = options.document || globalThis.document;
  if (!document?.body) return { dispose() {} };
  const game = options.getGame?.() || globalThis.__game;
  if (!contextIsHampyeong(game) && !options.force) return { dispose() {} };
  const controller = options.controller || createHampyeongMarketDayController({
    service: options.service?.() || options.service,
    storage: options.storage,
    clock: options.clock,
    layout: options.layout,
    toast: options.toast
  });
  const root = document.createElement('section');
  root.id = 'kw02-hampyeong-market-day';
  root.setAttribute('aria-label', '함평 장날 버스 운행');
  root.style.cssText = 'position:fixed;right:12px;bottom:12px;z-index:5000;max-width:min(360px,calc(100vw - 24px));padding:14px;border-radius:14px;background:#102033ee;color:#f7fbff;box-shadow:0 8px 30px #0008;font:14px/1.45 system-ui,sans-serif';
  const title = document.createElement('strong');
  title.textContent = '함평 오일장 · 버스 운행';
  const date = document.createElement('div');
  date.className = 'kw02-date';
  const status = document.createElement('p');
  status.className = 'kw02-status';
  status.style.margin = '8px 0';
  const choices = document.createElement('div');
  choices.className = 'kw02-choices';
  choices.style.cssText = 'display:grid;gap:8px';
  const actions = document.createElement('div');
  actions.style.cssText = 'display:flex;gap:8px;margin-top:10px;flex-wrap:wrap';
  root.append(title, date, status, choices, actions);
  document.body.append(root);

  const render = () => {
    const state = controller.sync(options.clock?.() || new Date());
    date.textContent = '실제 날짜 ' + state.date.day + '일 · ' + (state.market ? '오늘은 장날' : '오늘은 평일 운행');
    status.textContent = labelForState(state);
    choices.replaceChildren();
    if (state.active) for (const stop of state.replacements) {
      const b = button(document, stop.name + ' · 도보 ' + stop.walkMinutes + '분',
        () => { controller.chooseAndSave(stop.id); render(); });
      b.setAttribute('aria-pressed', String(stop.id === state.selectedReplacement));
      if (stop.id === state.selectedReplacement) b.dataset.selected = 'true';
      choices.append(b);
    }
    actions.replaceChildren(
      button(document, '저장 불러오기', () => { controller.restore(); render(); }),
      button(document, '선택 취소', () => { controller.cancel(); render(); }, !state.selectedReplacement)
    );
    root.hidden = !state.market && !state.selectedReplacement;
    return state;
  };
  const timer = setInterval(render, 1000);
  const dispose = () => { clearInterval(timer); controller.dispose(); root.remove(); };
  render();
  return { controller, root, render, dispose };
}
