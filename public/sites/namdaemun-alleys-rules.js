// Hours, prices and orders of the food alleys and of the gate: plain functions, tested by tests/site-namdaemun-alleys.mjs.
//   Alleys: https://mediahub.seoul.go.kr/archives/2020360 (kalguksu alley 06 to 21, bowls that come one after another),
//   https://polle.com/place/4rJKDG (every shop asks the same price: about 8,000 won, 11,000 with sticky rice; naengmyeon comes along)
//   https://mediahub.seoul.go.kr/archives/2007099 (hairtail 12,000 won with steamed egg and fried hairtail)
//   Hotteok: https://www.trvlogue.com/en/namdaemun-japchae-hotteok-review (2,500 won, Monday to Saturday 8:00 to 18:30, long queue)
//   Gate: https://mediahub.seoul.go.kr/archives/1282854 and 1503520 (visiting hours, guards 10 to 12 and 13 to 15:40, closed on Monday),
//   https://www.ktriptips.com/kor/festival/3107059 (opening, one change and six more rounds, closing). The minutes of the rounds are estimates.
export const PRICE = { kal: 9000, bori: 9000, chal: 11000, galchi: 12000, hotteok: 2500 }; // kalguksu and barley: 9,000 is an estimate for 2026
export const HOURS = { kal: [6, 21], galchi: [10, 21], hotteok: [8, 18.5] }; // hairtail for guests from 10: estimate (the alley itself wakes at 3)
export const openFood = (kind, h, day) => { const [a, b] = HOURS[kind]; return h >= a && h < b && !(kind === 'hotteok' && day === 0); };

/** share of the seats taken (estimate): full at noon, a smaller wave in the evening */
export const crowd = h => h < 6 || h >= 21 ? 0 : h >= 11.5 && h < 13.75 ? .8 : h >= 17.5 && h < 19.5 ? .5 : h < 8 ? .2 : .32;
/** people waiting for hotteok (estimate): long at lunch and in the afternoon, short in the rain */
export function queueLen(h, day, wx) {
  if (!openFood('hotteok', h, day)) return 0;
  const n = h >= 11.5 && h < 14 ? 7 : h >= 14 && h < 17.5 ? 6 : 3;
  return Math.max(1, n - (wx === 'rain' ? 3 : 0));
}

/** what stands on the counter t seconds after the order: rice first, then the noodles, then the cold noodles. Eating is shortened to under a minute. */
export function meal(kind, t) {
  const eat = (from, half, end) => t < from ? -1 : t < half ? 0 : t < end ? 1 : 2; // -1 not there yet, 0 full, 1 half, 2 empty
  return kind === 'galchi' ? { stew: eat(5, 22, 38), egg: eat(3, 16, 30), rice: eat(3, 20, 36), kimchi: t < 1.5 ? -1 : 0, end: t >= 42 }
    : { rice: eat(3, 13, 21), noodle: eat(7, 24, 34), naeng: eat(11, 36, 44), kimchi: t < 1.5 ? -1 : 0, end: t >= 48 };
}

/** what the owner says, by hour, weather and month */
export function talk(kind, h, wx, month) {
  if (kind === 'hotteok') return wx === 'rain' ? '비 오는 날 기름 냄새가 더 멀리 가요. 오늘은 줄이 짧으니 운이 좋으시네요.' : month >= 11 || month <= 2 ? '속에 당면이랑 채소가 꽉 찼어요. 뜨거우니까 끝부터 조금씩 베어 드세요!' : '여름에도 줄이 서요. 간장은 제가 발라 드릴 테니 받아서 옆으로 비켜 드시면 돼요.';
  if (kind === 'galchi') return h < 11.5 ? '아침에 들어온 갈치 막 손질했어요. 무는 어제부터 졸여서 속까지 간이 뱄고요.' : wx === 'snow' || wx === 'rain' ? '이런 날은 냄비 앞자리가 제일 따뜻해요. 안쪽으로 들어앉으세요.' : h < 14 ? '점심때는 정신이 없어요. 갈치보다 무부터 드셔 보세요, 그게 밥도둑이에요.' : h < 17 ? '이제야 한숨 돌려요. 1980년대에 상인들 밥 해 주던 골목이 이렇게 됐어요.' : '저녁엔 양념이 더 졸아서 진해요. 밥 비벼 드시면 딱이에요.';
  if (wx === 'rain') return '비 오면 다들 칼국수 생각이 나나 봐요. 지붕 있으니까 천천히 드세요.';
  if (wx === 'snow') return '눈 오는데 잘 왔어요. 솥 앞이라 여기가 시장에서 제일 따뜻해요.';
  if (h < 8) return '새벽 장사 마친 상인들이 첫 손님이에요. 반죽은 다섯 시부터 밀었어요.';
  if (h < 11.5) return '지금 와야 편하게 앉아요. 열두 시만 되면 어깨 붙이고 먹어야 해요.';
  if (h < 14) return '조금씩 당겨 앉아 주세요! 칼국수 시키면 냉면이랑 보리밥도 맛보라고 같이 드려요.';
  if (month >= 6 && month <= 8 && h < 18) return '더울 땐 냉면부터 드세요. 칼국수는 식어도 안 불게 바로 썰어 드려요.';
  if (h < 18) return '손으로 썰어서 굵기가 제각각이에요. 그게 우리 집 맛이에요.';
  return '육수 거의 다 나갔어요. 마지막 손님이니까 면 넉넉히 드릴게요.';
}

/** visiting hours of the gate: free, closed on Monday (day 1) */
export const visitHours = month => month >= 6 && month <= 8 ? [9, 18.5] : month === 11 || month === 12 || month === 1 ? [9, 17.5] : [9, 18];
export const gateOpen = (h, day, month) => { const [a, b] = visitHours(month); return day !== 1 && h >= a && h < b; };
export const onGuard = (h, day) => day !== 1 && h >= 10 && h < 15 + 2 / 3;
export const ROUNDS = [10, 10 + 2 / 3, 11 + 1 / 3, 13, 13 + 2 / 3, 14 + 1 / 3, 15];
/** which round has begun by this hour (-1 before the first) and the hour of the next one (null when the day is over) */
export function round(h) { let i = -1; while (i + 1 < ROUNDS.length && h >= ROUNDS[i + 1]) i++; return { i, next: ROUNDS[i + 1] ?? null }; }

/** somebody who walks a line of points [x, z] at v m/s, starting at t0: { x, z, yaw, walk, done } written into out */
export function march(path, t, v, out) {
  let d = Math.max(0, t) * v; out.walk = false; out.done = false;
  for (let i = 1; i < path.length; i++) {
    const [ax, az] = path[i - 1], [bx, bz] = path[i], l = Math.hypot(bx - ax, bz - az);
    if (d < l || i === path.length - 1) { const k = Math.min(1, d / (l || 1)); out.x = ax + (bx - ax) * k; out.z = az + (bz - az) * k; out.yaw = Math.atan2(bx - ax, bz - az); out.done = d >= l; out.walk = t > 0 && !out.done; return out; }
    d -= l;
  }
  return out;
}
export const clock = h => { const m = Math.round(h * 60); return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
