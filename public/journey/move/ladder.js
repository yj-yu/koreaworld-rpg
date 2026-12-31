// A tabletop puzzle. Coordinates and carrying limits are game units.
// Window order is top-left to bottom-right. Clock masks start at bit zero.
// Each layout distributes heavy and light parcels differently.
const blocks = [
  { top: 'AHBIC', low: 'GDFEJ', limit: 16, start: 3, reach: 2, gates: 'ffffffffff', awnings: [] },
  { top: 'FAIGD', low: 'BJEHC', limit: 18, start: 1, reach: 2, gates: 'ff3fffcfff', awnings: [] },
  { top: 'HBGIE', low: 'DAJCF', limit: 18, start: 5, reach: 2, gates: 'f7f3feffcf', awnings: [2] },
  { top: 'EACGF', low: 'IBHDJ', limit: 17, start: 0, reach: 2, gates: 'b7c3ffde3f', awnings: [4] },
  { top: 'JADFI', low: 'CGEBH', limit: 19, start: 6, reach: 2, gates: '6ff9ccfe73', awnings: [2, 5] },
  { top: 'JDBAC', low: 'GEHIF', limit: 16, start: 3, reach: 1, gates: 'f79cff79b6', awnings: [1, 4] },
  { top: 'BFIGC', low: 'EJADH', limit: 20, start: 2, reach: 1, gates: '3c5aa56c39', awnings: [2, 5] },
  { top: 'EHJBC', low: 'GFIDA', limit: 17, start: 5, reach: 1, gates: '8c6591a46a', awnings: [2, 4] },
];

export const LAST = 6;
export const FULL = (1 << 10) - 1;
export const SHIFT = 48;
export const LEFT = -1, WAIT = 0, RIGHT = -2;

export function street(level, plan) {
  const block = blocks[level];
  const windows = [...block.top, ...block.low].map((letter, i) => {
    const id = letter.charCodeAt(0) - 65;
    return {
      column: 1 + i % 5,
      height: i < 5 ? 4 : 2,
      id,
      bit: 1 << id,
      mass: plan.boxes[id].mass,
      open: parseInt(block.gates[i], 16),
    };
  });
  return { ...block, windows };
}

export function visible(site, spot, win) {
  if (Math.abs(spot - win.column) > site.reach) return 'tooFar';
  // A canopy at height one intercepts the straight rail, even for a
  // window above or beside it. Compare in scaled integer coordinates.
  const at = spot * (win.height - 1) + win.column;
  if (site.awnings.some(x => 3 * Math.abs(at - x * win.height) <= win.height)) return 'canopy';
  return null;
}

export function gate(site, position, win) {
  if (position.mask & win.bit) return 'down';
  if (!(win.open & (1 << (position.tick % 4)))) return 'shut';
  return visible(site, position.spot, win);
}

export function cargo(site, action) {
  return site.windows.filter(win => action & win.bit);
}

export function pairing(site, boxes) {
  if (boxes.length > 2) return 'twoOnly';
  if (boxes.length < 2) return null;
  const [a, b] = boxes;
  if (a.height !== b.height || Math.abs(a.column - b.column) !== 1) return 'sideBySide';
  if (a.mass + b.mass > site.limit) return 'tooHeavy';
  return null;
}

export function firstPosition(site) {
  return { spot: site.start, tick: 0, mask: 0, trips: 0 };
}

// Positive actions encode the exact set of boxes picked up. Do not trust a
// saved counter, a window index, or a precomputed list from the hint engine.
export function advance(site, pos, action) {
  if (pos.mask === FULL) return { error: 'allDown' };
  if (pos.tick >= SHIFT) return { error: 'endShift' };
  if (!Number.isInteger(action) || action < RIGHT || action > FULL) return { error: 'invalid' };
  const next = { ...pos, tick: pos.tick + 1 };
  if (action <= 0) {
    if (action === LEFT) next.spot--;
    if (action === RIGHT) next.spot++;
    if (next.spot < 0 || next.spot > LAST) return { error: 'edge' };
  } else {
    const boxes = cargo(site, action);
    for (const win of boxes) {
      const error = gate(site, pos, win);
      if (error) return { error };
    }
    const error = pairing(site, boxes);
    if (error) return { error };
    next.mask |= action;
    next.trips++;
  }
  return { position: next };
}

export function readShift(level, plan, moves) {
  if (!Array.isArray(moves) || moves.length > SHIFT) return null;
  const site = street(level, plan);
  let pos = firstPosition(site);
  for (const action of moves) {
    const result = advance(site, pos, action);
    if (result.error) return null;
    pos = result.position;
  }
  return { site, pos, done: pos.mask === FULL };
}
