// 상금 레이스의 규칙: 차급, 참가비와 상금, 첫 우승 상금, 수리비. DOM 없음, node로 시험한다 (tests/race-rivals.mjs)
// 금액은 모두 놀이를 위해 정한 추정이다. 한 판(불러오기와 결과 보기까지 3 ~ 4분)마다 참가비와 수리비를 빼고 남는 돈이
//   한 시간에 대략 15만 ~ 22만 원이 되게 맞췄다(직업의 시간당 수입과 견준 값). 고칠 때는 이 표만 고친다.
/** 차급: cars 나갈 수 있는 내 차, fee 참가비, prize 1, 2, 3등 상금, first 그 코스에서 이 급으로 처음 우승할 때 한 번 더 받는 돈 */
export const CLASSES = {
  light: { name: '경차급', cars: ['kcar_box', 'truck_1t'], rival: 'kcar_box', fee: 5000, prize: [26000, 15000, 8000], first: 15000 },
  mid: { name: '준중형, 중형급', cars: ['sedan_c', 'suv_c', 'suv_mid'], rival: 'sedan_c', fee: 8000, prize: [33000, 19000, 11000], first: 30000 },
  big: { name: '대형, 전기차급', cars: ['sedan_l', 'suv_ev', 'pickup_ev'], rival: 'sedan_l', fee: 12000, prize: [42000, 25000, 15000], first: 60000 },
  sport: { name: '로드스터급', cars: ['roadster_open', 'roadster'], rival: 'roadster_open', fee: 20000, prize: [54000, 33000, 20000], first: 120000 },
};
/** 빌린 차: 차를 빌리는 값이 참가비에 들어 있고 상금이 작다. 망가져도 물어내지 않는다 */
export const LENT = { name: '빌린 차', fee: 10000, prize: [28000, 16000, 9000], first: 0 };
export const RIVALS = 5;
/** 내구도 1을 고치는 값. 정비소의 차 수리(4만 원)와 같은 값이 되게 100으로 나눴다 */
export const FIX = 400;
export const FLOOR = 16; // 내구도가 여기까지 떨어지면 더 달릴 수 없다

export const classOf = id => Object.keys(CLASSES).find(k => CLASSES[k].cars.includes(id)) || null;
/** 이 차로 나가는 대회. lent면 코스가 빌려주는 차로 */
export function entry(car, lent) {
  if (lent) return { key: 'lent', car, lent: true, rival: car, ...LENT };
  const key = classOf(car); return key && { key, car, lent: false, ...CLASSES[key] };
}
const ok = b => !!b && Number.isFinite(b.day) && Array.isArray(b.paid) && Array.isArray(b.won);
/** 저장한 기록(내 살림의 n.cup)을 읽는다. 망가졌으면 새로 시작한다. day가 바뀌면 코스가 다시 열린다 */
export function book(b, day) {
  const o = ok(b) ? b : { day, paid: [], won: [] };
  if (o.day !== day) { o.day = day; o.paid = []; }
  return o;
}
/** 오늘 이 코스에서 상금을 이미 받았나: 코스마다 하루에 한 번만 상금이 나온다 */
export const taken = (b, course) => b.paid.includes(course);
/** 결과: 상금과 첫 우승 상금. 기록부를 고친다. place는 1부터, 완주하지 못했으면 0 */
export function settle(b, e, course, place) {
  const prize = e.prize[place - 1] || 0, k = course + ':' + e.key; let first = 0;
  if (prize) b.paid.push(course);
  if (place === 1 && e.first && !b.won.includes(k)) { b.won.push(k); first = e.first; }
  return { prize, first };
}
/** 달리고 난 내 차의 수리비 (원). 빌린 차는 0 */
export const repair = (e, hp) => e.lent ? 0 : Math.round(Math.max(0, 100 - (Number.isFinite(hp) ? hp : 100))) * FIX;
