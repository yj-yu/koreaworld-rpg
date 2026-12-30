// Beaches of the south coast, Pohang and Ulsan. How a row is written: public/beach/index.js.
//   Lines from data/osm-beaches.json (OpenStreetMap, ODbL). Sources of the seasons: Manseongni and Sinji lie in the season of 10 July to
//   23 August 2026 of all 52 beaches of the province (go.seoul.co.kr, 3 July 2026), Sinji 11 July to 17 August; Yeongildae 12 July to 24 August
//   2025; Sangju 5 July to 18 August 2024; Jinha from 26 June 2026, 10 to 19 h, parasols free of charge. The days of Hakdong and the last day of
//   Jinha are estimates, and so are all stretches, ranks, colours, towers, ropes and numbers of people.
export const SITES = [
  {
    // a crescent under a dense grove of pines: parasols in the middle, shelters at the edge of the trees, the jetty at its west end
    id: 'sangju', name: '상주은모래비치', at: [127.9889, 34.7203], r: 800, sand: 'white', open: ['07-05', '08-18'], hours: [9, 18],
    line: [[127.98597, 34.71945], [127.98633, 34.7197], [127.98703, 34.72], [127.98742, 34.72015], [127.9881, 34.72032], [127.98894, 34.72041], [127.98989, 34.72039], [127.99059, 34.72026], [127.99112, 34.72011], [127.99183, 34.71989], [127.9922, 34.71964]],
    rows: [{ a: 130, b: 250, back: 14, ranks: 3, gap: 3.4, kind: 'mat', colors: [0x2f6fb3] }, { a: 280, b: 420, back: 14, ranks: 3, gap: 3.4, kind: 'mat', colors: [0xd9483b, 0xf0c23c] }, { a: 120, b: 440, back: 40, ranks: 1, gap: 7, kind: 'tent' }],
    swim: [{ a: 110, b: 460, out: 70 }], towers: [190, 370], people: .7,
  },
  {
    // fist sized dark pebbles, steep at the water. The south end belongs to the tour boats
    id: 'hakdong', name: '학동흑진주몽돌해변', at: [128.6414, 34.7743], r: 850, sand: 'pebble', bed: .05, open: ['07-04', '08-23'], hours: [9, 18],
    line: [[128.63907, 34.76912], [128.63923, 34.76981], [128.63941, 34.77025], [128.63963, 34.7708], [128.63988, 34.77144], [128.64032, 34.77242], [128.64048, 34.77276], [128.64061, 34.77305], [128.64092, 34.77358], [128.64148, 34.77443], [128.64189, 34.77502], [128.64218, 34.77537], [128.64269, 34.77599], [128.64324, 34.77651], [128.64381, 34.77699], [128.64422, 34.77733]],
    rows: [{ a: 560, b: 700, back: 12, ranks: 2, gap: 3.6, kind: 'mat', colors: [0x2f6fb3] }, { a: 740, b: 900, back: 8, ranks: 1, gap: 3.6, kind: 'mat', colors: [0xf0c23c, 0xd9483b] }],
    swim: [{ a: 550, b: 910, out: 45 }], towers: [640, 830], people: .5, keep: [[128.6404, 34.7727, 30]],
  },
  {
    // black sand, known for lying on it: mats more than loungers
    id: 'manseongni', name: '만성리검은모래해변', at: [127.7455, 34.7782], r: 750, sand: 'black', open: ['07-10', '08-23'], hours: [10, 18],
    line: [[127.74549, 34.77516], [127.74536, 34.77538], [127.7453, 34.7757], [127.74526, 34.77618], [127.74528, 34.77681], [127.74548, 34.77791], [127.74566, 34.77861], [127.74609, 34.7793], [127.74654, 34.77996], [127.74691, 34.78036], [127.74758, 34.78079]],
    rows: [{ a: 140, b: 280, back: 10, ranks: 2, gap: 3.4, kind: 'mat', colors: [0xd9483b] }, { a: 310, b: 450, back: 10, ranks: 2, gap: 3.4, kind: 'mat', colors: [0x2f9c8a, 0xf0c23c] }],
    swim: [{ a: 130, b: 460, out: 50 }], towers: [210, 380], people: .5,
  },
  {
    // 2.3 km long and flat, a wide belt of pines behind. The bathing is in the middle, boards to the east of it
    id: 'sinji', name: '신지명사십리해수욕장', at: [126.8170, 34.3271], r: 1450, sand: 'pale', bed: .012, open: ['07-11', '08-17'], hours: [9, 18],
    line: [[126.80477, 34.32624], [126.8081, 34.32666], [126.81079, 34.32693], [126.81333, 34.3271], [126.81466, 34.32712], [126.81596, 34.32718], [126.81669, 34.32714], [126.81959, 34.32701], [126.82089, 34.32695], [126.82265, 34.32678], [126.82393, 34.32668], [126.82573, 34.32647], [126.82829, 34.32591], [126.82958, 34.32556], [126.83027, 34.32528]],
    rows: [{ a: 850, b: 950, back: 16, ranks: 3, gap: 3.6, kind: 'mat', colors: [0x2f6fb3] }, { a: 980, b: 1120, back: 18, ranks: 3, gap: 3.6, kind: 'bed', colors: [0xe07b39] }, { a: 1160, b: 1300, back: 18, ranks: 3, gap: 3.6, kind: 'mat', colors: [0x2f9c8a] }],
    swim: [{ a: 830, b: 1320, out: 90 }], towers: [890, 1050, 1240], people: .6, surf: [{ a: 1420, b: 1640, months: [6, 7, 8, 9], kind: 'sup' }],
  },
  {
    // the beach of the city, with the pavilion on piles at its north end
    id: 'yeongildae', name: '영일대해수욕장', at: [129.3788, 36.0565], r: 900, sand: 'tan', open: ['07-12', '08-24'], hours: [9, 18],
    line: [[129.37875, 36.0521], [129.37853, 36.05436], [129.37847, 36.05489], [129.3785, 36.05544], [129.37877, 36.05665], [129.37907, 36.05746], [129.3795, 36.05848], [129.37989, 36.05913], [129.38014, 36.05978], [129.3806, 36.0605], [129.38086, 36.06096]],
    rows: [{ a: 190, b: 330, back: 16, ranks: 3, gap: 3.4, kind: 'bed', colors: [0xd9483b] }, { a: 370, b: 500, back: 16, ranks: 3, gap: 3.4, kind: 'mat', colors: [0x2f6fb3] }, { a: 540, b: 670, back: 16, ranks: 3, gap: 3.4, kind: 'mat', colors: [0xf0c23c] }],
    swim: [{ a: 180, b: 690, out: 70 }], towers: [260, 430, 610], people: .9,
  },
  {
    // two arcs that meet at the bar to Myeongseondo. Boards and sails keep to the south one
    id: 'jinha', name: '진하해수욕장', at: [129.3466, 35.3845], r: 950, sand: 'pale', open: ['06-26', '08-31'], hours: [10, 19],
    line: [[129.34469, 35.37935], [129.34485, 35.38042], [129.34519, 35.38175], [129.34557, 35.38273], [129.34601, 35.38352], [129.34656, 35.38415], [129.34765, 35.38519], [129.34804, 35.3855], [129.3482, 35.3856], [129.34786, 35.38588], [129.34728, 35.38658], [129.34696, 35.38741], [129.34687, 35.38811]],
    rows: [{ a: 420, b: 540, back: 8, ranks: 2, gap: 3.6, kind: 'mat', colors: [0x2f6fb3] }, { a: 575, b: 665, back: 8, ranks: 2, gap: 3.6, kind: 'mat', colors: [0xf0c23c] }, { a: 685, b: 755, back: 12, ranks: 3, gap: 3.6, kind: 'mat', colors: [0xd9483b] }, { a: 815, b: 895, back: 9, ranks: 2, gap: 3.6, kind: 'mat', colors: [0x2f9c8a] }],
    swim: [{ a: 410, b: 700, out: 70 }, { a: 810, b: 960, out: 50 }], towers: [480, 630, 870], people: .7,
    surf: [{ a: 90, b: 330, months: [4, 5, 6, 7, 8, 9, 10, 11], kind: 'surf' }], keep: [[129.347736, 35.38568, 14]],
  },
];
