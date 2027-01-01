import { STYLES } from '../../npc/walk-style.js';

export const duration = 300;
export const beat = 30;
export const people = 16;
export const chances = 5;
export const shops = [0, 3, 12, 15];
export const coordinates = [55, 177, 309, 431];
export const storeNames = [['빵집', 'Bakery'], ['꽃집', 'Florist'], ['서점', 'Books'], ['찻집', 'Tea']];
const valid = i => Number.isInteger(i) && i >= 0 && i < people;
const col = n => n % 4;
const row = n => Math.floor(n / 4);
export const point = n => [coordinates[col(n)], coordinates[row(n)]];
export const marks = mask => Array.from({ length: people }, (_, i) => i).filter(i => mask & (1 << i));

// All decisions made in whole seconds and integer graph coordinates.
// Drawing between ticks never consumes random values.
function pick(seed, id, tick) {
  let v = Math.imul(seed + 13, 17389) ^ Math.imul(id + 1, 11777) ^ Math.imul(tick + 41, 109927);
  v = Math.imul(v ^ (v >>> 16), 0x45d9f3b);
  return (v ^ (v >>> 16)) >>> 0;
}

export function hidden(seed) {
  const deck = Array.from({ length: people }, (_, i) => i);
  for (let i = 0; i < 3; i++) {
    const j = i + pick(seed, i, -3) % (people - i);
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck.slice(0, 3);
}

export function signal(time) {
  const phase = time % 24;
  if (phase < 10) return 'east';
  if (phase >= 12 && phase < 22) return 'south';
  return 'stop';
}

export function neighbours(n) {
  return [col(n) < 3 && n + 1, row(n) < 3 && n + 4, col(n) > 0 && n - 1, row(n) > 0 && n - 4]
    .filter(Number.isInteger);
}

export function greenAt(from, to, at) {
  const crossing = (a, b) => Math.min(a, b) === 1 && Math.max(a, b) === 2;
  const axis = crossing(col(from), col(to)) ? 'east' : crossing(row(from), row(to)) ? 'south' : null;
  if (!axis) return at;
  let t = at;
  while (signal(t) !== axis || signal(t + 3) !== axis) t++;
  return t;
}

function spawn(seed, id) {
  const style = pick(seed, id, -1) % STYLES.length;
  const start = (id * 7 + seed) % people;
  return { id, style, from: start, to: start, start: 0, end: 0, leave: 0, stops: 0, trail: [start] };
}

function distance(a, b) {
  return Math.abs(col(a) - col(b)) + Math.abs(row(a) - row(b));
}

// Decide at the next corner. Shop, stroll or hurry to the next errand.
// Switching objectives never teleports a walker or cuts through a shop.
function step(seed, p, slot, orders) {
  const at = p.leave, turn = Math.floor(at / beat);
  const r = pick(seed, p.id, p.trail.length);
  const from = p.to;
  const paths = neighbours(from);
  const unseen = shops.filter(n => !(p.stops & (1 << shops.indexOf(n))));
  const target = unseen.length ? unseen[(seed + p.id) % unseen.length] : shops[r % 4];
  const action = slot < 0 || turn === 0 ? (r % 10 < 6 ? 0 : 1) : orders[(turn - 1) * 3 + slot];
  let choices = paths.filter(n => n !== p.from);
  if (action === 1) choices = paths.filter(n => distance(n, target) < distance(from, target));
  if (action === 2) choices = paths.filter(n => n === p.from);
  if (!choices.length) choices = paths;
  const to = choices[(r >>> 9) % choices.length];
  const shop = shops.indexOf(from);
  // Hiders collect a parcel at each new shop. The extra two seconds
  // are a visible clue. Ordinary pedestrians also browse the windows.
  const pickup = slot >= 0 && shop >= 0 && !(p.stops & (1 << shop));
  const pause = action === 2 ? 6 : shop >= 0 ? (pickup ? 5 : 3) : r % 3;
  if (shop >= 0 && pause >= 3) p.stops |= 1 << shop;
  const start = greenAt(from, to, at + pause);
  const speed = STYLES[p.style][7];
  const end = start + Math.round((action === 1 ? 7 : 9) / speed);
  Object.assign(p, { from, to, start, end, leave: end, pauseEnd: at + pause });
  p.trail.push(to);
}

export function crowd(frame, now = frame.time) {
  const time = Math.max(0, Math.min(duration - .001, frame.time + .999, now));
  const ids = hidden(frame.seed);
  return Array.from({ length: people }, (_, id) => {
    const p = spawn(frame.seed, id);
    const slot = ids.indexOf(id);
    while (p.leave <= time) step(frame.seed, p, slot, frame.orders);
    const [a, b] = point(p.from), [x, y] = point(p.to);
    const t = Math.max(0, (time - p.start) / (p.end - p.start));
    const state = time >= p.start ? 'walk' : time >= p.pauseEnd ? 'wait' : shops.includes(p.from) ? 'shop' : 'look';
    return { ...p, x: a + t * (x - a), y: b + t * (y - b), state };
  });
}

export function errands(p) {
  return shops.filter((_, i) => p.stops & (1 << i)).length;
}

export function outcome(frame) {
  const ids = hidden(frame.seed);
  const accused = marks(frame.mask);
  const caught = ids.filter(i => accused.includes(i));
  const over = frame.time >= duration || caught.length === 3 || accused.length === chances;
  return { caught, accused, over, won: caught.length === 3 };
}

export function accuse(frame, id) {
  if (!valid(id) || frame.time < 0 || outcome(frame).over || frame.mask & (1 << id)) return false;
  frame.mask |= 1 << id;
  return true;
}

export function fresh(seed) {
  return { seed, mask: 0, time: -30, orders: Array(27).fill(0) };
}

export function orderIndex(time, slot) {
  if (!Number.isInteger(slot) || slot < 0 || slot > 2 || time < 0 || time >= duration - beat) return -1;
  return Math.floor(time / beat) * 3 + slot;
}

export function advance(frame, time, choices) {
  if (!Number.isInteger(time) || time <= frame.time || outcome(frame).over) return;
  const end = Math.min(duration, time);
  for (let t = beat; t < duration && t <= end; t += beat) {
    if (t <= frame.time) continue;
    for (let slot = 0; slot < 3; slot++) {
      const i = orderIndex(t - 1, slot);
      const move = choices.get(slot);
      frame.orders[i] = move?.index === i && [0, 1, 2].includes(move.action) ?
        move.action : (pick(frame.seed, slot, t) % 7 < 4 ? 1 : 0);
    }
  }
  frame.time = end;
}
