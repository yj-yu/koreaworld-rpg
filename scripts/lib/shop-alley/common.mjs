// 소품이 함께 쓰는 색(선형)과 부품. 밤에 스스로 빛나는 색은 rooftop-props-meta.json frag가 색과 높이로 고르므로 GLOW 값 그대로 쓴다.
import { rng, shade, mix, bush, shrubby } from '../../../public/props/shop-alley-kit.js';
export const GLOW = {
  window: [.9, .76, .43],      // 높이 2.2~5.25 m, 따뜻한 창과 등
  white: [.86, .93, .97],      // 1.55~5.65 m, 흰 채널 글자와 LED 선
  teal: [.05, .56, .52],       // 1.55~5.65 m, 청록 간판 띠
  shelf: [.9, .79, .6],        // 0.45~2.55 m, 냉장고와 진열장 안
};
export const C = {
  steel: [.5, .51, .515], alu: [.33, .335, .34], dark: [.035, .037, .04], iron: [.075, .078, .084], black: [.014, .015, .017],
  glass: [.05, .1, .13], granite: [.41, .395, .37], granite2: [.33, .318, .3], concrete: [.36, .352, .335], brick: [.27, .108, .066], mortar: [.36, .29, .24],
  paper: [.76, .75, .71], leaf: [.075, .17, .04], leaf2: [.12, .24, .06], box: [.062, .088, .026], conifer: [.036, .064, .03], soil: [.05, .035, .024], terra: [.42, .16, .085], wood: [.24, .115, .05], wood2: [.31, .16, .075],
};
/** 가로 줄눈: 앞면 위 얇은 띠 */
export function courses(k, x0, x1, ys, z, c, h = .012) { for (const y of ys) k.plate(x0, x1, y - h / 2, y + h / 2, z, c); }
/** 바닥 가까이 어둡게(때와 그늘). 밝은 발광색은 건드리지 않는다 */
export function ground(k, y0 = 0, h = .5, f = .78) { k.tone((c, p) => Math.min(...c) > .5 ? c : shade(c, f + (1 - f) * Math.max(0, Math.min(1, (p[1] - y0) / h)))); }
export const range = (n, f) => [...Array(n)].map((_, i) => f(i));
export { mix, shade, rng, bush, shrubby };
