// A way in space with equal steps, from the frames of a track, chute or slide ({ p, right, up, along }, public/grounds/rides/sweep.js), and the pieces of such ways put in a row.
const { hypot, max, min, round } = Math;
const mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);
const between = (f, g, t) => Object.fromEntries(['p', 'right', 'up', 'along'].map(k => [k, mix(f[k], g[k], t)]));
const apart = (a, b) => hypot(...a.map((v, k) => v - b[k]));

/** Frames of a site moved to the origin of the first: from: { x, z } of the site they are counted from, to: that of the machine */
export const shifted = (frames, from, to) => frames.map(f => ({ ...f, p: [f.p[0] + from.x - to.x, f.p[1], f.p[2] + from.z - to.z] }));

/**
 * In steps of work: even steps of about `step` metres along frames. closed: the last frame is the first one again, which is left out.
 * Answers { frames, step (the real one), long, marks }: marks[i] what mark(j) says of the stretch from frame j to the next that step i lies in
 */
export function* even(frames, step, { closed = false, mark = () => 0 } = {}) {
  const at = [0];
  for (let i = 1; i < frames.length; i++) at.push(at[i - 1] + apart(frames[i].p, frames[i - 1].p));
  const long = at.at(-1);
  const n = max(2, round(long / step));
  const out = [];
  const marks = [];
  let j = 0;
  for (let i = 0; i < n + (closed ? 0 : 1); i++) {
    const s = min(long, long * i / n);
    while (j < at.length - 2 && at[j + 1] <= s) j++;
    out.push(between(frames[j], frames[j + 1], (s - at[j]) / (at[j + 1] - at[j] || 1)));
    marks.push(mark(j));
    if (i % 120 === 119) yield;
  }
  return { frames: out, step: long / n, long, marks };
}

/**
 * Pieces in the order in which they are gone through: the end of one is the beginning of the next. ends(piece): [first, last] point as { x, z, y }.
 * Answers rows of pieces: { pieces, closed }
 */
export function rowsOf(list, ends, off = .3) {
  const same = (a, b) => hypot(a.x - b.x, a.z - b.z, (a.y ?? 0) - (b.y ?? 0)) < off;
  const left = new Set(list);
  const out = [];
  const before = p => list.find(o => o !== p && same(ends(o)[1], ends(p)[0]));
  const after = p => list.find(o => o !== p && left.has(o) && same(ends(p)[1], ends(o)[0]));
  const walk = first => {
    const pieces = [];
    for (let p = first; p; p = after(p)) {
      left.delete(p);
      pieces.push(p);
    }
    out.push({ pieces, closed: pieces.length > 1 && same(ends(pieces.at(-1))[1], ends(first)[0]) });
  };
  for (const p of list) if (left.has(p) && !before(p)) walk(p);
  while (left.size) walk(left.values().next().value);
  return out;
}
