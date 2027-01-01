// approach and walk are meters, speed is cm/s. Crossing the bus threshold
// takes 3 s, finding a place on the connecting platform takes another 5 s.
// A contact window is the interval in which an encounter can begin.
function path(approach, speed, stop, walk, window, lengths, transfer = null) {
  const [open, close] = window;
  const [together, alone] = lengths;
  return { approach, speed, stop, walk, open, close, together, alone, transfer };
}

function link(name, meters, reference, interval, ride) {
  return { name, meters, reference, interval, ride };
}

export const paths = [
  [
    path(20, 125, 0, 135, [380, 500], [360, 240]),
    path(0, 110, 1, 95, [840, 960], [600, 300],
      link(['골목극장', 'Alley theatre'], 88, 475, 480, 280)),
    path(0, 140, 2, 168, [610, 660], [270, 300])
  ],
  [
    path(27, 115, 0, 76, [315, 410], [500, 220]),
    path(0, 130, 1, 140, [910, 1050], [330, 180],
      link(['장식품 상가', 'Trimmings arcade'], 91, 420, 540, 325)),
    path(0, 100, 2, 110, [540, 700], [180, 360])
  ],
  [
    path(29, 125, 1, 121, [960, 1110], [480, 180],
      link(['가죽 창고', 'Leather storehouse'], 110, 580, 520, 290)),
    path(0, 115, 0, 179, [320, 390], [270, 320]),
    path(0, 100, 2, 190, [1200, 1370], [540, 390],
      link(['동네 공방', 'Neighborhood studio'], 78, 690, 420, 375))
  ],
  [
    path(18, 90, 0, 115, [455, 555], [380, 280]),
    path(0, 120, 1, 74, [970, 1140], [240, 330],
      link(['서점 뒷길', 'Bookshop lane'], 168, 630, 600, 315)),
    path(0, 115, 2, 185, [810, 870], [310, 250])
  ],
  [
    path(36, 140, 0, 224, [445, 560], [570, 240]),
    path(0, 130, 2, 126, [1080, 1180], [400, 390],
      link(['인화실 앞', 'Photo lab'], 117, 675, 420, 340)),
    path(0, 95, 1, 175, [515, 590], [230, 300])
  ],
  [
    path(22, 125, 1, 92, [1010, 1100], [360, 150],
      link(['저녁 합주실', 'Evening ensemble'], 82, 575, 720, 355)),
    path(0, 155, 0, 180, [360, 390], [440, 260]),
    path(0, 110, 2, 125, [805, 895], [330, 270])
  ],
  [
    path(26, 100, 2, 115, [830, 945], [220, 180]),
    path(0, 120, 1, 96, [930, 1090], [540, 360],
      link(['자전거 작업실', 'Cycle workshop'], 105, 565, 600, 270)),
    path(0, 130, 0, 155, [410, 490], [200, 240])
  ],
  [
    path(35, 135, 0, 145, [450, 570], [600, 280]),
    path(0, 120, 1, 64, [1010, 1140], [360, 390],
      link(['심야 신문사', 'Night newsroom'], 90, 580, 900, 335)),
    path(0, 105, 2, 84, [720, 790], [210, 330])
  ]
];
