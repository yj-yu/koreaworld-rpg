// Insadong, rules only (no drawing, no page): the brush and its ink, carving and pressing a name seal, a hotteok that cools.
// Every number here is chosen by feel for a mouse or a finger, not measured.
const { min, max, hypot, exp, round, floor } = Math, clamp = (v, a = 0, b = 1) => min(b, max(a, v));

// ---- the brush. Lengths are shares of the sheet's height, time in seconds.
export const THICK = .092, THIN = .011, FAST = 1.5, REACH = 2.1;          // widest and thinnest line, the speed that gives the thinnest, how far one dip of ink carries
export function createBrush() {
  let ink = 1, w = 0, x = 0, y = 0, t = 0, down = false, held = 0;
  return {
    get ink() { return ink; }, get down() { return down; },
    dip() { ink = 1; },
    /** the tip touches the sheet */
    start(px, py, pt) { x = px; y = py; t = pt; down = true; held = 0; w = ink > .02 ? THICK * .34 : THIN; return { x, y, w, wet: ink }; },
    /** the tip moves (or waits: then the ink spreads). p: pressure of a pen 0..1, else null */
    move(px, py, pt, p = null) {
      if (!down) return null; const dt = max(.001, pt - t), d = hypot(px - x, py - y), v = d / dt; held = d < .002 ? held + dt : 0;
      const slow = 1 - clamp(v / FAST) ** .6, want = p == null ? THIN + (THICK - THIN) * slow : THIN + (THICK - THIN) * clamp(p * 1.15);
      w += (want - w) * (1 - exp(-dt * (want > w ? 6 : 16))); if (held > .25) w = min(THICK * 1.22, w + dt * .012 * ink);
      ink = max(0, ink - d / REACH * (.35 + .9 * w / THICK) - (held > 0 ? dt * .02 : 0)); x = px; y = py; t = pt;
      return { x, y, w: w * (.55 + .45 * clamp(ink * 5)), wet: ink };
    },
    end() { down = false; },
  };
}
/** Share of the hairs that still leave ink: all of them when wet, a few near the end (the white that flies through a dry stroke) */
export const hairs = wet => clamp(.06 + wet / .42);

// ---- keeping a sheet: strokes [[{x, y, w, wet}, ...], ...] as text, four letters a point
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', c64 = v => ABC[clamp(round(v * 63), 0, 63)];
export const MAX_POINTS = 700;
export function pack(strokes) {
  const n = strokes.reduce((s, q) => s + q.length, 0), step = max(1, n / MAX_POINTS);
  return strokes.map(q => { let out = '', next = 0; q.forEach((p, i) => { if (i < next && i !== q.length - 1) return; next = i + step; const x = clamp(p.x, 0, 1) * 1023 | 0, y = clamp(p.y, 0, 1) * 1023 | 0; out += ABC[x >> 4] + ABC[y >> 4] + ABC[(x & 15) | (y & 3) << 4] + ABC[y >> 2 & 3 | round(clamp(p.w / .12) * 15) << 2] + c64(p.wet); }); return out; }).filter(Boolean).join('.');
}
export function unpack(text) {
  return String(text || '').split('.').filter(Boolean).map(s => { const q = []; for (let i = 0; i + 4 < s.length; i += 5) { const [a, b, c, d, e] = [0, 1, 2, 3, 4].map(k => ABC.indexOf(s[i + k])); q.push({ x: (a << 4 | c & 15) / 1023, y: (b << 4 | (d & 3) << 2 | c >> 4) / 1023, w: (d >> 2) / 15 * .12, wet: e / 63 }); } return q; });
}
/** What the old master says to a sheet: a word about the hand, never a mark */
export function remark(strokes) {
  let len = 0, lo = 1, hi = 0, dry = 0, n = 0;
  for (const q of strokes) q.forEach((p, i) => { n++; if (i) len += hypot(p.x - q[i - 1].x, p.y - q[i - 1].y); if (i > 1 && i < q.length - 2) { lo = min(lo, p.w); hi = max(hi, p.w); } if (p.wet < .12) dry++; });
  if (len < .25) return 'empty'; if (dry > n * .4) return 'dry'; if (hi < THICK * .4) return 'thin'; if (hi - lo < THICK * .25) return 'even'; if (dry > n * .1) return 'flying'; return 'good';
}

// ---- the name seal: a square of GRID x GRID cells. want: cells of the letters as they print, cut: what the knife took away.
// The knife works on the stone, which shows everything the wrong way round.
export const GRID = 72;
export const face = () => new Uint8Array(GRID * GRID);
export const mirror = i => floor(i / GRID) * GRID + GRID - 1 - i % GRID;
/** The knife at x, y (0..1 on the stone) with radius r. Gives the number of fresh cells */
export function cut(cells, x, y, r = .024) {
  let n = 0; const R = r * GRID, cx = x * GRID, cy = y * GRID;
  for (let j = max(0, floor(cy - R)); j <= min(GRID - 1, cy + R); j++) for (let i = max(0, floor(cx - R)); i <= min(GRID - 1, cx + R); i++) { if (hypot(i + .5 - cx, j + .5 - cy) > R) continue; const k = mirror(j * GRID + i); if (!cells[k]) { cells[k] = 1; n++; } }
  return n;
}
/** done: share of the letters that is cut, slips: share of the rest that was hit */
export function carved(cells, want) { let a = 0, b = 0, c = 0, d = 0; for (let i = 0; i < want.length; i++) if (want[i]) { a++; b += cells[i]; } else { c++; d += cells[i]; } return { done: a ? b / a : 0, slips: c ? d / c : 0 }; }
export const READY = .7;
export function packSeal(cells) { let s = ''; for (let i = 0; i < cells.length; i += 6) { let v = 0; for (let k = 0; k < 6; k++) v |= (cells[i + k] || 0) << k; s += ABC[v]; } return s; }
export function unpackSeal(s) { const c = face(); if (typeof s !== 'string' || s.length !== Math.ceil(c.length / 6)) return null; for (let i = 0; i < c.length; i++) c[i] = ABC.indexOf(s[i / 6 | 0]) >> i % 6 & 1; return c; }
/** Four letters for the square, read from the top right down and then left. Three letters of a name are filled up with 인 (seal) */
export function letters(name) { const s = [...String(name || '').replace(/[^가-힣]/g, '')].slice(0, 4); if (!s.length) return ['인', '사', '동', '인']; if (s.length === 1) return s; if (s.length === 3) s.push('인'); return s; }
/** How a print comes out after pressing for so many seconds: cover 0..1 of the red, blur 0..1 */
export function press(sec) { const cover = clamp(.25 + sec / .55 * .75), blur = clamp((sec - 1.3) / 1.4); return { cover, blur, word: cover < .8 ? 'faint' : blur > .25 ? 'blurred' : 'clean' }; }

// ---- hotteok: straight from the plate, sugar syrup inside. Degrees of the syrup.
export const HOT = 84, BURN = 62, COLD = 34, BITES = 5;
/** out: air temperature, still: standing (one blows on it then) */
export const cool = (deg, dt, out = 5) => out + (deg - out) * exp(-dt / 60);
export const blow = deg => max(BURN - 9, deg - 7.5);
export const bite = deg => deg > BURN ? 'burn' : deg < COLD ? 'cold' : 'good';
