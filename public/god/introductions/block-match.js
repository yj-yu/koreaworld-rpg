import { blockToken } from '../../online/block-room.js';
import { fresh, outcome, advance, orderIndex, accuse, chances, marks, beat, duration } from './block-game.js';

// One fixed-length Together token. No names, chat, player positions or
// private save data. Re-send the whole committed history on every tick.
// Host capacity: 1024 seeds * 331 clock values * 65536 masks * 3^27 < 36^15.
function pack(prefix, data) {
  return prefix + data.toString(36).padStart(15, '0');
}

export function broadcast(frame) {
  let data = BigInt(frame.seed * 331 + frame.time + 30) * 65536n + BigInt(frame.mask);
  for (const move of frame.orders) data = data * 3n + BigInt(move);
  return pack('h', data);
}

// Together IDs can be strings or numbers. The short tag only distinguishes
// simultaneous hosts, it is never treated as authentication.
function tag(id) {
  let n = 0;
  for (const c of String(id)) n = (n * 31 + c.codePointAt(0)) >>> 0;
  return n;
}

export function sendOrder(host, seed, slot, index, action) {
  return pack('j', (((BigInt(tag(host)) * 1024n + BigInt(seed)) * 3n + BigInt(slot)) * 28n +
    BigInt(index + 1)) * 3n + BigInt(action));
}

export function unpack(token) {
  if (typeof token !== 'string' || !blockToken.test(token)) return null;
  let data = 0n;
  for (const c of token.slice(1)) data = data * 36n + BigInt(parseInt(c, 36));
  function pop(radix) {
    const v = Number(data % radix);
    data /= radix;
    return v;
  }
  if (token[0] === 'j') {
    const action = pop(3n), index = pop(28n) - 1, slot = pop(3n), seed = pop(1024n);
    if (data > 4294967295n || (index >= 0 && index % 3 !== slot)) return null;
    return { host: Number(data), seed, slot, index, action };
  }
  const orders = Array.from({ length: 27 }, () => pop(3n)).reverse();
  const mask = pop(65536n), time = pop(331n) - 30;
  if (data > 1023n || marks(mask).length > chances || (time < 0 && mask)) return null;
  if (orders.slice(Math.max(0, Math.floor(time / beat)) * 3).some(Boolean)) return null;
  return { seed: Number(data), mask, time, orders };
}

export function tables(link) {
  if (!link) return [];
  return link.read().flatMap(({ id, token }) => {
    if (id === link.id) return [];
    const frame = unpack(token);
    return frame?.orders && !outcome(frame).over ? [{ id, frame }] : [];
  });
}

function contenders(link, host, seed) {
  const seats = new Map();
  const rows = link.read().filter(r => r.id !== link.id);
  if (link.id !== host) rows.push({ id: link.id, token: link.token });
  for (const { id, token } of rows) {
    const move = unpack(token);
    if (id === host || move?.host !== tag(host) || move.seed !== seed) continue;
    const other = seats.get(move.slot);
    if (!other || String(id) < String(other.id)) seats.set(move.slot, { id, ...move });
  }
  return seats;
}

export function openSeats(link, table) {
  const used = contenders(link, table.id, table.frame.seed);
  return [0, 1, 2].filter(i => !used.has(i));
}

function follows(frame, next) {
  if (next?.seed !== frame.seed || !next.orders || next.time < frame.time ||
      (frame.mask & next.mask) !== frame.mask) return false;
  const n = Math.max(0, Math.floor(frame.time / beat)) * 3;
  return frame.orders.slice(0, n).every((v, i) => next.orders[i] === v);
}

export function match({ link = null, table = null, seed = 0, slot = -1, now = 0 }) {
  if (!Number.isInteger(seed) || seed < 0 || seed > 1023) return null;
  if (table && (!link || !openSeats(link, table).includes(slot))) return null;
  if (!table && slot !== -1) return null;
  const host = table ? table.id : link?.id;
  let frame = table ? { ...table.frame, orders: table.frame.orders.slice() } : fresh(seed);
  const delay = link ? 30 : 0;
  let start = now + delay * 1000;
  let lastAt = now, closed = false, pending = -1, lastToken = '';
  let count = 0, status = 'ready';
  const local = new Map();
  function publish() {
    if (!link || closed) return;
    lastToken = table ? sendOrder(host, frame.seed, slot, pending, local.get(slot)?.action ?? 0) : broadcast(frame);
    link.token = lastToken;
  }
  function tick(at) {
    if (closed || !Number.isFinite(at)) return;
    if (table) {
      const next = unpack(link.read().find(e => e.id === host)?.token);
      if (follows(frame, next)) {
        if (next.time > frame.time || next.mask !== frame.mask) lastAt = at;
        frame = next;
      }
      const seats = contenders(link, host, frame.seed);
      status = seats.get(slot)?.id !== link.id ? 'taken' : at - lastAt > 6000 && !outcome(frame).over ? 'stale' : 'ready';
      count = seats.size;
    } else {
      const seats = link ? contenders(link, host, frame.seed) : local;
      count = seats.size;
      advance(frame, Math.floor((at - start) / 1000), seats);
    }
    publish();
  }
  publish();
  tick(now);
  return {
    get frame() { return frame; },
    get status() { return status; },
    get seats() { return count; },
    get slot() { return slot; },
    get online() { return !!link; },
    get intent() { return pending >= 0 && pending === orderIndex(frame.time, slot) ? local.get(slot)?.action : null; },
    tick,
    choose(action) {
      const index = orderIndex(frame.time, slot);
      if (closed || status !== 'ready' || index < 0 || outcome(frame).over || ![0, 1, 2].includes(action)) return false;
      local.set(slot, { action, index });
      pending = index;
      publish();
      return true;
    },
    point(id) {
      if (closed || table || !accuse(frame, id)) return false;
      publish();
      return true;
    },
    skip(seconds) {
      if (link || closed || !Number.isInteger(seconds) || seconds < 1 || seconds > duration) return false;
      // Only solo practice can advance without the wall clock.
      start -= seconds * 1000;
      advance(frame, frame.time + seconds, local);
      return true;
    },
    close() {
      if (link && link.token === lastToken) link.token = '';
      closed = true;
    },
  };
}
