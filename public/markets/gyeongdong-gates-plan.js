// Where the canopies, entrances and hanging signs of Gyeongdong Market stand. Walls are the map's own (x, z of the left and right end seen from the street).
//   Read from road views: Gosanja-ro and entrances 4 and 5 in June 2026, Gyeongdongsijang-ro in July 2026, the lanes in November 2025.
//   The names over the shops, how wide each front is and what it sells follow the signs read one by one (gyeongdong-signs.js, gyeongdongmore-signs.js); where no sign could be read the board stays bare.
import { LANES } from '../props-ext/market-lanes.js';
import { GYEONGDONG_EW } from './gyeongdong-signs.js';
import { LANE_SIGNS, KERB, KERB_SIGNS } from './gyeongdongmore-signs.js';
import { read, sign, hanging } from './gyeongdong-boards.js';
import { wood, strip, octagon, cloth } from './kit/real-signs.js';
const { sin, cos, atan2, hypot, floor, max, min, abs, round, PI } = Math;
/** both sides of 경동시장로: blue canopies */
export const ROAD = [
  [5566.5,-1394.5,5557.5,-1420.3],
  [5557.6,-1420.5,5552.4,-1433.7],
  [5546.6,-1445.9,5535.7,-1472.9],
  [5529.8,-1486.1,5526.7,-1494.1],
  [5526.3,-1496.5,5523.7,-1504.4],
  [5522.9,-1506,5520.1,-1514.7],
  [5516.4,-1530.3,5515.4,-1535.3],
  [5516,-1535.5,5515.6,-1544.9],
  [5513.9,-1545,5514.1,-1555.3],
  [5515.6,-1555.5,5515.9,-1565.6],
  [5513,-1565.8,5512.6,-1574.7],
  [5512.1,-1575.6,5512,-1581.4],
  [5508,-1606.3,5507.8,-1610.9],
  [5511.7,-1616.1,5511.5,-1624.2],
  [5511.2,-1624.8,5511,-1632.6],
  [5508.3,-1644.2,5508.2,-1655.8],
  [5508.5,-1656.6,5507.4,-1666.4],
  [5507.3,-1669.9,5507.1,-1677.3],
  [5506.5,-1679.2,5506.3,-1686.4],
  [5506.8,-1688.4,5506.6,-1701.8],
  [5506.3,-1703.7,5505.8,-1715.1],
  [5505.7,-1715.3,5505.4,-1726.9],
  [5505.5,-1728.5,5504.9,-1740],
  [5504.8,-1740.4,5504.5,-1751],
  [5505.5,-1752.9,5504.6,-1770.2],
  [5587.9,-1408.8,5589.9,-1403.4],
  [5583.9,-1419.4,5588,-1409.1],
  [5579.5,-1432.4,5583.8,-1419.5],
  [5575.4,-1443.1,5579.2,-1432.9],
  [5564.6,-1467.6,5568.3,-1456.9],
  [5557.9,-1485,5562.1,-1475.2],
  [5550.3,-1504.5,5552.6,-1497.3],
  [5547.6,-1512,5550.1,-1504.7],
  [5534.5,-1544.5,5535,-1539.1],
  [5533.7,-1552,5533.7,-1545],
  [5533.8,-1562.7,5533.8,-1552.5],
  [5535,-1577.4,5535.7,-1572.4],
  [5535.3,-1583.3,5535.9,-1578.5],
  [5532,-1601.1,5532,-1594.9],
  [5531.1,-1613.7,5531.1,-1605.4],
  [5530.2,-1626.3,5530.3,-1614.5],
  [5532,-1651,5532.5,-1645.5],
  [5534,-1659.3,5534.2,-1651.5],
  [5529.6,-1668.8,5529.3,-1660],
  [5530.1,-1679.5,5530.6,-1670.4],
  [5527.6,-1707.7,5527.7,-1696.3],
  [5531.5,-1721.2,5531.6,-1710.8],
  [5531.1,-1727.5,5531.2,-1721.4],
  [5527.3,-1745.5,5527.5,-1740.1],
  [5526.7,-1750.6,5526.8,-1746],
  [5530,-1762,5530.2,-1752.1],
  [5528.9,-1773.1,5529.5,-1762.2]
];
/** the east side of 고산자로: white canopies */
export const GOSANJA = [
  [5348.9,-1476,5344.1,-1375.3],
  [5351.2,-1527.6,5349.2,-1485.1],
  [5353.7,-1579.2,5351.1,-1527.8]
];
/** the shops of the covered lanes: lane, side of its line, then for every shop [metres along the line, width, metres from the line to its front] in one list */
export const SHOPS = [
  ['n', 1, [1.8, 3.4, 2.5, 5.2, 3.4, 2.5, 11, 3.72, 2.5, 14.7, 3.72, 2.5, 18.4, 3.72, 2.5, 22.1, 3.72, 3, 25.8, 3.72, 3, 29.6, 3.72, 3, 33.3, 3.72, 3, 37, 3.72, 3, 40.7, 3.72, 3, 44.4, 3.72, 3, 48.2, 3.72, 3, 51.9, 3.72, 2, 55.6, 3.72, 2, 59.3, 3.72, 2, 63, 3.72, 1.9]],
  ['n', -1, [1.9, 3.54, 3, 5.4, 3.54, 3, 9, 3.54, 2.9, 12.5, 3.54, 2.9, 16, 3.54, 3, 19.6, 3.54, 3, 23.1, 3.54, 3, 33.9, 3.57, 3, 37.5, 3.57, 2.5, 41, 3.57, 2.7, 44.6, 3.57, 3, 48.2, 3.57, 3, 51.8, 3.57, 1.9, 55.3, 3.57, 1.7, 58.9, 3.57, 1.7, 62.5, 3.57, 1.8, 66, 3.57, 1.9, 69.6, 3.57, 2.5]],
  ['ns', 1, [2.9, 3.66, 3.3, 6.6, 3.66, 3.3, 10.2, 3.66, 3.3, 13.9, 3.66, 3.3, 17.6, 3.66, 3.3, 21.2, 3.66, 3.3, 24.9, 3.66, 3.3, 28.5, 3.66, 3.3, 32.2, 3.66, 3.3, 35.9, 3.66, 3.3, 39.5, 3.66, 3.3, 43.2, 3.66, 3.3, 46.8, 3.66, 3.3, 50.5, 3.66, 3.3, 54.2, 3.66, 3.3, 57.8, 3.66, 3.3, 61.5, 3.66, 3.3, 65.1, 3.66, 3.3, 68.8, 3.66, 3.3, 72.5, 3.66, 3.3, 76.1, 3.66, 3.3, 79.8, 3.66, 3.3, 83.4, 3.66, 3.3, 87.1, 3.66, 3.3, 90.8, 3.66, 3.3, 94.4, 3.66, 3.3, 98.1, 3.66, 3.3]],
  ['ns', -1, [1.8, 3.33, 3.3, 5.1, 3.32, 3.3, 8.4, 3.33, 3.3, 11.7, 3.32, 3.3, 20, 3.8, 3.3, 41.5, 3.75, 3.3, 45.2, 3.75, 3.3, 49, 3.75, 3.3, 52.7, 3.75, 3.3, 56.5, 3.75, 3.3, 60.2, 3.75, 3.3, 64, 3.75, 3.3, 67.8, 3.75, 3.3, 71.5, 3.75, 3.3, 75.3, 3.75, 3.3, 79, 3.75, 3.3, 82.8, 3.75, 3.3, 86.5, 3.75, 3.3, 90.3, 3.75, 3.3, 94, 3.75, 3.3]],
  ['ew', 1, [3, 3.85, 2.6, 6.9, 3.85, 2.7, 10.7, 3.85, 2.8, 14.6, 3.85, 2.9, 18.4, 3.85, 2.9, 22.3, 3.85, 2.9, 26.1, 3.85, 3.1, 30, 3.85, 3.1, 44.1, 4.06, 2.6, 48.2, 4.06, 2.6, 52.3, 4.06, 2.6, 56.3, 4.06, 3.1, 60.4, 4.06, 3.1, 67.3, 3.47, 2.7, 70.8, 3.47, 2.7, 74.3, 3.47, 2.7, 77.7, 3.47, 3, 81.2, 3.47, 2.9, 84.7, 3.47, 2.9, 92.1, 3.96, 3.1, 96, 3.96, 2.9, 100, 3.96, 2.6, 104, 3.96, 2.5, 107.9, 3.96, 2.5, 115.3, 3.47, 2.5, 118.8, 3.47, 2.5, 122.3, 3.47, 2.5, 125.7, 3.47, 2.5, 129.2, 3.47, 2.5, 132.7, 3.47, 2.5, 139.3, 3.47, 2.5, 142.8, 3.47, 2.5, 146.3, 3.47, 2.5, 149.7, 3.47, 2.5, 153.2, 3.47, 2.5, 156.7, 3.47, 2.5]],
  ['ew', -1, [3.9, 3.66, 3.1, 7.6, 3.66, 3.1, 11.3, 3.66, 3.1, 14.9, 3.66, 3.1, 18.6, 3.66, 3.1, 22.2, 3.66, 3.1, 25.9, 3.66, 3.1, 29.6, 3.66, 3.1, 45.4, 3.66, 3.1, 49.1, 3.66, 3.1, 52.7, 3.66, 3.1, 56.4, 3.66, 3.1, 60.1, 3.66, 3.1, 63.7, 3.66, 3.1, 67.4, 3.66, 3.1, 71, 3.66, 3.1, 74.7, 3.66, 3.1, 78.3, 3.66, 3.1, 82, 3.66, 3.1, 85.6, 3.66, 3.1, 89.3, 3.66, 3.1, 93, 3.66, 3.1, 96.6, 3.66, 3.1, 100.3, 3.66, 3.1, 103.9, 3.66, 3.1, 107.6, 3.66, 3.1, 114, 3.8, 3.1, 120, 4.8, 3.1, 128.3, 4.3, 3.1, 134.5, 4.8, 3.1, 143.3, 5.3, 3.1]],
  ['e2', 1, [2.5, 3.82, 2.4, 6.3, 3.83, 2.5, 10.2, 3.83, 2.7, 14, 3.82, 2.9, 19.7, 4.27, 3.2, 24, 4.27, 3.2, 28.3, 4.27, 3.2, 33.9, 3.64, 2.5, 37.6, 3.64, 2.6, 41.2, 3.64, 2.6, 44.8, 3.64, 2.8, 48.5, 3.64, 3, 52.1, 3.64, 2.6, 55.8, 3.64, 2.5, 59.4, 3.64, 2.5, 63, 3.64, 2.5, 66.7, 3.64, 2.5, 70.3, 3.64, 2.5, 73.9, 3.64, 2.5, 77.6, 3.64, 2.5, 82.7, 3.27, 3.2, 86, 3.27, 3.2, 89.3, 3.27, 3.2]],
  ['e2', -1, [2.5, 4.8, 3.2, 13.4, 3.52, 3.2, 16.9, 3.52, 2.6, 20.4, 3.52, 2.6, 23.9, 3.52, 2.5, 27.5, 3.52, 2.5, 31, 3.52, 2.5, 34.5, 3.52, 2.6, 38, 3.52, 2.6, 41.5, 3.52, 2.6, 45.1, 3.52, 3.2, 48.6, 3.52, 3.2, 52.1, 3.52, 3.2, 55.6, 3.52, 3.2, 60.8, 3.43, 3.2, 64.3, 3.43, 3.2, 67.7, 3.43, 2.5, 73.2, 3.27, 3.2, 76.5, 3.27, 3.2, 79.8, 3.27, 3.2, 85, 3.9, 3.2, 89, 3.9, 3.2]],
  ['sq', 1, [1.8, 3.48, 3.2, 5.3, 3.48, 3.3, 8.8, 3.48, 3.3, 12.3, 3.48, 3.3, 15.8, 3.48, 3.3, 19.2, 3.48, 3.3, 22.7, 3.48, 3.4, 26.2, 3.48, 3.4, 29.7, 3.48, 3.4, 85.1, 4.06, 3.4, 89.2, 4.06, 3.4, 93.3, 4.06, 3.4, 97.3, 4.06, 3.4, 101.4, 4.06, 3.4, 108.4, 3.65, 3.4, 112.1, 3.65, 3.4, 132.7, 3.15, 3.4, 135.8, 3.15, 3.4, 141.1, 3.93, 2.6, 145, 3.93, 2.6, 148.9, 3.93, 2.5, 156.8, 3.4, 2.6, 160.2, 3.4, 2.5, 166.9, 4.65, 3.4, 171.6, 4.65, 3.4]],
  ['sq', -1, [2, 3.72, 3.4, 5.7, 3.72, 3.4, 9.4, 3.72, 3.4, 13.1, 3.72, 3.4, 16.9, 3.73, 3.4, 20.6, 3.72, 3.4, 24.3, 3.72, 3.4, 28, 3.73, 3.4, 49.2, 4.27, 3.4, 53.5, 4.27, 3.4, 57.8, 4.27, 3.4, 71, 3.9, 3.4, 75, 3.9, 3.4, 81.5, 3.72, 3.4, 85.2, 3.72, 3.4, 88.9, 3.72, 3.4, 92.6, 3.72, 3.4, 96.3, 3.72, 3.4, 100, 3.72, 3.4, 107.6, 3.96, 3.4, 111.5, 3.96, 3.4, 115.5, 3.96, 2.6, 119.5, 3.96, 2.6, 123.4, 3.96, 2.7, 129.9, 3.6, 2.6, 133.5, 3.6, 2.6, 137.1, 3.6, 2.7, 156, 3.72, 3.4, 159.7, 3.72, 3.4, 163.4, 3.72, 2.6, 167.1, 3.72, 2.6, 170.8, 3.72, 2.5, 174.5, 3.72, 2.4]],
  ['s', 1, [71.3, 3.3, 2.6, 79.9, 3.69, 2.9, 83.6, 3.69, 3, 87.3, 3.69, 3.2, 91, 3.69, 3.3, 94.7, 3.69, 3.3, 98.4, 3.69, 3.5, 102.1, 3.69, 3.6, 107.4, 3.7, 3.7, 111.2, 3.7, 3.7, 114.8, 3.7, 3.7, 118.6, 3.7, 3.5, 129.4, 3.52, 3.3, 132.9, 3.52, 3.3, 136.4, 3.52, 3.4, 139.9, 3.52, 3.5, 143.5, 3.52, 3.5, 147, 3.52, 3.6, 150.5, 3.52, 3.7, 154, 3.52, 3.7, 157.5, 3.52, 3.7, 161.1, 3.52, 3.3, 164.6, 3.52, 3.2, 168.1, 3.52, 3.2, 171.6, 3.52, 3.1, 176.9, 3.61, 3, 180.5, 3.61, 3.1, 184.1, 3.61, 3.1, 187.7, 3.61, 3.2, 191.3, 3.61, 3.3, 194.9, 3.61, 3.3, 198.6, 3.61, 3.4, 202.2, 3.61, 3.4, 205.8, 3.61, 3.5, 209.4, 3.61, 3.6, 213, 3.61, 3.6, 216.6, 3.61, 3.6]],
  ['s', -1, [21.5, 2.8, 3.7, 34.5, 3.85, 3.7, 38.4, 3.85, 3, 42.2, 3.85, 3, 46.1, 3.85, 3, 49.9, 3.85, 3.1, 53.8, 3.85, 3.7, 57.6, 3.85, 3.7, 61.5, 3.85, 3.7, 124.6, 3.96, 3.7, 128.5, 3.96, 3.7, 132.5, 3.96, 3.7, 136.5, 3.96, 3.7, 140.4, 3.96, 3.7, 147.5, 4.8, 3.7, 156.8, 4.3, 3.7, 162.4, 3.55, 3.5, 165.9, 3.55, 3.4, 169.5, 3.55, 3.4, 173, 3.55, 3.4, 176.6, 3.55, 3.3, 180.1, 3.55, 3.1, 195.4, 3.54, 3.5, 198.9, 3.54, 3.4, 202.5, 3.54, 3.4, 206, 3.54, 3.3, 209.5, 3.54, 3.2, 213.1, 3.54, 3.1, 216.6, 3.54, 3.1]],
  ['wide', 1, [4.9, 3.67, 2.6, 8.6, 3.67, 2.7, 12.3, 3.67, 2.8, 16, 3.67, 2.9, 19.6, 3.67, 2.9, 23.3, 3.67, 2.9, 27, 3.67, 2.8, 30.6, 3.67, 2.8, 34.3, 3.67, 2.8, 38, 3.67, 2.8, 41.7, 3.67, 2.8, 45.3, 3.67, 2.8, 49, 3.67, 2.7, 52.7, 3.67, 2.7, 56.4, 3.67, 2.8, 60, 3.67, 2.8, 63.7, 3.67, 2.8, 67.4, 3.67, 2.8, 71, 3.67, 2.8, 74.7, 3.67, 2.8, 78.4, 3.67, 2.8, 82.1, 3.67, 3.3]],
  ['wide', -1, [5.4, 3.63, 3.6, 9, 3.63, 3.6, 12.7, 3.63, 3.6, 16.3, 3.63, 3.6, 19.9, 3.63, 3.6, 23.6, 3.63, 3.6, 27.2, 3.63, 3.6, 30.8, 3.63, 3.6, 34.4, 3.63, 3.6, 38.1, 3.63, 3.6, 41.7, 3.63, 3.6, 45.3, 3.63, 3.6, 49, 3.63, 3.6, 52.6, 3.63, 3.6]],
  ['m1', 1, [12.9, 3.7, 3.3, 16.6, 3.7, 3.3, 20.3, 3.7, 3.3, 24, 3.7, 3.3, 27.7, 3.7, 3.3, 31.4, 3.7, 3.3, 35.1, 3.7, 3.3, 38.8, 3.7, 3.3, 42.5, 3.7, 3.3, 46.2, 3.7, 3.3, 49.9, 3.7, 3.3, 53.6, 3.7, 3.3, 57.3, 3.7, 3.3, 61, 3.7, 3.3, 64.7, 3.7, 3.3, 68.4, 3.7, 3.3, 72.1, 3.7, 3.3, 75.8, 3.7, 3.3, 79.5, 3.7, 3.3, 83.2, 3.7, 3.3, 86.9, 3.7, 3.3, 90.6, 3.7, 3.3]],
  ['m1', -1, [13.4, 3.7, 3.3, 17.1, 3.7, 3.3, 20.8, 3.7, 3.3, 24.5, 3.7, 3.3, 28.2, 3.7, 3.3, 31.9, 3.7, 3.3, 35.6, 3.7, 3.3, 39.3, 3.7, 3.3, 43, 3.7, 3.3, 46.7, 3.7, 3.3, 50.4, 3.7, 3.3, 54.1, 3.7, 3.3, 57.8, 3.7, 3.3, 61.5, 3.7, 3.3, 65.2, 3.7, 3.3, 68.9, 3.7, 3.3, 72.6, 3.7, 3.3, 76.3, 3.7, 3.3, 80, 3.7, 3.3, 83.7, 3.7, 3.3, 87.4, 3.7, 3.3, 91.1, 3.7, 3.3]],
  ['m2', 1, [10.9, 3.67, 2.8, 14.6, 3.67, 2.8, 18.3, 3.67, 2.7, 22, 3.67, 2.6, 25.6, 3.67, 2.5, 29.3, 3.67, 2.3, 33, 3.67, 2.2, 36.6, 3.67, 2.2, 40.3, 3.67, 2.3, 44, 3.67, 2.3, 47.7, 3.67, 2.3, 51.3, 3.67, 2.3, 55, 3.67, 2.2, 58.7, 3.67, 2.2, 62.4, 3.67, 2.2, 66, 3.67, 2.2, 69.7, 3.67, 2.1, 73.4, 3.67, 2.1, 77, 3.67, 2, 80.7, 3.67, 2, 84.4, 3.67, 2.1, 88.1, 3.67, 2.5]],
  ['m2', -1, [10.5, 3.72, 2.7, 14.2, 3.72, 2.2, 17.9, 3.72, 2, 21.6, 3.72, 2.4, 25.3, 3.72, 2.3, 29, 3.72, 2.1, 34.9, 3.55, 2.1, 38.4, 3.55, 2.1, 42, 3.55, 2.1, 45.5, 3.55, 2.1, 49.1, 3.55, 2.1, 52.6, 3.55, 2.1, 60, 3.85, 2.4, 63.9, 3.85, 2.4, 67.7, 3.85, 2.3, 71.6, 3.85, 2.2, 75.4, 3.85, 2.1, 79.3, 3.85, 2.1, 83.1, 3.85, 2.8, 87, 3.85, 2.8]],
];
/** entrances on 고산자로: number, middle, facing west */
export const GATES = [{ no: 5, x: 5351.4, z: -1587.6, yaw: -1.62 }, { no: 4, x: 5347.9, z: -1480.4, yaw: -1.62 }];
const lin = h => [h >> 16, h >> 8, h].map(v => { v = (v & 255) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
const GREEN = lin(0x3f6656), BEIGE = lin(0x8d8674), BLUE = lin(0x2a5f9c), RED = lin(0xa32430), TEAL = lin(0x1f9a86);
/** the goods of the pictures, in their order: name, won for one basket (추정) */
export const GOODS = [['사과', 5000], ['귤', 5000], ['햇배', 10000], ['단감', 5000], ['양파', 3000], ['감자', 3000], ['고구마', 5000], ['마늘', 5000], ['당근', 2000], ['김장무', 2000], ['풋고추', 2000], ['홍고추', 3000], ['배추', 3000], ['대파', 3000], ['표고버섯', 5000]];
// what one line of shop sells
const TRADES = { fruit: [0, 1, 2, 3], greens: [13, 12, 9, 8, 10, 5], roots: [4, 7, 5, 6, 8, 9], chilli: [11, 7, 10, 14], dried: [14, 7, 11], forest: [14, 6, 3, 13], meat: [], fish: [], other: [], way: [] };
// the letters of the lists: v greens, r roots ...
const SOLD = { v: 'greens', r: 'roots', c: 'chilli', d: 'dried', f: 'fruit', n: 'forest', m: 'meat', s: 'fish', x: 'other', p: 'way' };
// the look of each lane: colour of the name boards, of the letters, of the slats above, and which trades it holds (추정)
const LOOKS = {
  ew: [0x6b4c38, 0xffffff, 0xc2c6c8, ['dried', 'chilli', 'forest', 'roots', 'greens']], ns: [0xe6dfc4, 0x17181a, 0xe4e2da, ['greens', 'roots', 'forest', 'chilli', 'fruit']], n: [0x6b4a32, 0xf2c02c, 0xc2c6c8, ['forest', 'dried', 'roots']],
  e2: [0xe9efe6, 0x1b2f6c, 0xd4d8d6, ['greens', 'fruit', 'roots', 'forest']], wide: [0xe9efe6, 0x1b2f6c, 0xd4d8d6, ['fruit', 'fruit', 'greens']], m1: [0x64452f, 0xf2c02c, 0xe6eaec, ['fruit', 'fruit', 'greens', 'roots']], m2: [0x64452f, 0xf2c02c, 0xe6eaec, ['fruit', 'greens', 'roots']],
  s: [0x553a2a, 0xf6efe0, 0x9c8a78, ['greens', 'dried', 'chilli', 'roots']], sq: [0x6e4c33, 0xf2c02c, 0xb9b3a4, ['fruit', 'greens', 'roots', 'chilli']],
};
const CLOTH = [0x2f63a8, 0xd8d2c2, 0x3f7f5a, 0xe4e0d4, 0x8c2f2c].map(lin), BOX = [0xf0d23a, 0xf2efe6, 0xe8b83a, 0xd9c3a0, 0xf2efe6].map(lin), TARP = [0x24447c, 0x2f5a8f, 0x3a6a4a].map(lin), FLOORS = { ew: 'stones', e2: 'stones', wide: 'slabs', m1: 'slabs', m2: 'slabs', ns: 'cement', n: 'greystones', s: 'cement', sq: 'sandblocks' };
const DRAIN = -1.35; // the gutter of the north to south lane lies this far west of its middle
const TUB = [0xb8231f, 0xb8231f, 0x2f8f5a, 0x2458a8, 0xe0c02c].map(lin), CRATE = [0x2458a8, 0xe0b81c, 0x3f7f4a, 0xb8231f, 0x2458a8].map(lin);
export const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); return (h ^ h >>> 13) >>> 0; };
const along = (L, d) => { for (let i = 0; i + 1 < L.length; i++) { const [a, b] = L[i], [c, e] = L[i + 1], l = hypot(c - a, e - b); if (d <= l || i + 2 === L.length) return [a + (c - a) * d / l, b + (e - b) * d / l, (c - a) / l, (e - b) / l]; d -= l; } };

