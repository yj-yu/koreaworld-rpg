// 응급실에서 내는 돈(원): 응급의료기관 등급과 증상의 무게로 가른다. 큰 병원 카드(interact/city-interact.js)와 응급실 방(life/er-room.js)이 같이 쓴다.
//   2024-09-13부터 권역응급의료센터의 경증(KTAS 4)과 비응급(5), 지역응급의료센터의 비응급 환자는 진료비의 90 %를 낸다. 6세 미만, 임신부, 산정특례도 같다(보건복지부).
//   평균: 권역 13만 -> 22만 원, 지역센터 6만 -> 10만 원(보건복지부, 뉴시스 2024-09-11). 그 뒤의 수가 인상은 넣지 않음. 지역응급의료기관은 90 %가 아니라 예전 비율 그대로, 4만 원은 추정.
//   단순화: 가벼운 증상은 모두 비응급(KTAS 5)으로, 무거운 증상도 예전 평균(본인부담 50~60 %)으로 본다. 실제 병원비는 검사에 따라 크게 다르다. 6세 미만의 무거운 증상은 외래처럼 70 %.
//   의료급여는 1종으로 보아 외래 정액(hospital-tier.js)만, 비응급이면 응급의료관리료 전액을 더 낸다.
//   응급의료관리료 = 점수(2026년판 수가책) x 병원 점수 단가(2026년 83.8원, 2027년 84.7원). 기관 평가에 따른 ±10 %는 넣지 않음. 응급의료시설은 응급의료기관이 아니라 받지 않는다.
import { SHARE, tierOf } from './hospital-tier.js';
import { gameNow } from './game-day.js';
export const VISIT_ER = '응급실 진료 (가벼운 증상, 본인부담 추정)';
export const GRADES = ['권역응급의료센터', '지역응급의료센터', '지역응급의료기관', '응급의료시설'];
export const USUAL = [130000, 60000, 40000, 40000], MILD = [220000, 100000, 40000, 40000];
export const POINTS = [871.43, 763.13, 308.01, 0], UNIT = [['2026-01-01', 83.8], ['2027-01-01', 84.7]];
/** 등급 번호(1~4)나 이름을 1~4로. 모르면 3(지역응급의료기관) */
export const gradeNo = g => GRADES[g - 1] ? +g : GRADES.findIndex(k => String(g || '').includes(k)) + 1 || 3;
/** 응급의료관리료(원, 10원 단위) */
export const careFee = (grade, t = gameNow()) => { const d = new Date(t + 9 * 36e5).toISOString().slice(0, 10), u = UNIT.findLast(r => r[0] <= d) ?? UNIT[0]; return Math.round(POINTS[gradeNo(grade) - 1] * u[1] / 10) * 10; };
/** 응급실 본인부담금. mild: 가벼운 증상, name: 병원 이름(의료급여 정액), age를 모르면 어른 */
export function erWon(grade, { mild = false, age, aid = false, name = '', t = gameNow() } = {}) {
  const i = gradeNo(grade) - 1;
  if (aid) return SHARE.aid[tierOf(name, t)] + (mild ? careFee(i + 1, t) : 0);
  if (mild && i < 2) return MILD[i];
  return Math.floor(USUAL[i] * (age < SHARE.babyAge ? SHARE.baby : 1) / 100) * 100;
}
const plain = s => String(s ?? '').split('@')[0].replace(/\s|학교/g, '');
/** 카드를 연 병원의 등급: 가까운 거점 가운데 이름이 같은 곳(1.2 km 안), 없으면 250 m 안의 가장 가까운 곳. 자료에 없으면 상급종합은 지역센터, 나머지는 지역기관으로 어림 */
export function gradeAt(name, x, z, bases = [], t = gameNow()) {
  const n = plain(name), L = bases.map(b => [Math.hypot(b.x - x, b.z - z), b]).filter(b => b[0] < 1200).sort((a, b) => a[0] - b[0]);
  const hit = L.find(([, b]) => n && plain(b.name) === n) ?? L.find(([d]) => d < 250);
  return hit ? gradeNo(hit[1].grade) : tierOf(name, t) === 'tertiary' ? 2 : 3;
}
