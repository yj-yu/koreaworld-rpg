import { element, button, select, checkbox, openDirectory, navigation, tr } from './directory-controls.js';
import { englishSite } from './heritage-directory-core.js';
import { ACTIVITIES, ALL, MARKET, cityOrigins, nearbyStops } from './itinerary-stops.js';
import { RADII, LIMITS, planTrip, canSwapStop, swapStop, restoreTrip } from './itinerary-core.js';
import { localDay, midnight, dayLabel, snapshot, readPin, writePin } from './itinerary-pin.js';

const HERE = '', SAVED = '@';
const distance = metres => metres < 1000 ? Math.round(metres) + ' m' : (metres / 1000).toFixed(1) + ' km';
const nameOf = name => window.__i18n?.on ? englishSite(name, window.__i18n) : name;
const bits = mask => ACTIVITIES.filter(([bit]) => mask & bit).map(([, key]) => tr(key)).join(' / ');

function field(parent, label, choices, value) {
  const box = element('div', parent);
  box.style.cssText = 'display:flex;flex-direction:column;justify-content:flex-end;min-width:0';
  const caption = element('small', box, label);
  const input = select(box, choices);
  input.style.width = '100%';
  input.title = choices.find(([v]) => String(v) === String(value))?.[1] || label;
  input.onchange = () => { input.title = input.selectedOptions[0].textContent; };
  input.setAttribute('aria-label', caption.textContent);
  input.value = String(value);
  return input;
}

function dateChoices(today) {
  return Array.from({ length: 7 }, (_, i) => {
    const label = dayLabel(today + i);
    return [today + i, i < 2 ? tr(i ? '내일' : '오늘') + ' ' + label : label];
  });
}

