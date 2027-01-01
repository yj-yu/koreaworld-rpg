// Small shaft loom. The warp threads run down the warp chart. A
// treadle raises a set of shafts, exposing those warp colours. The
// shuttle carries one weft colour through the remaining threads.
export const threadDyes = ['r', 'g', 'b', 'y', 'w'];
export const dyeName = {
  r: ['다홍실', 'Scarlet thread'], g: ['녹실', 'Green thread'],
  b: ['쪽실', 'Indigo thread'], y: ['노랑실', 'Yellow thread'], w: ['흰실', 'White thread'],
};

export function loomSpec(source) {
  if (!source || typeof source !== 'object') return null;
  const { warp, shafts, pedals, yarn, rows, float, changes, reverse } = source;
  if (typeof warp !== 'string' || !/^[rgbyw]{3,12}$/.test(warp)) return null;
  if (typeof shafts !== 'string' || shafts.length !== warp.length || /[^1-5]/.test(shafts)) return null;
  const count = Math.max(...[...shafts].map(Number));
  if (count < 2 || new Set(shafts).size !== count) return null;
  if (!Array.isArray(pedals) || pedals.length < 2 || pedals.length > 8 ||
      pedals.some(mask => !Number.isInteger(mask) || mask <= 0 || mask >= 2 ** count - 1) ||
      new Set(pedals).size !== pedals.length) return null;
  if (typeof yarn !== 'string' || !/^[rgbyw]{2,16}$/.test(yarn)) return null;
  if (!Array.isArray(rows) || rows.length < 2 || rows.length > yarn.length || rows.length > 12 ||
      rows.some(row => typeof row !== 'string' || row.length !== warp.length || /[^rgbyw.]/.test(row))) return null;
  if (!Number.isInteger(float) || float < 1 || float > 12 ||
      !Number.isInteger(changes) || changes < 0 || changes >= rows.length ||
      typeof reverse !== 'boolean') return null;
  const stock = Object.fromEntries(threadDyes.map(c => [c, [...yarn].filter(d => c === d).length]));
  const masks = pedals.map(mask => [...shafts].map(n => Boolean(mask & 1 << (Number(n) - 1))));
  return { warp, shafts, pedals, yarn, rows, float, changes, reverse, count, stock, masks };
}

export function shuttleStart(spec) {
  return {
    stock: { ...spec.stock }, picks: [], swaps: 0, last: '', code: '',
    runs: Array(spec.warp.length).fill(0), complete: false,
  };
}

export function weaveRow(spec, pedal, dye, right) {
  if (!Number.isInteger(pedal) || !spec.masks[pedal] || !threadDyes.includes(dye)) return null;
  const raised = spec.masks[pedal].map(lift => spec.reverse && right ? !lift : lift);
  const front = raised.map((up, i) => up ? spec.warp[i] : dye).join('');
  const back = raised.map((up, i) => up ? dye : spec.warp[i]).reverse().join('');
  return { raised, front, back };
}

export function inspectPick(spec, state, pedal, dye) {
  if (state.complete) return { error: 'done' };
  const index = state.picks.length;
  const pick = weaveRow(spec, pedal, dye, index % 2 === 1);
  if (!pick) return { error: 'unknown' };
  const { front, raised, back } = pick;
  const swaps = state.swaps + Number(!!state.last && state.last !== dye);
  const runs = raised.map((up, i) => up ? Math.max(0, state.runs[i]) + 1 : Math.min(0, state.runs[i]) - 1);
  let horizontal = 0, same = 0;
  const mismatch = [], loose = [];
  for (let i = 0; i < front.length; i++) {
    const want = spec.rows[index][i];
    if (want !== '.' && want !== front[i]) mismatch.push(i);
    same = i && raised[i] === raised[i - 1] ? same + 1 : 1;
    horizontal = Math.max(horizontal, same);
    if (same > spec.float || Math.abs(runs[i]) > spec.float) loose.push(i);
  }
  const error = !state.stock[dye] ? 'empty' : swaps > spec.changes ? 'changes' :
    loose.length ? 'loose' : mismatch.length ? 'colour' : null;
  return { error, pedal, dye, front, back, raised, swaps, runs, mismatch, loose, horizontal };
}

export function throwShuttle(spec, state, pedal, dye) {
  const pick = inspectPick(spec, state, pedal, dye);
  if (pick.error) return null;
  return {
    stock: { ...state.stock, [dye]: state.stock[dye] - 1 },
    picks: state.picks.concat(pick), swaps: pick.swaps, last: dye,
    code: state.code + pedal + dye, runs: pick.runs,
    complete: state.picks.length + 1 === spec.rows.length,
  };
}

export function reweave(spec, code) {
  if (!spec || typeof code !== 'string' || code.length > 2 * spec.rows.length || code.length % 2 ||
    !/^(?:[0-7][rgbyw])*$/.test(code)) return null;
  let state = shuttleStart(spec);
  for (let i = 0; i < code.length; i += 2) {
    state = throwShuttle(spec, state, Number(code[i]), code[i + 1]);
    if (!state) return null;
  }
  return state;
}

export function options(spec, state) {
  const next = [];
  for (const dye of threadDyes) {
    if (!state.stock[dye]) continue;
    for (let pedal = 0; pedal < spec.pedals.length; pedal++) {
      const result = throwShuttle(spec, state, pedal, dye);
      if (result) next.push(result);
    }
  }
  return next;
}

// Previous rows matter only through their float lengths and available
// thread. Memoise suffix costs for a fixed remaining swap allowance.
function keyOf(state) {
  return [state.last, state.swaps, threadDyes.map(c => state.stock[c]).join(','), state.runs.join(',')].join('/');
}

export function traceWeave(spec, state, budget = 1500) {
  if (!Number.isInteger(budget) || budget < 1) return null;
  const cache = new Map();
  let examined = 0, limited = false;
  function visit(current) {
    if (current.complete) return { suffix: '', swaps: current.swaps, count: 1 };
    const key = keyOf(current);
    if (cache.has(key)) return cache.get(key);
    if (examined >= budget) {
      limited = true;
      return null;
    }
    examined++;
    let best = null;
    const choices = options(spec, current).sort((a, b) => a.swaps - b.swaps);
    for (const next of choices) {
      const path = visit(next);
      if (path) {
        const count = (best?.count || 0) + path.count;
        if (!best || path.swaps < best.swaps) {
          best = { suffix: next.code.slice(-2) + path.suffix, swaps: path.swaps, count };
        } else best.count = count;
      }
      if (limited) break;
    }
    if (!limited) cache.set(key, best);
    return best;
  }
  const result = visit(state);
  return { examined, limited, result };
}

export function loomHint(spec, state) {
  if (state.complete) return null;
  const { result, limited } = traceWeave(spec, state);
  if (result) return {
    type: 'pick', pedal: Number(result.suffix[0]), dye: result.suffix[1],
    swaps: result.swaps, alternatives: result.count, limited,
  };
  if (limited) return { type: 'limit' };
  for (let i = state.code.length - 2; i >= 0; i -= 2) {
    const code = state.code.slice(0, i);
    if (traceWeave(spec, reweave(spec, code), 280).result) {
      return { type: 'back', code, remove: (state.code.length - i) / 2 };
    }
  }
  return { type: 'limit' };
}