// Hangs the signs of a street, given in metres along its middle line, on the walls beside it: [{ q, i: wall, u: metres along it, W, x, z, yaw }]. Walls run from the left to the right end seen from the street
export function onWalls(walls, line, lists, near = 9) {
  const out = []; for (const [side, text] of lists) for (const q of read(text)) {
    const [x, z, ux, uz] = along(line, (q.a + q.b) / 2), px = x - uz * side * 7, pz = z + ux * side * 7; let best = null;
    for (const [i, [x0, z0, x1, z1]] of walls.entries()) { const l = hypot(x1 - x0, z1 - z0), vx = (x1 - x0) / l, vz = (z1 - z0) / l; if ((x0 - x) * -uz * side + (z0 - z) * ux * side < 1) continue; const u = (px - x0) * vx + (pz - z0) * vz, d = hypot(px - x0 - vx * max(0, min(l, u)), pz - z0 - vz * max(0, min(l, u))); if (!best || d < best.d) best = { d, i, u, l, vx, vz, x0, z0 }; }
    if (!best || best.d > near) continue; const W = min(q.b - q.a, best.l); if (best.u < -W * .6 || best.u > best.l + W * .6) continue; out.push({ q, W, ...best, a: max(0, min(best.l - W, best.u - W / 2)) });
  }
  // two signs that would meet share the wall
  out.sort((a, b) => a.i - b.i || a.a - b.a); for (let k = 1; k < out.length; k++) { const p = out[k - 1], n = out[k]; if (p.i !== n.i) continue; const over = p.a + p.W - n.a; if (over > 0) { const c = max(p.a + .5, n.a + over / 2 - .02), end = n.a + n.W; p.W = c - p.a; n.W = end - c; n.a = c; } }
  return out.filter(o => o.W > 1.5).map(o => { const u = o.a + o.W / 2; return { q: o.q, i: o.i, u, W: o.W, l: o.l, x: o.x0 + o.vx * u, z: o.z0 + o.vz * u, yaw: -atan2(o.vz, o.vx) }; });
}

