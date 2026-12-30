import { button, element, select, tr, openDirectory } from './directory-controls.js';
import { nearestProvince, provinces, englishSite, types } from './heritage-directory-core.js';
import { districtQuery, resolveDistrict, showDistrictSites, releaseDistrictList } from './district-tour-core.js';
import { walkRows } from './district-walk-data.js';
import { walkLoader, walkState, nextWalkStop, nearbyWalkProvince } from './district-walk-core.js';

const page = 3;
const km = metres => (metres / 1000).toFixed(1) + ' km';
const labels = {
  locked: '첫 코스 완주 필요', ready: '산책 시작', active: '산책 중', paused: '산책 이어가기', done: '산책 완료',
};

export function openWalks(options, cd, selected = '') {
  const { position, cities, toXZ, beginCircuit, mark } = options;
  const { tour } = cd;
  const view = openDirectory('district-walk-directory', '숨은 산책 코스', '불러오는 중');
  if (!view) return;
  releaseDistrictList(view);
  const { dialog, status, controller } = view;
  const english = window.__i18n?.on;
  const en = text => englishSite(text, window.__i18n);
  const title = text => english ? en(text) : text;
  const all = walkRows();
  const request = walkLoader(controller.signal);
  const state = id => walkState(id, tour.saved);
  const completed = rows => rows.filter(([id]) => state(id) === 'done').length;
  element('small', dialog, tr('이 지역의 첫 코스를 완주하면 새로운 경유지가 열립니다. 산책 보상은 코스당 한 번입니다.'));
  element('small', dialog, tr('게임 지도에서 지점을 이은 거리입니다. 실제 보행 경로가 아닙니다.'));
  const filters = element('div', dialog, null, 'md-filters');
  const area = select(filters, provinces.map(([p, name]) => [p, english ? name : p]));
  area.setAttribute('aria-label', tr('시도 선택'));
  area.value = selected || nearbyWalkProvince(position) || nearestProvince(cities, position, cd.core?.cityAt);
  const stateFilter = select(filters, [['', tr('모든 산책')], ['open', tr('시작 또는 이어가기')],
    ['locked', tr(labels.locked)], ['done', tr(labels.done)]]);
  const kind = select(filters, [['', tr('모든 경유지')], ['tree', tr('보호수')],
    ['h', tr('국가유산')], ['p', tr('사진 명소')], ['short', tr('한 바퀴 3 km 이하')]]);
  const query = element('input', filters, null, 'md-search');
  query.type = 'search';
  query.placeholder = tr('시군 이름 또는 경유지');
  query.setAttribute('aria-label', query.placeholder);
  const retry = button(dialog, tr('다시 시도'), changeArea);
  const pager = element('div', dialog, null, 'md-bar');
  const back = button(pager, tr('이전'), () => { offset -= page; render(); });
  const count = element('output', pager);
  const more = button(pager, tr('다음'), () => { offset += page; render(); });
  const list = element('div', dialog);
  let routes = [], hits = [], offset = 0;

  // When both courses can unlock a walk, keep the city default unless
  // only the district circuit has saved progress matching its current stops.
  function firstCourse(key) {
    const city = tour.byId(key);
    const id = 'district:' + key;
    if (!city) return resolveDistrict(id, cities, toXZ);
    const visited = tour.progress(id);
    if (!visited.length || tour.progress(key).length) return city;
    const district = resolveDistrict(id, cities, toXZ);
    return district?.stops.some(s => visited.includes(s.name)) ? district : city;
  }

  function start(route, locked) {
    if (tour.saved.active) {
      status.textContent = tr('진행 중인 투어를 먼저 마치거나 중단하세요.');
      return;
    }
    const current = state(route.district);
    if (current === 'done' || (current === 'locked') !== locked) { filter(); return; }
    const target = locked ? firstCourse(route.district) : route;
    if (!target) return;
    dialog.close();
    beginCircuit(target);
  }

  function card(route) {
    const section = element('article', list);
    const id = route.district, current = state(id);
    const locked = current === 'locked';
    const visited = tour.progress(route.id);
    element('strong', section, title(id) + ' / ' + tr(labels[current]));
    element('small', section, [tr('첫 지점까지') + ' ' + km(route.distance),
      tr('한 바퀴 거리') + ' ' + km(route.len)].join(' / '));
    for (const s of route.stops) {
      const seen = current === 'done' || visited.includes(s.name);
      element('div', section, (seen ? '✅ ' : s.icon + ' ') + title(s.name));
      if (s.kind === 'tree') {
        element('small', section, tr('추정 수령') + ' ' + s.age + (english ? ' ' : '') +
          tr('년 전후') + ' / ' + tr('나무 높이') + ' ' + s.height + ' m');
      } else element('small', section, tr(s.kind === 'h' ? types[s.type] : '사진 명소'));
    }
    const actions = element('div', section, null, 'md-actions');
    if (current !== 'done' && current !== 'active') {
      const label = tr(locked ? '첫 코스 시작' : labels[current]);
      button(actions, label, () => start(route, locked))
        .setAttribute('aria-label', label + ' ' + title(id));
    }
    if (!locked) {
      const nearby = button(actions, tr('주변 시설'), () => showDistrictSites(nearby, route, toXZ, status));
      nearby.setAttribute('aria-label', tr('주변 시설') + ' ' + title(id));
    }
    if (mark && !locked && current !== 'done') {
      const stop = nextWalkStop(route, visited);
      button(actions, tr('다음 지점 표시'), () => {
        dialog.close();
        mark(stop.x, stop.z, stop.name);
      }).setAttribute('aria-label', tr('다음 지점 표시') + ' ' + title(stop.name));
    }
  }

  function render() {
    const end = Math.min(hits.length, offset + page);
    count.textContent = end ? (offset + 1) + ' - ' + end + ' / ' + hits.length : '0';
    back.disabled = !offset;
    more.disabled = end >= hits.length;
    status.textContent = hits.length ? tr('산책 완료') + ' ' + completed(all) + ' / ' + all.length
      : tr('조건에 맞는 산책 코스가 없습니다.');
    list.replaceChildren();
    for (const route of hits.slice(offset, end)) card(route);
  }

  function filter() {
    if (!routes.length) return;
    const matches = districtQuery(query.value, en);
    hits = routes.filter(route => {
      const s = state(route.district);
      if (stateFilter.value === 'open' ? !['ready', 'paused'].includes(s)
        : stateFilter.value && s !== stateFilter.value) return false;
      if (kind.value === 'short' ? route.len > 3000 : kind.value && !route.stops.some(t => t.kind === kind.value)) return false;
      return matches(route.district, route.city, route.stops);
    });
    offset = 0;
    render();
  }

  function changeArea() {
    const rows = all.filter(([id]) => id.startsWith(area.value + ' '));
    routes = hits = [];
    list.replaceChildren();
    count.textContent = '';
    back.disabled = more.disabled = retry.hidden = true;
    status.textContent = tr('불러오는 중');
    request(rows, cities, toXZ, result => {
      for (const route of result) {
        const first = route.stops[0];
        route.distance = Math.hypot(first.x - position.x, first.z - position.z);
      }
      routes = result.sort((a, b) => a.distance - b.distance);
      filter();
    }, () => {
      status.textContent = tr('산책 코스를 불러오지 못했습니다. 다시 시도하세요.');
      retry.hidden = false;
    });
  }
  area.onchange = changeArea;
  kind.onchange = stateFilter.onchange = query.oninput = filter;
  changeArea();
}
