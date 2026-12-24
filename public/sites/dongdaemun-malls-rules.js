// The malls of Dongdaemun as rules without a page: hours, what is on the racks tonight, haggling, the style of the day, the dance.
// Hours: koreatodo.com/dongdaemun-best-shopping-malls, creatrip.com/en/blog/2077, ktriptips.com/kor/shopping/273758,
//   info.koreacharts.com/tour/en/273757. They disagree about the end of the night (Migliore 02:00 or 04:30, Hello apM 01:00 or
//   04:20); the hours here follow the later or the more often named one. What each floor sells, and prices, are estimates (추정)
//   except: Migliore has shops from B2 to 9F with restaurants on 9F, Doota from B2 to 5F, Good Morning City sells on 1F to 3F.
const { abs, min, max, floor, round } = Math;
export const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822519); return (h ^ h >>> 13) >>> 0; };

// open and close in hours, past midnight above 24. off: the weekday it stays shut (0 Sunday), rate: price level, deal: whether one can haggle
export const MALLS = [
  { id: 'migliore', name: '밀리오레', open: 10.5, close: 26, off: 1, rate: 1, deal: 1, floors: [['지하 2층 신발', 'shoe'], ['1층 여성복', 'women'], ['3층 남성복', 'men'], ['4층 가방, 액세서리', 'acc'], ['9층 식당가', 'food']] },
  { id: 'apm', name: '헬로apm', open: 10 + 1 / 3, close: 28 + 1 / 3, off: 2, rate: .9, deal: 1, floors: [['1층 액세서리', 'acc'], ['2층 여성복', 'women'], ['4층 남성복', 'men'], ['5층 신발', 'shoe'], ['꼭대기 층 푸드코트', 'food']] },
  { id: 'doota', name: '두타몰', open: 10.5, close: 24, off: -1, rate: 1.5, deal: 0, floors: [['지하 1층 디자이너 편집숍', 'women'], ['1층 액세서리', 'acc'], ['3층 남성복', 'men'], ['4층 신발', 'shoe'], ['5층 푸드코트', 'food']] },
  { id: 'gm', name: '굿모닝시티', open: 10.5, close: 25, off: 2, rate: .85, deal: 1, floors: [['1층 여성복', 'women'], ['2층 운동화', 'shoe'], ['3층 남성복', 'men']] },
];
export const mallOf = id => MALLS.find(m => m.id === id);
/** the night belongs to the day it began on, and so does the closing day */
export function isOpen(m, h, wd) { const late = h < m.close - 24; if (late) wd = (wd + 6) % 7; return wd !== m.off && (late || h >= m.open && h < m.close); }
export const nightOf = (day, h) => h < 6 ? day - 1 : day;
/** the signs and screens of the row: full until 5 in the morning, a glimmer until the doors open (estimate) */
export const signs = h => h >= 5 && h < 5.5 ? 1 - (h - 5) * 1.7 : h >= 5.5 && h < 10 ? .15 : 1;

