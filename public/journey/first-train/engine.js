import { walks, nextServices, sharedRide, baths } from './network.js';
import { nights, wetMinutes } from './nights.js';
import { available, neighbors } from './neighbors.js';

export function start(id = 'clear') {
  if (!Object.hasOwn(nights, id)) throw new RangeError('Unknown night');
  const { start, cash, energy } = nights[id];
  return {
    id, at: 'hongdae', minute: start, cash, energy,
    spent: 0, walked: 0, waited: 0, wet: 0, rides: 0,
    ticket: null, transfers: 0, bridge: null,
    carry: null, done: [], missed: [],
    umbrella: false, snack: false, train: false, bathed: false
  };
}

function walking(s, path, night) {
  const wet = wetMinutes(night, s.minute, path.minutes);
  const extra = s.umbrella ? 0 : wet * (path.bridge ? 0.6 : 0.3);
  const effort = Math.ceil(path.minutes * 0.48 + extra);
  return {
    key: 'walk/' + path.to, kind: 'walk', ...path, wet,
    energy: -effort
  };
}

function transit(s, service) {
  const { line, wait, ride, departure, to } = service;
  const discount = s.ticket && line.id !== s.ticket.line &&
    departure <= s.ticket.until ? Math.min(1000, line.cost) : 0;
  return {
    key: line.id + '/' + to, kind: line.type, to, line: line.id,
    departure, wait, ride, minutes: wait + ride, discount,
    cost: line.cost - discount,
    energy: Math.floor(ride / 4) - Math.ceil(wait / 10)
  };
}

function* choices(s, night) {
  if (s.carry && neighbors[s.carry].to === s.at) {
    const item = neighbors[s.carry];
    yield {
      kind: 'give', key: 'give', item: s.carry,
      minutes: 4, energy: item.gift === 'tea' ? 20 : 0
    };
  }
  for (const [id] of available(s)) {
    yield { key: 'take/' + id, kind: 'take', item: id, minutes: 2 };
  }
  if (s.carry) yield { kind: 'return', key: 'return', minutes: 2, item: s.carry };
  for (const service of nextServices(s.at, s.minute, night.delay)) {
    yield transit(s, service);
  }
  if (baths.has(s.at) && !s.bathed) {
    yield { kind: 'bath', key: 'bath', cost: 9000, minutes: 80, energy: 65 };
    // Set the alarm ten minutes before the train reaches this platform.
    const first = nextServices(s.at, s.minute).find(r => r.line.type === 'train');
    if (first && first.wait > 90) {
      yield { kind: 'alarm', key: 'alarm', cost: 9000, minutes: first.wait - 10, energy: 85 };
    }
  }
  const taxi = sharedRide(s.at, s.minute);
  if (taxi) {
    yield {
      key: 'taxi', kind: 'taxi', ...taxi,
      minutes: taxi.wait + taxi.ride, energy: Math.floor(taxi.ride / 5)
    };
  }
  for (const path of walks(s.at)) yield walking(s, path, night);
  if (s.snack) yield { key: 'eat', kind: 'eat', minutes: 3, energy: 24 };
  if (!s.umbrella && night.showers.length) {
    yield { key: 'umbrella', kind: 'umbrella', cost: 4000, minutes: 3 };
  }
  if (s.energy < 100) {
    yield { key: 'soup', kind: 'soup', minutes: 12, cost: 3000, energy: 35 };
  }
  yield { key: 'rest', kind: 'rest', minutes: 20, energy: 12 };
  yield { key: 'wait', kind: 'wait', minutes: 5 };
}

// Show the reason for a disabled action. A missed deadline for the parcel
// is a warning on travel, not a reason to strand the player at a stop.
export function options(s) {
  const night = nights[s.id];
  if (s.at === 'home' || s.minute >= night.deadline) return [];
  const result = [];
  for (const raw of choices(s, night)) {
    const a = { cost: 0, energy: 0, to: s.at, ...raw };
    const end = s.minute + a.minutes;
    const late = s.carry && end + (a.kind === 'give' ? 0 : 4) > neighbors[s.carry].due;
    if (end > night.deadline) a.blocked = 'late';
    else if (s.cash < a.cost) a.blocked = 'cash';
    else if (s.energy + a.energy < 0) a.blocked = 'energy';
    else if (late && a.kind === 'give') a.blocked = 'promise';
    a.loses = !!s.carry && !['give', 'return'].includes(a.kind) && (late || a.to === 'home');
    a.energy = Math.min(100 - s.energy, a.energy);
    result.push(a);
  }
  return result;
}

export function outcome(s) {
  const night = nights[s.id];
  if (s.at === 'home') return night.goal(s) ? 'won' : 'home';
  if (s.minute >= night.deadline || !options(s).some(a => !a.blocked)) return 'late';
  return 'playing';
}

// Never take prices, locations or rewards from the view or a save.
export function step(s, key) {
  const a = options(s).find(action => action.key === key);
  if (!a || a.blocked) throw new RangeError('Unavailable move');
  return advance(s, a);
}

// Only internally generated options are eligible for previews.
export function previews(s) {
  return options(s).filter(a => !a.blocked).map(action => ({
    action, state: advance(s, action)
  }));
}

function advance(s, a) {
  const next = {
    ...s, at: a.to, minute: s.minute + a.minutes, cash: s.cash - a.cost,
    spent: s.spent + a.cost, energy: s.energy + a.energy
  };
  if (a.kind === 'walk') {
    next.walked += a.minutes;
    next.wet += a.wet;
    if (a.bridge) next.bridge = a.bridge;
  }
  if (a.kind === 'wait') next.waited += a.minutes;
  if (a.ride) {
    next.waited += a.wait;
    next.rides++;
    next.ticket = a.line ? { line: a.line, until: next.minute + 30 } : null;
    if (a.discount) next.transfers++;
    if (a.kind === 'train') next.train = true;
  }
  if (a.kind === 'alarm' || a.kind === 'bath') next.bathed = true;
  if (a.kind === 'umbrella') next.umbrella = true;
  if (a.kind === 'eat') next.snack = false;
  if (a.kind === 'take') next.carry = a.item;
  if (a.kind === 'give') {
    next.done = [...s.done, a.item];
    next.carry = null;
    const gift = neighbors[a.item].gift;
    if (gift === 'snack') next.snack = true;
    if (gift === 'umbrella') next.umbrella = true;
  }
  if (a.loses || a.kind === 'return') {
    next.missed = [...s.missed, s.carry];
    next.carry = null;
  }
  return next;
}
