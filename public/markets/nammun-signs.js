// The shops of 별빛남문시장 (Starlight Nam-Mun Market, Doksan-dong), north to south. s: metres along the covered lane `nammun` of props-ext/market-lanes.js.
//   Read from road view of Kakao Map (August 2026), by eye, at the two mouths and the crossings: 보금당, 고향뜰한우집, 전북식당, 서울마님죽, 기백수산, 별빛남문시장 탑마트, 진영수산, 탑마트 수산, 낙원떡집.
//   No camera goes further in: the other names are those of the game's shop data for the same houses, their places to about five metres, their boards and goods are estimates (추정). Doors without a name are shut.
//   A chain's fresh food shop is written as what it sells. No telephone number is copied.
// [side: -1 east, 1 west, from, to, what it sells (yongmun-shops.js), board]
const E = -1, W = 1, no = (side, a, b) => [side, a, b, 'shut', { name: '', bg: '#8c8f8e', flat: 1 }];
export const SHOPS = [
  [E, 5.0, 8.5, 'snack', { name: '남문분식', bg: '#d9412e', ink: '#f2f1ea', flat: 1, face: 9 }], [E, 8.7, 12.2, 'mart', { name: '우진유통', bg: '#f1efe8', ink: '#1f3f7a', flat: 1, face: 8 }], [E, 12.3, 15.8, 'food', { name: '이씨면식점', bg: '#8f2422', ink: '#ffe9a8', flat: 1, face: 1 }],
  [E, 21.0, 24.6, 'clothes', { name: '태양', bg: '#e4b83a', ink: '#2a221c', flat: 1, face: 9 }], [E, 24.8, 28.4, 'food', { name: '고향정', bg: '#5a3b28', ink: '#f2f1ea', flat: 1, face: 2 }], no(E, 28.5, 32.1),
  no(E, 32.3, 35.9), no(E, 37.5, 41.9), [E, 42.0, 46.4, 'window', { name: '양래인테리어', bg: '#26407a', ink: '#f2f1ea', flat: 1, face: 9 }],
  [E, 46.5, 50.9, 'veg', { name: '세자매야채', bg: '#2a7a44', ink: '#f2f1ea', flat: 1, face: 2 }], [E, 68.5, 71.6, 'meat', { name: '친절한정육', bg: '#b3201c', ink: '#f2f1ea', flat: 1, face: 9 }], [E, 71.8, 74.8, 'dried', { name: '로가식품', bg: '#efebdc', ink: '#22201c', flat: 1, face: 8 }],
  [E, 76.0, 80.1, 'chicken', { name: '부리지영양통닭', bg: '#e4b83a', ink: '#8a1d1a', flat: 1, face: 1 }], [E, 80.3, 84.3, 'mart', { name: '한아름', bg: '#26558f', ink: '#f2f1ea', flat: 1, face: 9 }], no(E, 86.0, 90.0),
  no(E, 90.1, 94.1), [E, 94.3, 98.2, 'fruit', { name: '남문 과일 직판장', bg: '#3f8a3a', ink: '#ffffff', flat: 1, face: 8 }], no(E, 98.4, 102.3),
  no(E, 116.0, 119.8), [E, 119.9, 123.6, 'window', { name: '다원약국', bg: '#f1efe8', ink: '#1f7a3f', flat: 1, face: 2 }], [E, 123.8, 127.5, 'shoes', { name: '배영민신발가게', bg: '#26407a', ink: '#f2f1ea', flat: 1, face: 9 }],
  no(E, 127.7, 131.4), [E, 131.6, 135.3, 'food', { name: '연변찹쌀순대', bg: '#8a2420', ink: '#ffe9a8', flat: 1, face: 1 }], [E, 139.5, 143.7, 'veg', { name: '남문야채', bg: '#e4c02a', ink: '#1f5c33', flat: 1, face: 9 }],
  [E, 143.8, 147.9, 'mart', { name: '중국식품', bg: '#c4302b', ink: '#ffe06a', flat: 1, face: 2 }], [E, 148.1, 152.3, 'fish', { name: '매일선', bg: '#1f4fa0', ink: '#f2f1ea', flat: 1, face: 9 }], no(E, 152.4, 156.5),
  [E, 156.7, 160.8, 'meat', { name: '고향뜰한우집', bg: '#4a2f22', ink: '#f6e7c8', flat: 1, face: 1 }], [E, 170.0, 173.7, 'food', { name: '전북식당', bg: '#8a6a42', ink: '#fbf6e6', flat: 1, face: 9 }], [E, 173.8, 177.4, 'food', { name: '서울마님죽', bg: '#8a6a42', ink: '#fbf6e6', flat: 1, face: 2 }],
  [E, 177.6, 181.3, 'bread', { name: '이가네꽈배기', bg: '#f1c84a', ink: '#6a2a14', flat: 1, face: 9 }], [E, 181.4, 185.0, 'snack', { name: '꼬치피었다', bg: '#3a2a22', ink: '#ffd37a', flat: 1, face: 8 }], no(E, 185.2, 188.8),
  [E, 192.0, 196.2, 'shoes', { name: '슈즈타운', bg: '#f1efe8', ink: '#a02a22', flat: 1, face: 9 }], no(E, 196.4, 200.6), no(E, 200.8, 205.0),
  [E, 205.1, 209.3, 'fish', { name: '진영수산', bg: '#8a7a4a', ink: '#f4f2ea', flat: 1, face: 8 }], [W, 4.0, 8.3, 'window', { name: '보금당', bg: '#5c2048', ink: '#ffe14d', flat: 1, face: 9 }], [W, 8.5, 12.8, 'banchan', { name: '송림반찬', bg: '#efe6cc', ink: '#b3201c', flat: 1, face: 8 }],
  [W, 13.0, 17.4, 'bread', { name: '쿠키남문', bg: '#f1efe8', ink: '#6a3b28', flat: 1, face: 1 }], [W, 19.0, 23.6, 'bread', { name: '남문과자점', bg: '#e4b83a', ink: '#5a2414', flat: 1, face: 9 }], [W, 23.8, 28.4, 'tteok', { name: '한가네낙원떡집', bg: '#f1efe8', ink: '#22201c', flat: 1, face: 2 }],
  [W, 32.0, 35.4, 'food', { name: '민족순대', bg: '#c4302b', ink: '#f2f1ea', flat: 1, face: 9 }], [W, 35.5, 38.9, 'dried', { name: '온양상회', bg: '#efebdc', ink: '#2c5f38', flat: 1, face: 8 }], [W, 39.0, 42.4, 'veg', { name: '은혜상회', bg: '#2a7a44', ink: '#f2f1ea', flat: 1, face: 1 }],
  [W, 47.0, 50.5, 'mart', { name: '금창무역', bg: '#26407a', ink: '#f2f1ea', flat: 1, face: 9 }], [W, 50.7, 54.2, 'food', { name: '사계향면관', bg: '#8f2422', ink: '#ffe06a', flat: 1, face: 2 }], no(W, 54.3, 57.9),
  [W, 59.5, 62.6, 'food', { name: '린궁즈멘관', bg: '#8f2422', ink: '#ffe9a8', flat: 1, face: 8 }], no(W, 62.8, 65.8), [W, 68.5, 73.1, 'dried', { name: '광천건어물', bg: '#1f3f7a', ink: '#f2f1ea', flat: 1, face: 9 }],
  [W, 73.3, 77.8, 'banchan', { name: '삼구반찬가게', bg: '#e4b83a', ink: '#7a1d1a', flat: 1, face: 2 }], [W, 79.5, 84.8, 'kitchen', { name: '색연필', bg: '#f1efe8', ink: '#26558f', flat: 1, face: 9 }], [W, 90.0, 93.8, 'clothes', { name: '한양아동복', bg: '#d9588f', ink: '#f2f1ea', flat: 1, face: 8 }],
  [W, 95.0, 99.0, 'jokbal', { name: '명성왕족발', bg: '#8a2420', ink: '#ffe06a', flat: 1, face: 1 }], [W, 99.2, 103.2, 'veg', { name: '신선야채', bg: '#2a7a44', ink: '#f2f1ea', flat: 1, face: 9 }], [W, 103.3, 107.3, 'tteok', { name: '오병떡방', bg: '#f1efe8', ink: '#7a3b52', flat: 1, face: 2 }],
  [W, 116.5, 120.5, 'window', { name: '화장품마트', bg: '#d9588f', ink: '#f2f1ea', flat: 1, face: 9 }], [W, 120.7, 124.7, 'food', { name: '고향집', bg: '#5a3b28', ink: '#f2f1ea', flat: 1, face: 8 }], [W, 124.8, 128.8, 'window', { name: '동방통신', bg: '#26558f', ink: '#f2f1ea', flat: 1, face: 1 }],
  no(W, 135.0, 139.1), [W, 139.3, 143.3, 'food', { name: '고향면식점', bg: '#8f2422', ink: '#ffe9a8', flat: 1, face: 2 }], [W, 143.5, 147.6, 'plants', { name: '선정화원', bg: '#f1efe8', ink: '#1f7a3f', flat: 1, face: 9 }],
  [W, 147.8, 151.8, 'fruit', { name: '청춘청과', bg: '#e88a14', ink: '#f2f1ea', flat: 1, face: 8 }], [W, 152.0, 156.1, 'snack', { name: '홍제죠화이지', bg: '#c4302b', ink: '#ffe06a', flat: 1, face: 1 }], [W, 156.3, 160.3, 'veg', { name: '채소 과일 직판', bg: '#c22318', ink: '#1d1a19', flat: 1, face: 9 }],
  [W, 168.5, 172.5, 'fish', { name: '기백수산', bg: '#1c4f9c', ink: '#f2f1ea', flat: 1, face: 2 }], no(W, 172.7, 176.7), [W, 176.8, 180.8, 'banchan', { name: '나주반찬', bg: '#efe6cc', ink: '#2c5f38', flat: 1, face: 8 }],
  [W, 180.9, 184.9, 'food', { name: '시골파전', eat: 'jeon', bg: '#8a6a42', ink: '#fbf6e6', flat: 1, face: 1 }], [W, 185.1, 189.1, 'window', { name: '남문종합화장품', bg: '#f1efe8', ink: '#a0306a', flat: 1, face: 9 }], no(W, 189.3, 193.3),
  [W, 193.4, 197.4, 'mart', { name: '할인마트', bg: '#e4c02a', ink: '#a02a22', flat: 1, face: 9 }], no(W, 197.6, 201.5), no(W, 201.7, 205.7),
  [W, 205.8, 209.8, 'mart', { name: '별빛남문시장 탑마트', bg: '#1c1d20', ink: '#f4f6f8', flat: 1, face: 9 }], [W, 219.0, 222.5, 'fish', { name: '탑마트 수산', bg: '#1f4fb0', ink: '#f2f1ea', flat: 1, face: 2 }], no(W, 222.7, 226.3),
  no(W, 226.4, 229.9), [W, 230.1, 233.7, 'mart', { name: '사계절할인마트', bg: '#26558f', ink: '#ffe06a', flat: 1, face: 1 }], no(W, 233.8, 237.3),
  [W, 239.0, 242.7, 'window', { name: '강서화장품', bg: '#f1efe8', ink: '#7a3b82', flat: 1, face: 2 }], [W, 242.9, 246.6, 'tteok', { name: '낙원떡집', bg: '#f4f2ea', ink: '#22201c', flat: 1, face: 9 }], [W, 246.8, 250.5, 'food', { name: '중한홍원면집', bg: '#8f2422', ink: '#ffe9a8', flat: 1, face: 8 }],
  no(W, 250.6, 254.3),
];
/** What the gate says: [r, u, f, w, h, parts, seen from inside] */
export function gateWords(no) { const LED = '#ffd23a';
  const words = [['raise', '별빛남문시장', 0, .28, 5.3, .78, .01, .09, '#f6f7fa', '#9fb0d0', 2.7, 8, .05], ['print', 'Starlight Nam-Mun Market', 0, -.3, 3.6, .22, .012, '#dfe6f5', 9, .02, .6], ['print', 'Gate', 2.45, -.5, .5, .2, .012, '#ffd23a', 9, 0, .7], ['print', String(no), 2.98, -.47, .24, .36, .012, '#ffd23a', 8, 0, .7]];
  return [[0, 5.15, .21, 7, 1.7, words], [0, 5.15, -.21, 7, 1.7, words, 1], [0, 3.87, .14, 4.2, .76, [['box', 0, 0, 4.2, .74, .005, '#101a3a', .5], ['print', '어서오세요  별빛남문시장입니다', 0, .15, 3.9, .25, .01, LED, 9, 0, 2.9], ['print', '제철 농수산물 | 반찬 | 떡 | 정육'.replaceAll('|', '\u00b7'), 0, -.17, 3.5, .2, .01, '#8fe0ff', 9, 0, 2.9]]]];
}
