import { recipe, unpack, repeats } from '../blueprint.js';

export const width = 8, height = 6, size = width * height;
export const blank = '?'.repeat(size);
export const at = i => 'ABCDEFGH'[i % width] + (Math.floor(i / width) + 1);
export const lines = Array.from({ length: height + width }, (_, n) => n < height ?
  Array.from({ length: width }, (_, x) => n * width + x) :
  Array.from({ length: height }, (_, y) => y * width + n - height));

export function runs(bits) {
  return (bits.match(/1+/g) || []).map(run => run.length);
}

function catalogue(length) {
  const byClue = new Map();
  for (let i = 0; i < 2 ** length; i++) {
    const bits = i.toString(2).padStart(length, '0');
    const label = runs(bits).join(' ') || '0';
    if (!byClue.has(label)) byClue.set(label, []);
    byClue.get(label).push(bits);
  }
  return byClue;
}
const rows = catalogue(width), columns = catalogue(height);
const read = (marks, ids) => ids.map(i => marks[i]).join('');

export function options(line, marks) {
  const known = read(marks, line.ids);
  return line.patterns.filter(pattern => {
    for (let i = 0; i < pattern.length; i++) {
      if (known[i] !== '?' && known[i] !== pattern[i]) return false;
    }
    return true;
  });
}

// Assign only facts shared by every placement of a line. An explanation
// stores the placements before the deduction, so it works one step at a time.
function propagate(clues, start, firstOnly = false) {
  const cells = [...start];
  let changed;
  do {
    changed = false;
    for (const line of clues) {
      const valid = options(line, cells);
      if (!valid.length) return { conflict: line };
      for (const [j, i] of line.ids.entries()) {
        if (cells[i] !== '?') continue;
        const value = valid[0][j];
        if (valid.some(bits => bits[j] !== value)) continue;
        if (firstOnly) return { line, valid, i, value };
        cells[i] = value;
        changed = true;
      }
    }
  } while (changed);
  return { cells: cells.join('') };
}

// If simple deductions stall, reveal a single lead window. Then remove
// any lead windows that have become redundant. Every surviving hint is
// needed by the same row/column logic the player can inspect.
function seeds(clues, solution) {
  const pins = [...blank];
  for (;;) {
    const { cells } = propagate(clues, pins);
    if (cells === solution) break;
    const i = cells.indexOf('?');
    pins[i] = solution[i];
  }
  for (let i = 0; i < pins.length; i++) {
    if (pins[i] === '?') continue;
    pins[i] = '?';
    if (propagate(clues, pins).cells !== solution) pins[i] = solution[i];
  }
  return pins.join('');
}

// Each stamp contributes its two bits to different panes. Turning the
// vessel shifts each band according to the radius at that level.
export function puzzle(id, turn) {
  const model = unpack(id);
  if (!model || !Number.isInteger(turn) || turn < 0 || turn >= width) return null;
  const { shape, size: level, bands, shift, paint } = model;
  const solution = lines.slice(0, height).map((ids, row) => {
    const strip = bands[row % 3];
    return ids.map(i => {
      const x = (i + shape[row] + turn * (row % 3 + 1) + shift * row) % width;
      const bit = Number(strip[x]) >> (row < 3 ? 0 : 1);
      // A regular stencil keeps plain clay playable. The two bits can
      // still be recovered by lifting the same stencil.
      const shade = (x * 3 + row * 5 + level + paint + shape[6]) % 7 < 3;
      return (bit & 1) ^ Number(shade);
    }).join('');
  }).join('');
  const clues = lines.map((ids, n) => {
    const label = runs(read(solution, ids)).join(' ') || '0';
    const patterns = (n < height ? rows : columns).get(label);
    return { ids, label, patterns, n };
  });
  const initial = seeds(clues, solution);
  function hint(marks) {
    // A plausible but incorrect guess can make another placement look
    // inevitable. Offer to clear it before making any deductions.
    for (let i = 0; i < size; i++) {
      if (marks[i] !== '?' && marks[i] !== solution[i]) return { i, value: '?' };
    }
    if (marks === solution) return null;
    return propagate(clues, marks, true);
  }
  return { id: recipe(model), turn, solution, initial, clues, hint };
}

export function compatible(game, marks) {
  return typeof marks === 'string' && /^[01?]{48}$/.test(marks) &&
    [...game.initial].every((v, i) => v === '?' || v === marks[i]);
}

// Fold the illuminated and shadow panes back onto a different seam.
// All three bands remain playable in a guest commission.
export function souvenir(game, marks, seam) {
  if (marks !== game.solution || !Number.isInteger(seam) || seam < 0 || seam >= width) return null;
  const model = unpack(game.id);
  model.bands = model.bands.map((_, r) => {
    const band = Array.from({ length: width }, (_, x) =>
      Number(marks[r * width + x]) + 2 * Number(marks[(r + 3) * width + (x + seam) % width]));
    if (repeats(band.join(''))) band[7] ^= 1;
    return band.join('');
  });
  return model;
}
