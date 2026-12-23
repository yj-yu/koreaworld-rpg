// Stroke lettering for place names. Each syllable sits in a unit cell, y up.
const circle = (x, y, r) => Array.from({ length: 9 }, (_, i) => [x + Math.cos(i / 4 * Math.PI) * r, y + Math.sin(i / 4 * Math.PI) * r]);
const G = {
  국: [[[.2, .9], [.8, .9], [.8, .66]], [[.08, .54], [.92, .54]], [[.5, .54], [.5, .36]], [[.2, .26], [.8, .26], [.8, 0]]],
  제: [[[.05, .85], [.5, .85]], [[.28, .85], [.05, .25]], [[.28, .6], [.5, .25]], [[.5, .52], [.67, .52]], [[.67, .95], [.67, .05]], [[.88, 1], [.88, 0]]],
  시: [[[.33, .9], [.33, .65], [.05, .2]], [[.33, .65], [.62, .2]], [[.84, 1], [.84, 0]]],
  장: [[[.08, .92], [.6, .92]], [[.34, .92], [.08, .5]], [[.34, .74], [.6, .5]], [[.78, 1], [.78, .42]], [[.78, .72], [.97, .72]], circle(.5, .18, .17)],
};
/** put(x, y) maps lettering metres to the sign plane; stroke(p, q) draws one bar. */
export function hangul(text, size, put, stroke, gap = .22) {
  const total = text.length * size + (text.length - 1) * size * gap;
  [...text].forEach((ch, i) => {
    const x0 = -total / 2 + i * size * (1 + gap);
    for (const line of G[ch]) for (let k = 0; k + 1 < line.length; k++) stroke(put(x0 + line[k][0] * size, line[k][1] * size), put(x0 + line[k + 1][0] * size, line[k + 1][1] * size));
  });
}
