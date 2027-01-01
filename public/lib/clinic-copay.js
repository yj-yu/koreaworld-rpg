// 동네의원과 한의원 외래 본인부담금(원). 총진료비를 먼저 셈하고 나이와 자격에 따른 몫을 낸다.
//   의원: 늘 처음 온 환자로 보고 진찰만 받음(단순화). 초진 진찰료 2026년 18,840원, 2027년 21,210원(건강보험정책심의위원회 2026-10-28 의결, 2027년 1월부터).
//   add: 토요일(동네의원은 오전도), 일요일, 공휴일, 평일 18시~다음 날 9시에 더 붙는 돈. 2026년 4,470원(토요일 초진 총진료비 23,310원, 데일리팜). 2027년은 같은 비율로 어림(추정)
//   한의원: 초진 진찰료 2026년 15,860원, 2027년 16,640원(한의신문)에 침(경혈침술 한 부위)을 더함. 침은 33.94점(서울특별시한의사회 2020년 안내)
//     x 한의원 종별가산 1.15 x 점수 단가 104.3원, 107.3원(국민건강보험공단)이고, 점수가 그 뒤 바뀌었을 수 있음(추정). 가산은 진찰료의 30 %로 어림(추정). 추나는 chuna.js
import { dayType } from './shop-hours.js';
import { gameNow } from './game-day.js';
export const KMED_EXAM = [{ from: '2026-01-01', fee: 15860, add: 4760 }, { from: '2027-01-01', fee: 16640, add: 4990 }], NEEDLE = [4070, 4190];
export const CLINIC = {
  '진료 받기 (본인부담금)': [{ from: '2026-01-01', fee: 18840, add: 4470 }, { from: '2027-01-01', fee: 21210, add: 5030 }],
  '침 치료 (본인부담금)': KMED_EXAM.map((r, i) => ({ ...r, fee: r.fee + NEEDLE[i] })),
};
// 65세 이상 노인외래정액제: 총진료비가 이 값 이하면 [정액] 또는 비율. 1만 5천 원 이하 1,500원, 2만 원까지 10 %, 2만 5천 원까지 20 %, 그 위는 30 %. 2027년에 구간을 바꾼다는 발표는 찾지 못함
export const ELDER = { age: 65, flat: [15000, 1500], steps: [[20000, .1], [25000, .2]] };
// rate: 의원 외래 본인부담 30 %, 6세 미만은 그 70 %(시민 나이는 해로만 알아 1세 미만 5 %는 넣지 않음). aid: 의료급여 수급자는 의원에서 1,000원
export const COPAY = { rate: .3, babyAge: 6, baby: .21, aid: 1000, night: [18, 9] };
const kstDay = t => new Date(t + 9 * 36e5).toISOString().slice(0, 10);
/** 그날 값이 든 줄. rows: from 차례로 놓인 표 */
export const feeRow = (rows, t = gameNow()) => { const d = kstDay(t); return rows && (rows.findLast(r => r.from <= d) ?? rows[0]); };
export const clinicFee = (name, t) => feeRow(CLINIC[name], t);
/** 가산이 붙는 때인가. h: 게임 시각, day: 'wd' | 'sat' | 'rest' */
export const clinicExtra = (h, day) => day !== 'wd' || h >= COPAY.night[0] || h < COPAY.night[1];
/** 총진료비에서 환자가 내는 몫, 버림 전(다른 몫과 더할 때 씀) */
export function copayRaw(total, age, aid = false) {
  if (aid) return COPAY.aid;
  let rate = age < COPAY.babyAge ? COPAY.baby : COPAY.rate;
  if (age >= ELDER.age) {
    if (total <= ELDER.flat[0]) return ELDER.flat[1];
    rate = ELDER.steps.find(([to]) => total <= to)?.[1] ?? COPAY.rate;
  }
  return Math.round(total * rate);
}
/** 환자가 내는 돈. 100원 아래는 버린다 */
export const copayOf = (total, age, aid) => Math.floor(copayRaw(total, age, aid) / 100) * 100;
/** 메뉴 이름의 본인부담금, 의원 진료가 아니면 null. age를 모르면 어른으로 본다 */
export function clinicWon(name, { age, aid = false, h = 12, t = gameNow(), day = dayType(t) } = {}) {
  const f = clinicFee(name, t);
  return f ? copayOf(f.fee + (clinicExtra(h, day) ? f.add : 0), age, aid) : null;
}
