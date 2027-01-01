// 처방전과 약국 처방약 본인부담금(원). 동네의원에서 진료를 받으면 처방전이 나오고, 발급일을 포함해 RX.days일 안에 어느 약국에서나 한 번 약을 짓는다.
//   모든 진료에 감기약 3일치 처방이 나온다고 봄(단순화). 한의원, 치과, 큰 병원은 넣지 않음(큰 병원 처방은 본인부담률이 다름).
//   조제료(내복약 3일분, 가루약과 마약류 빼고): 2026년 7,020원, 2027년 7,280원(데일리팜 339024). base: 가산이 붙는 항목 [조제기본료, 복약지도료, 조제료],
//   rest: 약국관리료 + 의약품관리료. 2026년 조제료 항목은 합계에서 나머지를 뺀 값.
//   약품비: 의원 급성상기도감염 투약일당 1,739원(심평원 2015년 하반기, 데일리팜 211407) x 3일. 그 뒤 값을 찾지 못해 그대로 씀(추정)
//   가산: 평일 18시~다음 날 9시, 토요일(9시부터도, 데일리팜 175722), 일요일, 공휴일에 base 항목마다 30 %. 때는 의원과 같음(clinic-copay.js clinicExtra)
//   65세 이상 약국 정액제는 총약제비 1만 2천 원까지만이라 이 처방에는 걸리지 않는다. 의료급여 수급자는 500원
import { COPAY, clinicExtra } from './clinic-copay.js';
import { dayType } from './shop-hours.js';
import { addDays, gameDay, gameNow, realKey } from './game-day.js';
export const RX = { visit: '진료 받기 (본인부담금)', name: '처방약 3일치 (본인부담금)', days: 3, drug: 1739 * 3, extra: .3, aid: 500, key: 'seoulworld-rpg.rx.v1',
  fee: [{ from: '2026-01-01', base: [1720, 1150, 2680], rest: 790 + 680 }, { from: '2027-01-01', base: [1780, 1200, 2780], rest: 820 + 700 }] };
/** 총약제비(원). day: 'wd' | 'sat' | 'rest' */
export function rxTotal({ h = 12, t = gameNow(), day = dayType(t) } = {}) {
  const d = realKey(t), f = RX.fee.findLast(r => r.from <= d) ?? RX.fee[0], p = clinicExtra(h, day) ? RX.extra : 0;
  return RX.drug + f.rest + f.base.reduce((s, v) => s + v + Math.round(v * p / 10) * 10, 0);
}
/** 처방약 이름이면 환자가 내는 돈(100원 아래 버림), 아니면 null. age를 모르면 어른으로 본다 */
export function rxWon(name, { age, aid = false, ...when } = {}) {
  if (name !== RX.name) return null;
  return aid ? RX.aid : Math.floor(Math.round(rxTotal(when) * (age < COPAY.babyAge ? COPAY.baby : COPAY.rate)) / 100) * 100;
}
const read = () => { try { const o = JSON.parse(localStorage.getItem(RX.key)); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch { return {}; } };
const live = (d, today) => typeof d === 'string' && d <= today && today < addDays(d, RX.days);
/** 이 사람(id)에게 아직 쓸 수 있는 처방전이 있는가 */
export const rxHas = (id, today = gameDay()) => live(read()[id], today);
/** 결제한 메뉴 이름: 진료면 처방전을 받고(true), 처방약이면 처방전을 쓴다. 날짜가 지난 다른 사람 것도 함께 지운다 */
export function rxPaid(name, id, today = gameDay()) {
  if (name !== RX.visit && name !== RX.name) return false;
  const o = Object.fromEntries(Object.entries(read()).filter(([k, d]) => k !== id && live(d, today)));
  if (name === RX.visit) o[id] = today;
  try { localStorage.setItem(RX.key, JSON.stringify(o)); } catch { return false; }
  return name === RX.visit;
}
