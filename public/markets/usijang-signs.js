// Doksan Usijang (독산동 우시장), the meat market of Geumcheon-gu since 1974: its walls, the shops along them in their real order, and their signs.
//   Read from road view of Kakao Map (August 2026), looked at by eye: names, order, colours, lettering. Widths of bays, goods, prices and the people are estimates (추정).
//   Boards, concert posters and club banners show no people and no logo; telephone numbers use the exchange 000, which does not exist.
//   Hours 9 to 18, closed on Sundays: info.koreacharts.com pages of 유창상가, 명선상가, 현대,협동상가. 그린푸줏간: sijung.co.kr (October 2026), 6 floors, 80 parking spaces on the 2nd to 5th.
// A wall: its middle, where it looks (yaw 0 = south), its width. r runs to the right of somebody who looks at it, u up, f towards the street.
export const WALLS = {
  yuchang: { x: -7208.75, z: 11071.45, yaw: 0, w: 40.9 }, annexS: { x: -7184.5, z: 11067.8, yaw: 0, w: 7.3 }, annexE: { x: -7180.75, z: 11064.2, yaw: Math.PI / 2, w: 7.2 },
  hyundai: { x: -7148.85, z: 11083.1, yaw: 0, w: 26 }, hyundaiAlley: { x: -7163.4, z: 11078.7, yaw: -1.235, w: 9 },
  uil: { x: -7123.5, z: 11083, yaw: -.078, w: 13.9 }, corner: { x: -7114.2, z: 11081.5, yaw: .728, w: 6 },
  myeongsun: { x: -7252.1, z: 11082.1, yaw: .018, w: 16.3 }, valley: { x: -7166.42, z: 11049.95, yaw: -1.246, w: 31.8 },
  east: { x: -7187.12, z: 11011.85, yaw: -1.227, w: 36 }, west: { x: -7197.2, z: 11020.93, yaw: 1.914, w: 35.8 },
  greenS: { x: -7275.5, z: 11048.45, yaw: .288, w: 47.5 }, greenE: { x: -7256.7, z: 11030.95, yaw: 1.927, w: 22.9 },
};
export const wide = (s, h, gap = 0) => [...s].reduce((a, c) => a + (c === ' ' ? .32 : /[0-9a-z.,:~!|()]/.test(c) ? .56 : /[A-Z&]/.test(c) ? .7 : .93), 0) * h + gap * h * Math.max(0, s.length - 1);
const dot = s => s.replaceAll('|', '\u00b7');
/** A line of print: middle u, v, height h */
export const T = (s, u, v, h, ink, { d = .06, face = 9, gap = 0, lit = .5, w } = {}) => ['print', dot(s), u, v, w || wide(s, h, gap), h, d, ink, face, gap, lit];
const R = (s, u, v, h, ink, side, { d = .03, t = .09, lit = .6, face = 9, gap = .04, w } = {}) => ['raise', dot(s), u, v, w || wide(s, h, gap), h, d, d + t, ink, side, lit, face, gap];
const plate = (w, h, col, lit = .4, d = .05) => ['box', 0, 0, w, h, d, col, lit, '#5b5a57'];
/** Several pieces of raised letters one after the other, from the left end a: [text, height, ink, side, more] */
function line(a, v, list, o = {}) { const out = []; for (const [s, h, ink, side, m = {}] of list) { const gap = m.gap ?? .04, w = wide(s, h, gap); out.push(R(s, a + w / 2, v + (m.v || 0), h, ink, side, { ...o, ...m, gap })); a += w + h * .34; } return out; }
const TEL = '02-000-', tel = n => TEL + n;

// ---- the head of an ox, after the round mark on the fascias: our own drawing of discs and bands
const ox = (u, v, s, face, line) => { const D = (x, y, r, d, c) => ['disc', u + x * s, v + y * s, r * s, d, c, .6], out = []; for (const k of [-1, 1]) { for (let i = 0; i < 7; i++) { const t = i / 6, a = -.35 + t * 1.75; out.push(D(k * (.13 + .2 * Math.sin(a + .35)), .1 + .22 * (1 - Math.cos(a + .1)) + t * .06, .055 - t * .037, .061 + i * .0004, line)); } out.push(D(k * .2, .05, .055, .061, line), D(k * .25, .035, .04, .0615, line)); }
  return [D(0, 0, .5, .05, line), D(0, 0, .445, .056, face), ...out, D(0, .04, .15, .064, line), D(0, -.06, .125, .065, line), D(0, -.16, .115, .066, line), D(0, -.17, .085, .069, face), D(-.04, -.17, .02, .073, line), D(.04, -.17, .02, .073, line), D(-.065, .05, .022, .07, face), D(.065, .05, .022, .07, face)]; };

