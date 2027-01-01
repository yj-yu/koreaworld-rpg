// 한의원 추나요법에서 내는 돈(원)과 한 해 횟수. 진찰료 몫(clinic-copay.js 초진, 나이와 가산은 그대로)에 추나 몫을 더한다. 침 치료는 clinic-copay.js.
//   건강보험은 2019-04-08부터 한 사람이 1월 1일부터 12월 31일까지 20번, 본인부담 50 %(보건복지부). 의료급여는 1종으로 보아 30 %.
//   디스크, 협착증이 아닌 복잡추나 80 %와 특수(탈구)추나는 넣지 않고 늘 단순추나로 봄(단순화). 한의사 한 명이 하루 18명까지인 제한도 넣지 않음
//   fee: 단순추나 219.50점(서울특별시한의사회 2020년 안내) x 한의원 종별가산 1.15 x 점수 단가 2026년 104.3원, 2027년 107.3원(국민건강보험공단).
//     점수가 그 뒤 조금 바뀌었을 수 있음(추정). 같은 셈의 한방병원 값 27,470원은 한 한방병원이 2026년에 알린 27,647원과 1 % 안에서 맞음
//   65세 이상: 추나 몫은 따로 50 %, 나머지 진료에만 정액제 구간(한 한의원 안내, 추정). 6세 미만도 추나 몫은 50 %(추정)
//   out: 20번을 넘긴 뒤의 비급여 값. 3만~5만 원의 가운데(추정)
import { KMED_EXAM, clinicExtra, copayRaw, feeRow } from './clinic-copay.js';
import { dayType } from './shop-hours.js';
import { gameDay, gameNow } from './game-day.js';
export const CHUNA = { in: '추나요법 (건강보험 한 해 20번, 본인부담금)', out: '추나요법 (비급여)' };
export const CHUNA_FEES = [{ from: '2026-01-01', fee: 26330 }, { from: '2027-01-01', fee: 27090 }];
export const CHUNA_RULE = { max: 20, rate: .5, aid: .3, out: 40000 };
export const CHUNA_KEY = 'seoulworld-rpg.chuna.v1';
/** 추나 메뉴면 환자가 내는 돈(100원 아래 버림), 아니면 null. age를 모르면 어른 */
export function chunaWon(name, { age, aid = false, h = 12, t = gameNow(), day = dayType(t) } = {}) {
  if (name !== CHUNA.in && name !== CHUNA.out) return null;
  const e = feeRow(KMED_EXAM, t), { fee } = feeRow(CHUNA_FEES, t);
  const visit = copayRaw(e.fee + (clinicExtra(h, day) ? e.add : 0), age, aid);
  return Math.floor(Math.round(visit + (name === CHUNA.out ? CHUNA_RULE.out : fee * (aid ? CHUNA_RULE.aid : CHUNA_RULE.rate))) / 100) * 100;
}
const read = () => { try { const o = JSON.parse(localStorage.getItem(CHUNA_KEY)); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch { return {}; } };
const yearOf = today => +today.slice(0, 4);
/** 이 사람(id)이 올해 건강보험으로 받은 횟수. 기록은 { id: [해, 횟수] }, 해가 바뀌면 0 */
export const chunaUsed = (id, today = gameDay()) => { const r = read()[id]; return Array.isArray(r) && r[0] === yearOf(today) && r[1] > 0 ? r[1] : 0; };
/** 메뉴에 보일 줄인가: 건강보험 줄과 비급여 줄 가운데 하나만. 추나가 아니면 늘 true */
export const chunaShown = (name, id, today = gameDay()) => name !== CHUNA.in && name !== CHUNA.out || (chunaUsed(id, today) < CHUNA_RULE.max) === (name === CHUNA.in);
/** 건강보험 추나를 결제했으면 한 번 적고 올해 남은 횟수를 돌려준다, 아니면 null. 지난해 기록은 지운다 */
export function chunaPaid(name, id, today = gameDay()) {
  if (name !== CHUNA.in) return null;
  const y = yearOf(today), n = chunaUsed(id, today) + 1, o = Object.fromEntries(Object.entries(read()).filter(([, v]) => Array.isArray(v) && v[0] === y));
  o[id] = [y, n];
  try { localStorage.setItem(CHUNA_KEY, JSON.stringify(o)); } catch { return null; }
  return Math.max(0, CHUNA_RULE.max - n);
}
