// Covered market streets of Seoul that stand on a mapped street but had no arcade there: Mangwon with World Cup market, Tongin, Yeongcheon, Gyeongdong
//   with its neighbours in Cheongnyangni, Gwanak Sinsa, Jungang (Sindang), Majang, Jungbu and Yeongdeungpo markets. One market's rows begin with its name.
//   line: the middle of the street in game metres [x, z], from the game's own road data (OSM via Overture, ODbL). Which streets are
//   covered, and from where to where, was read off satellite pictures by eye (nothing of them is stored).
//   Tongin, east part: the middle between the house fronts, where public/visit/seochon.js has its counters (the mapped street touches the southern houses).
//   w and eave: width of the roof and height of its lower edge over the ground in metres, judged by eye (추정).
//   was: the line of the map, where the roof does not follow it (scripts/pave-market-lanes.mjs moves the street under the roof). look: a row of LOOKS below.
//   sky: a market street paved for walkers without a roof (Yongmun, Inheon).
//   whole: the floor of the market runs on over the streets that cross it.
//   skirt: metres of lower awning sheets on both sides, up to the houses. alley: a lane the map does not have, seen on satellite pictures; the script adds its floor.
//   open: metres along the line where side streets come in. No car parks under these roofs (추정: closed to cars but for deliveries before
//   opening; the traffic graph does not have these streets). The shops along them: ../markets/rows.js. A market that draws its own roof says so with ownRoof() of ../markets/floor.js.
//   Used by market-arcade-look.js (the roofs), traffic-ext/parked-spots.js and scripts/bake-real-shops.mjs (the ground floors along them are shops wall to wall).
// How the roofs differ, read by eye from Kakao Map road view inside the markets (Majang 2026-07, Gyeongdong 2025-11, Jungang 2013-03, before its roof is
//   rebuilt, Tongin 2013-11). Yeongcheon after a photo of the city magazine under its roof (2025-04). arch: a barrel vault instead of a folded one. side, crown and steel: colours, linear. slats: a screen of slats between the posts
//   over the shop signs, one colour each from the top. The other markets have no road view under their roof and keep the plain milky sheets (추정).
import { COVERED, OPEN } from '../markets/yongmun-line.js';
import { LINE as INHEON } from '../markets/inheon-line.js';
const GREY = [.2, .22, .23], CLEAR = [.74, .78, .8], RAINBOW = [[.62, .4, .02], [.45, .03, .03], [.03, .2, .07], [.02, .08, .38], GREY];
export const LOOKS = {
  red: { arch: 1, side: [.62, .012, .03], crown: CLEAR, steel: [.02, .075, .17] },
  orange: { side: [.5, .62, .68], crown: CLEAR, steel: [.5, .07, .025], slats: RAINBOW },
  slats: { arch: 1, side: [.66, .61, .5], crown: CLEAR, steel: GREY, slats: [GREY, GREY, GREY, GREY, GREY] },
  cream: { arch: 1, side: [.66, .61, .5], crown: CLEAR, steel: [.12, .13, .14] },
  white: { arch: 1, side: [.68, .71, .72], crown: CLEAR, steel: [.55, .56, .55], slats: RAINBOW },
  // wing: the lower sheets on both sides, where they are not of the usual blue glass
  rust: { side: [.52, .48, .4], wing: [.52, .48, .4], crown: CLEAR, steel: [.26, .022, .03] },
  arch: { arch: 1 },
  ribs: { arch: 1, side: [.3, .32, .33], crown: CLEAR, steel: [.2, .21, .22] },
  film: { arch: 1, side: [.74, .75, .73], crown: [.8, .82, .82], steel: [.5, .51, .5] },
  glass: { arch: 1, side: [.70, .74, .70], crown: [.80, .83, .78], steel: [.07, .19, .2], slats: [GREY] },
  mint: { arch: 1, side: [.60, .74, .62], crown: [.80, .84, .76], steel: [.10, .42, .27], slats: [GREY, GREY, GREY] },
  // Gwanak Sinsa: read by eye from road view at its three crossings, 2026-08: dark steel, milky sheets, grey louvres over the boards
  louvre: { arch: 1, side: [.66, .69, .7], crown: CLEAR, steel: [.055, .07, .085], slats: [GREY, GREY, GREY, GREY] },
  // Sinchang market in Beon-dong and Changdong alley market, road view under the roof 2026-06 and 2025-06
  flag: { side: [.66, .61, .5], wing: [.66, .61, .5], crown: CLEAR, steel: [.6, .58, .52] },
  rose: { arch: 1, side: [.68, .71, .72], crown: CLEAR, steel: [.56, .36, .36] },
  amber: { arch: 1, side: [.80, .66, .36], crown: [.86, .40, .07], steel: [.3, .32, .32] },
};
export const LANES = [
  { id: 'mangwon', w: 8.4, eave: 6, open: [37, 57, 77, 101, 134, 154, 178, 216.4], line: [[-6374, 1006.5], [-6364.8, 1041.3], [-6359.4, 1061.6], [-6348.3, 1104], [-6334.7, 1155.7], [-6329, 1178.2], [-6319.4, 1216.1], [-6311.4, 1247.4]] },
  { id: 'tongin', look: 'arch', w: 5.6, eave: 5.2, was: [[-630, -1587], [-682.3, -1575.8], [-703.4, -1573.4], [-757.2, -1565.9], [-772.1, -1574.7], [-794.4, -1575.7], [-817.6, -1576.8]], line: [[-630, -1588.28], [-651.4, -1584.6], [-668.4, -1581.3], [-690.75, -1578.1], [-715, -1575.25], [-734.75, -1572.9], [-750.4, -1570.25], [-756.5, -1570.6], [-763, -1573.9], [-772.5, -1579.4], [-779, -1580.7], [-800, -1581.3], [-821, -1581.7]] },
  { id: 'yeongcheon', look: 'amber', whole: 1, w: 9.6, eave: 4.8, open: [], was: [[-1539.8, -509.2], [-1535.2, -504.4], [-1514.9, -486], [-1505, -477], [-1478.1, -452.5], [-1439.4, -417.3], [-1410.2, -389.9], [-1402.9, -385], [-1380.6, -361], [-1367.1, -353.9]], line: [[-1540, -520.5], [-1520.2, -500.8], [-1500.4, -480.2], [-1480.2, -460.3], [-1458.3, -439.3], [-1440.6, -421.9], [-1420.8, -402.8], [-1401.7, -384.2], [-1381.1, -368], [-1362.6, -353.3]] },
  { id: 'mangwon-worldcup', w: 7, eave: 5.8, open: [0, 21, 42, 61, 100, 135], line: [[-6432.1, 848], [-6421.5, 866.2], [-6411.9, 883.2], [-6402.7, 899.8], [-6401.4, 902.5], [-6391.1, 938.6], [-6382.6, 972.8], [-6378.9, 987]] },
  { id: 'gyeongdong-n', look: 'orange', w: 5.6, eave: 5, open: [29], line: [[5394.2, -1664], [5393.2, -1634.6], [5392.9, -1627.7], [5392.5, -1620.8], [5392.6, -1613.9], [5392.9, -1607], [5392.6, -1600.1], [5391.1, -1593.3], [5390.9, -1590]] },
  { id: 'gyeongdong-ns', w: 7, eave: 5.6, open: [], line: [[5390.6, -1582.8], [5385.3, -1481.7]] },
  { id: 'gyeongdong-ew', look: 'slats', whole: 1, w: 7, eave: 5.6, open: [38], line: [[5353, -1586.4], [5372.3, -1586], [5390.8, -1586.4], [5516, -1589.5]] },
  { id: 'gyeongdong-e2', look: 'slats', w: 7, eave: 5.6, open: [], line: [[5535, -1590.5], [5626, -1596.3]] },
  { id: 'gyeongdong-sq', look: 'white', w: 7, eave: 5.6, open: [37, 78, 129, 153], line: [[5348.9, -1479.6], [5385.1, -1478], [5396.1, -1480.5], [5424, -1493.6], [5470.1, -1511.8], [5493.6, -1519.8], [5516, -1527.3]] },
  { id: 'gyeongdong-s', look: 'orange', w: 8, eave: 6, open: [122], line: [[5344, -1368.6], [5374, -1375.1], [5454, -1406.7], [5459.1, -1406.1], [5464.1, -1405.4], [5555.2, -1442.4]] },
  { id: 'gyeongdong-wide', look: 'cream', w: 8, eave: 6, open: [92], line: [[5570.2, -1448.4], [5583.5, -1453.7], [5657.3, -1479.5]] },
  { id: 'gyeongdong-m1', w: 5.6, eave: 5, open: [], line: [[5552.7, -1467.2], [5643.8, -1503.4]] },
  { id: 'gyeongdong-m2', w: 5.6, eave: 5, open: [], line: [[5547.3, -1488.2], [5637.1, -1522.7]] },
  { id: 'gwanaksinsa', look: 'louvre', whole: 1, w: 6, eave: 6, open: [50, 87], line: [[-5408.5, 8842.4], [-5397.2, 8891], [-5385.7, 8940.7]] },
  { id: 'jungang', look: 'rust', whole: 1, w: 10.5, eave: 7, skirt: 2.6, open: [25, 52, 79, 106, 133, 158, 184, 193, 230], was: [[3674.6, -197], [3674.4, -172.3], [3674.2, -145], [3673.9, -118.3], [3673.9, -110.2], [3674, -92.2], [3674.2, -63.7], [3674.4, -39.2], [3674.6, -13.2], [3674.6, -4], [3674.6, -1.4], [3674.8, 33], [3674.9, 37.4], [3675.1, 75], [3675.6, 79]], line: [[3675.2, -197], [3676.3, -60], [3677.5, 0], [3679.3, 79]] },
  { id: 'majang-w', look: 'red', w: 7, eave: 5.8, line: [[5278.1, -398.3], [5326.8, -387.5], [5440.1, -362.7], [5448.8, -360]] },
  { id: 'majang-e', look: 'red', w: 7, eave: 5.8, line: [[5464.6, -354.9], [5507.1, -331], [5530.3, -317.9], [5560.4, -300.8]] },
  { id: 'majang-ns', look: 'red', w: 7, eave: 5.8, line: [[5655.1, -459.9], [5653.5, -456.7], [5604.8, -371.2], [5563.5, -299], [5533.6, -246.4], [5519.8, -222.1]] },
  { id: 'jungbu', look: 'ribs', w: 9, eave: 7, open: [48, 95, 140, 185], was: [[1967, -15.9], [1966, -13.3], [1966.3, -6.6], [1969.6, 0], [1966.9, 7.9], [1970.6, 15.5], [1970.6, 23.2], [1971, 31], [1971.3, 38.7], [1971.7, 46.5], [1972, 54.2], [1972.4, 62], [1972.7, 69.7], [1973.1, 77.5], [1973.4, 85.2], [1973.8, 93], [1974.1, 100.7], [1974.5, 108.4], [1974.8, 116.2], [1975.1, 123.9], [1975.5, 131.7], [1975.8, 139.4], [1976.2, 147.2], [1976.5, 154.9], [1976.9, 162.7], [1977.2, 170.4], [1977.6, 178.2], [1977.9, 185.9], [1978.3, 193.7], [1978.6, 201.4], [1978.9, 208]], line: [[1965.7, -15.9], [1968.6, 35], [1972.6, 100], [1976.7, 170], [1979, 208]] },
  { id: 'jungbu-w1', w: 5.6, eave: 5.6, line: [[1941.4, 35.3], [1963.8, 31.9]] },
  { id: 'jungbu-w2', w: 5.6, eave: 5.6, line: [[1931, 78.4], [1966.7, 78.6]] },
  { id: 'jungbu-side', look: 'film', w: 6.2, eave: 5.6, open: [66], line: [[1912, 174.3], [1976.5, 168.5], [2037, 163.7]] },
  { id: 'jungbu-curve', look: 'ribs', w: 6, eave: 5.8, open: [50, 54, 74], line: [[1947.4, -14.2], [1939.8, 27.3], [1938.2, 35.8], [1937.1, 38.6], [1932.2, 58.6], [1928.5, 73.1]] },
  { id: 'yeongdeungpo', w: 10, eave: 7, open: [0, 23, 118], was: [[-6149.5, 5060.6], [-6153.9, 5083.2], [-6159.7, 5106], [-6164.6, 5128.4], [-6174.9, 5175], [-6175.9, 5182.5], [-6175.2, 5190.4], [-6176.9, 5197.7], [-6181.4, 5204.4], [-6180.1, 5212.4]], line: [[-6146.3, 5061], [-6153, 5100], [-6160, 5140], [-6165.6, 5170], [-6172.7, 5197.7], [-6176.6, 5214.5]] },
  { id: 'yeongdeungpo-x', w: 8, eave: 7, line: [[-6243, 5156.8], [-6207.5, 5166.4], [-6174, 5175.2]] },
  { id: 'yeongdeungpo-xe', w: 8, eave: 7, line: [[-6159, 5179.3], [-6134, 5186.1]] },
  { id: 'yeongdeungpo-w', look: 'cream', w: 8, eave: 5.6, open: [46, 112], line: [[-6350.4, 5122.9], [-6329.4, 5134], [-6307.7, 5139.6], [-6243.8, 5156.6]] },
  { id: 'yeongdeungpo-d', w: 5.6, eave: 5, line: [[-6219.6, 5111.8], [-6208.5, 5161.9]] },
  { id: 'yeongdeungpo-g1', look: 'cream', w: 5, eave: 5, line: [[-6245.5, 5162], [-6256.3, 5199]] },
  { id: 'yeongdeungpo-g2', alley: 1, look: 'cream', w: 5, eave: 5, line: [[-6333, 5143], [-6342.2, 5175]] },
  // Dongwon traditional market (동원전통종합시장) at Myeonmok station: an aerial picture, road view at its four mouths (June and July 2026) and under the east part (April 2013). Own roof: ../markets/dongwon-roof.js
  { id: 'dongwon', look: 'glass', w: 6.4, eave: 6.6, open: [0, 104, 177, 229, 245], was: [[9911.4, -2568.2], [10014.3, -2597.5], [10086.5, -2618], [10136.6, -2632.2], [10197.2, -2649.3]], hold: [[9911.4, -2568.2], [10197.2, -2649.3]], line: [[9915, -2570.7], [9960, -2583.3], [9985, -2590.7], [10013, -2597.6], [10050, -2608.4], [10085, -2619.4], [10115, -2627.9], [10136, -2634], [10165, -2641.9], [10183.2, -2646.3]] },
  { id: 'dongwon-s', look: 'glass', w: 6.4, eave: 6.6, was: [[10014.3, -2597.5], [10032.8, -2529.1]], hold: [[10032.8, -2529.1]], line: [[10014.9, -2595], [10026.9, -2541]] },
  { id: 'nammun', look: 'white', w: 7, eave: 5.6, open: [57, 113, 164, 215], line: [[-6804, 10150.4], [-6806.1, 10177.1], [-6808.5, 10207], [-6812.9, 10262.8], [-6817, 10313.9], [-6821.1, 10364.9], [-6824.4, 10406.5]] }, // 별빛남문시장, Doksan-dong
  { id: 'yongmun', look: 'mint', w: 6, eave: 4.9, open: [18], was: [[-1646.9, 3275.6], [-1638.7, 3285], [-1635.2, 3292.2], [-1629.8, 3297.8], [-1623.4, 3302.5], [-1572.5, 3360.7], [-1561.2, 3366.4]], line: COVERED },
  { id: 'yongmun-side', look: 'mint', w: 4.4, eave: 4.6, line: [[-1636.6, 3283.6], [-1623.6, 3277.4]] },
  { id: 'yongmun-open', sky: 1, whole: 1, w: 8.4, eave: 5, line: OPEN },
  { id: 'inheon', sky: 1, w: 7, eave: 5, was: [[-1092.3, 10104], [-1092.2, 10114.1], [-1091.9, 10122.7], [-1090.3, 10169.7], [-1088.2, 10258]], line: INHEON },
  { id: 'sinchang', look: 'flag', w: 6, eave: 5.4, line: [[5127.0, -8193.4], [5147.3, -8178.8], [5167, -8164.6], [5188.2, -8149.3], [5208.4, -8133.9], [5229.1, -8118.1], [5271.4, -8085.7], [5302.3, -8062.6], [5318.3, -8050.6]] },
  { id: 'changdong', look: 'rose', w: 6, eave: 5.2, line: [[5341.9, -8033.6], [5349.1, -8028.2], [5362.5, -8018.2], [5374.2, -8009.5], [5388, -7999.2], [5407.3, -7985.6], [5429.6, -7969.9], [5450.2, -7955.3]] },
  { id: 'changdong-ns', look: 'rose', w: 6, eave: 5.2, line: [[5457.4, -7965.4], [5450.2, -7955.3], [5436.1, -7935.7], [5431.6, -7929.1]] },
];
// Raised roofs over the crossings of those streets: [x, z, radius, 1 = blue sheets, top of the dome in metres where it is higher than the shared roof (wires below it are left out, street-poles.js)]. Seen on satellite pictures, heights estimated.
export const CROSSINGS = [
  [-6348.3, 1104, 7, 0, 11.8], [-6329, 1178.2, 7, 0, 11.8], [-6401.4, 902.5, 6.5, 0, 11.8], [-6391.1, 938.6, 8, 0, 11.8], // domes of markets/mangwon-roof.js
  [5390.8, -1586.4, 7.5], [5385.1, -1478, 7.5],
  [5326.8, -387.5, 8, 1], [5443, -361.8, 6, 1], [5604.8, -371.2, 6, 1], [5563.5, -299, 8, 1],
  [1968.3, 30.5, 7], [1971.3, 78, 7], [1973.9, 122, 7], [1976.6, 168.5, 7],
  [-6243.4, 5156.7, 7],
  [-5408.5, 8842.4, 6], [-5397.2, 8891, 6], [-5385.7, 8940.7, 6],
  [5188.2, -8149.3, 6.5], [5229.1, -8118.1, 6.5], [5271.4, -8085.7, 6.5], [5407.3, -7985.6, 6.5],
];
// The two covered alleys of Gwangjang market. Their roof and stalls belong to the street model (gwangjang-street.glb), and no road is stored
//   there, so scripts/bake-real-shops.mjs names every wall along them that opens as a shop. Lines: Overture, as ARCADES in src/districts.js. That the shops stand wall to wall is an estimate (추정).
export const ALLEYS = [
  { id: 'gwangjang', w: 8, line: [[1755.9, -358.4], [1765.5, -360.6], [1786.7, -363.7], [1803.7, -366.1], [1837.5, -371.5], [1854.8, -374.1], [1868.2, -374.8], [1881.5, -375.3], [1930.3, -376.7], [1941.9, -377.2], [1965.7, -378.6], [1986, -380.2], [2017, -385.2], [2033.1, -387.9], [2049.9, -390.7]] },
  { id: 'gwangjang-east', w: 8, line: [[2076.9, -355.6], [2067.7, -367.6], [2058, -380.1], [2049.9, -390.7], [2038.4, -404.5], [2027, -418.2], [2012.7, -435.3], [1982, -472], [1976.2, -480.6]] },
];
// Distance from a point to the middle of a lane, Infinity beyond its two ends.
export function laneDistance(x, z, line) {
  let best = Infinity;
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1], dx = line[i][0] - ax, dz = line[i][1] - az, t = ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz);
    if (i === 1 && t < 0 || i === line.length - 1 && t > 1) continue;
    const c = Math.max(0, Math.min(1, t));
    best = Math.min(best, Math.hypot(ax + dx * c - x, az + dz * c - z));
  }
  return best;
}
// Is this point under the roof of a covered alley? Asked for every shop of the country, hence the box (metres of the game) first.
export const underRoof = (x, z) => x > 1750 && x < 2085 && z > -490 && z < -345 && ALLEYS.some(({ w, line }) => laneDistance(x, z, line) < w / 2);
// The lane cut into straight pieces of about `step` metres: [x, z] of every joint.
export function joints(line, step = 8) {
  const at = [0];
  for (let i = 1; i < line.length; i++) at.push(at[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const n = Math.max(1, Math.round(at.at(-1) / step)), out = [];
  for (let k = 0, i = 1; k <= n; k++) {
    const s = at.at(-1) * k / n;
    while (i < line.length - 1 && at[i] < s) i++;
    const t = (s - at[i - 1]) / (at[i] - at[i - 1]);
    out.push([line[i - 1][0] + (line[i][0] - line[i - 1][0]) * t, line[i - 1][1] + (line[i][1] - line[i - 1][1]) * t]);
  }
  return out;
}
