// The main beaches of the west coast: Eurwangni, Mallipo, Daecheon, Byeonsan. Format: public/beach/index.js.
//   Shore lines: OpenStreetMap contributors (ODbL), via Overture Maps 2026-11-18, simplified to 3 m, walked southwards with the sea on the right.
//   Seasons of 2026: Eurwangni 20 June to 6 September, Mallipo and Daecheon 4 July to 23 August, Byeonsan 3 July to 18 August.
//   Documented: Daecheon's sand is ground shell, Mallipo's coarse and clean, red parasols stand on Mallipo (segye.com, 25 July 2020), and surf
//   schools stand at its north half. Estimates: colours elsewhere, number and place of every row, tower and rope, and who puts up a tent.
// Behind Daecheon's south end the walk is only 26 m from the water, so its rows stand close to the sea.
// What only one of them has (rail, tower, lighthouse, straw shades) stands all year: public/props-ext/west-coast/.
export const SITES = [
  {
    id: 'eurwangni', name: '을왕리해수욕장', at: [126.3714, 37.4463], r: 900, sand: 'tan', open: ['06-20', '09-06'], hours: [9, 18], people: 1,
    line: [[126.36968, 37.44842], [126.37014, 37.44851], [126.3706, 37.44838], [126.37118, 37.44801], [126.37166, 37.44753], [126.37184, 37.44722], [126.37196, 37.44688], [126.372, 37.44596], [126.37152, 37.44434]],
    rows: [
      { a: 130, b: 250, back: 26, ranks: 2, gap: 4, kind: 'mat', colors: [0x2f6fb0, 0xd9574a, 0xe8c547] },
      { a: 110, b: 260, back: 48, ranks: 2, gap: 6, kind: 'tent', colors: [0x4f8a5b, 0xc9b27a, 0x5a7fa8, 0xd98a4a] },
      { a: 330, b: 480, back: 44, ranks: 2, gap: 6, kind: 'tent', colors: [0x5a7fa8, 0xc9b27a, 0x8a4f5b] },
    ],
    swim: [{ a: 120, b: 470, out: 70 }], towers: [190, 390],
    keep: [[126.37262, 37.4463, 7], [126.37034, 37.44838, 16], [126.372777, 37.44702, 30]],
  },
  {
    id: 'mallipo', name: '만리포해수욕장', at: [126.1415, 36.7875], r: 1500, sand: 'pale', open: ['07-04', '08-23'], hours: [9, 18], people: 1,
    line: [[126.14565, 36.79423], [126.14607, 36.79389], [126.1462, 36.79348], [126.14625, 36.79265], [126.14559, 36.79118], [126.14485, 36.7898], [126.14238, 36.78656], [126.14073, 36.78524], [126.13917, 36.78426], [126.1371, 36.78354], [126.13571, 36.78341], [126.13434, 36.78371], [126.13354, 36.78418]],
    rows: [
      { a: 850, b: 1130, back: 34, ranks: 3, gap: 4.5, kind: 'bed', colors: [0xc8322b] },
      { a: 1160, b: 1290, back: 44, ranks: 2, gap: 6, kind: 'tent', colors: [0x5a7fa8, 0xc9b27a, 0x4f8a5b] },
    ],
    swim: [{ a: 830, b: 1300, out: 90 }], towers: [880, 1070, 1260],
    surf: [{ a: 420, b: 760, months: [4, 5, 6, 7, 8, 9, 10, 11] }],
    keep: [[126.14478, 36.78848, 8], [126.14524, 36.7893, 8]],
  },
  {
    id: 'daecheon', name: '대천해수욕장', at: [126.5112, 36.3133], r: 1900, sand: 'white', open: ['07-04', '08-23'], hours: [9, 18], people: 1.6,
    line: [[126.50438, 36.32253], [126.50559, 36.3211], [126.50637, 36.31996], [126.50695, 36.31897], [126.50789, 36.31696], [126.50843, 36.31601], [126.51017, 36.31422], [126.51114, 36.31309], [126.51404, 36.30898], [126.51492, 36.30742], [126.51718, 36.3025], [126.51781, 36.30138], [126.51788, 36.30115], [126.51787, 36.30061]],
    rows: [
      { a: 330, b: 520, back: 22, ranks: 2, gap: 4, kind: 'bed', colors: [0x2f6fb0, 0xf0ede2] },
      { a: 940, b: 1150, back: 26, ranks: 2, gap: 4, kind: 'bed', colors: [0xe8a33a, 0xf0ede2] },
      { a: 1380, b: 1540, back: 26, ranks: 2, gap: 4, kind: 'mat', colors: [0xd9574a, 0x3a8fb0, 0xe8c547] },
      { a: 2040, b: 2360, back: 14, ranks: 2, gap: 4, kind: 'bed', colors: [0x2f6fb0, 0xd9574a, 0xf0ede2] },
    ],
    swim: [{ a: 310, b: 560, out: 90 }, { a: 920, b: 1560, out: 100 }, { a: 2000, b: 2420, out: 100 }],
    towers: [360, 520, 960, 1160, 1360, 1540, 2040, 2210, 2380],
    keep: [[126.51645, 36.30515, 36]],
  },
  {
    id: 'byeonsan', name: '변산해수욕장', at: [126.5297, 35.6797], r: 1000, sand: 'pale', open: ['07-03', '08-18'], hours: [9, 18], people: .7,
    line: [[126.53086, 35.68188], [126.53069, 35.68141], [126.53037, 35.68083], [126.52928, 35.67853], [126.52874, 35.67783], [126.52784, 35.67694]],
    rows: [{ a: 150, b: 420, back: 24, ranks: 1, gap: 6, kind: 'mat', colors: [0xe8c547, 0x3a8fb0, 0xd9574a] }],
    swim: [{ a: 130, b: 440, out: 80 }], towers: [180, 380],
    keep: [[126.53035, 35.67866, 34]],
  },
];
