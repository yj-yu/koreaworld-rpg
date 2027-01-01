// Gwangjang Market: what stands where, what it sells and when it is open (no THREE, no DOM). Drawn by gwangjang-shapes.js, run by gwangjang.js.
// Sources, looked at by eye on 2026-12-30, no picture stored: Kakao road view of June and July 2026 (the seven entrances), Kakao aerial picture (lines of
//   the gates), four picture articles of the city's own news site of 2025 (mediahub.seoul.go.kr/archives/2013368, 2013463, 2014659, 2014709: food lanes,
//   shop lanes, signs). Shop walls are those of the game's own buildings (OpenStreetMap contributors, ODbL).
// Estimates (추정): which bay sells what (the kinds follow the area: old clothes in the west, silk and hanbok along the south side, raw beef in the east lane,
//   cloth in the short lanes), sizes, colours, every price without a source below. The names on the boards are real: gwangjang-signs.js.

/** [x, z, heading of the wall (its front looks to sin, cos), width of the bay, trade, 1: no shop of the game has its name there, so the bay gets a board of ours] */
export const BAYS = [
  [2012.2, -388.8, 0.153, 4.86, 'candy', 1], [2017, -389.5, 0.153, 4.86, 'candy', 1], [2021.8, -390.2, 0.153, 4.86, 'silk', 1], [2026.6, -391, 0.153, 4.86, 'fruit', 1],
  [2031.4, -391.7, 0.153, 4.86, 'banchan', 1], [1984.8, -384.6, 0.15, 4.6, 'fabric', 1], [1989.3, -385.3, 0.15, 4.6, 'dried', 1], [1993.9, -386, 0.15, 4.6, 'candy', 1],
  [1998.4, -386.7, 0.15, 4.6, 'silk', 1], [2003, -387.4, 0.15, 4.6, 'fruit', 1], [2007.5, -388.1, 0.15, 4.6, 'banchan', 1], [1959.7, -379.5, 0.205, 4.24, 'fabric', 1],
  [1963.8, -380.4, 0.205, 4.24, 'dried', 1], [1968, -381.3, 0.205, 4.24, 'candy', 1], [1972.1, -382.1, 0.205, 4.24, 'silk', 1], [1976.3, -383, 0.205, 4.24, 'fruit', 1],
  [1980.4, -383.9, 0.205, 4.24, 'banchan', 1], [1943.3, -379.9, -0.055, 4.11, 'gimbap', 1], [1947.4, -379.7, -0.055, 4.11, 'dried', 1], [1951.5, -379.4, -0.055, 4.11, 'candy', 1],
  [1955.6, -379.2, -0.055, 4.11, 'fabric', 1], [1939.6, -380.1, -0.061, 3.31, 'dried', 1], [1888.8, -379.1, 0.032, 4.48, 'gimbap', 1], [1893.3, -379.2, 0.032, 4.48, 'banchan', 1],
  [1897.8, -379.4, 0.032, 4.48, 'silk', 1], [1902.3, -379.5, 0.032, 4.48, 'banchan', 1], [1906.7, -379.6, 0.032, 4.48, 'dried', 1], [1911.2, -379.8, 0.032, 4.48, 'gimbap', 1],
  [1915.7, -379.9, 0.032, 4.48, 'banchan', 1], [1920.2, -380.1, 0.032, 4.48, 'fabric', 1], [1924.6, -380.2, 0.032, 4.48, 'banchan', 1], [1862.2, -377.7, 0.053, 4.44, 'silk', 1],
  [1866.7, -378, 0.053, 4.44, 'bedding', 1], [1871.1, -378.2, 0.053, 4.44, 'fabric', 1], [1875.5, -378.4, 0.053, 4.44, 'candy', 1], [1880, -378.7, 0.053, 4.44, 'silk', 1],
  [1884.4, -378.9, 0.053, 4.44, 'bedding', 1], [1841.1, -376.6, 0.052, 4.21, 'vintage', 0], [1845.3, -376.8, 0.052, 4.21, 'dried', 1], [1849.5, -377, 0.052, 4.21, 'silk', 1],
  [1853.7, -377.3, 0.052, 4.21, 'vintage', 1], [1857.9, -377.5, 0.052, 4.21, 'vintage', 1], [1835.8, -375.8, 0.2, 6.53, 'vintage', 0], [1812.3, -372.1, 0.155, 4.55, 'vintage', 0],
  [1816.8, -372.8, 0.155, 4.55, 'fabric', 0], [1821.3, -373.5, 0.155, 4.55, 'vintage', 0], [1825.8, -374.2, 0.155, 4.55, 'curtain', 0], [1830.3, -374.9, 0.155, 4.55, 'vintage', 0],
  [1782.4, -367.5, 0.15, 4.31, 'bedding', 1], [1786.7, -368.2, 0.15, 4.31, 'bedding', 1], [1791, -368.8, 0.15, 4.31, 'trim', 1], [1795.2, -369.4, 0.15, 4.31, 'trim', 1],
  [1799.5, -370.1, 0.15, 4.31, 'trim', 1], [1803.7, -370.7, 0.15, 4.31, 'curtain', 1], [1808, -371.4, 0.15, 4.31, 'vintage', 1], [1766.1, -363.7, 0.116, 4.08, 'bedding', 0],
  [1770.2, -364.2, 0.116, 4.08, 'vintage', 0], [1774.2, -364.7, 0.116, 4.08, 'vintage', 0], [1778.3, -365.2, 0.116, 4.08, 'trim', 0], [2004.1, -437, 2.286, 4.37, 'yukhoe', 1],
  [2001.2, -440.3, 2.286, 4.37, 'yukhoe', 0], [1998.3, -443.6, 2.286, 4.37, 'fabric', 1], [1995.5, -446.9, 2.286, 4.37, 'banchan', 1], [1992.6, -450.2, 2.286, 4.37, 'gimbap', 1],
  [1989.7, -453.5, 2.286, 4.37, 'gimbap', 1], [1768.9, -359.5, -3.08, 6.41, 'fabric', 1], [1782.6, -362.3, -2.958, 3.83, 'fabric', 1], [1778.9, -361.6, -2.958, 3.83, 'fabric', 1],
  [1775.1, -360.9, -2.958, 3.83, 'vintage', 1], [1793.6, -364.3, -3.026, 5.23, 'bedding', 1], [1809.3, -365.3, -3.055, 5.02, 'vintage', 1], [1804.3, -364.9, -3.055, 5.02, 'vintage', 1],
  [1799.3, -364.4, -3.055, 5.02, 'silk', 1], [1816.4, -366.2, -2.966, 4.57, 'vintage', 1], [1831.2, -368.5, -3.009, 5.04, 'curtain', 1], [1826.2, -367.8, -3.009, 5.04, 'vintage', 0],
  [1821.2, -367.1, -3.009, 5.04, 'bedding', 1], [1847.2, -371.7, -2.983, 4.22, 'silk', 1], [1843.1, -371, -2.983, 4.22, 'bedding', 1], [1838.9, -370.3, -2.983, 4.22, 'silk', 1],
  [1853.5, -372.2, 3.142, 3.6, 'vintage', 0], [1869.3, -372, 3.13, 4, 'fabric', 1], [1865.3, -372.1, 3.13, 4, 'vintage', 0], [1861.3, -372.1, 3.13, 4, 'vintage', 0],
  [1857.3, -372.2, 3.13, 4, 'fabric', 1], [1874.7, -372.6, -3.127, 6.6, 'fabric', 1], [1953.1, -374.6, -3.004, 4.39, 'silk', 1], [1948.8, -374, -3.004, 4.39, 'silk', 0],
  [1957.2, -374.3, 2.812, 4.02, 'bedding', 1], [1939.2, -373.6, -3.117, 3.93, 'silk', 0], [1935.3, -373.5, -3.117, 3.93, 'silk', 0], [1931.4, -373.4, -3.117, 3.93, 'fabric', 0],
  [1943.8, -373.6, -3.123, 5.3, 'silk', 0], [1927.1, -373.3, -3.131, 4.7, 'bedding', 1], [1922.4, -373.2, -3.131, 4.7, 'silk', 1], [1916.9, -373.1, -3.114, 5.35, 'silk', 1],
  [1911.6, -373, -3.114, 5.35, 'trim', 1], [1906.2, -373.3, -3.129, 3.8, 'fabric', 1], [1902.4, -373.2, -3.129, 3.8, 'vintage', 1], [1892.9, -372.9, -3.115, 3.7, 'silk', 1],
  [1889.2, -372.8, -3.115, 3.7, 'silk', 1], [1984.2, -379, -2.947, 4.14, 'silk', 0], [1980.1, -378.2, -2.947, 4.14, 'silk', 0], [1976, -377.4, -2.947, 4.14, 'bedding', 0],
  [1971.4, -376, -3.056, 4.72, 'silk', 1], [1998.1, -380.8, -3.022, 4.77, 'silk', 1], [1993.4, -380.2, -3.022, 4.77, 'fabric', 1], [1988.7, -379.7, -3.022, 4.77, 'fabric', 1],
  [1986.9, -456.9, 2.288, 3.58, 'gimbap', 1], [1984.6, -459.6, 2.288, 3.58, 'pancake', 1], [1981.5, -463.3, 2.276, 3.81, 'pancake', 1], [1979, -466.2, 2.276, 3.81, 'donut', 1],
  [2035.7, -385.8, -2.959, 3.99, 'bedding', 1], [2031.8, -385.1, -2.959, 3.99, 'candy', 0], [2027.9, -384.4, -2.959, 3.99, 'curtain', 1], [2024, -383.7, -2.959, 3.99, 'silk', 1],
  [2016.5, -384.2, -2.95, 4.61, 'silk', 1], [2012, -383.3, -2.95, 4.61, 'silk', 1], [2007.5, -382.4, -2.95, 4.61, 'fabric', 1], [2003, -381.5, -2.95, 4.61, 'silk', 1],
  [2007.5, -448.4, -0.944, 5.62, 'yukhoe', 1], [2010.8, -443.9, -0.944, 5.62, 'dried', 1], [1994.5, -465.6, -0.927, 3.5, 'pancake', 1], [1996.6, -462.8, -0.927, 3.5, 'yukhoe', 1],
  [1999, -459.7, -0.911, 3.97, 'donut', 0], [2001.5, -456.6, -0.911, 3.97, 'gimbap', 0], [2003.9, -453.5, -0.911, 3.97, 'gimbap', 1], [2018.4, -434.9, -0.224, 3.38, 'dried', 0],
  [2021.7, -434.2, -0.224, 3.38, 'pancake', 1], [2013.6, -440, -0.964, 3.77, 'yukhoe', 0], [2015.7, -436.9, -0.964, 3.77, 'pancake', 1], [2056.9, -434.7, 0.104, 3.85, 'yukhoe', 1],
  [2060.7, -435.1, 0.104, 3.85, 'pancake', 1], [2064.6, -435.5, 0.104, 3.85, 'yukhoe', 0], [2069.1, -435.8, 0.059, 4.51, 'gimbap', 1], [2073.6, -436.1, 0.059, 4.51, 'yukhoe', 0],
  [2078.1, -436.4, 0.059, 4.51, 'yukhoe', 0], [2033.3, -415.8, -0.87, 4.65, 'gimbap', 1], [2036.3, -412.3, -0.87, 4.65, 'pancake', 0], [2039.3, -408.7, -0.87, 4.65, 'yukhoe', 0],
  [2042.3, -405.2, -0.87, 4.65, 'yukhoe', 0], [2063.4, -425.2, -3.062, 4.64, 'yukhoe', 0], [2058.8, -424.8, -3.062, 4.64, 'pancake', 1], [2054.1, -424.5, -3.062, 4.64, 'gimbap', 0],
  [2045.7, -401.6, -0.939, 4.34, 'yukhoe', 1], [2048.2, -398.1, -0.939, 4.34, 'candy', 1], [2050.8, -394.6, -0.939, 4.34, 'trim', 0], [2053.4, -391.1, -0.939, 4.34, 'bedding', 0],
  [2055.9, -387.6, -0.939, 4.34, 'trim', 0], [2074, -368.2, -0.321, 6.01, 'candy', 0], [2061, -381.3, -0.875, 4.53, 'candy', 0], [2063.9, -377.8, -0.875, 4.53, 'candy', 0],
  [2066.8, -374.3, -0.875, 4.53, 'candy', 0], [2069.7, -370.8, -0.875, 4.53, 'candy', 0], [2075.5, -425.3, -3.128, 3.65, 'gimbap', 1], [2071.8, -425.2, -3.128, 3.65, 'yukhoe', 1],
  [1871.4, -446, 1.641, 4.01, 'silk', 1], [1871.7, -442, 1.641, 4.01, 'fabric', 1], [1872, -438, 1.641, 4.01, 'silk', 1], [1872.3, -434, 1.641, 4.01, 'fabric', 1],
  [1872.6, -430, 1.641, 4.01, 'silk', 1], [1880, -428.1, -1.533, 4.2, 'bedding', 1], [1879.9, -432.3, -1.533, 4.2, 'fabric', 1], [1879.7, -436.5, -1.533, 4.2, 'silk', 1],
  [1879.5, -440.7, -1.533, 4.2, 'bedding', 1], [1879.4, -444.9, -1.533, 4.2, 'fabric', 1], [1878.5, -366.8, 1.644, 4.34, 'bedding', 1], [1878.8, -362.5, 1.644, 4.34, 'fabric', 1],
  [1879.1, -358.2, 1.644, 4.34, 'curtain', 1], [1879.4, -353.8, 1.644, 4.34, 'bedding', 1], [1879.7, -349.5, 1.644, 4.34, 'fabric', 1], [1880, -345.2, 1.644, 4.34, 'curtain', 1],
  [1969.2, -356, -1.488, 4.01, 'bedding', 1], [1969.5, -352, -1.488, 4.01, 'curtain', 1], [1969.8, -348, -1.488, 4.01, 'bedding', 1],
  // the west side of the food lane: two houses south of the crossing, the long one north of it
  [2056.0, -371.1, 2.2, 3.35, 'fruit', 1], [2054.0, -373.9, 2.2, 3.35, 'silk', 1], [2050.1, -378.1, 2.126, 4.13, 'silk', 1], [2047.9, -381.7, 2.126, 4.13, 'fabric', 1], [2034.7, -399.0, 2.258, 4.73, 'bedding', 1], [2031.7, -402.7, 2.258, 4.73, 'dried', 1], [2028.7, -406.4, 2.258, 4.73, 'banchan', 1], [2025.6, -410.1, 2.258, 4.73, 'dried', 1], [2022.6, -413.8, 2.258, 4.73, 'candy', 1], [2019.6, -417.5, 2.258, 4.73, 'fruit', 1],
  // corners, the start of the beef lane and its end at the east gate
  [2035.0, -394.6, 1.123, 5.47, 'banchan', 1], [2032.5, -420.2, -1.852, 5.27, 'gimbap', 1], [2049.3, -424.1, -3.062, 4.52, 'yukhoe', 1], [2044.8, -423.7, -3.062, 4.52, 'yukhoe', 1], [2040.2, -423.4, -3.062, 4.52, 'pancake', 1], [2035.7, -423.0, -3.062, 4.52, 'gimbap', 1], [2026.1, -433.3, 0, 4.57, 'yukhoe', 1], [2030.7, -433.3, 0, 4.57, 'yukhoe', 1], [2082.7, -436.6, 0.059, 4.44, 'pancake', 1], [2087.2, -436.9, 0.059, 4.44, 'yukhoe', 1], [2091.7, -437.1, 0.059, 4.44, 'yukhoe', 1], [2093.0, -427.0, -3.069, 4.37, 'gimbap', 1], [2088.6, -426.7, -3.069, 4.37, 'yukhoe', 1], [2084.2, -426.4, -3.069, 4.37, 'yukhoe', 1], [2079.8, -426.1, -3.069, 4.37, 'pancake', 1], [2045.0, -384.7, 2.503, 3.97, 'candy', 1], [2041.9, -386.4, 2.854, 2.57, 'silk', 1], [2039.2, -386.5, -2.931, 2.57, 'silk', 1], [1928.6, -384.9, 0.056, 3.47, 'silk', 1], [1932.1, -385.0, 0.056, 3.47, 'silk', 1], [1789.7, -362.0, -2.153, 4.77, 'vintage', 1], [1885.8, -370.3, -2.114, 5.37, 'vintage', 1], [1968.2, -374.0, -2.034, 3.77, 'silk', 1], [1976.5, -469.1, 2.276, 3.37, 'donut', 1], [2051.2, -432.9, 0.074, 2.57, 'donut', 1],
];
/** the food stalls outside visit/gwangjang.js: [x, z, yaw] with the local x along the lane, 3.9 m long, the cook in the middle, guests on both long sides */
export const CARTS = [
  [1915.1, -376.2, 0], [1919.6, -376.4, 0], [1924.1, -376.5, 0], [1928.6, -376.6, 0], [1933.1, -376.7, 0], [1937.6, -376.9, 0.1], [1942.1, -377.2, 0.07], [1946.5, -377.5, 0.05],
  [1951, -377.8, 0.05], [1955.5, -378, 0.05], [1960, -378.3, 0.05], [1964.5, -378.6, 0.05], [1969, -378.9, 0.05], [1973.5, -379.2, 0.1], [1978, -379.6, 0.1], [1982.5, -379.9, 0.1],
  [1984, -469.6, 2.25], [1986.9, -380.3, 0.15], [1987, -466.1, 2.25], [1989.8, -462.7, 2.28], [1991.4, -381.1, 0.17], [1992.7, -459.2, 2.28], [1995.6, -455.8, 2.29], [1995.8, -381.8, 0.15],
  [1998.5, -452.3, 2.25], [2000.3, -382.5, 0.2], [2001.3, -448.8, 2.27], [2004.2, -445.4, 2.25], [2004.8, -383.2, 0.15], [2007.1, -441.9, 2.27], [2009.2, -384, 0.17], [2010, -438.5, 2.28],
  [2012.8, -435, 2.25], [2013.7, -384.7, 0.15], [2015.8, -431.6, 2.25], [2018.1, -385.4, 0.15], [2018.7, -428.1, 2.25], [2021.5, -424.7, 2.25], [2022.5, -386.1, 0.17], [2024.4, -421.2, 2.28],
  [2026.9, -386.9, 0.15], [2027.3, -417.8, 2.27], [2030.2, -414.3, 2.25], [2031.4, -387.6, 0.17], [2033, -410.8, 2.25], [2035.8, -388.3, 0.15], [2036, -407.4, 2.25], [2038.8, -403.9, 2.28],
  [2040.2, -389, 0.15], [2041.7, -400.5, 2.28], [2044.6, -397, 2.27], [2044.7, -389.8, 0.2], [2047.5, -393.5, 2.27], [2050.3, -390.1, 2.23], [2053.1, -386.5, 2.23], [2055.8, -383, 2.23],
  [2058.6, -379.4, 2.23], [2061.3, -375.8, 2.23], [2064.1, -372.3, 2.22], [2066.8, -368.7, 2.21],
  // the second row before the shops of the west side, north of the crossing
  [2038.4, -399.1, -0.877], [2035.0, -403.2, -0.877], [2031.5, -407.4, -0.877], [2028.1, -411.5, -0.877],
  // the open floor of the crossing and of the corner to the lane of raw beef (추정, after the pictures of full lanes)
  [2039.6, -392.9, 0.17], [2049, -386.2, 2.23], [2051.8, -382.6, 2.23], [2054.5, -379.1, 2.23], [2024.1, -426.9, 2.25], [2027, -423.4, 2.27],
];
/** counters with raw beef down the middle of the east lane, east of the car lane that crosses it at x 2043 (추정): [x, z, yaw] */
export const BEEF = [[2050.5, -430.7, .02], [2059, -430.9, .02], [2067.5, -431, .02], [2076, -431.2, .02], [2084.5, -431.4, .02], [2029.8, -428.6, .05]];
/** the nine stalls of ../visit/gwangjang.js (metres along its lane turned into places): only their covers are drawn here */
export const STALLS = [[1858.2, -375.07, 0.023], [1863.6, -375.2, 0.023], [1869, -375.32, 0.03], [1874.4, -375.49, 0.03], [1886.99, -375.85, 0.027], [1892.39, -375.99, 0.027], [1897.79, -376.13, 0.027], [1903.19, -376.28, 0.027], [1908.59, -376.42, 0.027]];
/** gates: one end of the arch, the other (the middle of both posts), its name on the blue plate, form. a: low arch under the name plate, b: high posts that bend in, the plate hangs between them */
export const GATES = [
  { a: [1883.6, -317.2], b: [1896.2, -319.6], out: [0, 1], name: '남3문', form: 'a' }, // the numbers of these two southern gates are not legible in the pictures: 추정
  { a: [1964.4, -336.4], b: [1977.2, -339.4], out: [0, 1], name: '남2문', form: 'b' },
  { a: [2061.6, -359.1], b: [2077.2, -361.9], out: [0, 1], name: '남1문', form: 'a' },
  { a: [2103.4, -426.6], b: [2101.6, -435], out: [1, 0], name: '동문', form: 'a' },
  { a: [1870.4, -466.9], b: [1878.4, -467.1], out: [0, -1], name: '북1문', form: 'b', dark: 1, banner: 1 },
  { a: [1974.3, -475.2], b: [1986.6, -475.7], out: [0, -1], name: '북2문', form: 'a', latin: 1 },
];
/** the west entrance has no arch: boards over the passage between two houses */
export const WEST = { a: [1762.6, -363.6], b: [1764.2, -356.6], out: [-1, 0] };

