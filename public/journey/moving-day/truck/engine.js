// Cross section seen from the back. Pieces fall straight down. Every cell
// of the base needs support. The entire load on a lid spreads evenly over
// that box's footprint, even if the next layer is offset.
export function initial(move) {
  return { move, phase: 'load', deck: [], staged: [], delivered: [], transfers: 0 };
}

export function size(piece, turned) {
  return turned
    ? { w: piece.height, h: piece.width }
    : { w: piece.width, h: piece.height };
}

export function skyline(state) {
  const heights = [...state.move.floor];
  for (const box of state.deck) {
    for (let i = box.x; i < box.x + box.w; i++) heights[i] = Math.max(heights[i], box.y + box.h);
  }
  return heights;
}

export function exposed(state) {
  const heights = skyline(state);
  return state.deck.filter(b => heights.slice(b.x, b.x + b.w).every(h => h === b.y + b.h));
}

// All supported boxes were loaded before the box resting on them.
// Traversing in reverse means each lid sees the final weight above it.
export function pressure(deck, width) {
  const lanes = Array(width).fill(0);
  const loads = new Map();
  let overload = null;
  for (let index = deck.length - 1; index >= 0; index--) {
    const b = deck[index];
    let onTop = 0;
    for (let i = b.x; i < b.x + b.w; i++) onTop += lanes[i];
    loads.set(b.id, onTop);
    if (onTop > b.limit && !overload) overload = { id: b.id, limit: b.limit, onTop };
    const share = (b.weight + onTop) / b.w;
    for (let i = b.x; i < b.x + b.w; i++) lanes[i] = share;
  }
  return { loads, lanes, overload };
}

// At a stop the staging bay is secured on the centre line. The movable
// counterweight sits on a separate rail and never takes a cargo cell.
export function balance(state, lane = null) {
  const { width, tolerance } = state.move;
  let mass = 0, moment = 0;
  for (const box of state.deck) {
    mass += box.weight;
    moment += box.weight * (box.x + box.w / 2);
  }
  if (state.move.backhaul) {
    for (const box of state.staged) {
      mass += box.weight;
      moment += box.weight * width / 2;
    }
    if (lane !== null) {
      mass += state.move.ballast;
      moment += state.move.ballast * (lane + 0.5);
    }
  }
  const center = mass ? moment / mass : width / 2;
  const offset = center - width / 2;
  return { center, offset, mass, good: Math.abs(offset) <= tolerance + 1e-9 };
}

export function waiting(state) {
  if (state.phase !== 'load') return [];
  const aboard = new Set(state.deck.map(b => b.id));
  return state.move.pieces.filter(p => !aboard.has(p.id));
}

export function drop(state, id, x, turned = false) {
  if (state.phase !== 'load') return { error: 'loadingOnly' };
  const { move, deck } = state;
  const piece = move.pieces.find(p => p.id === id);
  if (!piece || deck.some(b => b.id === id)) return { error: 'notWaiting' };
  if (typeof turned !== 'boolean' || (turned && !piece.turns)) return { error: 'upright' };
  const { w, h } = size(piece, turned);
  if (!Number.isInteger(x) || x < 0 || x + w > move.width) return { error: 'edge' };
  if (piece.strap != null && (x > piece.strap || x + w <= piece.strap)) {
    return { error: 'strap', lane: piece.strap };
  }
  const heights = skyline(state);
  const y = heights[x];
  for (let i = x + 1; i < x + w; i++) {
    if (heights[i] !== y) return { error: 'gap' };
  }
  if (y + h > move.height) return { error: 'roof' };
  const box = { ...piece, x, y, w, h, turned };
  const next = [...deck, box];
  const { overload } = pressure(next, move.width);
  if (overload) return { error: 'crush', ...overload };
  return { box, state: { ...state, deck: next } };
}

export function room(state) {
  const remaining = state.deck.concat(state.staged);
  return remaining.length ? Math.min(...remaining.map(b => b.room)) : null;
}

export function release(state, id) {
  if (state.phase !== 'unload') return { error: 'unloadingOnly' };
  const b = state.deck.find(row => row.id === id);
  const parked = state.staged.find(row => row.id === id);
  if (!b && !parked) return { error: 'missing' };
  if (b && !exposed(state).includes(b)) return { error: 'buried' };
  const target = room(state);
  if (parked && parked.room !== target) return { error: 'later' };
  const deck = state.deck.filter(row => row !== b);
  if (b && b.room !== target) {
    if (state.staged.length >= state.move.bays) return { error: 'noSpace' };
    return {
      staged: true, box: b,
      state: { ...state, deck, staged: [...state.staged, b], transfers: state.transfers + 1 }
    };
  }
  const staged = state.staged.filter(row => row !== parked);
  const delivered = [...state.delivered, b || parked];
  const next = { ...state, deck, staged, delivered };
  if (!deck.length && !staged.length) next.phase = 'done';
  else if (state.move.backhaul && room(next) !== target) next.phase = 'stop';
  return { staged: false, box: b || parked, state: next };
}

export function readyToDrive(state) {
  if (!state.move.backhaul) return false;
  return state.phase === 'stop' || (state.phase === 'load' && !waiting(state).length);
}

export function counterweights(state) {
  return state.move.floor.map((_, lane) => ({ lane, ...balance(state, lane) }));
}

function depart(state, lane) {
  if (!readyToDrive(state)) return { error: 'incomplete' };
  if (lane >= state.move.width) return { error: 'edge' };
  if (!balance(state, lane).good) return { error: 'tilted' };
  return {
    lane,
    state: { ...state, phase: 'unload', departures: [...(state.departures || []), lane] }
  };
}

// Commands intentionally contain no dimensions, reward, room, or destination.
// The manifest and current skyline determine all derived properties.
export function command(state, key) {
  if (typeof key !== 'string') return { error: 'invalid' };
  if (/^d[0-9]$/.test(key)) return depart(state, Number(key[1]));
  if (key === 'go') {
    if (state.move.backhaul) return { error: 'ballast' };
    if (state.phase !== 'load' || waiting(state).length) return { error: 'incomplete' };
    if (!balance(state).good) return { error: 'tilted' };
    return { state: { ...state, phase: 'unload' } };
  }
  if (/^[pr][A-Z][0-9]$/.test(key)) return drop(state, key[1], Number(key[2]), key[0] === 'r');
  if (/^u[A-Z]$/.test(key)) return release(state, key[1]);
  return { error: 'invalid' };
}

export function packKey(box) {
  return (box.turned ? 'r' : 'p') + box.id + box.x;
}

export function available(state) {
  if (state.phase === 'done') return [];
  if (readyToDrive(state)) {
    return counterweights(state).filter(w => w.good).map(w => 'd' + w.lane);
  }
  if (state.phase === 'unload') {
    return [...state.staged, ...exposed(state)].map(b => 'u' + b.id)
      .filter(k => command(state, k).state);
  }
  if (!waiting(state).length) return balance(state).good ? ['go'] : [];
  const keys = [];
  for (const piece of waiting(state)) {
    for (const turned of piece.turns ? [false, true] : [false]) {
      for (let x = 0; x < state.move.width; x++) {
        const { box } = drop(state, piece.id, x, turned);
        if (box) keys.push(packKey(box));
      }
    }
  }
  return keys;
}
