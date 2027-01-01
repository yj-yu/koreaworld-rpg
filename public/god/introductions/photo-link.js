import { filmToken } from '../../online/block-room.js';
import { fingerprint } from './city-chain.js';
import { splitCase, developPair } from './photo-split.js';
import { filmSettings, filmSave, filmRestore, decodePicks } from './photo-save.js';
export { filmSettings } from './photo-save.js';
import { drift } from './photo-clock.js';

// One optional Together look slot. An advertised clue cannot be withdrawn.
// The entire set is repeated, so lost packets need no acknowledgement log.
// 10 bits room, 8 case, 10 rules, 16 seat, 31 cards, 1 solved, 1 resume = 77 bits.
const limit = 2 ** 31;
const seat = id => 1 + fingerprint(String(id)) % 65535;
const stamp = film => fingerprint(film.key) % 1024;
const valid = (n, size) => Number.isInteger(n) && n >= 0 && n < size;

export function filmPacket({ side, room, index, version, target, mask, signed, resume = false }) {
  if (!valid(side, 2) || !valid(room, 1024) || !valid(index, 225) || !valid(version, 1024) ||
      !valid(target, 65536) || !valid(mask, limit) || typeof signed !== 'boolean' ||
      typeof resume !== 'boolean' || (resume && (signed || (side ? !target : !!target))) ||
      (!target && (side || (mask && !resume) || signed)) || (signed && !mask)) return null;
  let data = BigInt((room + (resume ? 1024 : 0)) * 256 + index);
  data = (data * 1024n + BigInt(version)) * 65536n + BigInt(target);
  data = (data * BigInt(limit) + BigInt(mask)) * 2n + BigInt(signed);
  return 'uy'[side] + data.toString(36).padStart(15, '0');
}

export function filmFrame(token) {
  if (typeof token !== 'string' || !filmToken.test(token)) return null;
  let data = 0n;
  for (const c of token.slice(1)) data = data * 36n + BigInt(parseInt(c, 36));
  function pop(base) {
    const value = Number(data % base);
    data /= base;
    return value;
  }
  const signed = !!pop(2n), mask = pop(BigInt(limit)), target = pop(65536n);
  const version = pop(1024n), index = pop(256n);
  if (data >= 2048n) return null;
  const result = { side: Number(token[0] === 'y'), room: Number(data % 1024n), index, version, target, mask, signed };
  if (data >= 1024n) result.resume = true;
  return filmPacket(result) === token ? result : null;
}

export function filmTables(link) {
  if (!link || link.token) return [];
  const list = [];
  for (const { id, token } of link.read()) {
    const frame = filmFrame(token);
    if (id !== link.id && frame?.side === 0 && !frame.target) list.push({ id, frame });
  }
  return list;
}

export function resumeOffer(graph, frame) {
  if (!frame?.resume || frame.side || frame.target || !valid(frame.index, 225)) return null;
  const { area, length, edition } = filmSettings(frame.index);
  const film = splitCase(graph, area, length, edition);
  if (!film || frame.version !== stamp(film)) return null;
  const picks = decodePicks(film, [0, frame.mask]);
  return picks && { film, cards: picks[1], token: filmPacket(frame) };
}

export function liveFilm(graph, link, { room, index, host = null, restore = null, accept = null }) {
  if (!link || link.token || !valid(room, 1024) || !valid(index, 225) || host === link.id) return null;
  const { area, length, edition } = filmSettings(index);
  const film = splitCase(graph, area, length, edition);
  if (!film || film.sides.some(list => list.length > 31)) return null;
  const version = stamp(film);
  const side = Number(host !== null);
  const saved = restore == null ? null : filmRestore(graph, restore);
  if (restore != null && (side || saved?.film.key !== film.key)) return null;
  const masks = saved ? saved.masks.slice() : [0, 0], signed = [false, false];
  let handshake = !!saved;
  let peer = host, connected = false, closed = false, lostSeat = false;
  let sent = '', errors = 0;
  const lists = () => decodePicks(film, masks);
  function emit() {
    if (closed || link.token !== sent) return false;
    sent = filmPacket({ side, room, index, version, target: peer == null ? 0 : seat(peer),
      mask: handshake ? masks[1] : masks[side], signed: signed[side], resume: handshake });
    link.token = sent;
    return true;
  }
  function compatible(f) {
    return f && f.side !== side && f.room === room && f.index === index &&
      f.version === version && f.mask < 2 ** film.sides[f.resume ? 1 : f.side].length;
  }
  if (side && !link.read().some(r => {
    const f = filmFrame(r.token);
    if (r.id !== host || !compatible(f) || f.target) return false;
    if (f.resume) {
      if (accept !== r.token) return false;
      handshake = true;
      masks[1] = f.mask;
    } else if (accept != null) return false;
    return true;
  })) return null;
  function poll() {
    if (closed || link.token !== sent) { closed = true; connected = false; return; }
    const incoming = [];
    for (const { id, token } of link.read()) {
      if (id === link.id || (peer != null && id !== peer)) continue;
      const frame = filmFrame(token);
      if (!compatible(frame)) continue;
      if (frame.target !== seat(link.id)) {
        if (side && frame.target) lostSeat = true;
        continue;
      }
      // Hosts advertise B's prior selections. A joining guest must
      // explicitly echo that offer before receiving A's active packet.
      if (peer == null && (handshake !== !!frame.resume || frame.signed ||
          frame.mask !== (handshake ? masks[1] : 0))) continue;
      if (peer != null && frame.resume && (side || !saved || frame.mask !== saved.masks[1])) continue;
      incoming.push({ id, frame });
    }
    incoming.sort((a,b) => String(a.id).localeCompare(String(b.id)));
    const next = incoming[0];
    connected = !!next;
    if (!next) return;
    peer = next.id;
    handshake = false;
    const { frame } = next;
    masks[frame.side] |= frame.mask;
    if (frame.signed && developPair(film, lists()).unique) signed[frame.side] = true;
    emit();
  }
  function send(id) {
    poll();
    const i = film.sides[side].indexOf(id);
    if (!connected || closed || i < 0 || signed[side] || (masks[side] & (1 << i)) ||
        developPair(film, lists()).unique) return false;
    masks[side] |= 1 << i;
    return emit();
  }
  function confirm(offset) {
    poll();
    if (!connected || closed || !drift.includes(offset) || signed[side] || !developPair(film, lists()).unique) return false;
    const { rows, answer, frame, printed } = film.puzzle;
    if (rows[answer].log[frame].begin + offset !== printed) { errors++; return false; }
    signed[side] = true;
    return emit();
  }
  function view() {
    const picks = lists();
    return { ...developPair(film, picks), side, room, index, connected, closed, lostSeat,
      picks, signed: signed.slice(), errors, solved: signed.every(Boolean) };
  }
  function close() {
    if (link.token === sent) link.token = '';
    closed = true;
    connected = false;
  }
  emit();
  const save = () => filmSave(film, index, lists());
  return { film, view, poll, send, confirm, save, close };
}
