import { findLocal } from './local-search.js';
import { insertRide } from './link-pairs.js';
import { button, itinerary } from './view.js';
import { MAX_STOPS, units, separation } from './plan.js';

const back = button('back', '뒤로');
const notice = '<b>게임 노선 자료이며 실시간 운행 정보가 아닙니다.</b>';
const distance = ride => units(ride.start) + ' + ' + units(ride.end);

function pick(key, length) {
  if (!/^(0|[1-9]\d*)$/.test(key) || +key >= length) throw Error('Unknown local bus selection');
  return +key;
}

// Search pins and road-snapped boarding points can differ by a few metres.
// Preserve an existing bus stop only when the name agrees as well.
const SNAP = 15;
const endpoint = (stop, pin) => pin[0] === stop[0] &&
  pin[1].split(',')[0] === '버스 정류장' && separation(pin, stop) <= SNAP ? pin : stop;

function insert(stops, leg, ride) {
  return insertRide(stops, leg, [
    endpoint(ride.from, stops[leg]), endpoint(ride.to, stops[leg + 1])
  ]);
}

function lastSlot(stops, leg) {
  if (stops.length !== MAX_STOPS - 1) return;
  const start = stops[leg], end = stops[leg + 1];
  return ride => {
    if (ride.start > SNAP && ride.end > SNAP) return false;
    // Identical coordinates are already skipped by insertRide. For
    // offset pins, check the boarding label before building an itinerary.
    if (ride.start && ride.end && endpoint(ride.from, start) !== start &&
        endpoint(ride.to, end) !== end) return false;
    // Use the exact insertion rules, including repeated stops on other legs.
    try { insert(stops, leg, ride); return true; }
    catch { return false; }
  };
}

export async function localGuide(command, value, state, context) {
  if (command === 'localvia' || command === 'localpairs' || command === 'localpair') {
    const { transferGuide } = await import('./local-change.js');
    context.signal.throwIfAborted();
    return transferGuide(command, value, state, context);
  }
  const { base, stops } = state;
  const { enN, signal } = context;
  if (stops.length < 2) throw Error('Missing destination');
  const show = (text, extra) => ({
    head: '<nav class=kr>' + text + '</nav>', rows: [], access: { base, stops, ...extra }
  });
  const title = i => enN(stops[i][0]) + ' → ' + enN(stops[i + 1][0]);
  if (command === 'local') {
    let html = back + '<b>시내버스와 농어촌버스 찾기</b>';
    for (let i = 0; i < stops.length - 1; i++) html += button('localleg:' + i, title(i));
    if (stops.length > 2) html += '<b>가운데 장소 근처에서 한 번 갈아타기</b>';
    for (let i = 0; i < stops.length - 2; i++) {
      html += button('localvia:' + i, title(i) + ' → ' + enN(stops[i + 2][0]));
    }
    return show(html);
  }

  let { leg, rides, partial, selected } = state;
  const legs = button('local', '다른 구간 선택');
  if (command === 'localleg') {
    leg = pick(value, stops.length - 1);
    try {
      ({ rides, partial } = await findLocal(stops[leg], stops[leg + 1], context, undefined, lastSlot(stops, leg)));
    } catch {
      signal.throwIfAborted();
      return show(legs + '<b role=alert>노선을 불러오지 못했습니다.</b>' + button('localleg:' + leg, '다시 시도'));
    }
  }
  const label = r => enN(r.from[0]) + ' → ' + enN(r.to[0]);
  if (command === 'localleg' || command === 'locallist') {
    let html = back + legs + '<b>' + title(leg) + '</b>' + notice;
    html += '<b>양쪽 1.2 km 안에서 정류장까지의 직선거리 합이 짧은 순서입니다.</b>';
    if (partial) html += '<b>일부 지역이나 노선만 표시했습니다.</b>';
    if (!rides.length) html += '<b>조회한 범위에 환승 없이 가는 시내버스나 농어촌버스가 없습니다.</b>';
    rides.forEach((ride, i) => {
      html += button('localride:' + i, '<span>' + enN(ride.no) + (ride.estimate ? ' *' : '') +
        '<small>' + label(ride) + '</small><small>' + distance(ride) + '</small></span>');
    });
    return show(html, { leg, rides, partial });
  }
  if (command === 'localride') selected = pick(value, rides.length);
  else if (command !== 'localadd') throw Error('Invalid local ride');
  const ride = rides[selected];
  if (command === 'localadd') return itinerary({ base, stops: insert(stops, leg, ride) }, context);

  let html = button('locallist', '노선 선택') + back + '<b>' + enN(ride.no) + '</b><b>' + label(ride) + '</b>';
  html += '<b>승차 위치까지 직선거리</b><b>' + units(ride.start) + '</b>';
  html += '<b>하차 위치에서 목적지까지 직선거리</b><b>' + units(ride.end) + '</b>';
  html += '<b>이동 정류장 수</b><b>' + ride.hops + '</b>';
  html += '<b>노선 운행 횟수 (평일 / 토 / 일)</b><b>' + ride.counts.join(' / ') + '</b>';
  if (ride.estimate) html += '<b>* 정류장 순서 또는 운행 정보에 추정치가 포함됩니다.</b>';
  html += notice;
  try {
    const next = insert(stops, leg, ride);
    if (next.length > stops.length) html += button('localadd', '이 구간에 승하차 위치 넣기');
    else html += '<b>이미 승하차 위치가 포함된 구간입니다.</b>';
  } catch {
    html += '<b>일정에 같은 장소가 있거나 남은 칸이 부족합니다.</b>';
  }
  return show(html, { leg, rides, partial, selected });
}
