// Facade styles of the Soongsil University campus, keyed to the street lots.
// Storey counts are sourced (scripts/soongsil-campus.md). Bays, materials and colours are estimates.
// band and pier are the storey line and the upright: how far they stand out, how high or wide.
export const ANCHOR = { x: -1790, z: 7790 };

const W = '-5_15', E = '-4_15';
const frame = { bay: 4.4, parapet: 1, pier: { out: .5, wide: .7 }, band: { out: .36, high: 1.1 }, glass: '5b7880', mullion: true, lit: .05 };
const curtain = { bay: 3.2, parapet: .9, pier: { out: .3, wide: .14, metal: true, colour: 'aab2b6' }, band: { out: .2, high: .7, colour: '708890' }, glass: '527681', transom: true, lit: .05 };
const ribbon = { bay: 6, parapet: 1, pier: { out: .28, wide: .5 }, band: { out: .42, high: 1.5 }, glass: '4f6a74', mullion: true, lit: .05 };
const punched = { bay: 4.6, parapet: 1, pier: { out: .32, wide: 2.2 }, band: { out: .36, high: 1.6 }, glass: '55707a', lit: .05 };

export const BUILDINGS = [
  { id: 'munhwa', tile: W, index: 534, ...ribbon, storey: 3.4, wall: 'cfcabd', cap: 'a99f8c' },
  { id: 'ahn', tile: W, index: 538, ...frame, storey: 3.6, wall: 'b48a72', cap: 'd8cfbe', band: { out: .3, high: 1.2, colour: 'd8cfbe' } },
  { id: 'ahn-north', tile: W, index: 540, ...frame, storey: 3.6, wall: 'b48a72', cap: 'd8cfbe', band: { out: .3, high: 1.2, colour: 'd8cfbe' } },
  { id: 'sungduk', tile: W, index: 550, ...ribbon, storey: 3.7, wall: 'e0ddd3', cap: 'c9c5ba', pier: { out: .24, wide: .36, colour: '8d8a80' } },
  // 15 storeys to the west with six round piers towards the gate, 9 storeys to the east, over a common base.
  { id: 'hyungnam-west', tile: E, index: 154, ...frame, bay: 3.8, storey: 4.75, wall: 'dcd5c3', glass: '537880', columns: { from: [-1975.8, 7825.8], to: [-1978.3, 7842.2], count: 6, radius: 1.15, out: 1, head: 5.8, sign: '숭 실 대 학 교', colour: 'e6dfcb' } },
  { id: 'hyungnam-east', tile: E, index: 136, ...curtain, round: true, bay: 3, storey: 4.7, wall: 'd5d3ca', band: { out: .55, high: .8, colour: 'dcd9cf' } },
  { id: 'hyungnam-north', tile: E, index: 178, ...frame, bay: 5, storey: 4.7, wall: 'dcd5c3', glass: '537880' },
  { id: 'hyungnam-link', tile: E, index: 177, ...curtain, storey: 4.7, wall: 'd5d3ca' },
  { id: 'hyungnam-south', tile: E, index: 150, ...frame, bay: 5, storey: 4.7, wall: 'dcd5c3', glass: '537880' },
  { id: 'baird', tile: E, index: 129, ...frame, bay: 4.4, storey: 3.7, wall: 'd9d2c2', cap: 'bfb6a3', pier: { out: .62, wide: .8 } },
  { id: 'museum', tile: E, index: 138, ...frame, bay: 6, storey: 3.7, wall: 'c3b49d', cap: 'a8967d', pier: { out: .5, wide: 2.4 } },
  { id: 'chapel', tile: E, index: 133, ...frame, bay: 5.4, storey: 6.2, wall: 'b59b85', cap: 'd3c8b6', pier: { out: .8, wide: 1.5 }, band: { out: .3, high: 1, colour: 'd3c8b6' } },
  { id: 'mirae', tile: E, index: 137, ...ribbon, storey: 3.4, wall: 'd3d0c6' },
  { id: 'shinyang', tile: E, index: 132, ...frame, bay: 4.8, storey: 3.6, wall: 'cfc6b4', cap: 'b7ac97' },
  { id: 'library', tile: E, index: 148, ...frame, bay: 5.2, storey: 3.9, wall: 'cdc3b0', cap: 'a89b85', pier: { out: .7, wide: 1 } },
  { id: 'research', tile: E, index: 142, ...ribbon, storey: 3.4, wall: 'cbc7bc' },
  { id: 'changsin', tile: E, index: 143, ...ribbon, storey: 3.4, wall: 'd2cbbb' },
  { id: 'global', tile: E, index: 135, ...punched, storey: 3.4, wall: 'c4a48c', band: { out: .36, high: 1.6 } },
  { id: 'computing', tile: E, index: 158, ...ribbon, storey: 4.2, wall: 'd6d2c8', cap: 'b3ada0' },
  { id: 'information', tile: E, index: 123, ...frame, bay: 5, storey: 4.3, wall: 'c9bfae', cap: '9c8f7b' },
  { id: 'changui', tile: E, index: 153, ...frame, bay: 4.4, storey: 3.5, wall: 'b9836a', cap: 'd4ccbd' },
  { id: 'residence', tile: E, index: 157, ...punched, storey: 3.1, wall: 'cdb99f', cap: 'a48d72' },
  { id: 'residence-west', tile: E, index: 155, ...curtain, storey: 3.6, wall: 'c2b39d' },
  { id: 'residence-north', tile: E, index: 156, ...curtain, storey: 3.6, wall: 'c2b39d' },
  { id: 'westminster', tile: E, index: 140, ...frame, bay: 4.8, storey: 3.9, wall: 'd8d0c0', cap: 'b0a591' },
  { id: 'chomansik', tile: E, index: 151, ...curtain, bay: 5, storey: 3.6, wall: 'd9d5ca', pier: { out: .42, wide: .5, colour: 'd9d5ca' }, band: { out: .26, high: 1, colour: '9fa8a8' } },
  { id: 'venture', tile: E, index: 144, ...curtain, storey: 3.9, wall: 'c8cac6', band: { out: .3, high: 1.1, colour: 'c8cac6' } },
  // The west front of Jilli Hall is all glass.
  { id: 'jilli', tile: E, index: 128, ...curtain, bay: 2.8, storey: 3.9, wall: 'cfd2ce', glass: '5d8794' },
  { id: 'gyoyuk', tile: E, index: 152, ...frame, storey: 3.2, wall: 'cfc8ba' },
  { id: 'baengma', tile: E, index: 149, ...frame, storey: 3.3, wall: 'd0c9bb' },
  { id: 'union-south', tile: E, index: 179, ...curtain, bay: 4, storey: 3.7, wall: 'd6d5cf', band: { out: .34, high: .6, colour: 'd6d5cf' } },
  { id: 'union-east', tile: E, index: 146, ...curtain, bay: 4, storey: 3.7, wall: 'd6d5cf', band: { out: .34, high: .6, colour: 'd6d5cf' } },
];

