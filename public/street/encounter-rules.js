// 길에서 만나는 일의 규칙 (그리기 없음, tests/encounters.mjs). 언제, 무엇이 일어날지와 결과 값.
export const DAY_MAX = 6, WALK_M = 160;        // 하루 최대 횟수, 다음 일까지 걸어야 하는 거리(m)
export const FIRST_S = 100;                    // 처음 노는 사람은 100초쯤 걸으면 첫 일이 생긴다
export const AGAIN_MS = 20 * 60e3;             // 도와준 사람을 다시 만나기까지 (실제 시간)
export const REWARD_RATE = .1;                 // 유실물법 제4조: 찾아 준 물건 값의 5~20 % (여기서는 10 %)
export const FINE = 50000;                     // 주운 돈을 가졌다가 들켰을 때 더 무는 돈 (추정)
// 일어나는 비율 (추정이자 놀이. 소매치기는 실제 한국 거리에서 드물어 가장 낮고 하루 한 번까지)
export const WEIGHT = { wallet: 2, way: 3, fruit: 3, photo: 3, child: 1.5, thief: 1, again: 6, sorry: 6 };
export const HOURS = { wallet: [0, 24], way: [8, 22], fruit: [8, 21], photo: [9, 18], child: [9, 19], thief: [0, 24], again: [7, 23], sorry: [7, 23] };

export const inHours = (k, h) => h >= HOURS[k][0] && h < HOURS[k][1];
/** 다음 일까지 기다리는 시간(초) */
export const gapOf = r => 240 + 240 * r;

/** 하루가 바뀌면 횟수를 새로 센다. en: 신 기록의 s.en */
export function today(en, day) { if (en.d !== day) { en.d = day; en.n = 0; en.th = 0; } return en; }
/** 지금 일이 생겨도 되는가. walked: 지난 일 뒤에 걸은 거리, sec: 지난 시간 */
export function due(en, walked, sec, gap) {
  if ((en.n || 0) >= DAY_MAX) return false;
  return en.l ? walked >= WALK_M && sec >= gap : sec >= FIRST_S && walked >= 40;
}
/** can: 지금 자리에서 되는 일 목록. 같은 일이 잇달아 나오지 않고, 맨 처음은 지갑이다 */
export function choose(en, can, r) {
  let list = can.filter(k => k !== en.l && !(k === 'thief' && (en.th || !en.l)));
  if (!en.l && list.includes('wallet')) return 'wallet';
  const sum = list.reduce((a, k) => a + WEIGHT[k], 0); let x = r * sum;
  for (const k of list) if ((x -= WEIGHT[k]) < 0) return k;
  return list.at(-1) || '';
}
/** 도와준 사람을 기억한다 (최근 12명). body: 도운 몸 */
export function remember(en, u, k, body, now) {
  const p = en.p ||= {}; delete p[u]; p[u] = [k, body, now, 0];
  const ks = Object.keys(p); while (ks.length > 12) delete p[ks.shift()];
}
/** 다시 만나 고마워할 사람: 같은 몸이 도왔고, 20분이 지났고, 아직 인사하지 않은 사람 */
export const thankful = (en, body, now) => Object.entries(en.p || {}).filter(([, v]) => v[1] === body && !v[3] && now - v[2] >= AGAIN_MS).map(([u, v]) => ({ u, k: v[0] }));

/** 폐를 끼친 사람을 기억한다 (최근 6명, 한 사람은 한 번). k: 'car' 차를 빼앗겼다, 'hit' 차에 치였다 */
export function wrong(en, u, k, body, now) { const w = (en.w ||= []).filter(x => x.u !== u); w.push({ u, k, b: body, t: now }); en.w = w.slice(-6); }
/** 다시 마주쳐 따질 사람: 같은 몸이 한 일이고, 5분이 지났고, 하루가 지나지 않았고, 아직 따지지 않았다 */
export const wronged = (en, body, now) => (en.w || []).filter(x => x.b === body && !x.d && now - x.t >= SORRY_MS && now - x.t < 864e5);
export const SORRY_MS = 5 * 60e3;
export const PAY = { car: 200000, hit: 300000 }; // 물어 주는 돈(원): 차 하루 빌리는 값과 진료비를 어림한 추정

/** 지갑 속 현금(원). 요즘은 카드를 많이 써서 적다 (추정) */
export const cashOf = r => 1000 * Math.round(20 + 130 * r * r);
export const finder = cash => Math.max(3000, Math.round(cash * REWARD_RATE / 1000) * 1000);

/** 보고 있는 쪽(카메라 yaw)이 목적지 쪽인가: 45도 안이면 맞게 가리킨 것 */
export function points(camYaw, dx, dz) {
  const fx = -Math.sin(camYaw), fz = -Math.cos(camYaw), d = Math.hypot(dx, dz) || 1;
  return (fx * dx + fz * dz) / d >= Math.SQRT1_2;
}
/** 사진: people = [{x, top, foot}] 화면 좌표(-1..1). 2 잘 나왔다, 1 괜찮다, 0 잘렸다 */
export function framing(people) {
  const ok = p => Math.abs(p.x) < .92 && p.top < .97 && p.top > -.9 && p.z < 1;
  if (!people.length || !people.every(ok)) return 0;
  const mid = people.reduce((a, p) => a + p.x, 0) / people.length, tall = Math.max(...people.map(p => (p.top - p.foot) / 2));
  return people.every(p => p.foot > -1) && Math.abs(mid) < .35 && tall > .2 && tall < .85 ? 2 : 1;
}
/** 도둑의 빠르기(m/s): 처음엔 빠르고 지치면 느려진다. 플레이어 달리기는 5 m/s */
export const thiefSpeed = t => t < 5 ? 4.9 : Math.max(3.9, 4.9 - (t - 5) * .06);
/** 구르는 귤 하나를 dt초 움직인다. slope: [sx, sz] 내리막 기울기 */
export function roll(f, dt, slope) {
  f.vx += slope[0] * 9.8 * .7 * dt; f.vz += slope[1] * 9.8 * .7 * dt;
  const v = Math.hypot(f.vx, f.vz), w = Math.max(0, v - .55 * dt); if (!v) return false;
  f.vx *= w / v; f.vz *= w / v; f.x += f.vx * dt; f.z += f.vz * dt; return w > 0;
}
/** 그리기 예산(CLAUDE.md 4장)에 새 사람이 들어올 자리가 있는가 */
/** 이야기 장면이 사람 말고 더 그리는 것 (그림자까지): 고양이, 그릇, 수거함, 이웃, 종이, 마중 나간 분과 짐 */
export const MORE = { feed: 6, pet: 4, snap: 4, ball: 1, tidy: 3, bring: 7, beat: 0, chase: 2, greet: 7, escort: 8 };
export const room = (calls = 0, phone = false, more = 0) => calls + 8 + more <= (phone ? 120 : 220);
