// The rhythm patterns (jangdan) of the stages and who strikes them when. Pure. A rhythm is a fact of tradition, there is no melody and no recording here.
//   n: small beats in one round, beats: the small beats on which the main beats begin, small: seconds of a small beat.
//   Strokes per small beat (1 is the first): J both sides of the janggu together, K its deep side, D its bright side, R a roll on it; Q kkwaenggwari, q the
//   same lightly, B barrel drum, G the large gong.
// Sources (Encyclopedia of Korean Culture): chilchae 36/8 as 3 2 3 2 3 3 3 2 3 2 2 3 3 2 with seven strokes of the large gong, for marching and for coiling
//   up (E0008519, E0066291); samchae or jajinmori 12/8, strongest at the second third of the third beat (E0048087, koreascience JAKO197754058411193);
//   hwimori, in farmers' bands two small beats to each of four (E0065831); taryeong strokes on 1, 4, 6, 7, 9 and 12 (E0048356).
//   Gutgeori "deong gideok kung deoreoreo, kung gideok kung deoreoreo" (Wikipedia, Traditional Korean rhythm), a main beat at 60 to 70 a minute,
//   jajinmori 80 to 110 (m.cafe.daum.net/kbmsf/HlPB/27). ESTIMATED: the strokes of gong and barrel drum between the main ones, the tempo of chilchae.
const starts = groups => { let at = 1; return groups.map(g => (at += g) - g); };
const CHILCHAE = [3, 2, 3, 2, 3, 3, 3, 2, 3, 2, 2, 3, 3, 2], C = starts(CHILCHAE);

export const JANGDAN = {
  chilchae: { n: 36, beats: C, small: .118, J: C.filter((_, i) => !(i % 2)), K: C.filter((_, i) => i % 2), D: C.filter((_, i) => i % 2).map(a => a + 1), Q: C, q: C.map(a => a + 1), B: C.filter((_, i) => !(i % 2)), G: C.filter((_, i) => !(i % 2)) },
  samchae: { n: 12, beats: [1, 4, 7, 10], small: .195, J: [1], K: [4, 7, 10], D: [3, 6, 8, 12], Q: [1, 4, 7, 10], q: [3, 6, 9, 11, 12], B: [1, 4, 7, 10], G: [1] },
  hwimori: { n: 8, beats: [1, 3, 5, 7], small: .142, J: [1, 3], K: [5, 7], D: [6, 8], Q: [1, 3, 5, 7], q: [6, 8], B: [1, 3, 5, 7], G: [1] },
  gutgeori: { n: 12, beats: [1, 4, 7, 10], small: .31, J: [1], K: [4, 7, 10], D: [3, 9], R: [5, 11], Q: [1, 7], q: [3, 4, 9, 10], B: [1, 4, 7, 10], G: [1] },
  taryeong: { n: 12, beats: [1, 4, 7, 10], small: .235, J: [1, 7], D: [4, 6, 9, 12], q: [6, 12], B: [1, 7], G: [1] },
};
const VOICE = { J: ['janggu', 'chae'], K: ['janggu'], D: ['chae'], R: ['chae'], Q: ['kkwaenggwari'], q: ['kkwaenggwari'], B: ['buk'], G: ['jing'] };
const LOUD = { J: .75, K: .5, D: .45, R: .3, Q: .34, q: .14, B: .55, G: .5 };
const SIGNS = Object.keys(VOICE);

/** small beat and round at second t: { round, at (0 to n), beat: main beats since the start, with its share } */
export function phase(name, t, out = {}) {
  const j = JANGDAN[name], u = Math.max(0, t) / j.small, a = u % j.n;
  let i = j.beats.length - 1;
  while (i > 0 && a < j.beats[i] - 1) i--;
  const from = j.beats[i] - 1, to = i + 1 < j.beats.length ? j.beats[i + 1] - 1 : j.n;
  out.round = Math.floor(u / j.n);
  out.at = a;
  out.beat = out.round * j.beats.length + i + (a - from) / (to - from);
  return out;
}
/** calls strike(sign, seconds from t0) for each stroke in [t0, t1) */
export function strokes(name, t0, t1, strike) {
  const j = JANGDAN[name];
  for (let k = Math.ceil(t0 / j.small - 1e-9); k * j.small < t1 - 1e-9; k++) {
    const at = ((k % j.n) + j.n) % j.n + 1;
    for (const sign of SIGNS) if (j[sign]?.includes(at)) strike(sign, k * j.small - t0);
  }
}
/** how far the hand that plays one of these signs has gone down: 1 at the stroke, 0 in between */
export function hit(name, signs, t) {
  const j = JANGDAN[name], u = t / j.small, a = ((u % j.n) + j.n) % j.n;
  let best = 0;
  for (const s of signs) {
    const list = j[s];
    if (!list) continue;
    for (const b of list) { let d = a - (b - 1); if (d < -j.n / 2) d += j.n; else if (d > j.n / 2) d -= j.n; best = Math.max(best, d < 0 ? 1 + d / 1.1 : 1 - d / 1.7); }
  }
  return best;
}

const AHEAD = .12;
/** Plays the strokes a little ahead of time, so that the frame rate does not shake the rhythm */
export function createDrums(sound) {
  let act = '', done = 0;
  return {
    /** heard: which signs sound; loud: 0 to 1 at the player */
    step(key, name, t, loud, heard = SIGNS) {
      if (key !== act || t < done - AHEAD * 3 || t > done + 1) { act = key; done = t; }
      const to = t + AHEAD;
      strokes(name, done, to, (sign, s) => {
        if (!heard.includes(sign)) return;
        for (const v of VOICE[sign]) sound(v, loud * LOUD[sign], Math.max(0, done + s - t));
        if (sign === 'R') sound('chae', loud * LOUD.R * .7, Math.max(0, done + s - t) + JANGDAN[name].small * .5);
      });
      done = to;
    },
    stop() { act = ''; },
  };
}
