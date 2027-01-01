// The motor racing circuits and kart tracks outside Seoul that the game builds: which ways and buildings of OpenStreetMap they are made of, and the published figures.
// SOURCES of the figures (read 29 December 2026):
//   Yeongam   3.045 km and 11 corners, whole course 5.615 km and 18 corners: Wikipedia "Korea International Circuit". Width 11 m: tag of the way.
//             Kart track 1.2 km long, 8 to 12 m wide: bobaedream.co.kr bbstory 271 on its opening
//   Inje      3.908 km, 13 to 15 m wide, 19 corners: Korea Tourism Organization, leisure 2018223 (Wikipedia counts 20)
//   Taebaek   2.5 km, longest straight 900 m, 6 corners, 11 marshal posts, 32 pits, 3,200 seats: Korea Tourism Organization, leisure 3072028 (Wikipedia counts 10 corners)
//   Yongin    4.346 km, 16 corners, 11 to 15 m wide: hyundai-n.com calendar of the N cup, round 4; the bridge: sidae.com 2016031210198097188
//   Paju      all courses together 1.2 km, 8 to 11 m wide, 12 corners and 2 hairpins, straight 230 m: Korea Tourism Organization, leisure 3023366
// ESTIMATED: the width of Taebaek, of all pit lanes and links, where the start line lies (the map has it only for the long course of Yeongam),
//   and the height and roof of a stand where the map has none.
// Names are those of the place. No sponsor or operator is named.

/** ways: course = one closed loop in driving order; pit = pit lane; paths = other asphalt [way, width]. start: way of the building in front of which the start line lies */
export const SITES = [
  {
    id: 'yeongam', name: '영암 국제 서킷', box: [126.402, 34.722, 126.432, 34.746],
    tracks: [
      { id: 'yeongam', kind: 'car', name: '영암 국제 서킷', course: [234764328], pit: 234768719, start: 234773074, km: 3.045, corners: 11, width: 11 },
      { id: 'yeongam-kart', kind: 'kart', name: '영암 카트 경기장', course: [655729838], km: 1.2, corners: null, width: 10 },
    ],
    paths: [[234764539, 11], [234764658, 11], [816544779, 11], [234767156, 6], [1291666918, 6], [308672340, 6], [308672341, 6], [655729839, 6], [655729840, 6], [655729841, 6]],
    stands: [234773345, 234773685, 234774941, 234872100, 234953547, 234953723, 234953736, 234953737, 234954160, 234954163, 234954838, 234954839, 234954840, 234954900, 234955088, 234955473, 234955474, 234955475, 234955708, 234955709, 234955710, 236236614, 236236616, 236254489, 236254947],
    garages: [234773074, 236254488],
  },
  {
    id: 'inje', name: '인제 서킷', box: [128.27, 37.985, 128.31, 38.02],
    tracks: [{ id: 'inje', kind: 'car', name: '인제 서킷', course: [651693293], pit: 677355827, start: 826321353, km: 3.908, corners: 19, width: 14 }],
    paths: [[677355824, 12], [677355825, 12], [677355826, 12]],
    stands: [827519065], garages: [826321354],
  },
  {
    id: 'taebaek', name: '태백 서킷', box: [128.99, 37.07, 129.03, 37.10],
    tracks: [{ id: 'taebaek', kind: 'car', name: '태백 서킷', course: [240211101], pit: 826496123, start: 826496128, km: 2.5, corners: 6, width: 12, guess: ['width'] }],
    paths: [], stands: [], garages: [826496124],
  },
  {
    id: 'yongin', name: '용인 서킷', box: [127.19, 37.285, 127.22, 37.305],
    tracks: [{ id: 'yongin', kind: 'car', name: '용인 서킷', course: [240199084, 671420801, 671420803, 671420804], pit: 450059011, start: 614628802, bridge: 671420804, km: 4.346, corners: 16, width: 13 }],
    paths: [[240200573, 11], [885331161, 11], [885331162, 11]],
    stands: [614543473], garages: [614628802],
  },
  {
    id: 'paju', name: '파주 카트 경기장', box: [126.868, 37.933, 126.879, 37.941],
    tracks: [{ id: 'paju', kind: 'kart', name: '파주 카트 경기장', course: [826504645], km: 1.2, corners: 14, width: 8 }],
    paths: [[826504646, 8], [826504647, 8]], stands: [], garages: [],
  },
];
