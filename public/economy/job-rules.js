// 알바(단시간, 하루 근로)의 실제 노동 규칙 (12차 비평, public/economy/economy.js 가 쓴다)
//   근로기준법 제64조: 15세 미만은 일할 수 없다 (취직인허증 예외는 다루지 않음, 단순화)
//   근로기준법 제70조: 18세 미만은 밤 10시부터 아침 6시까지 일할 수 없다 (본인 동의와 장관 인가 예외는 다루지 않음)
//   청소년 보호법 제29조: 19세 미만은 청소년 고용금지업소에서 일할 수 없다. 업소는 간판 이름으로 가린다 (추정: 이름에 드러나지 않는 곳은 못 가림)
//   근로기준법 제54조: 4시간 일하면 30분, 8시간이면 1시간 이상 쉬는 시간 (임금 없음)
//   고용보험: 하루 일하는 사람도 실업급여 보험료 근로자 몫 0.9%를 뗀다. 65세 뒤에 새로 일하는 사람은 빼고 (여기서는 65세 이상이면 뗌 없음, 단순화)
//   소득세: 일용근로소득은 하루 15만 원까지 공제라 이 놀이의 4시간 알바에는 세금이 없다
//   밤 근무 가산 50%는 다섯 사람 이상 일하는 곳만이라 동네 가게 알바에는 넣지 않았다 (단순화)
export const MIN_AGE = 15, NIGHT_AGE = 18, VENUE_AGE = 19, NIGHT = [22, 6], EI_RATE = 0.009, EI_MAX_AGE = 65;
export const BANNED_VENUE = /노래방|노래연습|코인노래|노래타운|뮤직타운|PC방|피씨방|PC카페|게임존|주점|호프|포차|술집|이자카야|와인바|칵테일|소주|맥주|막걸리|요리주점|(?:^|\s)(?:바|BAR)$|유흥|단란|모텔|호텔|여관|여인숙|게스트하우스|만화카페|만화방|비디오|DVD|무인텔|성인/i;
export const breakMin = hours => (hours >= 8 ? 60 : hours >= 4 ? 30 : 0);
/** 근무가 시계에서 차지하는 시간 (일한 시간 + 쉬는 시간) */
export const span = hours => hours + breakMin(hours) / 60;
const inNight = (a, b) => { for (let t = a; t < b - 1e-9; t = Math.floor(t + 1)) { const h = ((t % 24) + 24) % 24; if (h >= NIGHT[0] || h < NIGHT[1]) return true; } return false; };
/** 그 나이에 이 가게에서 start 시에 시작하는 hours 시간 근무를 할 수 없는 까닭: 'child', 'venue', 'night', 없으면 '' (나이를 모르면 어른으로 본다) */
export function barred(age, name, start, hours) {
  if (!(age >= 0)) return '';
  if (age < MIN_AGE) return 'child';
  if (age < VENUE_AGE && BANNED_VENUE.test(String(name || ''))) return 'venue';
  if (age < NIGHT_AGE && inNight(start, start + span(hours))) return 'night';
  return '';
}
/** 고용보험료 근로자 몫 (10원 아래 버림) */
export const insurance = (gross, age) => (age >= EI_MAX_AGE ? 0 : Math.floor(gross * EI_RATE / 10) * 10);
