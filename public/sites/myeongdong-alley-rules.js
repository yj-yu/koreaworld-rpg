// The lots of Myeongdong that the chunk data lacks, and the rules of the free samples, without a browser.
// Lots: [x, z, width, depth, yaw, floors, look, shop walls, open walls with windows only]. Rectangles fitted into the building outlines of OpenStreetMap
//   (openstreetmap.org, ODbL, read 2026-12-24) that no building of public/chunks covers, 45 cm off the neighbours and .9 m off the lanes.
//   The chunks lack them because scripts/add-seoul-gap-buildings.mjs only fills gaps of 300 m2 and more.
//   Floors: the map's own count where it has one, else like the neighbours. Looks and shops are estimates (추정).
//   Looks: g glass, s pale stone, p dark panels with adverts, b brick. Walls: s is +z, n -z, e +x, w -x before the turn by yaw.
export const LOTS = [
  [652.2, 354.6, 13.5, 16.5, .189, 6, 'g', 'nw'], [662.6, 353, 4, 14, .013, 3, 's', 'ne'], // the corner of Myeongdong 10-gil
  [634.8, 372.7, 16.5, 6.5, .179, 4, 'p', 'e'], [666.1, 407.3, 16.5, 17, .206, 5, 'p', 'nwes'],
  [587.1, 447.6, 11.5, 10, .163, 6, 'p', 'es'], [588.4, 457, 11, 5.4, .184, 6, 's', 'en'], [589.4, 462.5, 11, 5.4, .184, 5, 'b', 'e'], [590.4, 468, 11, 5.4, .184, 5, 'g', 'e'], [591.2, 473.5, 11.5, 5.4, .174, 5, 'p', 'e'], [591.6, 479, 12, 5.4, .169, 4, 's', 'e'], // the row on 8-gil
  [576.1, 495.5, 16, 11.5, .175, 5, 'b', 'sw'], [556.9, 490.7, 6, 27.5, .177, 4, 's', 'es'], [549.7, 467.7, 12.5, 20.5, .19, 5, 'p', 'e', 'w'], [512.2, 499.9, 20.5, 10, .513, 4, 'b', 'es', 'nw'],
  [576.3, 394.2, 14, 9, .175, 3, 'p', 'e'], [541.4, 405.3, 8, 17, .229, 5, 'b', 'es', 'w'], [596.6, 523.9, 10.5, 11.5, .184, 4, 'g', 'es', 'w'],
  [662.9, 470.2, 7.5, 8, .241, 3, 'b', 'en'], [664.1, 479.6, 9, 8.5, .214, 4, 's', 'es'], [508.7, 448.1, 12.5, 7, .615, 3, 's', 'es'],
  [524.3, 384.4, 13, 6, .293, 3, 'b', 'w', 'es'], [510.2, 386.8, 4, 17, .306, 4, 's', 'ew'], [505.4, 372.4, 5, 11.5, .272, 3, 'p', 'new'], [513.8, 400.9, 5.5, 9, .267, 4, 'b', 'esw'], [534.2, 365.2, 8.5, 8, .118, 3, 's', 'ne'],
  [680.8, 374.9, 5.5, 15.5, .323, 3, 'b', 'nws'], [671.6, 553.7, 9, 10.5, .182, 5, 's', 'n'],
].map(([x, z, w, d, yaw, floors, look, shops, plain = '']) => ({ x, z, w, d, yaw, floors, look, shops, plain }));
export const GROUND = 3.95, STOREY = 3.3; // metres: ground floor with its sign band, and the floors above (추정)
export const heightOf = lot => GROUND + (lot.floors - 1) * STOREY;

/** a wall seen from outside: left end, direction to the right, outward normal, length */
export function wallOf(lot, side) {
  const c = Math.cos(lot.yaw), s = Math.sin(lot.yaw), turn = (a, b) => [a * c + b * s, -a * s + b * c];
  const [i, k] = { s: [0, 1], n: [0, -1], e: [1, 0], w: [-1, 0] }[side], len = k ? lot.w : lot.d, [nx, nz] = turn(i, k), [rx, rz] = turn(k, -i), out = (k ? lot.d : lot.w) / 2;
  return { len, nx, nz, rx, rz, ax: lot.x + nx * out - rx * len / 2, az: lot.z + nz * out - rz * len / 2 };
}
/** true when a point lies on the lot */
export function onLot(lot, x, z, grow = 0) { const dx = x - lot.x, dz = z - lot.z, c = Math.cos(lot.yaw), s = Math.sin(lot.yaw); return Math.abs(dx * c - dz * s) < lot.w / 2 + grow && Math.abs(dx * s + dz * c) < lot.d / 2 + grow; }

// ---- the three beauty shops that hand out samples: lot, wall, how far along it. Real shops of the street keep about these hours (추정)
export const BEAUTY = [{ lot: 0, side: 'w', at: .3, name: '달빛피부연구소', gift: 'mask' }, { lot: 4, side: 'e', at: .5, name: '온결화장품', gift: 'cream' }, { lot: 14, side: 'e', at: .5, name: '꽃물립', gift: 'lip' }];
export const openNow = h => h >= 10.5 && h < 22.5;
export const LIPS = [['살구', '봄날 과일 가게 앞을 지나는 기분이에요.'], ['말린 장미', '차분한데 자꾸 거울을 보게 돼요.'], ['체리', '골목 간판보다 입술이 먼저 보여요.'], ['팥죽', '이름은 웃긴데 색은 정말 고와요.'], ['복숭아', '볼까지 발그레해 보여요.'], ['오미자', '새콤한 빨강이에요. 기운이 나요.'], ['군고구마', '겨울 코트에 딱 맞는 색이에요.']];
export const lipOf = day => LIPS[((day % 7) + 7) % 7];
/** what the sample feels like: by the air of the day. weather: clear, rain, snow ... */
export function feel(gift, { month, weather = 'clear', hour = 12, day = 0 }) {
  if (gift === 'lip') return lipOf(day)[1];
  const cold = month >= 11 || month <= 3, hot = month >= 6 && month <= 8, wet = /rain|storm/.test(weather);
  if (gift === 'mask') return weather === 'snow' ? '눈 오는 날엔 손난로도 같이 줘요. 오늘 운이 좋네요!' : wet ? '비에 안 젖게 비닐에 한 번 더 싸 주셨어요.' : hot ? '얼음 통에서 꺼낸 마스크예요. 이마에 대니 살 것 같아요.' : hour >= 21 ? '오늘 마지막 남은 거라며 두 장을 쥐여 주셨어요.' : '오늘 밤에 붙이고 자면 된대요.';
  return cold ? '찬 바람에 튼 손등이 금세 촉촉해졌어요.' : hot ? '끈적이지 않고 시원하게 스며들어요.' : wet ? '비 냄새 사이로 풀꽃 향이 나요.' : '바르자마자 은은한 쑥 향이 퍼져요.';
}
/** sheets in a pack of ten: shops add more before they close */
export const sheets = hour => hour >= 21.5 ? 15 : hour >= 20 ? 12 : 10;
