// What hangs over the shops of the toy and stationery street, wall by wall and in the order of the street, as read from the road view of 27 July 2026.
// Names, colours, order and rough sizes are real. Estimated: heights (from the camera at 2.3 m), exact gaps, the name 삼지유통 whose letters have fallen off.
// Pictures: scripts/market-dongdaemun/street-signs.mjs. Rows go from left to right as one faces the wall; numbers are gaps in metres, the row is stretched or pressed to its wall.
/** figures on a sign: [picture, metres from its left edge, metres from its lower edge, height] */
export const FIGS = {
  ilsin: [['torch', -.55, .4, .95], ['clock', 4.05, .22, 1.08]], ihwa: [['dino', -.02, .1, 1.4], ['sprout', 3.3, .93, .6]], prose: [['racket', -.12, .1, 1.3]], donga: [['robot', 1.7, .98, .74], ['mecha', 2.5, .98, .74], ['robot', 3.2, .98, .74], ['mecha', 4.1, .98, .74]],
  mapeu: [['bikerider', .3, .26, 1.24]], daemyeong: [['imp', 3.62, .56, .86]], jeil: [['thumb', .06, .2, .74]], neonggul: [['pack', .22, .12, 1]], sangmu: [['doll', .72, .58, 1.4]], gyemun: [['greenkid', 2.5, 0, 1.1], ['redkid', -.75, 0, .95]], bbang: [['target', .02, 1, .5]],
  palm: [['whitedog', 1.55, .62, .98], ['tigerkid', 2.16, .62, .98], ['pinkpup', 2.8, .68, .74]], gyeong: [['bearkid', 3.72, .5, .8]], engel: [['umbrellacat', .1, .1, 1.24], ['bow', 3.14, .66, .72]], changsin: [['robot', .22, .3, 1.16]], bbang2: [['target', .1, .56, .42], ['clown', 3.96, .3, 1.24]],
  kj: [['plane', 2, .94, .5]], wanchang: [['trumpet', -.34, .04, 1.5]], itemple: [['pinkcats', .62, .74, .62]], munho: [['yarncat', -.22, .4, .84]], gold: [['snowboard', -.24, .28, 1.2]], speed: [['courier', 2.66, .06, 1.2]], camp: [['hiker', 4.6, .28, 1.5]],
  dongmun: [['hikers', -.92, -.02, .84], ['bikers', 7.26, .04, .66]], wooil: [['mecha', 4.86, .68, .84]], brother: [['whitecat', .92, .72, 1], ['redcat', 6.7, .5, .84]], taechang: [['four', .86, .7, .5]], charbox: [['rabbit', -.12, .2, .92]],
  samjin: [['car', -.2, .04, .94]], ogu: [['ball', -.12, .28, .74]], artpia: [['blackcat', .42, .5, .54], ['lion', 2.72, .5, .5]], hyup: [['batkid', .3, .3, .78], ['ballkid', 2.72, .28, .7]], yeji: [['pinkbunny', .72, .3, .46], ['bearkid', 3.1, .28, .42]],
  gyungin: [['pencils', 3.26, .12, .84]], samyoung: [['rabbit', .5, .14, .8]], samhwa: [['bowbear', -.1, .1, .9]], seungjin: [['chick', .62, .06, .86], ['fox', 4.52, .06, .86]], world2: [['soldier', .7, -.02, 1.42]], jz: [['strongman', 4.4, -.06, 1.22]], joyang: [['rabbitheart', 3.02, .2, .9]],
};
/** For every wall of dongdaemun-rules.js: t what is sold there from left to right (after the small print), a colours of the awnings, aw where the awning meets the wall, y lower edge of the signs, wall: [height above the awning, colour, colour of a strip on top] of the painted panel over the whole shop or null for the house behind, row */
export const FRONTS = [
  { t: 'pen pen', a: ['awn3'], aw: 2.75, y: 3, wall: null, row: [.3, 'ilsin', .6] },
  { t: 'toy party toy toy', a: ['awn0', '#1fa38a', '#efb81f', '#efb81f'], aw: 3.2, y: 4.05, wall: [2.75, '#8dbdd6', '#2c4c6c'], row: [.1, 'ihwa', .6, 'prose', .5, 'donga', .7, 'pinkshop', .1], clouds: [[-6, 5.3], [-.6, 5.3], [3.8, 5.45]] },
  { t: 'bag pen pen', a: ['#2f7fc8', 'awn2', '#2f7fc8'], aw: 3.15, y: 3.8, wall: [2.7, '#cdd1c6'], row: [1.4, 'mapeu', .8, 'daemyeong', .5] },
  { t: 'toy pen', a: ['#2a6fc0', '#4a9cd0'], aw: 3.2, y: 3.9, wall: [2.1, '#79b2d2'], row: [.2, 'bomul', .4, 'jeil', .3] },
  { t: 'bag bag', a: ['#2a78c4'], aw: 3.2, y: 3.95, wall: [2.1, '#79b2d2'], row: [.9, 'neonggul', .6] },
  { t: 'toy toy party party', a: ['#17a9b4', '#2f9c8c'], aw: 3.3, y: 4.5, wall: [3.1, '#c6b72e', '#d9d8cc'], row: [.6, 'sangmu', .5, 'bbang', .5], more: [['gyemun', -3.7, 3.5]] },
  { t: 'doll', a: ['#7fc49a'], aw: 3.25, y: 3.4, wall: [1.55, '#86b4d2'], row: [.06, 'palm', .06] },
  { t: 'doll book', a: ['awn1', 'awn0'], aw: 3.35, y: 3.75, wall: null, row: [.5, 'gyeong', 2.4] },
  { t: 'doll toy', a: ['#22a873', '#d98f8c'], aw: 3.45, y: 4.25, wall: [2.35, '#bccfcd'], row: [.3, 'engel', .6, 'changsin', .2] },
  { t: 'party', a: ['#22a873'], aw: 3.4, y: 4.2, wall: [2.4, '#a68ac6'], row: [.3, 'bbang2', .2] },
  { t: 'pen', a: ['#d98f8c'], aw: 3.3, y: 4.2, wall: [2.3, '#c0c9cd'], row: [.3, 'morning', .3] },
  { t: 'book doll', a: ['#2aa57c', '#3f66b8'], aw: 3.3, y: 4, wall: [2, '#b8ccd2'], row: [.1, 'seungu', .3, 'kj', .1] },
  { t: 'book', a: ['#2fae98'], aw: 3.2, y: 4.05, wall: [2.2, '#d9ddcb'], row: [.35, 'wanchang', .1] },
  { t: 'pen', a: ['#3a4a8a'], aw: 3.05, y: 3.35, wall: null, row: [.05, 'itemple', .05] },
  { t: 'bag bag', a: ['#1fae9c'], aw: 3.15, y: 3.9, wall: [2.2, '#a1957a'], row: [.3, 'munho', .4, 'gold', .4] },
  { t: 'party toy', a: ['#1fae9c', '#2f7fc8'], aw: 3.25, y: 3.65, wall: [2, '#cfd3cd'], row: [.05, 'lucky', .3, 'speed', .3] },
  { t: 'pen pen', a: ['#4f8fd0'], aw: 3.2, y: 3.9, wall: [1.75, '#7db0d8'], row: [1.2, 'sangsin', 1] },
  { t: 'bag bag', a: ['awn2'], aw: 3.25, y: 3.4, wall: [1.95, '#ddcb12'], row: [.2, 'camp', .3] },
  { t: 'bag pen', a: ['#2f8fd0', 'awn2'], aw: 3.2, y: 3.75, wall: [1.95, '#a79bc8'], row: [.3, 'gajuk', .5, 'hakchang', .3] },
  { t: 'toy', a: ['awn0'], aw: 3.45, y: 3.8, wall: [1.75, '#3b7f86'], row: [.4, 'jangnan', .1] },
  { t: 'pen', a: ['awn0'], aw: 3.2, y: 3.8, wall: [2, '#d99bb6'], row: [.15, 'cafe', .05] },
  { t: 'bag', a: ['#2f9c74'], aw: 3.05, y: 3.6, wall: [1.8, '#1f7a42'], row: [.4, 'belt', 1.8] },
  { t: 'bag party doll', a: ['#2f7fc8'], aw: 3, y: 3.25, wall: null, row: [.6, 'namro', .4, 'duck', 1.6] },
  { t: 'pen bag', a: ['awn3', '#c9ccc8'], aw: 2.95, y: 3.15, wall: [1.05, '#8d8a9c', '#6d6250'], row: [.95, 'dongmun', 1.45] },
  { t: 'doll bag bag', a: ['#d8748c', 'awn0', 'awn0'], aw: 3, y: 3.3, wall: null, row: [.5, 'kmix', 1.3, 'iwon', 1.2] },
  { t: 'book toy toy', a: ['#2f7fc8', '#2f7fc8', 'awn1'], aw: 3.05, y: 3.6, wall: [.45, '#8d8f8c'], row: [.02, 'wooil', .02, 'brother', .02] },
  { t: 'pen doll', a: ['#2f7fc8'], aw: 3.05, y: 3.6, wall: [1.55, '#dfe0e0'], row: [1, 'taechang', 1.4, 'charbox', 1] },
  { t: 'toy ball', a: ['#2f9c8a'], aw: 3.05, y: 3.25, wall: null, row: [.7, 'samjin', 1.2, 'ogu', .3] },
  { t: 'none', a: ['#3f66b0'], aw: 3, y: 3.2, wall: [1.5, 'tarp'], row: [] },
  { t: 'toy', a: ['#7f858a'], aw: 3.05, y: 4.5, wall: [2, 'rainbow'], row: [.1, 'toymarket', 3] },
  { t: 'pen ball pen', a: ['#e8ab2a', '#c92f55', '#8f979b', '#3fa07c'], aw: 3.2, y: 5, wall: [1.75, '#d3d5d2'], panes: 5, row: [.2, 'artpia', .4, 'hyup', .4, 'yeji', .9], more: [['yejiw', 3.6, 3.95], ['yejiw', 5.6, 3.95]] },
  { t: 'party', a: ['#d9b54a'], aw: 3.1, y: 3.4, wall: null, row: [.5, 'card', 1.2] },
  { t: 'pen pen doll', a: ['#a8324a', '#4f94cc', 'awn1'], aw: 3, y: 3.35, wall: null, row: [.1, 'gyungin', .3, 'samyoung', .8, 'samhwa', .3] },
  { t: 'toy toy', a: ['#8a7a62'], aw: 3, y: 3.2, wall: [1.25, '#eed70e'], row: [1.6, 'seungjin', 2] },
  { t: 'toy', a: ['#8a7a62', '#c98f92'], aw: 3, y: 3.3, wall: [1.1, '#e3b716'], row: [2, 'concert', 2] },
  { t: 'bag', a: ['#c98f92'], aw: 3, y: 3.15, wall: null, row: [.6, 'sinju', .8], more: [['yundam', -.1, 3.95]] },
  { t: 'bag bag', a: ['#3f9c78'], aw: 2.95, y: 3.15, wall: null, row: [.05, 'world', .15, 'world2', .05] },
  { t: 'pen toy', a: ['#9a938a', '#e6c8c4'], aw: 2.95, y: 3.2, wall: null, row: [.6, 'jz', .02, 'samji', 1.4] },
  { t: 'doll', a: ['#d9a478'], aw: 2.95, y: 3.5, wall: [1.6, '#e0a988', '#e8ecec'], row: [.4, 'toyworld', .4] },
  { t: 'pen', a: ['#3f78c4'], aw: 2.95, y: 3.3, wall: null, row: [.2, 'joyang', .2] },
];
/** The signs of wall w over its length l: { n, x middle, y lower edge, k size } */
export function hang(w, l, size) {
  const { row, y, more = [] } = FRONTS[w], wide = row.reduce((a, v) => a + (typeof v === 'number' ? v : size(v)[0]), 0), names = row.filter(v => typeof v !== 'number').reduce((a, v) => a + size(v)[0], 0), gaps = wide - names, k = Math.min(1, l / wide), g = gaps ? (l - names * k) / gaps : 0, out = []; let x = -l / 2;
  for (const v of row) if (typeof v === 'number') x += v * g; else { const s = size(v)[0] * k; out.push({ n: v, x: x + s / 2, y, k }); x += s; }
  for (const [n, a, b] of more) out.push({ n, x: a, y: b, k }); return out;
}

