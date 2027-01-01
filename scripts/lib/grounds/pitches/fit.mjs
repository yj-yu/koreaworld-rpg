// Lays courts and lines of standard size into the rectangle of a mapped ring
import { COURTS, FIELDS, goalOf } from '../../../../public/grounds/pitches/sizes.js';

const TIGHT = .9; // courts side by side may have this share less room between them than usual, as the ring is not exact

/** Courts along a side with room round each: how many, and the distance from middle to middle */
function along(size, court, gap) {
  const n = Math.floor(size * 1.03 / (court + gap * TIGHT));
  return n > 1 ? [n, Math.min(size / n, court + gap * 1.6)] : [1, court];
}

/** The same for a ring drawn along the outer lines, or null if the side does not come out as that */
function byLines(size, court, gap) {
  const n = Math.max(1, Math.round((size + gap) / (court + gap)));
  if (Math.abs(n * court + (n - 1) * gap - size) > .04 * size) return null;
  return n > 1 ? [n, (size - court) / (n - 1)] : [1, court];
}

/** { long, wide, cols, rows, turned, courtLong, courtWide, stepLong, stepWide } or null if not even one fits */
export function layCourts(kind, rect) {
  const c = COURTS[kind];
  let best = null;
  for (const turned of [0, 1]) {
    const [ends, sides] = turned ? [rect.wide, rect.long] : [rect.long, rect.wide];
    const k = Math.min(1, ends * 1.03 / c.long, sides * 1.03 / c.wide);
    if (k < c.least) continue;
    const [courtLong, courtWide] = [c.long * k, c.wide * k];
    const lines = [byLines(ends, courtLong, c.ends), byLines(sides, courtWide, c.sides)];
    const [[n, stepLong], [m, stepWide]] = lines.every(Boolean) ? lines : [along(ends, courtLong, c.ends), along(sides, courtWide, c.sides)];
    const share = n * m * courtLong * courtWide / (rect.long * rect.wide);
    const room = { cols: turned ? m : n, rows: turned ? n : m, turned, courtLong, courtWide, stepLong, stepWide };
    if (!best || share > best.share + 1e-6) best = { share, ...room };
  }
  if (!best && kind === 'basketball') best = halfCourt(rect);
  if (!best) return null;
  // the ground reaches at least a step beyond the lines
  const [a, b] = best.turned ? [best.courtWide, best.courtLong] : [best.courtLong, best.courtWide];
  const [da, db] = best.turned ? [best.stepWide, best.stepLong] : [best.stepLong, best.stepWide];
  const { share, ...lay } = best;
  return { ...lay, long: Math.max(rect.long, (best.cols - 1) * da + a + .5), wide: Math.max(rect.wide, (best.rows - 1) * db + b + .5) };
}

/** One basket: 15 m wide and 14 m deep, or down to half of that */
function halfCourt({ long, wide }) {
  const k = Math.min(1, long / 15.5, wide / 14.5);
  if (k < .5) return null;
  return { share: 1, cols: 1, rows: 1, turned: 1, courtLong: 14 * k, courtWide: 15 * k, stepLong: 14, stepWide: 15 };
}

/** Lines of a pitch with goals. The goals stand behind the end lines and need their depth */
export function layField(kind, { long, wide }) {
  const f = FIELDS[kind];
  let ends = f.margin;
  for (let i = 0; i < 2; i++) ends = Math.max(f.margin, goalOf(kind, Math.min(f.long, long - 2 * ends))[2] + .4);
  let lineLong = Math.min(f.long, long - 2 * ends);
  let lineWide = Math.min(f.wide, wide - 2 * f.margin, lineLong * .85);
  lineLong = Math.min(lineLong, lineWide * 2.1);
  if (lineLong < 12 || lineWide < 8) return null;
  return { long, wide, lineLong, lineWide };
}
