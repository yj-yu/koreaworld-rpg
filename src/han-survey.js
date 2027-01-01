// Road decks of Han bridges at their surveyed heights: [station along the axis, height] in metres, from one end of the slab to the other.
// Median A2 lane heights of the NGII HD map (KOGL Type 1), every 10 m, thinned to about 10 cm. scripts/build-han-bridges.mjs takes both ends
// from here, public/nature/han-bridge.js repeats the rows.
// 한강 다리 상판의 실측 높이: [축을 따라 잰 거리, 높이].
export const surveyed = {
  0: [[-22,27.79],[30,28.17],[330,31.34],[410,31.99],[520,32.48],[650,32.42],[780,31.63],[1110,28.22],[1240,27.32],[1310,26.27],[1391,23.3]], // Banghwa
  2: [[-73,21.34],[100,23.93],[200,25.31],[340,27.48],[430,28.53],[510,29.09],[590,29.14],[720,28.41],[1000,25.65],[1050,25.06],[1079,24.87]], // Gayang
  3: [[6,28.1],[45,28.4],[194,29.35],[297,30.1],[380,30.55],[460,30.8],[540,30.8],[640,30.5],[800,29.6],[979,28.5],[1048,28.1],[1204,27.25]], // World Cup. Surveyed from 194 to 297 and from 979 on, a smooth crest between them and the way down to the south are estimates
  4: [[-12,25.0],[90,25.68],[220,26.28],[440,27.24],[530,27.8],[600,27.99],[970,26.3],[1206,25.12]], // Seongsan
  5: [[-40,18.66],[290,19.68],[360,19.71],[860,19.01],[910,18.7],[981,17.88]], // Yanghwa
  7: [[-92,18.35],[100,20.55],[170,21.25],[290,22.27],[410,23.04],[530,23.6],[650,23.91],[890,24.05]], // Seogang
  12: [[-42,26.63],[1077,25.52]], // Dongjak
  13: [[129,24.3],[330,20.95],[600,22.45],[1000,24.6],[1100,25.2],[1142,25.45]], // Banpo. The south end keeps the height of the approaches over Olympic-daero, surveyed from 330 on
  17: [[-53,25.21],[-30,25.25],[390,23.3],[490,22.84],[828,21.53]], // Yeongdong
  18: [[4,34.9],[50,36],[90,37],[113,37.4],[150,37.2],[200,37],[890,37],[920,37.4],[960,37.5],[1006,37.55]], // Cheongdam. Between 4, the surveyed height of the viaducts there, and 113 an estimate
  19: [[114,24.77],[410,25.47],[600,25.61],[860,25.34],[1142,24.53]], // Jamsil
  21: [[15,25.32],[170,25.77],[250,26.4],[330,27.37],[450,29.48],[520,30.21],[570,30.41],[610,30.26],[680,29.52],[820,27.13],[960,25.45],[1150,24.31],[1214,24.32]], // Olympic
  22: [[252,23.72],[410,24.09],[540,24.21],[670,24.21],[870,23.88],[1120,23.07],[1150,22.75],[1187,21.96]], // Cheonho
  23: [[204,25.34],[300,25.81],[410,26.16],[490,26.26],[590,26.19],[760,25.72],[900,25.13],[940,25.17],[990,25.02],[1030,24.63],[1050,24.03],[1068,23.66]], // Gwangjin
  24: [[148,30.5],[180,30.81],[240,31.4],[340,32.37],[440,33.35],[540,34.2],[610,34.55],[680,34.7],[760,34.45],[860,33.4],[960,31.5],[1060,28.4],[1140,25],[1200,21.6]], // Guri Amsa. Surveyed up to 530. The crest and the way down are estimates: the map of the game ends at the north bank, where the real approach stays high
  25: [[280,31.29],[320,31.55],[420,32],[520,32.54],[600,32.92],[640,33.1],[700,33.2],[740,33.12],[800,32.75],[860,32.47],[940,32.07],[1060,31.5],[1140,31.13],[1200,30.75],[1240,29.6],[1300,26.7],[1360,23.3],[1385,22.3]], // Gangdong. Surveyed up to 1200, then an estimated way down to the ground at the end of the map (the real expressway comes down 350 m further on)
};
// The lower road of a double bridge. Jamsu rises near the north bank so that boats pass (13.7 m at the top). The landing in the south keeps its place on the bank of the game.
// 아래층 도로: 잠수교는 배가 지나도록 북쪽이 솟아 있다.
export const surveyedLower = {
  13: [[192,4.5],[250,7],[655,7],[675,7.45],[695,8.3],[715,9.4],[770,12.6],[785,13.3],[800,13.7],[825,13.7],[840,13.2],[860,12.1],[905,9.4],[930,8.2],[950,7.3],[965,7],[1069,7],[1107,7.5]], // Jamsu
};
// Roadways of a bridge that carries more than two, in order across the deck. in and out: the yellow line at the inner edge and the last white line,
// offsets from the axis by station. n: lanes from the first station to the last. Surveyed (NGII HD map, B2 501, 503 and 505) from 200 to 1300.
// 강동대교는 차도가 셋이다. 서쪽 4차로, 가운데 2차로, 동쪽 3차로(남단은 4차로).
export const roadways = {
  // Dongjak. Distances from the midpoint between the two B2 yellow
  // lines. The fourth lane merges into the three through lanes at different
  // stations. A4 sidewalks 715001, 715002, 715003 and 715007 place
  // the outside edges. B2 safety markings 715038, 715096 and 715097
  // separate the east parking aisle from the northbound lanes.
  // Cafe centres and half widths fit OpenStreetMap ways
  // 299765718 and 299765717 in c_0_13. Coordinates relative to the deck.
  // For each old map point [x,z], follow the three through lanes unless
  // a third value gives the offset of a ramp, measured or estimated at
  // the fork. The optional 4th value is the width of a parking aisle.
  12: [
    { in: [[-42,-6.8]], out: [[-42,-24.9],[-23,-20],[-8,-20],[5,-22.5],[38.6,-23.1],[76,-17.06]], n: [[-42,4],[76,3]],
      edge: [[-42,38.93],[40,38.69],[55,35.5],[77,29.32],[95,24.25],[112,20]], cafe: [29,50,10.1,6.9],
      links: [[430,5717],[447,5627,-11.37],[440,5668],[422,5754],[226,6669],[214,6716],
        [204,6767],[195,6713,-29.55,3.7],[178,6793,-29]] },
    { in: [[-42,6.73]], out: [[-42,25.56],[-23,20.72],[76,20.72],[112,17.05]], n: [[-42,4],[112,3]],
      edge: [[-42,38.7],[42.5,38.6],[55,35.82],[77,29.68],[95,24.52],[112,20]], cafe: [40.3,51.3,8.5,6.5],
      links: [[464,5666,11.5],[446,5755],[470,5624,10.25],[354,6186],[254,6647],[243,6694],
        [235,6721],[225,6763],[222,6804],[241,6797,28.8,3.7],[250,6735,28.65,3.7]] },
  ],
  25: [
    { in: [[272,-15.7],[1200,-8.9],[1393,-7.5]], out: [[272,-30.15],[1200,-23.35],[1393,-21.95]], n: [[272,4]] },
    { in: [[272,3.75],[1200,-.2],[1393,-1]], out: [[272,10.65],[1200,6.7],[1393,5.9]], n: [[272,2]] },
    { in: [[272,16.2],[1200,12.4],[1393,11.6]], out: [[272,30],[460,29.23],[540,25.48],[1200,22.6],[1393,21.8]], n: [[272,4],[460,3]] },
  ],
};
