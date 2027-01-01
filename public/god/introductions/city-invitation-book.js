import { invitationLoops, bestInvitation, replayInvitations, rankInvitation } from './city-invitations.js';

export function invitationBook(round, saved) {
  if (!round) return null;
  let trail = [];
  let cursor = 0;
  let record = null;
  let benchmark;
  const read = () => replayInvitations(round, trail.slice(0, cursor));

  function remember(path, score) {
    if (score && (!record || rankInvitation(score, record.score) < 0)) {
      record = { path: structuredClone(path), score };
    }
  }
  function move(side, key) {
    const next = [...trail.slice(0, cursor), [side, key]];
    const view = replayInvitations(round, next);
    if (!view) return false;
    trail = next;
    cursor++;
    remember(next, view.score);
    return true;
  }
  function seek(n) {
    if (!Number.isInteger(n) || n < 0 || n > trail.length) return false;
    cursor = n;
    return true;
  }
  function recall() {
    if (!record) return false;
    trail = structuredClone(record.path);
    return seek(trail.length);
  }
  function optimum() {
    if (benchmark === undefined) benchmark = bestInvitation(round, invitationLoops(round))?.score ?? null;
    return benchmark && { ...benchmark };
  }
  function hint(preferred) {
    if (![0, 1].includes(preferred) || read().score) return null;
    const loops = invitationLoops(round);
    for (let keep = cursor; keep >= 0; keep--) {
      const prefix = trail.slice(0, keep);
      const plan = bestInvitation(round, loops, prefix);
      if (!plan) continue;
      const view = replayInvitations(round, prefix);
      const side = view.states[preferred].returned ? 1 - preferred : preferred;
      const key = plan.paths[side][view.states[side].log.length];
      const step = view.choices[side].find(m => m.key === key);
      return { side, step, rewind: cursor - keep, score: plan.score };
    }
    return null;
  }
  function snapshot() {
    return structuredClone({
      ...read(), cursor, redo: trail.length - cursor, events: trail.slice(0, cursor),
      venue: round.venue, start: round.start.time, budget: round.budget, record: record?.score,
    });
  }
  function save() {
    return structuredClone([trail, cursor, record?.path ?? null]);
  }
  if (saved !== undefined) {
    if (!Array.isArray(saved) || saved.length !== 3) return null;
    const [events, position, proof] = saved;
    const state = replayInvitations(round, events);
    if (!state) return null;
    trail = structuredClone(events);
    if (!seek(position)) return null;
    if (proof !== null) {
      const completed = replayInvitations(round, proof);
      if (!completed?.score) return null;
      remember(proof, completed.score);
    }
    remember(trail, state.score);
  }
  return { move, seek, hint, recall, snapshot, save, optimum };
}
