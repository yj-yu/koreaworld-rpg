// The painted edge of the big produce hall at Garak Market (가락시장) and the boards on its roof, after road view of June 2026 (looked at, no picture kept).
//   COLS: colour of every 1.24 m of the edge from west to east, south side and north side. ART: panels with line drawings of vegetables and fruit, their places and
//   colours read off, the drawings redrawn as plain rings and strokes. ROOFTOP: names of the wholesale companies, letters real, company marks left out or plain.
//   Banners that hung there for a while are left out. Heights and depth are estimates (추정). East and west edges: colours only, not looked at.
export const HUE = { b: 0xa59e43, c: 0xb0b068, d: 0x4f9a8c, e: 0x3f8c7a, g: 0x22745f, h: 0x86963b, i: 0x66803f, j: 0x79b5a6, k: 0x7b9b84 };
export const COLS = [
  'gggedekkddjjjehhhhhhkkbbbbbbbbbbbecdeeeeeeeehhhhjbhhhhhhhhhhhcchhhhhheeehhhhhhhhhhhhhhhhhjjjjeejjjjjjjjjjjjjjjjjjjdjjddddddjjjjjjjjjjjjjkkkeeejjeeeedecceejjjjjjjjjkkkbbbhhhddddddkjjjjeecceekdedkkeeeggededeeeeeeeeeehhhhhhhhhhhbbceeekkkjjhhhhhhheihhjjeeejkjjjjjjjdddddjjjjcccccccchhjjjjjjjkgejkddjjjjjjjjjcccccccchhbhcbhhhhhhhhcccccchhjjjjjhbbjjjjjjjjj',
  'jjggggggjjgggggddddddkkigdiiiiiiiiiiiggggggggggggggjgkkkkkkkgeiiigggggggggggjjggggggkjjjjkggddddjcdjjjjjjjddddkckddeeeedeeeeeebeeeeeeeeeeejkeeddddggggggjjgdddeddedddjjddeejjhbbbbbkddddggccddjjjjiiiiikjkiiiiiiiiiiiiihiiihiiiiiiiccgggggiiiiiiiggiggiiiigdegcceeeeeejdkddjdddggegggggggdddddddccdddddddddddkccggjjjdjjgggiiieddddgdgdddeeggggggggggddccddggg'];
