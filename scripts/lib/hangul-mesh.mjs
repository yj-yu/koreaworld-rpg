// Korean sign letters as flat strokes for GLB signs: 15 to 25 triangles a
// syllable, square gothic with round ieung. `f(u, y, d)` is a wall frame of
// honam-kit.mjs; a curved sign can pass its own frame.
import { addQuad } from './honam-kit.mjs';

// Strokes in a unit box, y up: [x0, y0, x1, y1]; 'o' is a ring over the box.
const C = {
  ㄱ: [[0, 1, 1, 1], [1, 1, 1, 0]], ㄴ: [[0, 1, 0, 0], [0, 0, 1, 0]], ㄷ: [[0, 1, 1, 1], [0, 1, 0, 0], [0, 0, 1, 0]],
  ㄹ: [[0, 1, 1, 1], [1, 1, 1, .5], [0, .5, 1, .5], [0, .5, 0, 0], [0, 0, 1, 0]], ㅁ: [[0, 1, 1, 1], [1, 1, 1, 0], [0, 0, 1, 0], [0, 1, 0, 0]],
  ㅂ: [[0, 1, 0, 0], [1, 1, 1, 0], [0, .5, 1, .5], [0, 0, 1, 0]], ㅅ: [[.5, 1, 0, 0], [.5, .8, 1, 0]], ㅇ: ['o'],
  ㅈ: [[0, 1, 1, 1], [.5, 1, 0, 0], [.5, .7, 1, 0]], ㅊ: [[.3, 1, .7, 1], [0, .72, 1, .72], [.5, .72, 0, 0], [.5, .5, 1, 0]],
  ㅋ: [[0, 1, 1, 1], [1, 1, 1, 0], [0, .52, 1, .52]], ㅌ: [[0, 1, 1, 1], [0, .5, 1, .5], [0, 1, 0, 0], [0, 0, 1, 0]],
  ㅍ: [[0, 1, 1, 1], [.28, 1, .28, 0], [.72, 1, .72, 0], [0, 0, 1, 0]], ㅎ: [[.3, 1, .7, 1], [0, .76, 1, .76], ['o', .14, 0, .86, .56]],
};
// Doubled letters and clusters are two letters side by side.
const PAIR = { ㄲ: 'ㄱㄱ', ㄸ: 'ㄷㄷ', ㅃ: 'ㅂㅂ', ㅆ: 'ㅅㅅ', ㅉ: 'ㅈㅈ', ㄳ: 'ㄱㅅ', ㄵ: 'ㄴㅈ', ㄶ: 'ㄴㅎ', ㄺ: 'ㄹㄱ', ㄻ: 'ㄹㅁ', ㄼ: 'ㄹㅂ', ㄽ: 'ㄹㅅ', ㄾ: 'ㄹㅌ', ㄿ: 'ㄹㅍ', ㅀ: 'ㄹㅎ', ㅄ: 'ㅂㅅ' };
for (const [k, [p, q]] of Object.entries(PAIR)) C[k] = [[p, 0], [q, .6]].flatMap(([c, o]) => C[c].map(s => s === 'o' ? ['o', o, 0, o + .4, 1] : s[0] === 'o' ? ['o', o + s[1] * .4, s[2], o + s[3] * .4, s[4]] : [o + s[0] * .4, s[1], o + s[2] * .4, s[3]]));
// Vowels: right part (tall stem in a unit box) and lower part.
const R = {
  ㅏ: [[.2, 1, .2, 0], [.2, .52, 1, .52]], ㅑ: [[.2, 1, .2, 0], [.2, .66, 1, .66], [.2, .38, 1, .38]], ㅓ: [[.9, 1, .9, 0], [0, .52, .9, .52]],
  ㅕ: [[.9, 1, .9, 0], [0, .66, .9, .66], [0, .38, .9, .38]], ㅣ: [[.6, 1, .6, 0]], ㅒ: [[.1, 1, .1, 0], [.9, 1, .9, 0], [.1, .66, .9, .66], [.1, .38, .9, .38]], ㅐ: [[.1, 1, .1, 0], [.9, 1, .9, 0], [.1, .52, .9, .52]],
  ㅔ: [[.45, 1, .45, 0], [1, 1, 1, 0], [-.1, .52, .45, .52]], ㅖ: [[.45, 1, .45, 0], [1, 1, 1, 0], [-.1, .66, .45, .66], [-.1, .38, .45, .38]],
};
const L = {
  ㅗ: [[0, 0, 1, 0], [.5, 0, .5, 1]], ㅛ: [[0, 0, 1, 0], [.32, 0, .32, 1], [.68, 0, .68, 1]], ㅜ: [[0, 1, 1, 1], [.5, 1, .5, 0]],
  ㅠ: [[0, 1, 1, 1], [.32, 1, .32, 0], [.68, 1, .68, 0]], ㅡ: [[0, .5, 1, .5]],
};
const MIX = { ㅘ: 'ㅗㅏ', ㅙ: 'ㅗㅐ', ㅚ: 'ㅗㅣ', ㅝ: 'ㅜㅓ', ㅞ: 'ㅜㅔ', ㅟ: 'ㅜㅣ', ㅢ: 'ㅡㅣ' };
const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ', JONG = ' ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ';

