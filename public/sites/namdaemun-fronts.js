// Namdaemun's covered street as it stands: every shop front between z 702 and 835 with its own name board, printed signs, posts and plates.
//   Names, places, widths, layouts and what each shop sells after Kakao road view of June 2026 (looked at only). The signs are drawn by
//   scripts/market-goods/fronts.mjs into markets/fronts/namdaemun.webp. The goods are our own 3D models. Estimates (추정): sizes within about 0.2 m, depths, prices.
import { AXIS } from '../markets/namdaemun-line.js';
import SIGNS, { TALL } from '../markets/fronts/namdaemun.js';
// the two pictures lie side by side on one sheet, 4096 x 2048
const CELLS = Object.fromEntries(Object.entries(SIGNS).map(([id, q]) => { const k = (q.s || 1) - 1, y = v => 1 - (1 - v) * TALL[k] / 2048, [a, b, c, d] = q.uv; return [id, { ...q, uv: [(a + k) / 2, y(b), (c + k) / 2, y(d)] }]; }));
export const EDGE = 3.3, LOW = 3.3, HIGH = 4.16; // the band over the shops: distance from the middle, underside and top
export const SPAN = [701.5, 837];
/** name boards on the band: [picture, side (1 east), north end] */
export const BOARDS = [['sh88', 1, 714.05], ['blue', 1, 721.1], ['dokebi', 1, 736.4], ['sols', 1, 742.1], ['noel1', 1, 745.8], ['noel2', 1, 749.2], ['buchang', 1, 754.15], ['dragon', 1, 755.75], ['apo', 1, 758.85], ['korea', 1, 760.75], ['bagman', 1, 764.5], ['gurp', 1, 768.1],
  ['eunsil', -1, 764.5], ['kaist', -1, 759.7], ['kan', -1, 754.55], ['annie', -1, 750.75], ['wang', -1, 747.15], ['hotteok', -1, 745.6], ['namdo', -1, 741.0], ['sinsegae', -1, 737.5], ['ginseng', -1, 734.05], ['lid', -1, 731.85], ['dong', -1, 730.35], ['crystal', -1, 724.9], ['glassbox', -1, 719.5], ['daehan1', -1, 715.6],
  ['ami', 1, 701.95], ['arirang', 1, 704.3], ['kmarket', 1, 706.1], ['brother', 1, 712.05], ['yuseong', 1, 781.2], ['pibok', 1, 788], ['namu', 1, 793.3], ['onepiece', 1, 795.65], ['queen', 1, 800.5], ['eunhye', 1, 803.5], ['eunhye2', 1, 809.4], ['munhwa', 1, 815], ['ginza', 1, 817.8], ['massi', 1, 822.15], ['seong', 1, 823.4], ['daedog', 1, 827.5],
  ['tomoya', -1, 707.95], ['manager', -1, 711.5], ['hyoja', -1, 771.6], ['coffee', -1, 776.7], ['namsan', -1, 780.85], ['gimjin', -1, 783.7], ['gong', -1, 786.7], ['nori', -1, 791.7], ['rubo', -1, 795.85], ['hanguk', -1, 798.85], ['taegeuk', -1, 802.8], ['geunal', -1, 805.6], ['daeseong', -1, 809.3], ['hanui', -1, 813.1], ['chinjeol', -1, 815.35], ['ujin', -1, 821.4], ['daedobag', -1, 823.4], ['winter', -1, 827], ['wonder', -1, 833.1]];
/** the band itself: [side, from, to] */
export const BANDS = [[1, 701.8, 727.9], [1, 733.4, 772.3], [1, 777.4, 835], [-1, 707.2, 774], [-1, 776.4, 835.6]];
/** round posts and what hangs on them, from below */
export const POSTS = [[1, 717.3], [1, 727.6], [1, 733.75], [1, 755.7], [1, 764.05, 'g_b', 'g_1', 'g_2', 'g_3', 'g_d'], [1, 770.3], [-1, 716.1], [-1, 723.3, 'p_crystal'], [-1, 733.65, 'p_dong', 'p_any', 'p_ginseng'], [-1, 740.45, 'p_sin', 'p_namdo'], [-1, 746.75, 'p_hotteok'], [-1, 754.05, 'p_annie'], [-1, 764.3, 'p_kaist', 'p_eunsil'], [-1, 771.2],
  [1, 706], [1, 778.7], [1, 787], [1, 795.4, 'g_b', 'g_1', 'g_2', 'g_3'], [1, 803.4], [1, 808.2], [1, 832.45], [-1, 707.4], [-1, 776.5], [-1, 781.4, 'p_coffee'], [-1, 786, 'p_gimjin', 'p_gong'], [-1, 795.6, 'p_rubo', 'p_han'], [-1, 808.4, 'p_tae', 'p_geun', 'p_daes'], [-1, 820.7, 'p_chin', 'p_hanui'], [-1, 824.9, 'p_red', 'p_daedo', 'p_winter'], [-1, 833.3, 'p_red']];
/** shops: side, from, to, what the market's rules call it, look, then the look's own things.
 *  signs: [picture, z of its middle, height of its lower edge, metres behind the band] */