/** low roofed ways through the hall's edge */
export const GAPS = [[-113.9, -106.4], [-3.8, 3.4], [106, 114.6]];
/** [side 0 south 1 north, from s, to s, ground, motif, line colour]; from = to: drawn on the edge itself without a panel of its own */
export const ART = [
  [0, -209, -206.8, 0xdfb878, 'rings', 0x3f8a72], [0, -187.8, -187.8, 0, 'rings', 0x3f9a86], [0, -174.9, -172.9, 0xdfb878, 'pepper', 0x2f3f34], [0, -171.7, -171.7, 0, 'worm', 0xa8ac3c], [0, -157.9, -155.6, 0x8fa6d8, 'lotus', 0xd99a26], [0, -153.6, -153.6, 0, 'lotus', 0xb9b26a], [0, -142.7, -142.7, 0, 'worm', 0x6fae8c], [0, -141.2, -138.8, 0xdfb878, 'worm', 0x2f4438], [0, -124.6, -124.6, 0, 'apple', 0x3f8a5c], [0, -124.1, -121.7, 0xe3cfae, 'apple', 0x26382f], [0, -120.2, -120.2, 0, 'apple', 0xa8553a],
  [0, -98.8, -96.4, 0x8fa6d8, 'drop', 0x2f5a4c], [0, -94.8, -94.8, 0, 'drop', 0x9aa06a], [0, -84.7, -84.7, 0, 'drop', 0xb0403a], [0, -81.6, -79.1, 0xc9643a, 'pepper', 0x8a7a26], [0, -64.7, -62.4, 0x8fa6d8, 'rings', 0xb0b040], [0, -47.8, -45.3, 0x9fae84, 'leaf', 0x7f9468], [0, -32.7, -32.7, 0, 'orange', 0x8fc3ae], [0, -30.7, -28.1, 0xdcc468, 'rings', 0x33402f], [0, -27.8, -27.8, 0, 'ring', 0xa8a03c], [0, -15.9, -15.9, 0, 'pepper', 0x9aa65e], [0, -14.2, -11.5, 0xd8744c, 'ring', 0xc9a83c], [0, -9.4, -9.4, 0, 'rings', 0xdda51e],
  [0, 12.3, 14.9, 0xdfb878, 'pepper', 0x33402f], [0, 17, 17, 0, 'pepper', 0xb4ac3a], [0, 28.7, 31.3, 0x2f3f7c, 'worm', 0xb9b98c], [0, 33.4, 33.4, 0, 'worm', 0xb9b98c], [0, 45.8, 48.3, 0xaecdb2, 'melon', 0x27483c], [0, 62.4, 62.4, 0, 'citrus', 0xcf7a2a], [0, 64.4, 65.8, 0xdfb878, 'citrus', 0xc06a24], [0, 78.6, 78.6, 0, 'worm', 0xcf7a34], [0, 80, 82.7, 0xd9a8c8, 'worm', 0x33463a], [0, 96.2, 99.3, 0x8fa6d8, 'leaf', 0x3a4a26], [0, 122.6, 125.2, 0xd2683c, 'rings', 0x2f3a30], [0, 126.4, 126.4, 0, 'rings', 0xb83a44],
  [0, 139, 141.8, 0x39457c, 'lotus', 0xb0303a], [0, 155.7, 158.4, 0x7aa2d6, 'rings', 0x54683c], [0, 160, 160, 0, 'rings', 0x9aac44], [0, 173.8, 175.5, 0xe3d29a, 'apple', 0xc07a2c], [0, 190.4, 193.2, 0xd8744c, 'berry', 0x3f4a2c], [0, 207.7, 210.4, 0xd8744c, 'carrot', 0x33402f],
  [1, -207, -204.8, 0x8fa6d8, 'orange', 0x26382f], [1, -208.6, -208.6, 0, 'ring', 0x6f7c4c], [1, -204, -204, 0, 'orange', 0xa9c48e], [1, -190.5, -187.8, 0x8fa6d8, 'carrot', 0xcf9626], [1, -191.9, -191.9, 0, 'carrot', 0x5f8f6c], [1, -173.6, -171.2, 0xdf9a80, 'lotus', 0x7a8a4c], [1, -157.3, -157.3, 0, 'melon', 0x9fc88c], [1, -156, -154.4, 0xd2684c, 'leaf', 0x37402e], [1, -153, -153, 0, 'melon', 0x9fd0bc], [1, -140.8, -140.8, 0, 'berry', 0xa9c48e], [1, -139.5, -136.8, 0xe0aac4, 'berry', 0xb03044],
  [1, -122.9, -120.4, 0x9ab4e0, 'apple', 0x9a6a2a], [1, -96.6, -94.9, 0xdfb878, 'worm', 0x33402f], [1, -93.9, -93.9, 0, 'worm', 0x5a9486], [1, -80, -77.3, 0xdfb878, 'drop', 0x2f5a48], [1, -76, -76, 0, 'drop', 0x5aa892], [1, -63, -60.5, 0xdf8f74, 'lotus', 0xc08a22], [1, -58.3, -58.3, 0, 'lotus', 0x7f9c5c], [1, -45.6, -43.9, 0x8fa6d8, 'rings', 0xb0b040], [1, -30.4, -30.4, 0, 'apple', 0x6f7650], [1, -28.6, -26, 0xb4cdb4, 'apple', 0x26483a], [1, -24.9, -24.9, 0, 'apple', 0x8a9a3c], [1, -12.1, -9.5, 0x7fb4cc, 'orange', 0x26343a], [1, -7.2, -7.2, 0, 'ring', 0x8fc3ae],
  [1, 12, 12, 0, 'pepper', 0x8a9a60], [1, 13.9, 15.8, 0xe3c890, 'pepper', 0xa82a2a], [1, 30.5, 33.1, 0x8fb0e0, 'citrus', 0x3f5a86], [1, 29.4, 29.4, 0, 'citrus', 0xb4c07c], [1, 47.5, 50, 0xc24a40, 'rings', 0x332a2c], [1, 51.2, 51.2, 0, 'pepper', 0x9ac06a], [1, 55, 55, 0, 'rings', 0xd8a824], [1, 62.4, 62.4, 0, 'pepper', 0x9ac06a], [1, 64.6, 66.7, 0xe0c46a, 'pepper', 0x2f3a30], [1, 81.2, 83.8, 0x2f3f7c, 'citrus', 0x7fa8a0],
  [1, 97.9, 100.4, 0xe0c878, 'worm', 0x33402f], [1, 122, 122, 0, 'leaf', 0x8a9a5c], [1, 123.3, 125.9, 0x39457c, 'leaf', 0x4a5c3c], [1, 140.4, 142.9, 0xd9c070, 'worm', 0x2f3a30], [1, 157, 157, 0, 'rings', 0xa82a44], [1, 157.6, 160, 0xd9c070, 'rings', 0x2f4a34], [1, 174.6, 177, 0xdf8f6c, 'carrot', 0x8a6a44], [1, 191.6, 194, 0x7fb0dc, 'rings', 0x33503c], [1, 208.5, 210.9, 0xe0aac4, 'berry', 0xc99426],
];
/** plates with the number of the gate lane: [side, s, number] */
export const GATES = [[0, -182.4, 15], [0, -102.3, 16], [0, -38, 16], [0, 38.1, 17], [0, 184.3, 18], [1, -180.1, 11], [1, -104.3, 12], [1, -35.5, 12], [1, 40.1, 13], [1, 106, 13], [1, 184, 14]];
/** boards on the roof, on both long sides: [south from, to, north from, to, name, ground, letters, mark's ground] */
export const ROOFTOP = [
  [-183, -156.4, -183, -156.6, '서울청과', 0xd9a21c, 0x3a3c44, 0xd9a21c], [-102.5, -76, -99, -74.5, '농협가락공판장', 0xc4c6c2, 0x1f9470, 0x17a07a], [-34.5, -8.6, -32, -5.4, '중앙청과', 0x34386c, 0xe4e6e6, 0x2f9a8c], [18, 41, 21, 45, '대아청과', 0x8fc0ce, 0xdfe2e2, 0xc2c8c8], [65.6, 88.6, 65, 91.5, '동화청과', 0xdcdfe0, 0x239a7c, 0xdcdfe0], [148, 174.6, 146, 172.4, '한국청과(주)', 0x2a5648, 0xdfe4e0, 0x2a5648]];
