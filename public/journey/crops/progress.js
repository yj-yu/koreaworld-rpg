import { countAt } from './trail.js';

const runs = new WeakMap();
const owners = game => (typeof game.npc === 'function' ? game.npc() : game.npc)?.life?.n?.uuid;

// Keep only the current, short collection for this player and game session.
// The full register, page DOM and map callbacks leave with the dialog.
export function session(game) {
  const state = game.st;
  const player = owners(game);
  let record = runs.get(state);
  if (!record || record.player !== player) {
    record = { player, crop:null, visits:[] };
    runs.set(state,record);
  }
  return record;
}

export function start(record, crop, preferred) {
  record.crop = crop;
  record.preferred = preferred;
  record.visits = [];
}

export const reach = 35;
export function eligible(st, row) {
  return st.mode === 'walk' && !st.metro && !st.home?.active &&
    Math.hypot(st.pos.x-row[2], st.pos.z-row[3]) <= reach;
}

export function collect(st, record, row, labels, crop, total) {
  const goal = Math.min(3, total);
  if (!eligible(st, row) || !countAt(row, crop) || record.crop !== labels[crop] ||
      record.visits.includes(row[0]) || record.visits.length >= goal) return false;
  record.visits.push(row[0]);
  return true;
}
