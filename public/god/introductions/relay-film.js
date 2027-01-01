import { relays } from './relay-stages.js';
import { replayRelay } from './relay.js';

// One digit per team's command in fixed block order. The check digits
// catch transcription mistakes. Only the simulator can verify a win.
function ticket(index, rows) {
  const digits = String(index).padStart(2, '0') + rows.flat().join('');
  let remainder = 0;
  for (const digit of digits) remainder = (remainder * 10 + Number(digit)) % 97;
  return 'RUN1-' + digits + '-' + String(remainder).padStart(2, '0');
}

export function recordRelay(index, rows) {
  if (!Number.isInteger(index) || index < 0 || !relays[index]) return null;
  const replay = replayRelay(relays[index], rows);
  return replay?.status === 'done' ? ticket(index, rows) : null;
}

export function readRelay(text) {
  if (typeof text !== 'string' || text.length > 64) return null;
  const code = text.trim().toUpperCase();
  const parts = /^RUN1-(\d{2})([0-8]{2,32})-\d{2}$/.exec(code);
  if (!parts) return null;
  const index = Number(parts[1]);
  const stage = relays[index];
  if (!stage || parts[2].length % stage.starts.length) return null;
  const rows = [];
  for (let i = 0; i < parts[2].length; i += stage.starts.length) {
    rows.push(Array.from(parts[2].slice(i, i + stage.starts.length), Number));
  }
  if (ticket(index, rows) !== code || recordRelay(index, rows) !== code) return null;
  return { code, index, rows };
}

// A parcel has exactly one location, even halfway across a walking
// block. Delivery milestones refer to the boundary after arrival.
export function trackParcel(stage, replay, parcel) {
  const order = stage.cargo[parcel];
  const visits = [];
  const waits = [];
  let available = order.ready ?? 0;
  let depart = null;
  for (const { before, moves, after } of replay.log) {
    const block = moves.findIndex(m => m.load === parcel);
    if (block < 0) continue;
    const move = moves[block];
    if (move.kind !== 'arrive') {
      depart = before.round;
      if (depart > available) {
        waits.push({ at: move.from, start: available, end: depart, block });
      }
    }
    if (move.kind !== 'walk') {
      visits.push({ block, from: move.from, to: move.to, depart, arrival: after.round,
        ride: move.kind === 'ride', wait: depart - available });
      available = after.round;
      depart = null;
    }
  }
  const state = replay.state;
  if (state.delivered[parcel] === null && depart === null && available < state.round) {
    const at = state.cargo[parcel];
    waits.push({ at, start: available, end: state.round, block: order.to > at ? at : at - 1 });
  }
  return { visits, waits, walkingSince: depart, delivered: state.delivered[parcel],
    idle: waits.reduce((n, w) => n + w.end - w.start, 0) };
}

function clip(stage, rows) {
  const replay = replayRelay(stage, rows);
  if (!replay) return null;
  const tracks = stage.cargo.map((_, i) => trackParcel(stage, replay, i));
  function frame(t) {
    const next = replay.log[t];
    const state = next?.before ?? replay.state;
    return { state, preview: next ? { moves: next.moves, next: next.after } : null,
      held: t > state.round, status: next ? 'open' : replay.status };
  }
  return { tracks, frame, length: replay.state.round, status: replay.status };
}

export function reviewRelay(index, local, other = null) {
  if (!Number.isInteger(index) || !relays[index]) return null;
  const stage = relays[index];
  const own = clip(stage, local);
  const rival = other === null ? null : clip(stage, other);
  if (!own || (other !== null && rival?.status !== 'done')) return null;
  const length = Math.max(own.length, rival?.length ?? 0);
  const changes = [];
  if (rival) {
    for (let t = 0; t < length; t++) {
      const blocks = stage.starts.map((_, i) => i).filter(i => local[t]?.[i] !== other[t]?.[i]);
      if (blocks.length) changes.push({ t, blocks });
    }
  }
  const parcels = own.tracks.map((track, i) => {
    const ahead = rival?.tracks[i];
    const delay = ahead && track.delivered !== null ? track.delivered - ahead.delivered : null;
    const checkpoints = track.visits.map((visit, j) => {
      const ref = ahead?.visits[j];
      return { visit, ref, delta: ref ? visit.arrival - ref.arrival : null };
    });
    const later = checkpoints.find(c => c.delta > 0);
    return { track, ahead, delay, checkpoints, later };
  });
  function at(t) {
    if (!Number.isInteger(t) || t < 0 || t > length) return null;
    return { own: own.frame(t), rival: rival?.frame(t), t };
  }
  return { length, own, rival, parcels, changes, at };
}

// Explain each observed idle round using the team on the next block.
// This is a description of the recorded move, not a claim that another
// choice would have been feasible for every other parcel.
export function idleReason(frame, wait) {
  const team = frame.state.teams[wait.block];
  const move = frame.preview?.moves[wait.block];
  if (!move) return null;
  if (team.walking !== null) return 'walking';
  if (team.at !== wait.at) return 'away';
  if (move.load >= 0) return 'carrying';
  if (move.kind !== 'wait') return 'empty';
  return 'waiting';
}
