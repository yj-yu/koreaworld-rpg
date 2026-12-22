// The phone and map share directions. Boarding and fares stay at the station.
import { createTransitRouter } from './transit-router.js';
import { loadSubwayReal, seoulDayTag, seoulMin, hhmm } from './seoul-transit-core.js';

const cities = { seoul: '수도권', incheon: '인천권', busan: '부산권', daegu: '대구권', daejeon: '대전', gwangju: '광주', ulsan: '울산', jeju: '제주' };
// Pick connected stops when changing cities, independent of the UI sort language.
const examples = {
  seoul: ['seoul-stn', 'gangnam'], incheon: ['kr-s2801-3107', 'kr-s2801-3124'],
  busan: ['kr-s2601-119', 'kr-s2602-203'], daegu: ['kr-s2701-130', 'kr-s2702-244'],
  daejeon: ['kr-s3001-104', 'kr-s3001-111'], gwangju: ['kr-s2901-117', 'kr-s2901-101'],
  ulsan: ['USB196015416', 'USB194019016'], jeju: ['JEB405002101', 'JEB406001604'],
};
// The Donghae line belongs to the Busan network. Keep its six Ulsan
// stations in that list, but open them under their local area by default.
const region = s => s.gu === '울산' ? 'ulsan' : s.region || 'seoul';
const tr = s => globalThis.__i18n?.on ? globalThis.__i18n.tr(s) : s;
const name = s => globalThis.__i18n?.on ? globalThis.__i18n.name?.(s) || tr(s) : s;
// The game translator matches units such as 분 and 회 after a numeric value.
const fmt = (s, n) => tr(s.replace('{0}', String(n)));
const mins = n => fmt('약 {0}분', Math.round(n));
const node = (tag, cls, text, parent) => {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text) el.textContent = text;
  parent?.append(el);
  return el;
};
function select(parent, title, options = []) {
  const label = node('label', 'tp-choice', tr(title), parent);
  const el = node('select', '', '', label);
  for (const [id, text] of options) el.add(new Option(tr(text), id));
  node('span', 'tp-value', '', label).setAttribute('aria-hidden', 'true');
  return el;
}
function button(parent, label, action, cls = '') {
  const b = node('button', cls, tr(label), parent);
  b.type = 'button';
  b.onclick = action;
  return b;
}
function serviceNow() {
  const h = globalThis.__game?.clockH?.();
  const minute = Number.isFinite(h) ? Math.floor(h * 60) % 1440 : seoulMin();
  return { minute, day: seoulDayTag(new Date(), minute) };
}

function drawRoute(svg, router, result) {
  svg.replaceChildren();
  const stations = result.ids.map(id => router.stations.get(id));
  const lat = stations.map(s => s.lat), lon = stations.map(s => s.lon);
  const cx = (Math.min(...lon) + Math.max(...lon)) / 2;
  const cy = (Math.min(...lat) + Math.max(...lat)) / 2;
  const aspect = Math.cos(cy * Math.PI / 180);
  const scale = Math.min(376 / Math.max(.001, (Math.max(...lon) - Math.min(...lon)) * aspect),
    234 / Math.max(.001, Math.max(...lat) - Math.min(...lat)));
  const xy = s => [Math.round(250 + (s.lon - cx) * scale * aspect), Math.round(161 - (s.lat - cy) * scale)];
  const add = (tag, attr, content) => {
    const e = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const k in attr) e.setAttribute(k, attr[k]);
    if (content) e.textContent = content;
    svg.append(e);
    return e;
  };
  const ends = new Set(result.legs.flatMap(l => [l.ids[0], l.ids.at(-1)]));
  const points = ids => ids.map(id => xy(router.stations.get(id)).join(',')).join(' ');
  for (const leg of result.legs) {
    const color = router.lines.get(leg.line)?.color || '#bfdbfe';
    add('polyline', { points: points(leg.ids), stroke: color, 'stroke-width': leg.line ? 7 : 3, 'stroke-dasharray': leg.line ? 'none' : '4 6', fill: 'none' });
  }
  for (const s of stations) {
    const [x, y] = xy(s);
    add('circle', { cx: x, cy: y, r: ends.has(s.id) ? 7 : 2.8, fill: '#f8fafc', stroke: '#101e33', 'stroke-width': 1.6 });
  }
  // Position labels using the rendered width, giving endpoints first choice.
  const occupied = [];
  for (const id of new Set([result.ids[0], result.ids.at(-1), ...ends])) {
    const s = router.stations.get(id), [x, y] = xy(s);
    const label = add('text', { x, y, 'text-anchor': 'middle' }, name(s.name));
    const w = label.getComputedTextLength() / 2 + 4;
    const tx = Math.min(495 - w, Math.max(5 + w, x));
    const ty = [-15, 25, -35, 45].map(d => y + d).find(v => v >= 17 && v < 315 &&
      occupied.every(([lx, ly, lw]) => Math.abs(tx - lx) >= lw + w || Math.abs(v - ly) >= 20));
    if (ty == null || w > 240) label.remove();
    else {
      occupied.push([tx, ty, w]);
      label.setAttribute('x', tx); label.setAttribute('y', ty);
    }
  }
}

