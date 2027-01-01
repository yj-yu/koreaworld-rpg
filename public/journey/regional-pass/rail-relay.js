import {decodeTransit} from './transit-extra.js';
// Regional Pass journeys, not timetables. Station coordinates are the
// existing RAIL_DATA points (OSM contributors, ODbL / Wikidata, CC0).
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
  suncheon: ['순천', 'Suncheon', 34.94569, 127.50188],
  daejeon: ['대전역', 'Daejeon', 36.33278, 127.43227],
  gimcheongumi: ['김천구미', 'Gimcheongumi', 36.1137, 128.1808],
  gwangjusongjeong: ['광주송정역', 'Gwangju Songjeong', 35.1382, 126.79211],
  mokpo: ['목포', 'Mokpo', 34.79178, 126.38598],
  jeonju: ['전주', 'Jeonju', 35.85046, 127.16013],
  namwon: ['남원', 'Namwon', 35.411, 127.361],
  yeosuexpo: ['여수엑스포', 'Yeosu Expo', 34.753, 127.748],
  jinyeong: ['진영', 'Jinyeong', 35.29861, 128.77389],
  changwonjungang: ['창원중앙', 'Changwon Jungang', 35.24227, 128.70186],
  cheongnyangni: ['청량리', 'Cheongnyangni', 37.58, 127.047],
  manjong: ['만종', 'Manjong', 37.35636, 127.8964],
  jecheon: ['제천', 'Jecheon', 37.12856, 128.20619],
  hoengseong: ['횡성', 'Hoengseong', 37.48278, 128.01028],
  gupo: ['구포', 'Gupo', 35.20667, 128.99639],
  haman: ['함안', 'Haman', 35.24925, 128.42479],
  hadong: ['하동', 'Hadong', 35.06369, 127.76185],
  yeongdong: ['영동', 'Yeongdong', 36.17222, 127.78667],
  cheongdo: ['청도', 'Cheongdo', 35.64, 128.74639]
};

const lines = {
  'ktx-honam': ['KTX 호남선', 'Honam KTX'],
  'ktx-jeolla': ['KTX 전라선', 'Jeolla KTX'],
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
  ['campus', 'mulgeum', 'jinju', 'gyeongjeon-east', 'jinju-380', 'yangsan-10'],
  ['from-daejeon', 'daejeon', 'jinju', 'ktx-gyeongjeon', 'jinju-380'],
  ['from-gimcheongumi', 'gimcheongumi', 'miryang', 'ktx-gyeongjeon', 'miryang-6-1'],
  ['from-gwangjusongjeong', 'gwangjusongjeong', 'osong', 'ktx-honam', 'cheongju-500'],
  ['from-mokpo', 'mokpo', 'osong', 'ktx-honam', 'cheongju-500'],
  ['from-jeonju', 'jeonju', 'osong', 'ktx-jeolla', 'cheongju-500'],
  ['from-namwon', 'namwon', 'osong', 'ktx-jeolla', 'cheongju-500'],
  ['from-yeosuexpo', 'yeosuexpo', 'osong', 'ktx-jeolla', 'cheongju-500'],
  ['from-jinyeong', 'jinyeong', 'wondong', 'gyeongjeon-east', 'yangsan-2'],
  ['from-changwonjungang', 'changwonjungang', 'miryang', 'ktx-gyeongjeon', 'miryang-susan-2'],
  ['from-cheongnyangni', 'cheongnyangni', 'jinbu', 'ktx-gangneung', 'pyeongchang-211'],
  ['from-manjong', 'manjong', 'pyeongchang', 'ktx-gangneung', 'pyeongchang-183'],
  ['from-jecheon', 'jecheon', 'osong', 'chungbuk', 'cheongju-500'],
  ['from-hoengseong', 'hoengseong', 'jinbu', 'ktx-gangneung', 'pyeongchang-211'],
  ['from-gupo', 'gupo', 'mulgeum', 'gyeongbu', 'yangsan-32'],
  ['from-haman', 'haman', 'banseong', 'gyeongjeon-east', 'jinju-1'],
  ['from-hadong', 'hadong', 'jinju', 'gyeongjeon-east', 'jinju-380'],
  ['from-yeongdong', 'yeongdong', 'miryang', 'gyeongbu', 'miryang-4-toero-3'],
  ['from-cheongdo', 'cheongdo', 'wondong', 'gyeongbu', 'yangsan-2']
];

