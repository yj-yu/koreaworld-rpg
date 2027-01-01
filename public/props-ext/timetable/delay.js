// 열차마다 오늘 늦는 분. 두 달 동안 역마다 기록된 도착 지연의 25, 50, 90 백분위 사이를 날짜와 열차 번호로 정한 값으로 잇는다.
//   같은 날 같은 열차는 늘 같은 값이고, 화면의 열차와 역 안내판이 함께 쓴다. 실제 그날의 지연이 아니라 분포에서 뽑은 추정이다.
const mix = (a, b) => { let h = (Math.imul(a | 0, 0x9e3779b1) ^ Math.imul(b | 0, 0x85ebca77) ^ 0x2545f491) >>> 0; h = Math.imul(h ^ (h >>> 16), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** u(0~1)에 해당하는 분: 0, q25, q50, q90, 그 위로는 q90의 1.5배까지 */
export function delayAt(u, q25, q50, q90) {
  const K = [[0, 0], [.25, q25], [.5, q50], [.9, q90], [1, q90 * 1.5]];
  for (let i = 1; i < K.length; i++) if (u <= K[i][0]) { const [a, b] = [K[i - 1], K[i]]; return Math.round(a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0])); }
  return Math.round(q90 * 1.5);
}
/** row: 열차 줄 [종류, 번호, 요일, q25, q50, q90, ...], day: 날짜를 나타내는 정수 */
export const delayOf = (row, day) => delayAt(mix(row[1], day), row[3], row[4], row[5]);