// ---- hours. Shops 9 to 18, closed on Sundays. Food 9 to 23, every day (mediahub.seoul.go.kr/archives/2014659)
export const FOOD = new Set(['yukhoe', 'pancake', 'gimbap', 'donut']);
export const shopsOpen = (h, day) => day !== 0 && h >= 9 && h < 18;
export const foodOpen = h => h >= 9 && h < 23;
/** 2: everything, 1: only the food, 0: nothing */
export const stateOf = (h, day) => foodOpen(h) ? shopsOpen(h, day) ? 2 : 1 : 0;

// ---- what a merchant sells to a passer-by: [thing, won, what they say about it]. work: the trade in merchants.js. All prices are estimates.
export const TRADES = {
  silk: { work: 'cloth', sells: [['비단 복주머니', 8000, '자투리 비단으로 손바느질한 거예요.'], ['비단 손거울', 6000, '뒷면이 진짜 비단이에요. 선물로 많이들 사 가요.']] },
  fabric: { work: 'cloth', sells: [['무명 손수건', 3000, '삶아도 되는 면이에요. 쓸수록 부드러워져요.'], ['원단 한 마', 7000, '한 마씩 끊어 드려요. 뭐 만드시게요?']] },
  bedding: { work: 'cloth', sells: [['베갯잇', 9000, '피부에 닿는 거니까 면이 좋아요.'], ['누비 방석', 15000, '속을 꽉 채웠어요. 한번 눌러 보세요.']] },
  curtain: { work: 'cloth', sells: [['광목 가리개', 12000, '길이 말씀하시면 바로 줄여 드려요.']] },
  vintage: { work: 'cloth', sells: [['구제 셔츠', 10000, '세탁 다 해 둔 거예요. 거울 저기 있어요.'], ['구제 청바지', 20000, '이 색은 오래 입어야 나와요.']] },
  trim: { work: 'goods', sells: [['자개단추 한 봉', 4000, '단추만 바꿔도 새 옷 같아요.']] },
  dried: { work: 'dried', sells: [['돌김 한 봉', 5000, '하나 뜯어서 맛보고 가세요.'], ['볶은 땅콩 한 봉', 6000, '아침에 볶았어요. 아직 고소하죠?']] },
  candy: { work: 'goods', sells: [['전병 한 봉', 5000, '김 전병이 제일 잘 나가요.'], ['약과 한 봉', 6000, '달지 않고 쫀득해요.']] },
  banchan: { work: 'food', sells: [['낙지젓 한 통', 10000, '밥 한 그릇 뚝딱이에요. 맛보세요!'], ['깻잎장아찌 한 통', 7000, '우리 집에서 담근 거예요.']] },
  fruit: { work: 'fruit', sells: [['귤 한 바구니', 5000, '오늘 새벽에 들어왔어요.']] },
  yukhoe: { work: 'meat', sells: [] }, pancake: { work: 'food', sells: [] }, gimbap: { work: 'food', sells: [] }, donut: { work: 'food', sells: [] },
};
// Raw beef about 20,000 won a plate (kgosu.com/2026/10/blog-post_693.html, autumn 2026: 20,000 to 25,000). The twisted doughnut is an estimate.
export const YUKHOE = { name: '육회', unit: '한 접시', won: 20000, bites: 6 };
export const DONUT = { name: '찹쌀꽈배기', won: 1500, bites: 4 };
/** the thing merchant i shows today: the same on every device */
export const showing = (trade, i) => { const s = TRADES[trade]?.sells; return s?.length ? s[i % s.length] : null; };

