import { commands, evaluate, relayHint, replayRelay } from './relay.js';

function requireValid(condition) {
  if (!condition) throw new RangeError('Invalid relay decisions');
}
function metrics(replay) {
  const moves = replay.log.flatMap(row => row.moves);
  const departures = moves.filter(m => m.kind === 'ride' || m.kind === 'walk');
  return {
    finish: replay.state.round,
    empty: departures.filter(m => m.load === -1).length,
    rides: departures.filter(m => m.kind === 'ride').length,
  };
}
function faster(a, b) {
  return a.finish - b.finish || a.empty - b.empty || a.rides - b.rides;
}

export function relayBoard(stage, saved) {
  const rounds = [];
  const rest = () => stage.starts.map(() => 0);
  let draft = rest();
  let cursor = 0;
  let best = null;
  const current = () => replayRelay(stage, rounds.slice(0, cursor));
  const valid = (state, keys) => Array.isArray(keys) && keys.length === stage.starts.length &&
    stage.starts.every((_, i) => commands(stage, state, i).includes(keys[i]));

  if (saved !== undefined) {
    requireValid(Array.isArray(saved) && saved.length === 4);
    const [steps, position, picks, proof] = saved;
    const full = replayRelay(stage, steps);
    requireValid(full && Number.isInteger(position) && position >= 0 && position <= steps.length);
    rounds.push(...steps.map(row => row.slice()));
    cursor = position;
    const now = current();
    if (now.status === 'open') requireValid(valid(now.state, picks));
    else requireValid(Array.isArray(picks) && picks.length === stage.starts.length && rest().every((_, i) => picks[i] === 0));
    draft = picks.slice();
    if (proof !== null) {
      const result = replayRelay(stage, proof);
      requireValid(result?.status === 'done');
      best = { rounds: proof.map(row => row.slice()), score: metrics(result) };
    }
    if (full.status === 'done') requireValid(best && faster(best.score, metrics(full)) <= 0);
  }

  function pick(block, key) {
    if (!Number.isInteger(block) || !commands(stage, current().state, block).includes(key)) return false;
    draft[block] = key;
    return true;
  }

  function advance() {
    const result = evaluate(stage, current().state, draft);
    if (!result.next) return false;
    rounds.splice(cursor, rounds.length - cursor, draft);
    cursor++;
    draft = rest();
    const now = current();
    if (now.status === 'done') {
      const score = metrics(now);
      if (!best || faster(score, best.score) < 0) best = { rounds: rounds.slice(), score };
    }
    return true;
  }

  function seek(n) {
    if (!Number.isInteger(n) || n < 0 || n > rounds.length) return false;
    cursor = n;
    draft = rounds[cursor]?.slice() ?? rest();
    return true;
  }

  function recall() {
    if (!best) return false;
    rounds.splice(0, rounds.length, ...best.rounds);
    return seek(rounds.length);
  }

  function snapshot() {
    const now = current();
    return {
      ...now, score: metrics(now), best: best && { ...best.score },
      draft: draft.slice(), redo: rounds.length - cursor,
      preview: now.status === 'open' ? evaluate(stage, now.state, draft) : null,
    };
  }
  function save() {
    if (!rounds.length && !draft.some(Boolean) && !best) return null;
    return structuredClone([rounds, cursor, draft, best?.rounds ?? null]);
  }
  return {
    advance, seek, recall, snapshot, pick, save,
    hint: options => relayHint(stage, rounds.slice(0, cursor), options),
    clear() { draft = rest(); },
  };
}
