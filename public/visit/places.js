// The sights with things to do: where a module wakes (metres from the point). Positions are map coordinates (OpenStreetMap contributors, ODbL).
import { CABLEWAYS } from '../cableways/list.js';
import { EAST } from './east/list.js';
import { WEST } from './west/list.js';
import { RESERVE } from './reserve/sites.js';
import { SKYWATCH } from '../skywatch/list.js';
import { WATERWORKS } from '../waterworks/list.js';
import { GROUNDS } from '../grounds/list.js';
import { STAGES } from '../stages/list.js';
import { WATERFALLS } from '../waterfalls/list.js';
import { MARKETS } from '../markets/list.js';
import { LIGHTHOUSES } from '../lighthouses/list.js';
import { EXHIBITS } from '../exhibits/list.js';
export const xz = (lat, lon) => [(lon - 126.978) * 88237.38, (37.5665 - lat) * 110950];
const at = (id, lat, lon, r, load) => { const [x, z] = xz(lat, lon); return { id, lat, lon, x, z, r, load }; };
export const PLACES = [
  at('stay-haeundae', 35.160155, 129.16306, 200, () => import('../journey/lodging/haeundae.js')),
  at('hanbok', 37.5768, 126.9822, 1500, () => import('./hanbok.js')),        // hanbok shops round Gyeongbokgung, Bukchon and Insadong
  at('guards', 37.5762, 126.9769, 420, () => import('./guards.js')),        // palace guard at Gwanghwamun
  at('tickets', 37.5762, 126.985, 2400, () => import('./tickets.js')),       // palace gates: ticket, opening hours, stamps
  at('palace-play', 37.58, 126.985, 2000, () => import('./palace-play.js')),   // things to look at and do inside the palaces and Jongmyo
  at('namsangol', 37.5593, 126.9943, 380, () => import('./namsangol.js')),     // Namsangol Hanok Village
  at('bukchon', 37.5822, 126.9838, 520, () => import('./bukchon.js')),       // Bukchon lanes
  at('insadong', 37.5737, 126.9857, 420, () => import('./insadong.js')),      // Insadong-gil
  at('ikseon', 37.5741, 126.9896, 300, () => import('./ikseon.js')),        // Ikseon-dong lanes
  at('gwangjang', 37.5701, 126.9995, 300, () => import('./gwangjang.js')),     // Gwangjang Market
  at('seochon', 37.5806, 126.9702, 320, () => import('./seochon.js')),       // Tongin Market and Seochon
  at('naksan', 37.5795, 127.0075, 520, () => import('./naksan.js')),        // Naksan Park, the city wall and Ihwa mural village
  at('cartoon-street', 37.5353, 127.1301, 300, () => import('./cartoon-street.js')),   // painted walls and stars on the road, Seongnae-dong
  ...[['buam', 37.5936, 126.9641, 520], ['seongbuk', 37.5918, 126.9994, 620], ['eunpyeong', 37.6391, 126.9376, 420]] // shopkeepers at their doors
    .map(([k, lat, lon, r]) => at('door-' + k, lat, lon, r, () => import('./hill-villages.js').then(m => m[k]))),
  ...MARKETS.map(p => at(...p)),          // the famous markets of Seoul
  at('myeonmok-square', 37.58864, 127.08709, 260, () => import('../sites/myeonmok-square.js')), // the square of Myeonmok station
  ...CABLEWAYS.map(p => at(...p)),          // cable cars and rail bikes of the regions
  ...WEST.map(place => at(...place)),          // Jeolla and Chungcheong
  ...EAST.map(p => at(...p)),          // Gyeongsang and Gangwon
  ...RESERVE.map(p => at(...p)),       // reserve training centres
  ...WATERFALLS.map(p => at(...p)),          // running water and ice at the falls of the valleys
  ...EXHIBITS.map(p => at(...p)),          // ships, aircraft and engines to walk round
  ...LIGHTHOUSES.map(p => at(...p)),          // lighthouses of the headlands
  ...WATERWORKS.map(p => at(...p)),          // dams, weirs and estuary barrages, stamp booths of the cycle routes
  ...STAGES.map(p => at(...p)),       // yards of regular folk performances outside Seoul
  ...SKYWATCH.map(p => at(...p)),          // observatories that open at night
  ...[['jamsil-baseball', 37.51221, 127.07193], ['daejeon-d-daejeon-hanwha-life-ballpark', 36.3161722, 127.4312268]]
    .map(([id, lat, lon]) => at('ballpark-' + id, lat, lon, 228, () => import('../grounds/kbo/visit.js').then(m => ({ create: K => m.outside(K, id) })))),
  ...GROUNDS.map(p => at(...p)),       // matches and training at the stadiums, ballparks and velodromes outside Seoul
];
