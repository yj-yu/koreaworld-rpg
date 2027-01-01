// Rules of the things to do inside the palaces and Jongmyo (no DOM, no three): the court bow in time with the call, the stone
// animals of Geunjeongjeon, the evening lantern, the three lanes of Jongmyo and the palace cat. Words are Korean keys for K.L.

// ---- the bow. Officials stood at the stone of their rank, civil officials east of the royal way and military ones west of it, and
// followed the call: bend, four times down and up, stand straight, then three times the hands up with "long life" (sanho). The order
// follows the great court audience of the Joseon rites; the length of each call is an estimate made to be played.
export const RANKS = ['정일품', '종일품', '정이품', '종이품', '정삼품', '종삼품', '정사품', '정오품', '정육품', '정칠품', '정팔품', '정구품'];
const C = (k, hanja, ko, gloss, s) => ({ k, hanja, ko, gloss, s });
const DOWN = C('down', '拜', '배!', '엎드려 절하시오', 2.7), RISE = C('rise', '興', '흥!', '일어나시오', 2.4);
export const CALLS = [
  C('bend', '鞠躬', '국궁!', '몸을 굽히시오', 2.4), DOWN, RISE, DOWN, RISE, DOWN, RISE, DOWN, RISE, C('up', '平身', '평신!', '몸을 바로 하시오', 2.2),
  C('shout', '山呼', '산호!', '두 손을 들고 천세', 2.0), C('shout', '山呼', '산호!', '두 손을 들고 천세', 2.0), C('shout', '再山呼', '재산호!', '두 손을 들고 천천세', 2.4),
];
export const LEAD = 1.8, ON_TIME = 1.05, FOLLOW = 1.35, PASS = .75;          // seconds: before the first call, still in time, when the body follows the others
const POSE = { stand: [0, 0, 0], bend: [1, 0, 0], down: [1, 1, 0], up: [0, 0, 0], shout: [0, 0, 1], rise: [1, 0, 0] };          // bend, down, arms

/** One audience. step(dt) gives 'call' when the next call is heard, 'late' when it was missed, 'end' at the end; press() 'good', 'early' or '' */
export function audience() {
  const a = { i: -1, t: 0, left: LEAD, done: true, hits: 0, slips: 0, over: false, pose: [0, 0, 0], want: POSE.stand };
  const move = () => { a.done = true; a.want = POSE[CALLS[a.i].k]; };
  a.step = dt => {
    if (a.over) return ''; a.t += dt; a.left -= dt;
    for (let n = 0; n < 3; n++) { const d = a.want[n] - a.pose[n], v = (n === 1 ? 1.25 : 2.2) * dt; a.pose[n] += Math.max(-v, Math.min(v, d)); }
    if (a.want === POSE.shout && a.t > 1.15) a.want = POSE.stand;
    if (a.left <= 0) { if (a.i + 1 >= CALLS.length) { a.over = true; return 'end'; } a.i++; a.t = 0; a.left = CALLS[a.i].s; a.done = false; return 'call'; }
    if (!a.done && a.t > FOLLOW) { move(); a.slips++; return 'late'; }
    return '';
  };
  a.press = () => {
    if (a.over) return ''; if (a.done) { a.slips++; a.hits = Math.max(0, a.hits - 1); return 'early'; }
    move(); if (a.t <= ON_TIME) { a.hits++; return 'good'; } a.slips++; return 'late';
  };
  a.score = () => a.hits / CALLS.length;
  return a;
}
/** Everyone begins at the last stone. A clean audience at the own stone moves one stone nearer to the hall. at: the stone used */
export function promote(rank, at, score) { const now = Number.isInteger(rank) ? Math.max(0, Math.min(11, rank)) : 11; return score >= PASS && at === now && now > 0 ? now - 1 : now; }

