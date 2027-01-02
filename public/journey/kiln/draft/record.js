import { apply, begin, publicTable, seats } from './match.js';
import { advice } from './strategy.js';

export function review(config, moves) {
  const start = begin(config);
  if (!start || !Array.isArray(moves) || moves.length > start.count * 18) return null;
  const frames = [start];
  for (const move of moves) {
    const next = apply(frames.at(-1), move);
    if (!next) return null;
    frames.push(next);
  }
  return { frames, state: frames.at(-1) };
}

// Complete games only. A live export could disclose a hidden ticket.
// The receiver replays every action to derive the final boards and scores.
export function encode(config, moves) {
  if (review(config, moves)?.state.phase !== 'done') return null;
  const roles = config.players.map(role => seats.indexOf(role)).join('');
  const turns = moves.map(m => m.type === 'bid' ? String(m.token) : String(m.lot) + m.cell).join('');
  return ['MW1', config.seed, config.theme, roles, turns].join('-');
}

export function decode(code) {
  if (typeof code !== 'string' || code.length > 128) return null;
  const parts = /^MW1-(0|[1-9]\d{0,3})-([0-5])-([0-3]{2,4})-(\d+)$/.exec(code);
  if (!parts) return null;
  const config = {
    seed: Number(parts[1]), theme: Number(parts[2]), players: [...parts[3]].map(id => seats[id]),
  };
  const raw = parts[4], count = config.players.length;
  if (raw.length !== count * 27) return null;
  const moves = [];
  let i = 0;
  while (i < raw.length) {
    for (let j = 0; j < count; j++) moves.push({ type: 'bid', token: Number(raw[i++]) });
    for (let j = 0; j < count; j++) moves.push({ type: 'place', lot: Number(raw[i++]), cell: Number(raw[i++]) });
  }
  return encode(config, moves) === code ? { config, moves } : null;
}

export function match(config, moves = []) {
  const history = review(config, moves);
  if (!history) return null;
  const frames = history.frames;
  const list = moves.slice();
  const first = frames[0];
  function commit(move) {
    const next = apply(frames.at(-1), move);
    if (!next) return false;
    list.push(move);
    frames.push(next);
    return true;
  }
  function computers() {
    while (frames.at(-1).phase !== 'done') {
      const state = frames.at(-1);
      const style = first.config.players[state.actor];
      if (style === 'local') return;
      if (!commit(advice(publicTable(state), style))) throw Error('Invalid computer turn');
    }
  }
  function play(move) {
    const state = frames.at(-1);
    if (first.config.players[state.actor] !== 'local' || !commit(move)) return false;
    computers();
    return true;
  }
  // Resume only at a fresh round. Decisions from an exposed round
  // cannot be carried over into a new sealed auction.
  function branch(round) {
    if (frames.at(-1).phase !== 'done' || !Number.isInteger(round) || round < 0 || round >= 9) return null;
    return match(first.config, list.slice(0, round * first.count * 2));
  }
  computers();
  return {
    play, branch,
    get table() { return publicTable(frames.at(-1)); },
    get config() { return first.config; },
    get code() { return encode(first.config, list); },
    get size() { return list.length; },
    frame(i) {
      if (frames.at(-1).phase !== 'done' || !Number.isInteger(i) || !frames[i]) return null;
      const before = frames[i - 1], move = list[i - 1];
      return { table: publicTable(frames[i]), move, actor: before?.actor, piece: before?.lots[move?.lot] };
    },
  };
}
