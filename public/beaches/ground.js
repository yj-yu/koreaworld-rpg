// The real edge of the water and depth of the sand at a place of a beach, read from the ground that is drawn (cells of 10 m). The line of the beach comes from
// cells of 40 m, so the drawn water may begin some 30 m before or behind it.
import { frame } from './places.js';
import { middleOf, stretches } from './plan.js';

const WATER = 3;
const SAND = new Set([8, 9, 12]);
const STEP = 5;
const SEAWARD = -70;
const INLAND = 90;
const DEEPEST = 100; // metres of sand that are looked at

/** Metres inland of the line at which dry ground begins, or null where there is no water before it */
function shoreOf(env, f) {
  let wet = false;
  let dry = 0;
  for (let d = SEAWARD; d <= INLAND; d += STEP) {
    if (env.cover(f.x + f.nx * d, f.z + f.nz * d) === WATER) {
      wet = true;
      dry = 0;
    } else if (wet && ++dry === 2) return d - STEP * 1.5;
  }
  return null;
}

/**
 * The beach across its line at s: { ...frame, edge, deep }. x, z: the edge of the water; deep: metres of sand from there inland. null where the drawn ground
 * has no shore or no sand
 */
export function across(env, b, s) {
  const f = frame(b, s);
  // one cell more or less makes a step of 10 m: the middle of three neighbours counts
  const near = [-14, 0, 14].map(a => shoreOf(env, frame(b, s + a))).filter(v => v !== null).sort((p, q) => p - q);
  if (!near.length) return null;
  const edge = near[near.length >> 1];
  let deep = 0;
  for (let d = STEP; d <= DEEPEST; d += STEP) {
    if (SAND.has(env.cover(f.x + f.nx * (edge + d), f.z + f.nz * (edge + d)))) deep = d;
    else if (d - deep > 2 * STEP) break;
  }
  return deep < 2 * STEP ? null : section(f, edge, deep);
}

function section(f, edge, deep) {
  return { ...f, x: f.x + f.nx * edge, z: f.z + f.nz * edge, edge, deep };
}

// Distant beaches keep three numbers per stretch instead of frames and
// their site keys. A measured absence of sand (zero depth) is distinct
// from an unmeasured stretch (NaN time). Keep the original expiry time.
export function packSurvey(b) {
  if (!b.cut?.size) return;
  const saved = b.saved ||= new Float64Array(3 * stretches(b)).fill(NaN);
  for (const [i, { at, g }] of b.cut) {
    saved[3 * i] = at;
    saved[3 * i + 1] = g?.edge ?? 0;
    saved[3 * i + 2] = g?.deep ?? 0;
  }
  b.cut = null;
}

const marked = g => g && { ...g, mark: `${Math.round(g.edge)}/${g.deep}` };

function restore(b, i) {
  const edge = b.saved[3 * i + 1], deep = b.saved[3 * i + 2];
  if (!deep) return null;
  return marked(section(frame(b, middleOf(b, i)), edge, deep));
}

const KEPT = 8e3; // ms: after that a stretch is measured again, because finer ground comes bit by bit
/**
 * across() for the middle of a stretch, remembered. left: { n } how many may still be measured in this look. null: not known yet, or no sand there. mark: a
 * short text that changes with the measure
 */
export function measure(env, b, i, left) {
  b.cut ||= new Map();
  let m = b.cut.get(i);
  const now = performance.now();
  // Even stale measurements remain usable while this look's quota is
  // exhausted. Coming back must not blank the far end of a long beach.
  if (!m && b.saved) {
    const at = b.saved[3 * i];
    if (Number.isFinite(at) && (now - at <= KEPT || !left.n)) {
      b.cut.set(i, m = { at, g: restore(b, i) });
    }
  }
  if ((!m || now - m.at > KEPT) && left.n > 0) {
    left.n--;
    const g = across(env, b, middleOf(b, i));
    b.cut.set(i, m = { at: now, g: marked(g) });
  }
  return m?.g || null;
}

/** A point of the beach: a metres along the shore and d inland from the place that across() found */
export const spot = (g, a, d) => [g.x + g.tx * a + g.nx * d, g.z + g.tz * a + g.nz * d];
/** Direction of a piece that looks out to sea, or inland */
export const seaward = g => Math.atan2(-g.nx, -g.nz);
export const landward = g => Math.atan2(g.nx, g.nz);