// ---- the fabric market and the shoe arcade: road view of 23 June 2026 (Jong-ro, Cheonggyecheon-ro) and 27 July 2026 (Jong-ro 40-gil). Pictures: scripts/market-dongdaemun/fabric-signs.mjs
// Each shop: [from, to (metres of the world along the wall), what dongdaemun-fronts.js shop() makes of it]. Real: names, order, colours, places to about half a metre. Estimated: heights to 20 cm, goods behind the glass, what is shut.
const RED = ['#6b2331', 2.84, 1.5, .34], VIOLET = ['#5a4a5c', 2.84, 1.5, .34], T = ['#1c1d20', 3.92, 1.25, .72];
/** Jong-ro, x from east to west */
export const NORTH = [
  [2609.6, 2621.4, { s: 'woori', y: 3.95, f: 'pane', g: [''], hh: 3.4, frame: '#dfe3e6', door: .25, paper: 0, bank: 1 }], [2607.7, 2609.6, { f: 'wall', hex: '#dcdedd', top: 4.7, scar: 1 }],
  [2604.7, 2607.7, { s: 'seuim', y: 3.98, f: 'glass', g: ['ribbon', 'tubes'], hh: 2.55, box: 1.35 }], [2602.5, 2604.7, { s: 'pop', y: 3.98, f: 'glass', g: ['swatch'], hh: 2.55, box: 1.35 }],
  [2595.5, 2602.5, { s: 'seongbo', y: 3.98, f: 'glass', g: ['bolts', 'rolls', 'bolts'], hh: 2.55, box: 1.35, who: 1 }], [2593.6, 2595.5, { s: 'jm', y: 4.02, f: 'glass', g: ['tubes'], hh: 2.55, box: 1.35 }],
  [2583, 2586.8, { s: 'jesin', y: 3.72, f: 'glass', g: ['cartons'], hh: 3, more: [['cheobang', 0, 3.06, 1, .3]], frame: '#b3202c', paper: .9, who: 1 }], [2580.2, 2582.9, { s: 'ung', y: 4, f: 'open', g: ['rolls', 'bolts'], hh: 2.9, aw: ['#35322c', 3.9, 1.35, .7], who: 1 }],
  [2573.2, 2580.1, { s: 'haedong', y: 4, f: 'open', g: ['rolls', 'bolts', 'tubes'], hh: 2.9, aw: ['#22332d', 3.92, 1.25, .72], who: 1, heap: 1 }], [2565.8, 2573.1, { s: 'maru', y: 4, f: 'glass', g: ['ribbon', 'tubes', 'charms'], hh: 2.9, aw: T, frame: '#2a2b2e', who: 1 }], [2560.9, 2565.7, { s: 'phone', y: 3.98, f: 'glass', g: [''], hh: 2.9, frame: '#e6e9ea', paper: 1, aw: ['#26332f', 3.9, .6, .7] }],
];
/** Cheonggyecheon-ro, x from west to east; a number is a pillar */
export const SOUTH = [
  [2572.5, 2575.7, { s: 'anseong', f: 'open', g: ['tubes', 'ribbon'], aw: RED }], [2575.7, 2578.9, { s: 'signal', f: 'glass', g: ['charms', 'ribbon'], aw: RED }], 2579.3, [2579.7, 2584, { s: 'taeyeong', f: 'open', g: ['tubes', 'tubes'], aw: RED, who: 1, heap: 1 }], [2584, 2586.7, { s: 'daesil', f: 'shut', aw: RED }], [2586.7, 2588.7, { s: 'daesil2', f: 'open', g: ['tubes'], aw: RED }], [2588.7, 2593.4, { s: 'somma', f: 'shut', half: 1, aw: RED }], 2593.8,
  2600.9, [2601.4, 2604.6, { s: 'shinhan', f: 'open', g: ['swatch', 'ribbon'], aw: RED, who: 1 }], [2604.6, 2606.4, { s: 'passover', f: 'shut', aw: RED }], [2606.4, 2607.8, { s: 'deco', f: 'open', g: ['charms'], aw: RED }], 2608.2, [2608.6, 2611.3, { s: 'gapeul', f: 'open', g: ['bolts', 'swatch'], aw: RED, who: 1, heap: 1 }], [2611.3, 2614.6, { s: 'jangan', f: 'glass', g: ['tubes', 'ribbon'], aw: RED }], 2615,
  [2615.4, 2618.8, { s: 'chilseong', f: 'shut', half: 1, aw: RED }], [2618.8, 2622, { s: 'ant', f: 'glass', g: ['charms', 'tubes'], aw: RED, who: 1 }], 2622.4, [2622.9, 2629.4, { s: 'yeongsin', f: 'open', g: ['beds', 'drapes', 'beds'], aw: VIOLET, who: 1, heap: 1 }], 2629.9,
  2639.2, [2639.7, 2646.4, { s: 'songwol', f: 'open', g: ['beds', 'drapes', 'beds'], aw: VIOLET, who: 1, heap: 1 }], 2646.9, [2647.3, 2650.1, { s: 'wonil', f: 'shut', aw: RED }], [2650.1, 2653.4, { s: 'songwol2', f: 'open', g: ['beds', 'beds'], aw: RED, who: 1 }], 2653.8, [2654.2, 2657.7, { s: 'taekbae', f: 'open', g: ['cartons', 'cartons'], aw: RED, who: 1 }], [2657.7, 2660.8, { s: 'merry', f: 'shut', aw: RED }], 2661.2,
  [2661.7, 2667.1, { f: 'wall', hex: '#ccd2d4', top: 4.6 }], [2675.5, 2678.8, { s: 'ecceo', f: 'shut' }], [2678.8, 2682.1, { s: 'ktribbon', f: 'glass', g: ['ribbon', 'tubes'], who: 1 }], 2682.6, [2683, 2689, { f: 'wall', hex: '#ccd2d4', top: 4.6 }], 2689.5, [2690, 2693.2, { f: 'wall', hex: '#d6d9d9', top: 3.8, aw: ['#b22b3a', 2.8, 1.5, .34] }], [2693.2, 2696.8, { s: 'songwol3', f: 'glass', g: ['beds'], aw: ['#b22b3a', 2.8, 1.5, .34], who: 1 }], [2697.4, 2702, { f: 'shut', steel: '#ece9df' }],
];
/** block B, Cheonggyecheon-ro 307 to 315 */
const G = (R = 1.9, y = 3.5) => ['awn0', y, R, .36], B2 = (y = 3.4) => ['#2c52a8', y, 1.5, .34], F = 'shoes';
export const ROWB = [
  [2949.2, 2953.5, { s: 'haksa', f: 'pane', g: [''], aw: G(1.1), paper: 1 }], [2953.6, 2957.6, { s: 'myeongho', f: 'glass', g: ['cartons'], aw: G(1.5), goods: 'box' }], [2957.7, 2963, { s: 'dongheung', f: 'shut', aw: ['#2f7a45', 3.5, 1.5, .36] }], [2963.2, 2967.4, { f: 'open', g: [F, 'shoebox'], aw: ['#55585c', 3.4, 1.9, .3], stand: 1 }],
  [2967.6, 2971.4, { s: 'changdae', f: 'open', g: ['shoebox', 'cartons'], aw: G(2.2), stand: 1 }], [2971.4, 2975, { s: 'giyu', f: 'glass', g: [F], aw: G(2.2), stand: 1 }], [2975.1, 2979, { s: 'moneyk', f: 'pane', g: [''], aw: G(1.2), paper: 1 }], [2979, 2982.6, { s: 'banchan', k: 1, dx: 1.1, more: [['banchan', -1.1, 3.62]], f: 'glass', g: ['cartons'], aw: G(1.9), goods: 'food' }],
  [2982.7, 2986.6, { s: 'muyeok', f: 'glass', g: ['front', F], aw: G(1.4) }], [2986.6, 2990.4, { s: 'jungae', f: 'pane', g: [''], aw: G(1.4), paper: 1 }], [2990.4, 2993.3, { s: 'milk', f: 'glass', g: [''], aw: G(1), paper: .9, goods: 'food' }], [2993.4, 2997.1, { s: 'hyeona', f: 'shut', steel: '#e9d9a0', aw: G(1.8), goods: 'box' }], [2997.2, 2999.7, { s: 'gimbap', f: 'glass', g: [''], aw: G(1.9), paper: 1, goods: 'food' }],
  [2999.8, 3003.3, { f: 'open', g: [F], aw: ['#6a6d70', 3.5, 2, .3], stand: 1 }], [3003.4, 3006.1, { s: 'nabi', f: 'open', g: [F, 'shoebox'], aw: G(2.1), stand: 1 }], [3006.1, 3010, { s: 'sunveil', f: 'open', g: ['cartons', 'shoebox'], aw: G(2.1), goods: 'brolly' }], [3010, 3013.9, { s: 'wenwen', f: 'pane', g: [''], aw: G(2.2), paper: 1 }], [3013.9, 3017.8, { s: 'dongu', f: 'shut', steel: '#efeee9', aw: G(2.2), goods: 'box' }],
  [3017.8, 3021.3, { s: 'qd', f: 'glass', g: [''], aw: G(1.8), paper: .8 }], [3021.3, 3028.6, { s: 'towel', f: 'open', g: ['shoebox', 'cartons'], aw: ['#b51f38', 3.4, 1.9, .3], goods: 'towel', stand: 0 }], [3028.7, 3032.1, { s: 'hwain', f: 'glass', g: ['front'], aw: G(1.7), paper: 1 }], [3032.3, 3035.5, { f: 'open', g: [F, 'shoebox'], aw: G(2.1), stand: 1 }],
  [3035.6, 3039.3, { s: 'kanu', f: 'open', g: [F], aw: G(2.1), stand: 1 }], [3039.3, 3043, { s: 'changex', f: 'shut', steel: '#efeee9', aw: G(1.8) }], [3043, 3047.6, { s: 'songwolB', f: 'open', g: ['cartons', 'shoebox'], aw: G(1.3), more: [['songwolC', .1, 2.42, 1, 1.32]], goods: 'towel' }],
];
/** block D, from the lane at its west end */
export const ROWD = [
  [3191.7, 3195.7, { s: 'ongi', y: 3.6, f: 'glass', g: [''], aw: ['#26272b', 3.5, 1.4, .4], paper: 1 }], [3195.7, 3202.2, { s: 'fish', y: 3.6, f: 'open', g: ['cartons'], aw: ['#a8283a', 3.5, 1.5, .4], goods: 'cage' }], [3202.3, 3205, { f: 'glass', g: ['front'], aw: B2(3.5), band: '#33353a' }], [3205, 3211, { s: 'cu', y: 3.55, f: 'pane', g: ['cartons', ''], aw: ['#6a5560', 3.4, 1.2, .3], paper: .8 }], [3211.1, 3213.6, { f: 'open', g: [''], band: '#cfd6da' }],
  [3213.8, 3230.6, { s: 'nameD', y: 3.62, f: 'split', g: [F, 'front', 'shoebox', F], aw: B2(3.5), more: [['imdae', 2.2, 5.05, 1, .08]] }], [3230.7, 3233.2, { s: 'garden', y: 3.62, f: 'open', g: ['cartons'], aw: ['#2f5f8a', 3.4, 1.5, .4], goods: 'cage' }], [3233.2, 3236.5, { s: 'label', y: 3.6, f: 'glass', g: ['shoebox'], aw: ['#4f8fc4', 3.4, 1.6, .4] }], [3236.5, 3243.1, { s: 'amazoo', y: 3.6, f: 'open', g: ['cartons', ''], aw: ['#2f6fb8', 3.4, 1.9, .4], goods: 'cage' }],
  [3243.1, 3246.3, { s: 'chbird', y: 3.6, f: 'open', g: ['cartons'], aw: ['awn5', 3.4, 1.9, .4], goods: 'cage' }], [3246.3, 3249, { s: 'estate', y: 3.6, f: 'pane', g: [''], aw: ['#b9bdbe', 3.4, .9, .3], paper: 1 }], [3249, 3252, { s: 'nine', y: 3.6, f: 'glass', g: [F, 'front'], aw: ['#4a3f3c', 3.4, 1.2, .3] }], [3252, 3255.3, { s: 'gangnam', y: 3.6, f: 'open', g: ['cartons'], aw: ['#1f4f4a', 3.45, 1.6, .4], goods: 'cage' }],
  [3255.3, 3258.7, { s: 'aqua', y: 3.6, f: 'glass', g: ['cartons'], aw: ['#5a4a66', 3.45, 1.7, .4], goods: 'cage' }], [3258.7, 3261.6, { s: 'mihwa', y: 3.6, f: 'open', g: ['cartons'], aw: ['#5a4a66', 3.45, 1.7, .4], goods: 'cage' }], [3261.6, 3263.2, { s: 'raver', y: 3.55, f: 'glass', g: ['shoebox'] }], [3263.2, 3268, { s: 'deokyeong', y: 3.68, f: 'glass', g: ['shoebox', 'cartons'], aw: ['#c9cdd0', 3.45, 1.5, .4], goods: 'box' }], [3268, 3270.8, { s: 'madam', y: 3.68, f: 'glass', g: ['front'], aw: ['#c9cdd0', 3.45, 1.5, .4] }],
];
/** Names on the plates of the stalls inside, by floor: firms with an address in this market on the signs outside, or in the shop data of the game. Which stall is whose is an estimate */
export const INSIDE = { b1: [19, 3, 23, 9, 24, 13, 12, 20], f1: [15, 14, 13, 4, 2, 7, 10, 11, 6, 5, 16, 17, 8, 1, 0], f2: [12, 3, 19, 20, 21, 22, 2, 0, 10, 8], f5: [18, 16, 7, 11, 1, 15, 14] };
/** the plate of stall i on floor f (two stalls side by side belong to one firm), or null: a plain board with its number */
export const plateOf = (id, f, i) => { const n = INSIDE[id][((i >> 1) * 7 + f) % 24]; return n === undefined ? null : 'in' + n; };
