import { openDirectory, button, element } from '../journey/directory-controls.js';
import { pages, width } from './dock-pages.js';
import { closest, decode, distance } from './dock-trip-core.js';
import { readPage } from './regional-docks.js';

const metres = d => d < 1000 ? Math.round(d) + ' m' : (d / 1000).toFixed(1) + ' km';

export function openTrips(points, { position, goal, signal, mark }) {
  if (signal.aborted) return;
  const en = window.__i18n?.on;
  const label = (ko, english) => en ? english : ko;
  const name = s => en ? window.__i18n?.place?.(s) ?? s : s;
  const view = openDirectory('dock-trips', label('자전거 나들이와 버스 정류장', 'Bike trips and bus stops'), '');
  if (!view) return;
  const { dialog, status, controller } = view;
  dialog.querySelector('.md-header button').style.flexShrink = '0';
  const active = () => dialog.open && !signal.aborted;
  const origin = { x: position.x, z: position.z };
  const destination = Number.isFinite(goal?.x) && Number.isFinite(goal?.z) && { x: goal.x, z: goal.z };
  let request, nearGoal = false, query = '';
  signal.addEventListener('abort', () => dialog.close(), { once: true, signal: controller.signal });
  controller.signal.addEventListener('abort', () => request?.abort(), { once: true });
  const body = element('div', dialog);
  body.style.overflowWrap = 'anywhere';
  const info = (parent, text) => element('small', parent, text);
  const footer = info(dialog, label(
    '공공자전거 등록 자료(2020~2026)와 게임 지도 기준 직선거리입니다. 실제 운행이나 통행 가능 여부는 별도로 확인하세요.',
    'Straight-line distances on the game map, using 2020 to 2026 bike records. Check real access and services separately.'));
  footer.append(document.createElement('br'), 'data.go.kr 15017319 / TAGO / © OpenStreetMap contributors');
  function action(parent, caption, fn) {
    const b = button(parent, caption, () => {
      if (active() && body.contains(b)) fn();
    });
    b.style.width = '100%';
    b.style.marginTop = '5px';
  }
  function pin(parent, prefix, p, gap) {
    action(parent, prefix + ' / ' + name(p.name) + ' / ' + metres(gap), () => {
      dialog.close();
      mark({ name: p.name, x: p.x, z: p.z });
    });
  }
  function reset() {
    request?.abort();
    body.replaceChildren();
    dialog.scrollTop = 0;
    status.textContent = '';
  }
  function choose() {
    reset();
    status.textContent = nearGoal ? label('목적지에서 가까운 대여소', 'Docks closest to the destination') :
      label('현재 위치에서 가까운 대여소', 'Docks closest to you');
    if (destination) action(body, nearGoal ? label('내 위치 기준', 'Use my location') :
      label('목적지 기준', 'Use destination'), () => { nearGoal = !nearGoal; choose(); });
    const search = element('input', body, null, 'md-search');
    search.type = 'search';
    search.placeholder = label('대여소 이름 검색', 'Search Korean station names');
    search.setAttribute('aria-label', search.placeholder);
    search.maxLength = 48;
    search.value = query;
    const results = element('div', body);
    results.setAttribute('aria-live', 'polite');
    function draw() {
      if (!active() || !body.contains(search)) return;
      query = search.value;
      results.replaceChildren();
      const matches = closest(points, nearGoal ? destination : origin, query);
      if (!matches.length) info(results, label('일치하는 대여소가 없어요.', 'No matching stations.'));
      for (const p of matches) {
        action(results, name(p.name) + ' / ' + metres(Math.sqrt(p.d)), () => details(p));
      }
    }
    search.oninput = e => { if (!e.isComposing) draw(); };
    search.oncompositionend = draw;
    draw();
    info(body, label('가까운 5곳까지 표시합니다. 대여와 반납은 대여소에서 30 m 안에서만 가능해요.',
      'Up to five matches. Get within 30 m of a station to rent or return a bike.'));
  }
  async function details(station) {
    reset();
    action(body, label('대여소 목록', 'Station list'), choose);
    pin(body, label('대여소', 'Dock'), station, distance(origin, station));
    status.textContent = label('불러오는 중', 'Loading');
    request = new AbortController();
    const current = request.signal;
    try {
      const url = pages[Math.floor(station.id / width)];
      if (!url) throw Error('Unknown dock page');
      const response = await fetch(url, { signal: current });
      const page = await readPage(response, 18000);
      if (!active() || current.aborted) return;
      if (page?.v !== 1) window.dispatchEvent(new Event('koop:skew'));
      const { area, outings, stops } = decode(page, station, points, width);
      status.textContent = name(area) + ' / ' + label('누르면 지도에 표시', 'Tap to mark on map');
      for (const { place, end, out, back } of outings) {
        const card = element('article', body);
        element('strong', card, label('나들이', 'Outing') + ' / ' + metres(out + back));
        pin(card, label('방문', 'Visit'), place, out);
        pin(card, label('반납', 'Return'), end, back);
      }
      const section = element('article', body);
      element('strong', section, label('대여소 주변 승차 정류장', 'Board near the dock'));
      if (!stops.length) info(section, label('확인된 버스 노선이 없어요.', 'No matching bus services.'));
      const days = en ? ['Weekdays', 'Sat', 'Sun'] : ['평일', '토', '일'];
      for (const { stop, no, next, days: mask, est } of stops) {
        pin(section, name(no), stop, distance(stop, station));
        const service = days.filter((_, i) => mask & (1 << i)).join(', ');
        info(section, label('다음 정류장 ', 'Next stop ') + name(next) + ' / ' + service +
          (est ? label(' (운행 추정)', ' (estimated service)') : ''));
      }
    } catch {
      if (!active() || current.aborted) return;
      status.textContent = label('나들이 정보를 불러오지 못했어요.', 'Trip details unavailable.');
      action(body, label('다시 시도', 'Retry'), () => details(station));
    }
  }
  choose();
}
