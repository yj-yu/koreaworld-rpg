// 치과 외래에서 내는 돈(원): 스케일링, 충치 충전, 레진 충전. 늘 처음 온 환자로 보고 진찰료와 치료비를 더해 셈함(단순화). 동네의원은 clinic-copay.js.
//   exam: 치과 초진 진찰료 2026년 16,840원, 2027년 17,590원(치의신보 2026-11-04)
//   scale: 전악 치석제거 434.71점 x 2026년 점수 단가 101.1원 = 43,940원
//   fill: 아말감이나 글래스아이오노머 한 면. 18,000원은 치과 안내의 2024년 어림값(추정)
//   resin: 광중합형 복합레진 한 면. 2026년 환자 부담 24,300원을 30 %로 되돌린 81,000원에서 진찰료를 뺌(추정)
//   2027년 치료비는 치과 단가가 2.4 % 오른다고 보고 어림(추정: 초진 진찰료 인상분에서 상대가치 2 %를 뺀 몫)
//   밤, 토요일, 휴일 가산은 진찰료에만, 의원과 같은 비율로 붙임(추정)
// 건강보험이 되는 때: 스케일링은 만 19세 이상, 해마다 1월 1일부터 12월 31일까지 한 번. 레진은 영구치만이라 6세부터 12세까지, 2027년 1월부터 13세까지(덴탈아리랑).
//   잇몸 치료에 딸린 치석제거는 나이와 횟수 제한이 없지만 넣지 않음(단순화)
// 비급여 값: 스케일링 5만~8만 원의 가운데, 레진은 심평원 공개 자료 한 면 중앙값 10만 원(2026-11-20, 병원급이라 동네 치과와 다를 수 있음, 추정)
import { CLINIC, COPAY, clinicExtra } from './clinic-copay.js';
import { dayType } from './shop-hours.js';
import { gameDay, gameNow, realKey } from './game-day.js';
export const DENT = { scale: '스케일링 (건강보험 한 해 한 번, 본인부담금)', scaleOut: '스케일링 (비급여)', fill: '충치 치료 (본인부담금)', resin: '레진 충전 (건강보험, 본인부담금)', resinOut: '레진 충전 (비급여)' };
export const FEES = [
  { from: '2026-01-01', exam: 16840, scale: 43940, fill: 18000, resin: 64160, resinTo: 12 },
  { from: '2027-01-01', exam: 17590, scale: 44990, fill: 18430, resin: 65700, resinTo: 13 },
];
export const OUT = { [DENT.scaleOut]: 65000, [DENT.resinOut]: 100000 };
// 본인부담률: 치과의원 30 %, 치과병원 40 %(읍면 35 %는 넣지 않음, 단순화). 의료급여는 1종으로 보아 1,000원, 1,500원
export const RATE = { clinic: COPAY.rate, hospital: .4, aid: { clinic: COPAY.aid, hospital: 1500 }, scaleAge: 19, resinAge: 6 };
export const SCALE_KEY = 'seoulworld-rpg.scaling.v1';
const [doctor] = Object.values(CLINIC)[0], EXTRA = doctor.add / doctor.fee;
const feeAt = t => { const d = realKey(t); return FEES.findLast(r => r.from <= d) ?? FEES[0]; };
const tierOf = shop => /치과\s?(대학)?(교)?(부속)?\s?병원/.test(String(shop ?? '').split('@')[0]) ? 'hospital' : 'clinic';
/** 치과 메뉴면 환자가 내는 돈(100원 아래 버림), 아니면 null. shop: 간판 이름, age를 모르면 어른 */
export function dentalWon(name, shop, { age, aid = false, h = 12, t = gameNow(), day = dayType(t) } = {}) {
  if (OUT[name]) return OUT[name];
  const k = ['scale', 'fill', 'resin'].find(x => DENT[x] === name);
  if (!k) return null;
  const f = feeAt(t), tier = tierOf(shop);
  if (aid) return RATE.aid[tier];
  const total = f[k] + f.exam * (clinicExtra(h, day) ? 1 + EXTRA : 1);
  return Math.floor(Math.round(total * RATE[tier] * (age < COPAY.babyAge ? COPAY.baby / COPAY.rate : 1)) / 100) * 100;
}
const read = () => { try { const o = JSON.parse(localStorage.getItem(SCALE_KEY)); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch { return {}; } };
const yearOf = today => +today.slice(0, 4);
/** 이 사람(id)이 올해 건강보험으로 스케일링을 받을 수 있는가. 해가 바뀌면 다시 된다 */
export const scaleLeft = (id, age, today = gameDay()) => !(age < RATE.scaleAge) && read()[id] !== yearOf(today);
/** 메뉴에 보일 줄인가: 건강보험 줄과 비급여 줄 가운데 이 사람에게 맞는 하나만. 치과 메뉴가 아니면 늘 true */
export function dentalShown(name, id, age, today = gameDay()) {
  if (name === DENT.scale || name === DENT.scaleOut) return scaleLeft(id, age, today) === (name === DENT.scale);
  if (name === DENT.resin || name === DENT.resinOut) return (age >= RATE.resinAge && age <= (FEES.findLast(r => r.from <= today) ?? FEES[0]).resinTo) === (name === DENT.resin);
  return true;
}
/** 건강보험 스케일링을 결제했으면 올해 몫을 적는다(true). 지난해 기록은 지운다 */
export function scalePaid(name, id, today = gameDay()) {
  if (name !== DENT.scale) return false;
  const y = yearOf(today), o = Object.fromEntries(Object.entries(read()).filter(([, v]) => v === y));
  o[id] = y;
  try { localStorage.setItem(SCALE_KEY, JSON.stringify(o)); } catch { return false; }
  return true;
}
