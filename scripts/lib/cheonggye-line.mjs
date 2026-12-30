// The mapped centre line of the Cheonggyecheon, smoothed and cut into samples STEP metres apart, and the surveyed cycle tracks beside it.
// Shared by build-cheonggyecheon.mjs, fit-cheonggye-roads.mjs and import-cheonggye-cycle.mjs, so all three count distances alike.
import fs from 'node:fs';

export const STEP = 5;
const file = f => new URL('../../' + f, import.meta.url), json = f => JSON.parse(fs.readFileSync(file(f), 'utf8'));
export const TRACK_FILE = file('data/cheonggye-cycle.json');

export function centreLine() {
  const src = json('data/cheonggyecheon-line.json'), O = json('public/chunks/manifest.json').origin;
  let P = src.line.map(([lo, la]) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz]);
  // Chaikin smoothing x2, then resample every STEP m
  for (let it = 0; it < 2; it++) {
    const Q = [P[0]];
    for (let i = 0; i + 1 < P.length; i++) { const [a, b] = [P[i], P[i + 1]]; Q.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); }
    Q.push(P[P.length - 1]); P = Q;
  }
  const S = [[...P[0]]]; let acc = 0;
  for (let i = 0; i + 1 < P.length; i++) { const [a, b] = [P[i], P[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); let t = STEP - acc; while (t <= L) { S.push([a[0] + (b[0] - a[0]) * t / L, a[1] + (b[1] - a[1]) * t / L]); t += STEP; } acc = L - (t - STEP); }
  return { S, source: src.source };
}
// The streets on both sides start with Cheonggye Plaza, BEFORE samples up from the head of the stream. The line runs on along the plaza.
export const BEFORE = 18;
export function longLine() { const { S } = centreLine(), [x, z] = S[0], l = Math.hypot(1, .085); return [...Array.from({ length: BEFORE }, (_, i) => { const k = (BEFORE - i) * STEP; return [x - k / l, z - .085 * k / l]; }), ...S]; }
/** Unit normal at sample i, pointing to the south bank (the positive side). */
export function normalAt(S, i) { const a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; }

const open = a => a.map(v => v && [v[0] / 10, v[1] / 10]);
/** Surveyed track per sample and side: { north, south } arrays of [towards the water, towards the cars] metres from the centre line, null where none was surveyed. */
export function surveyedTrack() { const d = json('data/cheonggye-cycle.json'); return { north: open(d.north), south: open(d.south) }; }
/** The same along longLine(). */
export function longTrack() { const d = json('data/cheonggye-cycle.json'); return { north: open([...d.plaza.north, ...d.north]), south: open([...d.plaza.south, ...d.south]) }; }
/** Edge of the pavement towards the water, where the railing stands: { north, south } metres from the centre line, null where the survey has no pavement beside the track. */
export function surveyedBank() { const d = json('data/cheonggye-cycle.json'); return { north: d.bank.north.map(v => v && v / 10), south: d.bank.south.map(v => v && v / 10) }; }