export const COLOURS = [['검정', '#1b1c20'], ['흰색', '#f2f2ef'], ['회색', '#8a8d92'], ['빨강', '#c0392b'], ['남색', '#22304a'], ['파랑', '#1a5fb4'], ['연청', '#6f93b8'], ['분홍', '#f7c6d9'], ['민트', '#bfe3d0'], ['라벤더', '#d9c8f0'], ['노랑', '#f0c52e'], ['카멜', '#b08a5b'], ['초록', '#2f7d5b'], ['주황', '#ff6a1f']];
// kind, name, price in won, and what it is in the wardrobe: m and f are the pieces for the two bodies, acc one accessory
export const GOODS = [
  ['women', '니트', 29000, { slot: 'top', m: 'm-casual2', f: 'f-casual' }], ['women', '블라우스', 32000, { slot: 'top', m: 'm-adventurer', f: 'f-formal' }], ['women', '슬랙스', 35000, { slot: 'legs', m: 'm-suit', f: 'f-suit' }], ['women', '머플러', 15000, { acc: ['scarf', 'wrap'] }],
  ['men', '셔츠', 32000, { slot: 'top', m: 'm-adventurer', f: 'f-adventurer' }], ['men', '블레이저', 69000, { slot: 'top', m: 'm-suit', f: 'f-suit' }], ['men', '청바지', 39000, { slot: 'legs', m: 'm-casual2', f: 'f-casual' }], ['men', '비니', 12000, { acc: ['hat', 'beanie'] }],
  ['acc', '베레모', 15000, { acc: ['hat', 'beret'] }], ['acc', '버킷햇', 15000, { acc: ['hat', 'bucket'] }], ['acc', '선글라스', 12000, { acc: ['glasses', 'sun'] }], ['acc', '링 귀걸이', 6000, { acc: ['ear', 'hoops'] }], ['acc', '크로스백', 25000, { acc: ['back', 'cross'] }], ['acc', '머플러', 15000, { acc: ['scarf', 'wrap'] }],
  ['shoe', '스니커즈', 35000, { slot: 'feet', m: 'm-casual2', f: 'f-casual' }], ['shoe', '구두', 45000, { slot: 'feet', m: 'm-suit', f: 'f-suit' }], ['shoe', '워커', 49000, { slot: 'feet', m: 'm-adventurer', f: 'f-punk' }],
];
export const FOODS = [['잔치국수', 7000], ['돌솥비빔밥', 10000], ['돈가스', 11000], ['떡볶이와 순대', 9000]];
/** four things on the racks of a floor; other colours every day */
export function racks(mall, kind, day) {
  const list = GOODS.filter(g => g[0] === kind), out = [], seen = new Set();
  for (let i = 0; out.length < 4 && i < 40; i++) {
    const r = hash(`${mall.id}|${kind}|${day}|${i}`), g = list[i % list.length], c = COLOURS[(r >>> 5) % COLOURS.length], key = g[1] + c[0]; if (seen.has(key)) continue; seen.add(key);
    out.push({ key, name: g[1], colour: c[0], hex: c[1], wear: g[3], won: round(g[2] * mall.rate / 1000) * 1000 });
  }
  return out;
}
/** asking for less, once per piece: the later, the softer; now and then nothing at all. Answers the new price */
export function haggle(won, seed, h) {
  const r = hash('deal|' + seed) % 100; if (r < 14) return won;
  const late = h >= 23 || h < 6, off = (late ? .15 : .05) + (r % 10) / 100 + (r > 94 ? .15 : 0); return max(1000, floor(won * (1 - off) / 500) * 500);
}
/** the profile of the avatar with a piece put on */
export function dressed(profile, piece) {
  const p = structuredClone(profile), w = piece.wear; p.colors ||= {}; p.acc ||= {};
  if (w.acc) p.acc[w.acc[0]] = [w.acc[1], piece.hex]; else { p[w.slot] = `${p.body === 'f' ? w.f : w.m}-${w.slot}`; p.colors[{ top: 'top', legs: 'bottom', feet: 'shoes' }[w.slot]] = piece.hex; if (w.slot === 'top') p.trim = null; }
  return p;
}

