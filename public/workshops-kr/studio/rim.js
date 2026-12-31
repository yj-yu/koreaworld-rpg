// A visual puzzle based on the three gongs on the wall of the forge.
// A set bit is a dark sector. A tap flips it and its two neighbours.
export const brassHall = '대구방짜유기박물관';
export const gongFor = place => place.name === brassHall && place.crafts.includes('brass');
const moves = [0b00000001, 0b00100101, 0b10110101];
export const gongCount = moves.length;

export function strike(mask, n) {
  if (!Number.isInteger(n) || n < 0 || n > 7) return mask;
  return mask ^ (1 << n) ^ (1 << ((n + 7) % 8)) ^ (1 << ((n + 1) % 8));
}

export function startRim(stage) {
  const taps = moves[stage];
  let mask = 0;
  for (let i = 0; i < 8; i++) if (taps & (1 << i)) mask = strike(mask, i);
  return { mask, taps };
}

export function gongProgress(kept) {
  const done = kept[brassHall]?.gongs;
  return Number.isInteger(done) && done >= 0 && done <= gongCount ? done : 0;
}

export function finishRim(kept, stage, mask) {
  if (mask !== 0 || stage !== gongProgress(kept) || stage >= gongCount) return false;
  (kept[brassHall] ||= {}).gongs = stage + 1;
  return true;
}