export const ENTRANCES = [
  { of: 'munhwa', at: [-2078.5, 7768], name: '문화관' },
  { of: 'ahn', at: [-2013.5, 7857.5], name: '안익태기념관' },
  { of: 'sungduk', at: [-2028, 7738.3], name: '숭덕경상관', wide: 9 },
  { of: 'hyungnam-south', at: [-1946.5, 7859.6], name: '형남공학관', wide: 10 },
  { of: 'hyungnam-west', at: [-1979.5, 7845.8], name: '형남공학관', wide: 3.4, letter: .7 },
  { of: 'hyungnam-north', at: [-1917, 7839.5], wide: 7 },
  { of: 'hyungnam-east', at: [-1887.4, 7853.4], wide: 4 },
  { of: 'baird', at: [-1918.1, 7756.9], name: '베어드홀', wide: 9, high: 3.8 },
  { of: 'baird', at: [-1873.2, 7781.8], wide: 5 },
  { of: 'museum', at: [-1849.7, 7842.3], name: '한국기독교박물관', wide: 5, letter: .7 },
  { of: 'chapel', at: [-1802.4, 7841.4], name: '한경직기념관', wide: 8, high: 4.4, letter: 1.1 },
  { of: 'chapel', at: [-1768, 7869.9], wide: 7 },
  { of: 'mirae', at: [-1722, 7854.2], name: '미래관' },
  { of: 'shinyang', at: [-1754.1, 7820.7], name: '신양관', wide: 6 },
  { of: 'library', at: [-1725.6, 7790.6], name: '중앙도서관', wide: 8 },
  { of: 'research', at: [-1662.4, 7793], name: '연구관', wide: 4 },
  { of: 'changsin', at: [-1594.2, 7839], name: '창신관', wide: 5 },
  { of: 'global', at: [-1541, 7864.5], name: '글로벌브레인홀', wide: 5, letter: .7 },
  { of: 'computing', at: [-1632.8, 7870.5], name: '전산관', wide: 6 },
  { of: 'information', at: [-1605.5, 7961], name: '정보과학관', wide: 7 },
  { of: 'changui', at: [-1650, 7956.6], name: '창의관', wide: 6 },
  { of: 'residence', at: [-1551, 7920], name: '레지던스홀', wide: 7 },
  { of: 'westminster', at: [-1748.5, 7727.4], name: '웨스트민스터홀', wide: 5, letter: .7 },
  { of: 'chomansik', at: [-1779.3, 7706], name: '조만식기념관', wide: 8 },
  { of: 'venture', at: [-1800, 7662.2], name: '벤처중소기업센터', wide: 7, letter: .8 },
  { of: 'jilli', at: [-1825.9, 7702], name: '진리관', wide: 8 },
  { of: 'gyoyuk', at: [-1878, 7625], name: '교육관', wide: 5 },
  { of: 'baengma', at: [-1926, 7625.5], name: '백마관', wide: 5 },
  { of: 'union-south', at: [-1938, 7730.5], name: '학생회관', wide: 9 },
  { of: 'union-east', at: [-1843, 7727.9], name: '학생회관', wide: 7 },
  { of: 'union-south', at: [-1930, 7717.8], wide: 8 },
];

// Jilli Hall is joined to the Venture Center and to Cho Man-sik Hall, which is joined to Westminster Hall.
export const BRIDGES = [
  { from: [-1814.5, 7671.4], to: [-1816, 7659.4], wide: 4, y: 101, high: 3.6, colour: 'c8cac6' },
  { from: [-1785.4, 7724], to: [-1780.2, 7723.4], wide: 4.5, y: 106, high: 3.7, colour: 'cfd2ce' },
  { from: [-1761.6, 7719.6], to: [-1746.6, 7721.2], wide: 4, y: 113, high: 3.6, colour: 'd9d5ca' },
];
