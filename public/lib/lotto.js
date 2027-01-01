// 로또 6/45 (동행복권 판매 규칙과 당첨 확률)
// - 한 게임 1,000원, 한 사람이 한 번에 10만 원까지 (복권 및 복권기금법 시행령 구매 한도)
// - 추첨은 토요일 20:35 KST, 판매는 토요일 20:00부터 일요일 06:00까지 멈춤
// - 만 19세 미만에게 팔지 않음 (복권 및 복권기금법 5조)
// - 등수별 확률은 6/45 조합에서 정확히 나옴. 4등 5만 원, 5등 5천 원은 고정 금액,
//   1~3등은 회차마다 달라 최근 평균 수준을 넣은 추정값
// - 세금: 200만 원 이하 비과세, 3억 원까지 22%, 넘는 부분 33% (소득세법, 지방소득세 포함)
import { kstDate } from './kr-holidays.js';

const N = 8145060; // 45개 중 6개 조합 수
export const LOTTO = {
  price: 1000,
  limit: 100000,
  minAge: 19,
  // [등수, 확률, 당첨금(원), 추정 여부]: 5개+보너스 6, 5개 6x38, 4개 15x741, 3개 20x9139
  ranks: [
    [1, 1 / N, 2000000000, true],
    [2, 6 / N, 60000000, true],
    [3, 228 / N, 1500000, true],
    [4, 11115 / N, 50000, false],
    [5, 182780 / N, 5000, false]
  ]
};

const H = 36e5, DAY = 24 * H;

// 지금(t)이 판매 시간인지: 토 20:00 ~ 일 06:00 KST는 판매 중지
export function lottoOnSale(t = Date.now()) {
  const k = kstDate(t), h = ((t + 9 * H) % DAY) / H;
  return !((k.wd === 6 && h >= 20) || (k.wd === 0 && h < 6));
}

// t에 산 복권의 추첨 시각(다가오는 토요일 20:35 KST, epoch ms)
export function lottoDrawOf(t = Date.now()) {
  const k = kstDate(t), day0 = Math.floor((t + 9 * H) / DAY) * DAY - 9 * H;
  let add = (6 - k.wd + 7) % 7;
  const draw = day0 + add * DAY + 20 * H + 35 * 6e4;
  return draw > t ? draw : draw + 7 * DAY;
}

// 한 게임 결과: 0이면 꽝, 아니면 등수. rnd는 [0,1) 하나
export function lottoRank(rnd) {
  let acc = 0;
  for (const [r, p] of LOTTO.ranks) { acc += p; if (rnd < acc) return r; }
  return 0;
}

// 세후 당첨금
export function lottoNet(prize) {
  if (prize <= 2000000) return prize;
  const tax = Math.min(prize, 3e8) * 0.22 + Math.max(0, prize - 3e8) * 0.33;
  return Math.round(prize - tax);
}

export const lottoPrize = r => LOTTO.ranks.find(x => x[0] === r)?.[2] ?? 0;
