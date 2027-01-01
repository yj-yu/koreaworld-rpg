import { TITLES } from '../../journey/busk-core.js';
import { programme, search, itinerary, shortest, hunt } from './band-route.js';

const distance = d => d >= 1000 ? (d / 1000).toFixed(1) + ' km' : Math.round(d) + ' m';
const duration = s => Math.floor(Math.ceil(s) / 60) + ':' + String(Math.ceil(s) % 60).padStart(2, '0');
const local = text => globalThis.__i18n?.on ? globalThis.__i18n.tr?.(text) || text : text;

function diagram(parent, origin, stops, tr) {
  const svg = (tag, attrs) => {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
    return el;
  };
  const chart = svg('svg', { viewBox: '0 0 340 196', role: 'img',
    'aria-label': tr('북쪽이 위인 직선 경로와 방문 순서', 'Straight legs in visit order, north up') });
  chart.style.cssText = 'display:block;width:100%;max-width:480px;margin:auto;background:#10262f;border-radius:8px';
  const points = [origin, ...stops];
  const xs = points.map(p => p.x), zs = points.map(p => p.z);
  const left = Math.min(...xs), right = Math.max(...xs), top = Math.min(...zs), bottom = Math.max(...zs);
  const scale = Math.min(272 / Math.max(1, right - left), 130 / Math.max(1, bottom - top));
  const coords = points.map(p => [170 + (p.x - (left + right) / 2) * scale, 98 + (p.z - (top + bottom) / 2) * scale]);
  chart.append(svg('polyline', { points: coords.map(c => c.join(',')).join(' '), fill: 'none', stroke: '#73c6ac', 'stroke-width': 2 }));
  const placed = [];
  for (const [i, [x, y]] of coords.entries()) {
    const color = i ? '#ffdb91' : '#93f2d0';
    let cx = x, cy = y;
    for (let j = 0; j < 80 && placed.some(([a, b]) => Math.hypot(cx - a, cy - b) < 25); j++) {
      const r = (1 + Math.floor(j / 8)) * 26;
      cx = Math.max(15, Math.min(325, x + Math.cos(j * Math.PI / 4) * r));
      cy = Math.max(15, Math.min(181, y + Math.sin(j * Math.PI / 4) * r));
    }
    placed.push([cx, cy]);
    chart.append(svg('line', { x1: x, y1: y, x2: cx, y2: cy, stroke: color }),
      svg('circle', { cx: x, cy: y, r: 3, fill: color }),
      svg('circle', { cx, cy, r: 11, fill: color }));
    const label = svg('text', { x: cx, y: cy + 5, 'text-anchor': 'middle', 'font-size': 14, fill: '#13232c' });
    label.textContent = i || '★';
    chart.append(label);
  }
  parent.append(chart);
}

