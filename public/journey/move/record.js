import { readShift } from './ladder.js';
import { packingPlan, cuts } from './packing-plan.js';
import { roomPlan, floorState, met } from './room.js';
import { ready, replayTruck, unpackOrder } from './truck.js';

export const levelIds = ['radio', 'bakery', 'garden', 'cinema', 'stars', 'sewing', 'bike', 'press'];
const record = v => v && typeof v === 'object' && !Array.isArray(v);
const plain = (obj, wanted) => record(obj) &&
  Object.keys(obj).every(k => wanted.includes(k)) && wanted.every(k => Object.hasOwn(obj, k));
const copy = rows => rows.map(row => row.slice());

export function begin() {
  return { load: [], delivery: null, meal: null };
}

// Truck moves are [id, column, quarterTurn]. The order of delivery entries
// records when each item came off the truck. Its position can change later.
export function inspect(level, data) {
  if (!Number.isInteger(level) || level < 0 || level >= cuts.length) return null;
  const challenge = record(data) && Object.hasOwn(data, 'lift');
  const fields = ['load', 'delivery', 'meal'];
  if (challenge) fields.push('lift');
  if (!plain(data, fields)) return null;
  const { load, delivery, meal } = data;
  if (!Array.isArray(load) || load.length > 10) return null;
  if (delivery !== null && (!Array.isArray(delivery) || delivery.length > 10)) return null;
  if (meal !== null && (!Number.isInteger(meal) || meal < 0 || meal >= 10)) return null;
  const plan = packingPlan(level);
  const shift = challenge ? readShift(level, plan, data.lift) : null;
  if (challenge && (!shift || (!shift.done && (load.length || delivery !== null)))) return null;
  const extras = challenge ? { lift: data.lift.slice() } : {};
  const truck = replayTruck(plan, load);
  if (!truck) return null;
  const room = roomPlan(level);
  if (delivery === null) {
    if (meal !== null) return null;
    const stage = challenge && !shift.done ? 'lifting' : 'loading';
    return { plan, truck, room, shift, stage, stars: 0, data: { ...begin(), ...extras, load: copy(load) } };
  }
  if (ready(plan, truck)) return null;
  const floor = floorState(room, delivery);
  if (floor.error) return null;
  const removed = unpackOrder(truck, delivery.map(row => row[0]));
  if (!removed || (meal !== null && removed.size !== 10)) return null;
  const wishes = room.wishes.map(w => met(w, floor));
  const stage = meal !== null ? 'settled' : 'unloading';
  const stars = meal === null ? 0 : 1 + Number(wishes.filter(Boolean).length >= 3) + Number(wishes.every(Boolean));
  return {
    plan, truck, room, shift, stage, floor, removed, wishes, stars,
    data: { ...extras, load: copy(load), delivery: copy(delivery), meal },
  };
}

// Keep the best completed home separate from a new attempt. No personal
// details, stamps or currency are derived from the imported snapshot.
export function readMoves(raw) {
  if (!record(raw) || Object.keys(raw).length > levelIds.length) return null;
  const out = {};
  for (const [id, entry] of Object.entries(raw)) {
    const level = levelIds.indexOf(id);
    if (level < 0 || !plain(entry, ['home', 'current'])) return null;
    const home = entry.home === null ? null : inspect(level, entry.home);
    const current = entry.current === null ? null : inspect(level, entry.current);
    if (entry.home !== null && home?.stage !== 'settled') return null;
    if (entry.current !== null && (!current || current.stage === 'settled')) return null;
    if (!home && !current) return null;
    out[id] = { home: home?.data ?? null, current: current?.data ?? null };
  }
  return out;
}

function work(data) {
  if (!data) return -1;
  // Count boxes, never idle turns. Any loaded truck has passed the street.
  const steps = data.load.length + (data.delivery ? 1 + data.delivery.length : 0);
  const arrived = data.lift?.reduce((mask, action) => action > 0 ? mask | action : mask, 0);
  const staged = arrived ? arrived.toString(2).replaceAll('0', '').length : 0;
  return steps * 11 + staged;
}

export function homeRank(home) {
  if (!home) return 0;
  // The household wishes come first. With equal stars, keep a completed
  // ladder challenge, then the shortest shift.
  return home.stars * 100 + (home.shift ? 50 - home.shift.pos.tick : 0);
}

export function mergeMoves(a, b) {
  const merged = {};
  for (const [level, id] of levelIds.entries()) {
    const x = a[id], y = b[id];
    if (!x && !y) continue;
    const rating = e => e?.home ? homeRank(inspect(level, e.home)) : 0;
    const home = rating(x) >= rating(y) ? x?.home : y?.home;
    const current = work(x?.current) >= work(y?.current) ? x?.current : y?.current;
    // Keep independently valid snapshots, never splice two different stacks.
    merged[id] = { home: home ?? null, current: current ?? null };
  }
  return readMoves(merged);
}
