// The shops of Yeongcheon Market with the signs they have today. Since the renewal of 2022 to 2023 every shop has the same kind: an orange lit board
// with white letters over the front and a white lit box at its north end, read from both sides, with the number of the stall in green.
//   Seen by eye in: mediahub.seoul.go.kr/archives/2014214 (April 2025, looking south from the stalls A 33 and B 33), archives/2009077 (September 2023),
//   weekly.khan.co.kr 202105171506361 (May 2021), Kakao road view of June 2026 at both mouths. No picture is kept.
//   Read there: 한방족발, 열쇠수리, 부흥수산, 여수건어물, 수입코너 | 청춘식빵, 고기백화점, 밀알축산, 송림선식, 안가의소쿠리, 찐옥수수, and 만나김밥, 영천닭강정, 군산김치,
//   깨비뚝닭강정, 아리곳간, 태백건강원, 홍가네, 은별수산, 성북수산. The other names are those of the game's shop data at the same place.
//   Order, widths, stall numbers (one for 2.07 m) and what a shop sells where its name does not say it: estimates (추정). Shops without a name are closed, their name is not known.
//   Telephone numbers are not copied: the exchange 000 does not exist.
// [side, from, to (metres along the lane), over the name, name in one or two lines, what it sells, small print, picture on the board, older sign that still hangs]
const E = -1, W = 1;
export const SHOPS = [
  [E, 10.6, 14.6, '', ['해동', '상회'], 'dried', '멸치 김 건어물', 'anchovy'],
  [E, 14.6, 18.8, '원조', ['만나', '김밥'], 'kimbap', '김밥 떡볶이 가정식백반', 'kimbap', 'manna'],
  [E, 18.8, 22.6, '', ['옛날', '꽈배기'], 'fried', '찹쌀도넛 팥도넛', 'twist'],
  [E, 22.6, 27, '', ['현대할인', '마트'], 'mart', '생활용품 식품', 'wares'],
  [E, 27, 31, '', ['이가네'], 'banchan', '매일 만드는 반찬', 'egg-roll'],
  [E, 31, 35.2, '', ['진이', '떡방'], 'tteok', '떡 도매 소매', 'ricecake-half'],
  [E, 35.2, 39.4, '', ['대천', '마트'], 'mart', '식품 잡화', 'wares'],
  [E, 39.4, 43.4, '영천', ['원조', '꽈배기'], 'fried', '찹쌀 꽈배기', 'twist'],
  [E, 43.4, 48.8, '', ['근우', '상회'], 'veg', '채소 과일', 'cabbage'],
  [E, 61.7, 65.6, '', ['장군', '떡집'], 'tteok', '떡 전문', 'ricecake-half'],
  [E, 65.6, 69.8, '', ['골목', '식당'], 'food', '식사 안주', 'smalljeon'],
  [E, 69.8, 75.4, '가마솥', ['한방', '족발'], 'jokbal', '한방족발 매운미니족발', 'trotters', 'jokbal'],
  [E, 75.4, 79.6, '', ['열쇠', '수리'], 'keys', '열쇠 도장 수리', '', 'dark'],
  [E, 79.6, 84.8, '', ['부흥', '수산'], 'fish', '생선 해산물', 'mackerel'],
  [E, 84.8, 89.6, '', ['여수', '건어물'], 'dried', '건어물 도매 소매', 'anchovy'],
  [E, 89.6, 93.6, '영천', ['수입', '코너'], 'mart', '건강기능식품', 'jujube', 'import'],
  [E, 93.6, 98.4, '', ['홍가네'], 'food', '물냉면 비빔냉면', 'egg-roll', 'hong'],
  [E, 98.4, 103.3, '맷돌', ['만나', '떡볶이'], 'snack', '떡볶이 순대 튀김', 'tteokbokki', 'mannat'],
  [E, 107.2, 112.4, '', ['영천', '수산'], 'fish', '활어 생선 도매', 'mackerel'],
  [E, 112.4, 116.8, '', ['김보민', '잡곡'], 'grain', '잡곡 누룽지 땅콩', 'bean'],
  [E, 116.8, 121.3, '원조', ['즉석', '어묵'], 'snack', '즉석어묵 튀김', 'egg-roll', 'eomuk'],
  [E, 125.2, 129.6, '도깨비', ['손칼', '국수'], 'food', '손칼국수 수제비', 'dumpling'],
  [E, 129.6, 134, '', ['궁전', '식당'], 'food', '백반 찌개', 'kimchi'],
  [E, 134, 138.4, '우리집', ['반찬'], 'banchan', '반찬 김치', 'spinach'],
  [E, 138.4, 142.4, '', ['일번지'], 'food', '식사 안주', 'smalljeon'],
  [E, 142.4, 146.4, '', ['삼성사'], 'clothes', '의류 잡화', ''],
  [E, 146.4, 151, '삼미', ['가마솥', '꽈배기'], 'fried', '가마솥 꽈배기', 'twist'],
  [E, 151, 155.4, '', ['떡마을'], 'tteok', '떡 주문', 'ricecake-half'],
  [E, 155.4, 159.4, '', ['왕기'], 'food', '식사', 'dumpling'],
  [E, 159.4, 164, '기호네', ['곱창'], 'food', '순대곱창볶음', 'trotters'],
  [E, 164, 168.2, '', ['마코'], 'clothes', '의류', ''],
  [E, 168.2, 172.4, '', ['은혜', '유통'], 'mart', '식품 유통', 'wares'],
  [E, 172.4, 177, '땅스', ['부대', '찌개'], 'food', '포장 배달', 'tteokbokki', 'red'],
  [E, 177, 181, '', ['한빛', '안경'], 'window', '안경', ''],
  [E, 181, 185.8, '애완용품', ['백화점'], 'mart', '사료 간식 용품', ''],
  [E, 185.8, 190.2, '', ['손씨네'], 'food', '식사 안주', 'smalljeon'],
  [E, 190.2, 195, '', ['성북', '수산'], 'fish', '각종 생선 식당 납품', 'squid', 'seongbuk'],
  [E, 195, 200.4, '', ['은별', '수산'], 'fish', '생선 조개', 'clam', 'eunbyeol'],
  [E, 200.4, 208.2, '', ['석교', '식당'], 'food', '국밥 식사', 'trotters'],
  [E, 208.2, 212.6, '', null, 'shut'],
  [E, 212.6, 217.8, '못난이만두', ['찰옥', '수수'], 'dumpling', '만두 찐빵 옥수수', 'dumpling'],
  [E, 217.8, 222.4, '한상영천', ['생선', '구이'], 'food', '생선구이', 'mackerel'],
  [E, 222.4, 226.6, '', ['루나', '쥬얼리'], 'window', '귀금속 시계', ''],
  [E, 226.6, 232, '성진', ['농산물'], 'veg', '농산물 직송', 'radish'],
  [E, 232, 236.6, '', ['명신', '라사'], 'clothes', '양복 수선', ''],
  [E, 236.6, 241, '', null, 'shut'],

  [W, 3.6, 10, '야채 청과', ['밭에', '가자'], 'veg', '야채 과일', 'lettuce'],
  [W, 10, 14.8, '영천', ['떡볶', '이야'], 'snack', '떡볶이 튀김 순대', 'tteokbokki'],
  [W, 14.8, 19, '', null, 'shut'],
  [W, 19, 23.6, '영천', ['닭강정'], 'chicken', '닭강정 통닭', 'trotters', 'gangjeong'],
  [W, 23.6, 28, '', ['옛날', '떡볶이'], 'snack', '떡볶이 어묵', 'tteokbokki'],
  [W, 28, 32.4, '', null, 'shut'],
  [W, 32.4, 37.4, '', ['슈즈', '랜드'], 'shoes', '신발', ''],
  [W, 37.4, 43.4, '', null, 'shut'],
  [W, 47.6, 52, '', ['군산', '김치'], 'kimchi', '김치 젓갈', 'kimchi', 'gunsan'],
  [W, 52, 56.6, '베트남시장', ['쌀국수'], 'food', '쌀국수 분짜 월남쌈', 'spinach'],
  [W, 56.6, 62.6, '', ['양식', '이네'], 'food', '족발 안주', 'trotters'],
  [W, 65.2, 69.8, '조선', ['순대국'], 'food', '순대국 머리고기', 'trotters'],
  [W, 69.8, 74.2, '', ['청춘', '식빵'], 'bread', '우유식빵 밤식빵', 'loaf', 'bread'],
  [W, 74.2, 79.4, '독립문', ['고기', '백화점'], 'meat', '축산물 도매 소매 식당 납품', 'beefthin'],
  [W, 79.4, 85, '독립문', ['밀알', '축산'], 'meat', '한우 한돈 도매 소매', 'porkbelly', 'miral'],
  [W, 85, 88.3, '', ['송림', '선식'], 'grain', '선식 미숫가루', 'bean'],
  [W, 93.7, 98.6, '', ['안가의', '소쿠리'], 'mart', '그릇 소쿠리', 'wares'],
  [W, 98.6, 102.6, '', ['찐', '옥수수'], 'dumpling', '옥수수 찐빵', 'dumpling'],
  [W, 102.6, 107.4, '365', ['생생', '축산'], 'meat', '한우 한돈', 'beefthin', 'saeng'],
  [W, 107.4, 111.8, '깨비뚝', ['닭강정'], 'chicken', '닭강정', 'trotters', 'kkaebi'],
  [W, 111.8, 116, '태백', ['건강원'], 'health', '건강원', 'jujube', 'taebaek'],
  [W, 116, 120.6, '', ['아리', '곳간'], 'banchan', '반찬 전 김치', 'smalljeon', 'ari'],
  [W, 120.6, 125, '', ['완도집'], 'fish', '전복 해산물', 'clam'],
  [W, 125, 129.4, '도깨비', ['칼국수'], 'food', '칼국수', 'dumpling'],
  [W, 129.4, 133.6, '영천', ['만두'], 'dumpling', '고기만두 김치만두', 'dumpling'],
  [W, 133.6, 138.8, '홍천우리소', ['한우', '전문'], 'meat', '한우 전문 판매', 'beefthin', 'hanu'],
  [W, 149.6, 154.4, '', ['독립문', '맛집'], 'food', '생선회 해물', 'squid'],
  [W, 154.4, 158.6, '', ['승희', '패션'], 'clothes', '숙녀복', ''],
  [W, 158.6, 162.6, '', ['레오', '규니'], 'clothes', '의류', ''],
  [W, 162.6, 166.8, '', ['늘사랑'], 'clothes', '속옷 양말', ''],
  [W, 166.8, 171.6, '', ['초장집'], 'food', '생선회 초장', 'squid'],
  [W, 171.6, 175.6, '', ['원일', '상회'], 'dried', '건어물 잡화', 'pollack'],
  [W, 175.6, 179.6, '', null, 'shut'],
  [W, 183.2, 188.4, '대성집', ['도가', '니탕'], 'food', '도가니탕', 'trotters'],
  [W, 188.4, 192.2, '', ['석교', '수산'], 'fish', '생선 젓갈', 'mackerel'],
  [W, 192.2, 196, '', ['최가', '상회'], 'banchan', '수제 떡갈비', 'smalljeon'],
  [W, 204.2, 208.4, '', ['더풍년'], 'banchan', '반찬 김치', 'kimchi'],
  [W, 208.4, 212.6, '', ['다대기'], 'food', '식사', 'dumpling'],
  [W, 217, 222.6, '우리축산물', ['도매', '센터'], 'meat', '축산물 도매', 'porkbelly'],
  [W, 222.6, 227.4, '', ['진국', '수산'], 'fish', '생선 도매', 'mackerel'],
  [W, 227.4, 232.4, '', ['칠성', '통닭'], 'chicken', '통닭 튀김', 'smalljeon'],
  [W, 232.4, 240.6, '', ['영천', '청과'], 'fruit', '과일 도매 소매', 'apple'],
].map(([side, from, to, over, name, sells, small = '', dish = '', old = '']) => ({ side, from, to, over, name, sells, small, dish, old }));