/** the frame of a bay, stall or gate: local x along it, z to the front */
export const out = ([x, z, yaw], a, b) => [x + Math.cos(yaw) * a + Math.sin(yaw) * b, z - Math.sin(yaw) * a + Math.cos(yaw) * b];
// How far the lane is free in front of a wall: the rows of stalls stand close to the shops in places. [stalls, half as long, half as wide with the benches]
const ROWS = [[CARTS, 1.95, 1.17], [BEEF, 2.2, 1.16], [STALLS, 2.1, 1.65]];
export function room([x, z, yaw, w]) {
  let free = 9; const c = Math.cos(yaw), s = Math.sin(yaw);
  for (const [rows, hw, hd] of ROWS) for (const q of rows) if (Math.hypot(q[0] - x, q[1] - z) < 9) for (const a of [-hw, -hw / 2, 0, hw / 2, hw]) for (const b of [-hd, hd]) { const [px, pz] = out(q, a, b), X = px - x, Z = pz - z, A = c * X - s * Z, B = s * X + c * Z; if (Math.abs(A) < w / 2 + .1 && B > -2 && B < free) free = B; }
  return free;
}
const ROOM = new Map(BAYS.map(b => [b, room(b)]));
/** what lies in front of the wall: from x0 to x1, `deep` metres out: goods on tables, a flat rack on the wall where the lane is narrow, or nothing. The merchant stands in the rest of the bay (staffed) */
export function front(b) { const w = b[3], k = w / 4.3, free = ROOM.get(b) ?? 9; return { x0: -w / 2 + .16 * k, x1: w / 2 - 1.1 * k, deep: free > 1.75 ? .72 : free > .85 ? .26 : 0, man: w / 2 - .52 * k, staffed: free > 1.3 }; }
export function gateFrame({ a, b, out: o }) {
  let dx = b[0] - a[0], dz = b[1] - a[1]; const wide = Math.hypot(dx, dz); let yaw = Math.atan2(-dz, dx); if (Math.sin(yaw) * o[0] + Math.cos(yaw) * o[1] < 0) yaw += Math.PI;
  return { at: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, yaw], wide };
}
export const chance = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