/** Signs on the walls: [wall, r, u (middle), f, w, h, parts] */
export const SIGNS = [
  // 유창상가: the pale band over the shops, its LED board, the letters, and two printed sheets on the glass
  ['yuchang', -17.6, 5.35, .36, 4.8, .62, line(-2.3, 0, [['금천킹', .46, '#eef0f2', '#8b9196'], ['탁구클럽', .46, '#e23a3a', '#7d2020']])],
  ['yuchang', -9.3, 5.55, .36, 9.9, .8, [plate(9.9, .8, '#15171a', .3, .12), T('어서오세요~ 독산동우시장', -1.2, 0, .5, '#f4f7ff', { d: .125, lit: 2.9, face: 8 }), T('유창상가', 3.65, 0, .5, '#ff3a34', { d: .125, lit: 2.9, face: 8 })]],
  ['yuchang', .1, 5.5, .36, 7.6, .8, [R('유', -3.1, 0, .56, '#d9dcdd', '#8f9496'), R('창', -1.85, 0, .56, '#d9dcdd', '#8f9496'), ...ox(-.55, 0, .86, '#ffa928', '#7a3a10'), R('식', .8, 0, .56, '#d9dcdd', '#8f9496'), R('품', 1.7, 0, .56, '#d9dcdd', '#8f9496'), R('상', 2.6, 0, .56, '#d9dcdd', '#8f9496'), R('가', 3.5, 0, .56, '#d9dcdd', '#8f9496')]],
  ['yuchang', 11.6, 5.45, .36, 12.4, .86, [['box', 0, -.02, 12.4, .5, .06, '#26282b', .3, '#1b1c1e'], ...line(-6, 0, [['독산동 우시장', .62, '#f5f6f7', '#9aa0a4'], ['정육 부산물센터', .62, '#f5f6f7', '#9aa0a4']]), ...ox(5.75, .03, .8, '#f0a8bd', '#8a3550')]],
  ['yuchang', -9.6, 11.2, .12, 15.5, 4.9, [['box', 0, 0, 15.5, 4.9, .03, '#2f6fd0', .5, '#c8ccd0'], ['band', 0, -1.9, 15.5, 1.05, .034, '#f2f4f8', .5], ['band', -5.9, .55, 2.6, 2.6, .034, '#4f93e8', .5], ['band', 5.7, .7, 2.9, 2.2, .034, '#245cb8', .5], T('국빈관', -.1, .55, 2.05, '#fff3b0', { d: .04, face: 12, w: 6.2 }), T('나이트 콘서트', -.1, -1.02, .56, '#ffffff', { d: .04 }), T('금토 밤 열시  지하 1층 대형 무대', 0, -1.9, .6, '#d2264c', { d: .04 }), T('초대', -5.9, .55, .95, '#ffffff', { d: .04, face: 12 }), T('7080', 5.7, .7, 1.05, '#ffe27a', { d: .04, face: 12 })]],
  ['yuchang', 9.2, 11.1, .12, 11.4, 5.2, [['box', 0, 0, 11.4, 5.2, .03, '#c9a9d8', .5, '#c8ccd0'], ['band', 0, -2.05, 11.4, 1.1, .034, '#7b4f9a', .5], T('탁구클럽', -1.2, 1.25, 1.35, '#ffffff', { d: .04, face: 8 }), T('오전반 특별 모집  월~금', 0, -.05, .58, '#4b2a66', { d: .04 }), T('무료체험 | 회원전용 주차장', 0, -.9, .5, '#4b2a66', { d: .04 }), T('금천킹탁구클럽 (4층)', 0, -2.05, .62, '#ffffff', { d: .04 })]],
  ...[...'노래연습장'].map((c, i) => ['yuchang', 18.9, 19.6 - i * 1.55, .2, 1.3, 1.3, [R(c, 0, 0, 1.18, '#d8342c', '#7a1a16', { t: .14, face: 1 })]]),
  ...['유창 1호 한우 사골', '유창 2호 정육점', '유창 3호 정육점', '유창 5호 부산물', '유창 6호 부산물 전문', '유창 7호 한돈', '유창 8호 곱창 막창', '유창 9호 축산'].map((s, i) => ['yuchang', -16.7 + i * 4.78, 2.95, .2, 3.7, .5, [['box', 0, 0, 3.7, .5, .05, i % 3 ? '#8f2422' : '#a33a1f', .5, '#4a1513'], T(s, 0, 0, .33, i % 2 ? '#ffe9a8' : '#fff6ea', { d: .055 })]]),
  // the east side: way down to the basement market, the vegetable hall
  ['annexS', -.3, 3.75, .5, 6.4, .7, [plate(6.4, .7, '#6a4a3a'), T('지하상가 시장입구', -.9, 0, .42, '#f7efe2'), T('地下商街 市場入口', 0, -.72, .26, '#2c2a28', { d: .06 }), ['box', 0, -.72, 3.4, .42, .05, '#ece8e0', .5, '#8a8680']]],
  ['annexE', -.1, 4.55, .5, 6.9, .7, [plate(6.9, .7, '#17181b', .3, .1), T('나물도매시장', -1.25, 0, .5, '#ff4438', { d: .105, lit: 2.9, face: 8 }), T('주차장완비', 1.95, 0, .44, '#eef4ff', { d: .105, lit: 2.9, face: 8 })]],
  ['annexE', -.1, 3.8, .5, 6.9, .62, [plate(6.9, .62, '#6b2f24'), ...line(-3.25, 0, [['협진', .44, '#f4f2ee', '#a7a29a'], ['정육 부산물 도매시장', .44, '#f4f2ee', '#a7a29a']])]],
  ['annexE', 2.2, 3.05, .55, 2.2, .44, [plate(2.2, .44, '#e9e5dc'), T('1층 시장입구', 0, 0, .28, '#9b2b22')]],
  // 현대,협동상가
  ['hyundai', -9.6, 3.45, .3, 6.7, .8, [plate(6.7, .8, '#e88a14', .5, .1), ['disc', -2.55, 0, .27, .11, '#3a2312', .5], ['disc', -2.55, 0, .225, .115, '#f0961e', .5], ['band', -2.55, .05, .5, .035, .12, '#3a2312', .5], ['disc', -2.63, -.07, .03, .12, '#3a2312', .5], ['disc', -2.47, -.07, .03, .12, '#3a2312', .5], T('다', .1, 0, .56, '#3a2312', { d: .11, face: 3 }), T('락', 1.1, 0, .56, '#3a2312', { d: .11, face: 3 }), T('pu:b', 2, -.05, .36, '#3a2312', { d: .11, face: 2 })]],
  ['hyundai', 3.1, 4.6, .3, 18.4, 1.25, [['box', 0, 0, 18.6, 1.2, .05, '#4b4f4d', .3, '#333634'], ...ox(-8.5, .02, 1.05, '#e9e6de', '#2c2c2b'), ...line(-7.75, -.02, [['독산동 우시장', .6, '#eceff0', '#9da3a5'], ['현대협동', .86, '#b9bdbd', '#6c7070'], ['정육|부산물', .86, '#d8322c', '#7c1c19'], ['도매시장', .86, '#eceff0', '#9da3a5']])]],
  ['hyundai', -4.6, 2.55, 1.72, 2, .36, [plate(2, .36, '#3b2a22'), T('현대 1호 한우', 0, 0, .24, '#ffd98a')]],
  ['hyundai', 6.35, 2.34, 2.4, 5.6, .3, [T('협동 3호 정육 부산물  ' + tel('3303'), 0, 0, .22, '#f7ead8', { d: .03 })]],
  ['hyundai', 11.2, 2.95, .3, 3.5, .62, [plate(3.5, .62, '#f2c21d'), T('협동 포장마차', 0, 0, .4, '#1f3f8a', { face: 1 })]],
  ['hyundaiAlley', -2.2, 3.35, .3, 4.3, .8, [plate(4.3, .8, '#f5cf2a'), T('한우', -1.45, 0, .5, '#c5221f', { face: 1 }), T('정육 부산물', .65, .07, .4, '#1d2a5c', { face: 1 }), T('도매 소매', .65, -.27, .17, '#c5221f')]],
  ['hyundaiAlley', 2.3, 3.35, .3, 4.3, .8, [plate(4.3, .8, '#c8261f'), T('현대 9호', -.95, 0, .46, '#fff7df', { face: 1 }), T('우일미트', 1.15, .05, .34, '#ffe06a'), T(tel('9090'), 1.15, -.26, .15, '#fff7df')]],
  ['uil', -3.9, 3.35, .3, 5.9, .8, [plate(5.9, .8, '#5d6063'), ['band', 0, .34, 5.8, .05, .056, '#d9b45c', 2.7], ['band', 0, -.34, 5.8, .05, .056, '#d9b45c', 2.7], ...ox(-2.35, 0, .55, '#f4efe2', '#6b2a1c'), T('우일정육식당', .35, 0, .5, '#fff4d8', { face: 1, lit: 2.7 })]],
  ['uil', 3.2, 3.35, .3, 6.6, .75, [...line(-3.1, 0, [['최가구이', .6, '#1d1d1f', '#3c3c3e', { face: 3 }], ['숯불 소갈비', .34, '#c8261f', '#6b1613', { v: -.08 }]], { lit: .5 })]],
  ['corner', 0, 3.45, .3, 5.4, .8, [plate(5.4, .8, '#f4f5f4'), ['disc', -2.15, 0, .26, .056, '#2d8f4e', .6], ['band', -2.15, 0, .34, .1, .06, '#ffffff', .6], ['band', -2.15, 0, .1, .34, .06, '#ffffff', .6], T('동아온누리약국', .35, 0, .5, '#1f6f3a', { face: 1 })]],
  // 명선상가
  ['myeongsun', .2, 4.35, .28, 13.9, 1, [...line(-6.8, 0, [['독산동 우시장', .58, '#f5f5f3', '#a4a29d', { face: 1 }], ['명선', .78, '#f5f5f3', '#a4a29d', { face: 1 }], ['정육|부산물', .78, '#dc2f34', '#7b1b1e', { face: 1 }], ['도매시장', .78, '#f5f5f3', '#a4a29d', { face: 1 }]])]],
  ['myeongsun', 4.9, 8.2, .16, 5.2, 1.05, [plate(5.2, 1.05, '#24282c'), T('별밤포차', -.75, 0, .72, '#f6f3ea', { face: 3 }), T('2층 호프', 1.9, -.1, .32, '#ffd37a')]],
  ...[...'귀빈노래방'].map((c, i) => ['myeongsun', 7.6, 10.4 - i * .72, .2, .8, .74, [['box', 0, 0, .8, .74, .08, '#1d2b55', .5, '#121a35'], T(c, 0, 0, .56, '#ffe14d', { d: .085, face: 1, lit: 2.7 })]]),
  // the grey tower of D밸리 along the lane
  ['valley', -12.6, 3.3, .3, 5.2, .9, [plate(5.2, .9, '#1c1b1a'), ['disc', -2, 0, .3, .056, '#ef8a22', .6], T('노원식당', .45, 0, .62, '#f7f4ec', { face: 3 })]],
  ['valley', -6.6, 3.3, .3, 5.4, .8, [plate(5.4, .8, '#b3201c'), T('도축당일 유통', 0, .16, .34, '#fff6e0', { face: 1 }), T('완벽한 신선축산물', 0, -.2, .27, '#ffe06a')]],
  ['valley', -.9, 3.3, .3, 5, .8, [plate(5, .8, '#1f4fa0'), T('태산축산', -.6, 0, .5, '#ffffff', { face: 1 }), T('한우 한돈', 1.65, 0, .25, '#ffe06a')]],
  ['valley', 4.9, 3.3, .3, 5.4, .8, [plate(5.4, .8, '#f3c623'), T('순대국 머리고기', 0, 0, .48, '#7c1a16', { face: 1 })]],
  ['valley', 11, 3.3, .3, 5.4, .8, [plate(5.4, .8, '#e8e6df'), T('대성 소머리 도매', 0, 0, .44, '#23457f', { face: 1 })]],
  ['valley', 9, 15.5, .2, 11.5, 1.6, [plate(11.5, 1.6, '#f7e9a0', .5, .03), T('개원', -5, 0, .55, '#d2231f', { d: .04, face: 1 }), T('청림요양원', -1.3, 0, 1.05, '#2b2b2b', { d: .04, face: 1 }), T('3층 ' + tel('6766'), 3.6, 0, .42, '#d2231f', { d: .04 })]],
  // the lane north of the crossing, east side from the north, then west side from the south
  ['east', -15.4, 3.3, .3, 4.6, .8, [plate(4.6, .8, '#8cc7e6'), T('우림미트', 0, 0, .52, '#12365f', { face: 1 })]],
  ['east', -10.3, 3.3, .3, 5, .85, [plate(5, .85, '#f5d327'), T('아이유팜', -.3, 0, .58, '#1a3c8c', { face: 1 })]],
  ['east', -3.3, 3.3, .3, 8.2, .85, [plate(8.2, .85, '#1c56b3'), T('(주)아이유푸드', -1, 0, .56, '#ffffff', { face: 1 }), T('수입육 부산물', 2.75, 0, .28, '#ffe06a')]],
  ['east', 4.5, 3.3, .3, 6.2, .9, [plate(6.2, .9, '#1f8a4a'), ['disc', -.1, 0, .4, .055, '#f5f6f2', .5], ['band', -.1, 0, 2.6, .8, .056, '#f5f6f2', .5], T('팜미트', -.1, 0, .56, '#1d48a3', { d: .062, face: 1 }), T('도매', -2.3, 0, .34, '#ffffff'), T('소매', 2.3, 0, .34, '#ffffff')]],
  ['east', 11, 3.3, .3, 5.4, .8, [plate(5.4, .8, '#e9e7e1'), T('성원 우족 사골', 0, 0, .46, '#9b211c', { face: 1 })]],
  ['west', -15, 3.25, .3, 4.8, .85, [plate(4.8, .85, '#2b3a60'), T('(주)모닝푸드', 0, .1, .42, '#f4f4f0', { face: 1 }), T(tel('8354'), 0, -.26, .17, '#f4f4f0')]],
  ['west', -9.3, 3.35, .3, 5.6, 1, [plate(5.6, 1, '#f6f4ee'), T('안동장', -1.5, 0, .56, '#1f1c1a', { face: 3 }), T('200호집', 1.15, 0, .68, '#c3201d', { face: 3 })]],
  ['west', -3, 3.3, .3, 5.8, .9, [plate(5.8, .9, '#f4f1ea'), ...ox(-2.35, 0, .7, '#f3b0bc', '#a62d3c'), T('우시장 정육식당', .5, 0, .5, '#b81f3a', { face: 3 })]],
  ['west', 3, 3.3, .3, 5, .8, [plate(5, .8, '#f4d21f'), T('우리식당', 0, 0, .56, '#c4211d', { face: 1 })]],
  ['west', 8.7, 3.3, .3, 5.2, .8, [plate(5.2, .8, '#ece9e2'), T('현대 정육', 0, 0, .54, '#b3201c', { face: 1 })]],
  ['west', 14.6, 3.3, .3, 5.2, .8, [plate(5.2, .8, '#3f6f58'), T('한마음 축산', 0, 0, .48, '#fbf6e6', { face: 1 })]],
  ['west', -12.4, 6.9, .2, 2.6, 2.9, [plate(2.6, 2.9, '#f6f3ec', .5), T('안동장', 0, .85, .5, '#1f1c1a', { face: 3 }), T('200', 0, .05, .85, '#c3201d', { face: 3 }), T('호집', 0, -.75, .6, '#c3201d', { face: 3 })]],
  // 그린푸줏간
  ['greenS', 15.5, 24.9, .3, 13, 2.6, [...line(-5.9, .85, [['독산동 우시장 상생센터', .62, '#f7f5f1', '#c9c2bb']]), ...line(-5.9, -.45, [['그린푸줏간', 1.5, '#ffffff', '#cfc7c0', { face: 3, t: .2 }]])]],
  ['greenS', 17.8, 4.55, 1.75, 7, .6, [...line(-3.1, 0, [['그린푸줏간', .5, '#ffffff', '#cfc7c0', { face: 3 }], ['공영주차장', .42, '#ffffff', '#cfc7c0']])]],
  ['greenE', 4, 3.95, 1.25, 4, .7, [...line(-1.8, 0, [['그린푸줏간', .6, '#ffffff', '#cfc7c0', { face: 3 }]])]],
];
/** Boards that stand out from the wall, read from both sides: [wall, r, u, w, h, parts] */
export const ARMS = [
  ['east', -8.2, 6.4, .9, 3.4, [['box', 0, 0, .9, 3.4, .1, '#f5d327', .5, '#b99a10'], ...[...'아이유팜'].map((c, i) => T(c, 0, 1.15 - i * .76, .6, '#1a3c8c', { d: .105, face: 1 }))]],
  ['east', .6, 6.4, .9, 4, [['box', 0, 0, .9, 4, .1, '#1c56b3', .5, '#123a7c'], ...[...'아이유푸드'].map((c, i) => T(c, 0, 1.5 - i * .74, .58, '#ffffff', { d: .105, face: 1 }))]],
  ['west', -17.4, 6.1, .85, 3.3, [['box', 0, 0, .85, 3.3, .1, '#f4d21f', .5, '#b3970f'], ...[...'먹자골목'].map((c, i) => T(c, 0, 1.15 - i * .76, .58, '#c4211d', { d: .105, face: 1 }))]],
  ['west', -16.6, 9.3, .85, 2.5, [['box', 0, 0, .85, 2.5, .1, '#fbf7e8', .5, '#aaa690'], ...[...'삼은식당'].map((c, i) => T(c, 0, .86 - i * .57, .48, '#23457f', { d: .105, face: 1 }))]],
  ['west', .2, 6.3, .85, 3, [['box', 0, 0, .85, 3, .1, '#f4d21f', .5, '#b3970f'], ...[...'우리식당'].map((c, i) => T(c, 0, 1.05 - i * .7, .56, '#c4211d', { d: .105, face: 1 }))]],
  ['greenS', 23.3, 15.2, 1.3, 6.6, [['box', 0, 0, 1.3, 6.6, .12, '#232529', .4, '#101113'], ...[...'공영주차장'].map((c, i) => T(c, 0, 2.5 - i * 1.02, .8, '#f4f5f6', { d: .125, face: 1, lit: 2.7 })), T('2F~5F', 0, -2.7, .36, '#8fd0ff', { d: .125, lit: 2.7 })]],
  ['annexE', 3.3, 2.35, .7, .7, [['disc', 0, 0, .35, .06, '#e8461e', .6], T('족발', 0, .1, .2, '#fff3d0', { d: .066, face: 1 }), T('순대', 0, -.13, .2, '#fff3d0', { d: .066, face: 1 })]],
];

