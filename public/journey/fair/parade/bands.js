/** All rotations are in paper widths, clockwise from the front window.
 * Tying two neighbouring bands together creates a triangular gear train.
 * A turn can only affect this band and the one below it. That is what
 * makes the top-down repair independent of past moves. */
export const width = 5;

export function spin(n) {
  return ((n % width) + width) % width;
}

export function shuffle(values, random) {
  const result = values.slice();
  for (let i = result.length - 1; i > 0; i--) {
    const j = random(i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function draw(seed) {
  let state = seed >>> 0;
  return max => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return Math.floor(state * max / 4294967296);
  };
}

export function lantern(seed, level, month) {
  const random = draw(seed ^ 0x2180deb);
  const count = level + 2;
  const palette = shuffle([0, 1, 2, 3, 4, 5], random);
  const season = Math.floor((month % 12) / 3);
  const mark = palette[season];
  const faces = palette.filter(i => i !== mark);
  // Exactly one seal per band. The five possible offsets are distinct,
  // including when the band has two mirrored pairs.
  const design = [], links = [], offset = [];
  const slope = random(2) ? 1 : -1;
  for (let row = 0; row < count; ++row) {
    const colours = shuffle(faces, random);
    const axis = spin(season + slope * row);
    design.push(Array.from({length: width}, (_, col) => {
      const d = spin(col - axis);
      return d ? colours[Math.min(d, width - d) - 1] : mark;
    }));
    const tie = level === 1 ? 0 : level === 2 ? 1 : row % 2 ? 1 : -1;
    links.push(row + 1 === count ? 0 : tie);
    offset.push(1 + random(width - 1));
  }
  return {mark, design, links, offset};
}

export function visible(pattern, offset, row) {
  const strip = pattern.design[row];
  return strip.map((_, col) => strip[spin(col - offset[row])]);
}

export function twist(pattern, offsets, row, direction) {
  if (!Number.isInteger(row) || row < 0 || row >= offsets.length ||
      (direction !== 1 && direction !== -1)) return offsets;
  const next = offsets.slice();
  next[row] = spin(next[row] + direction);
  const gear = pattern.links[row];
  if (gear) next[row + 1] = spin(next[row + 1] + direction * gear);
  return next;
}

// Each independent control must undergo a particular rotation modulo 5.
// Rotations commute so each shortest signed representative is optimal.
export function repairs(pattern, offset) {
  const plan = [];
  for (let row = 0; row < offset.length; row++) {
    const turn = offset[row] > width / 2 ? 1 : -1;
    while (offset[row]) {
      plan.push({row, turn});
      offset = twist(pattern, offset, row, turn);
    }
  }
  return plan;
}
