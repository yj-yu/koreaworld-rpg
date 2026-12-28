import { MAX_STOPS, RADII, measure, units } from './plan.js';
import { categories } from './nearby.js';

// Button actions only contain internal tokens or indexes. Place names use
// the search manager's escaped, bilingual renderer in text position.
export function button(action, caption, pressed) {
  const state = pressed === undefined ? '' : ' aria-pressed="' + pressed + '"';
  return '<button data-region="access:' + action + '"' + state + '>' + caption + '</button>';
}

function nav(content) {
  return '<nav class=kr>' + content + '</nav>';
}

function label(row, enN) {
  return enN(row[0]) + '<small>' + enN(row[1], true) + '</small>';
}

function destination(action, title, extra) {
  return button(action, '<span>' + title + '<small>' + extra + '</small></span>');
}

// Bearings describe positions on the game plane only. Positive z points south.
function direction(anchor, point) {
  const dx = point[3] - anchor[3], dz = point[4] - anchor[4];
  if (!dx && !dz) return '';
  const sector = Math.round(Math.atan2(dx, -dz) * 4 / Math.PI);
  return ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][(sector + 8) % 8] + ' ';
}

const back = () => button('back', '뒤로');
const hint = '<b>게임 속 직선거리입니다. 실제 길이나 운행 여부는 알 수 없습니다.</b>';

export function chooseOrigin(access, { pos, enN }) {
  const buttons = access.base.rows.map((row, i) => {
    const distance = Math.hypot(row[3] - pos.x, row[4] - pos.z);
    return destination('start:' + i, label(row, enN), units(distance));
  });
  const head = nav(back() + '<b>주변을 살펴볼 장소를 고르세요.</b>' + buttons.join(''));
  return { head, rows: [], access };
}

export function itinerary(access, { enN }) {
  const { stops } = access;
  const { legs, sum } = measure(stops);
  let html = button('results', '검색 결과로');
  if (stops.length > 1) html += button('undo', '마지막 장소 빼기');
  if (stops.at(-1)[1].split(',')[0] === '기차역') html += button('rail', '환승 없는 열차 시간표');
  if (stops.length < MAX_STOPS) html += button('types', '다음 장소 추가');
  html += '<b>' + enN(stops.at(-1)[0]) + '</b>';
  if (legs.length) {
    html += '<b>' + legs.map(units).join(' + ') + (legs.length > 1 ? ' = ' + units(sum) : '') + '</b>';
    html += hint;
  }
  // Search rows retain their ordinary distance from the player. Leg lengths
  // are displayed separately so the map preview and recents stay unchanged.
  html += '<b>장소 목록의 거리는 현재 게임 위치 기준입니다.</b>';
  return { head: nav(html), rows: stops.map(row => row.slice()), access };
}

export function types(access, { labels, enN }) {
  const anchor = access.stops.at(-1);
  const buttons = categories.map(kind => button('find:' + kind, labels[kind]));
  const head = nav(back() + '<b>기준 장소</b><b>' + enN(anchor[0]) + '</b>' + buttons.join(''));
  return { head, rows: [], access };
}

export function choices(access, { labels, enN }) {
  const { stops, radius, kind, result, options } = access;
  const anchor = stops.at(-1);
  let html = back() + button('types', '종류 선택');
  html += '<b>' + enN(anchor[0]) + ' / ' + labels[kind] + '</b>';
  html += RADII.map(r => button('radius:' + r, units(r), r === radius)).join('');
  html += hint;
  if (result.partial) html += '<b>일부 지역의 결과입니다.</b>';
  if (!options.length) html += '<b>이 범위에서 추가할 장소를 찾지 못했습니다.</b>';
  else html += '<b>일정에 추가할 장소를 고르세요.</b>';
  html += options.map(({ row, distance }, i) =>
    destination('add:' + i, enN(row[0]), direction(anchor, row) + units(distance))
  ).join('');
  return { head: nav(html), rows: [], access };
}

export function unavailable(access) {
  const head = nav(back() + '<b role=alert>명소 목록을 불러오지 못했습니다.</b>' + button('retry', '다시 시도'));
  return { head, rows: [], access };
}