// The fronts of the covered lanes: those whose sign was read, each as wide as its sign, and between them the bays of SHOPS that no sign covers
function bays() {
  const out = [], paths = LANES.filter(l => l.id.startsWith('gyeongdong')), clear = (id, x, z) => paths.every(p => p.id === 'gyeongdong-' + id || p.line.slice(1).every((b, k) => { const a = p.line[k], dx = b[0] - a[0], dz = b[1] - a[1], t = max(0, min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return hypot(x - a[0] - dx * t, z - a[1] - dz * t) > 2.3; }));
  for (const [id, s, list] of SHOPS) {
    const L = LANES.find(l => l.id === 'gyeongdong-' + id).line, T = L.slice(1).reduce((n, p, i) => n + hypot(p[0] - L[i][0], p[1] - L[i][1]), 0), old = []; for (let i = 0; i < list.length; i += 3) old.push({ d: list[i], W: list[i + 1], off: list[i + 2] });
    const text = LANE_SIGNS[id]?.slice(2).find(q => q[0] === s)?.[1], own = LANE_SIGNS[id]?.[1] || {}, signs = id === 'ew' ? GYEONGDONG_EW.filter(q => q[0] === s).map(([, a, b, kind, sign, sold, more = {}]) => ({ a: a - 5353, b: b - 5353, name: sign.name, kind, sign, more, sold: more.shut ? '-' : { veg: 'v', dried: 'd', fish: 's', fruit: 'f' }[sold], o: {} })) : text ? read(text).map(q => ({ ...q, o: { ...own, ...q.o } })) : [];
    const offAt = d => { const n = old.reduce((p, q) => (abs(q.d - d) < abs(p.d - d) ? q : p)); return abs(n.d - d) < 9 ? n.off : max(n.off, id === 's' ? 3.4 : 3); }, add = (a, b, off, sold, q) => { const n = max(1, round((b - a) / 4.4)), W = (b - a) / n; for (let k = 0; k < n; k++) { const d = a + W * (k + .5), [x, z, ux, uz] = along(L, d), ok = [-W / 2, 0, W / 2].every(e => [0, 1.4].every(o => clear(id, x + ux * e - uz * s * (off - o + .9), z + uz * e + ux * s * (off - o + .9)))); if (ok) out.push({ id, s, L, d, W, off, sold, q, wide: b - a, first: q && !out.some(p => p.q === q) ? { m: (a + b) / 2 } : null }); } };
    for (const q of signs) if (q.b <= T + .6) add(q.a, min(q.b, T), offAt((q.a + q.b) / 2), q.sold, q);
    for (const p of old) { // what is left between the signs
      let free = [[p.d - p.W / 2, p.d + p.W / 2]]; for (const q of out) if (q.id === id && q.s === s) free = free.flatMap(([a, b]) => { const c = q.d - q.W / 2, e = q.d + q.W / 2; return e <= a || c >= b ? [[a, b]] : [[a, c], [e, b]]; }); for (const [a, b] of free) if (b - a > 1.9) add(a + .02, b - .02, p.off, '', null);
    }
  }
  return out;
}

/** signs: boards for gyeongdong-boards.js. shapes, solids, shops, people; fronts: ground floors that are ours [x, z, yaw, half width, back, front, metres above the street] */
export function lay() {
  const shapes = [], solids = [], shops = [], people = [], fronts = [], signs = []; let nr = 0;
  const at = (F, x, z) => [F.x + cos(F.yaw) * x + sin(F.yaw) * z, F.z - sin(F.yaw) * x + cos(F.yaw) * z];
  const put = (F, s, x, z, y = 0, o = {}) => { const [X, Z] = at(F, x, z); shapes.push({ s, x: X, z: Z, y, yaw: F.yaw + (o.turn || 0), ...o }); };
  const post = (F, x, z, r, top) => solids.push({ pts: [[-r, -r], [r, -r], [r, r], [-r, r]].flatMap(([a, b]) => at(F, x + a, z + b)), top });
  for (const g of GATES) { put(g, 'portal', 0, 0, 0, { seen: 300 }); put(g, 'cube', -5.15, .5, 0, { seen: 200 }); put(g, 'no' + g.no, 0, 0, 0, { seen: 90 }); for (const x of [-4.3, 4.3]) post(g, x, 0, .3, 4.6); post(g, -5.15, .5, .13, 6); }
  const box = (F, x0, x1, z0, z1, top, when) => solids.push({ pts: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].flatMap(([a, b]) => at(F, a, b)), top, when });
  // Goods in rows before a shop. z: where the first step begins, rows: how many steps, far: the height falls towards the lane
  function goods(F, r, trade, W, z, rows) {
    const list = TRADES[trade], g = { when: 1, seen: 46 }, n = max(1, floor((W - .15) / 1.08)), w = (W - .3) / 3.3, one = (W - .3) / n; put(F, 'bench' + rows, 0, z, 0, { when: 1, w, seen: 90 });
    for (let a = 0; a < n; a++) for (let b = 0; b < rows; b++) {
      const h = r >>> (a * 3 + b * 2), tub = (h + b) % 3 > (trade === 'fruit' ? 0 : 1) || (trade === 'fruit' && b === rows - 1), pick = list[(r + a * 2 + b * (1 + (r >>> 5) % 2)) % list.length];
      put(F, tub ? 'tubs' : 'bins', -W / 2 + .15 + one * (a + .5), z + .42 + b * .4, .66 - b * .15, { ...g, pick, tint: tub ? TUB[(h >>> 2) % 5] : CRATE[(h >>> 1) % 5], turn: ((h >>> 3) % 5 - 2) * .02 });
    }
  }
  // The other ways to lay goods out. Each gives how far it reaches from z
  const row_ = (F, list, W, n, z, y, h, tubs) => { const one = W / n; for (let a = 0; a < n; a++) { const k = h >>> (a * 3 % 24), tub = tubs && k % 3 > 0; put(F, tub ? 'tubs' : 'bins', -W / 2 + one * (a + .5), z, y, { when: 1, seen: 46, pick: list[(h + a * 2) % list.length], tint: tub ? TUB[(k >>> 2) % 5] : CRATE[(k >>> 1) % 5], turn: ((k >>> 3) % 5 - 2) * .03 }); } };
  function show(F, r, trade, W, z, id) {
    const list = TRADES[trade], one = max(1, floor((W - .15) / 1.08)), w = (W - .3) / 3.3, kind = trade === 'fruit' ? ['boxes', 'boxes', 'table', 'boxes', 'bench'] : id === 'm2' && trade !== 'dried' ? ['mound', 'nets', 'mound', 'ground', 'table'] : id === 'ew' ? ['bench', 'table', 'ground', 'bench', 'table'] : id === 'ns' ? ['table', 'bench', 'table', 'ground', 'bench'] : ['ground', 'table', 'bench', 'ground', trade === 'roots' ? 'nets' : 'table'], k = kind[(r >>> 13) % 5];
    if (k === 'bench') { const rows = r >>> 17 & 1 ? 3 : 2; goods(F, r, trade, W, z, rows); return rows * .4 + .22; }
    if (k === 'table') { put(F, 'table', 0, z, 0, { when: 1, w, seen: 90, tint: CLOTH[(r >>> 17) % 5] }); row_(F, list, W - .3, one, z + .26, .7, r >>> 3, true); row_(F, list, W - .3, one, z + .71, .7, r >>> 6, true); return 1.02; }
    if (k === 'mound' && W > 1.9) { const n = max(1, floor(W / 1.85)), c = trade === 'greens' ? [7, 12] : trade === 'chilli' ? [11, 7] : [7, 4]; for (let a = 0; a < n; a++) put(F, 'mound', -W / 2 + W * (a + .5) / n, z + .55, 0, { when: 1, seen: 90, w: min(1.15, W / n / 1.8), pick: c[(r >>> 5) % 3 ? 0 : 1], turn: ((r >>> a * 4) % 5 - 2) * .04 }); return 1.12; }
    if (k === 'nets' || k === 'mound') { const n = max(1, floor(W / 1.2)); for (let a = 0; a < n; a++) put(F, a % 3 === 2 ? 'foams' : 'rednets', -W / 2 + W * (a + .5) / n, z + (a % 3 === 2 ? .3 : .1), 0, { when: 1, seen: 80, turn: (a % 2 ? .06 : -.05) }); return .9; }
    if (k === 'boxes') { const n = max(1, floor(W / 1.5)); for (let b = 0; b < 2; b++) for (let a = 0; a < n; a++) { const h = r >>> (a * 4 + b * 3) % 25; put(F, 'fruitbox', -W / 2 + W * (a + .5) / n, z + .22 + b * .46, b ? -.16 : .05, { when: 1, seen: 80, pick: list[(h + b) % list.length], tint: BOX[h % 5] }); } return .92; }
    row_(F, list, W - .3, one, z + .22, .3, r >>> 4, false); for (let a = 0; a < one; a++) put(F, 'foams', -W / 2 + .15 + (W - .3) * (a + .5) / one, z + .2, -.95, { when: 1, seen: 50 }); row_(F, list, W - .3, one, z + .64, .15, r >>> 8, false); row_(F, list, W - .3, one, z + .64, 0, r >>> 11, false); row_(F, list, W - .3, one, z + 1.03, 0, r >>> 2, true); return 1.24;
  }
  const sell = (F, r, id, trade, z) => { const x = ((r >>> 6) % 5 - 2) * .4, [a, b] = at(F, x, z), [c, d] = at(F, x, z + 2.1); people.push({ id, x: a, z: b, yaw: F.yaw, trade: { fruit: 'fruit', greens: 'greens', roots: 'greens', chilli: 'dried', dried: 'dried', forest: 'dried' }[trade] }); shops.push({ id, trade, x: c, z: d, face: [a, b], yaw: F.yaw, goods: TRADES[trade] }); };
  // the covered lanes
  for (const { id, s, L, d, W, off, sold, q, first, wide } of bays()) {
    const [bg, , slat, trades] = LOOKS[id], [x, z, ux, uz] = along(L, d), F = { x: x - uz * s * off, z: z + ux * s * off, yaw: atan2(uz * s, -ux * s) }, r = hash(id + s + round(d * 10)), w = W / 3.6, key = 'lane' + nr++, trade = SOLD[sold] || trades[(r >>> 3) % trades.length], shut = sold === '-' || (!q && (r >>> 9) % 5 < 2), way = trade === 'way';
    put(F, q ? 'bay' : 'plain', 0, 0, 0, { w, tint: lin(q?.o?.S || q?.kind === 'strip' ? 0xe6dfc4 : bg), seen: 170 }); put(F, id === 'ns' || id === 'm1' || id === 'm2' ? 'milk' : 'louv', 0, 0, 0, { w, tint: lin(slat), seen: 170 }); put(F, 'roll', 0, 0, 0, { w, when: shut ? undefined : 0, seen: 120 });
    fronts.push([F.x, F.z, F.yaw, W / 2 + .3, -4, 1.4, 5.3]);
    if (first) { // one sign over the whole front, however many bays it covers
      const [X, Z] = along(L, first.m), G = { x: X - uz * s * off, z: Z + ux * s * off, yaw: F.yaw }, hang = (u, y, o, turn, b) => { const [px, pz] = at(G, u, o); signs.push({ x: px, z: pz, y, yaw: G.yaw + turn, ...b }); };
      if (id === 'ew') { const more = q.more, wd = q.kind === 'wood'; hang(0, 3.04, .115, 0, { parts: (wd ? wood : strip)(q.sign, wide, .78).parts }); if (more.oct) hang(wide / 2 - .3, 4, .7, PI / 2, octagon(...more.oct)); if (more.cloth) { const [n, c, i] = more.cloth, cw = min(wide - .5, 3); hang(0, 2.44, .2, 0, cloth(cw, .4, c, [[n, .02, .02, .5, .5, i, 7, .05]])); } }
      else { const K = LANE_SIGNS[id]?.[0] || 'Y'; hang(0, 3.03, .1, 0, { parts: sign(K, q, wide) }); if (q.name) for (const h of hanging(K, q, id)) hang(wide / 2 - .3, h.y, .62, PI / 2 + h.turn, { ...h, turn: undefined }); }
    }
    const room = off - 1.55; // the lane keeps three metres free
    if (!q && (r >>> 12) % 5 < 3) put(F, 'cloth', 0, .05, 3.2, { k: .6, w: W / 1.78, tint: [GREEN, BLUE, BEIGE, TEAL][(r >>> 16) % 4], seen: 130 });
    if (shut) { box(F, -W / 2, W / 2, -2.3, .06, 5.4); if (r >>> 14 & 1 && room > .9) { put(F, 'tarp', 0, .62, 0, { w: min(W - .2, 3) / 2.1, tint: TARP[(r >>> 15) % 3], seen: 80 }); box(F, -W / 2, W / 2, .06, 1.15, .8); } continue; }
    const inner = trade === 'other' || way ? r >>> 7 & 3 ? 2 : 1 : trade === 'fish' || trade === 'meat' ? [2, 3, 2, 1][r >>> 7 & 3] : trade === 'dried' || trade === 'chilli' ? [0, 1, 2, 0][r >>> 7 & 3] : [3, 2, 1, 3][r >>> 7 & 3];
    put(F, 'in' + inner, 0, 0, 0, { w, when: 1, seen: 120 }); put(F, (r >>> 9) % 3 ? 'tubes' : 'bulbs', 0, .1, 0, { w, when: 1, seen: 70 });
    const sells = TRADES[trade].length > 0, rows = sells && room > .7; let deep = 0; const lone = rows && !((r >>> 11) % 3) && W > 2.6;
    if (rows) deep = .1 + (room < (id === 'm2' ? .9 : 1.05) ? room > .95 ? (goods(F, r, trade, W - (lone ? .95 : 0), .1, 2), 1.02) : (row_(F, TRADES[trade], W - (lone ? 1.2 : .3), max(1, floor((W - (lone ? 1.1 : .15)) / 1.08)), .32, .15, r >>> 4, false), row_(F, TRADES[trade], W - (lone ? 1.2 : .3), max(1, floor((W - (lone ? 1.1 : .15)) / 1.08)), .32, 0, r >>> 8, false), .5) : show(lone ? { x: F.x - cos(F.yaw) * .45, z: F.z + sin(F.yaw) * .45, yaw: F.yaw } : F, r, trade, W - (lone ? .95 : 0), .1, id));
    if (lone) { const o = trade === 'roots' ? 'rednets' : trade === 'fruit' ? 'stack' : trade === 'chilli' ? 'psack' : ['foams', 'cart', 'tank', 'stack'][(r >>> 19) % 4]; put(F, o, W / 2 - .5, o === 'cart' ? .8 : .42, 0, { when: 1, seen: 60, pick: TRADES[trade][0], turn: o === 'cart' ? PI + .3 : 0 }); if (o === 'psack') put(F, o, W / 2 - .45, .95, 0, { when: 1, seen: 60, pick: TRADES[trade][1] }); }
    if (trade === 'fish' || trade === 'meat') { deep = .8; for (let k = 0, n = max(1, floor((W - .3) / 1.15)); k < n; k++) put(F, ['foams', 'tank', 'foams', 'stack'][(r + k) % 4], -W / 2 + .15 + (W - .3) * (k + .5) / n, .42, 0, { when: 1, seen: 60 }); }
    if (trade === 'other' && (r >>> 11) % 2 && off > 2.3) { put(F, r >>> 16 & 1 ? 'stack' : 'cart', W / 2 - .7, .38, 0, { when: 1, seen: 60 }); box(F, W / 2 - 1.3, W / 2 - .1, .06, .62, 1.2, 1); }
    if ((r >>> 21) % 3 === 0) put(F, 'hung', 0, .12, 0, { w: w * .95, when: 1, seen: 40 });
    if (way) continue;
    box(F, -W / 2, W / 2, -2.3, .06 + deep, 5.4, 1); box(F, -W / 2, W / 2, -2.3, .06, 5.4, 0);
    if (!sells && (trade === 'fish' || trade === 'meat' || r >>> 24 & 1)) { const [a, b] = at(F, ((r >>> 6) % 5 - 2) * .3, .12); people.push({ id: key, x: a, z: b, yaw: F.yaw, trade: trade === 'other' ? 'goods' : trade }); }
    if (sells) sell(F, r, key, trade, .1);
  }
  // the way into the farm and fish market from the road: letters on red boards under the end of the roof, green cloths below
  { const [x, z, ux, uz] = along(LANES.find(l => l.id === 'gyeongdong-e2').line, 0), F = { x: x - ux * .5, z: z - uz * .5, yaw: atan2(-ux, -uz) }; for (const e of [-1, 0, 1]) put(F, 'cloth', e * 2.75, .1, 3.75, { w: .93, tint: TEAL, seen: 160 });
    signs.push({ x: F.x - ux * .1, z: F.z - uz * .1, y: 4.95, yaw: F.yaw, parts: [['box', 0, 0, 8.3, 1.1, .12, '#6a2f24', 2.62, '#3c1a14'], ...[-.3, 0, .3].map(v => ['band', 0, v, 8.26, .02, .123, '#45201a', .4]), ['raise', '청량리', -3.05, -.02, 1.7, .56, .12, .2, '#f4f1ea', '#8a8c8e', 2.9, 12, .02], ['raise', '농수산,축산물시장', .95, 0, 5.9, .68, .12, .22, '#ffd92e', '#a8740e', 2.9, 12, .02]] }); }
  // the floor of the lanes: tiles of two metres that lean with the ground. mid: the middle of the lane where the tile begins and ends
  for (const [id, f] of Object.entries(FLOORS)) { const { line } = LANES.find(l => l.id === 'gyeongdong-' + id), rows = id === 's' || id === 'wide' ? 4 : 3; let e = 0; for (let i = 0; i + 1 < line.length; i++) { const [a, b] = line[i], [c, d] = line[i + 1], l = hypot(c - a, d - b), n = max(1, round(l / 2)), ux = (c - a) / l, uz = (d - b) / l, w = l / n / 2; for (let k = 0; k < n; k++) for (let j = 0; j < rows; j++) { const x = a + ux * l * k / n, z = b + uz * l * k / n, o = (j - rows / 2) * 2; shapes.push({ s: f !== 'cement' ? f : id === 's' && i > 3 ? 'blocks' : 'cement' + hash(id + i + '/' + k + '/' + j) % 4, x: x - uz * o, z: z + ux * o, y: .055 + (e % 4) * .002, yaw: atan2(-uz, ux), w: w * 1.006, mid: [x, z, x + ux * 2 * w, z + uz * 2 * w], seen: 110, flat: 1 }); if (id === 'ns' && j === 0) { const o = -DRAIN; shapes.push({ s: 'drain', x: x - uz * o, z: z + ux * o, y: .062, yaw: atan2(-uz, ux), w, mid: [x, z, x + ux * 2 * w, z + uz * 2 * w], seen: 60, flat: 1 }); } } e++; } }
  // a shop under a canopy of the road: jambs, the shop behind, goods up to the kerb side of the canopy
  function stall(F, W, key, r, trade, rows) {
    fronts.push([F.x, F.z, F.yaw, W / 2 + .3, -1.2, 4, 3.8]); const shut = (r >>> 9) % 8 === 0; put(F, 'jamb', 0, 0, 0, { w: W / 3, seen: 120 }); put(F, 'roll', 0, .45, 0, { w: W / 3.6, when: shut ? undefined : 0, seen: 120 }); if (shut) return box(F, -W / 2, W / 2, 0, .5, 3);
    put(F, 'in' + [3, 0, 2, 1][r >>> 7 & 3], 0, .44, 0, { w: W / 3.6, when: 1, seen: 120 }); put(F, r >>> 10 & 1 ? 'bulbs' : 'tubes', 0, 1.3, .2, { w: W / 3.6, when: 1, seen: 70 }); const deep = show(F, r, trade, W, .95, 'road'); box(F, -W / 2, W / 2, 0, .97 + deep, 3, 1); box(F, -W / 2, W / 2, 0, .5, 3, 0);
    if ((r >>> 11) % 4 === 0) put(F, ['stack', 'nets', 'tank'][(r >>> 13) % 3], ((r >>> 15) % 3 - 1) * .8, 2.75, 0, { when: 1, seen: 60, turn: .1 }); sell(F, r, key, trade, .86);
  }
  const row = (walls, size, f) => { for (const [i, [x0, z0, x1, z1]] of walls.entries()) { const l = hypot(x1 - x0, z1 - z0), n = max(1, floor(l / size + .25)), w = l / n / size, yaw = -atan2(z1 - z0, x1 - x0); for (let k = 0; k < n; k++) f({ x: x0 + (x1 - x0) * (k + .5) / n, z: z0 + (z1 - z0) * (k + .5) / n, yaw }, w, k, n, i); } };
  // 고산자로
  row(GOSANJA, 4, (F, w, k, n, i) => {
    put(F, 'porch', 0, .02, 0, { w, seen: 220 }); post(F, -2 * w, 1.6, .11, 3.9); if (k === n - 1) post(F, 2 * w, 1.6, .11, 3.9);
    if ((k + i) % 3 === 1) { put(F, 'parasol', .3, 4.7, 0, { tint: RED, seen: 130 }); post(F, .3, 4.7, .06, 2.7); }
    const r = hash('g' + i + '/' + k); for (const e of [-1, 1]) stall({ x: F.x + cos(F.yaw) * e * w, z: F.z - sin(F.yaw) * e * w, yaw: F.yaw }, 2 * w, 'gosanja' + nr++, r + e * 977 >>> 0, ['fruit', 'fruit', 'greens', 'roots', 'dried'][(r >>> 5) % 5], 2);
  });
  // 경동시장로: each sign goes to the piece of wall it hangs on
  const kerb = onWalls(ROAD, KERB, KERB_SIGNS); for (const { q, x, z, yaw, W } of kerb) { const F = { x, z, yaw }, [X, Z] = at(F, 0, q.o.cloth ? 1.62 : .575); signs.push({ x: X, z: Z, y: q.o.cloth ? 2.42 : 3.31, yaw, parts: q.o.cloth ? [['print', q.name, 0, 0, W * .8, .26, .01, '#eef2ee', 13, .1, .5]] : sign('Y', q, W).filter((p, i) => q.o.red || i > 6) }); }
  row(ROAD, 3, (F, w, k, n, i) => {
    const north = F.z < -1590; put(F, 'blue', 0, .02, 0, { w, seen: 200 });
    if (k % 2 === 0) { put(F, 'bpost', -1.5 * w, .02, 0, { seen: 120 }); post(F, -1.5 * w, 2.92, .1, 4.5); } if (k === n - 1) { put(F, 'bpost', 1.5 * w, .02, 0, { seen: 120 }); post(F, 1.5 * w, 2.92, .1, 4.5); }
    if ((i + k) % 5) put(F, 'cloth', 0, .55, 2.86, { w, tint: north ? i % 3 === 1 ? BLUE : GREEN : BEIGE, seen: 130 });
    if ((i * 3 + k) % 7 === 2) put(F, 'cart', 1, 3.4, 0, { turn: PI + k * .3 });
    const r = hash('r' + i + '/' + k), over = kerb.find(q => q.i === i && abs(q.u - (k + .5) * 3 * w) < q.W / 2 + .3), t = over && SOLD[over.q.sold]; stall(F, 3 * w, 'road' + nr++, r, t && TRADES[t].length ? t : t ? 'dried' : ['roots', 'greens', 'chilli', 'greens', 'fruit', 'forest'][(r >>> 5) % 6], 3);
  });
  return { shapes, solids, shops, people, fronts, signs };
}
