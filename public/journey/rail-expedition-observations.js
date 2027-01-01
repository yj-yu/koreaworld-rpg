// Station-side observation layer for the nine regional rail expeditions.
// It is deliberately independent from the annual ledger: a clue is something
// the player can inspect in the station scene, and it remains available on a revisit.
const PREFIX = 'kw.railExpedition.v2.';
const clueKey = (route, index) => PREFIX + 'clue.' + route.id + '.' + index;
const choiceKey = route => PREFIX + 'order.' + route.id;
const now = () => Date.now();

const modes = [
  { ko: '역명판의 노선 표기를 먼저 확인하세요.', en: 'Check the line text on the station sign first.',
    choicesKo: ['역명판', '매표 창구', '역 앞 도로'], choicesEn: ['Station sign', 'Ticket counter', 'Road outside'],
    answer: 0, detailKo: '역명판에 적힌 노선 표기가 다음 여행의 기준 단서입니다.', detailEn: 'The line text on the station sign is the clue for the next leg.' },
  { ko: '승강장의 방향 표지에서 이번 여행의 진행 방향을 찾아보세요.', en: 'Find the journey direction on the platform direction board.',
    choicesKo: ['진행 방향', '반대편 선로', '출구 번호'], choicesEn: ['Journey direction', 'Opposite track', 'Exit number'],
    answer: 0, detailKo: '진행 방향 표지를 확인하면 다음 목적지 선택을 안전하게 할 수 있습니다.', detailEn: 'The direction board confirms which destination choices are safe.' },
  { ko: '역 앞 공간에서 철도와 마을이 만나는 장소를 관찰하세요.', en: 'Observe where the railway meets the town in front of the station.',
    choicesKo: ['역 앞 광장', '승무원 통로', '차량기지 안쪽'], choicesEn: ['Station forecourt', 'Crew passage', 'Inside the yard'],
    answer: 0, detailKo: '역 앞 광장은 현장 관찰과 다음 이동을 이어 주는 기준점입니다.', detailEn: 'The station forecourt is the landmark connecting observation to the next move.' },
  { ko: '출구 안내에서 이번 역의 생활권 단서를 하나 찾아보세요.', en: 'Find one neighbourhood clue in the exit guide.',
    choicesKo: ['출구 안내', '운전실', '선로 아래'], choicesEn: ['Exit guide', 'Driver cabin', 'Below the track'],
    answer: 0, detailKo: '출구 안내의 생활권 단서는 역을 단순한 퀴즈 지점이 아니라 여행지로 남깁니다.', detailEn: 'The neighbourhood clue turns the station from a quiz point into a place.' },
];

function modeFor(route, index) {
  let n = index + route.id.length;
  for (const ch of route.stops[index]?.name || '') n = (n * 31 + ch.charCodeAt(0)) >>> 0;
  return modes[n % modes.length];
}

export function observation(route, index, english = false) {
  const station = route?.stops?.[index];
  if (!station) return;
  const mode = modeFor(route, index);
  const tr = (ko, en) => english ? en : ko;
  return {
    id: route.id + ':' + station.name,
    station,
    prompt: station.name + ' · ' + tr(mode.ko, mode.en),
    choices: (english ? mode.choicesEn : mode.choicesKo).slice(),
    answer: mode.answer,
    detail: tr(mode.detailKo, mode.detailEn),
    revisit: tr('놓친 단서는 이 역에 다시 와서 언제든 재탐색할 수 있습니다.', 'Return to this station to search a missed clue again.'),
  };
}

function read(storage, route, index) {
  const raw = storage.getItem(clueKey(route, index));
  if (!raw) return null;
  try {
    const item = JSON.parse(raw);
    return item?.id === observation(route, index).id && Number.isSafeInteger(item.foundAt) ? item : null;
  } catch { return null; }
}

export function inspectObservation(storage, route, index, answer) {
  const clue = observation(route, index);
  if (!clue || !Number.isInteger(answer) || answer < 0 || answer >= clue.choices.length) {
    return { correct: false, clue };
  }
  const previous = read(storage, route, index);
  if (previous) return { correct: true, first: false, clue, foundAt: previous.foundAt };
  if (answer !== clue.answer) return { correct: false, first: true, clue };
  const item = { id: clue.id, foundAt: now() };
  storage.setItem(clueKey(route, index), JSON.stringify(item));
  return { correct: true, first: true, clue, foundAt: item.foundAt };
}

export function observationProgress(storage, route) {
  const found = route.stops.reduce((n, _, i) => n + (read(storage, route, i) ? 1 : 0), 0);
  return { found, total: route.stops.length, complete: found === route.stops.length };
}

export function missingObservations(storage, route) {
  return route.stops.map((_, i) => i).filter(i => !read(storage, route, i));
}

function validOrder(route, order) {
  return Array.isArray(order) && order.length === route.stops.length &&
    new Set(order).size === order.length && order.every(i => Number.isInteger(i) && i >= 0 && i < route.stops.length);
}

export function journeyOrder(storage, route) {
  try {
    const order = JSON.parse(storage.getItem(choiceKey(route)));
    if (validOrder(route, order)) return order;
  } catch {}
  return route.stops.map((_, i) => i);
}

export function destinationChoices(storage, route, completed) {
  const order = journeyOrder(storage, route);
  if (!Number.isInteger(completed) || completed < 0 || completed >= order.length) return [];
  const choices = [order[completed]];
  if (order[completed + 1] !== undefined) choices.push(order[completed + 1]);
  return choices.map(index => ({ index, station: route.stops[index], detour: index !== completed }));
}

export function chooseDestination(storage, route, completed, index) {
  const order = journeyOrder(storage, route);
  const choices = destinationChoices(storage, route, completed).map(x => x.index);
  if (!choices.includes(index)) return false;
  const slot = order.indexOf(index);
  if (slot < 0 || slot === completed) return true;
  order.splice(slot, 1);
  order.splice(completed, 0, index);
  storage.setItem(choiceKey(route), JSON.stringify(order));
  return true;
}

export function badgeSet(storage, route) {
  const observations = observationProgress(storage, route);
  const order = journeyOrder(storage, route);
  const detours = order.some((index, i) => index !== i);
  const result = [];
  if (observations.complete) result.push('field-observer');
  if (detours) result.push('pathfinder');
  if (observations.complete && detours) result.push('living-atlas');
  return result;
}

export function collection(storage, routes) {
  return routes.map(route => ({
    id: route.id,
    name: route.ko,
    found: observationProgress(storage, route).found,
    total: route.stops.length,
    badges: badgeSet(storage, route),
  }));
}