export const SHOPS = [
  { e: 1, z: [714.45, 717.1], kind: 'shoes', look: 'slope', rows: ['sneaks2', 'sneaks'], tray: 'sneaksT' },
  { e: 1, z: [717.5, 722.3], kind: 'hats', look: 'open', rows: ['hats', 'scarves'], side: 'scarves2', tray: 'sunT', wall: 0x3a2b22, front: 0x4a1c18, lamps: 'spot', signs: [['scarf', 721.35, 2.52, .5]] },
  { e: 1, z: [722.3, 727.4], kind: 'hats', look: 'open', rows: ['hats', 'hats'], side: 'hats', tray: 'sunT', wall: 0x3a2b22, front: 0x4a1c18, lamps: 'spot', signs: [['cap', 723.4, 2.52, .5]] },
  { e: 1, z: [734, 738.85], kind: 'shoes', look: 'slope', rows: ['sneaks', 'sneaks2'], tray: 'sneaksT', deep: 1, boxes: 1, corner: 1, signs: [['dokebi2', 736.9, 2.42, .9]] },
  { e: 1, z: [738.85, 742.3], kind: 'shoes', look: 'slope', rows: ['sneaks2', 'sneaks'], tray: 'sneaksT', blind: 1 },
  { e: 1, z: [742.4, 745.45], kind: 'shoes', look: 'glass', wares: 'sneaks2', in: .95, head: 0x1c5a3c, bench: 0x6db33a, tint: 0xf2f6ee, frame: 0x1a7a42, signs: [['sols2', 743.95, 2.62, .8], ['sols3', 743.95, 2.36, .78], ['sols4', 744.95, .55, .66]], tube: 743.35 },
  { e: 1, z: [745.5, 749], kind: 'bags', look: 'bags', rows: ['minis', 'packs'], cases: 1 },
  { e: 1, z: [749, 752.45], kind: 'bags', look: 'bags', rows: ['bags', 'minis'], cases: 1 },
  { e: 1, z: [752.55, 754.3], look: 'way', signs: [['daedo', 753.4, 2.5, .8]] },
  { e: 1, z: [754.3, 755.5], kind: 'gim', look: 'open', rows: ['sweets', 'gifts'], tray: 'boxT', wall: 0xdfe3e2, front: 0x5c5f63 },
  { e: 1, z: [755.95, 758.8], kind: 'rack', look: 'shirts', rows: ['tees2', 'tees'], warm: 1 },
  { e: 1, z: [758.8, 760.6], kind: 'heap', look: 'shirts', rows: ['tees', 'keys'], signs: [['goodsA', 759.7, 2.55, .6]] },
  { e: 1, z: [760.6, 763.85], kind: 'dolls', look: 'open', rows: ['souvenir', 'keys'], side: 'tees2', tray: 'sweetsT', wall: 0xe7e5df, front: 0xe9e7e2, hang: 'tees' },
  { e: 1, z: [764.3, 768], kind: 'bags', look: 'bags', rows: ['minis', 'packs'], cases: 2, signs: [['group', 765.9, 2.0, .1]] },
  { e: 1, z: [768, 771.6], kind: 'dolls', look: 'open', rows: ['keys', 'souvenir'], side: 'keys', tray: 'sweetsT', wall: 0xeef0ee, front: 0x232428, signs: [['phonecase', 768.7, .55, -.1]] },
  { e: -1, z: [764.6, 767.7], kind: 'snack', look: 'food', cloth: 0xb21f28, signs: [['eunsil2', 767, 1.95, 1.1], ['eunsil3', 765.2, 2.12, 1.1], ['cash', 766.6, 1.75, 1.05]] },
  { e: -1, z: [767.7, 771], kind: 'snack', look: 'food', cloth: 0xdedfdc, plain: 1 },
  { e: -1, z: [758.3, 764], kind: 'glasses', look: 'glass', wares: 'glasses', in: .95, bench: 0xe9ebea, tint: 0xf4f6f5, frame: 0x50555a, signs: [['kaist2', 761.7, 2.42, .85], ['kaist4', 763.8, .3, .75], ['kaist3', 759.1, .75, .8], ['kaist5', 763.2, .02, -.1], ['counterK', 759.2, .18, .02]], tray: 'glassesT', trayAt: 759.2 },
  { e: -1, z: [754.35, 758.2], kind: 'bags', look: 'bags', rows: ['minis', 'bags'], white: 1, cases: 1 },
  { e: -1, z: [750.65, 753.8], kind: 'snack', look: 'food', warm: 1, signs: [['annie2', 752.5, 1.75, 1.3], ['annie3', 752.3, .28, -.03], ['order', 751.1, 1.35, .35]] },
  { e: -1, z: [747.15, 750.6], kind: 'snack', look: 'food', fridge: 750.1, signs: [['wang2', 748.4, 2.02, .75], ['wang3', 748, 1.62, .7], ['naeng', 750.4, 1.0, .4]] },
  { e: -1, z: [745.75, 746.6], look: 'cart', signs: [['hotteok2', 746.15, 1.55, .3]] },
  { e: -1, z: [744.1, 745.7], look: 'dark', signs: [['galchi', 745.15, 2.15, 1.2]] },
  { e: -1, z: [741, 744], kind: 'glasses', look: 'glass', wares: 'glasses', in: .7, bench: 0xdfe9f2, tint: 0xf3f8fa, frame: 0xc2c8cc, tray: 'glassesT', trayAt: 741.9, signs: [['namdo2', 742.6, 2.42, .55], ['namdo3', 743.75, .1, .5], ['counterN', 741.9, .16, .02], ['mat', 743, 'floor', 0]] },
  { e: -1, z: [737.3, 740.95], kind: 'bags', look: 'bags', rows: ['minis', 'minis'], white: 1, signs: [['sinsegae2', 739, 2.45, .7]] },
  { e: -1, z: [733.95, 737.3], kind: 'ginseng', look: 'steps', rows: ['sweets', 'sweets'], signs: [['ginseng2', 735.5, 2.52, .75], ['ginseng3', 735.5, 2.24, .8], ['ginseng4', 737.05, 1.6, .7], ['sale', 736.6, 1.95, .78], ['counterG', 736.4, .06, -.05]] },
  { e: -1, z: [731.7, 733.35], kind: 'hats', look: 'shirts', rows: ['tees2', 'keys'], caps: 1, signs: [['dongkyo', 732.2, 2.5, .9]] },
  { e: -1, z: [729.7, 731.7], kind: 'gim', look: 'open', rows: ['sweets', 'gifts'], tray: 'boxT', wall: 0x3c3532, front: 0xd9d7d0 },
  { e: -1, z: [723.6, 729.6], kind: 'glasses', look: 'glass', wares: 'glasses', in: 1.08, head: 0x4a3426, bench: 0x8a6a48, tint: 0xe9eef0, frame: 0x6d4a34, signs: [['ledspecs', 729.9, 2.05, .1], ['crystal2', 728.1, 2.42, .95], ['crystal3', 725.9, 2.42, .95], ['crystal4', 729.35, .4, .8], ['crystal5', 727, .4, .85], ['crystal6', 723.3, 1.2, -.2], ['oilA', 728.3, 1.45, .82], ['oilB', 725.3, 1.45, .82], ['window', 726, 2.02, .84], ['doorword', 726.35, .85, .84]], socks: 724.7, mat: 0x1f5a3c },
  { e: -1, z: [719.5, 723], kind: 'glasses', look: 'glass', wares: 'glasses', in: .82, bench: 0xf0efea, tint: 0xf6efe2, frame: 0x2a2a2e, signs: [['glassbox2', 721.2, 2.42, .7]] },
  { e: -1, z: [715, 719.4], kind: 'ginseng', look: 'steps', rows: ['sweets', 'gifts'], signs: [['daehan', 717.6, 2.45, .7]] },
  // the north end
  { e: 1, z: [701.9, 704.25], kind: 'rack', look: 'shirts', rows: ['tees2', 'tees'], awn: 1 },
  { e: 1, z: [704.3, 705.8], look: 'covered', color: 0x3d3c31, awn: 1 },
  { e: 1, z: [706.2, 708.5], kind: 'heap', look: 'shirts', rows: ['tees', 'keys'] },
  { e: 1, z: [708.5, 710], look: 'way', dim: 1, signs: [['gate5', 709.2, 2.5, .7]] },
  { e: 1, z: [710.1, 714.35], look: 'covered', color: 0x1b1f2b },
  { e: -1, z: [707.6, 711.3], kind: 'rack', look: 'dress', out: [-1, 0x26282b, ['rack', .35], ['blouses', 1.35], ['blouses', 2.3]] },
  { e: -1, z: [711.35, 712.85], look: 'covered', color: 0x1d2a4c },
  { e: -1, z: [712.9, 714.9], kind: 'glasses', look: 'glass', in: .9, wares: 'glasses', head: 0x1c1e21, bench: 0xe9e4d6, tint: 0xf3ead2, frame: 0x1b1c1f, signs: [['manager2', 713.9, 2.5, .8], ['manager3', 713.9, 2.0, .82], ['manager4', 712.75, .1, -.1]] },
  // the southern half, east side
  { e: 1, z: [778.9, 784.4], kind: 'hats', look: 'open', rows: ['hats', 'hats'], side: 'hats', tray: 'sunT', wall: 0x3f4145, front: 0xc9bda6, signs: [['yuseong2', 782.8, 2.6, .3]] },
  { e: 1, z: [784.5, 786.8], look: 'way', dim: 1, signs: [['mall2f', 785.7, 1.95, .75]] },
  { e: 1, z: [787.2, 793], kind: 'rack', look: 'coats', signs: [['hyungje', 787.35, 2.68, .02], ['hyungje', 792.6, 2.68, .02]] },
  { e: 1, z: [793.1, 795.2], kind: 'socks', look: 'open', rows: ['socksT', 'socksT'], tray: 'socksT', wall: 0xe4e6e6, front: 0xe9e9e6 },
  { e: 1, z: [795.6, 798.4], kind: 'bags', look: 'bags', rows: ['minis', 'bags'], cases: 1 },
  { e: 1, z: [798.5, 800.4], look: 'glass', in: .9, wares: 'glasses', head: 0x34383d, bench: 0xe6e2d8, tint: 0xf5ecd8, frame: 0xe6e6e2 },
  { e: 1, z: [800.4, 801.8], look: 'way', dim: 1, signs: [['jewel', 801.1, 2.1, .6]] },
  { e: 1, z: [801.8, 803.2], look: 'glass', in: .9, wares: 'glasses', head: 0x34383d, bench: 0xe6e2d8, tint: 0xf5e6c4, frame: 0xe6e6e2 },
  { e: 1, z: [803.6, 805.7], kind: 'scarf', look: 'open', rows: ['scarves', 'blouses'], side: 'scarves', tray: 'sunT', wall: 0x2b2d31, front: 0xb99468 },
  { e: 1, z: [805.7, 806.9], look: 'way', dim: 1, signs: [['edong', 806.3, 2.4, .7]] },
  { e: 1, z: [806.9, 808.1], kind: 'hats', look: 'open', rows: ['hats', 'scarves'], tray: 'sunT', wall: 0xe2e4e2, front: 0xb99468 },
  { e: 1, z: [808.4, 812.8], kind: 'hats', look: 'open', rows: ['hats', 'blouses'], side: 'scarves', tray: 'sunT', wall: 0xe6e8e6, front: 0xbdbcb8 },
  { e: 1, z: [812.8, 814.7], look: 'way', dim: 1 },
  { e: 1, z: [814.75, 817.2], kind: 'heap', look: 'shirts', rows: ['tees2', 'keys'], heap: 1 },
  { e: 1, z: [817.3, 821.4], look: 'booth', signs: [['ginza2', 818.7, 2.45, .05], ['ginza4', 818.7, .42, .28], ['ginza3', 820.6, .06, -.3]] },
  { e: 1, z: [821.5, 823.2], look: 'glass', in: .9, wares: 'glasses', head: 0x2f3236, bench: 0xf0eee6, tint: 0xf4f3ec, frame: 0xc9ccce },
  { e: 1, z: [823.3, 826.7], kind: 'rack', look: 'dress' },
  { e: 1, z: [826.8, 832.2], kind: 'dolls', look: 'open', rows: ['keys', 'souvenir'], side: 'keys', tray: 'keys', wall: 0xdfe1df, front: 0x4a2f22, bags: 1 },
  { e: 1, z: [832.7, 834.9], kind: 'toys', look: 'open', rows: ['keys', 'keys'], tray: 'keys', wall: 0xe9e9e4, front: 0x2458c8, awn: 1 },
  // the southern half, west side
  { e: -1, z: [771.5, 773.9], kind: 'snack', look: 'food', cloth: 0xb58a55, awn: 0xc4283a, out: [1, 0x7d6248, ['kitchen', .95, .8], ['drinks', 1.8, .8]], signs: [['hyoja2', 772.7, 2.2, .75]] },
  { e: -1, z: [776.7, 782.7], look: 'glass', out: [-1, 0x17191c, ['drinks', 1.05, .95]], in: .8, wares: 'drinks', head: 0x17191c, bench: 0x2a2522, tint: 0xcfc4ae, frame: 0x17191c, signs: [['takeout', 780.5, 2.42, .68], ['coffeeS', 781.9, .05, -.15]] },
  { e: -1, z: [782.8, 785.8], kind: 'snack', look: 'food', cloth: 0x9a9ea1, hedge: 1, signs: [['gimjin2', 784.2, 2.25, .5]] },
  { e: -1, z: [786.2, 791.2], kind: 'ginseng', look: 'steps', rows: ['sweets', 'gifts'], signs: [['gong2', 788.6, 2.42, .55]] },
  { e: -1, z: [791.3, 795.3], kind: 'gim', look: 'steps', rows: ['sweets', 'sweets'], head: 0xc96a26, signs: [['nori2', 793.4, 2.52, .5], ['nori3', 793.6, 2.27, .55], ['nori4', 793.3, 2.0, .52]] },
  { e: -1, z: [795.9, 798.3], look: 'way', wall: 0xd9aea4, table: 1, signs: [['rubov', 797.1, 2.55, .55]] },
  { e: -1, z: [798.4, 802.3], kind: 'ginseng', look: 'steps', rows: ['sweets', 'gifts'], signs: [['hanguk2', 800.6, 2.35, .35], ['ice', 799.3, .06, -.12]] },
  { e: -1, z: [802.4, 805.4], kind: 'gim', look: 'steps', rows: ['sweets', 'gifts'], cartons: 1, signs: [['tae2', 803.9, 2.45, .5]] },
  { e: -1, z: [805.5, 808.1], look: 'way', wall: 0x9a8068 },
  { e: -1, z: [808.7, 812.8], kind: 'ginseng', look: 'steps', rows: ['gifts', 'sweets'], signs: [['daes2', 811.4, 2.5, .4], ['daes3', 809.8, 2.0, .9], ['sale', 812.2, 2.05, .6]] },
  { e: -1, z: [812.9, 814.6], look: 'way', dim: 1, signs: [['hanui2', 813.8, 2.45, .5], ['hanui3', 813.1, 1.2, .3]] },
  { e: -1, z: [814.7, 820.5], kind: 'glasses', look: 'glass', in: .85, wares: 'glasses', head: 0x2b2e33, bench: 0x9a7650, tint: 0xeef3f4, frame: 0xb9bec2, tray: 'glassesT', trayAt: 815.9, trayC: 0xdfe3e4, signs: [['chin2', 817.4, 2.4, .35], ['chin3', 819, .25, .76], ['chin5', 817.4, 1.6, .78], ['chin3', 817, .25, .76], ['chin4', 820.72, 2.0, -.22]] },
  { e: -1, z: [820.95, 823.1], look: 'covered', color: 0x15161a },
  { e: -1, z: [823.2, 826.8], kind: 'bags', look: 'bags', rows: ['minis', 'bags'], white: 1 },
  { e: -1, z: [826.9, 832.9], kind: 'bags', look: 'bags', rows: ['totes', 'minis'], white: 1 },
  { e: -1, z: [833.5, 835.4], kind: 'dolls', look: 'open', rows: ['keys', 'souvenir'], tray: 'keys', wall: 0xeef0ee, front: 0xe9eae8 },
];
/** goods of the shared sheets that this stretch shows */
export const USED = [...new Set([...SHOPS.flatMap(q => [...(q.rows || []), q.side, q.tray, q.hang, q.wares]), 'pBags', 'socksT', 'bagsT', 'sweetsT', 'hatsT', 'heapT', 'slings', 'slings2', 'cases', 'cases2', 'sweets', 'drinks', 'keys', 'tees', 'tees2', 'packs', 'kitchen', 'sleeves', 'heapT', 'jackets', 'jackets2', 'blouses', 'rack', 'sunT'].filter(Boolean))];
const { hypot, max, min, abs, round } = Math, L = hypot(AXIS.x1 - AXIS.x, AXIS.z1 - AXIS.z), dx = (AXIS.x1 - AXIS.x) / L, dz = (AXIS.z1 - AXIS.z) / L;
/** metres along the street of a place on the map's z */
export const along = z => (z - AXIS.z) / dz;
export const spot = (z, v) => [AXIS.x + dx * along(z) + dz * v, z - dx * v];
const CASE = [0xe6cf3c, 0x5d7186, 0xe3a3b4, 0x3a3c40, 0x4c5b46, 0x9fc1cc, 0x23262b, 0xb9bcc0], BAG = [0x2a2b2f, 0x4a4d55, 0xd9c8b2, 0x7e8f66, 0x3a4a6b, 0xe0a7b4, 0x8d6a4c, 0xb9a6cf, 0xe5cf54, 0x5b5f63];

