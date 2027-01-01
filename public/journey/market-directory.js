import { PARKING, RESTROOM, PRODUCE, SEAFOOD, FOOD, STALLS, marketCalendar, projectMarkets, findMarkets, prepareMarketSearch } from './market-directory-core.js';

import { element, button, select, checkbox, openDirectory, navigation, tr } from './directory-controls.js';
import { calendarGame } from './market-calendar-game.js';

const PAGE = 6;
function showList(dialog, payload, { toXZ, position, mark, travel }, signal, cd) {
  const lang = window.__i18n;
  const tr = s => lang?.tr(s) || s;
  const en = s => lang?.en?.(s) || s;
  const display = s => lang?.on ? en(s) : s;
  const rows = projectMarkets(payload, toXZ, position.x, position.z, lang?.en ? en : undefined);
  let calendar = marketCalendar();
  const filters = element('form', dialog, null, 'md-filters');
  filters.onsubmit = e => e.preventDefault();
  const query = element('input', filters, null, 'md-search');
  query.type = 'search';
  query.onfocus = () => {
    query.onfocus = null;
    if (lang?.en) prepareMarketSearch(rows, signal);
  };
  query.placeholder = tr('시장명 또는 읍면');
  query.setAttribute('aria-label', query.placeholder);
  const provinces = [...new Set(rows.map(r => r.province))].sort();
  const province = select(filters, [['', tr('모든 지역')], ...provinces.map(p => [p, display(p)])]);
  const dateLabel = ({ label }, i) => i < 2 ? tr(i ? '내일' : '오늘') + ' ' + label : label;
  const day = select(filters, [[-1, tr('모든 날짜')], ...calendar.dates.map((d, i) => [i, dateLabel(d, i)])]);
  const goods = select(filters, [[0, tr('전체 품목')], [PRODUCE, tr('농산물')], [SEAFOOD, tr('수산물')], [FOOD, tr('음식점')]]);
  const sort = select(filters, [[0, tr('가까운 순')], [1, tr('장날순')]]);
  sort.setAttribute('aria-label', tr('가까운 순') + ' / ' + tr('장날순'));
  const parking = checkbox(filters, tr('주차장'));
  const restroom = checkbox(filters, tr('공중화장실'));
  const stalls = checkbox(filters, tr('장날 노점'));
  button(filters, tr('검색 초기화'), () => { filters.reset(); refresh(); });
  const game = calendarGame(filters, rows, cd, province, refresh);
  const paging = element('div', dialog, null, 'md-bar');
  const prev = button(paging, tr('이전'), () => { page--; render(); });
  const count = element('output', paging);
  count.setAttribute('aria-live', 'polite');
  const next = button(paging, tr('다음'), () => { page++; render(); });
  const list = element('div', dialog);
  let page = 0, matches;
  function refresh() {
    const mask = Number(goods.value) | (parking.checked ? PARKING : 0) |
      (restroom.checked ? RESTROOM : 0) | (stalls.checked ? STALLS : 0);
    matches = findMarkets(rows, calendar, { mask, query: query.value, province: province.value,
      day: Number(day.value), soonest: sort.value === '1' });
    if (game) matches = game.filter(matches, calendar);
    page = 0;
    render();
  }
  function render() {
    list.replaceChildren();
    const start = page * PAGE;
    prev.disabled = !page;
    next.disabled = start + PAGE >= matches.length;
    count.textContent = matches.length ? (start + 1) + ' - ' + Math.min(matches.length, start + PAGE) + ' / ' + matches.length : '0';
    if (!matches.length) element('p', list, tr('조건에 맞는 시장이 없습니다.'));
    for (const row of matches.slice(start, start + PAGE)) {
      const item = element('article', list);
      const name = lang?.on ? row.enName : row.name;
      element('strong', item, name);
      element('div', item, (lang?.on ? row.enPlace : row.place) + ' / ' + (row.distance / 1000).toFixed(1) + ' km');
      const date = calendar.dates[day.value < 0 ? calendar.next[row.digit] : Number(day.value)];
      const tags = [date.label + ' (' + row.digit + ', ' + ((row.digit + 5) % 10) + ')',
        game?.tag(row) || tr(row.flags & STALLS ? '장날 노점' : '위치만 안내')];
      if (row.flags & PARKING) tags.push(tr('주차장'));
      if (row.flags & RESTROOM) tags.push(tr('공중화장실'));
      element('small', item, tags.join(' / '));
      // Several towns have identically named markets. Include the district in the accessible name.
      const title = name + ' ' + (lang?.on ? row.enPlace : row.place);
      game?.action(item, row, title, calendar);
      if (row.flags & PRODUCE) {
        const orchard = button(item, tr('과수원 출하 연습'), async () => {
          const active = () => dialog.open && !signal.aborted && list.contains(orchard);
          if (!active() || orchard.disabled) return;
          orchard.disabled = true;
          try {
            const { openOrchard } = await import('./orchard/index.js');
            if (active()) openOrchard({ row, title, signal, parent:dialog });
          } catch {
            if (active()) orchard.textContent = tr('과수원 다시 열기');
          } finally {
            orchard.disabled = false;
          }
        });
        orchard.className = 'md-switch';
        orchard.setAttribute('aria-label', tr('과수원 출하 연습') + ' / ' + title);
      }
      navigation(dialog, item, row, title, { mark, travel });
    }
  }
  // A parked phone can resume on a new Korean date. Update the ten visible options
  // without fetching the data again or polling when the panel is closed.
  let timer;
  function schedule() {
    timer = setTimeout(() => {
      if (signal.aborted || !dialog.open) return;
      const selected = Number(day.value), before = calendar.midnight;
      calendar = marketCalendar();
      for (const [i, d] of calendar.dates.entries()) day.children[i + 1].textContent = dateLabel(d, i);
      // Keep a selected future date. Expired dates roll forward to today.
      if (selected >= 0) day.value = String(Math.max(0, selected - (calendar.midnight - before) / 864e5));
      refresh();
      schedule();
    }, Math.max(1, calendar.midnight - Date.now()));
  }
  signal.addEventListener('abort', () => clearTimeout(timer), { once: true });
  schedule();
  filters.oninput = refresh;
  refresh();
  element('small', dialog, tr('한국 시간 기준, 장날과 시설은 변동될 수 있습니다.'));
  element('small', dialog, 'SEMAS / ' + tr('전국전통시장표준데이터') + ' / ' + payload.date);
}

export async function openMarketDirectory(options, cd) {
  const view = openDirectory('market-directory', '지역 장날 찾기', '장날 자료 불러오는 중');
  if (!view) return;
  const { dialog, status, controller } = view;
  const daily = button(dialog, tr('상설시장 찾기'), async () => {
    if (!dialog.open || daily.disabled) return;
    daily.disabled = true;
    try {
      const { openDaily } = await import('./daily-markets/view.js');
      if (!dialog.open || controller.signal.aborted) return;
      dialog.close();
      openDaily(options, cd);
    } catch {
      daily.disabled = false;
      daily.textContent = tr('상설시장 다시 불러오기');
    }
  });
  daily.className = 'md-switch';
  try {
    const response = await fetch(new URL('../data/market-directory.json', import.meta.url), { signal: controller.signal });
    if (!dialog.open || controller.signal.aborted) return;
    if (!response.ok) throw Error('Market directory ' + response.status);
    const data = await response.json();
    if (!dialog.open || controller.signal.aborted) return;
    showList(dialog, data, options, controller.signal, cd);
    status.remove();
  } catch {
    if (!controller.signal.aborted) status.textContent = tr('장날 자료를 불러오지 못했습니다.');
  }
}