// ---- the stone animals on the two terraces of Geunjeongjeon. Places are read off the Korea Heritage Service model that the game shows,
// in its own metres (x east, z towards the court). Names follow the building diary of 1865 to 1868 as read in a 2020 study
// (JAKO202013965595135); where the figure looks like something else, the line says so.
const B = (id, name, side, line, ...at) => ({ id, name, side, line, at });
export const BEASTS = [
  B('haechi', '해치', '남쪽', '옳고 그름을 가린다는 짐승입니다. 계단 맨 앞을 지킵니다.', [-1.93, 2.2, 40.5], [5.23, 2.2, 40.5]),
  B('han', '한', '남쪽', '들개를 닮은 짐승입니다. 호랑이로 보는 사람도 많습니다.', [-1.95, 2.9, 38.25], [5.18, 2.9, 38.25]),
  B('horse', '말', '남쪽', '열두 띠 가운데 정남쪽을 맡습니다.', [-1.6, 3.7, 34.76], [5.6, 3.7, 34.76]),
  B('jujak', '주작', '남쪽', '남쪽 하늘을 지키는 붉은 새입니다.', [-1.6, 4.5, 32.43], [5.64, 4.5, 32.43]),
  B('twin', '쌍법수', '모서리', '월대 모서리마다 한 쌍이 붙어 앉아 불을 막는다고 합니다.', [-26.43, 1.7, 38.5], [29.66, 1.7, 38.4], [-21.34, 3.15, 31.97], [24.67, 3.15, 31.95]),
  B('rabbit', '토끼', '동쪽', '열두 띠 가운데 정동쪽을 맡습니다.', [30.16, 3, .3], [30.16, 3, 3.33]),
  B('dragon', '청룡', '동쪽', '동쪽 하늘을 지키는 푸른 용입니다.', [24.46, 4.4, .01], [24.48, 4.4, 3.01]),
  B('camel', '낙타', '동쪽', '소처럼 보이지만 공사 기록에는 낙타로 적혀 있습니다.', [30.15, 2.95, 16.11], [30.19, 2.95, 19.39]),
  B('gyo', '교룡', '동쪽', '물에 사는 용입니다. 뱀으로 보는 사람도 있습니다.', [24.45, 4.35, 15.66], [24.45, 4.35, 18.77]),
  B('rat', '쥐', '북쪽', '열두 띠 가운데 정북쪽을 맡습니다.', [.34, 3, -21.6], [3.63, 3, -21.6]),
  B('hyeonmu', '현무', '북쪽', '거북과 뱀이 한 몸입니다. 북쪽 하늘을 지킵니다.', [.38, 4.45, -16.4], [3.6, 4.45, -16.4]),
  B('rooster', '닭', '서쪽', '열두 띠 가운데 정서쪽을 맡습니다.', [-26.16, 3, .36], [-26.2, 3, 3.36]),
  B('tiger', '백호', '서쪽', '서쪽 하늘을 지키는 흰 호랑이입니다.', [-21.12, 4.5, .34], [-21.1, 4.5, 3.31]),
  B('monkey', '원숭이', '서쪽', '아래 월대 난간에서 서쪽을 내다봅니다.', [-26.19, 2.95, 16.08], [-26.19, 2.95, 19.46]),
  B('wolf', '이리', '서쪽', '양처럼 보이지만 공사 기록에는 이리로 적혀 있습니다.', [-21.09, 4.45, 19.36], [-21.1, 4.45, 16.09]),
];
export const LOOK = { near: 5.5, x: .30, y: .45, hold: .75, still: 1.6 };          // metres from the body, share of half the picture, seconds, m/s
/** Is the point in the middle of the picture? n: { x, y, z } after projection, d: metres from the player */
export const inView = (n, d) => d < LOOK.near && n.z < 1 && Math.abs(n.x) < LOOK.x && Math.abs(n.y) < LOOK.y;
/** The side where the next one is, nearest first: something new is always near where one stands */
export function nextSide(found, x, z) { let best = null, bd = 1e9; for (const b of BEASTS) if (!found[b.id]) for (const p of b.at) { const d = Math.hypot(p[0] - x, p[2] - z); if (d < bd) { bd = d; best = b.side; } } return best; }

