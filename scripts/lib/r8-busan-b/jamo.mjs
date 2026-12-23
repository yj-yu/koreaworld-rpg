// Stroke lettering for any Korean place name, composed from jamo. Units of one syllable cell, y up.
const O = Array.from({ length: 9 }, (_, i) => [.5 + Math.cos(i / 4 * Math.PI) * .5, .5 + Math.sin(i / 4 * Math.PI) * .5]);
const C = {
  ㄱ: [[[0, 1], [1, 1], [.92, 0]]], ㄴ: [[[0, 1], [0, 0], [1, 0]]], ㄷ: [[[1, 1], [0, 1], [0, 0], [1, 0]]],
  ㄹ: [[[0, 1], [1, 1], [1, .5], [0, .5], [0, 0], [1, 0]]], ㅁ: [[[0, 0], [0, 1], [1, 1], [1, 0], [0, 0]]],
  ㅂ: [[[0, 1], [0, 0], [1, 0], [1, 1]], [[0, .5], [1, .5]]], ㅅ: [[[.5, 1], [.5, .7], [0, 0]], [[.5, .7], [1, 0]]], ㅇ: [O],
  ㅈ: [[[0, 1], [1, 1]], [[.5, 1], [.5, .6], [0, 0]], [[.5, .6], [1, 0]]], ㅌ: [[[1, 1], [0, 1], [0, 0], [1, 0]], [[0, .5], [.9, .5]]],
  ㅊ: [[[.35, 1.08], [.65, 1.08]], [[0, .86], [1, .86]], [[.5, .86], [.5, .5], [0, 0]], [[.5, .5], [1, 0]]], ㅍ: [[[0, 1], [1, 1]], [[0, 0], [1, 0]], [[.3, 1], [.3, 0]], [[.7, 1], [.7, 0]]],
  ㅎ: [[[.3, 1.05], [.7, 1.05]], [[0, .8], [1, .8]], O.map(([x, y]) => [.18 + x * .64, y * .62])],
};
const V = { ㅏ: 'v+', ㅐ: 'w+', ㅑ: 'v++', ㅓ: 'v-', ㅔ: 'w-', ㅕ: 'v--', ㅣ: 'v', ㅗ: 'h+', ㅛ: 'h++', ㅜ: 'h-', ㅡ: 'h', ㅘ: 'h+v+', ㅝ: 'h-v-' };
const FIRST = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', MID = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ', LAST = ' ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ';

function syllable(ch) {
  const n = ch.codePointAt(0) - 0xac00, a = FIRST[Math.floor(n / 588)], m = MID[Math.floor(n % 588 / 28)], f = LAST[n % 28], v = V[m], out = [];
  if (!C[a] || !v || (f !== ' ' && !C[f])) throw Error(`no strokes for ${ch}`);
  const y0 = f === ' ' ? 0 : .4, H = 1 - y0, put = (k, x, y, w, h) => C[k].forEach(l => out.push(l.map(([u, t]) => [x + u * w, y + t * h])));
  if (v[0] === 'h') {
    const both = v.length > 2 && v.includes('v'), w = both ? .62 : .92, y = y0 + H * .2, up = v.startsWith('h+') ? 1 : -1, legs = v === 'h' ? [] : v === 'h++' ? [.32, .68] : [.5];
    put(a, both ? .06 : .2, y0 + H * .46, both ? .46 : .6, H * .52); out.push([[.02, y], [.02 + w, y]]);
    for (const q of legs) out.push([[.02 + w * q, y], [.02 + w * q, y + up * H * .2]]);
    if (both) { out.push([[.84, 1], [.84, y0]]); out.push(v.endsWith('+') ? [[.84, y0 + H * .55], [1, y0 + H * .55]] : [[.66, y0 + H * .36], [.84, y0 + H * .36]]); }
  } else {
    const left = v.includes('-'), dbl = v[0] === 'w', x = dbl ? .7 : .8;
    put(a, .04, y0 + H * .16, left ? .42 : .5, H * .76); out.push([[x, 1], [x, y0]]); if (dbl) out.push([[.93, 1], [.93, y0]]);
    const ys = v.length === 3 ? [.66, .38] : v.length === 2 ? [.52] : [];
    for (const q of ys) out.push([[left ? x - .2 : x, y0 + H * q], [left ? x : dbl ? .93 : .98, y0 + H * q]]);
  }
  if (f !== ' ') put(f, .22, 0, .62, .3);
  return out;
}
/** Lettering on a plane. at(x, y) maps metres (x centred, y from the base line) to a point; quad draws one flat bar. */
export function lettering(b, text, size, at, hex, { weight = .12, gap = .2, bucket = 0 } = {}) {
  const step = size * (1 + gap), total = text.length * step - size * gap, h = size * weight / 2;
  [...text].forEach((ch, i) => { if (ch === ' ') return; for (const line of syllable(ch)) for (let k = 0; k + 1 < line.length; k++) {
    const [p, q] = [line[k], line[k + 1]].map(([x, y]) => [-total / 2 + i * step + x * size, y * size]), l = Math.hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / l * h, (q[1] - p[1]) / l * h];
    b.pushQuad(bucket, at(p[0] - u[0] - u[1], p[1] - u[1] + u[0]), at(q[0] + u[0] - u[1], q[1] + u[1] + u[0]), at(q[0] + u[0] + u[1], q[1] + u[1] - u[0]), at(p[0] - u[0] + u[1], p[1] - u[1] - u[0]), hex);
  } });
  return total;
}
