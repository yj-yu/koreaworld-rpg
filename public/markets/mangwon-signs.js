// The real shops of Mangwon market and Mangwon-dong World Cup market with their signs, north to south.
//   Read by eye on 30 December 2026: Kakao Map road view 1212403859, 1212403030, 1212403411 (Mangwon, 26 June 2026), 1212702889, 1212702892, 1212702886, 1212703168 and 1212543782 (World Cup and 망원로, July 2026).
//   No picture is kept. Telephone numbers are not copied: that line ('#') shows figures with the exchange 000, which does not exist.
//   The road view crosses the markets and does not go in. Further inside, names and order come from the list of the merchants' association (mangwonmarket.com, shops in the order of their numbers)
//   and from the shop data of the game; there the colours and letters of the boards, widths and the exact place are estimates (추정, seen: 0). A shop whose name is not known has a board with pictures of its goods and no words.
//   A few names of the list are left out because their side of the street is not known.
// Row: [name, trade, sign, { no: number on the lit box, arm: words on it, wide: share of the wall, corner: a second front round the corner, -1 on its north end, 1 on its south end, turn: metres from that end to the house wall there, flag: a printed cloth below that board [words, colour, ink, words 2, ink 2] }]
const S = (bg, ink, o) => ({ seen: 1, bg, ink, ...o }), E = (bg, ink, o) => ({ seen: 0, bg, ink, ...o }), NONE = (bg = '#d9d6cc') => ({ seen: 0, bg, ink: bg, blank: 1 });
const G = '#0f7a55', NAVY = '#24307c', RED = '#c3222c';
export const REAL = {
  mangwon: {
    west: [
      [1.2, 34.4, [['망원수제고로케', 'croquette', S('#a8402a', '#f3ead6', { no: 1, face: 12 }), { no: 1, arm: ['망원수제', '고로케'], corner: -1, turn: .6 }], ['고손수제군만두', 'mandu', E('#f3f0e6', '#b3241c'), { no: 3, arm: ['고손수제', '군만두'] }], ['알뜰살림센터', 'goods', E('#f1f1ec', NAVY, { foot: NAVY })], ['팜풀', 'greens', E('#eef0e6', '#2f7a3a', { h: .4 })], ['망원식당', 'noodle', E('#3a2a20', '#f2e3bd', { face: 11 })], ['진양수산', 'fish', E('#1f58a8', '#ffffff')]]],
      [38.6, 54.4, [['올포유', 'clothes', E('#e9e6e2', '#3c3a3e', { face: 2 })], ['망원BYC', 'clothes', E('#f4f4f2', '#b3202a')], ['싱싱나라', 'fruit', E('#f2f3e8', '#2a7a34', { foot: '#e07a1e', face: 12 })]]],
      [58.6, 74.6, [['교동닭강정', 'chicken', E('#f2bd22', '#7a1712', { face: 12 })], ['목포홍어무침', 'banchan', E('#f4f1e6', '#a01f2a', { foot: '#a01f2a' })], ['', 'greens', NONE()]]],
      [80, 96.4, [['강정선생', 'chicken', E('#2a2320', '#f4c84a', { face: 3, lit: 1 })], ['민영활어공장', 'fish', E('#1c4f9c', '#ffffff')], ['송이네', 'galbi', S('#d7d5cf', '#1d1c1c', { raised: 1, logo: '#1d1c1c', face: 13, h: .36, at: .2, half: { bg: '#e59a1c', ink: '#d1461f', name: '왕군밤', top: '송이네', foot: '#d9482a' } }), { no: 31, arm: ['송이네'], wide: 1.5 }], ['모든발', 'shoes', S('#c9c7c3', '#1b1d22', { halo: 1, box: '모든발', name: '꽃신 만 신자', face: 13, h: .34 }), { no: 33, arm: ['모든발', '신발가게'], corner: 1, turn: -0.3 }]]],
      [106.2, 130.6, [['성미건어물', 'dried', S('#dddcd8', '#1f4a9e', { gap: .7, h: .42, face: 12, small: '제수용품일체', photo: ['anchovy', 'squid'] }), { no: 37, arm: ['성미', '건어물'], corner: -1, turn: 2 }], ['우이락', 'bunsik', S('#d8efe6', '#17181a', { raised: 1, logo: '#1b2340', face: 13, h: .42, gap: .5, at: -.12 }), { wide: 1.5, arm: ['우이락'] }], ['무침프로젝트', 'banchan', E('#f3f1ec', '#c22a35')], ['부산대원어묵', 'bunsik', E('#d9341f', '#ffffff')], ['장충동한방족발', 'galbi', E('#4a2318', '#f3dca4', { face: 11 })]]],
      [135.6, 173.6, [['홍보사', 'front', E('#f2f2ee', '#23262b', { face: 11 }), { pic: 'office' }], ['맛있는집', 'bunsik', E('#f6d21e', '#b3201c', { face: 12 })], ['새나래수산', 'fish', E('#1e5fae', '#ffffff')], ['망원장터국밥', 'noodle', E('#5a2417', '#f6e6c0', { face: 3 })], ['마당쇠', 'greens', E('#eef0e2', '#2a6b34')], ['에녹농수산물', 'greens', E('#f2f4ec', '#1f6b46', { foot: G }), { no: 61, arm: ['에녹', '농수산물'] }], ['혜성유통', 'meat', S('#e3f3e4', '#1c5fae', { stripes: '#c9d94e', second: [2, '#cf1f2b'], h: .36, gap: .3, at: -.24, words: ['육계.삼계.토종.오리', '도소매.납품전문'], face: 12 }), { no: 63, flag: ['참맛 닭곰탕', '#f3f2ee', '#2a4a94', '8,000원', '#d9a514'], arm: ['혜성유통', '참맛 닭곰탕'], corner: 1, turn: 0.4, wide: 1.3 }]]],
      [182.4, 213.4, [['망원팝업스토어', 'front', S('#24201e', '#ffeec0', { glow: 1, face: 12, h: .46, mark: ['#58c23a', '#46b9d6'] }), { arm: ['팝업스토어', 'POP-UP', 'STORE'], dim: 1, corner: -1, turn: 0, wide: 1.3 }], ['부자상회', 'greens', E('#eceee6', '#23407c', { foot: '#b8324e', gap: .5 }), { no: 65, arm: ['부자상회'] }], ['추억사랑', 'noodle', E('#3b2a22', '#f1dcae', { face: 6 })], ['행운꼬마김밥', 'bunsik', E('#f5cf26', '#2a2320', { face: 12 })], ['볶고 또 볶고', 'dried', E('#6b4322', '#f7ecd0', { face: 3 })], ['모자나라', 'clothes', E('#f2f2f0', '#23262b')], ['봉쥬르와인', 'front', E('#5a1c2c', '#f1e2c4', { face: 11 })]]],
      [219.4, 247.7, [['전국일김치삼겹', 'meat', E(RED, '#ffffff')], ['와이레스', 'front', E('#eef0f2', '#23407c'), { pic: 'office' }], ['라화쿵부', 'noodle', E('#b3171c', '#f7d98a', { face: 3, lit: 1 })], ['', 'greens', NONE('#b9d27a')], ['바다를사랑하는형제들', 'fish', E('#e8f0f4', '#1b3f86', { face: 6 }), { no: 89, arm: ['바다를', '사랑하는', '형제들'], pen: 1 }]]],
    ],
    east: [
      [1.2, 37.8, [['무궁화어묵', 'bunsik', S('#cfe4e6', '#1d1d1f', { face: 13, logo: '#c05a6a' }), { no: 2, arm: ['무궁화', '어묵'], corner: -1, turn: 1.2 }], ['우리축산도매센타', 'meat', E('#b3171c', '#ffffff'), { no: 4, arm: ['우리', '축산'] }], ['엄마손마트', 'goods', E('#f3f2ea', '#c2222c', { foot: G })], ['트라이', 'clothes', E('#f2f2f0', '#23407c')], ['하림망원유통', 'meat', E('#f4f1ea', '#c3222c', { foot: '#c3222c' })], ['엄마손왕두부', 'banchan', E('#efe9d6', '#3a2a1c', { face: 11 })]]],
      [41, 52.4, [['장수한방족발', 'galbi', E('#5a2417', '#f5dfa6', { face: 11 })], ['하나로축산', 'meat', E('#f5f2ee', '#b3171c', { foot: '#b3171c' })]]],
      [57.8, 76, [['대게특별시', 'fish', E('#c5301f', '#ffffff', { face: 12, lit: 1 })], ['원당수제고로케', 'hotteok', E('#7a4a22', '#fff3d8')], ['마포축산', 'meat', E('#b3171c', '#ffffff')]]],
      [78.6, 97, [['엄마손꼬마김밥', 'bunsik', E('#f6f0dc', '#c22a1e', { face: 12 })], ['전통맛죽', 'noodle', E('#efe6cf', '#5a3416', { face: 11 })], ['망원떡갈비', 'galbi', E('#2a1d17', '#f2d9a0', { face: 3 })], ['섬수산', 'fish', S('#1d62b8', '#33383c', { outline: '#f4f6f6', name: '활어회 포장', front: ['369', '#d8453c'], h: .46, face: 2, fish: 1, led: ['#바지락', '#369 활어회'] }), { flag: ['민물장어', '#e9e21c', '#6d6b66', '초벌', '#e0452a'], arm: ['섬수산'], corner: 1, turn: 0.7, wide: 1.4 }]]],
      [104.2, 152, [['진영농산물직판장', 'fruit', S('#e6e0da', '#2f8a63', { gap: .62, h: .36, face: 12, small: '신속배달', mark: null, melon: 1, photo: ['', 'pear'] }), { no: 40, arm: ['진영', '농산물', '직판장'], corner: -1, turn: 0.1, wide: 1.4 }], ['망원닭강정', 'chicken', E('#f4c21c', '#8c1410', { face: 12, lit: 1 }), { no: 42, arm: ['망원', '닭강정'] }], ['솔나무떡집', 'tteok', E('#f3efe2', '#4a6b2c', { face: 11 })], ['털보네야채', 'greens', E('#a5c94c', '#24408c')], ['뷰티크레딧', 'front', E('#f2e9ec', '#b8325e', { face: 2 })], ['큐스닭강정', 'chicken', E('#1f1c1b', '#ffc93c', { lit: 1 })], ['오공찬', 'banchan', E('#f4f1e6', '#2a6b46', { face: 13 })], ['엄마손반찬', 'banchan', E('#2c7a46', '#ffffff')], ['망원튀맥집', 'bunsik', E('#e8a21c', '#2a1a10', { face: 12, lit: 1 })], ['망원시장손칼국수', 'noodle', E('#f6f1e2', '#2a2320', { face: 11, foot: '#7a1c1c' })]]],
      [156.2, 173.8, [['오지개', 'bunsik', E('#f0efe8', '#c22a35', { face: 13 })], ['훈훈호떡', 'hotteok', E('#e9a321', '#5a2410', { face: 12 })], ['고려왕족발', 'galbi', S('#b7a985', '#4a3218', { raised: 1, face: 1, h: .4, gap: .14, at: .08, bamboo: 1, small: '#' }), { no: 64, arm: ['고려', '왕족발'], dim: 1 }], ['망원틈새전', 'jeon', S('#a9641f', '#fdfcf6', { glow: 1, face: 13, h: .52, gap: .5, wood: 1, pancake: 1 }), { no: 66, arm: ['틈새전'], corner: 1, turn: 0.5 }]]],
      [181.6, 213.9, [['대박수산', 'fish', S('#164f9a', '#f7f9fa', { glow: 1, face: 13, h: .5, fishmark: 1, at: .1 }), { no: 70, arm: ['대박수산'], corner: -1, turn: 1.6 }], ['육식인류', 'meat', S('#eef6fb', '#24272b', { lit: 1, face: 2, h: .32, at: -.2, tick: '#c3222c' }), { no: 72, arm: ['육식', '인류'], wide: 1.2 }], ['석규네수제반찬', 'banchan', S('#3b4148', '#e9e6da', { h: .3 }), { no: 74, arm: ['석규네', '수제반찬'] }], ['교동왕족발', 'galbi', S('#cfd0c8', '#1e1c1a', { face: 13, h: .4 }), { no: 76, arm: ['교동', '왕족발'], dim: 1 }], ['서울축산', 'meat', S('#74202c', '#eef2ff', { glow: 1, h: .42, seal: '#d9544a' }), { arm: ['서울축산'] }], ['옹기마을', 'goods', E('#6b4a2c', '#f3e7c8', { face: 11 })], ['성진두부', 'banchan', E('#f2f0e4', '#23407c')], ['도래울부대찌개', 'noodle', E('#b3241c', '#ffffff', { face: 12 })]]],
      [217.9, 247.7, [['서민구판장', 'goods', E('#f1efe6', '#1f6b46', { foot: G, gap: .4 })], ['수경야채', 'greens', E('#e6eec8', '#2a6b34')], ['망원축산', 'meat', E('#a3202a', '#f2efe8', { gap: .3 })], ['바삭마차', 'croquette', E('#17233f', '#eef2ff', { lit: 1, face: 2 })], ['풍년기름', 'dried', S('#d9d9de', NAVY, { name: '풍년|고추|참기름', h: .4, small: '#' }), { no: 88, arm: ['풍년', '고추참기름'] }]]],
    ],
  },
  'mangwon-worldcup': {
    west: [
      [4.6, 18.2, [['부부야채', 'greens', S('#cfd8cf', '#26352c', { h: .42, gap: .2, at: -.14, photo: ['', 'cabbage'] }), { arm: ['부부', '야채'] }], ['삼해수산', 'fish', E('#1e5fae', '#ffffff')], ['꽃사슴이불', 'bedding', E('#f1e4ea', '#8a2a5a', { face: 2 })]]],
      [23.8, 38.6, [['크로바', 'bunsik', E('#e9f0dd', '#1f7a3c', { face: 12 })], ['동명식자재', 'goods', E('#f3f2ec', '#c3222c', { foot: NAVY })], ['아고라', 'front', E('#e7e3da', '#2a2c30', { face: 11 }), { pic: 'office' }]]],
      [44, 57.6, [['다나와생활용품', 'goods', E('#f4d21e', '#1d2f7a', { face: 12 }), { wide: 1.4 }], ['', 'chicken', NONE('#d3a024')], ['', 'fruit', NONE('#f0d64a')]]],
      [65.4, 96.4, [['한성카텐', 'bedding', E('#f2f1ec', '#7a2430', { gap: .4 })], ['패션타운', 'clothes', E('#ead9df', '#4a2440')], ['', 'greens', NONE('#b4cf5e')], ['', 'fish', NONE('#2f6db0')], ['', 'chicken', NONE('#e8b52a')], ['디자인데코', 'bedding', S('#e6e7e9', '#f2cf2a', { outline: '#4a4636', name: '이불 할인마트', h: .34, face: 12, between: '365일', rim: '#b8322c', far: { bg: '#d6d6d8', ink: '#17181a', name: '디자인데코', face: 8, h: .4, gap: .12, seal: '#17181a', small: '#' } }), { flag: ['Welcome to Korea', '#c4222c', '#ffffff', 'TAX FREE', '#ffe24a'], arm: ['디자인', '데코'], corner: 1, turn: -0.3, wide: 1.4 }]]],
      [104.4, 134, [['쫑이네야채', 'greens', S('#a9c84c', '#1f2f86', { name: '쫑이네 야채', second: [4, '#c81f26'], h: .42, gap: .1, outline: '#f2f6e6', foot: '#c4161f', photo: ['carrot', 'cucumber'], face: 11 }), { arm: ['쫑이네', '야 채'], corner: -1, turn: -0.2, wide: 1.2 }], ['흥부건어물', 'dried', E('#efe8d4', '#6b3a1a', { foot: '#6b3a1a' })], ['경남장식', 'front', E('#e9eaec', '#23407c'), { pic: 'office' }], ['', 'fruit', NONE('#f3efe0')], ['돌쇠떡고을', 'tteok', E('#5a3022', '#f5e4b8', { face: 3 })], ['', 'chicken', NONE('#c9a850')]]],
      [138, 148.8, [['', 'banchan', NONE('#c3dcb4')], ['하마하마', 'bunsik', E('#f2c62a', '#5a2a14', { face: 12 })]]],
    ],
    east: [
      [2, 23.6, [['토종한우백화점', 'meat', S('#a2362c', '#e9e6d8', { h: .46, gap: .06, at: .1, pig: 1, small: '#' }), { arm: ['토종', '한우'], wide: 1.5 }], ['', 'greens', NONE('#dfe8c8')], ['', 'banchan', NONE('#efe3a6')], ['', 'fruit', NONE('#e9e4cf')]]],
      [26.6, 40.4, [['', 'chicken', NONE('#cfa23a')], ['', 'greens', NONE('#b4cf5e')], ['', 'fish', NONE('#2f6db0')]]],
      [45.6, 56.4, [['', 'dried', NONE('#c79a56')], ['', 'greens', NONE('#c3dcb4')]]],
      [65.5, 96.2, [['', 'fruit', NONE('#e9e4cf')], ['', 'greens', NONE('#8fbf4a')], ['', 'fish', NONE('#2f6db0')], ['', 'banchan', NONE('#efe3a6')], ['', 'meat', NONE('#9d2a26')], ['반찬나라', 'banchan', S('#e8d51c', '#d2301f', { h: .42, gap: .16, at: -.08, top: '전국 택배 가능', small: '#', photo: ['kimchi', ''], list: '전라도식 김치', face: 12 }), { flag: ['김장 주문받습니다', '#6a3a8c', '#ffffff'], arm: ['반찬', '나라'], corner: 1, turn: 0 }]]],
      [104.2, 138, [['수산킹', 'fish', S('#e2e2e6', '#1f63ae', { second: [2, '#e39a1c'], h: .36, face: 12, wave: 1, tiles: 1 }), { arm: ['수산킹'], corner: -1, turn: -0.5, wide: 1.2 }], ['명성족발', 'galbi', S('#e2ac1e', '#1e1a16', { h: .44, gap: .3, at: -.08, seal: '#a5301f', menu: 1 }), { arm: ['명성', '족발'] }], ['대왕이불', 'bedding', S('#ecb71e', '#b3201c', { h: .36, gap: .1 }), { arm: ['대왕', '이불'] }], ['', 'greens', NONE('#e9e4cf')], ['금계옥수수', 'greens', E('#f3d43a', '#7a3a12', { face: 12 })], ['', 'fruit', NONE('#b4cf5e')], ['곽가네기깔난게장', 'banchan', E('#f1ece0', '#a8281c', { face: 13 })]]],
      [140.4, 148.8, [['', 'noodle', NONE('#7a3b22')], ['', 'chicken', NONE('#d9b45a')]]],
    ],
  },
};
const { max, min } = Math, dots = s => s.replaceAll('|', '\u00b7'), DAY = 2.6;
const wide = (s, h, gap = 0) => [...s].reduce((a, c) => a + (c === ' ' ? .3 : /[0-9.,|]/.test(c) ? .55 : .93), 0) * h + gap * h * max(0, [...s].length - 1);
/** A telephone line nobody can have */
const tel = seed => { let h = 7; for (const c of seed) h = (h * 31 + c.codePointAt(0)) % 9973; return h % 3 ? `000-${1000 + h % 9000}` : `010-0000-${1000 + h % 9000}`; };
/** A board as parts for signs.js: metres from its middle, u to the right of somebody who reads it */
export function face(name, s, W, H) {
  const out = [], bg = s.bg, lit = s.lit ? 2.75 : DAY, side = s.wood ? '#5c3510' : '#8b8f8e'; let L = -W / 2 + .05, R = W / 2 - .05;
  out.push(['box', 0, 0, W, H, .09, bg, lit, side]); const band = (u, v, w, h, c, l = lit, d = .093) => out.push(['band', u, v, w, h, d, c, l]), print = (t, u, v, w, h, ink, f = 9, gap = 0, l = DAY, d = .098) => out.push(['print', dots(t), u, v, w, h, d, ink, f, gap, l]);
  // joints of the sheets, and the dirt rain and years leave below the upper edge
  for (let u = -W / 2 + 1.5; u < W / 2 - .7; u += 1.5) band(u, 0, .008, H - .03, '#8f8c82', .3, .0935); band(0, H / 2 - .014, W - .02, .026, '#77746a', .3, .094); if (!s.lit) band(0, -H / 2 + .012, W - .02, .02, '#8f8c82', .3, .094);
  if (s.blank) { band(0, -H * .42, W - .02, H * .13, s.bg.charCodeAt(2) % 2 ? '#b3261e' : '#1f6b3f'); return out; }
  if (s.stripes) for (let i = 0; i < 5; i++) for (const [u, w] of [[-W / 2 + .5, .9], [W / 2 - .35, .6]]) band(u, H * (.4 - i * .2), w, H * .09, s.stripes);
  if (s.wood) { for (let i = 0; i < 6; i++) band((i % 2 ? .1 : -.07) * W, H * (.42 - i * .17), W * .78, .012, '#6d3d12', .35, .0936); band(0, -.03, W * .82, H * .16, '#1f1a17', .3, .095); }
  if (s.rim) { band(0, H / 2 - .05, W - .02, .07, s.rim); band(0, -H / 2 + .05, W - .02, .07, s.rim); }
  let v = 0, room = H; if (s.foot) { const f = H * .2; band(0, -H / 2 + f / 2, W - .02, f, s.foot); v = f / 2; room = H - f; }
  if (s.photo) { if (s.photo[0]) L += H * 1.1; if (s.photo[1]) R -= H * 1.1; }
  if (s.led) { out.push(['box', 0, H / 2 + .2, W * .92, .2, .16, '#15110f', .1]); s.led.forEach((t, i) => print(t, W * (i ? .16 : -.26), H / 2 + .2, wide(t, .13), .13, '#ff5a2a', 5, 0, 3.4, .165)); }
  if (s.half) { const w = W * .52, u = W / 2 - w / 2, q = s.half; band(u, 0, w, H - .02, q.bg, DAY, .096); print(q.top, u - w * .2, H * .34, wide(q.top, .1), .1, '#3a2412', 9, 0, DAY, .1); print(q.name, u, 0, min(w * .86, wide(q.name, .42, .12)), .42, q.ink, 12, .12, DAY, .1); band(u, -H * .37, w * .5, .1, q.foot, DAY, .1); print(tel(q.name), u, -H * .37, .62, .07, '#ffffff', 9, 0, DAY, .103); R = u - w / 2; }
  if (s.menu) { const w = min(1, W * .24); band(R - w / 2, 0, w, H * .92, '#dfe3da'); for (let i = 0; i < 4; i++) band(R - w / 2, H * (.3 - i * .19), w * .8, .025, '#5c6660', .5, .096); R -= w + .05; }
  if (s.words) { const w = min(2.1, W * .44), u = R - .25 - w / 2; s.words.forEach((t, i) => print(t, u, H * (.2 - i * .4), min(w, wide(t, .2, .1)), .2, '#1d2321', 9, .1)); R = u - w / 2 - .05; }
  if (s.list) { const w = min(.95, W * .2), u = R - w / 2; print(s.list, u, .1, w, .13, '#2a5a2a', 6); for (let i = 0; i < 4; i++) band(u, -.02 - i * .075, w * .8, .02, '#8c1c1c', .4, .096); R -= w + .05; }
  const mid = (L + R) / 2, free = R - L, text = s.name || name, sub = s.small || s.top, vv = v + (s.small ? room * .1 : 0) - (s.top ? room * .02 : 0);
  // what stands left of the name: a small lit plate, an emblem of plain shapes, a number in another colour
  let h = min(s.h || .44, room * .76), gap = s.gap ?? .1, nw = wide(text, h, gap), extra = 0; const front = s.front ? wide(s.front[0], h) + .16 : 0, emblem = s.logo || s.seal || s.wave || s.fishmark || s.pig || s.mark || s.pancake || s.box || s.melon ? h * (s.box ? 2.5 : s.mark ? 1.7 : 1.35) : 0; extra = front + emblem;
  const cut = min(1, (free - .16 - extra) / nw); nw *= cut; if (cut < .72) h *= cut / .72; const u0 = max(L + .08, min(R - .08 - nw - extra, mid + (s.at || 0) * W - (nw + extra) / 2)); let u = u0;
  const e = u0 + emblem * .42;
  if (s.box) { out.push(['box', e, vv, h * 2.1, h * 1.25, .17, '#eef6ff', 3.2, '#1a1c20']); print(s.box, e, vv, h * 1.8, h * .62, '#24272b', 13, 0, DAY, .178); }
  if (s.logo) { out.push(['disc', e, vv, h * .56, .12, '#f3f4f2', 2.8], ['disc', e, vv - h * .06, h * .36, .124, s.logo, .5], ['disc', e, vv - h * .2, h * .22, .128, '#f3f4f2', 2.8]); }
  if (s.seal) { band(e, vv, h * .8, h * .8, s.seal, DAY, .1); band(e, vv, h * .62, .022, bg, DAY, .103); band(e, vv, .022, h * .62, bg, DAY, .103); }
  if (s.wave) { out.push(['disc', e, vv, h * .62, .1, '#2a62a0', DAY], ['disc', e, vv, h * .57, .104, '#eef1f3', DAY], ['disc', e, vv - h * .16, h * .34, .108, '#2a62a0', DAY], ['disc', e + h * .16, vv + h * .02, h * .24, .112, '#eef1f3', DAY]); band(e + h * .04, vv + h * .24, h * .2, h * .1, '#e39a1c', DAY, .115); }
  if (s.pig) { band(e - h * .1, 0, h * 1.5, H - .02, '#e8e6d6', DAY, .095); out.push(['disc', e - h * .1, .1, h * .36, .1, '#f2efe4', DAY], ['disc', e - h * .1, .06, h * .15, .104, '#caa9a0', DAY], ['disc', e - h * .1, -.17, h * .42, .098, '#ded9c8', DAY]); for (const q of [-.16, .16]) band(e - h * .1 + q * h, .17, .025, .03, '#1d1c1c', .3, .106); }
  if (s.mark) for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) band(e + (i - 1.5) * h * .34, vv + (j - 1) * h * .33, h * .3, h * .3, s.mark[(i + j) % 2], 3.1, .11);
  if (s.pancake) out.push(['disc', e, vv, h * .66, .12, '#fbf6e2', 3.2], ['disc', e, vv, h * .56, .125, '#dcc33a', 2.8], ['disc', e, vv, h * .12, .13, '#cfcabd', 2.7]);
  if (s.fishmark) { const f = u0 + extra + nw - h * .5; out.push(['disc', f, vv - h * .62, h * .16, .12, '#4aa3ea', 3]); band(f + h * .22, vv - h * .62, h * .16, h * .2, '#4aa3ea', 3, .12); }
  if (s.melon) { const m = u0 + extra + nw - emblem + h * .9; out.push(['disc', m, .04, h * .5, .1, '#2f7a46', DAY], ['disc', m, .0, h * .36, .104, '#f3e6da', DAY]); for (const q of [-.3, 0, .3]) band(m + q * h, h * .42, h * .1, h * .2, '#1c4a2c', DAY, .106); band(m, -h * .55, h * .7, h * .24, '#c43a40', DAY, .1); }
  if (s.fish) for (let i = 0; i < 9; i++) { const q = L + free * (i + .5) / 9, y = (i * 7 % 5 - 2) * H * .16; out.push(['disc', q, y, .1, .0945, '#2f86d8', DAY]); band(q + .12, y, .07, .1, '#2f86d8', DAY, .0945); }
  if (s.bamboo) for (const q of [-1, 1]) for (let i = 0; i < 6; i++) band(q * (W / 2 - .3), H * (.4 - i * .16), .5, .05, i % 2 ? '#a08f66' : '#c9bb92', DAY, .095);
  if (!s.fishmark && !s.melon) u += emblem;
  if (s.front) { const w = front - .16, o = s.outline; if (o) for (const [a, b] of [[-.03, 0], [.03, 0], [0, .03], [0, -.03], [-.02, .02], [.02, -.02]]) print(s.front[0], u + w / 2 + a, vv + b, w, h, o, s.face || 12, 0, DAY, .096); print(s.front[0], u + w / 2, vv, w, h, s.front[1], s.face || 12, 0, DAY, .1); u += front; }
  // the name, part of it in a second colour where the real one has that
  const all = [...text], n = s.second ? s.second[0] : all.length, bits = [[all.slice(0, n).join(''), s.ink]]; if (s.second) bits.push([all.slice(n).join(''), s.second[1]]);
  const tot = bits.reduce((a, b) => a + wide(b[0], h, gap), 0) + (bits.length - 1) * gap * h;
  for (const [t, ink] of bits) {
    const lead = t.length - t.trimStart().length, b = t.trim(), ws = wide(b, h, gap) / tot * nw, m = u + lead * .3 * h * cut + ws / 2, f = s.face || 9;
    if (s.halo || s.glow) out.push(['raise', dots(b), m, vv, ws, h, .1, .18, ink, s.halo ? '#cfe6ff' : '#8f7a50', s.glow ? 3.5 : .3, f, gap]);
    else if (s.raised) out.push(['raise', dots(b), m, vv, ws, h, .095, .17, ink, '#6d6a62', .3, f, gap]);
    else { if (s.outline) for (const [a, c] of [[-.026, 0], [.026, 0], [0, .026], [0, -.026], [-.018, .018], [.018, -.018], [.018, .018], [-.018, -.018]]) print(b, m + a, vv + c, ws, h, s.outline, f, gap, DAY, .096); print(b, m, vv, ws, h, ink, f, gap, s.lit ? 2.7 : DAY, .1); }
    u += ws + (lead * .3 + gap) * h * cut;
  }
  if (s.between) print(s.between, u0 + nw * .37, vv + h * .3, wide(s.between, .13), .13, '#4a4636', 11);
  if (sub) { const y = s.small ? (s.foot ? -H / 2 + H * .1 : -H / 2 + .1) : H / 2 - .09, q = min(.12, H * .15); if (sub !== '#') print(sub, u0 + min(nw, .1 + wide(sub, q)) / 2 + .05, y, wide(sub, q), q, '#3a3732'); if (s.small) print(tel(text), u0 + (sub === '#' ? .6 : wide(sub, q) + .65), y, q * 6.4, q * .85, '#8f3a34'); }
  else if (s.foot) print(tel(text), 0, -H / 2 + H * .1, H * .9, H * .12, '#f4f2ec');
  if (s.tick) band(u0 + nw + .16, vv - h * .3, .16, .04, s.tick, DAY, .1);
  return out;
}
/** The lit box on an arm, the same for every shop of a market. Mangwon: number above, black words, green foot, black case. World Cup: white, the ball of the market over the words. left: number on the left corner */
export function arm(words, { no, pen, dim, cup, left }) {
  const W = cup ? .5 : .52, H = cup ? .6 : .64, on = dim ? .9 : cup ? 3.1 : 3, out = [['box', 0, 0, W + .035, H + .035, .06, cup ? '#c9ccd0' : '#15181a', .1]];
  out.push(['band', 0, 0, W, H, .063, dim ? '#b9b6ae' : '#f1f8fb', on]); if (!cup) out.push(['band', 0, -H / 2 + .035, W, .07, .065, '#1b8a68', dim ? .5 : 2.7]);
  if (cup) { out.push(['disc', 0, H * .33, .045, .066, '#2a5f9e', .8], ['disc', 0, H * .33, .02, .069, '#f1f8fb', 2.8]); }
  if (no) out.push(['print', String(no), (left ? -1 : 1) * W * .36, H * .39, .1, .085, .067, '#3a4144', 9, 0, .3]);
  const h = min(.135, .4 / words.length), gap = h * 1.28; words.forEach((t, i) => out.push(['print', t, 0, ((words.length - 1) / 2 - i) * gap + (cup ? -.02 : .02), min(W * .86, wide(t, h)), h, .067, i && /[A-Z]/.test(t) ? '#1b8a68' : cup ? '#4a5056' : '#1a1d20', pen ? 6 : 9, 0, .3])); return out;
}
/** A printed cloth: its words side by side, a fold and a seam */
export function flag([a, bg, ink, b, ink2], W, H) {
  const h = H * .58, wa = wide(a, h, .04), wb = b ? wide(b, h, .04) : 0, all = wa + wb + (b ? h * .5 : 0), k = min(1, (W - .3) / all), out = [['band', 0, 0, W, H, .01, bg, 2.4], ['band', W * .22, 0, .03, H, .012, '#8a8a5a', .3], ['band', 0, -H * .46, W, H * .03, .012, '#b8b43a', .3]]; let u = -all * k / 2;
  for (const [t, c, w] of [[a, ink, wa], [b, ink2, wb]]) if (t) { if (ink2) for (const q of [[-.02, 0], [.02, 0], [0, .02], [0, -.02]]) out.push(['print', t, u + w * k / 2 + q[0], q[1], w * k, h, .014, '#f6f6ee', 12, .04, 2.4]); out.push(['print', t, u + w * k / 2, 0, w * k, h, .017, c, 12, .04, 2.4]); u += (w + h * .5) * k; }
  return out;
}
/** The green plates of Mangwon market on the eaves: an arrow, Korean, English */
export const plate = (ko, en, dir) => [['box', 0, 0, 1.2, .42, .05, '#1f7a4e', 2.4, '#14513a'], ['band', dir * .44, 0, .16, .045, .053, '#ffffff', 2.5], ...[0, 1, 2, 3].map(i => ['band', dir * (.58 - .035 * (i + .5)), 0, .036, .05 + i * .045, .053, '#ffffff', 2.5]), ['print', ko, -dir * .14, .07, min(.66, wide(ko, .14)), .14, .054, '#ffffff', 9, 0, 2.5], ['print', en, -dir * .14, -.09, min(.66, en.length * .045), .085, .054, '#ffffff', 9, 0, 2.5]];
/** The dark screen of World Cup market, switched off when the road view passed */
export const dark = (W, H) => [['box', 0, 0, W, H, .1, '#9aa1a6', .3, '#6d7276'], ['band', 0, .02, W * .95, H * .88, .103, '#1a1b1c', .1], ['band', 0, .02, W * .93, H * .85, .105, '#232325', .1]];
/** The screen over the crossings of Mangwon market in its white case */
export const screen = (W, H) => [['box', 0, 0, W, H, .1, '#eceeea', 2.4, '#c9ccc6'], ['band', W * .2, H * .44, W * .58, H * .1, .103, '#2f9a4e', 2.4], ['print', 'Welcome to', -W * .33, H * .465, W * .2, H * .045, .104, '#3a3f3c', 2, 0, .3], ['print', 'mangwon market', -W * .31, H * .41, W * .25, H * .05, .104, '#3a3f3c', 2, 0, .3], ['band', 0, -.05 * H, W * .93, H * .82, .104, '#1b1d1f', .3], ['band', 0, -.05 * H, W * .87, H * .74, .107, '#f6f4f8', 3.2], ['band', 0, -.385 * H, W * .87, H * .075, .11, '#d8243a', 3.2], ['print', '망원시장', 0, -.385 * H, W * .2, H * .05, .112, '#ffffff', 12, 0, 3.2], ['print', '망원시장 안내', -W * .12, H * .22, W * .5, H * .1, .11, '#b0307a', 12, 0, 3.2], ...[0, 1, 2, 3, 4].map(i => ['band', -W * .06 - (i % 2) * W * .05, H * (.1 - i * .075), W * (.62 - (i % 2) * .1), H * .022, .11, '#7a7f8c', 3])];
/** The dark band under the south gate of Mangwon market */
export const welcome = (W, H) => [['box', 0, 0, W, H, .06, '#3a3b3d', .3, '#242527'], ['band', -W * .36, 0, H * .7, H, .063, '#2c8a4a', .5], ['print', '남문', -W * .44, 0, H * .7, H * .32, .066, '#d8dad8', 9, 0, .5], ['print', 'S', -W * .36, 0, H * .4, H * .7, .066, '#1c3a26', 2, 0, .3], ['print', 'Welcome!', 0, 0, W * .3, H * .6, .066, '#f4f4ee', 2, .04, 2.6]];
/** The yellow cloth under the gate of World Cup market */
export const cheer = (W, H) => [['band', 0, 0, W, H, .01, '#f3e95a', 2.4], ['disc', -W * .455, H * .02, H * .2, .013, '#f08a3a', 2.4], ['band', -W * .455, -H * .3, H * .5, H * .05, .013, '#e0357a', 2.4], ['disc', W * .455, H * .1, H * .17, .013, '#3aa0d8', 2.4], ['band', W * .455, -H * .22, H * .16, H * .36, .013, '#e0355a', 2.4], ['disc', W * .115, H * .3, H * .12, .013, '#3a8fd0', 2.4], ['disc', W * .115, H * .3, H * .06, .016, '#f4f6f6', 2.4], ['print', '즐겨라!', -W * .25, H * .09, W * .17, H * .4, .016, '#e23a8e', 12, 0, 2.4], ['print', '망원동 월드컵시장!', W * .11, H * .09, W * .5, H * .4, .016, '#2a2a3a', 12, 0, 2.4], ['print', 'Feel the Worldcup Market!', 0, -H * .31, W * .42, H * .17, .016, '#2a2a3a', 2, 0, 2.4]];
