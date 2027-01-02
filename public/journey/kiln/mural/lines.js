// A cell holds 0 (unknown), 1 (slip) or -1 (bare clay). Masks use
// the low bit for the leftmost cell, or the uppermost in a column.
export function runs(values) {
  const result = [];
  let count = 0;
  for (const value of values) {
    if (value === 1) count++;
    else if (count) {
      result.push(count);
      count = 0;
    }
  }
  if (count) result.push(count);
  return result;
}

const cache = new Map();
export function placements(width, clues) {
  const key = width + ':' + clues.join(',');
  if (cache.has(key)) return cache.get(key);
  const masks = [];
  const suffix = clues.map((_, i) => clues.slice(i).reduce((a, b) => a + b + 1, -1));
  function add(i, x, mask) {
    if (i === clues.length) {
      masks.push(mask);
      return;
    }
    const stripe = (1 << clues[i]) - 1;
    for (let j = x; j + suffix[i] <= width; j++) {
      add(i + 1, j + clues[i] + 1, mask | (stripe << j));
    }
  }
  add(0, 0, 0);
  cache.set(key, masks);
  return masks;
}

export function readLine(line, cells) {
  let ink = 0, bare = 0;
  line.ids.forEach((id, i) => {
    if (cells[id] === 1) ink |= 1 << i;
    if (cells[id] === -1) bare |= 1 << i;
  });
  let every = (1 << line.ids.length) - 1;
  let some = 0, count = 0;
  for (const mask of line.masks) {
    if ((mask & ink) !== ink || mask & bare) continue;
    every &= mask;
    some |= mask;
    count++;
  }
  const forced = [];
  if (count) line.ids.forEach((id, i) => {
    if (cells[id]) return;
    if (every & (1 << i)) forced.push([id, 1]);
    else if (!(some & (1 << i))) forced.push([id, -1]);
  });
  return { line, forced, count, satisfied: count === 1 && every === ink };
}

export function describe(pattern) {
  const width = Math.sqrt(pattern.length);
  const axis = Array.from({ length: width }, (_, i) => i);
  const lines = [];
  for (const vertical of [false, true]) {
    for (const index of axis) {
      const ids = axis.map(i => vertical ? i * width + index : index * width + i);
      const clues = runs(ids.map(i => pattern[i]));
      lines.push({ vertical, index, ids, clues, masks: placements(width, clues) });
    }
  }
  return lines;
}

// Only use facts shared by every placement. The hint UI explains
// one line at a time using the same operation as puzzle generation.
export function propagate(lines, start) {
  const cells = start.slice();
  let progress;
  do {
    progress = false;
    for (const line of lines) {
      const { count, forced } = readLine(line, cells);
      if (!count) return null;
      for (const [id, value] of forced) {
        cells[id] = value;
        progress = true;
      }
    }
  } while (progress);
  return cells;
}

export function puzzle(pattern) {
  const width = Math.sqrt(pattern.length);
  if (![5, 7, 9].includes(width) || !pattern.every(v => v === 1 || v === -1)) {
    throw Error('Invalid tile');
  }
  const lines = describe(pattern);
  const start = pattern.map(() => 0);
  const anchors = [];
  for (;;) {
    const trial = propagate(lines, start);
    if (!trial.includes(0)) break;
    // A symmetric motif can have two valid readings. Give the player
    // an engraved square instead of silently requiring a guess.
    const id = trial.findIndex((value, i) => !value && pattern[i] === 1);
    if (id < 0) throw Error('Stalled without an ink candidate');
    start[id] = 1;
    anchors.push(id);
  }
  for (const id of anchors.reverse()) {
    start[id] = 0;
    if (propagate(lines, start).includes(0)) start[id] = 1;
  }
  return { lines, start, width };
}

export function examine(plan, cells) {
  const readings = plan.lines.map(line => readLine(line, cells));
  const conflict = readings.find(row => !row.count);
  const complete = readings.every(row => row.satisfied);
  let best;
  for (const row of readings) {
    if (!row.forced.length) continue;
    if (!best || best.forced.length < row.forced.length ||
        (best.forced.length === row.forced.length && best.count > row.count)) best = row;
  }
  return { readings, conflict, complete, best };
}
