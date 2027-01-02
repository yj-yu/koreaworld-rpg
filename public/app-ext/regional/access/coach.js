import { checkAbort } from '../abort.js';
import { boardChoices, kinds, loadBoard, loadDirectory, nearbyStops, ride } from './coach-data.js';
import { button, itinerary } from './view.js';
import { MAX_STOPS, samePlace, units } from './plan.js';

const SIZE = 8;

function pick(key, count) {
  if (!/^(0|[1-9]\d*)$/.test(key) || +key >= count) throw Error('Unknown coach selection');
  return +key;
}

function nav(command, page, length) {
  if (length <= SIZE) return '';
  return (page ? button(command + ':' + (page - 1), '이전') : '') +
    '<b>' + (page + 1) + ' / ' + Math.ceil(length / SIZE) + '</b>' +
    ((page + 1) * SIZE < length ? button(command + ':' + (page + 1), '다음') : '');
}

function item(command, title, detail) {
  return button(command, '<span>' + title + '<small>' + detail + '</small></span>');
}

// A previously visited kerb can make the shortest service impossible to
// append. Keep one entry per destination and kind, using another actual
// service only when it can be saved without deleting an earlier stop.
export function appendChoices(data, rows, from, stops) {
  const last = stops.at(-1);
  const oneLeft = stops.length === MAX_STOPS - 1;
  const anchor = oneLeft ? last : undefined;
  if (stops.length >= MAX_STOPS || !stops.some(pin => pin[1].endsWith(', 추정 위치'))) {
    return boardChoices(data, rows, anchor);
  }

  function blocked(id, type, x, z) {
    for (const pin of stops) {
      if (Math.abs(pin[3] - x) > 2 || Math.abs(pin[4] - z) > 2) continue;
      if (samePlace(pin, [data.places[id][0], kinds[type] + ', 추정 위치', 'p', x, z])) return true;
    }
    return false;
  }

  function fits(row, at) {
    const [type, , x, z, calls] = row;
    const [id, u, v] = calls[at];
    if (x !== last[3] || z !== last[4]) {
      if (oneLeft || blocked(from, type, x, z)) return false;
    }
    return !blocked(id, type, u, v);
  }

  // Compare only competing services. Single-service destinations need
  // no extra checks and the fetched board is never retained.
  return boardChoices(data, rows, anchor, fits);
}

export async function coachGuide(command, value, state, context) {
  const { base, stops } = state;
  const { enN, signal } = context;
  const anchor = stops.at(-1);
  const show = (text, extra) => ({
    head: '<nav class=kr>' + text + '</nav>', rows: [], access: { base, stops, ...extra }
  });
  const back = button('back', '뒤로');
  const failure = '<b role=alert>노선을 불러오지 못했습니다.</b>';
  let { data, near, originPage = 0, from, options, page = 0, selected } = state;
  if (command === 'coach') {
    try {
      data = await loadDirectory(context);
    } catch {
      checkAbort(signal);
      return show(back + failure + button('coach', '다시 시도'));
    }
    near = nearbyStops(data, anchor);
    originPage = 0;
  }
  const name = id => {
    const [label, , , , side] = data.places[id];
    const compass = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    return enN(label) + (side === undefined ? '' : ' (' + compass[side] + ')');
  };
  if (command === 'coachnear') originPage = pick(value, Math.ceil(near.length / SIZE));
  if (command === 'coach' || command === 'coachnear') {
    let text = back + '<b>' + enN(anchor[0]) + '</b><b>30km 안의 시외, 고속, 공항버스 승차 지점</b>';
    if (!near.length) text += '<b>이 범위에 등록된 승차 지점이 없습니다.</b>';
    else text += '<b>게임 속 직선거리입니다. 실제 길이나 운행 여부는 알 수 없습니다.</b>';
    text += nav('coachnear', originPage, near.length);
    for (let i = SIZE * originPage; i < Math.min(near.length, SIZE * (originPage + 1)); i++) {
      text += item('coachfrom:' + i, name(near[i].id), units(near[i].d));
    }
    return show(text, { data, near, originPage });
  }

  const list = { data, near, originPage };
  const origins = button('coachnear:' + originPage, '승차 지점 선택');
  if (command === 'coachfrom') {
    from = near[pick(value, near.length)].id;
    try {
      options = appendChoices(data, await loadBoard(data, from, context), from, stops);
    } catch {
      checkAbort(signal);
      return show(back + origins + failure + button('coachfrom:' + value, '다시 시도'), list);
    }
    page = 0;
  }
  if (command === 'coachpage') page = pick(value, Math.ceil(options.length / SIZE));
  const board = { ...list, from, options, page };
  if (command === 'coachfrom' || command === 'coachpage') {
    let text = origins + '<b>' + name(from) + '</b><b>환승 없이 가는 정류장</b>';
    text += nav('coachpage', page, options.length);
    for (let i = page * SIZE; i < Math.min(options.length, (page + 1) * SIZE); i++) {
      const { row, id } = options[i];
      text += item('coachto:' + i, name(id), kinds[row[0]] + (row[1] ? ' ' + enN(row[1]) : ''));
    }
    return show(text, board);
  }
  if (command === 'coachadd' && selected !== undefined) {
    return itinerary({ base, stops: ride(stops, data, from, options[selected]) }, context);
  }
  if (command !== 'coachto') throw Error('Invalid coach action');
  selected = pick(value, options.length);
  const { id, row, at } = options[selected];
  const [type, no, x, z, calls, estimated] = row;
  let text = button('coachpage:' + page, '하차 지점 선택') + origins;
  text += '<b>' + kinds[type] + (no ? ' ' + enN(no) : '') + '</b>';
  text += '<b>' + name(from) + ' → ' + name(id) + '</b>';
  text += '<b>승차 위치까지 직선거리</b><b>' + units(Math.hypot(x - anchor[3], z - anchor[4])) + '</b>';
  if (at) text += '<b>중간 정류장</b><b>' + calls.slice(0, at).map(([via]) => name(via)).join(' → ') + '</b>';
  if (estimated) text += '<b>* 정류장 순서가 추정된 노선입니다.</b>';
  text += '<b>게임 노선 자료이며 실시간 운행 정보가 아닙니다.</b>';
  try {
    ride(stops, data, from, options[selected]);
    text += button('coachadd', '승하차 위치를 일정에 추가');
  } catch {
    text += '<b>일정에 같은 장소가 있거나 남은 칸이 부족합니다.</b>';
  }
  return show(text, { ...board, selected });
}