/** Shops: [wall, from, to, kind, { awn: colour of the awning, by: what else stands there, name, buy }]
 *   kind: case (white booth with a glass case), open (steel tables before the shop), diner, glass (office or chemist), doors (white doors, to let), pub, shut, way (a way in) */
export const SHOPS = [
  ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => ['yuchang', -18.95 + i * 4.78, -14.5 + i * 4.78, i === 3 ? 'way' : 'open', { name: ['유창 1호', '유창 2호', '유창 3호', '', '유창 6호', '유창 7호', '유창 8호', '유창 9호'][i], pink: 1, buy: i % 3 === 1 }]),
  ['annexS', -3.4, 2.9, 'way', { stairs: 1 }], ['annexE', -3.4, .8, 'open', { name: '협진 정육', buy: 1, pink: 1 }], ['annexE', 1, 3.4, 'way', {}],
  ['hyundai', -12.9, -6.3, 'pub', {}], ['hyundai', -6.2, -3.1, 'case', { name: '현대 1호', awn: '#9c2a24', buy: 1 }], ['hyundai', -3, .7, 'doors', { let: 1 }], ['hyundai', .8, 3.4, 'yellow', { let: 1 }],
  ['hyundai', 3.5, 6, 'case', { name: '협동 3호', awn: '#b3242a', buy: 1 }], ['hyundai', 6.1, 9.2, 'open', { name: '협동 5호', awn: '#b3242a', pink: 1 }], ['hyundai', 9.5, 12.9, 'doors', { blue: 1 }],
  ['hyundaiAlley', -4.4, 0, 'open', { name: '현대 7호', awn: '#c8261f', pink: 1, buy: 1 }], ['hyundaiAlley', .1, 4.4, 'case', { name: '현대 9호', awn: '#c8261f' }],
  ['uil', -6.8, -1, 'diner', { name: '우일정육식당', awn: '#a8231f' }], ['uil', -.2, 6.6, 'diner', { name: '최가구이', awn: '#b3242a' }], ['corner', -2.9, 2.9, 'glass', {}],
  ['myeongsun', -8, -4.9, 'case', { name: '명선 21호', board: ['명선21호', '한우 사골', '#f2cf1c', '#1d3e8a'] }], ['myeongsun', -4.8, -1.7, 'case', { name: '명선 20호 천하축산', board: ['명선20호 천하축산', '한우꼬리 | 사골 | 우족 | 정육', '#f2e11f', '#1f6a3a'], buy: 1 }],
  ['myeongsun', -1.6, 1.5, 'case', { name: '명선 11호', board: ['명선11호', '한우 육우 선물세트', '#f6f3ea', '#b3201c'] }], ['myeongsun', 1.6, 4.7, 'case', { name: '명선 10호', board: ['명선10호 정육|돈육', '한우 육우 돼지고기', '#c8303a', '#ffffff'], buy: 1 }], ['myeongsun', 4.8, 7.9, 'case', { name: '한일축산', board: ['한일축산', tel('0309'), '#5d3520', '#ffd23a'] }],
  ['valley', -15.3, -9.9, 'diner', { name: '노원식당', awn: '#a8231f' }], ['valley', -9.3, -3.9, 'open', { name: '도축당일', awn: '#b3201c', pink: 1, buy: 1 }], ['valley', -3.4, 1.6, 'case', { name: '태산축산', awn: '#1f4fa0' }], ['valley', 2.2, 7.6, 'diner', { name: '순대국', awn: '#e2b81c' }], ['valley', 8.3, 13.7, 'shut', { awn: '#b3201c' }],
  ['east', -17.8, -13, 'shut', { awn: '#4f86b8', stripe: 1 }], ['east', -12.8, -7.8, 'open', { name: '아이유팜', awn: '#3d74b5', stripe: 1, pink: 1 }], ['east', -7.5, -3.4, 'open', { name: '아이유푸드', awn: '#3d74b5', stripe: 1, pink: 1, buy: 1 }], ['east', -3.2, .9, 'glass', { awn: '#3d74b5', stripe: 1 }], ['east', 1.4, 7.6, 'open', { name: '팜미트', awn: '#8a8f92', stripe: 1, buy: 1 }], ['east', 8.3, 13.7, 'shut', { awn: '#8a8f92', stripe: 1 }],
  ['west', -17.4, -12.6, 'glass', {}], ['west', -12.1, -6.5, 'diner', { name: '안동장 200호집', awn: '#a8231f' }], ['west', -5.9, -.2, 'diner', { name: '우시장 정육식당', awn: '#a8231f' }], ['west', .5, 5.5, 'diner', { name: '우리식당', awn: '#a8231f' }], ['west', 6.1, 11.3, 'open', { name: '현대 정육', awn: '#a8231f', pink: 1, buy: 1 }], ['west', 12, 17.2, 'shut', { awn: '#3f6f58' }],
];
/** The ox at the corner (looks east), the stone with the name behind it, the planted edge of the car park with its way in, food carts */
export const OX = { x: -7177.6, z: 11079.6, yaw: 0, up: .12 }, STONE = { x: -7181.6, z: 11083.6, yaw: 0 }, EDGE = { z: 11085.4, x0: -7227.6, x1: -7186.5, gap: [-7208.6, -7205.4] }, CARTS = [[-7186.3, 11072.9, 0, '#e8761e'], [-7182.9, 11072.9, 0, '#d8541c']];
/** Words on small things */
export const WORDS = { board: '독산동 우시장 안내', halls: '유창 | 명선 | 현대 | 협동', hours: '09:00 ~ 18:00  일요일 휴무', name: '독산동 우시장', old: '獨山洞 牛市場', head: '머리고기 순대', feet: '족발 편육', meat: '한우 한돈 도소매', let1: '임', let2: '대' };
