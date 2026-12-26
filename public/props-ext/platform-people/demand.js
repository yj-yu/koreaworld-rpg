// 열차 한 편에 타고 내리는 사람 가운데 화면에 보일 수. 역마다의 승하차 자료가 없어 모두 추정이다.
//   종류별 바탕 수에 역의 크기(하루에 서는 열차 수), 시각, 쉬는 날을 곱한다. 출발역에서는 내리지 않고 종착역에서는 타지 않는다.
export const BASE = { KTX: 7, 'ITX-새마을': 5, 'ITX-마음': 5, 'ITX-청춘': 5, 무궁화호: 4, 관광열차: 5 };
// 시각별 몫: 출퇴근 앞뒤로 높고 밤에는 적다
export const HOUR = [.15, .1, .1, .1, .15, .35, .7, 1.15, 1.2, 1, .95, .95, .95, .95, 1, 1.05, 1.15, 1.3, 1.3, 1.1, .9, .7, .5, .3];
export const HOLIDAY = 1.25, FULL = 90, WINDOW = 14, READY = 3;
const { min, max, sqrt, round } = Math;
/** 역 크기 배율. calls: 하루에 서는 열차 수. 하루 90편이 1, 작은 역도 0.4는 둔다 */
export const sizeOf = calls => max(.4, min(1.7, sqrt(calls / FULL)));
export function peopleFor(type, calls, h, rest) { return (BASE[type] ?? 4) * sizeOf(calls) * HOUR[Math.floor(((h % 24) + 24) % 24)] * (rest ? HOLIDAY : 1); }
/** 지금 기다릴 사람 수. next: [{ in 몇 분 뒤, people }]. WINDOW분 전부터 모이기 시작해 READY분 전에 다 온다 */
export function waitingFor(next) { return next.reduce((n, q) => n + (q.in < -8 || q.in > WINDOW ? 0 : q.people * min(1, (WINDOW - q.in) / (WINDOW - READY))), 0); }
/** 빠른 시계에서는 곧 올 몇 편의 평균만큼 늘 기다린다: 열차마다 모이고 흩어질 시간이 없다 */
export function steadyFor(next) { const q = next.slice(0, 3); return q.length ? q.reduce((n, a) => n + a.people, 0) / q.length : 0; }
/** 소수를 정수로: 같은 열차는 늘 같은 수 */
export const whole = (v, u) => Math.floor(v) + (u < v % 1 ? 1 : 0);
/** 여러 승강장이 자리(총 cap)를 나눈다. 원하는 수에 비례하고 하나라도 있으면 한 명은 준다 */
export function share(wants, cap) { const sum = wants.reduce((a, b) => a + b, 0); if (sum <= cap) return wants.slice(); return wants.map(w => (w ? max(1, round(w * cap / sum)) : 0)); }
