import { count, mask, footprint } from './sites.js';

// This module never reads the answer key. A possible map must match both
// margins and every logged observation. Pencil marks stay hypothetical.
export function possible({ size, rows, cols }, scans = [], exposed = 0, recovered = 0) {
  const options = rows.map((needed, row) => {
    const choices = [];
    const offset = row * size;
    const band = ((1 << size) - 1) << offset;
    for (let bits = 0; bits < (1 << size); bits++) {
      if (count(bits) !== needed) continue;
      const line = bits << offset;
      if ((line & exposed) !== (recovered & band)) continue;
      choices.push(line);
    }
    return choices;
  });
  const result = [];
  const left = cols.slice();
  function search(row, grid) {
    if (row === size) {
      if (left.every(n => n === 0)) result.push(grid);
      return;
    }
    const remaining = size - row - 1;
    const seen = (1 << ((row + 1) * size)) - 1;
    for (const line of options[row]) {
      const next = grid | line;
      let legal = true;
      for (let x = 0; x < size; x++) {
        if (line & (1 << (row * size + x))) left[x]--;
        if (left[x] < 0 || left[x] > remaining) legal = false;
      }
      if (legal) {
        for (const scan of scans) {
          const found = count(next & scan.area);
          if (found > scan.total || found + count(scan.area & ~seen) < scan.total) {
            legal = false;
            break;
          }
        }
      }
      if (legal) search(row + 1, next);
      for (let x = 0; x < size; x++) {
        if (line & (1 << (row * size + x))) left[x]++;
      }
    }
  }
  search(0, 0);
  return result;
}

export function evidence(layer, track) {
  const { exposed, recovered, scans } = track;
  const maps = possible(layer, scans, exposed, recovered);
  const classified = Array.from({ length: layer.size ** 2 }, (_, i) => {
    const bit = 1 << i;
    const matches = maps.reduce((sum, map) => sum + Number(!!(map & bit)), 0);
    const visible = !!(bit & exposed);
    const certain = !!maps.length && matches === maps.length;
    return { i, matches, visible, certain, empty: !matches };
  });
  return {
    maps,
    cells: classified,
    guaranteed: classified.filter(cell => !cell.visible && cell.certain),
    empty: classified.filter(cell => !cell.visible && cell.empty),
  };
}

export function distribution(maps, area) {
  const totals = Array(count(area) + 1).fill(0);
  for (const bits of maps) totals[count(bits & area)]++;
  const worst = Math.max(...totals);
  const sumSquares = totals.reduce((total, n) => total + n * n, 0);
  return { totals, worst, sumSquares };
}

// Prefer the scan that leaves the fewest hypotheses in the worst case.
// Ties favour smaller expected candidate sets under uniform weighting.
export function choices(size, allowed, maps, scans) {
  const occupied = new Set(scans.map(scan => scan.area));
  const rows = [];
  for (const tool of allowed) {
    for (let cell = 0; cell < size * size; cell++) {
      const cells = footprint(size, tool, cell);
      const area = mask(cells);
      if (occupied.has(area)) continue;
      occupied.add(area);
      const info = distribution(maps, area);
      if (info.worst === maps.length) continue;
      rows.push({ tool, cell, area, cells, ...info });
    }
  }
  return rows.sort((a, b) => a.worst - b.worst || a.sumSquares - b.sumSquares);
}

export function hypothesis(maps, marks) {
  const match = (bits, yes, no) => (bits & yes) === yes && !(bits & no);
  const { yes, no } = marks;
  const filtered = maps.filter(bits => match(bits, yes, no));
  if (filtered.length || !maps.length) return { filtered, conflict: [] };
  // Remove dispensable assumptions until each remaining one is needed
  // to reproduce the contradiction. Other conflicts may still exist.
  let wanted = yes, excluded = no;
  for (let i = 0; i < 25; i++) {
    const bit = 1 << i;
    if (!((wanted | excluded) & bit)) continue;
    if (!maps.some(bits => match(bits, wanted & ~bit, excluded & ~bit))) {
      wanted &= ~bit;
      excluded &= ~bit;
    }
  }
  const conflict = [];
  for (let i = 0; i < 25; i++) {
    if ((wanted | excluded) & (1 << i)) conflict.push(i);
  }
  return { filtered, conflict };
}

export function progress(layer, track) {
  const { size } = layer;
  const row = [], column = [];
  const range = Array.from({ length: size }, (_, i) => i);
  function inspect(indices, total) {
    const area = mask(indices);
    const unknown = count(area & ~track.exposed);
    const needed = total - count(area & track.recovered);
    return { area, total, unknown, needed };
  }
  for (let i = 0; i < size; i++) {
    row.push(inspect(range.map(x => i * size + x), layer.rows[i]));
    column.push(inspect(range.map(y => y * size + i), layer.cols[i]));
  }
  return { row, column };
}
