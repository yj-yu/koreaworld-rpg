// Regional Pass journeys, not timetables. Station coordinates are the
// existing RAIL_DATA points (OSM contributors, ODbL / Wikidata, CC0).
// The route test checks the named line and both stations against that
// source. Keep the large nationwide station index off the bus screen.
const stations = {
  gangneung: ['강릉', 'Gangneung', 37.76402, 128.89927],
  donghae: ['동해', 'Donghae', 37.49798, 129.12276],
  jinbu: ['진부', 'Jinbu', 37.6425, 128.57472],
  pyeongchang: ['평창', 'Pyeongchang', 37.56222, 128.43],
  chungju: ['충주', 'Chungju', 36.97607, 127.90878],
  osong: ['오송', 'Osong', 36.6203, 127.3275],
  daegu: ['동대구역', 'Dongdaegu', 35.88059, 128.62807],
  busan: ['부산역', 'Busan', 35.11613, 129.03998],
  miryang: ['밀양', 'Miryang', 35.47343, 128.77099],
  sangdong: ['상동', 'Sangdong', 35.55556, 128.76056],
  mulgeum: ['물금', 'Mulgeum', 35.30715, 128.98537],
  wondong: ['원동', 'Wondong', 35.36265, 128.92027],
  masan: ['마산', 'Masan', 35.2359, 128.57728],
  banseong: ['반성', 'Banseong', 35.17472, 128.25806],
  jinju: ['진주', 'Jinju', 35.15135, 128.1243],
  suncheon: ['순천', 'Suncheon', 34.94569, 127.50188]
};

const lines = {
  'ktx-gangneung': ['KTX 강릉선', 'Gangneung KTX'],
  'ktx-gangneung-donghae': ['KTX 동해행 노선', 'Donghae KTX'],
  'ktx-gyeongjeon': ['KTX 경전선', 'Gyeongjeon KTX'],
  'chungbuk': ['충북선', 'Chungbuk'],
  'gyeongbu': ['경부선', 'Gyeongbu'],
  'gyeongjeon-east': ['경전선', 'Gyeongjeon']
};

// IDs identify an ordered journey in saves. Never change the sequence of
// an existing ID. The long crossings start with another complete bus line.
// Only the two rail endpoints are mandatory, so a non-stop train works too.
const journeys = [
  ['highlands', 'gangneung', 'pyeongchang', 'ktx-gangneung', 'pyeongchang-183'],
  ['memorial', 'donghae', 'jinbu', 'ktx-gangneung-donghae', 'pyeongchang-211'],
  ['parks', 'chungju', 'osong', 'chungbuk', 'cheongju-500'],
  ['market', 'daegu', 'miryang', 'gyeongbu', 'miryang-6-1'],
  ['village', 'busan', 'miryang', 'gyeongbu', 'miryang-4-toero-3'],
  ['pavilion', 'masan', 'miryang', 'ktx-gyeongjeon', 'miryang-susan-2'],
  ['museum', 'busan', 'mulgeum', 'gyeongbu', 'yangsan-32'],
  ['valley', 'miryang', 'wondong', 'gyeongbu', 'yangsan-2'],
  ['academy', 'masan', 'jinju', 'ktx-gyeongjeon', 'jinju-380'],
  ['fields', 'suncheon', 'banseong', 'gyeongjeon-east', 'jinju-1'],
  ['nakdong', 'sangdong', 'mulgeum', 'gyeongbu', 'yangsan-32', 'miryang-singok-1'],
  ['gallery', 'sangdong', 'wondong', 'gyeongbu', 'yangsan-2', 'miryang-singok-1'],
  ['riverside', 'mulgeum', 'miryang', 'gyeongbu', 'miryang-susan-2', 'yangsan-10'],
  ['hills', 'mulgeum', 'banseong', 'gyeongjeon-east', 'jinju-1', 'yangsan-10'],
  ['campus', 'mulgeum', 'jinju', 'gyeongjeon-east', 'jinju-380', 'yangsan-10']
];

const base = 'transit-extra-';
export const relayPrefix = base + 'rail-';
const stationName = station => station[0].endsWith('역') ? station[0] : station[0] + '역';

// Use the same local scale as the game. A shared forecourt needs a single
// checkpoint. Two overlapping circles could otherwise advance while idle.
function separation(a, b) {
  return Math.hypot((a[2] - b[2]) * 110950, (a[3] - b[3]) * 88237);
}

function build(spec, buses) {
  const [key, origin, destination, line, final, initial] = spec;
  const first = initial && buses.get(base + initial);
  const last = buses.get(base + final);
  if (!last || (initial && !first)) return null;
  const from = stations[origin], to = stations[destination];
  const [ko, en] = lines[line], start = stationName(from), end = stationName(to);
  const stops = [], awards = new Map();
  const sources = new Set();
  function ride(bus) {
    sources.add(bus.source.split(' / ').at(-1));
    const at = stops.length;
    stops.push(...bus.stops);
    const board = bus.stops[0];
    stops[at] = [board[0] + ', ' + bus.service + ' 승차',
      board[1] + ', Board bus ' + bus.numberEn, board[2], board[3]];
    awards.set(stops.length - 1, bus.id);
  }
  if (first) {
    ride(first);
    const gap = separation(stops.at(-1), from);
    if (gap < 240 || gap > 3000) return null;
  }
  stops.push([start + ', ' + ko + ' → ' + end,
    from[1] + ', ' + en + ' → ' + to[1], from[2], from[3]]);
  const board = last.stops[0], gap = separation(to, board);
  if (gap > 3000) return null;
  if (gap > 240) stops.push([end + ', 하차', to[1] + ', Leave train', to[2], to[3]]);
  ride(last);
  const finish = stops.at(-1);
  const prefix = first ? first.stops[0][0] + ' → ' : '';
  const prefixEn = first ? first.stops[0][1] + ' → ' : '';
  return {
    id: relayPrefix + key, stops, awards, line, from, to,
    area: last.area, areaEn: last.areaEn,
    name: '철도 연계, ' + prefix + start + ' → ' + finish[0],
    en: 'Rail relay, ' + prefixEn + from[1] + ' → ' + finish[1],
    source: '철도와 버스 연계, 구간별 도장 / Rail and bus, leg stamps, ' +
      [...sources].join(', ') + ', OSM contributors, Wikidata'
  };
}

export function railRelays(routes, id) {
  const buses = new Map(routes.map(r => [r.id, r]));
  const result = [];
  for (const spec of journeys) {
    if (id && id !== relayPrefix + spec[0]) continue;
    const route = build(spec, buses);
    if (route) result.push(route);
  }
  return result;
}
