// Boards at the gates of the national parks: when one may set out today, whether trails are shut in the fire season. They stand beside the visitor centres and
//   entrances that are modelled already (data/world-static.json, npark-*; middle and radius below are copied from there, checked by tests/mountain-peaks.mjs).
//   ESTIMATE: where on the forecourt the board stands. It only informs: nobody is stopped.
import { panel } from './signs.js';
import { notice } from './facts.js';
import { entry, mayStart, parkClosed } from './season.js';
const { sin, cos, PI, abs } = Math;
export const GATES = [
  ['seoraksan-sogongwon', '설악산', 38.173942, 128.487045, 8], ['jirisan-baekmudong', '지리산', 35.3585584, 127.6796133, 19], ['odaesan-woljeongsa', '오대산', 37.72422, 128.598744, 20], ['chiaksan-guryong', '치악산', 37.40572, 128.04589, 17],
  ['taebaeksan-danggol', '태백산', 37.11854, 128.94964, 17], ['sobaeksan-huibang', '소백산', 36.916173, 128.4562306, 16], ['woraksan-songgye', '월악산', 36.86762, 128.08777, 16], ['songnisan-beopjusa', '속리산', 36.538994, 127.830459, 6],
  ['gyeryongsan-donghaksa', '계룡산', 36.356803, 127.232486, 36], ['deogyusan-gucheondong', '덕유산', 35.900758, 127.775191, 24], ['naejangsan-naejangsa', '내장산', 35.487932, 126.907462, 28], ['gayasan-baekundong', '가야산', 35.800031, 128.140863, 16],
  ['juwangsan-daejeonsa', '주왕산', 36.396789, 129.145967, 13], ['gyeongju-namsan-samneung', '경주', 35.79744, 129.209134, 53], ['wolchulsan-cheonhwang', '월출산', 34.775103, 126.721731, 36], ['mudeungsan-jeungsimsa', '무등산', 35.134055, 126.956517, 25],
  ['palgongsan-donghwasa', '팔공산', 35.984858, 128.699263, 17], ['byeonsanbando-naesosa', '변산반도', 35.612263, 126.589465, 22], ['hallyeohaesang-mireuksan', '한려해상', 34.8214493, 128.4146567, 20],
].map(([k, name, lat, lon, off]) => ({ k, name, lat, lon, off }));
/** s: a gate with x, z and day { m, d } */
export function* gate(s, env, out) {
  const { H } = env; for (let i = 0; i < 48; i++) {
    const a = i * 2.4, d = s.off + 2.5 + i * .35, x = s.x + sin(a) * d, z = s.z + cos(a) * d; yield;
    if (abs(H(x + 1, z) - H(x - 1, z)) + abs(H(x, z + 1) - H(x, z - 1)) > .8 || !env.free(x, z, 1.3)) continue;
    const n = notice({ park: 1 }, s.day), y = H(x, z);
    out.marker = { gate: s.name, x, y, z };
    panel(out, x, y, z, a, 1.9, 1.05, .9, [[s.name + ' 국립공원', .13], ...n.rows], { edge: n.warn ? [.74, .13, .1] : [.13, .35, .24], roof: true }); return;
  }
}
/** What the board says when it is read at hour h: a Korean sentence and what fills it in */
export function reading(day, h) {
  const shut = parkClosed(day), e = entry(day), o = { a: e.open, b: e.last };
  if (shut) return ['산불조심기간({from} ~ {to})이라 닫힌 탐방로가 많아요. 라이터와 버너는 가져갈 수 없어요.', shut];
  return mayStart(day, h) ? ['지금 입산할 수 있어요. 새벽 {a}시부터 들어갈 수 있고, 구간에 따라 낮 12시에서 오후 5시 사이에 닫혀요.', o] : ['지금은 입산 시간이 아니에요. 새벽 {a}시부터 들어갈 수 있어요.', o];
}