// Strokes of one syllable in a unit square, ends at stroke centres.
export function syllable(ch) {
  const n = ch.codePointAt(0) - 0xac00;
  if (!(n >= 0 && n < 11172)) throw new Error('Not a Korean syllable: ' + ch);
  const c = CHO[Math.floor(n / 588)], v = JUNG[Math.floor(n % 588 / 28)], j = JONG[n % 28], out = [];
  const put = (list, x0, y0, x1, y1) => {
    if (!list) throw new Error('No strokes for a letter of ' + ch);
    for (const s of list) {
      if (s === 'o') out.push(['o', x0, y0, x1, y1]);
      else if (s[0] === 'o') out.push(['o', x0 + s[1] * (x1 - x0), y0 + s[2] * (y1 - y0), x0 + s[3] * (x1 - x0), y0 + s[4] * (y1 - y0)]);
      else out.push([x0 + s[0] * (x1 - x0), y0 + s[1] * (y1 - y0), x0 + s[2] * (x1 - x0), y0 + s[3] * (y1 - y0)]);
    }
  };
  const fin = j !== ' ', y0 = fin ? .44 : .06;
  const two = 'ㅐㅒㅔㅖ'.includes(v);
  if (R[v]) { put(C[c], two ? .06 : .1, y0 + (fin ? .06 : .14), two ? .46 : .54, .9); put(R[v], two ? .64 : .7, fin ? .4 : 0, two ? .96 : .94, .98); }
  else if (L[v]) { put(C[c], .2, fin ? .66 : .48, .8, .94); put(L[v], .04, fin ? .4 : .08, .96, fin ? .54 : .34); }
  else { const [low, right] = MIX[v]; put(C[c], .12, fin ? .68 : .54, .54, .92); put(L[low], .04, fin ? .42 : .14, .62, fin ? .56 : .38); put(R[right], .76, fin ? .4 : 0, .96, .98); }
  if (fin) put(C[j], .2, .04, .84, .28);
  return out;
}

// Centred line of letters: `size` is the height, `w` the stroke width.
export function signText(b, f, text, u, y, size, { d = .02, hex = 0xf2efe6, bucket = 0, w = .105, gap = .12, wide = .92 } = {}) {
  const adv = c => (c === ' ' ? .4 : wide + gap) * size, total = [...text].reduce((a, c) => a + adv(c), 0) - gap * size, t = w / 2;
  let x = u - total / 2;
  for (const c of text) {
    if (c !== ' ') {
      const at = (a, q) => f(x + a * wide * size, y + q * size, d);
      for (const s of syllable(c)) {
        if (s[0] === 'o') {
          const [, a0, b0, a1, b1] = s, cx = (a0 + a1) / 2, cy = (b0 + b1) / 2, rx = (a1 - a0) / 2, ry = (b1 - b0) / 2, n = 10;
          const p = (i, e) => { const q = i / n * 2 * Math.PI; return at(cx + Math.cos(q) * (rx + e), cy + Math.sin(q) * (ry + e)); };
          for (let i = 0; i < n; i++) addQuad(b, p(i, -t), p(i, t), p(i + 1, t), p(i + 1, -t), hex, bucket);
          continue;
        }
        let [x0, y0, x1, y1] = s;
        if (x1 < x0) [x0, y0, x1, y1] = [x1, y1, x0, y0];
        if (y0 === y1) addQuad(b, at(x0 - t, y0 - t), at(x1 + t, y0 - t), at(x1 + t, y0 + t), at(x0 - t, y0 + t), hex, bucket);
        else if (x0 === x1) { const lo = Math.min(y0, y1) - t, hi = Math.max(y0, y1) + t; addQuad(b, at(x0 - t, lo), at(x0 + t, lo), at(x0 + t, hi), at(x0 - t, hi), hex, bucket); }
        else { // slanted leg of siot, jieut, chieut, cut level at both ends
          const k = t * Math.hypot(x1 - x0, y1 - y0) / Math.abs(y1 - y0), up = y1 > y0;
          const lo = up ? [x0, y0] : [x1, y1], hi = up ? [x1, y1] : [x0, y0];
          addQuad(b, at(lo[0] - k, lo[1] - t), at(lo[0] + k, lo[1] - t), at(hi[0] + k, hi[1]), at(hi[0] - k, hi[1]), hex, bucket);
        }
      }
    }
    x += adv(c);
  }
  return total;
}
