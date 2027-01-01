// Original stroke lettering for Korean signs, composed from letter parts. A syllable sits in a unit cell, y up.
const C = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', V = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ', T = ' ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ';
const ring = (x, y, r, n = 8) => Array.from({ length: n + 1 }, (_, i) => [x + Math.cos(i / n * 2 * Math.PI) * r, y + Math.sin(i / n * 2 * Math.PI) * r]);
const L = {
  ㄱ: [[[0, 1], [1, 1], [.85, 0]]], ㄴ: [[[0, 1], [0, 0], [1, 0]]], ㄷ: [[[1, 1], [0, 1], [0, 0], [1, 0]]], ㄹ: [[[0, 1], [1, 1], [1, .5], [0, .5], [0, 0], [1, 0]]],
  ㅁ: [[[0, 1], [1, 1], [1, 0], [0, 0], [0, 1]]], ㅂ: [[[0, 1], [0, 0], [1, 0], [1, 1]], [[0, .5], [1, .5]]], ㅅ: [[[.5, 1], [.45, .6], [0, 0]], [[.47, .6], [1, 0]]], ㅇ: [ring(.5, .5, .48)],
  ㅈ: [[[.05, 1], [.95, 1]], [[.5, 1], [.45, .55], [0, 0]], [[.47, .55], [1, 0]]], ㅊ: [[[.35, 1.15], [.65, 1.15]], [[.05, .85], [.95, .85]], [[.5, .85], [.45, .5], [0, 0]], [[.47, .5], [1, 0]]],
  ㅋ: [[[0, 1], [1, 1], [.85, 0]], [[0, .55], [.93, .55]]], ㅌ: [[[1, 1], [0, 1], [0, 0], [1, 0]], [[0, .5], [.95, .5]]], ㅍ: [[[0, 1], [1, 1]], [[.28, 1], [.28, 0]], [[.72, 1], [.72, 0]], [[0, 0], [1, 0]]], ㅎ: [[[.35, 1.12], [.65, 1.12]], [[0, .82], [1, .82]], ring(.5, .32, .32)],
};
const fit = (k, x, y, w, h) => { const two = { ㄲ: 'ㄱ', ㅆ: 'ㅅ', ㄸ: 'ㄷ', ㅃ: 'ㅂ', ㅉ: 'ㅈ' }[k]; return two ? [...fit(two, x, y, w * .46, h), ...fit(two, x + w * .54, y, w * .46, h)] : L[k].map(l => l.map(([a, b]) => [x + a * w, y + b * h])); };
export function syllable(ch) {
  const n = ch.codePointAt(0) - 0xac00; if (n < 0 || n > 11171) return [];
  const c = C[n / 588 | 0], v = V[(n % 588) / 28 | 0], t = T[n % 28].trim(), y0 = t ? .42 : 0, H = 1 - y0, out = [];
  const flat = 'ㅗㅛㅜㅠㅡ'.includes(v), up = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅣ'.includes(v);
  if (up) {
    const two = 'ㅐㅒㅔㅖ'.includes(v), X = two ? .7 : .8; out.push(...fit(c, .04, y0 + H * .16, two ? .44 : .52, H * .72)); out.push([[X, 1], [X, y0]]);
    const m = y0 + H * .5, d = 'ㅑㅒㅕㅖ'.includes(v) ? [m - H * .13, m + H * .13] : [m];
    if ('ㅏㅐㅑㅒ'.includes(v)) for (const q of d) out.push([[X, q], [two ? .92 : .98, q]]);
    if ('ㅓㅔㅕㅖ'.includes(v)) for (const q of d) out.push([[X - .2, q], [X, q]]);
    if (two) out.push([[.92, 1], [.92, y0]]);
  } else {
    const w = flat ? 0 : .22; out.push(...fit(c, .2 - w * .6, y0 + H * .5, .6 - w * .3, H * .44));
    const below = 'ㅜㅠㅝㅞㅟ'.includes(v), bar = y0 + H * (below ? .32 : .08); out.push([[.02, bar], [flat ? .98 : .74, bar]]);
    const xs = 'ㅛㅠ'.includes(v) ? [.36, .64] : 'ㅡㅢ'.includes(v) ? [] : [flat ? .5 : .38]; for (const x of xs) out.push(below ? [[x, bar], [x, y0]] : [[x, bar], [x, bar + H * .3]]);
    if (!flat) { out.push([[.86, 1], [.86, y0]]); if ('ㅘㅙ'.includes(v)) out.push([[.86, y0 + H * .5], [1, y0 + H * .5]]); if ('ㅝㅞ'.includes(v)) out.push([[.7, y0 + H * .18], [.86, y0 + H * .18]]); }
  }
  if (t && L[t]) out.push(...fit(t, .18, .02, .64, .3));
  if (ch !== ' ' && t && !L[t]) for (const [k, x] of [[({ ㄳ: 'ㄱ', ㄵ: 'ㄴ', ㄶ: 'ㄴ', ㄺ: 'ㄹ', ㄻ: 'ㄹ', ㄼ: 'ㄹ', ㅀ: 'ㄹ', ㅄ: 'ㅂ' })[t] || 'ㄹ', .1]]) out.push(...fit(k, x, .02, .36, .3));
  return out;
}
/* Write text on a sign of a Site, centred at (x, y) on the plane z, facing +z. size is the letter height, w the stroke. */
export function write(s, text, x, y, z, size, color, { w = size * .11, gap = .16, glow = false, wide = .92 } = {}) {
  const step = size * (wide + gap), n = [...text].length, x0 = x - (n * step - size * gap) / 2;
  [...text].forEach((ch, i) => { for (const line of syllable(ch)) for (let k = 0; k + 1 < line.length; k++) {
    const P = q => [x0 + i * step + q[0] * size * wide, y - size / 2 + q[1] * size], a = P(line[k]), b = P(line[k + 1]), d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / d * w / 2, uy = (b[1] - a[1]) / d * w / 2;
    const A = [a[0] - ux * .8, a[1] - uy * .8], B = [b[0] + ux * .8, b[1] + uy * .8];
    s.face([[A[0] + uy, A[1] - ux, z], [B[0] + uy, B[1] - ux, z], [B[0] - uy, B[1] + ux, z], [A[0] - uy, A[1] + ux, z]], color, { glow });
  } });
}