// ---- boards for kit/signs.js. u to the right seen from the lane, v up, d out of the wall
const { min, max } = Math, DAY = 2.62, ORANGE = '#f58410', WHITE = '#ffffff', CASE = '#4c4745', INK = '#17181c', GREEN = '#1f8a5b', RED = '#c9252c', NAVY = '#22356f', BLACK = 8;
const wide = (s, h) => [...s].reduce((a, c) => a + (c === ' ' ? .32 : /[0-9,.]/.test(c) ? .56 : .93), 0) * h;
/** a number nobody can have */
const number = q => `000-${1000 + (Math.round(q.from * 977) + (q.side > 0 ? 4111 : 0)) % 9000}`;
/** number of the stalls: A on the east side, B on the west side, counted from the north */
export const stall = q => { const a = Math.max(1, Math.floor(q.from / 2.07) + 1), b = Math.max(a, Math.floor((q.to - .6) / 2.07)); return [q.side < 0 ? 'A' : 'B', a === b ? `${a}` : `${a},${b}`]; };
// the mark of the market: the gate in red with its two legs in green, white and navy
const gate = (u, v, s, d, lit = DAY) => [['band', u, v + s * .33, s, s * .2, d, '#e0525a', lit], ['band', u - s * .42, v + s * .46, s * .16, s * .1, d, '#e0525a', lit], ['band', u + s * .42, v + s * .46, s * .16, s * .1, d, '#e0525a', lit],
  ...[-1, 1].flatMap(k => [['band', u + k * s * .3, v + s * .1, s * .26, s * .12, d, '#3f9b78', lit], ['band', u + k * s * .3, v - s * .12, s * .26, s * .24, d, '#f4ead6', lit], ['band', u + k * s * .3, v - s * .36, s * .28, s * .1, d, '#3b4a8c', lit]])];