export function tourMap(root, ui, guide, back) {
  const { add, button, tr, closeBook } = ui;
  let book = programme(guide.read()), plan = book.route.slice(), page = 0;
  let prior = null;
  const nav = add(root, 'nav');
  button(nav, 'guideBack', tr('골목으로', 'Back to the streets'), back);
  const openStudio = button(nav, 'guideStudio', tr('원정 녹음실', 'Tour studio'), async () => {
    openStudio.disabled = true;
    let studio;
    try {
      ({ studio } = await import('./tape-studio.js'));
    } catch {
      notice.textContent = tr('녹음실을 불러오지 못했습니다. 다시 시도해 주세요.', 'Studio unavailable. Try again.');
      return;
    } finally {
      openStudio.disabled = false;
    }
    if (ui.signal.aborted || !openStudio.isConnected) return;
    const view = [...root.children];
    studio(root, ui, guide, programme(guide.read()), () => {
      const fresh = programme(guide.read());
      if (fresh.day !== book.day) return ui.guide();
      book = fresh;
      root.replaceChildren(...view);
      paint();
      openStudio.focus();
    });
  });
  button(nav, 'guideRefresh', tr('위치와 날씨 갱신', 'Refresh location and weather'), () => {
    const next = programme(guide.read());
    if (book.day !== next.day) plan = next.route.slice();
    book = next;
    prior = null;
    page = 0;
    paint();
  });
  const status = add(root, 'article');
  const choose = add(root, 'article');
  const input = add(choose, 'input');
  input.type = 'search';
  input.dataset.key = 'guideSearch';
  input.placeholder = tr('도시, 장소, 곡 검색', 'City, venue or song');
  input.setAttribute('aria-label', input.placeholder);
  function selector(key, text, options) {
    const field = add(choose, 'select');
    field.setAttribute('aria-label', text);
    field.dataset.key = key;
    field.style.cssText = 'max-width:100%;width:100%;min-height:40px;background:#193843;color:inherit;font:inherit';
    for (const [id, label] of options) add(field, 'option', label).value = id;
    return field;
  }
  const scope = selector('guideScope', tr('관람 조건', 'Listening filter'), [
    ['all', tr('전체 공연', 'All shows')], ['cities', tr('도장 없는 도시', 'Unstamped cities')],
    ['titles', tr('오늘 안 들은 곡', 'Missing songs today')], ['visits', tr('오늘 다 들은 장소', 'Heard here today')],
  ]);
  const song = selector('guideSong', tr('곡명', 'Title'), [[-1, tr('모든 곡', 'All songs')], ...TITLES.map((t, i) => [i, local(t)])]);
  const results = add(choose, 'p');
  results.dataset.key = 'guideCount';
  const pick = button(choose, 'guideHunt', tr('검색 결과에서 남은 곡 최단 순회', 'Plan shortest tour of missing songs in results'), () => {
    change(hunt(book, matches()).map(s => s.id));
  });
  add(choose, 'small', tr('현재 선택을 바꿔 곡마다 한 곳씩 고릅니다. 취소할 수 있습니다.',
    'Replaces your selection with one venue per song. You can undo this.'));
  const route = add(root, 'article');
  const notice = add(root, 'p');
  notice.setAttribute('role', 'status');
  const list = add(root, 'div');
  const name = s => local(s.district) + ' / ' + local(s.name);
  const title = s => local(s.title);
  const matches = () => search(book, input.value, scope.value, Number(song.value), s => name(s) + ' ' + title(s));
  function change(ids) {
    prior = plan;
    plan = ids;
    paint();
  }
  function intro() {
    status.replaceChildren();
    const info = {
      live: tr('공연 시간입니다. 걸어서 15m 안으로 들어가세요.', 'Showtime. Approach within 15 m on foot.'),
      later: tr('게임 시각 18시부터 22시 전까지 공연합니다.', 'Shows run from 18:00 until 22:00 game time.'),
      wet: tr('비나 눈이 그치면 공연합니다.', 'Shows resume once rain or snow stops.'),
      disabled: tr('도시 알림을 켜야 관람이 기록됩니다.', 'Enable city notifications to record a visit.'),
    };
    add(status, 'strong', book.day + ' / ' + info[book.status], book.status === 'live' ? 'ok' : 'warn');
    add(status, 'p', tr('오늘 완청한 곡 ', 'Songs heard today ') + book.collected.size + '/' + TITLES.length);
    add(status, 'small', tr('수첩을 열지 않아도 끝까지 들으면 기록됩니다. 오늘 기록은 새로 고치거나 한국 날짜가 바뀌면 지워집니다. 도시 도장은 유지됩니다.',
      'Finish a song to log it, even with the book closed. Today’s log resets on reload or at Korean midnight. City stamps stay.'));
    if (book.route.length) {
      add(status, 'p', tr('현재 안내 ', 'Guiding to ') + name(book.lookup.get(book.route[0])));
      button(status, 'guideStop', tr('지도 안내 중지', 'Stop map directions'), () => {
        guide.stop();
        book = programme(guide.read());
        plan = plan.filter(id => book.lookup.has(id));
        prior = null;
        paint();
      });
    }
  }
  function drawPlan() {
    route.replaceChildren();
    add(route, 'strong', tr('방문 순서 ', 'Visit order ') + plan.length + '/8');
    if (!book.origin) {
      add(route, 'p', tr('현재 위치를 불러온 뒤 갱신하세요.', 'Refresh once your position is available.'));
      return;
    }
    if (prior) button(route, 'guideUndo', tr('한 번 되돌리기', 'Undo edit'), () => {
      plan = prior;
      prior = null;
      paint();
    });
    if (!plan.length) {
      add(route, 'small', tr('아래에서 최대 여덟 곳을 담으세요.', 'Add up to eight venues below.'));
      return;
    }
    const stops = plan.map(id => book.lookup.get(id));
    const { legs, distance: total, duration: seconds } = itinerary(book.origin, stops);
    add(route, 'p', '★ ' + tr('현재 위치에서 직선 합계 ', 'Straight line from here ') + distance(total) +
      tr(' / 연주만 ', ' / Music only ') + duration(seconds));
    diagram(route, book.origin, stops, tr);
    add(route, 'small', tr('북쪽이 위입니다. 도로와 이동 시간은 계산에 포함하지 않습니다.',
      'North is up. Road layout and travel time are excluded.'));
    const actions = add(route, 'nav');
    const start = button(actions, 'guideStart', book.route.length ? tr('안내 교체', 'Replace route') : tr('지도에 표시', 'Guide me'), () => {
      if (guide.start(book.day, plan)) closeBook();
      else notice.textContent = tr('날짜나 지도가 바뀌었습니다. 갱신해 주세요.', 'Date or map changed. Refresh to continue.');
    });
    start.disabled = !book.available;
    start.className = 'go';
    if (plan.length > 1) {
      button(actions, 'guideSort', tr('최단 순서', 'Shortest order'), () => change(shortest(book.origin, stops).map(s => s.id)));
    }
    button(actions, 'guideClear', tr('선택 비우기', 'Clear picks'), () => change([]));
    add(route, 'small', tr('차례로 완청하면 다음 장소를 표시합니다. 다른 목적지를 지정하면 안내가 끝납니다. 현장에 빈 땅이 없으면 장소를 바꿔 주세요.',
      'Finish each show in order to advance. Choosing another map destination ends guidance. Switch venues if no ground is clear.'));
    for (const [i, { stop, d }] of legs.entries()) {
      add(route, 'p', (i + 1) + '. ' + name(stop));
      add(route, 'small', distance(d) + ' / ' + title(stop) + ' / ' + duration(stop.secs));
      const controls = add(route, 'nav');
      if (i) button(controls, 'guideUp' + i, tr('위로', 'Up'), () => {
        const ids = plan.slice();
        [ids[i - 1], ids[i]] = [ids[i], ids[i - 1]];
        change(ids);
      });
      button(controls, 'guideDrop' + i, tr('빼기', 'Remove'), () => change(plan.filter(id => id !== stop.id)));
    }
  }
  function paint() {
    const rows = matches();
    const pages = Math.max(1, Math.ceil(rows.length / 6));
    page = Math.min(page, pages - 1);
    results.textContent = rows.length + tr('곳 / ', ' venues / ') + (page + 1) + '/' + pages;
    pick.disabled = !book.origin || !rows.some(s => !book.collected.has(s.song));
    notice.textContent = '';
    intro();
    drawPlan();
    list.replaceChildren();
    const pager = add(list, 'nav');
    for (const delta of [-1, 1]) {
      const b = button(pager, delta < 0 ? 'guidePrev' : 'guideNext', delta < 0 ? tr('이전', 'Previous') : tr('다음', 'Next'), () => {
        page += delta;
        paint();
      });
      b.disabled = page + delta < 0 || page + delta >= pages;
    }
    for (const [i, stop] of rows.slice(6 * page, 6 * page + 6).entries()) {
      const venue = add(list, 'article');
      add(venue, 'strong', name(stop));
      add(venue, 'p', title(stop) + ' / ' + stop.bpm + ' BPM / ' + duration(stop.secs));
      if (book.origin) add(venue, 'small', distance(stop.d));
      if (stop.heard) add(venue, 'small', tr('오늘 완청', 'Heard today'), 'ok');
      if (stop.stamped) add(venue, 'small', tr('도시 도장 보유', 'City stamped'));
      const selected = plan.includes(stop.id);
      const b = button(venue, 'guidePick' + i, selected ? tr('담은 곳 빼기', 'Remove pick') : tr('담기', 'Add stop'), () =>
        change(selected ? plan.filter(id => id !== stop.id) : [...plan, stop.id]));
      b.disabled = !book.origin || (!selected && plan.length >= 8);
    }
  }
  input.oninput = scope.onchange = song.onchange = () => { page = 0; paint(); };
  paint();
}