// ---- the style of the day
export function hsl(hex) { const n = parseInt(hex.slice(1), 16), r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255, a = max(r, g, b), z = min(r, g, b), d = a - z, l = (a + z) / 2; return [d ? ((a === r ? (g - b) / d + 6 : a === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60) % 360 : 0, d && l > 0 && l < 1 ? d / (1 - abs(2 * l - 1)) : 0, l, d]; }
const calm = c => { const [, , , d] = hsl(c); return d < .13; }, turn = (a, b) => { const d = abs(a - b) % 360; return min(d, 360 - d); };
const share = (list, f) => list.length ? list.filter(f).length / list.length : 0, red = c => { const [h, , l, d] = hsl(c); return d > .3 && l < .65 && (h < 16 || h > 340); }, blue = c => { const [h, , , d] = hsl(c); return d > .1 && h > 195 && h < 240; };
const all = k => [k.top, k.bottom, k.shoes, ...k.acc.map(a => a[2])], has = (k, ...n) => k.acc.some(a => n.includes(a[1]) || n.includes(a[0]));
export const THEMES = [
  { name: '새벽 모노톤', hint: '검정, 흰색, 회색만으로 입어 보세요.', fit: k => share(all(k), calm) ** 2 },
  { name: '빨간 포인트 하나', hint: '빨강은 딱 한 곳에만, 나머지는 차분하게요.', fit: k => { const c = all(k), n = c.filter(red).length; return n === 1 ? .5 + .5 * share(c.filter(x => !red(x)), calm) : n ? .35 : .1; } },
  { name: '파스텔 산책', hint: '분홍, 민트, 라벤더처럼 연한 색이 좋아요.', fit: k => share(all(k), c => { const [, , l, d] = hsl(c); return l > .74 && d > .06; }) },
  { name: '푸른 밤', hint: '남색부터 연청까지 푸른색을 겹쳐 보세요.', fit: k => min(1, share(all(k), blue) * 1.35) },
  { name: '겨울 껴입기', hint: '모자와 머플러를 함께 두르면 좋아요.', fit: k => (has(k, 'scarf') ? .5 : 0) + (has(k, 'beanie', 'beret', 'bucket') ? .5 : 0) },
  { name: '네온 거리', hint: '전광판에 지지 않는 쨍한 색을 하나 골라 보세요.', fit: k => { const n = all(k).filter(c => { const [, s, l, d] = hsl(c); return d > .55 && s > .6 && l > .35; }).length; return n === 1 ? 1 : n === 2 ? .8 : n ? .5 : .1; } },
  { name: '한 가지 색으로', hint: '같은 색을 진하고 연하게 겹쳐 입어 보세요.', fit: k => { const c = all(k).map(hsl).filter(x => x[3] > .08); if (c.length < 2) return .15; const h = c[0][0]; return share(c, x => turn(x[0], h) < 32) * (.4 + .6 * min(1, c.length / 3)); } },
];
export const themeOf = day => THEMES[((day * 3 + 1) % THEMES.length + THEMES.length) % THEMES.length];
/** 0 to 100 with the reasons: the theme 55, colours that go together 30, accessories 15 */
export function judge(k, theme) {
  const fit = theme.fit(k), hues = []; for (const c of all(k)) { const [h, , , d] = hsl(c); if (d > .13 && !hues.some(x => turn(x, h) < 34)) hues.push(h); }
  const apart = abs(hsl(k.top)[2] - hsl(k.bottom)[2]), n = hues.length, pair = n === 2 && turn(hues[0], hues[1]);
  const match = (n === 0 ? .85 : n === 1 ? 1 : n === 2 ? (pair > 140 || pair < 70 ? .9 : .65) : .35) * (apart > .12 ? 1 : .8), m = k.acc.length, extra = [.3, .9, 1, .8][m] ?? .4;
  const say = [fit > .8 ? '주제를 정확히 읽었어요.' : fit > .45 ? '주제가 반쯤 보여요.' : '오늘 주제와는 조금 멀어요.', match > .8 ? '색끼리 사이가 좋아요.' : match > .55 ? '색 하나만 덜어 내면 더 좋겠어요.' : '색이 너무 많아서 눈이 바빠요.', m === 0 ? '소품이 하나 있으면 좋겠어요.' : m > 3 ? '소품은 두 개쯤이 딱 좋아요.' : '소품이 옷을 살려 줘요.'];
  const score = round(55 * fit + 30 * match + 15 * extra); return { score, say, grade: score >= 85 ? 3 : score >= 65 ? 2 : score >= 45 ? 1 : 0 };
}

// ---- the stage: a cover dance in the evening. Press on every fourth beat.
export const SHOW = [18.5, 22], BEAT = 60 / 126, CALLS = 8, LEAD = 8; // the dance of public/people/gestures.js sways twice in 2 / 1.05 s
export const showOn = (h, wet) => h >= SHOW[0] && h < SHOW[1] && !wet;
/** which beat of the dance: -LEAD to -1 is the way in, then CALLS bars of four */
export const beatAt = t => floor(t / BEAT) - LEAD;
export const DANCE = (LEAD + CALLS * 4) * BEAT + 1;
/** a press at t seconds: which call it was meant for and how close it came, or null when none is near */
export function press(t) { const i = round((t / BEAT - LEAD - 3) / 4), off = abs(t - (LEAD + i * 4 + 3) * BEAT); return i < 0 || i >= CALLS || off > .42 ? null : { i, good: off < .13 ? 2 : off < .28 ? 1 : 0 }; }
export const danceScore = marks => round([...marks].reduce((a, b) => a + b, 0) / (CALLS * 2) * 100);