// ---- the roof. Line of each lane from gate to gate (their ends stop at the kerb, as on the aerial picture), 5 m a piece, as wide as the lane is between its shop walls
export const LINES = [
  [[1763.4, -360], [1765.5, -360.6], [1786.7, -363.7], [1803.7, -366.1], [1837.5, -371.5], [1854.8, -374.1], [1868.2, -374.8], [1881.5, -375.3], [1930.3, -376.7], [1941.9, -377.2], [1965.7, -378.6], [1986, -380.2], [2017, -385.2], [2033.1, -387.9], [2049.9, -390.7]],
  [[2071.4, -362.8], [2067.7, -367.6], [2058, -380.1], [2049.9, -390.7], [2038.4, -404.5], [2027, -418.2], [2012.7, -435.3], [1982, -472], [1980.5, -473.8]],
  [[2023.5, -428], [2042, -429], [2050.5, -430.7], [2076, -431.2], [2100.5, -431.3]],
];
// the high roofs where the lanes meet, in place of their pieces there: [middle, sides (from corner i to i + 1) where a lane comes in, corners along the walls]
export const HALLS = [[[2044.5, -395], [0, 3, 8], [[2036.9, -386], [2035.8, -392.6], [2033.8, -392.2], [2035, -398.5], [2042.7, -404.8], [2046, -401], [2049.2, -397.1], [2052, -393.1], [2055.4, -388.5], [2047.3, -382.3], [2043.8, -386], [2040.6, -386.9]]], [[2023, -422], [0, 3, 6], [[2025.6, -409.9], [2033.1, -416.2], [2031.8, -417.8], [2034, -422.9], [2033.4, -432.7], [2023.3, -433.7], [2016.9, -435.6], [2011.1, -430.7], [2012, -424.6], [2015, -418.6], [2018, -419.4]]]];
const inside = (x, z, p) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return (a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0] ? !s : s; }, false);
/** [x, z, yaw, width] of every piece of the roof: local x along the lane */
export function roofs(long = 5) {
  const list = [];
  for (const line of LINES) {
    const at = []; for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1], line[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L)); for (let k = 0; k < n; k++) at.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } at.push(line.at(-1));
    let s = 0, next = long / 2; for (let i = 1; i < at.length; i++) {
      s += Math.hypot(at[i][0] - at[i - 1][0], at[i][1] - at[i - 1][1]); if (s < next) continue; next += long; const a = at[Math.max(0, i - 3)], b = at[Math.min(at.length - 1, i + 3)], yaw = Math.atan2(-(b[1] - a[1]), b[0] - a[0]), f = [...at[i], yaw]; let lo = -9, hi = 9;
      for (const w of BAYS) { const X = w[0] - f[0], Z = w[1] - f[1], A = Math.cos(yaw) * X - Math.sin(yaw) * Z, B = Math.sin(yaw) * X + Math.cos(yaw) * Z; if (Math.abs(A) > 5 || Math.abs(B) > 7.6 || Math.abs(B) < 2.2) continue; if (B > 0) hi = Math.min(hi, B); else lo = Math.max(lo, B); }
      if (lo < -8) lo = -4; if (hi > 8) hi = 4; list.push([...out(f, 0, (lo + hi) / 2), yaw, hi - lo + .3]);
    }
  }
  return list.filter(q => !HALLS.some(h => inside(q[0], q[1], h[2])));
}

