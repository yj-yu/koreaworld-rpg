// Rules of the top of Namsan (public/sites/namsan-summit.js): hours of the beacon, the half tokens, the eight views, how old a lock is. No browser needed.
// Beacon rite: Tuesday to Sunday 11:00 to 12:10, not in rain (korean.visitseoul.net/events/2024-NamsanBongsu/KOP34w5l3). Its order, watch, patrol, token,
//   fire with one column of smoke, is from mediahub.seoul.go.kr/archives/2006997. The minutes of each part are estimates (추정).
// The fire at dusk is play: the real place lights by day only. In Joseon times one fire each evening told the palace that all was well.
export const STAGES = [['watch', 11], ['patrol', 11.33], ['token', 11.58], ['ready', 11.83], ['fire', 12], [null, 12.17]];
/** part of the rite at this hour. dow: 0 is Sunday */
export function stage(hour, dow, wet) { if (dow === 1 || wet || hour < 11 || hour >= 12.17) return null; let s = null; for (const [id, h] of STAGES) if (hour >= h - 1e-9) s = id; return s; }
/** how strongly the beacon burns (0..1) and how much of it shows as smoke. set: hour of sunset */
export function burn(hour, dow, wet, set, own = false) {
  if (wet) return 0; const ramp = (a, b) => hour < a || hour > b ? 0 : Math.min(1, (hour - a) / .06, (b - hour) / .15);
  return Math.max(own ? 1 : 0, dow === 1 ? 0 : ramp(12, 12.6), ramp(set - .1, set + 1.2));
}
/** may a visitor light it now */
export const canLight = (hour, dow, wet, set) => !wet && (['ready', 'fire'].includes(stage(hour, dow, wet)) || hour >= set - .5 && hour <= set + 1.2);

// what the number of fires meant
export const FIRES = ['평안해요', '적이 나타났어요', '적이 국경에 가까이 왔어요', '적이 국경을 넘었어요', '싸움이 벌어졌어요'];

const BAR = ' ▁▂▃▄▅▆▇', rnd = s => () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
/** a token cut in two: the heights of both halves add up to eight at every tooth */
export function token(seed) {
  const r = rnd(seed * 7919 + 17), a = Array.from({ length: 5 }, () => 1 + Math.floor(r() * 7)), fit = a.map(v => 8 - v), draw = h => h.map(v => BAR[v]).join('');
  const off = k => fit.map((v, i) => i === k ? (v > 4 ? v - 3 : v + 3) : v), k = Math.floor(r() * 5), all = [draw(fit), draw(off(k)), draw(off((k + 2) % 5))], turn = Math.floor(r() * 3);
  return { show: draw(a), options: all.map((_, i) => all[(i + turn) % 3]), right: (3 - turn) % 3 };
}

/** month and day of the Korean lunar calendar */
export function lunar(t) { try { const p = new Intl.DateTimeFormat('en-u-ca-dangi', { month: 'numeric', day: 'numeric', timeZone: 'Asia/Seoul' }).formatToParts(t), n = k => parseInt(p.find(q => q.type === k)?.value, 10) || 0; return [n('month'), n('day')]; } catch { return [0, 0]; } }

// Eight views of Namsan by Jeong I-o, about 1400 (mediahub.seoul.go.kr/archives/2017389). When each can be seen here is ours.
export const VIEWS = [
  { id: 'cloud', ko: '운횡북궐, 구름 걸린 북쪽 궁궐', hint: '이른 아침이나 흐린 날', at: [37.5796, 126.977], when: q => q.hour >= 5 && q.hour < 9 || ['haze', 'rain', 'snow'].includes(q.mode) },
  { id: 'river', ko: '수창남강, 물이 가득한 남쪽 한강', hint: '장마철이나 비 오는 날', at: [37.5165, 126.99], when: q => q.month === 7 || q.month === 8 || q.mode === 'rain' },
  { id: 'flower', ko: '암저유화, 바위 밑에 핀 꽃', hint: '4월과 5월의 낮', at: [37.5535, 126.9865], when: q => (q.month === 4 || q.month === 5) && !q.night },
  { id: 'pine', ko: '영상장송, 고개 위의 큰 소나무', hint: '겨울 낮', at: [37.5504, 126.9895], when: q => (q.month === 12 || q.month <= 2) && !q.night },
  { id: 'spring', ko: '삼춘답청, 봄풀을 밟는 나들이', hint: '음력 3월의 낮', at: [37.5569, 126.9935], when: q => q.lunar[0] === 3 && !q.night },
  { id: 'climb', ko: '구일등고, 중양절에 높은 곳 오르기', hint: '음력 9월 초하루부터 보름까지', at: [37.6586, 126.978], when: q => q.lunar[0] === 9 && q.lunar[1] <= 15 },
  { id: 'lantern', ko: '척헌관등, 언덕에서 보는 연등', hint: '음력 4월 보름 전의 밤', at: [37.5738, 126.9818], when: q => q.lunar[0] === 4 && q.lunar[1] <= 15 && q.night },
  { id: 'stream', ko: '연계탁영, 개울물에 갓끈 씻기', hint: '6월부터 9월까지의 낮', at: [37.5588, 126.9945], when: q => q.month >= 6 && q.month <= 9 && !q.night },
];

export const COLORS = [['빨강', 0xc8202a], ['분홍', 0xf07fa6], ['노랑', 0xf0b41e], ['초록', 0x2f9a5a], ['파랑', 0x2467c4], ['금색', 0xc99a3c]];
export const WISHES = ['우리 오래오래 함께', '가족 모두 건강하게', '시험에 꼭 붙게 해 주세요', '친구와 다시 여기 오기', '올해의 나, 잘하고 있어', '온 세상이 평안하기를'];
export const KEEP = 12, PRICE = 8000; // the price is an estimate
export const days = (t, now) => Math.max(0, Math.floor((now + 324e5) / 864e5) - Math.floor((t + 324e5) / 864e5));
/** adds a lock; the rail keeps the newest twelve */
export const hang = (list, lock) => [...list, lock].slice(-KEEP);
/** what time has done to a lock: 0 today, 1 later, 2 after 100 days, 3 after a year */
export const patina = d => d >= 365 ? 3 : d >= 100 ? 2 : d >= 1 ? 1 : 0;

// around the centre, as the visitor turns: north, east, south, west
export const AROUND = [['북쪽은 북악산, {n} km', 37.593, 126.9737], ['동쪽은 낙산, {n} km', 37.5806, 127.0075], ['남쪽은 한강, {n} km', 37.515, 126.989], ['서쪽은 인왕산, {n} km', 37.585, 126.9577]];
