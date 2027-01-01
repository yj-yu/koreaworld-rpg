import { isFair, localFairs, findFair } from './fair-sites.js';
export { isFair } from './fair-sites.js';
import { depots } from './depots.js';
import { MARKET_DATA } from '../market-data.js';
import { piers } from '../islands/piers.js';
import { apcs } from './jeju.js';

// Approximate play areas near town centres, not operating depots.
// Stable ASCII IDs are persisted. Never use the array index as a save ID.
const place = (name, lat, lon) => ({ name, lat, lon });
export const buyers = {
  wonju: place('원주', 37.3422, 127.9202),
  cheongju: place('청주', 36.62875, 127.4086),
  daejeon: place('대전', 36.34853, 127.3918),
  jeonju: place('전주', 35.83075, 127.141),
  gwangju: place('광주', 35.14523, 126.85527),
  daegu: place('대구', 35.869, 128.61813),
  jinju: place('진주', 35.1803, 128.1076),
  // In-repo settlement clusters. Same source and licence as depots.js.
  chungju: place('충주', 37.0087, 127.98075),
  chuncheon: place('춘천', 37.9647, 127.677375),
  andong: place('안동', 36.6268, 128.57875),
  suncheon: place('순천', 34.925, 127.52675),
  gangneung: place('강릉', 37.7704, 128.884125),
  pohang: place('포항', 36.0326, 129.3625),
  mokpo: place('목포', 34.8118, 126.3922),
};

function county(name, lat, lon, buyer, crops, market) {
  return { ...place(name, lat, lon), buyer, crops, market };
}
export const regions = {
  pyeongchang: county('평창', 37.6769, 128.7082, 'wonju', ['cabbage', 'corn'], '정선 아리랑시장'),
  hoengseong: county('횡성', 37.4918, 127.985, 'wonju', ['beef', 'corn'], '원주 민속풍물시장'),
  goesan: county('괴산', 36.815, 127.787, 'cheongju', ['chili', 'corn'], '진천 중앙시장'),
  geumsan: county('금산', 36.108, 127.488, 'daejeon', ['ginseng'], '보은전통시장'),
  gimje: county('김제', 35.803, 126.88, 'jeonju', ['rice'], '순창 아랫장'),
  boseong: county('보성', 34.771, 127.08, 'gwangju', ['tea'], '구례 오일장'),
  wando: county('완도', 34.316, 126.755, 'mokpo', ['kelp', 'yuja'], '구례 오일장'),
  cheongsong: county('청송', 36.432, 129.058, 'daegu', ['apple'], '청송시장'),
  uiseong: county('의성', 36.353, 128.698, 'daegu', ['garlic', 'plum'], '청송시장'),
  namhae: county('남해', 34.837, 127.8924, 'jinju', ['anchovy', 'garlic'], '하동 공설시장'),
  jeju: county('제주 서귀포', ...apcs[21], 'gwangju', ['tangerine'], '구례 오일장'),
  goheung: county('고흥', 34.611, 127.285, 'gwangju', ['yuja'], '하동 공설시장'),
  muan: county('무안', 34.991, 126.481, 'mokpo', ['onion'], '순창 아랫장'),
  naju: county('나주', 35.015, 126.711, 'gwangju', ['pear'], '구례 오일장'),
  haenam: county('해남', 34.573, 126.599, 'mokpo', ['sweetpotato'], '구례 오일장'),
  gongju: county('공주', 36.446, 127.119, 'daejeon', ['chestnut'], '부여 새시장'),
  nonsan: county('논산', 36.187, 127.098, 'daejeon', ['strawberry'], '부여 새시장'),
  yeongdong: county('영동', 36.175, 127.784, 'cheongju', ['grape'], '보은전통시장'),
  ...depots,
};

// Share the dry arrival points with passenger journeys. Freight service is
// a game contract, not a claim about operators or permitted cargo.
export const islandRuns = {
  wando: [piers.wando, piers.cheong],
  goheung: [piers.nok, piers.geo],
  jeju: [piers.jeju, piers.chuja],
  jindo: [piers.paeng, piers.chang],
  yeosu: [piers.yeosu, piers.geo],
  tongyeong: [piers.tong, piers.dang],
  geoje: [piers.jeogu, piers.somae],
  gunsan: [piers.gunsan, piers.eocheong],
  gangneung: [piers.gang, piers.jeo],
  pohang: [piers.pohang, piers.jeo],
};

// Mainland customers of an island producer require a sea crossing in
// either market channel. Copy the stops so adding a buyer never mutates a run.
export const crossings = {
  jeju: [piers.jeju, piers.mokpo],
  sinan: [piers.docho, piers.mokpo],
  ulleung: [piers.jeo, piers.pohang],
};

// The picker already resolves each eligible fair. Reuse its verified
// stop without searching for that name a second time.
export function fairStops(region, stop) {
  return stop.sido === '제주' || !crossings[region] ? [stop] : [...crossings[region], stop];
}

export function route(region, channel) {
  const { buyer, market } = regions[region];
  if (channel === 'island') return islandRuns[region] || [];
  if (channel !== 'fair' && isFair(channel)) {
    const stop = findFair(channel, serviceArea(region));
    return stop ? fairStops(region, stop) : [];
  }
  if (channel !== 'fair' && channel !== 'wholesale') return [];
  const stops = [...(crossings[region] || [])];
  if (channel === 'fair') {
    const row = MARKET_DATA.markets.find(([name]) => name === market);
    if (!row) return [];
    stops.push({ ...place(row[0], row[2], row[3]), digits: row[4].slice() });
  } else {
    stops.push(buyers[buyer]);
  }
  return stops;
}

export function routeEnd(region, channel) {
  const stops = route(region, channel);
  return stops[stops.length - 1];
}

export function distance(a, b) {
  if (!a || !b || ![a.lat, a.lon, b.lat, b.lon].every(Number.isFinite)) return Infinity;
  const dx = (a.lon - b.lon) * 111320 * Math.cos((a.lat + b.lat) * Math.PI / 360);
  return Math.hypot(dx, (a.lat - b.lat) * 110950);
}

export function nearest(position) {
  let id = 'pyeongchang', best = Infinity;
  for (const [key, region] of Object.entries(regions)) {
    const d = distance(position, region);
    if (d < best) { best = d; id = key; }
  }
  return id;
}

export function source(region, centre) {
  if (region !== 'jeju') return regions[region];
  return place(regions.jeju.name, ...apcs[centre]);
}

// The 90 km service area for mainland fairs starts at the receiving pier
// for sea shipments, and at the depot for overland deliveries.
function serviceArea(region) {
  const passage = crossings[region];
  const hub = passage?.[passage.length - 1] || regions[region];
  return { region, hub, primary: regions[region].market, jeju: region === 'jeju', range: stop => distance(hub, stop) };
}

export function fairOptions(region) {
  if (!Object.prototype.hasOwnProperty.call(regions, region)) return [];
  const stop = routeEnd(region, 'fair');
  return [{ channel: 'fair', stop }, ...localFairs(serviceArea(region))];
}