// ---- the lantern. Changgyeonggung and Deoksugung are open every evening until 21:00 and closed on Mondays.
export const LEND = [18, 21];
export const lending = (hour, weekday) => weekday !== 1 && hour >= LEND[0] && hour < LEND[1];

// ---- Jongmyo. The way from the gate has three lanes of rough stone: the raised one in the middle for the spirits and the incense, the lower
// east one for the king and the west one for the crown prince. The line is that of the path in OpenStreetMap; the widths come from photographs (estimate).
export const LANE = { w: .92, gap: .20, half: 1.76 };          // a lane, the row of cobbles beside it, half of the whole
export const WAY = [[1460.6, -633], [1456.6, -642.5], [1440.5, -682.6], [1396.9, -785.3]];          // three lanes, from the gate
export const SPIRIT = [[1396.9, -785.3], [1366.9, -829.7], [1379.4, -860]];          // the spirits go on alone to the south gate of the main hall
export const ROYAL = [[1399.5, -785.2], [1411.2, -784.6], [1423.1, -784.8], [1433.6, -788.6], [1452, -788.1]];          // king and prince turn to the house where they made ready
/** Nearest place on a line of points: s metres along it, u metres to its right hand, d how far away */
export function along(line, x, z, out = {}) {
  let s0 = 0; out.d = 1e9;
  for (let i = 0; i + 1 < line.length; i++) {
    const [ax, az] = line[i], dx = line[i + 1][0] - ax, dz = line[i + 1][1] - az, l = Math.hypot(dx, dz), t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (l * l))), ex = x - ax - dx * t, ez = z - az - dz * t, d = Math.hypot(ex, ez);
    if (d < out.d) { out.d = d; out.s = s0 + t * l; out.u = (ez * dx - ex * dz) / l; } s0 += l;
  }
  out.length = s0; return out;
}
/** Which lane: 'spirit', 'king' (east, on the right going in), 'prince' or '' */
export function laneAt(x, z, tmp = {}) {
  const a = along(WAY, x, z, tmp); if (a.d <= LANE.half) return Math.abs(a.u) <= LANE.w / 2 + LANE.gap / 2 ? 'spirit' : a.u > 0 ? 'king' : 'prince';
  return along(SPIRIT, x, z, tmp).d <= LANE.w / 2 + .1 ? 'spirit' : '';
}
export const TOLL = 2.2, WALKED = 140;          // metres along the middle that are more than a crossing; metres of a side lane that count as the whole way
/** Walks along with the feet. step(lane, metres) gives 'spirit' once when the middle is walked and not just crossed, 'king' or 'prince' when a lane was walked through */
export function pilgrim() {
  const p = { lane: '', on: 0, side: 0, which: '', off: 0, told: false };
  p.step = (lane, m) => {
    if (lane === 'spirit') { p.on += m; if (p.on > TOLL && !p.told) { p.told = true; p.side = 0; return 'spirit'; } return ''; }
    if (!lane) { p.off += m; if (p.off > 6) { p.on = p.side = 0; p.told = false; } return ''; }
    p.off = 0; p.on = Math.max(0, p.on - m); if (!p.on) p.told = false;
    if (lane !== p.which) { p.which = lane; p.side = 0; } const was = p.side; p.side += m; return was < WALKED && p.side >= WALKED ? lane : '';
  };
  return p;
}

// ---- the cat. It is somewhere else every day. Whoever runs at it sees it go, whoever crouches and waits may touch it.
export const CAT = { fast: 2.6, scare: 7, reach: 2.2, trust: 3.2, stroke: 6 };          // m/s, metres, metres, seconds of waiting, seconds of stroking
export const catPlace = (day, n) => ((day * 7 + 3) % n + n) % n;
