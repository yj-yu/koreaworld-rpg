// Where the water of three landmark models falls, in the frame of the model (metres, +y up): the plan lines are those of the scripts that made the models,
//   scripts/blender/gen_hero_waterfall_cheorwon_jiktang.py, gen_hero_waterfall_yangyang_osaek_jujeongol.py and scripts/lib/r5-parks/yongchu.mjs.
// Figures: Jiktang 80 m wide and 3 m high (twig24.com 15 October 2026, the source of the model), Yongso falls about 6 m by world-of-waterfalls.com, about 10 m by
//   the Korea Tourism Organization. For Yongchu no height is given in two places, so none is told.
// ESTIMATED: depth of the sheet before the rock, spray, foam, how much of the lip runs dry between rains, thickness of the ice.
const { min, max, cos, floor, sqrt } = Math;

// the smooth noise of the model script, so that the sheet follows the broken lip of the model
function lattice(i, j) {
  let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) + 1013904223 | 0;
  n = Math.imul(n ^ n >>> 13, 1274126177);
  return ((n ^ n >>> 16) & 65535) / 65535;
}
function noise(x, y) {
  const [i, j] = [floor(x), floor(y)];
  const [u, v] = [x - i, y - j].map(t => t * t * (3 - 2 * t));
  return (lattice(i, j) * (1 - u) + lattice(i + 1, j) * u) * (1 - v) + (lattice(i, j + 1) * (1 - u) + lattice(i + 1, j + 1) * u) * v;
}

const LINE = [[-36, 32], [-30, 27], [-24, 23], [-13, 20.4], [1.5, 24], [13, 19], [25, 13], [33, 13.5], [41, 16]];
/** z of the basalt lip of Jiktang at x */
export function jiktangLip(x) {
  x = min(41, max(-36, x));
  const i = max(1, LINE.findIndex(p => x <= p[0]));
  const [[a, p], [b, q]] = [LINE[i - 1], LINE[i]];
  const t = (x - a) / (b - a);
  return p + (q - p) * t * t * (3 - 2 * t) - 1.8 + 1.3 * (noise(x * .33, 4) - .5) + .9 * (noise(x * .9, 8) - .5);
}
const LIP = 3.95;
const POOL = .95;
/** one stretch of the wide step between x0 and x1 */
function stretch(x0, x1) {
  const [mid, w] = [(x0 + x1) / 2, (x1 - x0) / 2];
  const at = (u, t) => {
    const x = mid + u * w;
    return [x, LIP + .06 - (LIP - POOL) * t, jiktangLip(x) + .25 + 3.6 * t ** .22]; // just before the arched slabs of the model
  };
  return { h: LIP - POOL, w, at, cols: 16, mist: .38, foot: [mid, POOL + .17, at(0, 1)[2] + 1.2, w * 1.05, 3.6] };
}

// the slide of Yongchu, [height, x] from its foot up, as `run` in the script of its model
const RUN = [[1.4, 2.6], [2.8, 3], [4.2, 3.5], [5.3, 4.3], [5.95, 5.6]];
function slide(y) {
  const i = min(RUN.length - 1, max(1, RUN.findIndex(p => y <= p[0])));
  const [[a, p], [b, q]] = [RUN[i - 1], RUN[i]];
  return p + (q - p) * (y - a) / (b - a);
}

/** parts: as FALLS of public/nature/jeju-falls.js. frost: metres that a pillar of ice stands out. basin: day's share of water between rains */
export const FALLS = {
  jiktang: {
    bank: [48, 16], // dry ground on the east bank. The map puts all five pools in the river.
    // KMA monthly precipitation (mm), https://en.wikipedia.org/wiki/Cheorwon_County (1991 to 2020)
    rain: [18.2, 26.3, 30.8, 69, 102.4, 119, 400, 347.4, 121.2, 49.9, 48.1, 22.1],
    model: 'waterfall-cheorwon-jiktang', at: [38.209925, 127.266268], name: '직탕폭포', height: 105, basin: .72,
    parts: [[-35, -20], [-20, -5], [-5, 10], [10, 24], [24, 38]].map(q => stretch(...q)),
    facts: ['한탄강이 너비 약 80m, 높이 약 3m의 현무암 턱을 넘어 떨어져요', '검은 현무암 기둥인 주상절리가 강바닥을 가로질러 턱을 이뤄요'],
  },
  yongso: {
    // KMA monthly precipitation (mm), https://en.wikipedia.org/wiki/Sokcho (1991 to 2020). ESTIMATED: nearby coastal station for Osaek
    rain: [43.5, 45.9, 52.3, 73.3, 88.5, 119.5, 265.6, 298, 200.6, 87.9, 92, 40.1],
    model: 'waterfall-yangyang-osaek-jujeongol', at: [38.0844313, 128.4302428], name: '용소폭포', height: 420, basin: .5,
    parts: [{ h: 6, w: .75, cols: 8, mist: .4, foot: [-.75, .2, 3, 1.9, 1.9],
      // the jet of the model, a little nearer to the eye
      at: (u, t) => { const q = t ** .571; return [-1.495 + .35 * q ** .75 + u * (.5 + .5 * q), 6.1 - 6.05 * t, -.36 + 2.9 * sqrt(q) + .42 * cos(u * 1.5)]; } }],
    facts: ['설악산 남쪽 주전골의 붉은 화강암을 타고 물이 둥근 소로 떨어져요', '비가 온 뒤에는 물이 불고, 겨울에는 얼음 기둥이 돼요'],
  },
  yongchu: {
    // KMA monthly precipitation (mm), https://en.wikipedia.org/wiki/Cheongsong_County (2011 to 2020)
    rain: [16.8, 24.1, 46.4, 81.7, 56.7, 93.7, 196.6, 174.5, 137.6, 83.8, 37.6, 17.7],
    model: 'waterfall-cheongsong-yongchu', at: [36.399724, 129.164412], name: '주왕산 용추폭포', height: 260, basin: .45,
    // it slides out of a notch towards -x, so u runs along z
    parts: [{ h: 4.6, w: .4, cols: 6, mist: .3, foot: [2.2, 1.43, -4.6, 1.5, 1.4],
      at: (u, t) => { const y = 5.95 - 4.55 * t; return [slide(y) - .16, y + .05, -4.66 + u * (.27 + .2 * t)]; } }],
    facts: ['응회암 절벽 사이 좁은 틈으로 물이 미끄러져 내려와요', '주왕산 계곡을 오르면 처음 만나는 폭포예요'],
  },
};
