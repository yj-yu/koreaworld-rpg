import { compare, locate } from './journey.js';

const onBus = new Set(['firstRide', 'signal', 'ride']);
const onFoot = new Set(['approach', 'change', 'walk']);
const encounters = new Set(['meeting', 'instead']);

export const prompts = [
  ['둘 이상이 같은 첫 버스에 탄 순간을 찾아요.',
    'Find at least two travelers together on the same first bus.'],
  ['누군가 환승 버스를 타고 가는 순간을 찾아요.',
    'Find a traveler riding a connecting bus.'],
  ['한 사람의 뒷이야기가 시작됐지만 다른 사람은 아직 목적지로 가는 순간을 찾아요.',
    'Find one person in a final scene while another is still traveling.']
];

export function category(kind) {
  if (onFoot.has(kind)) return 'foot';
  if (encounters.has(kind)) return 'visit';
  if (['firstRide', 'ride', 'transfer'].includes(kind)) return 'bus';
  return 'wait';
}

export function synchronise(scene, pace) {
  const pairs = scene.people.map((_, i) => compare(scene, i, pace));
  const marks = [...new Set(pairs.flatMap(pair => pair.marks))].sort((a, b) => a - b);
  return { scene, pairs, pace, marks, end: marks.at(-1) };
}

function riderAt(trip, who, second) {
  const leg = locate(trip, second);
  const kind = leg?.kind;
  const meters = leg?.meters ? Math.ceil(leg.meters * leg.remaining / (leg.end - leg.start)) : 0;
  return {
    who, leg, meters,
    onboard: onBus.has(kind),
    service: trip.departure,
    underway: second < trip.arrival,
    encounter: encounters.has(kind),
    transfer: kind === 'transfer',
    ending: trip.ending
  };
}

function occupants(rows, mode) {
  const stamps = new Map();
  for (const pair of rows) {
    const traveler = pair[mode];
    if (!traveler.onboard) continue;
    const group = stamps.get(traveler.service) ?? [];
    group.push(traveler.who);
    stamps.set(traveler.service, group);
  }
  return [...stamps.values()].filter(group => group.length > 1).flat();
}

// Each photo needs a real event in a single branch. In particular, being
// on different buses at the same time does not count as traveling together.
export function instant(sync, second) {
  if (!Number.isInteger(second) || second < 0 || second > sync.end) throw new RangeError('Invalid time');
  const rows = sync.pairs.map((pair, who) => ({
    now: riderAt(pair.now, who, second), hold: riderAt(pair.hold, who, second)
  }));
  const matches = prompts.map(() => ({ now: [], hold: [] }));
  for (const mode of ['now', 'hold']) {
    const branch = rows.map(row => row[mode]);
    matches[0][mode] = occupants(rows, mode);
    matches[1][mode] = branch.filter(rider => rider.transfer).map(rider => rider.who);
    if (branch.some(rider => rider.underway)) {
      matches[2][mode] = branch.filter(rider => rider.encounter).map(rider => rider.who);
    }
  }
  return { rows, matches, seconds: second };
}

export function matches(snapshot, goal) {
  const item = snapshot.matches[goal];
  return !!(item && (item.now.length || item.hold.length));
}

// Truth can change only at a leg boundary. Checking those events also
// catches one-second transfers that would disappear at minute sampling.
export function findMoment(sync, goal, after) {
  const future = sync.marks.filter(n => n > after);
  const earlier = sync.marks.filter(n => n <= after);
  return [...future, ...earlier].find(n => matches(instant(sync, n), goal));
}

export function adjacent(sync, second, direction) {
  return direction < 0 ? sync.marks.findLast(n => n < second) : sync.marks.find(n => n > second);
}

export function freshDiary() {
  return { open: false, time: 0, goal: 0, pins: [null, null, null] };
}

export function validDiary(value, sync) {
  const inRange = n => Number.isInteger(n) && n >= 0 && n <= sync.end;
  return value && Object.keys(value).every(k => ['open', 'time', 'goal', 'pins'].includes(k)) &&
    typeof value.open === 'boolean' && inRange(value.time) && Number.isInteger(value.goal) &&
    value.goal >= 0 && value.goal < prompts.length && Array.isArray(value.pins) &&
    value.pins.length === prompts.length && [...value.pins].every((n, goal) =>
      n === null || (inRange(n) && matches(instant(sync, n), goal)));
}
