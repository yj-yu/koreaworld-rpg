import { element, button, select, openDirectory, tr } from './directory-controls.js';
import { projectCircuit, circuitIndex, filterCircuits, showDistrictSites, releaseDistrictList } from './district-tour-core.js';

const PAGE = 4;
const km = metres => (metres / 1000).toFixed(1) + ' km';

export function openDistrictTours(options, cd) {
  const { cities, position, toXZ, beginCircuit } = options;
  const tour = cd.tour;
  const index = circuitIndex(cities, position, toXZ, tour.saved.done);
  const view = openDirectory('district-tour-directory', '시군 순환 코스', '순환 코스 검색');
  if (!view) return;
  releaseDistrictList(view);
  const { dialog, status } = view;
  const en = text => window.__i18n?.en?.(text) || text;
  const display = text => window.__i18n?.on ? en(text) : text;
  const controls = element('div', dialog, null, 'md-filters');
  const search = element('input', controls, null, 'md-search');
  search.type = 'search';
  search.placeholder = tr('시군 이름 또는 경유지');
  search.setAttribute('aria-label', search.placeholder);
  const provinces = [...new Set(index.map(item => item.province))].sort();
  const area = select(controls, [['', tr('모든 시도')], ...provinces.map(id => [id, display(id)])]);
  const state = select(controls, [
    ['', tr('완주 여부 전체')], ['todo', tr('미완주 코스')], ['done', tr('완주 코스')],
  ]);
  element('small', dialog, tr('첫 지점이 가까운 순입니다. 한 바퀴 거리는 지점 사이의 직선거리 합계입니다.'));
  const walks = button(dialog, tr('숨은 산책 코스'), async () => {
    walks.disabled = true;
    try {
      const { openWalks } = await import('./district-walk-directory.js');
      if (!dialog.open) return;
      openWalks(options, cd, area.value);
      dialog.close();
    } catch {
      status.textContent = tr('산책 코스를 불러오지 못했습니다. 다시 시도하세요.');
      walks.disabled = false;
    }
  });
  const pager = element('div', dialog, null, 'md-bar');
  const back = button(pager, tr('이전'), () => { offset -= PAGE; render(); });
  const count = element('span', pager);
  const next = button(pager, tr('다음'), () => { offset += PAGE; render(); });
  const list = element('div', dialog);
  let offset = 0, rows, language;
  const visible = new Map();
  const completed = index.filter(item => item.completed).length;
  function render() {
    const end = Math.min(offset + PAGE, rows.length);
    back.disabled = offset <= 0;
    next.disabled = end >= rows.length;
    count.textContent = end ? (offset + 1) + ' - ' + end + ' / ' + rows.length : '0';
    status.textContent = rows.length
      ? tr('완주 코스') + ' ' + completed + ' / ' + index.length
      : tr('조건에 맞는 순환 코스가 없습니다.');
    // Filtering preserves distance order. Keep only cards still on this page,
    // and rebuild them on a language change or a pending facility request.
    const page = rows.slice(offset, end);
    const english = !!window.__i18n?.on;
    for (const [item, { card, nearby }] of visible) {
      if (language !== english || !page.includes(item) || nearby.disabled) {
        card.remove();
        visible.delete(item);
      }
    }
    language = english;
    for (const [i, item] of page.entries()) {
      if (visible.has(item)) continue;
      const route = projectCircuit(item.row, item.city, toXZ);
      const name = item.city.id.split(' ↔ ').map(display).join(' ↔ ');
      const card = element('article', list);
      if (list.children[i] !== card) list.insertBefore(card, list.children[i]);
      element('strong', card, (item.completed ? '✅ ' : '') + name);
      element('small', card, tr('첫 지점까지') + ' ' + km(item.distance) + ' / ' + tr('한 바퀴 거리') + ' ' + km(route.len));
      for (const stop of route.stops) element('div', card, stop.icon + ' ' + display(stop.name));
      const actions = element('div', card, null, 'md-actions');
      const label = tr('코스 시작');
      const start = button(actions, label, () => {
        // A pending save can finish loading while this panel is open.
        if (tour.saved.active) {
          status.textContent = tr('진행 중인 투어를 먼저 마치거나 중단하세요.');
          return;
        }
        dialog.close();
        beginCircuit(route);
      });
      start.setAttribute('aria-label', label + ' ' + name);
      if (route.sources && item.completed) start.disabled = true;
      const nearby = button(actions, tr('주변 시설'), () => showDistrictSites(nearby, route, toXZ, status));
      visible.set(item, { card, nearby });
      nearby.setAttribute('aria-label', tr('주변 시설') + ' ' + name);
      if (options.mark) {
        const first = route.stops[0];
        button(actions, tr('첫 지점 표시'), () => {
          dialog.close();
          options.mark(first.x, first.z, first.name);
        }).setAttribute('aria-label', tr('첫 지점 표시') + ' ' + display(first.name));
      }
    }
  }
  function reset() {
    offset = 0;
    rows = filterCircuits(index, { query: search.value, province: area.value, status: state.value }, en);
    render();
  }
  area.onchange = state.onchange = search.oninput = reset;
  reset();
}
