// 초, 중, 고 자녀의 사교육비: 같은 크기의 가구라도 학교에 다니는 아이가 있는 집은 학원비를 더 쓴다.
//   2025년 초중고사교육비조사(교육부, 국가데이터처 2026-03-12). 학생 한 명의 한 달 값이고, 방학에도 같다고 본다(단순화).
//   학교급: 참여율 84.4, 73.0, 63.0 %, 참여 학생 평균 51.2만, 63.2만, 79.3만 원. 전체 75.7 %, 60.4만 원.
//   가구 소득(세전, 만 원) 구간: 참여율과 전체 학생 평균(만 원). 참여 학생 평균은 둘을 나눈 값이다.
//   소득과 학교급은 서로 곱한다(표에 둘을 겹친 값이 없어 추정).
//   퍼짐 SD: 안 받는 학생 24.3, 20만 원 미만 13.0, 100만 원 이상 11.6 %에서 로그정규로 셈하면 전체 .82. 소득과 학교급으로 갈리는 몫을 뺀 .72는 추정.
//   지역 AREA(전체 학생 평균, 만 원): 서울 66.3, 경기 49.9, 세종 45.8, 부산 45.6, 대구 44.7, 전남 30.9는 발표 값. 인천, 광주, 대전, 울산은 광역시 평균 43.6,
//     나머지 도는 전국 평균에서 위의 값을 빼고 어림한 36(추정). 소득이 높은 곳이 많이 쓰는 몫은 소득 구간이 이미 보므로, 지역은 제곱근만큼만 움직인다(추정).
//   평균 가구의 소비지출(god/body.js hhSpend)에는 사교육비가 이미 들어 있다. TUTOR_IN_SPEND: 자녀가 있는 집의 생활비 가운데 그 몫, 서울 거리 시민으로 잰 값(추정).
//   한 집의 사교육비는 세전 소득의 40 %를 넘지 않게 둔다(추정).
//   단순화: 자녀는 한 명으로 세므로(god/body.js familyOf) 둘 이상인 집은 적게 나온다. 유치원생과 재수생은 조사에 없어 뺀다.
import { propRank } from './kr-paycheck.js';

export const LEVEL = [{ from: 7, join: .844, man: 51.2 }, { from: 13, join: .73, man: 63.2 }, { from: 16, join: .63, man: 79.3 }], END = 19;
export const ALL = { join: .757, man: 60.4, each: 45.8 };
// [소득 상한(만 원), 참여율, 전체 학생 평균(만 원)]
export const INCOME = [[300, .528, 19.2], [400, .642, 25.3], [500, .71, 33.6], [600, .749, 40.5], [700, .789, 46.3], [800, .831, 53], [Infinity, .849, 66.2]];
export const AREA = { seoul: 66.3, gangnam: 66.3, gyeonggi: 49.9, sejong: 45.8, busan: 45.6, daegu: 44.7, incheon: 43.6, gwangju: 43.6, daejeon: 43.6, ulsan: 43.6, jeonnam: 30.9, national: 45.8 };
export const AREA_REST = 36, SD = .72, INCOME_CAP = .4, TUTOR_IN_SPEND = .034;

/** 자녀 나이의 학교급. 초, 중, 고가 아니면 null */
export const levelOf = age => age >= END ? null : LEVEL.findLast(l => age >= l.from) ?? null;
const bandOf = incomeMan => INCOME.find(r => incomeMan < r[0]) ?? INCOME[INCOME.length - 1];
/** 학원에 다닐 확률 */
export const joinRate = (level, incomeMan) => Math.min(.97, level.join * bandOf(incomeMan)[1] / ALL.join);
/** 다니는 학생의 평균(만 원) */
export function meanOf(level, incomeMan, regionId) {
  const [, join, each] = bandOf(incomeMan);
  return level.man * (each / join / ALL.man) * Math.sqrt((AREA[regionId] ?? AREA_REST) / ALL.each);
}
/** 한 달 사교육비(원), 집마다 고정. kid: 자녀 나이(없으면 -1), income: 가구의 한 달 세전 소득(원) */
export function tutoring(kid, income, regionId, seed = '') {
  const level = levelOf(kid), man = income / 1e4;
  if (!level || !(man > 0) || propRank('tutor' + seed) >= joinRate(level, man)) return 0;
  const z = Math.sqrt(-2 * Math.log(1 - propRank('tutorA' + seed))) * Math.cos(2 * Math.PI * propRank('tutorB' + seed));
  const won = meanOf(level, man, regionId) * Math.exp(SD * Math.max(-2.5, Math.min(2.5, z)) - SD * SD / 2);
  return Math.round(Math.min(won, man * INCOME_CAP)) * 1e4;
}
