// The rules of the Dongdaemun night, without a browser: hours, the find of the night, haggling, the porters' runs.
// Facts. Yellow tents 20:00 to 03:00, 153 street stalls in the zone, 62 of them by apM Place (biz.heraldcorp.com/article/10893643,
//   Oct 2026). Wholesale rests on Saturday nights, big vinyl bags are called daebong, trucks to Busan leave at 3:00
//   (koreatimes.co.kr/lifestyle/trends/20190113). Pay, prices, weights and how fast the tents go up are estimates.
const { floor, round, max, min, hypot, atan2, PI, abs } = Math;
export const hash = (...a) => { let h = 2166136261; for (const v of a) { h = Math.imul(h ^ (v | 0), 16777619); h ^= h >>> 13; } h = Math.imul(h ^ h >>> 15, 2246822507); return ((h ^ h >>> 14) >>> 0) / 4294967296; };

/** the night a moment belongs to: a day number of Korea; the hours after midnight still count to the evening before */
export const nightOf = (ms, h) => floor((ms + 324e5) / 864e5) - (h < 12 ? 1 : 0);
/** weekday of that night, 0 is Sunday. day: number of today */
export const nightWeekday = (wd, h) => h < 12 ? (wd + 6) % 7 : wd;
/** share of the yellow tents that stand at hour h (0 to 24) */
export function tents(h) { const t = h < 12 ? h + 24 : h; return t < 20 || t >= 27 ? 0 : t < 21 ? .25 + .75 * (t - 20) : t < 26 ? 1 : 1 - .8 * (t - 26); }
/** share of the wholesale trade on the pavement; wd: weekday of the night */
export function trade(h, wd = 1) { const t = h < 12 ? h + 24 : h; return wd === 6 || t < 20 || t >= 29 ? 0 : t < 22 ? .4 + .3 * (t - 20) : t < 27 ? 1 : 1 - .4 * (t - 27); }

// second hand and leftover stock without any mark: [name, asking price]
export const FINDS = [['물 빠진 청재킷', 28000], ['손뜨개 조끼', 18000], ['비단 자투리 목도리', 12000], ['가죽 끈 손목시계', 25000], ['체크 모직 외투', 45000], ['자개 단추 한 봉지', 8000], ['누빔 두루마기', 38000],
  ['꽃무늬 원피스', 22000], ['낡은 가죽 가방', 35000], ['털 귀마개 모자', 14000], ['야구 점퍼 견본품', 32000], ['수놓은 손거울', 9000], ['빨간 멜빵바지', 24000], ['은실 자수 넥타이', 11000]];
/** where tonight's find lies among n tents, and what it is */
export const findOf = (day, n) => ({ at: floor(hash(day, 71) * n), item: floor(hash(day, 5, 9) * FINDS.length) });
/** how warm the trail is: 0 here, 1 next to it, 2 near, 3 far */
export const warmth = d => d < .5 ? 0 : d < 8 ? 1 : d < 18 ? 2 : 3;
/** four winds, 0 north, clockwise. x east, z south */
export const wind = (dx, dz) => (round(atan2(dx, -dz) / (PI / 2)) + 4) % 4;
/** how much the seller gives way, in percent: more when packing up, in rain and for a known face */
export const gives = (day, h, wet, known) => { const t = h < 12 ? h + 24 : h; return round(5 + 12 * hash(day, 33) + (t >= 26 ? 15 : t >= 25 ? 6 : 0) + (wet ? 8 : 0) + min(9, known * 3)); };
/** one answer to an offer of pct less: { ok, won, mid } mid: the seller meets one halfway */
export function haggle(price, pct, limit) { const at = p => round(price * (100 - p) / 100 / 500) * 500; return pct <= limit ? { ok: true, won: at(pct) } : pct <= limit + 10 ? { ok: true, mid: true, won: at(limit) } : { ok: false, won: price }; }

export const LOADS = [['니트 대봉', 12], ['티셔츠 대봉', 16], ['겨울 외투 대봉', 19], ['청바지 대봉', 26]];
export const RUNS = 6; // bundles one person gets in a night
/** three runs to choose from. places: [x, z] of the drop points, from: [x, z] */
export function offers(day, run, places, from) {
  const first = floor(hash(day, run, 1) * places.length), out = [];
  for (let i = 0; i < 3; i++) {
    const to = (first + i * 2 + (places.length % 2 ? 0 : i >> 1)) % places.length, [what, kg] = LOADS[floor(hash(day, run, i, 7) * LOADS.length)], m = round(hypot(places[to][0] - from[0], places[to][1] - from[1]));
    out.push({ to, what, kg, m, limit: limit(m, kg), won: wage(m, kg) });
  }
  return out;
}
/** seconds for m metres with kg: a loaded walk of 2 m/s, a little slower with weight, and 8 s to find the place */
export const limit = (m, kg) => round(8 + m / (2.2 - kg * .02));
export const wage = (m, kg) => round((1500 + 70 * kg + 25 * m) / 100) * 100;
/** what is paid: late still gets the wage, in time a tip that grows with the seconds left */
export const paid = (won, left, lim) => won + (left > 0 ? round(won * (.1 + .3 * min(1, left / lim * 2)) / 100) * 100 : 0);
/** strength of the hands, 1 to 0: running with a load uses it up, a walk gives it back. At 0 the bundle slips. */
export const grip = (g, speed, kg, dt) => max(0, min(1, g + (speed > 3.2 ? -(.05 + kg * .006) : speed > .3 ? .07 : .2) * dt));
/** arrow to something, seen from the camera. fx, fz: where the camera looks */
export const arrow = (dx, dz, fx, fz) => '↑↗→↘↓↙←↖'[(round((atan2(dx, -dz) - atan2(fx, -fz)) / (PI / 4)) + 16) % 8];

/** the sky one sees from the wall park: the visitor collects them */
export const SKIES = ['새벽빛', '노을', '밤', '깊은 밤', '비 내리는 밤', '눈 내리는 밤'];
export function skyOf(h, w) { // w: weather mode of the game; -1 by day, when there is nothing to collect
  if (h >= 7 && h < 16.8) return -1; const dark = h >= 18.8 || h < 5;
  return dark && /snow/.test(w) ? 5 : dark && /rain|storm/.test(w) ? 4 : h >= 5 && h < 7 ? 0 : h < 18.8 && h >= 12 ? 1 : h >= 18.8 ? 2 : 3;
}
/** is the thing in the picture? camera looks along (fx, fz), the thing lies at (dx, dz) */
export const inFrame = (fx, fz, dx, dz, half = .42) => { const l = hypot(dx, dz) * hypot(fx, fz) || 1; return (fx * dx + fz * dz) / l > Math.cos(half); };
