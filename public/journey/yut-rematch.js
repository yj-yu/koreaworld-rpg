import { forecast } from './yut-forecast.js';
// The first match is unchanged. After a player wins in a town, the
// opponent starts considering combinations of throws already on the mat.
// These are game styles, not claims about real local rules or customs.
const styles = [
  { stack: 2, pressure: 1, safety: 1.25 },
  { stack: 4, pressure: 1, safety: 1 },
  { stack: 2, pressure: 1.35, safety: 1 },
];

export function opponent(city, wins) {
  if (!Number.isInteger(wins) || wins < 1) return null;
  let seed = 0;
  for (const c of String(city)) seed = (seed * 31 + c.codePointAt(0)) % styles.length;
  return {
    ...styles[seed],
    depth: Math.min(wins + 1, 4),
    counter: wins >= 2,
    reply: wins >= 3,
  };
}

function preview(game, choice, apply) {
  // The simulator gets no access to saves, logs or the source of the
  // next stick throw. Keep 'prev' for a back-do from an inner junction.
  const copy = {
    pieces: game.pieces.map(side => side.map(p => ({ pos: p.pos, prev: p.prev, trail: p.trail }))),
    queue: game.queue.slice(),
    canThrow: game.canThrow,
    winner: game.winner,
    turn: game.turn,
  };
  apply(copy, choice.qi, choice.i);
  return copy;
}

// Identical throws have different queue slots but lead to the same
// successor. Retain the first legal slot for deterministic tie breaks.
function distinct(choices) {
  const unique = [];
  for (const choice of choices) {
    if (!unique.some(old => old.n === choice.n && old.i === choice.i)) unique.push(choice);
  }
  return unique;
}

export function createPlanner(stepPath, odds) {
  const throws = Object.entries(odds).map(([key, p]) => [Number(key), p]);
  const rewards = new Map([[null, 0], ['O0', 20], ['OUT', 23]]);
  function value(pos) {
    // At a fork, count the shortcut available on departure. In particular,
    // stopping in the centre is different from travelling straight across.
    if (!rewards.has(pos)) {
      const remaining = stepPath(pos, 24).path.length;
      rewards.set(pos, 20 - remaining);
    }
    return rewards.get(pos);
  }
  const win = 200;

  function sideValue(pieces, style) {
    const [a, b] = pieces;
    const together = a.pos !== null && a.pos !== 'OUT' && a.pos === b.pos;
    return value(a.pos) + value(b.pos) + (together ? style.stack : 0);
  }

  // Within one throw only one responding move can be chosen. A piece
  // reachable from either opponent token does not double the probability.
  // If two targets are available, assume the more valuable one is taken.
  function threatened(game, side) {
    const targets = game.pieces[side];
    let risk = 0;
    for (const [n, p] of throws) {
      let loss = 0;
      for (const pawn of game.pieces[1 - side]) {
        if (pawn.pos === 'OUT' || (pawn.pos === null && n === -1)) continue;
        const { to } = stepPath(pawn.pos, n, pawn.prev);
        if (to === 'OUT') continue;
        let reset = 0;
        for (const target of targets) {
          if (target.pos === to) reset += value(to);
        }
        if (reset) loss = Math.max(loss, reset + 3);
      }
      risk += p * loss;
    }
    return risk;
  }

  // Expected reply after handing over the turn. This is a single fresh
  // throw, not a complete turn. A yut, mo or capture retains initiative.
  function replyValue(game, side, style, choices, apply) {
    const own = sideValue(game.pieces[side], style);
    const rivals = sideValue(game.pieces[1-side], style);
    let average = 0;
    for (const [n, p] of throws) {
      const state = { ...game, queue: [n], canThrow: n >= 4 };
      const replies = choices(state);
      let worst = Infinity;
      for (const choice of replies) {
        const after = preview(state, choice, apply);
        if (after.winner === 1-side) {
          worst = -win;
          break;
        }
        const remaining = sideValue(after.pieces[side], style);
        const advance = sideValue(after.pieces[1-side], style) - rivals;
        const initiative = after.turn !== side && after.canThrow ? 3 : 0;
        const swing = style.safety * (own - remaining) + advance + initiative;
        worst = Math.min(worst, own - rivals - swing);
      }
      average += p * (replies.length ? worst : own - rivals);
    }
    return average;
  }

  function rank(game, style, options, choices, apply, wins = 0) {
    const side = game.turn;
    const roots = distinct(options);
    if (roots.length < 2) return roots[0] ?? null;

    function evaluate(state) {
      if (state.winner === side) return win;
      const handover = state.turn !== side;
      if (handover && style.reply) return replyValue(state, side, style, choices, apply);
      const lead = sideValue(state.pieces[side], style) - sideValue(state.pieces[1-side], style);
      if (handover) return style.counter ? lead - style.safety * threatened(state, side) : lead;
      return lead + (state.canThrow ? 3 * style.pressure : 0);
    }

    // All root moves at a given depth must be examined before replacing
    // the previous result. A long streak of extra throws cannot favour a
    // move simply by appearing earlier in the queue.
    let budget = 160;
    function search(state, depth) {
      if (state.winner >= 0 || !depth || state.turn !== side || !state.queue.length) {
        return evaluate(state);
      }
      let best = -Infinity;
      for (const move of distinct(choices(state))) {
        if (--budget < 0) return null;
        const score = search(preview(state, move, apply), depth - 1);
        if (score === null) return null;
        best = Math.max(best, score);
        if (best === win) break;
      }
      return best === -Infinity ? evaluate(state) : best;
    }

    const starts = roots.map(choice => preview(game, choice, apply));
    const immediate = starts.findIndex(state => state.winner === side);
    if (immediate >= 0) return roots[immediate];
    // Short mats can afford a probability-weighted counterplay search.
    // With more than three stored throws keep the bounded combo planner.
    if (wins >= 4 && game.queue.length <= 3) {
      const projection = forecast({
        starts, side, rolls: throws,
        moves: state => distinct(choices(state)),
        simulate: (state, move) => preview(state, move, apply),
        horizon: wins >= 5 ? 2 : 1,
        limit: 640,
        score(state) {
          if (state.winner >= 0) return state.winner === side ? win : -win;
          const own = sideValue(state.pieces[side], style);
          const rival = sideValue(state.pieces[1 - side], style);
          const initiative = state.turn === side ? style.pressure : -style.safety;
          return own - rival + (state.canThrow ? 3 * initiative : 0);
        },
      });
      if (projection) return roots[projection.index];
    }
    let result = roots[0];
    const horizon = Math.min(game.queue.length, style.depth);
    for (let depth = 1; depth <= horizon; depth++) {
      let best = -Infinity;
      let candidate = result;
      for (let i = 0; i < starts.length; i++) {
        const score = search(starts[i], depth - 1);
        if (score === null) return result;
        if (score > best) {
          best = score;
          candidate = roots[i];
        }
      }
      result = candidate;
      if (best === win) break;
    }
    return result;
  }
  return rank;
}