let regionPromise;
export function loadRegional() {
  return regionPromise ||= fetch(new URL('data/regional-transit.json', document.baseURI))
    .then(r => r.ok ? r.json() : null).catch(() => null)
    .then(data => { if (!data) regionPromise = null; return data; });
}
export async function createPanel(host, seoul, back, close) {
  const [regional, real, entrances] = await Promise.all([
    loadRegional(),
    loadSubwayReal(new URL('data/seoul-subway-real.json', document.baseURI)),
    import('./regional-entrances.js').catch(() => null),
  ]);
  const router = createTransitRouter(seoul, regional, real);
  const all = [...router.stations.values()];
  const cityOptions = Object.entries(cities).filter(([id]) => all.some(s => region(s) === id));
  const root = node('section', 'tp-panel', '', host);
  // The panel translates its own labels. A second pass through the DOM
  // would romanise the Korean half of a bilingual stop name again.
  const english = !!globalThis.__i18n?.on;
  if (english) root.translate = false;
  root.hidden = true;
  root.setAttribute('aria-label', tr('대중교통 길찾기'));
  const head = node('div', 'tp-head', '', root);
  button(head, '노선도', back);
  node('h2', '', tr('대중교통 길찾기'), head);
  button(head, '닫기', close);
  const body = node('div', 'tp-content', '', root);
  const controls = node('div', 'tp-controls', '', body);
  const stops = node('div', 'tp-stops', '', controls);
  const fromCity = select(stops, '출발 지역', cityOptions);
  const from = select(stops, '출발역 또는 정류장');
  const swap = button(stops, '⇅', reverse, 'tp-swap');
  swap.setAttribute('aria-label', tr('출발지와 목적지 바꾸기'));
  const toCity = select(stops, '도착 지역', cityOptions);
  const to = select(stops, '도착역 또는 정류장');
  const times = node('div', 'tp-times', '', controls);
  const day = select(times, '운행일', [[1, '평일'], [2, '토요일'], [3, '일요일과 공휴일']]);
  const clock = node('input', '', '', node('label', '', tr('출발 시각'), times));
  clock.type = 'time';
  button(times, '현재 시각', () => { setClock(); refresh(); });
  const modes = node('div', 'tp-modes', '', controls);
  const fast = button(modes, '최단 시간', () => { mode = 'fast'; refresh(); });
  const fewest = button(modes, '최소 환승', () => { mode = 'fewest'; refresh(); });
  const summary = node('div', 'tp-summary', '', controls);
  summary.setAttribute('aria-live', 'polite');
  const map = node('div', 'tp-map', '', body);
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 500 322');
  svg.setAttribute('aria-hidden', 'true');
  map.append(svg);
  const info = node('div', 'tp-info', '', map);
  const route = node('div', 'tp-steps', '', body);
  const actions = node('div', 'tp-actions', '', root);
  let mode = 'fast', origin, live, trip, busy = false, entries;
  const physical = new Map();

  const options = new Map();
  for (const [city] of cityOptions) {
    const list = all.filter(s => region(s) === city || s.region === city || (city === 'seoul' && s.region === 'incheon'));
    const freq = new Map();
    for (const s of list) freq.set(s.name, (freq.get(s.name) || 0) + 1);
    const items = list.map(s => {
      const label = name(s.name);
      if (freq.get(s.name) === 1) return [s.id, label];
      const directions = s.lines.map(l => {
        const line = router.lines.get(l);
        const dir = router.stations.get(line?.towards);
        return tr(line?.name || l) + (dir && dir !== s ? ' → ' + name(dir.name) : '');
      });
      return [s.id, label + ' (' + [...new Set(directions)].join(', ') + ')'];
    });
    options.set(city, items.sort((a, b) => a[1].localeCompare(b[1], globalThis.__i18n?.on ? 'en' : 'ko')));
  }
  function fill(el, city, id) {
    const rows = options.get(city);
    el.replaceChildren(...rows.map(([value, label]) => new Option(label, value)));
    id = router.resolve(id);
    if (id && rows.some(r => r[0] === id)) el.value = id;
  }
  function reverse() {
    const a = from.value, b = to.value;
    [fromCity.value, toCity.value] = [toCity.value, fromCity.value];
    fill(from, fromCity.value, b);
    fill(to, toCity.value, a);
    refresh();
  }
  function setClock() {
    const now = serviceNow();
    clock.value = hhmm(now.minute);
    day.value = String(now.day);
  }
  function gameXZ(id) {
    const s = router.stations.get(id), entry = entries?.get(id);
    const station = live.find(x => x.id === (entry?.id || id));
    if (Number.isFinite(station?.exitX) && Number.isFinite(station.exitZ)) return [station.exitX, station.exitZ];
    if (entry) return [entry.x, entry.z];
    return [(s.lon - origin.lon) * origin.kx, (origin.lat - s.lat) * origin.kz];
  }
  async function guide(id) {
    const game = globalThis.__game;
    if (busy) return;
    busy = true;
    const [x, z] = gameXZ(id), station = router.stations.get(id);
    try {
      const phone = await game.phone();
      phone.setNav({ x, z, name: name(station.name) });
      close();
    } catch {
      game?.toast?.(tr('길안내를 시작할 수 없습니다.'));
    } finally {
      busy = false;
    }
  }
  async function travel(id, duration) {
    const game = globalThis.__game;
    if (busy || !game?.safeTeleport) return;
    busy = true;
    const [x, z] = gameXZ(id), s = router.stations.get(id);
    close();
    try {
      if (await game.safeTeleport(x, z, s.name, s.lat, s.lon) !== false && duration) {
        const npc = typeof game.npc === 'function' ? game.npc() : game.npc;
        npc?.advClock?.(Math.round(duration));
      }
    } catch {
      game.toast?.(tr('이동할 수 없습니다. 다시 시도하세요.'));
    } finally {
      busy = false;
    }
  }
  function refresh() {
    for (const field of [fromCity, from, toCity, to, day]) {
      field.nextElementSibling.textContent = field.selectedOptions[0]?.text || '';
    }
    fast.setAttribute('aria-pressed', String(mode === 'fast'));
    fewest.setAttribute('aria-pressed', String(mode === 'fewest'));
    summary.replaceChildren(); route.replaceChildren(); svg.replaceChildren(); actions.replaceChildren();
    info.textContent = '';
    map.hidden = true;
    if (!clock.value) { summary.textContent = tr('출발 시각을 선택하세요.'); return; }
    if (from.value === to.value) { summary.textContent = tr('출발지와 목적지가 같습니다.'); return; }
    const minute = clock.valueAsNumber / 60000;
    const params = { mode, minute, day: +day.value };
    const current = router.route(from.value, to.value, params);
    trip = current || router.route(from.value, to.value, { ...params, ignoreHours: true });
    if (!trip) {
      summary.textContent = tr('이 구간을 잇는 노선 자료가 없습니다.');
      return;
    }
    map.hidden = false;
    drawRoute(svg, router, trip);
    if (current) {
      node('strong', '', mins(trip.minutes), summary);
      node('span', '', fmt('환승 {0}회', trip.transfers), summary);
      node('span', '', fmt('{0} 도착 예정', hhmm(trip.arrival)), summary);
    } else {
      node('strong', 'tp-warn', tr('이 시각에는 운행 경로가 없습니다.'), summary);
      node('span', '', tr('노선만 미리 봅니다.'), summary);
    }
    const stopName = id => name(router.stations.get(id).name);
    for (const leg of trip.legs) {
      const block = node('details', 'tp-leg', '', route);
      block.style.setProperty('--line', router.lines.get(leg.line)?.color || '#b6c7db');
      const brief = node('summary', '', '', block);
      const label = router.lines.get(leg.line)?.name || '도보';
      node('b', '', tr(label), brief);
      node('span', '', stopName(leg.ids[0]) + ' → ' + stopName(leg.ids.at(-1)), brief);
      if (current) node('small', '', hhmm(leg.departure) + ' → ' + hhmm(leg.arrival) + ' / ' + mins(leg.minutes), brief);
      if (leg.ids.length > 2) node('p', '', leg.ids.slice(1, -1).map(stopName).join(' → '), block);
      if (current && leg.line) node('p', '', leg.scheduled ? tr('공개 시각표 기준') : tr('배차 간격과 소요 시간 추정'), block);
    }
    const notes = [];
    if (!regional) notes.push(tr('지역 자료를 불러오지 못했습니다.'));
    const rides = trip.legs.filter(leg => leg.line);
    if (current && rides.length) {
      if (rides.some(l => l.scheduled)) notes.push(tr('서울 일반열차는 2025년 9월 시각표 기준입니다.'));
      notes.push(tr('대기와 환승을 포함한 추정치로 실시간 지연은 제외합니다.'));
    }
    if (rides.some(l => router.lines.get(l.line)?.partial)) notes.push(tr('일부 노선은 주요 정류장만 표시합니다.'));
    const rail = rides.filter(leg => router.lines.get(leg.line)?.mode !== 'bus');
    if (rail.length) {
      // An interchange can have a physical entrance for only one of its lines.
      const preview = rail.some(leg => leg.ids.some(id => {
        const city = region(router.stations.get(id));
        return city !== 'seoul' && city !== 'incheon' && !entries?.get(id)?.lines.includes(leg.line);
      }));
      notes.push(tr(preview
        ? '게임에서 탑승할 수 없는 역이나 노선이 포함됩니다.'
        : '탑승과 결제는 역에서 진행하세요.'));
    }
    info.textContent = notes.join(' ');
    if (rail.length || !rides.length) {
      const atStation = id => rail.length && router.stations.get(id).lines.some(l => router.lines.get(l)?.mode !== 'bus');
      button(actions, atStation(from.value) ? '출발역 길안내' : '출발지 길안내', () => guide(from.value), 'tp-primary');
      button(actions, atStation(to.value) ? '도착역 길안내' : '도착지 길안내', () => guide(to.value));
      return;
    }
    const pos = globalThis.__game?.st?.pos, [x, z] = gameXZ(from.value);
    if (pos && Math.hypot(pos.x - x, pos.z - z) < 100 && current) {
      button(actions, '이 경로로 이동', () => travel(to.value, trip.minutes), 'tp-primary');
    } else button(actions, '출발지로 이동', () => travel(from.value), 'tp-primary');
    button(actions, '목적지로 바로 이동', () => travel(to.value));
  }
  fromCity.onchange = () => {
    const [a, b] = examples[fromCity.value];
    fill(from, fromCity.value, a);
    if (fromCity.value !== toCity.value || from.value === to.value) {
      toCity.value = fromCity.value;
      fill(to, toCity.value, b);
    }
    refresh();
  };
  toCity.onchange = () => {
    const [a, b] = examples[toCity.value];
    fill(to, toCity.value, from.value === b ? a : b);
    refresh();
  };
  for (const el of [from, to, day, clock]) el.onchange = refresh;
  return {
    english,
    show(target, projection, stations, current) {
      origin = projection; live = stations;
      if (!entries) {
        entries = entrances?.regionalEntrances(all, origin) || new Map();
        for (const [id, stop] of entries) physical.set(stop.id, id);
      }
      const get = id => router.stations.get(router.resolve(physical.get(id) || id));
      // A missing stop (e.g. an intercity-only ID or unloaded regional
      // data) must never be replaced with an unrelated example journey.
      const fromId = target?.from ?? current?.id;
      const toId = typeof target === 'string' ? target : target?.to;
      const requestedFrom = get(fromId), requestedTo = get(toId);
      if ((fromId != null && !requestedFrom) || (toId != null && !requestedTo)) {
        root.hidden = true;
        return false;
      }
      const p = globalThis.__game?.st?.pos;
      const nearest = p && router.near(origin.lat - p.z / origin.kz, origin.lon + p.x / origin.kx, 1, 20000)[0]?.station;
      const start = requestedFrom || nearest || router.stations.get('seoul-stn') || all[0];
      fromCity.value = region(start);
      fill(from, fromCity.value, start.id);
      const bus = start.lines.find(l => router.lines.get(l)?.mode === 'bus' && router.lines.get(l)?.towards !== start.id);
      const [a, b] = examples[fromCity.value];
      const end = requestedTo || router.stations.get(router.lines.get(bus)?.towards)
        || get(start.id === router.resolve(b) ? a : b);
      toCity.value = end ? region(end) : fromCity.value;
      fill(to, toCity.value, end?.id);
      if (!requestedTo && from.value === to.value) to.selectedIndex = (to.selectedIndex + 1) % to.length;
      setClock();
      root.hidden = false;
      refresh();
      root.scrollTop = body.scrollTop = route.scrollTop = 0;
      from.focus({ preventScroll: true });
      return true;
    },
    hide() { root.hidden = true; },
    remove() { root.remove(); },
  };
}
