// 큰 병원(종합병원, 상급종합병원) 외래: 이름으로 등급을 알고, 처음 온 날 진찰만 받은 값(원)을 셈한다. 동네의원은 clinic-copay.js.
//   초진 진찰료 2026년 종합 19,470원, 상급종합 21,440원(의학 신문 보도). 2027년은 상대가치 2 % 인상에 병원 점수 단가 83.8원 -> 84.7원을 곱해 어림(추정).
//   본인부담(국민건강보험법 시행령 별표 2): 상급종합은 진찰료 전액, 종합병원은 50 %(읍면 45 %는 넣지 않음, 단순화). 6세 미만은 그 70 %. 65세 정액제는 없음.
//   의료급여는 1종으로 보아 상급종합 2,000원, 종합 1,500원. 상급종합은 의뢰서가 없어도 진찰만 받으면 같은 값(진찰료 전액).
import { gameNow } from './game-day.js';
export const VISIT = '외래 진료 (큰 병원, 본인부담 추정)';
export const FEES = [
  { from: '2026-01-01', general: 19470, tertiary: 21440 },
  { from: '2027-01-01', general: 20070, tertiary: 22100 },
];
export const SHARE = { general: .5, tertiary: 1, baby: .7, babyAge: 6, aid: { general: 1500, tertiary: 2000 } };
// 외래 접수: 평일 낮만(추정, 병원마다 다름). 밤과 쉬는 날은 응급실만
export const OUTPATIENT = [9, 17];
export const outpatientOpen = (h, day) => day === 'wd' && h >= OUTPATIENT[0] && h < OUTPATIENT[1];

// 상급종합병원(보건복지부 지정): 5기 2024~2026년 47곳, 6기 2027~2029년 47곳. 이름은 빈칸과 '학교'를 뺀 앞부분으로 견준다(강동경희대, 용인세브란스, 세종충남대는 다른 병원)
const STAY = '강북삼성|건국대|경희대|고려대구로|삼성서울|서울대|(연세대|연대|신촌)?세브란스|서울아산|중앙대|고려대안암|(가톨릭대)?서울성모|한양대|(가톨릭대)?인천성모|순천향대(부속)?부천|(가천대)?길|인하대|(가톨릭대)?성빈센트|고려대안산|분당서울대|아주대|한림대(평촌)?성심|원주세브란스기독|충북대|단국대|충남대|건양대|원광대|전북대|전남대|조선대|경북대|계명대동산|대구가톨릭대|영남대|칠곡경북대|동아대|부산대|양산부산대|(인제대)?부산백|울산대|경상국립대|삼성창원';
export const TERTIARY = [
  { from: '2024-01-01', re: new RegExp(`^((${STAY}|강남세브란스|이대목동|이화여대(부속)?목동|강릉아산|화순전남대|고신대복음)병원|경희의료원)`) },
  { from: '2027-01-01', re: new RegExp(`^((${STAY}|(가톨릭대)?의정부성모|제주대|순천향대(부속)?천안|(차의과학대|차의과대)?분당차|(인제대)?해운대백)병원|경희의료원)`) },
];
// 이름에 대학병원, 종합병원, 의료원이 없는 종합병원(서울 간판에 있는 곳 위주)
const GENERAL = /^((가톨릭대)?(은평|여의도|부천)성모|이대서울|(인제대)?(상계|일산)백|(국립)?경찰|서울적십자|(한림대)?(강남|강동)성심|보라매|중앙보훈|용인세브란스)병원/;
const compact = name => String(name ?? '').split('@')[0].replace(/\s|학교/g, '');
const kstDay = t => new Date(t + 9 * 36e5).toISOString().slice(0, 10);
const at = (rows, t) => { const d = kstDay(t); return rows.findLast(r => r.from <= d) ?? rows[0]; };
/** 이름만으로 큰 병원인가 (해가 바뀌어도 같음) */
export const bigHospital = name => { const n = compact(name); return GENERAL.test(n) || TERTIARY.some(r => r.re.test(n)); };
/** 'tertiary' 상급종합병원 | 'general' 종합병원과 이름을 모르는 큰 병원 */
export const tierOf = (name, t = gameNow()) => at(TERTIARY, t).re.test(compact(name)) ? 'tertiary' : 'general';
/** 큰 병원 외래에서 내는 돈, 다른 메뉴면 null. 100원 아래는 버린다. age를 모르면 어른 */
export function hospitalWon(menu, name, { age, aid = false, t = gameNow() } = {}) {
  if (menu !== VISIT) return null;
  const k = tierOf(name, t);
  if (aid) return SHARE.aid[k];
  return Math.floor(Math.round(at(FEES, t)[k] * SHARE[k] * (age < SHARE.babyAge ? SHARE.baby : 1)) / 100) * 100;
}
