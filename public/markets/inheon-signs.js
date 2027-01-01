// The shops of Inheon Market and the boards they hang out, north to south. z: metres south on the map, turned into metres along the lane in inheon.js.
//   Road view (Kakao, 24 and 27 July 2026) does not enter the lane. Read by eye from both mouths and the crossing in the middle, no picture is kept: 제일수산 with its white letters and the plate 가-12,
//   the butcher with the banners over the way from it, 장독대, the board 야채 쌀, 우리동네고기집, 미도정육점식당, the shut corner with the word 김밥, the striped awnings, round side boards and number plates.
//   Brown fronts with raised letters in many colours also in a press picture of the renewed market (go.seoul.co.kr, 12 January 2012). All other names are those of the game's shop data at the same
//   place, their boards and goods are estimates (추정). Names of people and of chains are left out. Telephone numbers have the exchange 000.
// [side: -1 east (나), 1 west (가), from, to, house (shops of one house share a straight front), what it sells, board, more]
//   board: back = colour of the board, ink and edge = face and side of the raised letters, face = typeface, h = height of the letters (share), sub = small print, flat: printed letters | awn: a row of AWN | more: banner, blade, upper, parasol, corner
const E = -1, W = 1, w = '#f4f3ee', TAN = '#8a7862', BROWN = '#574637', DARK = '#2b2a29', NAVY = '#24407f', RED = '#b8322f', GREEN = '#2f7a45', GOLD = '#e8c24a';
export const SHOPS = [
  [W, 10109.8, 10114.2, 'a', 'chicken', { name: '참숯불통오리', sub: '바베큐 포장', back: DARK, ink: GOLD, edge: '#7a4a1a', face: 1, awn: 0 }, { bright: 1 }],
  [W, 10114.4, 10118.3, 'a', 'dried', { name: '건어물', back: TAN, ink: w, edge: GREEN, face: 8, awn: 1 }],
  [W, 10126.3, 10129.8, 'b', 'bread', { name: '몽마베이커리', back: BROWN, ink: '#f0dcb0', edge: '#7a4a2a', face: 2, awn: 2 }],
  [W, 10130, 10133, 'b', 'clothes', { name: '', back: TAN, awn: 2 }],
  [W, 10133.2, 10136, 'b', 'veg', { name: '', back: TAN, awn: 1 }],
  [W, 10136.2, 10139, 'b', 'shut', { name: '', back: BROWN, awn: 1 }],
  [W, 10139.9, 10143.8, 'c', 'tteok', { name: '제일떡집', back: TAN, ink: '#f7e7c4', edge: RED, face: 9, awn: 0 }],
  [W, 10144, 10147.6, 'c', 'chicken', { name: '치퀸', back: BROWN, ink: '#ffd34a', edge: RED, face: 12, sub: '옛날통닭 닭강정', awn: 0 }, { parasol: 1 }],
  [W, 10147.8, 10151.6, 'c', 'veg', { name: '신선식품', back: TAN, ink: w, edge: GREEN, face: 8, awn: 2 }],
  [W, 10153.5, 10156.7, 'd', 'grain', { name: '', back: TAN, awn: 1 }],
  [W, 10156.9, 10160.4, 'd', 'veg', { name: '중부농산물', back: TAN, ink: w, edge: GREEN, face: 8, awn: 1 }],
  [W, 10160.6, 10165.8, 'd', 'fish', { name: '제일수산', back: '#7d6a50', ink: w, edge: '#1f4fa3', face: 8, h: .9, awn: 1 }, { pots: 1, corner: 1 }],
  [W, 10172.6, 10177.6, 'e', 'veg', { name: '야채|쌀  000-6555', back: '#3f4a40', ink: w, flat: 1, face: 9, awn: 0 }, { corner: 1, parasol: 2, upper: ['노옥당한의원', '#2f7d86', w, 3.4] }],
  [W, 10177.8, 10183.2, 'e', 'mart', { name: '원당슈퍼', back: TAN, ink: w, edge: NAVY, face: 8, awn: 0 }],
  [W, 10187, 10190.8, 'f', 'banchan', { name: '남도반찬', back: TAN, ink: '#f7e7c4', edge: GREEN, face: 2, awn: 1 }],
  [W, 10191, 10194.8, 'f', 'fruit', { name: '하나과일', back: BROWN, ink: w, edge: RED, face: 8, awn: 1 }, { parasol: 1 }],
  [W, 10195, 10198.4, 'f', 'clothes', { name: '', back: TAN, awn: 2 }],
  [W, 10198.6, 10201.8, 'f', 'shut', { name: '', back: BROWN, awn: 2 }],
  [W, 10204.9, 10208.8, 'g', 'fish', { name: '인헌수산', back: TAN, ink: w, edge: '#1f6fa8', face: 8, awn: 0 }, { pots: 1 }],
  [W, 10209, 10212.6, 'g', 'clothes', { name: '부러나아울렛', back: BROWN, ink: '#f6c8d8', edge: '#a82a5e', face: 2, awn: 0 }],
  [W, 10212.8, 10215.9, 'g', 'kitchen', { name: '인컴상사', back: TAN, ink: w, edge: NAVY, face: 9, awn: 1 }],
  [W, 10220, 10224.6, 'h', 'meat', { name: '미도명품한우', back: BROWN, ink: w, edge: RED, face: 1, awn: 1 }],
  [W, 10224.8, 10229, 'h', 'food', { name: '미도정육점식당', back: DARK, ink: w, edge: RED, face: 1, awn: 1 }, { blade: ['미도정육점식당', w, '#1f2530', RED] }],
  [W, 10229.2, 10233.2, 'h', 'jokbal', { name: '족팔계', back: BROWN, ink: GOLD, edge: RED, face: 1, sub: '족발 보쌈', awn: 3 }],
  [W, 10239.5, 10243.2, 'i', 'clothes', { name: '인헌제일트라이', back: TAN, ink: w, edge: RED, face: 8, awn: 3 }],
  [W, 10243.4, 10246.6, 'i', 'mart', { name: '양지문구', back: '#2f7a5a', ink: w, flat: 1, face: 9, awn: 3 }],
  [W, 10246.8, 10252.2, 'i', 'meat', { name: '우리동네 고기집', back: DARK, ink: '#f0f0ee', edge: '#d9742c', face: 9, awn: 4 }, { corner: 1, upper: ['우리명품한우', '#25262c', '#ef8a3c', 4.4], banner: '고기가 맛있는 집' }],

  [E, 10107.2, 10111.6, 'k', 'veg', { name: '', back: TAN, awn: 5 }],
  [E, 10111.8, 10115.4, 'k', 'jokbal', { name: '명성족발', back: BROWN, ink: GOLD, edge: RED, face: 1, sub: '족발 보쌈 냉채', awn: 2 }],
  [E, 10115.6, 10118.6, 'k', 'banchan', { name: '윤가네반찬', back: TAN, ink: '#f7e7c4', edge: GREEN, face: 2, awn: 2 }],
  [E, 10118.8, 10121.4, 'k', 'shut', { name: '', back: BROWN, awn: 2 }],
  [E, 10122.8, 10127.6, 'l', 'food', { name: '홍두깨손칼국수', back: BROWN, ink: w, edge: '#7a4a2a', face: 11, sub: '칼국수 수제비 만두', awn: 0 }],
  [E, 10127.8, 10133, 'l', 'meat', { name: '황금축산', back: TAN, ink: '#ffe08a', edge: RED, face: 8, awn: 0 }],
  [E, 10135, 10139, 'm', 'meat', { name: '대박축산', back: BROWN, ink: w, edge: RED, face: 1, awn: 1 }],
  [E, 10139.2, 10143.1, 'm', 'food', { name: '착한탕국', back: DARK, ink: '#f0dcb0', edge: '#7a4a1a', face: 1, awn: 1 }],
  [E, 10145.3, 10150.4, 'n', 'mart', { name: '인헌마트', back: TAN, ink: w, edge: NAVY, face: 8, sub: '생활용품 식자재', awn: 2 }],
  [E, 10150.6, 10154.2, 'n', 'veg', { name: '', back: TAN, awn: 2 }, { parasol: 2 }],
  [E, 10156.7, 10160.2, 'o', 'tofu', { name: '맷돌수제두부', back: BROWN, ink: w, edge: '#8a6a3a', face: 2, awn: 1 }],
  [E, 10160.4, 10165.7, 'o', 'meat', { name: '축산사랑', back: DARK, ink: w, edge: RED, face: 8, awn: 1 }, { corner: 1, banner: '사실때도 만족 드실때도 만족', menu: 1 }],
  [E, 10176.8, 10181.6, 'p', 'banchan', { name: '장독대', back: '#2a2420', ink: w, edge: '#7a6a5a', face: 13, sub: '우리 반찬 전문점', awn: 1 }, { corner: 1 }],
  [E, 10181.8, 10185.4, 'p', 'chicken', { name: '치킨앤곱창', back: BROWN, ink: GOLD, edge: RED, face: 12, awn: 1 }],
  [E, 10185.6, 10188.4, 'p', 'food', { name: '낙성소가', back: DARK, ink: '#f0dcb0', edge: '#7a4a1a', face: 3, awn: 0 }],
  [E, 10188.6, 10191, 'p', 'shut', { name: '', back: BROWN, awn: 0 }],
  [E, 10193.3, 10196.8, 'q', 'tteok', { name: '서울떡집', back: TAN, ink: '#f7e7c4', edge: '#a82a5e', face: 9, awn: 0 }],
  [E, 10197, 10200.4, 'q', 'veg', { name: '논시밭유통', back: TAN, ink: w, edge: GREEN, face: 8, awn: 2 }, { parasol: 1 }],
  [E, 10202, 10205.2, 'r', 'meat', { name: '바로축산', back: BROWN, ink: w, edge: RED, face: 1, awn: 2 }],
  [E, 10206.4, 10210.8, 's', 'snack', { name: '부산어묵', back: '#1f5f9e', ink: w, edge: NAVY, face: 8, sub: '떡볶이 순대 튀김', awn: 1 }, { queue: 1 }],
  [E, 10211.4, 10216, 't', 'meat', { name: '원마트정육점', back: DARK, ink: w, edge: RED, face: 8, awn: 1 }],
  [E, 10218.9, 10223.8, 'u', 'window', { name: '형제인테리어', back: TAN, ink: w, edge: NAVY, face: 9, sub: '도배 장판 샷시', awn: 2 }],
  [E, 10224.9, 10228.6, 'v', 'mart', { name: '새암유통', back: BROWN, ink: w, edge: GREEN, face: 8, awn: 3 }],
  [E, 10228.8, 10232.8, 'v', 'dried', { name: '', back: TAN, awn: 3 }],
  [E, 10241.6, 10246.3, 'x', 'plants', { name: '', back: BROWN, awn: 3 }, { parasol: 3 }],
  [E, 10246.5, 10252, 'x', 'shut', { name: '', back: '#b98a55', awn: 4 }, { foot: ['김밥', '#f2b91f', '#2a2018'] }],
];
/** Cloth of the awnings: two stripes and the thin line between them. New ones are strong in colour, old ones have paled in the sun */
export const AWN = [['#2bb0a6', '#2a478a', '#d8ece6'], ['#35a9b8', '#3a66ae', '#d9ecee'], ['#4c8fb4', '#2f6b92', '#bcd6e2'], ['#3f86b6', '#356fa6', '#a9c9dc'], ['#22ab9b', '#14625f', '#d8efe8'], ['#3e8db5', '#2c6f98', '#c4dbe6']];
/** Papers with a few dishes or goods */
export const PAPERS = { food: ['칼국수', '수제비', '콩국수'], snack: ['떡볶이', '순대', '어묵'], veg: ['열무', '대파', '상추'], fruit: ['복숭아', '자두', '수박'], fish: ['고등어', '오징어', '갈치'], jokbal: ['족발', '보쌈'], meat: ['한우곰탕', '양념구이', '닭갈비'], banchan: ['열무김치', '장조림'], chicken: ['통닭', '닭강정'] };
/** On the board of the market at the north mouth, its first four letters also on the white sign over the way */
export const TITLE = '인헌시장 게시판';