/** ground filled by this market, for holdFloor() of floor.js: the lanes from front to front and the metres before every shop, up to the top of its board. h: metres over the street */
export function filled(x, z, h = 0) {
  if (h > 4.7 || x < 1750 || x > 2100 || z < -490 || z > -345) return false;
  return LINES.some(l => l.some((p, k) => { if (!k) return false; const [ax, az] = l[k - 1], dx = p[0] - ax, dz = p[1] - az, u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - ax - dx * u, z - az - dz * u) < 4.4; }))
    || BAYS.some(([a, b, yaw, w]) => { const dx = x - a, dz = z - b, c = Math.cos(yaw), s = Math.sin(yaw), f = dx * s + dz * c; return f > -.8 && f < 2 && Math.abs(dx * c - dz * s) < w / 2 + .15; });
}

// ---- people who stroll through: they keep to the free strip between the stalls in the middle and the goods in front of the shops
const near = (x, z, list) => list.reduce((m, [a, b]) => Math.min(m, Math.hypot(a - x, b - z)), 9);
/** strips one can walk along, at least 12 m long: { p: [[x, z], ...] one point a metre, side } free(x, z): no wall there. side: 1 left of the way, -1 right of it */
export function strips(free = () => true) {
  const goods = BAYS.flatMap(b => { const f = front(b), n = 6; return Array.from({ length: n + 1 }, (_, i) => out(b, b[3] * (i / n - .5), f.deep ? f.deep + .1 : 0)); }), list = [];
  for (const line of LINES) for (const side of [1, -1]) {
    let run = []; const end = () => { if (run.length > 12) list.push({ p: run, side }); run = []; };
    for (let i = 1; i < line.length; i++) {
      const [ax, az] = line[i - 1], [bx, bz] = line[i], L = Math.hypot(bx - ax, bz - az), n = Math.round(L), dx = (bx - ax) / L, dz = (bz - az) / L;
      for (let k = i > 1 ? 1 : 0; k <= n; k++) {
        // the strip starts 1.55 m from the middle (backs of the people on the benches): the first place further out with .5 m to the goods
        const at = o => [ax + dx * L * k / n + dz * o * side, az + dz * L * k / n - dx * o * side]; let best = null;
        for (let o = 1.6; o < 2.5; o += .15) { const p = at(o), d = near(p[0], p[1], goods); if (d > .5 && free(p[0], p[1]) && (!best || Math.min(d, o - 1.1) > best.d)) best = { p, d: Math.min(d, o - 1.1) }; }
        if (best) run.push(best.p); else end();
      }
    }
    end();
  }
  return list;
}
/** stroller i of n at t seconds of the clock everybody shares: up and down one strip, with a stop now and then. { x, z, yaw, walk } (standing: looks at a stall or a shop) */
export function stroll(S, i, t) {
  const s = S[Math.floor(chance(i, 21) * S.length)], v = .7 + .4 * chance(i, 22), every = 15 + 14 * chance(i, 23), stop = 2 + 5 * chance(i, 24), L = s.p.length - 1.001, T = t + 997 * chance(i, 25), c = T % every, walk = c < every - stop;
  const m = (Math.floor(T / every) * (every - stop) + Math.min(c, every - stop)) * v, u = m % (2 * L), back = u > L, a = back ? 2 * L - u : u, k = Math.floor(a), f = a - k, [p, q] = [s.p[k], s.p[k + 1]], dx = (q[0] - p[0]) * (back ? -1 : 1), dz = (q[1] - p[1]) * (back ? -1 : 1);
  // keeps to the right of the strip, so that two who meet pass; at the ends the two sides run together
  const D = Math.hypot(dx, dz) || 1, o = (.2 + .12 * chance(i, 26)) * Math.min(1, a / 2, (L - a) / 2), side = Math.atan2(dx, dz) + (chance(i, Math.floor(T / every)) < .5 ? 1 : -1) * Math.PI / 2;
  return { x: p[0] + (q[0] - p[0]) * f - dz / D * o, z: p[1] + (q[1] - p[1]) * f + dx / D * o, yaw: walk ? Math.atan2(dx, dz) : side, walk };
}