/** the orange board over a shop, w x h, its face .1 out of the wall */
export function fascia(q, w, h) {
  const d = .1, on = q.old !== 'dark', lit = on ? DAY + .12 : DAY - .1, parts = [['box', 0, 0, w - .02, h, d, on ? ORANGE : '#b9684a', lit, CASE]]; if (!q.name) return { w, h, parts: [['box', 0, 0, w - .02, h, d, '#a5603a', DAY - .15, CASE]] };
  const [side, no] = stall(q), left = -w / 2 + .3, dish = q.dish ? .62 : 0, name = q.name.join(''), full = q.over && !['원조', '야채 청과', '가마솥', '맷돌'].includes(q.over) ? q.over + (q.sells === 'meat' || q.over.length > 4 ? ' ' : '') + name : name, right = w / 2 - .12 - dish - (dish ? .1 : 0), from = left + .28, room = right - from;
  parts.push(...gate(left, -.06, .24, d + .004), ['print', '독립문영천시장', left, -h * .33, .36, .055, d + .004, '#fbe6cf', 9, 0, DAY], ['disc', left, h * .33, .062, d + .004, '#2b5a4a', DAY], ['print', side + no, left, h * .33, .11, .05, d + .008, WHITE, 9, 0, DAY]);
  // the name: broad white letters a little narrower than high, with the small print below them
  const over = q.over && full === name ? q.over : '', low = q.small && w > 3.4 ? .15 : 0, ow = over ? Math.min(.62, wide(over, .2)) : 0, nh = h * (low ? .64 : .74), nw = Math.min(room - (ow ? ow + .1 : 0), wide(full, nh) * 1.02), u0 = from + (ow ? ow + .1 : 0), u = u0 + nw / 2 + Math.max(0, (room - (ow ? ow + .1 : 0) - nw) * .35), v = low ? .085 : 0;
  if (ow) parts.push(['print', over, u - nw / 2 - .08 - ow / 2, v + .04, ow, Math.min(.2, ow / over.length * 1.1), d + .004, q.old === 'jokbal' ? '#3a2417' : '#fff3df', q.old === 'jokbal' ? 3 : 9, 0, DAY]);
  for (const o of [-.007, .007]) parts.push(['print', full, u + o, v, nw, nh, d + .006 + o / 9, on ? WHITE : '#e2c9bd', BLACK, 0, on ? 3.1 : DAY]); // broad strokes: printed twice a little apart
  if (low) { const t = q.small, tw = Math.min(nw * .72, wide(t, .13)); parts.push(['print', t, u - nw / 2 + tw / 2, -h * .37, tw, .115, d + .004, '#fff1de', 9, 0, DAY]); }
  // the telephone number in a red pill, at the foot on the right
  const pw = .66, pu = right - pw / 2 + (dish ? 0 : -.02), pv = -h * .35; if (w > 3.6) parts.push(['box', pu, pv, pw, .13, d + .004, RED, DAY, RED], ['print', number(q), pu, pv, pw * .8, .085, d + .012, WHITE, 9, 0, DAY]);
  if (dish) parts.push(['box', w / 2 - .12 - dish / 2, .015, dish, h * .8, d + .004, '#fbf6ea', DAY, '#fbf6ea']); // the picture of the food lies on it (yeongcheon-shops.js)
  return { w, h, parts, dish: dish && { u: w / 2 - .12 - dish / 2, v: .015, w: dish - .05, h: h * .8 - .05, d: d + .012 } };
}
/** one side of the white lit box, .62 x .72, its face .08 from the middle */
export function box(q) {
  const d = .08, on = q.old !== 'dark', lit = on ? 3.05 : .35, W = .64, H = .74, [side, no] = stall(q), N = q.name, k = N.length, most = Math.max(...N.map(t => t.length)), h = Math.min(k > 1 ? .2 : .24, .54 / most / .9), top = q.over ? .15 : .06;
  const parts = [['box', 0, 0, W, H, d, CASE, .3, CASE], ['band', 0, 0, W - .035, H - .035, d + .003, on ? '#e4eff9' : '#b9a196', lit], ['disc', -W / 2 + .13, H / 2 - .125, .05, d + .006, on ? GREEN : '#3c5a4c', DAY], ['disc', -W / 2 + .1, H / 2 - .095, .028, d + .007, on ? '#e4eff9' : '#b9a196', lit], ['print', side, -W / 2 + .115, H / 2 - .072, .03, .045, d + .009, '#25705a', 9, 0, DAY], ['print', no, -W / 2 + .135, H / 2 - .13, Math.min(.12, wide(no, .05)), .05, d + .01, WHITE, 9, 0, DAY], ...gate(-W / 2 + .11, -H / 2 + .1, .1, d + .006, DAY - .05), ['print', '독립문영천시장', -.02, -H / 2 + .085, .15, .026, d + .006, '#8b94a4', 9, 0, DAY]];
  if (q.over) parts.push(['print', q.over, .05, H / 2 - .11, Math.min(.36, wide(q.over, .095)), Math.min(.095, .36 / q.over.length * 1.1), d + .007, INK, 9, 0, DAY]);
  N.forEach((t, i) => parts.push(['print', t, 0, (k > 1 ? (.5 - i) * h * 1.2 : 0) + .06 - top * .7, wide(t, h), h, d + .007, INK, BLACK, 0, DAY])); return { w: W, h: H, parts };
}
/** the strip of words on the front of a counter, w wide */
export function strip(q, w, k) {
  const [bg, ink] = [['#f4f0e2', '#b3261f'], ['#f3d33a', '#22356f'], ['#e36a28', '#ffffff'], ['#2f6a3c', '#fff6d8'], ['#b3261f', '#ffffff']][k % 5], words = q.small.split(' ').filter(t => !/^(도매|소매|판매)$/.test(t)), n = max(1, words.length), s = w / n;
  return { w, h: .26, parts: [['box', 0, 0, w, .26, .012, bg, .3], ...words.flatMap((t, i) => { const h = .15, tw = min(s * .86, wide(t, h)); return [['print', t, -w / 2 + s * (i + .5), 0, tw, h, .017, ink, i % 2 ? 9 : BLACK, 0, .32]]; })] };
}
// ---- what hung there before and still does: round, tall and square signs on the posts, small ones made by hand
const plate = (w, h, bg, lines, { rim, round, d = .06 } = {}) => ({ w, h, d, parts: round ? [['disc', 0, 0, w / 2, d, rim || bg, DAY, 12], ['disc', 0, 0, w / 2 * .92, d + .004, bg, DAY, 12], ...lines.map(l => ['print', l[0], l[1] || 0, l[2], l[3], l[4], d + .009, l[5], l[6] || 9, 0, DAY])] : [['box', 0, 0, w, h, d, rim || bg, DAY, '#8d8f8c'], ['band', 0, 0, w - .06, h - .06, d + .004, bg, DAY], ...lines.map(l => ['print', l[0], l[1] || 0, l[2], l[3], l[4], d + .009, l[5], l[6] || 9, 0, DAY])] });
const tall = (w, h, bg, ink, word, f = BLACK) => { const n = [...word], s = (h - .12) / n.length; return plate(w, h, bg, n.map((t, i) => [t, 0, h / 2 - .06 - s * (i + .5), Math.min(w * .8, s), Math.min(w * .84, s * .95), ink, f])); };
export const OLD = {
  manna: [plate(.62, .62, '#2352b4', [['원조', 0, .16, .2, .11, '#f3d73a'], ['만나김밥', 0, 0, .48, .17, '#ffffff', BLACK], ['000-4859', 0, -.16, .3, .07, '#f3d73a']], { round: 1 })],
  jokbal: [], import: [plate(.6, .6, '#f3e23a', [['호주 뉴질랜드', 0, .13, .42, .1, '#22356f'], ['면세점', 0, 0, .3, .13, '#22356f', BLACK], ['건강기능식품', 0, -.14, .42, .085, '#1f6b3a']], { round: 1, rim: '#ffffff' })],
  hong: [plate(.62, .56, '#fbfaf4', [['홍가네', 0, .17, .3, .12, '#2b57b8', BLACK], ['물냉면', 0, .02, .42, .15, '#c62b2b', BLACK], ['비빔냉면', 0, -.15, .5, .15, '#2b57b8', BLACK]])],
  mannat: [plate(.62, .32, '#f3d422', [['만나', -.1, .03, .28, .16, '#8e1c1c', BLACK], ['떡볶이', .17, .03, .2, .08, '#8e1c1c']]), plate(.5, .24, '#d6e07a', [['맷돌', 0, 0, .32, .15, '#5a2a16', 3]])],
  eomuk: [plate(.56, .56, '#f4d228', [['원조', 0, .13, .22, .1, '#c22a22'], ['즉석어묵', 0, -.03, .44, .15, '#c22a22', BLACK]], { round: 1 })],
  red: [plate(.9, .5, '#d3202c', [['땅스부대찌개', 0, .1, .78, .15, '#ffffff', BLACK], ['포장 배달', 0, -.11, .6, .15, '#ffd84a', BLACK]])],
  seongbuk: [tall(.5, 1.05, '#1f4f9e', '#ffffff', '성북수산')], eunbyeol: [plate(.6, .6, '#c4242a', [['은별', 0, .11, .3, .17, '#ffffff', BLACK], ['수산', 0, -.1, .3, .17, '#ffffff', BLACK]], { round: 1, rim: '#ffffff' })],
  gangjeong: [plate(.6, .6, '#f5de3e', [['영천', 0, .14, .24, .12, '#5a2a86'], ['닭강정', 0, -.04, .44, .18, '#b3261f', BLACK]], { round: 1, rim: '#7a4aa8' })],
  gunsan: [plate(.58, .58, '#1c1b1a', [['군산', 0, .1, .28, .16, '#ffffff', 3], ['김치', 0, -.1, .28, .16, '#ffffff', 3]], { round: 1 })],
  saeng: [plate(.48, .46, '#f2d530', [['생생', 0, .08, .34, .16, '#2f8a3c', BLACK], ['축산', 0, -.1, .3, .13, '#d8661c', BLACK]])],
  kkaebi: [plate(.56, .56, '#f3f1ea', [['깨비뚝', 0, .02, .34, .12, '#3a2417', 3], ['닭강정', 0, -.13, .34, .11, '#3a2417', 3], ['뚝', 0, .16, .09, .09, '#c9252c', BLACK]], { round: 1 })],
  taebaek: [plate(.96, .4, '#f3d422', [['태백 건강원', 0, 0, .84, .22, '#22409a', BLACK]])],
  ari: [plate(.62, .62, '#e2ecb4', [['아리', 0, .1, .3, .18, '#2f6a35', 3], ['곳간', 0, -.1, .34, .18, '#2f6a35', 3]], { round: 1, rim: '#9fbf5a' }), tall(.36, 1.25, '#efd3d6', '#7a2438', '아리곳간', 9)],
  hanu: [plate(.86, .5, '#fbfaf5', [['한우', -.24, 0, .3, .2, '#c4252a', BLACK], ['전문', .2, 0, .32, .2, '#c4252a', BLACK]], { rim: '#c4252a' })],
  miral: [plate(.8, .46, '#f6f6f2', [['밀알축산', 0, .06, .66, .17, '#22409a', BLACK], ['한우 한돈', 0, -.13, .4, .09, '#c4252a']])],
};
/** the banner on a stand before the trotters */
export const STAND = { w: .62, h: 1.72, parts: [['box', 0, 0, .62, 1.72, .02, '#f0a81c', .5], ['print', '가마솥', -.1, .7, .26, .12, .026, '#3a2417', 3, 0, .4], ['print', '한방족발', .06, .53, .42, .13, .026, '#a3261f', 3, 0, .4], ['print', '한방', .14, .22, .24, .14, .026, '#231a14', 9, 0, .4], ['print', '족발', .14, .05, .24, .14, .026, '#231a14', 9, 0, .4], ['print', '매운', -.14, -.3, .24, .13, .026, '#b3261f', 9, 0, .4], ['print', '미니', -.14, -.46, .24, .13, .026, '#231a14', 9, 0, .4], ['print', '족발', -.14, -.62, .24, .13, .026, '#231a14', 9, 0, .4]] };
/** words of the two shops that stand by themselves (yeongcheon-street.js) */
export const WORDS = { twist: '꽈배기 전문', snack: '떡볶이 튀김 순대 어묵', name: '영천떡볶이야', market: '독립문영천시장' };
/** cloth over the lane: { s, w, h, lines read from the north, from the south } */
const ring = (u, t) => [['disc', u, 0, .26, .022, '#5c8d5b', 2.7, 12], ['disc', u, 0, .2, .025, '#efe3bd', 2.7, 12], ['print', t, u, 0, .24, .24, .03, RED, BLACK, 0, DAY]];
export const CLOTH = [
  { s: 79.5, w: 4.3, h: 1.02, y: 3.9, parts: [['box', 0, 0, 4.3, 1.02, .018, '#efe3bd', 2.7], ...ring(-1.86, '경').map(p => [p[0], ...p.slice(1)]), ...ring(1.86, '축'), ['print', '영천시장 우수시장 선정', -.5, .09, 1.95, .36, .026, '#2a2352', BLACK, 0, DAY], ['print', '국무총리상 수상', 1.02, .09, 1.05, .36, .026, RED, BLACK, 0, DAY], ...gate(-.42, -.36, .16, .024), ['print', '영천시장 상인회', .35, -.36, 1.05, .15, .026, INK, 9, 0, DAY]] },
  { s: 112, w: 2.9, h: .62, y: 3.75, parts: [['box', 0, 0, 2.9, .62, .018, '#f1e39a', 2.7], ['print', '불 조 심', 0, .07, 1.7, .34, .026, RED, BLACK, 0, DAY], ['print', '영천시장 상인회', 0, -.21, .9, .11, .026, INK, 9, 0, DAY]] },
  { s: 141.5, w: 4.6, h: .95, y: 3.95, parts: [['box', 0, 0, 4.6, .95, .018, '#d9502a', 2.7], ['print', '온누리상품권', -.2, .14, 2.5, .38, .026, WHITE, BLACK, 0, DAY], ['print', '충전식 카드형', -.2, -.22, 1.5, .17, .026, '#ffe9b0', 9, 0, DAY], ['box', 1.82, 0, .62, .62, .024, '#fbf4e4', DAY, '#fbf4e4'], ...gate(1.82, 0, .42, .03)] },
  { s: 32, w: 4.2, h: .8, y: 3.9, parts: [['box', 0, 0, 4.2, .8, .018, '#9fd3e6', 2.7], ['print', '독립문 영천시장 상인회', 0, -.22, 1.9, .15, .026, '#22356f', 9, 0, DAY], ['print', '따뜻한 미소로 고객님 맞이', 0, .1, 3.5, .3, .026, '#22356f', BLACK, 0, DAY]] },
  { s: 205, w: 2.9, h: .62, y: 3.75, parts: [['box', 0, 0, 2.9, .62, .018, '#f1e39a', 2.7], ['print', '불 조 심', 0, .07, 1.7, .34, .026, RED, BLACK, 0, DAY], ['print', '영천시장 상인회', 0, -.21, .9, .11, .026, INK, 9, 0, DAY]] },
];
