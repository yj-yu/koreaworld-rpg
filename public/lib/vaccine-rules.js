// 병의원 예방접종: 누가 무료(국가예방접종)이고, 아니면 얼마를 내며, 몇 번을 얼마 만에 맞는가. 맞은 기록은 vaccine-log.js.
//   나이는 국가예방접종처럼 태어난 해로 가른다(생일을 몰라 그해에서 나이를 뺀 해로 봄, 단순화). 임신부, 만성질환, 시설 거주자 대상은 알 수 없어 넣지 않음
//   독감: 2026-2027절기 생후 6개월~14세(2012년생부터), 65세 이상 무료, 2026-09-21~2027-04-30(질병관리청 예방접종도우미). 2027년 예산으로 다음 절기부터 15세까지.
//     65세 이상은 나이에 따라 10월에 차례로 시작하는데 한 날(10월 12일)로 둠(단순화). 처음 맞는 9세 미만의 두 번 접종은 넣지 않음
//   코로나19: 65세 이상 무료, 2027-06-30까지(서울시 안내). 65세 미만의 유료 접종은 넣지 않음
//   폐렴구균: 65세 이상 평생 한 번 무료. 2026년 23가 다당백신, 2027년부터 단백결합백신. 이미 맞은 사람이 새 백신을 다시 맞는지는 발표를 찾지 못해 다시 맞지 않는 것으로 봄(추정)
//   HPV: 2026년 여성 2008~2014년생, 저소득층 여성 1999~2007년생, 남성 2014년생 무료(4가). 2027년 여성 12~26세 모두, 남성 12~13세, 9가(2027년 예산, 국회 의결).
//     새해 시작 달은 발표를 찾지 못해 1월 1일로, 태어난 해는 2026년의 범위를 한 해씩 옮겨 봄(추정). 15세 전에 시작하면 6개월 간격 두 번, 그 뒤로는 0, 2, 6개월 세 번
//   대상포진: 50세 이상, 재조합 백신 두 번(2~6개월 간격). 지자체의 어르신 지원은 넣지 않음
//   파상풍(Tdap): 어른은 10년마다. 어린이 정기 접종은 만 0~2세, 4~6세, 11~12세에 있고 한 해 한 번으로 묶음(단순화)
//   값: 심평원 비급여 공개(2026-11-30, 병원급)의 가운데 값. 독감은 제품별 가운데 값 3만~4만 원의 가운데. 동네 의원은 다를 수 있음(추정). Tdap은 2021년 의원 평균 36,157원에서 어림(추정)
export const VAX = {
  flu: '독감 예방접종', covid: '코로나19 예방접종', pneumo: '폐렴구균 예방접종', hpv: 'HPV 예방접종',
  zoster: '대상포진 예방접종 (재조합 백신)', tdap: '파상풍 예방접종 (Tdap)', child: '어린이 정기 예방접종',
};
export const VAX_WON = { flu: 35000, hpv: 217000, zoster: 250000, tdap: 40000 };
const ELDER = 65, HPV_TO = 26;
// 절기: 시작 'MM-DD', 이듬해 끝, 65세 이상 시작
export const SEASON = { flu: { from: '09-21', to: '04-30', elder: '10-12' }, covid: { from: '10-12', to: '06-30', elder: '10-12' } };
const yearOf = day => +day.slice(0, 4);
/** 그날이 든 절기의 첫날 'YYYY-MM-DD'. 절기가 아니면 null */
export function seasonStart(id, day) {
  const { from, to } = SEASON[id], md = day.slice(5), y = yearOf(day);
  return md >= from ? `${y}-${from}` : md <= to ? `${y - 1}-${from}` : null;
}
/** 그해 HPV 무료 대상인가. turning: 그해에 되는 나이 */
export function hpvFree(year, turning, female, aid) {
  if (year >= 2027) return female ? turning >= 12 && turning <= HPV_TO + 1 : turning >= 12 && turning <= 13;
  return female ? turning >= 12 && turning <= (aid ? HPV_TO + 1 : 18) : turning === 12;
}
/** 무료 독감 접종 대상인가. start: 절기의 첫날 */
export function fluFree(start, born, day) {
  const y = yearOf(start), turning = y - born;
  return turning <= (y >= 2027 ? 15 : 14) || turning >= ELDER && day >= `${y}-${SEASON.flu.elder}`;
}
/** 접종 횟수와 간격(날). begun: 첫 접종 때 나이 */
export function courseOf(id, begun) {
  if (id === 'zoster') return { doses: 2, gaps: [60] };
  if (id === 'hpv') return begun < 15 ? { doses: 2, gaps: [180] } : { doses: 3, gaps: [60, 120] };
  return { doses: 1, gaps: [] };
}
/** 이 사람이 그날 내는 돈(원, 무료면 0). 맞을 대상이 아니면 null. age를 모르면 어른으로 보고 나이를 가리는 접종은 빼 둔다 */
export function vaccineWon(id, day, { age, female = false, aid = false } = {}) {
  const year = yearOf(day), known = age >= 0;
  if (id === 'flu') { const s = seasonStart(id, day); return s ? known && fluFree(s, year - age, day) ? 0 : VAX_WON.flu : null; }
  if (id === 'tdap') return !known || age >= 19 ? VAX_WON.tdap : null;
  if (!known) return null;
  if (id === 'covid') { const s = seasonStart(id, day); return s && yearOf(s) - (year - age) >= ELDER ? 0 : null; }
  if (id === 'pneumo') return age >= ELDER ? 0 : null;
  if (id === 'child') return age <= 2 || age >= 4 && age <= 6 || age === 11 || age === 12 ? 0 : null;
  if (id === 'zoster') return age >= 50 ? VAX_WON.zoster : null;
  if (id === 'hpv') return hpvFree(year, age, female, aid) ? 0 : age >= 12 && age <= HPV_TO ? VAX_WON.hpv : null;
  return null;
}