/** round plates on the arches: number painted there, '' bleached away, null no plate. Row and bay as in garak-plan.js */
export const PLATES = (row, i, south) => {
  if (row === 'C') return south && i === 7 ? null : !south && i > 7 && i < 13 ? '' : String(49 + i);
  if (row !== 'B') return null; if (south) return i > 17 ? null : { 7: '45', 10: '44-1', 11: '44' }[i] ?? '';
  return { 18: '40', 19: '39', 20: '38', 22: '37-1', 23: '37', 24: '36', 25: '35' }[i] ?? null;
};
export const COMPANY = i => i < 8 ? '서울청과' : i < 13 ? '농협' : i < 21 ? '중앙청과' : i < 26 ? '동화청과' : '한국청과';
/** boards of the auction floors under the arches: [row, side, s, words, look] */
export const FLOORS = [['B', 1, -97, '현장사무실', 'N'], ['B', 1, -65, '현장사무실', 'J'], ['B', 1, -55, '깻잎 경매장', 'J'], ['B', 1, -19, '양파 경매장', 'J'], ['B', 1, 34, '양파 경매장', 'E'], ['B', 1, 86, '미나리 경매장', 'E'], ['B', 1, 97, '부추 경매장', 'E'], ['C', 0, 77.6, '오이 70 고추 경매장', 'E'], ['C', 1, 1, '65 < 채소 경매장 > 66', 'V'], ['C', 1, 63.2, '69 < 채소 경매장 > 70', 'E']];

// Garak Mall, ground floor: names of real shops at this address from the shop register of the Small Enterprise and Market Service (September 2026, KOGL type 1), from a
//   press photo of the city (일호축산, 삼진유통, 번영상회, 목포수산, 고흥수산) and from web pages (태경축산, 경기축산). Which door each has is an estimate. '' = only the number plate.
/** [meat, fish, dried goods and greens], by bay: seven on the south side, seven on the north side */
export const MALL = [
  ['태경축산', '', '경기축산', '', '보원정육점', '', '', '', '일호축산', '', '삼진유통', '', '성우식품', ''],
  ['번영상회', '고흥수산', '장성수산', '용기수산', '바다향기', '대림수산', '흑산수산', '목포수산', '쌍둥이수산', '대어나라', '영흥수산', '한결수산', '예산상회', '진희네'],
  ['인천상회', '남일상회', '산해들', '영창상회', '파란잎', '군산푸드', '신선야채', '원광상회', '팔복상회', '기쁨상회', '성심상회', '늘푸른청과', '가락상회', '보성상회'],
];
