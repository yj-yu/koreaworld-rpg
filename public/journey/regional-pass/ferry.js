// Yeosu City's passenger port register, snapshot labelled 20230919, unrestricted reuse.
// https://www.data.go.kr/data/15039994/fileData.do
// Calls selected in outbound order from the municipal ferry guide.
// https://m.yeosu.go.kr/tour/information/trafficinfo/traffic/ship/
// These are game checkpoints, not a complete service pattern. Some calls depend on the day.
// Source IDs, coordinate checks and offline verification in tests/regional-pass-ferry.mjs.
const source = 'Yeosu City, data.go.kr';
const yeosu = ['여수항', 'Yeosu Port', 34.738467, 127.732607];

// Dry road arrivals from ../islands/piers.js (OSM via Overture, ODbL,
// ESA WorldCover, CC BY 4.0). Keep the municipal checkpoints intact.
// Only these landings fall outside their checkpoint's 120 m radius.
const yeosuLanding = [34.738976, 127.737004];

export const routes = [
  {
    id: 'ferry-nangdo', name: '낭도에서 꽃섬 하화도까지',
    landings: { 3: [34.5982539, 127.6035138] },
    en: 'Nangdo to the flower island of Hahwado', source,
    stops: [
      ['낭도', 'Nangdo', 34.605533, 127.538539],
      ['사도', 'Sado', 34.592723, 127.555818],
      ['추도', 'Chudo', 34.593103, 127.566955],
      ['상화도', 'Sanghwado', 34.596601, 127.603455],
      ['하화도', 'Hahwado', 34.594624, 127.618948],
    ],
  },
  {
    id: 'ferry-hamgumi', name: '여수에서 개도를 거쳐 함구미로',
    landings: { 0: yeosuLanding },
    en: 'Yeosu to Hamgumi via Gaedo', source,
    stops: [
      yeosu,
      ['제도', 'Jedo', 34.595857, 127.655064],
      ['개도 화산', 'Hwasan, Gaedo', 34.580096, 127.670687],
      ['자봉도', 'Jabongdo', 34.587953, 127.685155],
      ['금오도 송고', 'Songgo, Geumodo', 34.549315, 127.727827],
      ['금오도 함구미', 'Hamgumi, Geumodo', 34.537743, 127.709627],
    ],
  },
  {
    id: 'ferry-yeondo', name: '금오도 동쪽 포구에서 연도까지',
    en: 'Eastern Geumodo harbours to Yeondo', source,
    stops: [
      ['금오도 여천', 'Yeocheon, Geumodo', 34.550298, 127.752451],
      ['금오도 유송', 'Yusong, Geumodo', 34.535596, 127.762047],
      ['금오도 우학', 'Uhak, Geumodo', 34.508703, 127.770621],
      ['안도', 'Ando', 34.489541, 127.803098],
      ['서고지', 'Seogoji', 34.476818, 127.796361],
      ['연도 역포', 'Yeokpo, Yeondo', 34.452801, 127.803314],
    ],
  },
  {
    id: 'ferry-geomundo', name: '여수에서 손죽도와 초도를 지나 거문도로',
    landings: { 0: yeosuLanding, 5: [34.027869, 127.310682] },
    en: 'Yeosu to Geomundo via Sonjukdo and Chodo', source,
    stops: [
      yeosu,
      ['손죽도', 'Sonjukdo', 34.290251, 127.361101],
      ['초도 대동', 'Daedong, Chodo', 34.241732, 127.244189],
      ['동도', 'Dongdo', 34.047646, 127.311624],
      ['서도', 'Seodo', 34.045317, 127.294847],
      ['거문도', 'Geomundo', 34.027576, 127.308829],
    ],
  },
];
