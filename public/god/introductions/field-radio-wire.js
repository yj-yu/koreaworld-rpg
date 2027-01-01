import { radioToken } from '../../online/block-room.js';
import { narrowContact, nextContact } from './field-contact.js';

// Rank the choices, not the clue numbers. The low digit is the first
// call, 0 ends the transcript. Each reader has at most seven clues,
// and a sent clue can never narrow the pool again. The radix product
// is at most 8! * 8!, below 2^31 even if a reader gets skipped.
function trace(film, ids, number) {
  let pool = narrowContact(film,[]), preferred = 0;
  let factor = 1, value = 0;
  const moves = [], authors = [];
  while (ids ? moves.length < ids.length : number > 0) {
    const turn = nextContact(film,pool,preferred);
    if (!turn) return null;
    const base = turn.options.length + 1;
    const digit = ids ? turn.options.findIndex(m => m.id === ids[moves.length]) + 1 : number % base;
    if (!digit) return null;
    const move = turn.options[digit-1];
    value += factor * digit;
    factor *= base;
    number = Math.floor(number / base);
    moves.push(move.id);
    authors.push(turn.side);
    pool = move.left;
    preferred = 1-turn.side;
  }
  return { ids:moves, authors, value, unique:pool.length === 1 };
}

export const encodeCalls = (film, ids) => Array.isArray(ids) ? trace(film,ids,0)?.value ?? null : null;
export const decodeCalls = (film, n) => valid(n,2**31) ? trace(film,null,n) : null;
const valid = (x,limit) => Number.isInteger(x) && x >= 0 && x < limit;

// 11 room + 8 roll + 10 edition check + 16 partner + 31 calls + 1 answer.
// The role uses the leading character. Only the public trace is shared.
export function radioPacket({ side,room,index,stamp,target,calls,done }) {
  if (!valid(side,2) || !valid(room,2048) || !valid(index,225) || !valid(stamp,1024) ||
      !valid(target,65536) || !valid(calls,2**31) || typeof done !== 'boolean' ||
      (!target && (side || done)) || (done && !calls)) return null;
  let n = BigInt(room * 256 + index);
  n = ((n * 1024n + BigInt(stamp))*65536n + BigInt(target))*2147483648n + BigInt(calls);
  return 'fg'[side] + (n * 2n + BigInt(done)).toString(36).padStart(15,'0');
}

export function readRadio(token) {
  if (typeof token !== 'string' || !radioToken.test(token)) return null;
  let n = 0n;
  for (const c of token.slice(1)) n = n * 36n + BigInt(parseInt(c,36));
  function pop(bits) {
    const field = Number(n % (1n << bits));
    n >>= bits;
    return field;
  }
  const done = !!pop(1n), calls = pop(31n), target = pop(16n), stamp = pop(10n), index = pop(8n);
  const frame = { side:Number(token[0] === 'g'),room:Number(n),index,stamp,target,calls,done };
  return radioPacket(frame) === token ? frame : null;
}

export function radioOffers(link) {
  if (!link || link.token) return [];
  const list = [];
  for (const row of link.read()) {
    const frame = readRadio(row.token);
    if (row.id !== link.id && frame && !frame.target) list.push({ id:row.id, token:row.token, frame });
  }
  return list;
}
