// Namsan cable car: rules without a browser (tests/site-namsan-cable.mjs). Line, clock, fares, hours, what can be seen.
// Facts: 1962-05-12, two 48 person cabins, 605 m, 138 m of climb, 3.2 m/s, a little over 3 minutes, 10:00 to 23:00
//   https://ko.wikipedia.org/wiki/남산_케이블카 , fares https://korean.visitseoul.net (adult 12,000 one way, 15,000 return)
//   stations, pylons and course: OpenStreetMap way 61855801 (ODbL)
const { min, max, sin, cos, exp, floor, hypot, atan2, PI } = Math;

export const FARE = { one: 12000, both: 15000 }, OPEN = 10, CLOSE = 23;
export const RIDE = 192, DWELL = 48, HALF = RIDE + DWELL; // seconds. 3.2 m/s for most of it. The stop is an estimate: they run on demand
export const HANG = 6, GAP = 3.2; // floor to rope and middle to track in metres, estimates
const UP = 14, DOWN = 18;

export const isOpen = (h, weather, flash) => h >= OPEN && h < CLOSE && weather !== 'wind' && !flash;

/** 0..1 of the way after t seconds of the ride: gentle start, 3.2 m/s, longer creep into the station. ride: its seconds, others for the lines of public/cableways */
export const EASE = (UP + DOWN) / 2; // seconds that the start and the stop add to a ride at full speed
export function progress(t, ride = RIDE) {
  if (t <= 0) return 0; if (t >= ride) return 1;
  const ramp = (x, T) => { const k = x / T; return T * (k * k * k - k * k * k * k / 2); }; // smoothstep speed
  const all = ride - EASE;
  if (t < UP) return ramp(t, UP) / all;
  if (t > ride - DOWN) return 1 - ramp(ride - t, DOWN) / all;
  return (t - UP / 2) / all;
}

/** where both cabins are at this moment, the same for everyone. up: way of cabin 0 from the lower station, cabin 1 has 1 - up */
export function clock(ms, out = {}) {
  const T = ms / 1000, n = floor(T / HALF), t = T - n * HALF, k = progress(t - DWELL), even = !(n & 1);
  out.trip = n; out.moving = t >= DWELL; out.t = max(0, t - DWELL); out.k = k; out.rising = even ? 0 : 1; // the cabin that goes up next or now
  out.left = out.moving ? HALF - t : DWELL - t; // seconds to the arrival or to the departure
  out.up = even ? k : 1 - k; return out;
}
/** nobody starts after closing: a cabin under way arrives, then both stay at the stations. In the morning they wait for the next start of the clock. held: they stand now */
export const parked = (c, open, held) => held ? !open || c.moving : !open && !c.moving;

/** the line between supports [[s, y], ...] with a natural sag: about 2.2% of a long span */
export function rope(sup, s) {
  let i = 1; while (i < sup.length - 1 && s > sup[i][0]) i++;
  const [a, ya] = sup[i - 1], [b, yb] = sup[i], L = b - a, k = min(1, max(0, (s - a) / L));
  return ya + (yb - ya) * k - (L > 40 ? 4 * .022 * L * k * (1 - k) : 0);
}
/** two wheels a little apart take the edge off the saddles */
export const track = (sup, s) => (rope(sup, max(sup[0][0], s - 1.3)) + rope(sup, min(sup.at(-1)[0], s + 1.3))) / 2;

/** pitch of the hanging cabin in radians: a nod at the start, at each pylon and at the stop. at: seconds of the events */
export function sway(t, at, ride = RIDE) {
  let a = .0035 * sin(t * .9) * min(1, t / 10) * min(1, max(0, ride - t) / 8);
  for (let i = 0; i < at.length; i++) { const d = t - at[i]; if (d > 0 && d < 24) a += (i ? .03 : .018) * exp(-d / 6) * sin(d * 1.35); }
  return a;
}

/** tickets left on this day. day: any number that changes at midnight */
export const left = (note, day) => note?.day === day ? note.n : 0;

// Seen from the windows, by real position. from, to: height of the ride (0 lower station, 1 upper)
export const VIEWS = [
  { id: 'sungnyemun', name: '숭례문', lat: 37.56, lon: 126.9753, from: .1, to: .8, say: '서울 도성의 남쪽 정문이에요. 1398년에 세워졌어요.', night: '불 켜진 숭례문이 빌딩 사이에서 금빛으로 보여요.' },
  { id: 'cathedral', name: '명동대성당', lat: 37.5633, lon: 126.9873, from: .15, to: .95, say: '1898년에 완성된 벽돌 성당이에요. 뾰족한 종탑을 찾아보세요.', night: '명동 불빛 한가운데 종탑이 서 있어요.' },
  { id: 'station', name: '서울역', lat: 37.5547, lon: 126.9707, from: .3, to: 1, say: '기차가 드나드는 긴 지붕이 서울역이에요.' },
  { id: 'palace', name: '경복궁', lat: 37.5796, lon: 126.977, from: .35, to: 1, say: '빌딩 숲 끝에 낮게 펼쳐진 기와지붕이 경복궁이에요.', night: '궁궐 쪽만 어둡고 고요해요. 그 둘레로 도시가 빛나요.' },
  { id: 'inwang', name: '인왕산', lat: 37.585, lon: 126.958, from: .3, to: 1, say: '하얀 바위가 드러난 산이에요. 도성 성곽이 능선을 따라가요.' },
  { id: 'bukhan', name: '북한산', lat: 37.6586, lon: 126.978, from: .5, to: 1, say: '도시 뒤로 솟은 바위 봉우리예요. 가장 높은 백운대가 836m예요.' },
  { id: 'wall', name: '한양도성 성곽', lat: 37.5535, lon: 126.98598, from: .55, to: 1, say: '선로 옆으로 돌 성벽이 산을 올라가요. 600년 넘은 서울의 담이에요.', night: '성벽을 따라 켜진 불이 산길처럼 이어져요.' },
  { id: 'tower', name: 'N서울타워', lat: 37.55117, lon: 126.98822, from: .45, to: 1, say: '타워 높이는 236.7m예요. 내리면 계단으로 금방이에요.', night: '타워가 바로 위에서 빛나요. 파란빛이면 공기가 맑은 날이에요.' },
];
export const DIRS = ['북쪽', '북동쪽', '동쪽', '남동쪽', '남쪽', '남서쪽', '서쪽', '북서쪽'];
/** x east, z south in metres: name of the direction and distance in km with one decimal */
export function bearing(dx, dz) { const a = (atan2(dx, -dz) * 180 / PI + 360) % 360; return { dir: DIRS[Math.round(a / 45) % 8], km: max(.1, Math.round(hypot(dx, dz) / 100) / 10) }; }
export const visible = up => VIEWS.filter(v => up >= v.from && up <= v.to);
export const minutes = s => [floor(s / 60), Math.floor(s % 60)];
