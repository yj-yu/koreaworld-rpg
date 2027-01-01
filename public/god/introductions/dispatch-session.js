import { cases } from './dispatch-jobs.js';
import { alternatives, boardCoach, delivered, follow, reroute, review, start } from './dispatch-route.js';

// Retain commands and proofs, not the schedule arrays, across activity changes.
export const emptyLog = () => ({ current: 0, cases: new Map() });
const branch = () => ({ ids: [], index: 0 });
const proof = s => s.legs.map(leg => leg.id);

export function dispatchSession(db, log) {
  function open(index) {
    if (!Number.isInteger(index) || !cases[index]) return false;
    log.current = index;
    if (!log.cases.has(index)) {
      log.cases.set(index, { primary: branch(), drill: null, wins: new Map() });
    }
    return true;
  }
  open(log.current);
  const slot = () => log.cases.get(log.current);
  const job = () => cases[log.current];
  function active() {
    const { drill, primary } = slot();
    return drill?.moves || primary;
  }
  function origin() {
    const { drill, primary } = slot();
    if (!drill) return start(job());
    const completed = follow(db, job(), primary.ids.slice(0, primary.index));
    if (!completed) return null;
    return reroute(db, job(), completed, drill.at)?.stranded ?? null;
  }
  function state() {
    const path = active(), from = origin();
    return from && follow(db, job(), path.ids.slice(0, path.index), from);
  }
  function record(s) {
    if (!delivered(job(), s)) return;
    const { drill, primary, wins } = slot();
    if (drill) {
      wins.set('rescue', { ids: primary.ids.slice(0, primary.index), at: drill.at, backup: proof(s).slice(drill.at) });
      return;
    }
    const options = alternatives(db, job());
    wins.set('finish', { ids: proof(s) });
    if (review(db, job(), proof(s)).covered === s.legs.length) wins.set('safe', { ids: proof(s) });
    if (s.ready === options[0].ready) wins.set('early', { ids: proof(s) });
    if (s.spent === options.at(-1).spent) wins.set('thrifty', { ids: proof(s) });
  }
  function take(id) {
    const before = state();
    if (!before) return false;
    const next = boardCoach(db, job(), before, id);
    if (!next) return false;
    const path = active();
    path.ids.splice(path.index, Infinity, id);
    path.index++;
    record(next);
    return true;
  }
  function seek(index) {
    const path = active();
    if (!Number.isInteger(index) || index < 0 || index > path.ids.length) return false;
    path.index = index;
    return true;
  }
  function drill(index) {
    const s = state();
    if (slot().drill || !s || !delivered(job(), s)) return false;
    const test = reroute(db, job(), s, index);
    if (!test?.choices.length) return false;
    slot().drill = { at: index, moves: branch() };
    return true;
  }
  function snapshot() {
    const s = state();
    if (!s) return null;
    const path = active();
    const current = slot();
    return {
      index: log.current, job: job(), s, undo: path.index > 0, redo: path.index < path.ids.length,
      missed: current.drill?.at ?? null, wins: [...current.wins.keys()],
      result: delivered(job(), s) ? review(db, job(), proof(s)) : null,
    };
  }
  function resumeProof(key) {
    const evidence = slot().wins.get(key);
    if (!evidence) return false;
    const original = follow(db, job(), evidence.ids);
    if (!original || !delivered(job(), original)) return false;
    let drill = null;
    if (key === 'rescue') {
      const miss = reroute(db, job(), original, evidence.at);
      if (!miss) return false;
      const rescued = follow(db, job(), evidence.backup, miss.stranded);
      if (!rescued || !delivered(job(), rescued)) return false;
      drill = { at: evidence.at, moves: { ids: evidence.backup.slice(), index: evidence.backup.length } };
    }
    slot().primary = { ids: evidence.ids.slice(), index: evidence.ids.length };
    slot().drill = drill;
    return true;
  }
  return {
    open, take, drill, snapshot, resumeProof,
    undo: () => seek(active().index - 1), redo: () => seek(active().index + 1),
    restart: () => seek(0), leaveDrill: () => { slot().drill = null; },
    awards: i => [...(log.cases.get(i)?.wins.keys() || [])],
    completed: i => !!log.cases.get(i)?.wins.has('finish'),
  };
}