/** s: the market's shape, f: a shape for the signs alone, P(t, h, v): a point of the street */
// hanging cloth: only a part of its depth, or it bends in steps on a coarse grid
const SOFT = { coats: .3, dresses: .3, sleeves: .25, tees: .4, tees2: .5, scarves: .35, jackets: .35, blouses: .35, rack: .3 };
export function fronts({ THREE, s, f, C, goods: G0, P }) {
  const goods = { ...G0, stand: (s, C, n, at, o) => G0.stand(s, C, n, at, { relief: SOFT[n], ...o }) };
  const bulb = new THREE.SphereGeometry(.058, 6, 4), can = new THREE.CylinderGeometry(.035, .05, .07, 6, 1, true), round8 = new THREE.CylinderGeometry(1, 1, 1, 10, 1, true), WHITE = 0xf1f1ec;
  /** a flat piece on the side e that looks to the middle of the street */
  const flat = (S, e, t0, t1, h0, h1, v, o) => { const [a, b] = e > 0 ? [t0, t1] : [t1, t0]; S.quad(P(a, h0, e * v), P(b, h0, e * v), P(b, h1, e * v), P(a, h1, e * v), { normal: [-e * dz, 0, e * dx], ...o }); };
  const under = (S, e, t0, t1, h, v0, v1, o) => S.quad(P(t0, h, e * v0), P(t1, h, e * v0), P(t1, h, e * v1), P(t0, h, e * v1), { normal: [0, -1, 0], ...o });
  const ends = (e, t0, t1, h0, h1, v0, v1, o) => { for (const t of [t0, t1]) s.quad(P(t, h0, e * v0), P(t, h0, e * v1), P(t, h1, e * v1), P(t, h1, e * v0), { normal: [(t === t0 ? -1 : 1) * dx, 0, (t === t0 ? -1 : 1) * dz], ...o }); };

  // ---- over the shops
  function board([id, e, z], no) {
    const q = CELLS[id], l = CELLS[id + '_'], t = along(z), h = LOW + .05 + (no * 7 % 5) * .012, v = EDGE - .055, o = { color: 0xb89058 };
    flat(f, e, t, t + q.w, h, h + q.h, v, { cell: q.uv }); under(s, e, t, t + q.w, h, v, EDGE, o); s.quad(P(t, h + q.h, e * v), P(t + q.w, h + q.h, e * v), P(t + q.w, h + q.h, e * EDGE), P(t, h + q.h, e * EDGE), { ...o, normal: [0, 1, 0] }); ends(e, t, t + q.w, h, h + q.h, v, EDGE, o);
    const a = e > 0 ? t + l.off[0] : t + q.w - l.off[0] - l.w; for (const [d, c] of [[.014, 0x77726a], [.027, 0x8d8880], [.04, 0x9a958c], [.05, 0xffffff]]) flat(f, e, a, a + l.w, h + l.off[1], h + l.off[1] + l.h, v - d, { cell: l.uv, color: c });
  }
  function band([e, z0, z1], wall) {
    const a = along(z0), b = along(z1), n = round((b - a) / 3); for (let i = 0; i < n; i++) { const p = a + (b - a) * i / n, q = a + (b - a) * (i + 1) / n, w = wall(e, (p + q) / 2);
      flat(s, e, p, q, LOW, HIGH, EDGE, { cell: C.frill }); s.quad(P(p, HIGH, e * EDGE), P(q, HIGH, e * EDGE), P(q, HIGH + .06, e * (EDGE + .16)), P(p, HIGH + .06, e * (EDGE + .16)), { color: 0xd3d6d6, normal: [0, 1, 0] });
      s.quad(P(p, LOW + .01, e * EDGE), P(q, LOW + .01, e * EDGE), P(q, LOW + .06, e * w), P(p, LOW + .06, e * w), { color: 0xe4e8e8, cell: C.cool, normal: [0, -1, 0] }); }
    ends(e, a, b, LOW, HIGH, EDGE, EDGE + .5, { cell: C.frill }); for (let t = a + .8; t < b; t += 2.35) { const r = .1, v = e * (EDGE + .34 + (t * 7 % 3) * .12); s.quad(P(t - r, LOW, v - r), P(t + r, LOW, v - r), P(t + r, LOW, v + r), P(t - r, LOW, v + r), { cell: C.bulb, normal: [0, -1, 0] }); }
  }
  // two faces of a plate that meet in front of the post
  function plates([e, z, ...ids]) {
    const t = along(z); ids.forEach((id, j) => { const guide = id[0] === 'g', q = CELLS[id], h = HIGH + .3 + j * (guide ? .52 : .5), w = guide ? .42 : .52, H = guide ? .5 : .47, A = EDGE + .08, B = EDGE - .42;
      for (const k of [-1, 1]) { const T = [P(t + k * w, h, e * A), P(t, h, e * B), P(t, h + H, e * B), P(t + k * w, h + H, e * A)]; f.quad(...(k * e < 0 ? T : [T[1], T[0], T[3], T[2]]), { cell: q.uv }); }
      if (!j) s.quad(P(t - w, h, e * A), P(t, h, e * B), P(t + w, h, e * A), P(t + w, h, e * A), { color: 0x8a2f12, normal: [0, -1, 0] }); });
  }
  function hung([id, z, h, back], e) {
    const q = CELLS[id], t = along(z); if (h === 'floor') { const a = t - e * q.w / 2, b = t + e * q.w / 2, y = .03, n = EDGE - .1, m = EDGE + .4; f.quad(P(a, y, e * n), P(b, y, e * n), P(b, y, e * m), P(a, y, e * m), { cell: q.uv, normal: [0, 1, 0] }); return; }
    const v = EDGE + back; if (id === 'sinsegae2') { const [a, b] = e > 0 ? [t - q.w / 2, t + q.w / 2] : [t + q.w / 2, t - q.w / 2], c = q.uv; f.quad(P(a, h, e * v), P(b, h + .04, e * v), P(b, h + q.h + .02, e * (v + .2)), P(a, h + q.h, e * (v + .2)), { cell: c }); return; }
    flat(f, e, t - q.w / 2, t + q.w / 2, h, h + q.h, v, { cell: q.uv }); if (!['window', 'doorword', 'ledspecs', 'galchi', 'manager3', 'takeout', 'chin5'].includes(id)) { ends(e, t - q.w / 2, t + q.w / 2, h, h + q.h, v, v + .05, { color: 0xaeb2b4 }); under(s, e, t - q.w / 2, t + q.w / 2, h, v, v + .05, { color: 0x8d9193 }); }
  }

  // ---- inside. F: frame in the middle of the shop, u to the right, v out, W: half width, B and E: back wall and band line in v
  const pane = (F, u0, u1, h0, h1, v, o) => s.quad(F.P(u0, h0, v), F.P(u1, h0, v), F.P(u1, h1, v), F.P(u0, h1, v), o), box = (F, u, h, v, w, t, d, o = {}) => s.box(F.X(u, v), F.y + h, F.Z(u, v), w, t, d, { ...o, yaw: F.yaw });
  const back = (F, u, h, v) => (a, b, up) => F.P(u + a, h + b, v + up), side = (F, e, u, h, v) => (a, b, up) => F.P(u - e * up, h + b, v + e * a);
  // pieces keep their size: a row that does not fill the last picture shows less of each
  const row = (F, W, name, h, v, H = .92, { part = [0, 0, 1, 1], ...o } = {}) => { const n = max(1, Math.ceil(W * 2 / 1.34)), w = W * 2 / n, k = min(1, w / 1.28); for (let i = 0; i < n; i++) goods.stand(s, C, name, back(F, -W + w * (i + .5), h, v), { w, h: H, nx: 5, ny: 3, flip: i & 1, part: [0, part[1], k, part[3]], ...o }); };
  const tray = (F, W, name, h, v, d, tilt, o = {}) => { const n = max(1, round(W * 2 / 1.25)), w = W * 2 / n; for (let i = 0; i < n; i++) goods.lay(s, C, name, (a, b, c) => F.P(-W + w * (i + .5) + a, h + b, v + c), { w, d, tilt, nx: 6, ny: 4, flip: i & 1, ...o }); };
  const shell = (F, W, B, E, color, wall = 0xc6c7c3) => { s.quad(F.P(-W, .03, E - .3), F.P(W, .03, E - .3), F.P(W, .03, B), F.P(-W, .03, B), { color: 0x7d7a74, cell: C.cool, normal: [0, 1, 0] }); pane(F, -W, W, .02, 3.32, B, { color, cell: C.cool }); pane(F, -W, W, 2.9, 3.33, B + .04, { color: 0x3c4147 }); for (const e of [-1, 1]) { const u = e * (W - .02), a = F.P(u, .02, B), b = F.P(u, .02, E - .4), c = F.P(u, 3.3, E - .4), g = F.P(u, 3.3, B); s.quad(...(e > 0 ? [b, a, g, c] : [a, b, c, g]), { color: wall, cell: C.cool }); } };
  /** lamps on their cords under the ceiling, the thing that every shop here has */
  const lamps = (F, W, E, q) => { const n = max(2, round(W * 2 / (q.lamps ? 1 : .55))); for (let i = 0; i < n; i++) { const u = -W + W * 2 * (i + .5) / n + ((i * 37 % 7) - 3) * .02, h = 2.86 + (i * 5 % 4) * .035, v = E - .26 - (i % 3) * .06; if (q.lamps) { box(F, u, 3.08, v, .2, .1, .16, { color: 0x1f2023, skip: '' }); s.quad(F.P(u - .08, 3.07, v - .06), F.P(u + .08, 3.07, v - .06), F.P(u + .08, 3.07, v + .06), F.P(u - .08, 3.07, v + .06), { cell: C.bulb, normal: [0, -1, 0] }); } else { s.add(bulb, F.P(u, h, v), { cell: C.bulb }); s.add(can, F.P(u, h + .075, v), { color: WHITE }); pane(F, u - .005, u + .005, h + .1, 3.33, v, { color: 0xd8d8d4 }); } } };
  const suitcase = (F, u, v, h, color, turn = 0) => { const w = .36 + h * .12, y = .05; s.box(F.X(u, v), F.y + y, F.Z(u, v), w, h, .25, { yaw: F.yaw + turn, color }); for (const k of [-.09, .09]) s.box(F.X(u + k, v - .08), F.y + y + h, F.Z(u + k, v - .08), .018, .3, .018, { yaw: F.yaw, color: 0x9a9da0 }); s.box(F.X(u, v - .08), F.y + y + h + .3, F.Z(u, v - .08), .22, .025, .03, { yaw: F.yaw, color: 0x2a2b2e }); };
  /** hard suitcases that stand in a row: three to a picture, each with its body behind the front */
  const cases = (F, u0, n, v, no) => { for (let i = 0; i < n; i++) { const j = (i + no) % 6, name = j < 3 ? 'cases' : 'cases2', k = j % 3, u = u0 + i * .47, w = [.37, .41, .36, .41, .37, .4][j], h = [.5, .6, .46, .58, .5, .62][j], o = { color: [0xd2b72a, 0x33383f, 0xb98392, 0x4d6277, 0xc0c4c8, 0x22242a][j] }, z = v + (i % 2) * .06; goods.stand(s, C, name, back(F, u, .02, z), { w: .427, h: .96, nx: 4, ny: 4, part: [k / 3, 0, (k + 1) / 3, 1] }); s.box(F.X(u, z - .1), F.y + .07, F.Z(u, z - .1), w - .03, h - .02, .2, { ...o, yaw: F.yaw }); } };
  /** canvas bags on their straps from a rail */
  const slings = (F, W, h, v, no) => { const n = max(1, round(W * 2 / 1.2)), w = W * 2 / n; for (let i = 0; i < n; i++) goods.stand(s, C, (i + no) & 1 ? 'slings' : 'slings2', back(F, -W + w * (i + .5), h, v), { w, h: .92, nx: 6, ny: 3, flip: (no >> 1) & 1 }); pane(F, -W, W, h + .86, h + .875, v, { color: 0xb7babc }); };
  const bagRow = (F, W, h, v, no, w = .46) => { const n = max(1, round(W * 2 / w)); for (let i = 0; i < n; i++) { const u = -W + W * 2 * (i + .5) / n, k = (no + i * 3) % 3; goods.stand(s, C, 'pBags', back(F, u, h + ((i * 5 + no) % 4) * .05, v), { w: w * .98, h: .66, nx: 3, ny: 3, part: [k / 3, 0, (k + 1) / 3, 1], color: BAG[(no * 3 + i * 7) % BAG.length] }); } };

  const LOOK = {
    // a slope of shoes from the ground to the waist, shelves behind it
    slope(F, q, W, B, E) {
      const d = min(1.5, E - B - .25); shell(F, W, B, E, 0xe4e6e6); row(F, W - .05, q.rows[0], .95, B + .05); row(F, W - .05, q.rows[1], 1.75, B + .05, .75, { part: [0, .2, 1, 1] }); for (const e of [-1, 1]) if (!q.deep) goods.stand(s, C, q.rows[1], side(F, e, e * (W - .03), .8, (B + E) / 2 - .1), { w: E - B - .3, h: 1.5, nx: 3, ny: 4, part: [.2, 0, .8, 1] });
      tray(F, W - .06, q.tray, .26, E + .05, d, .5); tray(F, W - .06, q.tray, .26 + d * .5, E + .05 - d * .86, .5, .9, { part: [0, .5, 1, 1] }); pane(F, -W + .06, W - .06, .03, .27, E + .05, { color: 0xb9823a, cell: C.wood });
      for (const e of [-1, 1]) { const u = e * (W - .06), a = F.P(u, .03, E + .05), b = F.P(u, .03, E + .05 - d), c = F.P(u, .3 + d * .5, E + .05 - d * .88); s.quad(...(e > 0 ? [a, b, c, F.P(u, .26, E + .05)] : [b, a, F.P(u, .26, E + .05), c]), { color: 0x6b6d70 }); }
      if (q.boxes) for (let i = 0; i < 22; i++) box(F, -W + .28 + (i % 8) * .36, 1.25 + (i >> 3) * .13, E - 1.3 + (i % 3) * .05, .33, .125, .2, { color: [0xf4f4f2, 0x3fa36b, 0xe0742c, 0xf4f4f2, 0x3a7fc4, 0xc9c9c6, 0xb4d23a][i * 5 % 7], skip: 'b' });
      if (q.corner) [['sneaks2', .25], ['sneaks', 1.2], ['sneaks2', 2.15]].forEach(([name, h]) => goods.stand(s, C, name, side(F, 1, -W - .02, h, (B + E) / 2 - .1), { w: E - B - .3, h: .94, nx: 4, ny: 3 })); // shelves towards the lane beside it
      if (q.blind) pane(F, -W + .05, W - .2, 2.35, 3.0, E - .5, { cell: C.shutter });
    },
    // open to the street: rows on the walls, a tray in front with a way in beside it
    open(F, q, W, B, E) {
      shell(F, W, B, E, q.wall, q.wall === 0x3a2b22 ? 0x5a3b2c : 0xc6c7c3); row(F, W - .05, q.rows[0], .72, B + .05); row(F, W - .05, q.rows[1], 1.64, B + .05); if (q.rows[0] !== q.rows[1] || W > 1) row(F, W - .05, q.rows[0], 2.42, B + .06, .5, { part: [0, .4, 1, 1], ny: 2 });
      if (q.side) for (const e of [-1, 1]) for (const h of [.72, 1.64]) goods.stand(s, C, q.side, side(F, e, e * (W - .03), h, (B + E) / 2 - .1), { w: E - B - .25, h: .92, nx: 3, ny: 3 });
      const w = W > 1.4 ? W - .42 : W - .05, F2 = { ...F, P: (u, h, v) => F.P(u + (W > 1.4 ? .37 : 0), h, v) }, low = q.tray === 'sunT', h = low ? .36 : .62, d = min(low ? 1.45 : 1.1, E - B - .2), plain = q.front > 0x808080 ? undefined : C.wood; if (q.tray === 'hatsT') for (let j = 0; j < 4; j++) row(F2, w, 'hats', h + j * .13 - .02, E - .12 - j * .26, .4, { part: [0, j % 3 * .2, 1, j % 3 * .2 + .41], ny: 2 }); tray(F2, w, q.tray, h, E + .06, d, .34); if (low) row(F2, w, 'hats', .02, E + .09, .36, { part: [0, .02, 1, .4], ny: 2 }); s.quad(F2.P(-w, .04, E + .05), F2.P(w, .04, E + .05), F2.P(w, h, E + .05), F2.P(-w, h, E + .05), { color: q.front, cell: plain }); pane(F2, -w, w, h - .035, h + .035, E + .07, { color: q.front });
      for (const e of [-1, 1]) { const u = e * w, a = F2.P(u, .04, E + .05), b = F2.P(u, .04, E + .05 - d), c = F2.P(u, h + d * .33, E + .05 - d), g = F2.P(u, h, E + .05); s.quad(...(e > 0 ? [a, b, c, g] : [b, a, g, c]), { color: q.front, cell: plain }); }
      if (q.bags) slings(F, W - .3, 2.15, E - .35, 1);
      if (q.hang) for (const u of [-W + .7, W - .7]) goods.stand(s, C, q.hang, back(F, u, 1.75, E - .3), { w: 1.3, h: .98, nx: 5, ny: 3 });
    },
    // bags from the ceiling to the ground, suitcases in a row outside
    bags(F, q, W, B, E) {
      const D = q.white ? 0xeeeeea : 0x25272b; shell(F, W, B, E, D, D); row(F, W - .05, q.rows[0], .62, B + .05); row(F, W - .05, q.rows[1], 1.5, B + .05); for (const e of [-1, 1]) for (const h of [.6, 1.5]) goods.stand(s, C, q.rows[h > 1 ? 0 : 1], side(F, e, e * (W - .03), h, (B + E) / 2 - .1), { w: E - B - .2, h: .92, nx: 3, ny: 3 });
      const n = abs(round(F.x * 7)); if (q.white) slings(F, W - .1, 1.5, E - .42, n); else { slings(F, W - .1, 2.02, E - .16, n); slings(F, W - .3, 1.42, E - .5, n + 1); bagRow(F, W - .1, 2.3, E - .62, n, .5); }
      const w = W - .5, F2 = { ...F, P: (u, h, v) => F.P(u + .35, h, v) }; tray(F2, w, 'bagsT', .55, E - .22, .8, .36); pane(F2, -w, w, .05, .56, E - .23, { color: q.white ? 0xf1f1ee : 0x3a3b3f, cell: C.cloth });
      if (q.cases) cases(F, -W + .3, q.cases > 1 ? 4 : round(W * 2 / .5), E + .02, n); else row(F, W - .3, 'minis', .03, E - .12, .5, { part: [0, 0, 1, .52] });
    },
    // T-shirts on the wall in rows and a rail of them in front
    shirts(F, q, W, B, E) {
      shell(F, W, B, E, 0x34363b, 0x44474d); row(F, W - .05, q.rows[0], 1.52, B + .05, .92); row(F, W - .05, q.rows[1], .6, B + .05); if (!q.caps) row(F, W - .05, 'tees', 2.42, B + .05, .8, { part: [0, 0, 1, .87], ny: 2 });
      for (const e of [-1, 1]) for (const h of [.6, 1.52, 2.42]) goods.stand(s, C, h > 1 && h < 2 ? 'tees2' : 'tees', side(F, e, e * (W - .03), h, (B + E) / 2 - .25), { w: E - B - .7, h: h > 2 ? .8 : .92, nx: 4, ny: 3 });
      if (q.heap) { tray(F, W - .1, 'heapT', .42, E + .1, .9, .4); pane(F, -W + .1, W - .1, .04, .43, E + .09, { color: 0x9a9da0 }); }
      if (!q.caps) { row(F, W - .15, 'tees2', .55, E - .25, 1.0); row(F, W - .1, 'tees', 2.1, E - .1, .95, { part: [0, .5, 1, 1] }); for (const u of [-W + .1, W - .1]) pane(F, u - .015, u + .015, .02, 3.1, E - .26, { color: 0xb7babc }); }
      else { row(F, W - .05, 'tees2', 2.02, E - .16, 1.05); for (let i = 0; i < 4; i++) box(F, -W + .5 + (i % 2) * .62, .02 + (i >> 1) * .3, E - .55, .6, .3, .5, { color: 0xf2f2ee }); goods.lay(s, C, 'hatsT', (a, b, c) => F.P(a, .56 + b, E - .1 + c), { w: 1.4, d: .7, tilt: .25, nx: 6, ny: 4 }); goods.stand(s, C, 'keys', side(F, 1, W + .02, .5, E - .1), { w: .5, h: 1.5, nx: 2, ny: 3, part: [0, 0, .4, 1] }); }
    },
    // steps of packs and sweets on both sides of a door
    steps(F, q, W, B, E) {
      shell(F, W, B, E, 0xc4c3bd, 0xb9b8b2); if (q.head) pane(F, -W, W, 2.6, 3.31, E - .95, { color: q.head }); if (q.cartons) for (let i = 0; i < 5; i++) box(F, W - .3 - (i % 2) * .46, .02 + (i >> 1) * .36, E + .22, .44, .36, .4, { cell: C.carton }); row(F, W - .06, q.rows[0], .3, B + .05); row(F, W - .06, q.rows[1], 1.24, B + .05, .9); row(F, W - .06, q.rows[0], 2.14, B + .05, .76, { part: [0, .2, 1, 1] });
      for (const e of [-1, 1]) { goods.stand(s, C, q.rows[e > 0 ? 0 : 1], side(F, e, e * (W - .03), 1.2, (B + E) / 2 - .1), { w: E - B - .5, h: .95, nx: 4, ny: 3 });
        const w = W - .42, u = e * (W - w / 2 - .06), at = (h, v) => (a, b, c) => F.P(u + a, h + b, v + c); // four steps, each with a face of upright packs and packs that lie before the next
        [[.42, E + .04], [.74, E - .28], [1.06, E - .6], [1.34, E - .88]].forEach(([h, v], i) => { goods.stand(s, C, 'sweets', back(F, u, h, v - .1), { w, h: .25, nx: 6, ny: 2, flip: (i + (e > 0)) & 1, part: [0, (i + (e > 0)) % 4 * .25 + .015, 1, (i + (e > 0)) % 4 * .25 + .245] }); if (i < 3) goods.lay(s, C, 'sweetsT', at(h, v + .06), { w, d: .3, tilt: .42, nx: 6, ny: 2, part: [0, i * .2, 1, i * .2 + .4] }); pane(F, u - w / 2, u + w / 2, i ? h - .09 : .03, h + .01, v + .065, { color: i ? 0xf4e23c : 0xf1f1ee }); });
        for (const k of [-1, 1]) { const x = u + k * w / 2, p = [[.03, E + .1], [.44, E + .1], [1.4, E - .9], [.03, E - .9]].map(([h, v]) => F.P(x, h, v)); s.quad(...(k > 0 ? p.slice().reverse() : p), { color: 0xe6e7e4, normal: [k * F.c, 0, -k * F.q] }); } }
    },
    // a glazed shop: frames, a white room full of goods, a bench along it
    glass(F, q, W, B, E) {
      const G = E - (q.in || .62); shell(F, W, B, E, q.tint, q.tint); row(F, W - .06, q.wares, .85, B + .05, .84); row(F, W - .06, q.wares, 1.68, B + .05, .7, { part: [0, .15, 1, 1] }); for (const e of [-1, 1]) goods.stand(s, C, q.wares, side(F, e, e * (W - .04), .85, (B + G) / 2), { w: G - B - .06, h: 1.4, nx: 3, ny: 4 });
      box(F, -W * .3, .03, B + .5, W * 1.1, .78, .42, { color: q.bench, top: C.glassesT }); pane(F, -W, W, 2.3, 3.3, G - .06, { color: q.head || 0x33383d }); s.quad(F.P(-W, .03, G), F.P(W, .03, G), F.P(W, .03, B), F.P(-W, .03, B), { color: 0xd9dcdb, normal: [0, 1, 0] });
      const n = max(2, round(W * 2 / 1.15)); for (let i = 0; i <= n; i++) { const u = -W + .05 + (W * 2 - .1) * i / n; box(F, u, .02, G, .055, 2.35, .06, { color: q.frame }); } for (const h of [.02, 2.3]) box(F, 0, h, G, W * 2 - .06, h < 1 ? .1 : .07, .06, { color: q.frame });
      if (q.mat) s.quad(F.P(-W, .03, E + .3), F.P(W, .03, E + .3), F.P(W, .03, G), F.P(-W, .03, G), { color: q.mat, normal: [0, 1, 0] });
      const e = F.e, U = z => e * (z - F.zc); if (q.trayAt) { const u = U(q.trayAt); goods.lay(s, C, q.tray, (a, b, c) => F.P(u + a, .68 + b, E - .02 + c), { w: 1.65, d: .62, tilt: .42, nx: 6, ny: 4 }); box(F, u, .1, E - .32, 1.6, .6, .56, { color: q.trayC || 0x2c2f33 }); }
      if (q.socks) { const u = U(q.socks); goods.lay(s, C, 'heapT', (a, b, c) => F.P(u + a, .55 + b, E + .05 + c), { w: 1.5, d: .7, tilt: .5, nx: 6, ny: 5, color: 0xc9c9cc }); goods.stand(s, C, 'socksT', back(F, u, .05, E + .06), { w: 1.5, h: .52, nx: 5, ny: 2, part: [0, 0, 1, .5] }); }
      if (q.tube) { const u = U(q.tube), p = CELLS.sols5; for (const [h, l, r, c] of [[0, .3, .33, 0x17181a], [.3, 1.35, .3, 0xf2df12]]) s.add(round8, new THREE.Matrix4().makeScale(r, l, r).setPosition(F.X(u, E + .05), F.y + h + l / 2, F.Z(u, E + .05)), { color: c }); s.add(bulb, [F.X(u, E + .05), F.y + 1.62, F.Z(u, E + .05), 0, 4.9], { color: 0xf1ead0 }); for (let i = 0; i < 4; i++) { const a = -.75 + i * .375, b = a + .375, r = .31, g = (a, h) => F.P(u + Math.sin(a) * r, h, E + .05 + Math.cos(a) * r), c = p.uv, m = k => c[0] + (c[2] - c[0]) * k; f.quad(g(a, .36), g(b, .36), g(b, 1.58), g(a, 1.58), { cell: [m(i / 4), c[1], m((i + 1) / 4), c[3]] }); } }
    },
    // a steel counter with trays of food under lamps
    food(F, q, W, B, E) {
      shell(F, W, B, E, 0x4a4844, 0x5c5a56); const w = W - .3; box(F, -.15, .02, E - .4, w * 2, .74, .85, { color: q.cloth || 0xa9adb0 }); const n = max(1, round(w * 2 / 1.7)); for (let i = 0; i < n; i++) { const a = -w - .15 + w * 2 * i / n, b = a + w * 2 / n; s.quad(F.P(a, .78, E + .03), F.P(b, .78, E + .03), F.P(b, .92, E - .8), F.P(a, .92, E - .8), { cell: C.snack, normal: [0, 1, 0] }); } pane(F, -w - .15, w - .15, .7, .8, E + .035, { color: 0xc9cdcf });
      for (let i = 0, m = max(2, round(w * 2 / .72)); i < m; i++) { const a = -w - .15 + w * 2 * i / m, c = C.snack, x = [0, .45, .72, 1], k = i % 3; pane(F, a + .04, a + w * 2 / m - .04, .12, .66, E + .032, { cell: [c[0] + (c[2] - c[0]) * x[k], c[1], c[0] + (c[2] - c[0]) * x[k + 1], c[3]], color: 0xf4ead8 }); } // pictures of the dishes on the front
      for (const e of [-1, 1]) for (const [name, h] of [['drinks', .9], ['kitchen', 1.72]]) goods.stand(s, C, name, side(F, e, e * (W - .03), h, B + .75), { w: 1.25, h: .8, nx: 3, ny: 3 });
      if (q.hedge) for (const e of [-1, 1]) pane(F, e > 0 ? W - .45 : -W, e > 0 ? W : -W + .45, .02, 3.3, E - .5, { color: 0x2f6b2c, cell: C.leaf || C.cloth }); if (q.hedge) pane(F, -W, W, 2.7, 3.3, E - .5, { color: 0x2f6b2c, cell: C.cloth });
      for (const h of [1.15]) { box(F, -.15, h, E - .3, w * 2, .015, .5, { color: 0xcfe0e4 }); for (const u of [-w - .13, w - .17]) box(F, u, .78, E - .08, .02, .38, .02, { color: 0xb7bcbf }); }
      row(F, W - .1, 'kitchen', .85, B + .05, .9); row(F, W - .1, 'drinks', 1.78, B + .05, .7, { part: [0, 0, 1, .75] }); goods.stand(s, C, 'drinks', back(F, W - .35, .3, B + .66), { w: .5, h: 1.35, nx: 2, ny: 3, part: [0, 0, .5, 1] }); box(F, W - .35, .02, B + .4, .55, 1.75, .5, { color: 0xe9ebea }); if (!q.plain) for (let i = 0; i < 3; i++) box(F, W - .3, .02 + i * .28, E - .3, .48, .27, .36, { color: [0x23305c, 0x1f6fa8, 0x1c4d3a][i] });
    },
    // the way into the hall behind: brass doors, a lit passage
    way(F, q, W, B, E) { if (q.table) { box(F, .15, .02, E - .25, 1.35, .78, .6, { color: 0xe4e4e0 }); for (let i = 0; i < 14; i++) { const a = -.525 + i * .1, k = i % 2 * .03; s.quad(F.P(a, .03, E + .06 + k), F.P(a + .1, .03, E + .09 - k), F.P(a + .1, .8, E + .055), F.P(a, .8, E + .055), { color: i & 1 ? 0xe9e9e6 : 0xd6d6d3 }); } } shell(F, W, B, E, q.wall || (q.dim ? 0x4a4d52 : 0xf2f1ea), q.wall || (q.dim ? 0x2c2e32 : 0xb98f45)); if (q.dim || q.wall) { const v = E - .85, k = q.dim ? 0x8d9296 : 0x8a6a3c; pane(F, -W, W, 2.32, 3.31, v, { color: q.wall || 0x33363b }); for (let i = 0; i < 2; i++) { const a = -W + .1 + i * (W - .1), b = a + W - .12; pane(F, a, b, .06, 2.3, v - .02, { color: q.dim ? 0x5d6b70 : 0x5a4a38 }); for (const [u0, u1, h0, h1] of [[a, a + .07, .04, 2.3], [b - .07, b, .04, 2.3], [a, b, .04, .2], [a, b, 2.2, 2.3], [a, b, 1.02, 1.1]]) pane(F, u0, u1, h0, h1, v, { color: k }); } return; } row(F, W - .5, 'packs', .4, B + .05, .92); row(F, W - .5, 'packs', 1.32, B + .05, .92); for (const e of [-1, 1]) { box(F, e * (W - .12), .02, E - .7, .1, 2.5, .1, { color: 0xc79a43 }); box(F, e * (W - .25), .02, E - .35, .05, 2.3, .7, { color: 0xb58a3a }); } box(F, 0, 2.42, E - .7, W * 2 - .1, .1, .1, { color: 0xc79a43 }); },
    // the mouth of the food alley, dark, with crates and pipes
    dark(F, q, W, B, E) { shell(F, W, B, E, 0x0d0e10, 0x2c2d2f); for (let i = 0; i < 4; i++) box(F, -W + .25, .02 + i * .34, B + .5, .45, .33, .5, { color: [0x1d4f9a, 0x2a2c30, 0x1d4f9a, 0x3a3c40][i] }); box(F, W - .1, .02, B + .7, .12, 2.9, .12, { color: 0x6d7174 }); },
    // a stall under its cloth, as some stay the whole day
    covered(F, q, W, B, E) { shell(F, W, B, E, 0x2f3236, 0x3a3d42); const n = max(5, round(W * 5)), y = [.03, .5, 1.15, 1.75, 2.25], z = [E + .22, E + .1, E - .05, E - .2, E - .5], X = i => -W + .05 + (W * 2 - .1) * i / n, wave = (i, j) => Math.sin(i * 2.3 + j * .4) * .07 * (1.2 - j * .22), top = (i, j) => y[j] * (1 + (j > 2 ? Math.sin(i * 1.1) * .06 - abs(i / n - .5) * .22 : 0)); for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const p = (a, b) => F.P(X(a) * (1 - b * .03), top(a, b), z[b] + wave(a, b)); s.quad(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), { color: q.color, cell: C.cloth }); } },
    // coats and leather up to the ceiling, a table of cloth in front
    coats(F, q, W, B, E) { shell(F, W, B, E, 0x26282b, 0x303236); row(F, W - .05, 'jackets', .75, B + .05, 1.0); row(F, W - .05, 'jackets2', 1.8, B + .05, 1.0); for (const e of [-1, 1]) for (const h of [.6, 1.65]) goods.stand(s, C, h > 1 ? 'jackets2' : 'jackets', side(F, e, e * (W - .03), h, (B + E) / 2 - .15), { w: E - B - .5, h: 1.02, nx: 4, ny: 3 }); row(F, W - .4, 'jackets2', 2.15, E - .35, .9); for (const e of [-1, 1]) for (const h of [.5, 1.35, 2.2]) goods.stand(s, C, h < 1 ? 'jackets2' : 'jackets', back(F, e * (W - .42), h, E - .05), { w: .8, h: .92, nx: 3, ny: 3, part: [e > 0 ? 0 : .37, 0, e > 0 ? .63 : 1, 1] }); tray(F, W - .95, 'heapT', .62, E + .05, 1.0, .3); pane(F, -W + .95, W - .95, .05, .63, E + .04, { color: 0x23252b, cell: C.cloth }); row(F, W - 1, 'sleeves', .02, E + .07, .6, { part: [0, .3, 1, 1] }); },
    // dresses in rows on the wall, rails of them towards the street
    dress(F, q, W, B, E) { shell(F, W, B, E, 0x26282b, 0x34373b); row(F, W - .05, 'blouses', .7, B + .05, 1.0); row(F, W - .05, 'blouses', 1.75, B + .05, 1.0); for (const e of [-1, 1]) for (const h of [.6, 1.7]) goods.stand(s, C, 'blouses', side(F, e, e * (W - .03), h, (B + E) / 2 - .15), { w: E - B - .5, h: 1.02, nx: 4, ny: 3 }); row(F, W - .1, 'blouses', 2.02, E - .3, 1.0); for (const u of [-W + .75, W - .75]) { goods.stand(s, C, 'rack', back(F, u, .32, E - .02), { w: 1.25, h: .95, nx: 6, ny: 3 }); goods.stand(s, C, 'pPrints', back(F, u, .3, E + .12), { w: .62, h: 1.0, nx: 3, ny: 3, part: [.33, 0, .67, 1] }); for (const k of [-.62, .62]) pane(F, u + k - .012, u + k + .012, .02, 1.3, E, { color: 0xb7babc }); } },
    // a black box with a window: money is changed here
    booth(F, q, W, B, E) { shell(F, W, B, E, 0x2a2c30, 0x3a3d41); const w = W * .62, u = -W * .3 * F.e; box(F, u, .02, E - 1, w * 2, 2.35, 1.5, { color: 0x17181b }); pane(F, u - w + .15, u + w - .15, 1.02, 1.85, E - .24, { color: 0x9fb4b8, cell: C.pale }); pane(F, u - w + .05, u + w - .05, .96, 1.02, E - .2, { color: 0x55595d }); for (let i = 0; i < 6; i++) pane(F, u + .1, u + .55, 1.1 + i * .11, 1.18 + i * .11, E - .225, { color: i % 2 ? 0xd9d2c0 : 0x7a2a2a }); row({ ...F, P: (a, h, v) => F.P(a - u * 2.2, h, v) }, W * .3, 'souvenir', .6, B + .1); },
    cart(F, q, W, B, E) { shell(F, W, B, E, 0x2a2826, 0x3a3835); box(F, 0, .02, E - .5, W * 2 - .1, .85, .7, { color: 0x9aa0a3, cell: C.carton }); box(F, 0, .87, E - .5, W * 2 - .2, .3, .5, { cell: C.carton }); box(F, .1, 1.17, E - .5, .4, .28, .4, { cell: C.carton }); box(F, 0, 1.8, E - .45, W * 2, .05, .8, { cell: C.carton }); },
  };
  return {
    CELLS,
    over(wall) { BANDS.forEach(q => band(q, wall));
      for (const e of [-1, 1]) { const l = SHOPS.filter(q => q.e === e).map(q => q.z).sort((a, b) => a[0] - b[0]); l.forEach((q, i) => { const a = i && l[i - 1][1]; if (a && q[0] - a < .7) flat(s, e, along(a) - .05, along(q[0]) + .05, .02, LOW + .02, EDGE + .22, { color: 0x8f9290 }); }); } BOARDS.forEach(board); POSTS.forEach(plates); },
    /** everything of one shop: goods and fittings into s, its printed signs into f */
    shop(F, q, W, d) { const B = -d / 2, E = d / 2; LOOK[q.look](F, q, W, B, E); if (q.out) { // the end of a row, towards an open corner: [which way, colour of the wall, goods and their heights]
      const [to, color, ...l] = q.out, k = (F.P(1, 0, 0)[2] - F.P(-1, 0, 0)[2]) * to > 0 ? 1 : -1, u = k * (W + .015), a = F.P(u, .02, B), b = F.P(u, .02, E - .3), c = F.P(u, 3.3, E - .3), g = F.P(u, 3.3, B); s.quad(...(k > 0 ? [b, a, g, c] : [a, b, c, g]), { color, cell: C.cool });
      for (const [name, h, up = 1] of l) goods.stand(s, C, name, side(F, -k, u + k * .02, h, (B + E) / 2 - .1), { w: E - B - .4, h: up, nx: 5, ny: 3 }); } if (q.awn) { const n = round(W * 2 / .16); for (let i = 0; i < n; i++) { const a = -W + W * 2 * i / n, b = a + W * 2 / n, o = { color: q.awn > 1 ? (i & 1 ? q.awn : q.awn - 0x100808) : i & 1 ? 0xf0f1ef : 0x8b9296 }; s.quad(F.P(a, 2.74, E + .5), F.P(b, 2.74, E + .5), F.P(b, 3.06, E - .1), F.P(a, 3.06, E - .1), { ...o, normal: [0, 1, 0] }); pane(F, a, b, 2.6, 2.74, E + .5, o); } } if (!['dark', 'way', 'cart', 'covered', 'booth'].includes(q.look)) lamps(F, W, E, q); },
    signs() { for (const q of SHOPS) for (const x of q.signs || []) hung(x, q.e); },
    close() { bulb.dispose(); can.dispose(); round8.dispose(); },
  };
}
