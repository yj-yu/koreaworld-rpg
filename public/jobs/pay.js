// 근무마다의 보수 표(번들 밖, DOM 없음, tests/job-pay.mjs). 근무 모듈과 119 출동(carjack/carjack.js)이 부른다. 숫자는 이 파일에서만 고친다.
// 기준: 게임 하루는 36분이고 월세와 할부는 게임 30일에 한 번 낸다. 그래서 한 달은 노는 시간으로 18시간이고,
//   그 직업의 실제 한 달 실수령을 18시간으로 나눈 것이 한 시간 벌이다. 물가, 집값, 임금이 같은 한 달을 쓴다.
// 한 건의 보수 = 한 시간 벌이 x 그 일에 걸리는 시간. 멀리 가는 일은 그만큼 더 받고, 늑장을 부려도 더 받지는 않는다.
// 택시와 배달은 이 표를 쓰지 않는다: 손님이 내는 실제 요금 그대로다(quests/shift.js).
// One job pays the real monthly take-home of that work, spread over the 18 hours of play a game month lasts, for the time the job takes.
import { JOB } from '../quests/shift.js';

export const MONTH_H = 18; // 30일 x 36분 (life/own-rules.js MONTH, DAY_S)
// [세전 월급, 실수령] 만 원. 실수령은 lib/kr-paycheck.js netPay(40세)로 셈한 값이고 시험이 맞대어 본다.
//   fish    416: 연근해어선 선원 평균(2022 한국선원통계연보, 2021년). 업종별로 나눈 더 새로운 값은 찾지 못했다
//   tow     420: 추정. 견인차 기사만 따로 낸 통계를 찾지 못했다
//   bus     525: 서울 시내버스 기사 한 해 약 6,300만 원(2024년, 회사 쪽 집계 보도)
//   police, amb, fire 595: 공무원 전체 기준소득월액 평균(2026년 5월부터, 연금 계산 안내). 경찰과 소방만의 값이 아니다(추정)
//   metro   634: 서울교통공사 직원 평균 한 해 7,609만 원(채용 사이트의 2026년 기업 정보). 기관사만의 값이 아니다(추정)
//   ktx     750: 추정. 경력이 긴 기관사가 맡는 것으로 보고 지하철보다 높게 잡았다
//   air     790: 헬기 조종사 15년 차 한 해 약 9,500만 원(조종사 블로그의 어림, 추정)
//   pilot  1875: 국적 대형 항공사 기장 한 해 2억 1,000만 ~ 2억 4,000만 원(항공 매체 2026년 4월, 출처를 밝히지 않은 값이라 추정)
//   doctor 2095: 종합병원 의사 평균 한 해 2억 5,145만 원(보건의료인력 실태조사, 2023년)
//   football 1982: 2025 K리그1 국내 선수 평균 연봉 2억 3,781만 8천 원 / 12 (수당 포함, https://www.kleague.com/news_view.do?seq=93936)
//   baseball 1461: KBO 2026년 평균 연봉 1억 7,536만 원 / 12 (신인, 외국인, 아시아쿼터 제외, docs/KBO.md)
export const WAGE = {
  football: [1982, 1370],
  snow: [420, 363], // 게임 추정치, 환경미화원과 같은 시간당 보수
  baseball: [1461, 1043],
  sanitation: [420, 363], // 게임 추정치, 같은 1톤 차량을 운전하는 견인 근무 기준
  fish: [416, 359], aquaculture: [416, 359], tow: [420, 363], bus: [525, 444], police: [595, 492], amb: [595, 492], fire: [595, 492],
  metro: [634, 519], ktx: [750, 597], air: [790, 622], pilot: [1875, 1303], doctor: [2095, 1441],
};
/** 한 시간 놀며 일할 때의 벌이(원) */
export const hourly = role => WAGE[role][1] * 1e4 / MONTH_H;
// 평균 임금은 '일반' 등급이 쉬지 않고 일할 때(연속 최대)의 벌이로 맞춘다. 초보는 덜 받고 달인은 더 받는다
export const USUAL = 1 + JOB.comboMax * JOB.comboStep + 2 * JOB.rankPay;
/** sec초 걸리는 일 한 건의 기본 보수(원). 연속과 등급은 shift.js settle이 더한다 */
export const worth = (role, sec) => Math.round(hourly(role) * sec / 3600 / USUAL / 100) * 100;
/** 곧은 거리 m를 가는 시간(초). 길은 직선의 1.3배, 시내 주행 32 km/h, 사이렌을 켜면 43 km/h (추정) */
export const go = (m, v = 9) => m * 1.3 / v, SIREN = 12;

// ===== 일마다 걸리는 시간(초) =====
// 신고 사이의 기다림 58초(쉬는 14초와 신고 칸 75초를 셈한 평균), 지하철과 KTX는 시간표, 의사는 게임에서 잰 13초에 읽는 틈을 더한 값.
// 나머지는 규칙에 적힌 작업 시간에 걷고 세우는 시간을 어림해 더했다(추정)
const WAIT = 58;
export const SEC = {
  snow: () => 18, // 제설차 60 m 또는 눈삽 12 m에 걸리는 시간 추정
  // 경기 시간 추정. 타순이 한 바퀴 도는 대기와 수비 시간을 포함하고, 투수는 한 타자씩 센다.
  football: () => 60, // 직접 조작한 경기 시간 1분마다 정산
  baseball: kind => kind === 'bat' ? 130 : kind === 'pitch' ? 30 : 12,
  sanitation: () => 48, // 다음 배출지까지 운전, 하차, 봉투를 들어 뒤에 싣는 시간(추정)
  tow: m => WAIT + go(265) + 62 + go(m),              // 멈춘 차까지 평균 265 m(서울 세 곳에서 잼), 걸기와 내리기, 정비소까지 m
  battery: () => WAIT + go(265) + 30, flat: () => WAIT + go(265) + 34,
  hitrun: () => WAIT + 175, drunk: () => WAIT + 150, snatch: () => WAIT + 115, quarrel: () => WAIT + 70,
  escort: m => go(m, SIREN),                          // 내 순찰차로 경찰서까지
  amb: (a, b) => 20 + go(a, SIREN) + go(b, SIREN),    // 환자까지 a, 병원까지 b
  fire: m => 25 + go(m, SIREN),
  bus: m => 13 + go(m, 8),                            // 정류장 하나: 서 있는 시간과 다음 정류장까지
  doctor: () => 16,
  air: m => WAIT + 130 + m / 45,                      // 인계점과 병원에 내려앉고 환자를 싣는 시간, 날아가는 길 m
  pilot: () => 420,                                   // 탑승 주기 120초, 유도로, 이륙과 접근, 다음 편까지 걷기. 순항은 건너뛴다
  fish: () => 285,                                    // 부표 셋을 걷고 돌아와 다음 출항까지
  aquaculture: () => 56,                                // 양식 시작, 성장, 수확 한 순환의 게임 시간
  mate: () => 90,                                     // 친구가 먼저 해결한 신고에 함께 나간 몫
};
