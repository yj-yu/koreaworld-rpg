import { stages } from './fan-stages.js';
import { checkPair, comparePair } from './fan-pair.js';
import { mission } from './fan-invite.js';
import { cues, crowd } from './band-score.js';

export function target(bar, side) {
  return bar * 4 + (bar % 4 === 3 ? 2 : side === 0 ? 1 : 3);
}

// Each listener gets one attempt per cue inside the timing window.
// An extra point rewards equal offsets, even on alternating beats.
export function duet() {
  const taps = [[], []];
  const bars = cues.map(() => [null, null]);
  function press(side, beat) {
    if ((side !== 0 && side !== 1) || !Number.isFinite(beat) || beat < 0 || beat >= 4 * cues.length) return null;
    const tick = Math.round(beat * 1000);
    const bar = Math.floor(tick / 4000);
    if (!bars[bar] || bars[bar][side] || tick <= taps[side].at(-1)) return null;
    const offset = tick - target(bar, side) * 1000;
    if (Math.abs(offset) > 550) return null;
    const hit = { offset, points: Math.abs(offset) <= 220 ? 2 : 1 };
    taps[side].push(tick);
    bars[bar][side] = hit;
    return hit;
  }
  function report(until = cues.length * 4) {
    let bonus = 0, chain = 0, streak = 0;
    const scores = [0, 0], hits = new Map(), details = [];
    for (let i = 0; i < Math.min(cues.length, Math.floor(until / 4)); i++) {
      const [a, b] = bars[i];
      const together = !!(a && b && Math.abs(a.offset - b.offset) <= 140);
      scores[0] += a?.points || 0;
      scores[1] += b?.points || 0;
      bonus += Number(together);
      chain = together ? chain + 1 : 0;
      streak = Math.max(streak, chain);
      if (a && b) hits.set(i, Math.min(a.points, b.points));
      details.push({ a, b, together });
    }
    return { scores, bonus, streak, points: scores[0] + scores[1] + bonus, hits, details };
  }
  return { press, report, get taps() { return taps.map(list => list.slice()); } };
}

function checked(side, list) {
  if (!Array.isArray(list) || list.length > cues.length) return false;
  const round = duet();
  return list.every(t => Number.isInteger(t) && round.press(side, t / 1000));
}

export function pairStage(plan, n) {
  const id = n === 0 ? plan.first : plan.second;
  return { mask: stages[id].mask, practiced: plan.margin >= 15 };
}

export function pairTrip(db, index, plan) {
  const records = [[null, null], [null, null]];
  function record(n, inputs) {
    const row = records[n];
    if (!Number.isInteger(n) || !row || !Array.isArray(inputs) || inputs.length !== 2 ||
        inputs.every(v => v === null)) return false;
    for (const [side, list] of inputs.entries()) {
      if (list !== null && (row[side] || !checked(side, list))) return false;
      if (n === 1 && list !== null && !records[0][side]) return false;
    }
    inputs.forEach((list, side) => { if (list !== null) row[side] = list.slice(); });
    return true;
  }
  function result(n) {
    const round = duet();
    records[n].forEach((list, side) => list?.forEach(t => round.press(side, t / 1000)));
    const stats = round.report();
    const listeners = records[n].every(Boolean) ? crowd(pairStage(plan, n), stats.hits, cues.length * 4).listeners : 0;
    return { ...stats, listeners };
  }
  function combine(other) {
    if (!other || other.index !== index || other.ticket !== ticket) return false;
    const extra = other.records;
    let changed = false;
    for (const [i, row] of records.entries()) for (const [side, list] of row.entries()) {
      const incoming = extra[i][side];
      if (!incoming) continue;
      if (list && JSON.stringify(list) !== JSON.stringify(incoming)) return false;
      if (!list) changed = true;
    }
    if (!changed) return false;
    for (const [i, row] of records.entries()) for (const side of [0, 1]) {
      if (!row[side] && extra[i][side]) row[side] = extra[i][side].slice();
    }
    return true;
  }
  const base = [db.sample, db.hash, index, plan.first, plan.second, plan.links.map(l => l.ids)];
  const ticket = JSON.stringify(base);
  return {
    index, plan, ticket, record, result, combine,
    get records() { return records.map(row => row.map(list => list?.slice() ?? null)); },
    get complete() { return records.every(row => row.every(Boolean)); },
    get total() {
      const a = result(0), b = result(1);
      return { points: a.points + b.points, bonus: a.bonus + b.bonus,
        listeners: a.listeners + b.listeners, streak: Math.max(a.streak, b.streak) };
    },
    get code() { return (typeof index === 'string' ? 'DUO2' : 'DUO1') + JSON.stringify([...base, records]); },
  };
}

export function readDuet(db, map, input) {
  if (typeof input !== 'string' || input.length > 6000) return null;
  const code = input.trim();
  if (!/^DUO[12]\[/.test(code)) return null;
  let data;
  try { data = JSON.parse(code.slice(4)); } catch { return null; }
  if (!Array.isArray(data) || data.length !== 7) return null;
  const [sample, hash, index, first, second, ids, records] = data;
  const job = mission(db, index);
  if (sample !== db.sample || hash !== db.hash || !job ||
      !Array.isArray(records) || records.length !== 2) return null;
  const plan = checkPair(map, job, first, second, ids);
  if (!plan) return null;
  const trip = pairTrip(db, index, plan);
  for (const [i, row] of records.entries()) {
    if (!Array.isArray(row) || row.length !== 2 || (row.some(v => v !== null) && !trip.record(i, row))) return null;
  }
  return trip.code === code ? trip : null;
}

export function compareDuet(a, b) {
  if (!a.complete || !b.complete || a.index !== b.index) return null;
  const x = a.total, y = b.total;
  return y.points - x.points || y.bonus - x.bonus || y.streak - x.streak ||
    y.listeners - x.listeners || comparePair(a.plan, b.plan, 'cost');
}
