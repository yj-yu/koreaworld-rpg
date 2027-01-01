import { day, choices, travel, limit } from './south-road.js';

export const preferences = ['time', 'work', 'money', 'friends'];
export function tally(s) {
  return { work: s.log.filter(a => a.kind === 'work').length, money: s.money,
    friends: s.met.length, time: s.time };
}
export function rankTrips(a, b, priority) {
  if (priority === 'money') return b.money - a.money || a.time - b.time;
  if (priority === 'work') return a.work - b.work || a.time - b.time;
  if (priority === 'friends') return b.friends - a.friends || a.time - b.time;
  return a.time - b.time;
}

// Time-ordered buckets avoid sorting the entire frontier at every stop.
// Within one day, earlier travellers can catch every later service.
// Keep shift caps and bonuses separate, even when two balances coincide.
export function* guide(initial, via = null, settings = {}) {
  if (!initial || initial.end) return null;
  const { priority = 'time', deadline = limit, avoid = [] } = settings;
  const friends = priority === 'friends';
  const lessWork = priority === 'work';
  let winner = null;
  const front = new Map();
  const pending = [];
  let expanded = 0;
  function push(s, visited, work) {
    if (s.end || s.time > deadline) return;
    const hit = visited || via == null || s.at === via;
    // Each town occurs once on a southbound journey. To count new
    // introductions we must know whether we already worked here today
    // or on a previous day. No other past town can be revisited.
    const key = [s.at, Math.floor(s.time / day), s.shifts, s.streak, hit, friends && s.met.includes(s.at)].join('/');
    const merit = friends ? s.met.length : lessWork ? -work : 0;
    const set = front.get(key) || [];
    if (set.some(x => x.time <= s.time && x.money >= s.money && x.stamina >= s.stamina && x.merit >= merit)) return;
    for (const x of set) {
      if (x.time >= s.time && x.money <= s.money && x.stamina <= s.stamina && x.merit <= merit) x.skip = true;
    }
    const item = { time: s.time, money: s.money, stamina: s.stamina, s, hit, work, merit };
    front.set(key, [...set.filter(x => !x.skip), item]);
    (pending[s.time] ||= []).push(item);
  }
  push(initial, initial.log.some(x => x.from === via), tally(initial).work);
  for (let i = initial.time; i < pending.length; i++) {
    for (const item of pending[i] || []) {
      if (item.skip) continue;
      const { s, hit } = item;
      if (s.at === 'cape') {
        if (!hit) continue;
        if (priority === 'time') return s;
        if (!winner || rankTrips(tally(s), tally(winner), priority) < 0) winner = s;
        continue;
      }
      if (lessWork && winner && item.work >= tally(winner).work) continue;
      if (++expanded % 128 === 0) yield expanded;
      for (const a of choices(s)) {
        if (a.reason || a.time > deadline || avoid.includes(a.kind) || avoid.includes(a.id)) continue;
        push(travel(s, a.id), hit, item.work + Number(a.kind === 'work'));
      }
    }
    pending[i] = null;
  }
  return winner;
}

export async function directions(initial, via, signal, pause = () => new Promise(r => setTimeout(r, 0)), settings) {
  const solver = guide(initial, via, settings);
  while (!signal.aborted) {
    const item = solver.next();
    if (item.done) return item.value;
    await pause();
  }
  return null;
}