// The seventh field adds a same-station change before the final train.
function change(origin, firstLine, hub, destination, line, final) {
  journeys.push(['via-'+hub+'-'+origin+'-'+destination,origin,destination,line,final,null,hub,firstLine]);
}
for (const [origin,first] of [
  ['chungju','chungbuk'], ['jecheon','chungbuk'],
  ['gwangjusongjeong','ktx-honam'], ['mokpo','ktx-honam'],
  ['jeonju','ktx-jeolla'], ['namwon','ktx-jeolla'], ['yeosuexpo','ktx-jeolla']
]) {
  change(origin,first,'osong','jinju','ktx-gyeongjeon','jinju-380');
  change(origin,first,'osong','miryang','ktx-gyeongjeon','miryang-6-1');
}
for (const origin of ['daegu','busan','cheongdo','gupo','yeongdong']) {
  change(origin,'gyeongbu','miryang','jinju','ktx-gyeongjeon','jinju-380');
}
for (const origin of ['daejeon','gimcheongumi','masan','changwonjungang']) {
  change(origin,'ktx-gyeongjeon','miryang','wondong','gyeongbu','yangsan-2');
}

const base = 'transit-extra-';
export const relayPrefix = base + 'rail-';
const stationName = station => station[0].endsWith('역') ? station[0] : station[0] + '역';

// Use the same local scale as the game. A shared forecourt needs a single
// checkpoint. Two overlapping circles could otherwise advance while idle.
function separation(a, b) {
  return Math.hypot((a[2] - b[2]) * 110950, (a[3] - b[3]) * 88237);
}

function build(spec, buses) {
  const [key, origin, destination, line, final, initial, hub, firstLine] = spec;
  const first = initial && buses.get(base + initial);
  const last = buses.get(base + final);
  if (!last || (initial && !first)) return null;
  const from = stations[origin], to = stations[destination];
  const start = stationName(from), end = stationName(to), via = stations[hub];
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
  function train(a,b,service) {
    const [ko,en] = lines[service];
    stops.push([stationName(a) + ', ' + ko + ' → ' + stationName(b),
      a[1] + ', ' + en + ' → ' + b[1], a[2], a[3]]);
  }
  if (via) train(from,via,firstLine);
  train(via || from,to,line);
  const board = last.stops[0], gap = separation(to, board);
  if (gap > 3000) return null;
  if (gap > 240) stops.push([end + ', 하차', to[1] + ', Leave train', to[2], to[3]]);
  ride(last);
  const finish = stops.at(-1);
  const prefix = first ? first.stops[0][0] + ' → ' : '';
  const prefixEn = first ? first.stops[0][1] + ' → ' : '';
  return {
    id: relayPrefix + key, stops, awards, line, from, to, ...(via && {via,firstLine}),
    area: last.area, areaEn: last.areaEn,
    name: '철도 연계, ' + prefix + start + ' → ' + finish[0],
    en: 'Rail relay, ' + prefixEn + from[1] + ' → ' + finish[1],
    source: '철도와 버스 연계, 구간별 도장 / Rail and bus, leg stamps, ' +
      [...sources].join(', ') + ', OSM contributors, Wikidata'
  };
}

// A known journey needs every connecting bus. An unknown journey can
// retire normally, but a missing component must leave the save retryable.
function relayBuses(id) {
  const spec = journeys.find(row=>relayPrefix+row[0]===id);
  return new Set(spec ? spec.slice(4,6).filter(Boolean).map(key=>base+key) : []);
}

export function railRelays(routes, id) {
  const buses = new Map(routes.map(r => [r.id, r]));
  const result = [];
  for (const spec of journeys) {
    if (id && id !== relayPrefix + spec[0]) continue;
    const route = build(spec, buses);
    if (route) result.push(route);
    else if (id) throw Error('Rail interchange unavailable');
  }
  return result;
}

export function relayRoutes(pack, id) {
  const routes = decodeTransit(pack, undefined, id && relayBuses(id));
  const relays = railRelays(routes, id);
  return id ? relays : routes.concat(relays);
}
