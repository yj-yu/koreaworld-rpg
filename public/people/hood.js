// Long hair falls over a hood that hangs down the back. The hair was grown over a jacket without one, so without this it would
// run through the hood and come out in torn pieces.
import { panelsOf } from './shape.js';

const HOODED = /hoodie|windbreaker/, AROUND = 36, STEP = .015, ABOVE = .07, GAP = .006;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// piece: a garment pack, at: its points on this person. Returns how far out the hood reaches, by direction and height, or null.
export function hoodOf(piece, at, neck) {
  if (!HOODED.test(piece.name)) return null;
  const n = at.length / 3, panel = piece.panels ||= panelsOf(n, piece.a.lod0, piece.a.lod1, piece.a.lod2); let top = 0; for (let i = 1; i < n; i++) if (at[i * 3 + 1] > at[top * 3 + 1]) top = i; // the hood is the highest piece of cloth
  let low = Infinity; const own = []; for (let i = 0; i < n; i++) if (panel[i] === panel[top]) { own.push(i); low = Math.min(low, at[i * 3 + 1]); }
  const rows = Math.ceil((at[top * 3 + 1] - low) / STEP) + 1, far = new Float32Array(AROUND * rows), high = new Float32Array(AROUND).fill(-Infinity);
  const put = (x, y, z) => { const a = (Math.atan2(x, z) / Math.PI / 2 + 1) * AROUND, r = Math.hypot(x, z), row = Math.min(rows - 1, Math.max(0, Math.round((y - low) / STEP))); for (let k = -1; k <= 1; k++) { const c = (Math.round(a) + k + AROUND) % AROUND; far[row * AROUND + c] = Math.max(far[row * AROUND + c], r); if (!k) high[c] = Math.max(high[c], y); } };
  const mine = new Uint8Array(n); for (const i of own) mine[i] = 1; const t = piece.a.lod0; // corners and the middles of the edges: light packs have few points
  for (let k = 0; k < t.length; k += 3) if (mine[t[k]]) for (let e = 0; e < 3; e++) { const a = t[k + e] * 3, b = t[k + (e + 1) % 3] * 3; for (const w of [0, .33, .67]) put(at[a] + (at[b] - at[a]) * w - neck[0], at[a + 1] + (at[b + 1] - at[a + 1]) * w, at[a + 2] + (at[b + 2] - at[a + 2]) * w - neck[2]); }
  for (let c = 0; c < AROUND; c++) { let last = 0; for (let r = rows - 1; r >= 0; r--) { const i = r * AROUND + c; last = far[i] = far[i] || last * .985; } } // below its hem hair hangs on, slowly closer
  return { low, rows, far, high, neck };
}

// Moves the points of the hair that lie inside the hood on to its outside, in place.
export function overHood(hair, hood) {
  const { low, rows, far, high, neck } = hood, get = (r, c) => far[Math.min(rows - 1, Math.max(0, r)) * AROUND + c % AROUND];
  for (let i = 0; i < hair.length; i += 3) {
    const y = hair[i + 1], x = hair[i] - neck[0], z = hair[i + 2] - neck[2], r = Math.hypot(x, z), a = (Math.atan2(x, z) / Math.PI / 2 + 1) * AROUND % AROUND, c = Math.floor(a), f = a - c, rim = high[c] * (1 - f) + high[(c + 1) % AROUND] * f;
    if (!(y < rim + ABOVE) || r < 1e-4) continue;
    const v = (Math.min(y, rim) - low) / STEP, b = Math.floor(v), g = v - b, out = (get(b, c) * (1 - f) + get(b, c + 1) * f) * (1 - g) + (get(b + 1, c) * (1 - f) + get(b + 1, c + 1) * f) * g;
    const to = out + GAP + Math.min(.02, Math.max(0, r - .07) * .3); if (to <= r) continue; // strands keep their order, the outer ones stay outside
    const k = 1 + (to / r - 1) * smooth(rim + ABOVE, rim, y); hair[i] = neck[0] + x * k; hair[i + 2] = neck[2] + z * k;
  }
  return hair;
}