function renderTrip(view, options, cd) {
  const { dialog, status, controller } = view;
  const here = { x: options.position.x, z: options.position.z };
  const origins = cityOrigins(cd.core.cities);
  let today = localDay(), saved = readPin(origins, today);
  const cities = [...origins].map(([id]) => [id, id.split(' ').map(nameOf).join(' ')]);
  const choices = [[HERE, tr('현재 위치')], ...cities];
  if (saved?.city === HERE) choices.splice(1, 0, [SAVED, tr('고정된 출발지')]);

  const form = element('form', dialog, null, 'md-filters');
  form.onsubmit = e => e.preventDefault();
  const start = field(form, tr('출발지'), choices, saved ? saved.city || SAVED : HERE);
  const date = field(form, tr('여행 날짜') + ' / KST', dateChoices(today), saved?.day ?? today);
  const radius = field(form, tr('출발지 반경'), RADII.map(r => [r, distance(r)]), saved?.radius ?? RADII[1]);
  const limit = field(form, tr('최대 방문지'), LIMITS.map(n => [n, String(n)]), saved?.limit ?? LIMITS[1]);
  const toggles = ACTIVITIES.map(([bit, label]) => {
    const control = checkbox(form, tr(label));
    control.checked = !!((saved?.mask ?? ALL) & bit);
    return [bit, control];
  });
  const note = element('small', dialog);
  const summary = element('output', dialog);
  summary.setAttribute('aria-live', 'polite');
  const bar = element('div', dialog, null, 'md-actions');
  const pin = button(bar, '', togglePin);
  const reset = button(bar, tr('다시 짜기'), () => recalculate());
  const message = element('small', dialog);
  message.setAttribute('role', 'status');
  const list = element('div', dialog);
  element('small', dialog, tr('도로와 배편은 반영하지 않은 추정 거리입니다.'));
  element('small', dialog, tr('마지막 구간에서 출발지로 돌아가는 거리는 제외됩니다.'));

  let plan, candidates, route, pinned = saved?.raw, serial;
  const skipped = new Set();
  function recalculate(keys) {
    skipped.clear();
    const city = start.value;
    const origin = city === HERE ? here : city === SAVED ? saved.origin : origins.get(city);
    const mask = toggles.reduce((m, [bit, control]) => control.checked ? m | bit : m, 0);
    plan = { city: city === SAVED ? HERE : city, origin, radius: +radius.value,
      limit: +limit.value, day: +date.value, date: midnight(+date.value), mask };
    candidates = nearbyStops(cd, plan);
    route = restoreTrip(origin, candidates, plan.radius, plan.limit, keys) ||
      planTrip(origin, candidates, plan.radius, plan.limit);
    render();
  }

  function updatePin() {
    pin.disabled = !route.legs.length;
    pin.textContent = tr(serial === pinned ? '고정 해제' : '이 일정 고정');
    message.textContent = serial === pinned ? tr('이 탭에서만 일정을 기억합니다.') : '';
  }
  function togglePin() {
    const value = serial === pinned ? null : serial;
    if (!writePin(value)) { message.textContent = tr('일정을 저장하지 못했습니다.'); return; }
    pinned = value;
    updatePin();
  }

  function render() {
    list.replaceChildren();
    serial = snapshot(plan, route);
    updatePin();
    reset.disabled = skipped.size === 0;
    note.textContent = plan.mask & MARKET ? tr('장날 노점은 선택한 날짜에 맞춰 표시합니다.') : '';
    summary.textContent = route.legs.length ? tr('직선거리 합계') + ' ' + distance(route.total)
      : tr(plan.mask ? '주변에 맞는 곳이 없습니다. 반경이나 날짜를 바꿔 보세요.' : '최소 한 종류를 선택하세요.');
    const current = route;
    for (const [i, { stop, metres }] of route.legs.entries()) {
      const item = element('article', list);
      const title = (i + 1) + '. ' + nameOf(stop.name);
      element('strong', item, title);
      if (stop.dish) element('div', item, '😋 ' + tr(stop.dish));
      element('small', item, bits(stop.mask) + ' / ' + distance(metres));
      navigation(dialog, item, stop, title, options);

      // On sparse routes the only valid replacement may have already been used.
      if (!canSwapStop(plan.origin, route, candidates, plan.radius, stop.key, skipped)) continue;
      const replace = button(item, tr('다른 곳으로 교체'), () => {
        if (current !== route || controller.signal.aborted) return;
        const alternative = swapStop(plan.origin, route, candidates, plan.radius, stop.key, skipped);
        if (!alternative) return;
        skipped.add(stop.key);
        route = alternative;
        render();
        const focus = list.children[Math.min(i, route.legs.length - 1)].querySelector('button');
        focus?.focus({ preventScroll: true });
      });
      replace.style.marginTop = '6px';
      replace.style.width = '100%';
      replace.setAttribute('aria-label', tr('다른 곳으로 교체') + ' ' + title);
    }
  }

  form.oninput = () => recalculate();
  recalculate(saved?.keys);
  // A market at the player's feet alone is not an itinerary. On first open only,
  // expand sparse areas by one step and show the actual selected radius.
  if (!saved && route.legs.length < 3) {
    radius.value = String(RADII.at(-1));
    radius.onchange();
    recalculate();
  }
  status.remove();
  let timer;
  function schedule() {
    timer = setTimeout(() => {
      if (!dialog.open || controller.signal.aborted) return;
      today = localDay();
      const selected = Number(date.value);
      for (const [i, [day, label]] of dateChoices(today).entries()) {
        date.children[i].value = String(day);
        date.children[i].textContent = label;
      }
      date.value = String(selected >= today && selected < today + 7 ? selected : today);
      if (selected !== Number(date.value)) recalculate();
      schedule();
    }, Math.max(1, midnight(today + 1) - Date.now()));
  }
  controller.signal.addEventListener('abort', () => clearTimeout(timer), { once: true });
  schedule();
}

export function openItinerary(options, cd) {
  const view = openDirectory('itinerary-directory', '당일 여행 짜기', '주변 장소를 찾는 중');
  if (!view) return;
  try { renderTrip(view, options, cd); }
  catch (error) {
    view.dialog.close();
    throw error;
  }
}
